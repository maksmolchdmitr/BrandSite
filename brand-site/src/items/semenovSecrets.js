import * as T from 'three';

const { sin, cos, PI } = Math;
const tau = PI * 2;
const events = new Map([
  [0, 'fireworks'], [4 * 60 + 4, 'visitor'], [11 * 60 + 11, 'heart'],
  [12 * 60 + 34, 'regatta'], [20 * 60 + 20, 'fireflies'], [22 * 60 + 22, 'aurora'],
]);

// All time is scene time. Pausing the pond also freezes flight, waves,
// the visitor's tractor beam and even the little snowman's wave.
export function createSecrets(model, water, sky) {
  const root = new T.Group();
  root.name = 'Pond secrets';
  model.add(root);
  const sphere = new T.SphereGeometry(1,16,12);
  const cylinder = new T.CylinderGeometry(1,1,1,24);
  const cone = new T.ConeGeometry(1,1,24);
  const paint = (color, glow = 0) => new T.MeshStandardMaterial({
    color, emissive:color, emissiveIntensity:glow, roughness:.43,
  });
  const honey = paint(0xffbf17,.34), amber = paint(0xff6a00,.32);
  const ink = paint(0x171831), snow = paint(0xf0fbff,.46), red = paint(0xe62b41,.28);
  const aqua = paint(0x24d4dd,1.3), navy = paint(0x214da5,.55);
  function group(parent,name) {
    const obj = new T.Group();
    obj.name = name;
    parent.add(obj);
    return obj;
  }
  function part(parent,material,x,y,z,w,h=w,d=w,geometry=sphere) {
    const obj = new T.Mesh(geometry,material);
    obj.scale.set(w,h,d);
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function duck(parent) {
    const bird = group(parent,'Rubber duck');
    part(bird,honey,0,.24,0,.48,.31,.32);
    part(bird,honey,.25,.58,0,.275);
    part(bird,amber,.51,.55,0,.18,.057,.128);
    part(bird,honey,-.37,.35,0,.22,.11,.14).rotation.z = -.61;
    for (const s of [-1,1]) {
      part(bird,ink,.38,.65,s*.195,.046);
      part(bird,snow,.396,.666,s*.227,.013);
      part(bird,honey,-.08,.29,s*.272,.25,.15,.075);
    }
    return bird;
  }
  function crown(parent) {
    part(parent,honey,0,0,0,.24,.1,.24,cylinder);
    for(let i=0;i<5;i++) {
      const a=i*tau/5,x=.193*sin(a),z=.193*cos(a);
      part(parent,honey,x,.12,z,.114,.24,.114,cone);
      part(parent,red,x,.23,z,.04);
    }
  }
  const parade = group(root,'Duck parade');
  const birds = Array.from({length:5},()=>duck(parade));
  const tiara = group(birds[0],'Duck royalty');
  crown(tiara);
  tiara.position.set(.25,.87,0);
  const frosty = group(root,'Snowman');
  for(const [y,r] of [[.5,.57],[1.18,.44],[1.77,.35]]) part(frosty,snow,0,y,0,r);
  for (const x of [-.132,.132]) part(frosty,ink,x,1.846,.31,.041);
  part(frosty,amber,0,1.744,.445,.071,.38,.071,cone).rotation.x=PI/2;
  for(const y of [.94,1.13,1.32]) part(frosty,ink,0,y,.426,.046);
  part(frosty,red,0,1.49,0,.36,.15,.36,cylinder);
  part(frosty,red,-.18,1.27,.36,.13,.43,.09,cylinder).rotation.z=-.23;
  part(frosty,ink,0,2.035,0,.43,.07,.43,cylinder);
  part(frosty,ink,0,2.19,0,.292,.31,.292,cylinder);
  part(frosty,red,0,2.115,0,.297,.086,.297,cylinder);
  const arms = [-1,1].map(s=>{
    const arm = group(frosty,'Twig arm');
    arm.position.set(.32*s,1.17,0);
    part(arm,ink,0,.35,0,.032,.72,.032,cylinder);
    part(arm,red,0,.74,0,.118,.15,.088);
    part(arm,red,.1*s,.68,0,.058,.081,.05);
    return arm;
  });

  const visitor = group(root,'Flying saucer');
  const ship = group(visitor,'Saucer');
  part(ship,navy,0,0,0,1.23,.25,1.23);
  part(ship,aqua,0,.16,0,.62,.44,.62);
  for(let i=0;i<14;i++) part(ship,i%2?honey:red,1.17*sin(i*tau/14),0,1.17*cos(i*tau/14),.078);
  const beam = part(visitor,new T.MeshBasicMaterial({
    color:0x61ffdc,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,
  }),0,0,0,.72,1,.72,cone);
  const passenger = duck(visitor);

  const regatta = group(root,'Paper regatta');
  const folds = new T.BufferGeometry();
  folds.setAttribute('position',new T.Float32BufferAttribute([
    -.72,.38,0, -.42,0,-.17, 0,.27,-.23, 0,.27,-.23, -.42,0,-.17, .42,0,-.17,
    0,.27,-.23, .42,0,-.17, .72,.38,0, -.72,.38,0, 0,.27,-.23, 0,.2,0,
    .72,.38,0, 0,.2,0, 0,.27,-.23, -.39,.18,0, 0,.72,0, 0,.27,-.15,
    0,.27,-.15, 0,.72,0, .39,.18,0,
  ],3));
  folds.computeVertexNormals();
  const boats = [0xff6f42,0xf6fafb,0x24a4eb,0xf8c339,0xd66bba].map(c=>{
    const boat=group(regatta,'Paper boat');
    const paper=paint(c,.4);
    paper.side=T.DoubleSide;
    for(const s of [-1,1]) part(boat,paper,0,0,0,1,1,s,folds);
    return boat;
  });

  // One soft instanced light per spark, stable down to its last frame.
  const perDrawing=216;
  const sparks = new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 offset;
      varying vec3 hue;
      void main(){
        offset=uv-.5;
        hue=instanceColor;
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        centre.xy+=position.xy*instanceMatrix[0].x*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec3 hue;
      void main(){
        float d=length(offset);
        gl_FragColor=vec4(hue,1.-smoothstep(.01,.5,d));
      }`,
  }),3*perDrawing);
  sparks.name='Light drawings';
  sparks.frustumCulled=false;
  root.add(sparks);
  const transform=new T.Matrix4(), tint=new T.Color();
  const palette=[0xffbf48,0xff5588,0x4effe3,0x8e99ff];
  const eye=new T.Vector3();
  // One running instance per effect. The clock and a tap can share an
  // instance without restarting its phase or playing two identical cues.
  const active=new Map();
  let timed;
  function start(name) {
    const event={start:water.time.value, until:0};
    active.set(name,event);
    return event;
  }
  function clock(h,m) {
    timed=events.get(60*h+m);
    if(timed && !active.has(timed)) start(timed);
    sky.material.uniforms.aurora.value=timed==='aurora'?1:0;
  }
  function trigger(name,point) {
    const t=water.time.value;
    const running=active.get(name);
    if(running?.until>t) return;
    const event=running && name===timed ? running : start(name);
    event.until=t+10;
    if(name==='ducks' || name==='snowman') {
      event.anchor=point.clone();
      event.anchor.x=T.MathUtils.clamp(point.x,-21,21);
      event.anchor.z=T.MathUtils.clamp(point.z,-9,9);
    }
  }
  function update(camera,sound) {
    const t=water.time.value;
    if(camera && active.size) model.worldToLocal(eye.copy(camera.position));
    const yaw=Math.atan2(eye.x,eye.z);
    sparks.count=0;
    for(const [name,event] of active) {
      if(name!==timed && t>=event.until) {
        active.delete(name);
        continue;
      }
      const elapsed=t-event.start;
      sound?.(name,elapsed,event);
      const fade=name===timed ? 1 : Math.min(1,elapsed*3,(event.until-t)*2);
      if(name==='ducks' || name==='snowman') {
        animateAtAnchor(name,event.anchor,elapsed,t,yaw,fade);
      } else if(name==='visitor') {
        animateVisitor(elapsed,t,yaw);
      } else if(name==='regatta') {
        animateBoats(elapsed,t);
      } else if(name!=='aurora') {
        draw(name,elapsed,t,fade);
      }
    }
    parade.visible=active.has('ducks');
    frosty.visible=active.has('snowman');
    visitor.visible=active.has('visitor');
    regatta.visible=active.has('regatta');
    sparks.visible=sparks.count>0;
    if(sparks.visible) {
      sparks.rotation.y=yaw;
      sparks.instanceMatrix.needsUpdate=true;
      sparks.instanceColor.needsUpdate=true;
    }
    root.visible=parade.visible || frosty.visible || visitor.visible || regatta.visible || sparks.visible;
  }
  function animateAtAnchor(name,anchor,elapsed,t,yaw,fade) {
    if(name==='ducks') {
      parade.position.copy(anchor);
      parade.rotation.y=yaw;
      birds.forEach((bird,i)=>{
        const a=elapsed*.58-i*.38;
        bird.position.set(3.9*sin(a),.04+.037*sin(5*a),1.25*cos(a));
        bird.rotation.set(0,Math.atan2(1.25*sin(a),3.9*cos(a)),.11*sin(t*4+i));
        bird.scale.setScalar(fade*(i?.56:1));
      });
    } else {
      frosty.position.copy(anchor);
      frosty.rotation.y=Math.atan2(eye.x-anchor.x,eye.z-anchor.z)+.23*sin(2*t);
      frosty.scale.setScalar(fade);
      arms[0].rotation.z=.76+.54*sin(6*t);
      arms[1].rotation.z=-1.24;
    }
  }
  function animateVisitor(elapsed,t,yaw) {
    visitor.rotation.y=yaw;
    const h=4.2+.49*sin(t*1.6);
    visitor.position.set(4.5*sin(yaw)+3*cos(yaw),0,4.5*cos(yaw)-3*sin(yaw));
    ship.position.y=h;
    ship.rotation.y=1.6*t;
    beam.position.y=h/2;
    beam.scale.y=h;
    passenger.position.y=.12+(h-1.42)*(.5-.5*cos(elapsed*1.43));
    passenger.rotation.y=elapsed*3;
  }
  function animateBoats(elapsed,t) {
    boats.forEach((boat,i)=>{
      const a=elapsed*.25-i*.34;
      boat.position.set(9*sin(a),.066+.03*sin(5*t+i),8*cos(a));
      boat.rotation.set(.16*sin(t*2+i),a,.09*cos(t*3+i));
    });
  }
  function draw(mode,elapsed,t,fade) {
    for(let i=0;i<perDrawing;i++) {
      const a=i*2.399963, r=Math.sqrt((i%54)/54), k=Math.floor(i/54);
      let x,y,z,size,color;
      if(mode==='fireworks') {
        const u=(elapsed*.46+k*.27)%1;
        const radius=(1-(1-u)**3)*3.1;
        x=(k-1.5)*4+cos(a)*r*radius;
        y=5.1+k*.59+sin(a)*r*radius-3.1*u*u;
        z=-1.8+cos(i*13.4);
        size=.34*Math.sin(PI*u)**.55;
        color=palette[k];
      } else if(mode==='heart') {
        const b=tau*i/perDrawing;
        const pulse=1+.09*sin(t*4);
        x=3.1*sin(b)**3*pulse;
        y=3.72+.18*(13*cos(b)-5*cos(2*b)-2*cos(3*b)-cos(4*b))*pulse;
        z=2.3+.16*sin(a+t*3);
        size=.27+.09*cos(a+t*3);
        color=i%4?0xff416e:0xffd787;
      } else {
        const b=a+t*.56;
        x=cos(b)*(3+7*r);
        y=1.8+1.23*sin(a+t)+.84*cos(i+3*t);
        z=sin(b)*(3+6*r);
        size=.19+.12*sin(2*t+a);
        color=i%3?0xffdc58:0x72ff9a;
      }
      sparks.setMatrixAt(sparks.count,transform.makeScale(size*fade,size*fade,size*fade).setPosition(x,y,z));
      sparks.setColorAt(sparks.count,tint.setHex(color));
      sparks.count++;
    }
  }
  root.visible=false;
  return {clock,trigger,update,cancel(name){active.delete(name);}};
}
