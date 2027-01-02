import * as T from 'three';
import { createSecrets } from './semenovSecrets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const seasons = ['winter','spring','summer','autumn'];
export function resolveScene(date, selection='auto') {
  const index=seasons.indexOf(selection);
  // A manual season changes day length as well as vegetation. Preserve
  // the displayed hour and never mutate the device date or hidden clock.
  if (index!==-1) {
    date=new Date(date.getFullYear(),index*3,15,date.getHours(),date.getMinutes());
  }
  // Approximate solar day at the pond's latitude, using the device's
  // wall clock. UTC arithmetic here only counts days without DST shifts.
  const year=date.getFullYear();
  const day=(Date.UTC(year,date.getMonth(),date.getDate())-Date.UTC(year,0,0))/86400000;
  const declination=.4091*Math.sin(2*Math.PI*(day-81)/365.25);
  const halfDay=12/Math.PI*Math.acos(-Math.tan(56.788*Math.PI/180)*Math.tan(declination));
  const hour=date.getHours()+date.getMinutes()/60;
  const liveSeason=seasons[Math.floor((date.getMonth()+1)%12/3)];
  const night=Math.abs(hour-12)>halfDay;
  return { season: liveSeason, night };
}

// A single, locally generated particle field for snow, spring petals and leaves.
function drifting(time) {
  let seed=127;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const positions=new Float32Array(3600*3);
  for(let i=0;i<positions.length;i++) positions[i]=rand();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const mat=new T.ShaderMaterial({
    uniforms:{time,shade:{value:new T.Color()},flake:{value:0},wind:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,flake,wind;
      varying float phase,coverage;
      void main(){
        float t=time*(.7+position.z*.6);
        phase=position.x*137.+t*2.;
        vec3 p=(position-.5)*vec3(117.,15.,89.);
        p.y=mod(p.y-t*(1.13+flake*.57),15.)+.27;
        p.x+=wind*(sin(phase*.33)+sin(t*.72+p.z))*.73;
        p.z+=.6*cos(phase*.62);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        // Keep subpixel snow soft instead of snapping bright single pixels
        // between frames. Fade both ends of the vertical wrap.
        float size=(18.+flake*24.)/max(.01,gl_Position.w);
        gl_PointSize=clamp(size,2.6,9.);
        float edge=min(p.y-.27,15.27-p.y);
        coverage=smoothstep(.0,.85,edge)*min(1.,size/gl_PointSize);
        coverage*=smoothstep(.15,.9,gl_Position.w);
      }`,
    fragmentShader:`
      uniform vec3 shade;
      uniform float flake;
      varying float phase,coverage;
      void main(){
        vec2 p=gl_PointCoord-.5;
        p.x+=flake*.56*p.y*sin(phase);
        float a=1.-smoothstep(.04,.5,length(p*vec2(1.+flake*.8,1.)));
        gl_FragColor=vec4(shade*(.8+.2*sin(phase)),a*coverage*.67);
        #include <colorspace_fragment>
      }`,
  });
  const points=new T.Points(geometry,mat);
  points.frustumCulled=false;
  points.name='Seasonal particles';
  points.visible=false;
  return points;
}

function goldfish() {
  const fish=new T.Group();
  fish.name='Golden visitor';
  const gold=new T.MeshStandardMaterial({color:0xff9a18,emissive:0x9b3c05,metalness:.27});
  const black=new T.MeshBasicMaterial({color:0x151819});
  const pearl=new T.MeshStandardMaterial({color:0xffefbf});
  function oval(mat,x,y,z,w,h,d) {
    const mesh=new T.Mesh(new T.SphereGeometry(1,14,9).scale(w,h,d),mat);
    mesh.position.set(x,y,z);
    fish.add(mesh);
    return mesh;
  }
  oval(gold,0,0,0,.37,.163,.123);
  oval(pearl,.04,-.071,0,.26,.099,.098);
  for(const s of [-1,1]) {
    oval(gold,-.43,s*.072,0,.17,.057,.024).rotation.z=-s*.55;
    oval(black,.224,.052,.095*s,.026,.026,.021);
    oval(gold,-.067,-.022,s*.146,.124,.026,.073).rotation.y=.54*s;
  }
  oval(gold,-.084,.144,0,.147,.061,.022);
  fish.visible=false;
  return fish;
}

export function createSeasons(model,water,sky,clock) {
  const get=name=>model.getObjectByName(name);
  const weather=drifting(water.time);
  const fish=goldfish();
  const secrets=createSecrets(model,water,sky);
  const sculpture=get('Gilt bronze');
  model.add(weather,fish);
  const snow={value:0};
  const winterCover=['Park grass','Lawns','Park paving','Circular paving','Rose paving','Sheet metal',
    'Burgundy metal','Roofing','Weathered decking','Deck nosing','Park benches','New growth','Under the decking',
    'Spruce','Roadside hedge','Canopy','Street hedges','Gilt bronze','Road surface'];
  for(const name of winterCover) {
    const m=get(name).material;
    const compile=m.onBeforeCompile;
    const cacheKey=m.customProgramCacheKey();
    const pavement=name==='Road surface';
    m.customProgramCacheKey=()=>cacheKey+'-snow-'+pavement;
    m.onBeforeCompile=(shader,renderer)=>{
      compile.call(m,shader,renderer);
      shader.uniforms.snow=snow;
      shader.fragmentShader='uniform float snow;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float up=inverseTransformDirection(normal,viewMatrix).y;
        float frost=smoothstep(.15,.77,up)*snow*${pavement?'.37':'1.'};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.83,.94),frost*.93);
      `);
    };
  }
  const leaves=get('Foliage');
  const inside=get('Crown interior');
  const originals=leaves.instanceColor.array.slice();
  const lamp=get('Opaline glass').material;
  const lit=['Street glazing','Window glass','Bright edges','Brass inlay'].map(name=>get(name).material);
  const motion=['Spray','Jets','Floating nozzles'].map(get).concat(model.children.filter(m=>m.name==='Basin water'));
  let winter=false,lastTap=-10,count=0,flight=-10;
  const launch=new T.Vector3();
  function apply(season,night,small,wind) {
    const wasFrozen=winter;
    winter=season==='winter';
    snow.value=water.ice.value=winter?1:0;
    sky.material.uniforms.night.value=water.night.value=night?1:0;
    get('Contact shading').material.uniforms.strength.value=winter?.27:.62;
    leaves.visible=inside.visible=!winter;
    get('Bare branches').visible=winter;
    get('Lantern light').visible=night;
    for(const obj of motion) obj.visible=!winter;
    const colors=leaves.instanceColor.array;
    for(let i=0;i<colors.length;i+=3) {
      const t=leaves.instanceMatrix.array[(i/3)*16+12];
      const amber=.5+.5*Math.sin(Math.floor(t*.24)*15.9);
      colors[i]=originals[i]*(season==='autumn'?3.2+amber*4:season==='spring'?1.47:1);
      colors[i+1]=originals[i+1]*(season==='autumn'?1.14-amber*.68:season==='spring'?1.36:1);
      colors[i+2]=originals[i+2]*(season==='autumn'?.35:1);
    }
    leaves.instanceColor.needsUpdate=true;
    inside.material.color.setHex(season==='autumn'?0x72330c:season==='spring'?0x46601d:0x293d16);
    get('Park grass').material.color.copy(lawn);
    if(season==='autumn') get('Park grass').material.color.multiply(new T.Color(0xffc686));
    lamp.emissive.setHex(night?0xffbe61:0);
    lamp.emissiveIntensity=2.6;
    for(const m of lit) m.emissive.setHex(night?0xea9c51:0);
    weather.visible=season!=='summer';
    const u=weather.material.uniforms;
    u.wind.value=wind;
    u.flake.value=winter?0:1;
    u.shade.value.setHex(winter?0xeaf5ff:season==='spring'?0xffd7de:0xdb751d);
    weather.geometry.setDrawRange(0,(winter?3600:season==='spring'?470:630)*(small?.5:1));
    // A resize or a change of light must not reset ongoing animations.
    if(wasFrozen!==winter) {
      secrets.cancel(winter?'ducks':'snowman');
      fish.visible=false;
      flight=lastTap=-10;
      count=0;
      water.show.value=water.tap.value.z=-30;
    }
  }
  const lawn=get('Park grass').material.color.clone();
  function touch(raycaster,coarse,splash) {
    const crown=raycaster.intersectObject(sculpture,false)[0];
    const hit=raycaster.intersectObject(water.pond,false)[0];
    if(crown && (!hit || crown.distance < hit.distance)) {
      secrets.trigger('heart',crown.point);
      return;
    }
    if(!hit) return;
    const p=model.worldToLocal(hit.point);
    const t=water.time.value;
    if(Math.abs(p.x)>27 || Math.abs(p.z)>10) return;
    const nearBowl=Math.hypot(p.x,p.z)<(coarse?3.5:2.6);
    water.tap.value.set(p.x,-p.z,t);
    if(!winter && !nearBowl && t-flight>=.98) {
      launch.copy(p);
      flight=t;
    }
    count=t-lastTap<1.6?count+1:1;
    lastTap=t;
    if(count===1) splash?.();
    if(count===2) secrets.trigger(winter?'snowman':'ducks',p);
    if(count===3) {
      water.show.value=t;
      secrets.trigger(winter?'fireworks':'fireflies',p);
      count=0;
    }
  }
  function update(camera,sound) {
    secrets.update(camera,sound);
    const dt=water.time.value-flight;
    fish.visible=!winter && dt>=0 && dt<.98;
    if(fish.visible) {
      fish.position.copy(launch);
      fish.position.x+=2.06*dt;
      fish.position.y+=dt*(4.81-4.905*dt)-.14;
      fish.rotation.set(0,.15*Math.sin(16*dt),Math.atan2(4.81-9.81*dt,2.06));
    }
  }
  return {apply,touch,update,clock(hours,minutes) {
    clock(hours,minutes);
    secrets.clock(hours,minutes);
  }};
}

// Grow tapered forks from the actual endpoints of the six main boughs.
// Sharing the geometry keeps a winter tree line to a single draw call.
export function winterTwigs(tips) {
  const forks=[];
  let seed=381;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function fork(p,heading,length,depth) {
    const d=new T.Vector3((rand()-.5)*.8,.74+rand()*.63,.32+rand()*.45)
      .applyAxisAngle(new T.Vector3(0,1,0),heading).multiplyScalar(length);
    const q=p.clone().add(d);
    const g=new T.CylinderGeometry(.026*length,.055*length,d.length(),4,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
    g.translate((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2);
    forks.push(g);
    if(depth>0) for(const a of [-1,0,1]) fork(q,heading+1.85*a+rand()-.5,length*.65,depth-1);
  }
  for(const a of [-1.7,-.31,1.43]) fork(new T.Vector3(),a,.29,3);
  const geom=mergeGeometries(forks);
  const mesh=new T.InstancedMesh(geom,new T.MeshStandardMaterial({color:0x493729}),tips.length);
  const obj=new T.Object3D();
  tips.forEach(([x,y,z,r,a,clipped],i)=>{
    obj.position.set(x,y,z);
    // Tip clusters branch away from the crown centre. Keep the leader
    // upright and vary the side forks independently around the trunk.
    const tilt=i%7===0 ? .07 : .24+rand()*.57;
    obj.rotation.set(tilt,a+rand()*.86-.43,(rand()-.5)*.49,'YXZ');
    obj.scale.set(r*.96,r*(clipped?.42:.64+rand()*.39),r*.96);
    obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);
  });
  mesh.name='Bare branches';
  mesh.visible=false;
  return mesh;
}

export function lanternPools(lamps) {
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        float falloff=pow(max(1.-2.*length(offset),0.),2.3);
        gl_FragColor=vec4(1.,.52,.17,.63*falloff);
      }`,
  });
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(8,8),mat,lamps.length);
  lamps.forEach(([x,z],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,1.39,z)));
  mesh.name='Lantern light';
  mesh.visible=false;
  return mesh;
}
