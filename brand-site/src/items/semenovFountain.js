import { townSecrets } from './townSecrets.js';
import { townClocks } from './townClocks.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBanks, floats, metres } from './semenovPond.js';
import { applySurface, loadSurfaces } from './semenovMaterials.js';
import { createSeasons } from './semenovSeasons.js';
import { createWater } from './fountainWater.js';

const tau = Math.PI * 2;
const { sin, cos } = Math;
const circle = (count, draw, offset = 0) => {
  for (let i = 0; i < count; i++) draw(offset + i * tau / count, i);
};

// Bowl profiles are in local units. The banks and pontoons use metres.
export async function loadFountain(onProgress, urlFor = name => `${import.meta.env.BASE_URL}items/semenov-fountain/${name}.webp`) {
  return createFountain(await loadSurfaces(urlFor,onProgress));
}

export function createFountain(maps = {}) {
  const model = new T.Group();
  model.name = 'Semyonov';
  model.scale.setScalar(0.39);
  let seed = 431;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const batches = new Map();
  function finish(name, color, metalness = 0, roughness = 0.7) {
    return new T.MeshStandardMaterial({ name, color, metalness, roughness });
  }
  const gold = finish('Gilt bronze', 0xe9b54b, 0.34, 0.42);
  const highlight = finish('Bright edges', 0xe0b75b, 0.43, 0.37);
  const shadow = finish('Antique gold', 0x986127, 0.51, 0.39);
  const stone = finish('Granite', 0x968276);
  const iron = finish('Iron', 0x293232, 0.63, 0.42);
  const wood = finish('Oiled larch', 0xa45528);
  const globe = finish('Opaline glass', 0xfff5dc, 0.06, 0.24);
  const yellow = finish('Sunflower pontoons', 0xffc51a, 0.15, 0.35);

  const pose = new T.Object3D();
  function add(material, geometry, x = 0, y = 0, z = 0, yaw = 0, tilt = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(tilt, yaw, 0, 'YXZ');
    pose.updateMatrix();
    geometry.applyMatrix4(pose.matrix);
    // Keep a single light state per pane, including all its frame edges.
    if(material.name==='Window glass' || material.name==='Street glazing') {
      const room=new Float32Array(geometry.attributes.position.count);
      room.fill(Math.sin(x*21.35+z*13.53+y*11.83));
      geometry.setAttribute('room',new T.BufferAttribute(room,1));
    }
    if (!material.map && material.name !== 'Circular paving') geometry.deleteAttribute('uv');
    if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }
  const lathe = (mat, path, n = 96, x = 0, z = 0) =>
    add(mat, new T.LatheGeometry(path.map(([r, h]) => new T.Vector2(r, h)), n), x, 0, z);
  const orb = (mat, x, y, z, w, h = w, d = w, a = 0, tilt = 0) =>
    add(mat, (mat.name === 'Crown interior' ? new T.IcosahedronGeometry(1,1) :
      new T.SphereGeometry(1, w < .05 ? 6 : 10, w < .05 ? 4 : 7)).scale(w, h, d), x, y, z, a, tilt);
  const box = (mat, x, y, z, w, h, d, a = 0) => add(mat, new T.BoxGeometry(w, h, d), x, y, z, a);
  const band = (mat, r, h, wire) => add(mat, new T.TorusGeometry(r, wire, 8, 144), 0, h, 0, 0, Math.PI / 2);
  const disk = (mat, x, y, z, r, h, n = 48) => add(mat, new T.CylinderGeometry(r, r, h, n), x, y, z);
  const line = (mat, points, r, segments = 14) => add(mat, new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), segments, r, r<.022?3:5));

  // Square stone footing, volutes and the fluted vase beneath the bowls.
  box(stone,0,0.035,0,1.65,0.12,1.65,0.25);
  box(shadow,0,0.12,0,1.4,0.06,1.4,0.25);
  lathe(gold, [[0,0.14],[0.61,0.14],[0.61,0.21],[0.53,0.25],[0.36,0.3],[0.43,0.42],
    [0.42,0.57],[0.28,0.78],[0.255,0.93],[0.29,1.09],[0.39,1.24],[0.37,1.38],[0,1.38]]);
  for (const [r,h] of [[0.59,0.22],[0.4,0.31],[0.31,0.8],[0.38,1.22],[0.43,1.31]]) band(highlight,r,h,0.036);
  circle(6, a => {
    const path = [[0.42,0.48],[0.49,0.54],[0.52,0.44],[0.45,0.37],[0.36,0.41],[0.36,0.58],[0.31,0.73],[0.29,0.8]];
    line(highlight,path.map(([r,h]) => [sin(a)*r,h,cos(a)*r]),0.048,22);
    orb(gold,sin(a)*0.34,0.49,cos(a)*0.34,0.16,0.185,0.15,a);
    for(const k of [-1,1]) {
      const curve = [[.01,.31,.454],[.149,.434,.417],[.133,.562,.416],[.05,.647,.36],[.013,.776,.32]];
      line(highlight,curve.map(([u,y,r])=>[r*sin(a)+u*k*cos(a),y,r*cos(a)-u*k*sin(a)]),.024,14);
    }
    for(const dy of [0,.064,.128]) {
      const r=.49-dy*.27;
      line(gold,[-.105,0,.105].map(u=>[r*sin(a)+u*cos(a),.413+dy+u*u*3,r*cos(a)-u*sin(a)]),.018,7);
    }
  });
  circle(24, a => orb(highlight,sin(a)*0.294,1.05,cos(a)*0.294,0.024,0.17,0.03,a,0.28));

  const bowls = [[1.86,2,0.69,48],[1.17,2.83,0.48,36],[0.43,3.54,0.29,24]];
  bowls.forEach(([r,h,depth,count],i) => {
    const b = h - depth;
    const lip = [0.085,0.069,0.041][i];
    const contour = [[0.2,0],[0.35,0.09],[0.55,0.29],[0.73,0.53],[0.88,0.75],[0.97,0.81]];
    const path = contour.map(([x,y]) => [r*x,b+y*depth]);
    lathe(gold, [[0,b],...path,[r,h-lip],[r,h],[r-lip,h],[r*0.8,h-depth*0.24],[0,h-depth*0.4]],144);
    band(shadow,r-lip*0.43,h-lip*1.72,lip*0.54);
    band(highlight,r-lip*0.36,h-lip*0.35,lip*0.54);
    circle(count, a => {
      line(highlight,path.map(([x,y]) => [x*sin(a),y,x*cos(a)]),lip*0.37,8);
      const mid=a+Math.PI/count;
      orb(gold,(r+.014)*sin(mid),h-lip,(r+.014)*cos(mid),lip*.46,lip*.79,lip*.37,mid);
      for (const side of [-1,1]) {
        const angle = a + side * 0.85/count;
        const leaf = new T.SphereGeometry(1,8,5).scale(lip*0.5,lip*0.82,lip*0.47).rotateZ(-side*0.54);
        add(highlight,leaf,sin(angle)*r,h-lip,cos(angle)*r,angle);
      }
    });

    const top = i === 2 ? 3.99 : bowls[i+1][1]-bowls[i+1][2];
    const w = [0.31,0.188,0.11][i];
    lathe(gold, [[w,h-0.03],[w*0.91,h+0.07],[w*0.6,h+0.14],[w*0.58,top-0.12],[w,top-0.04],[w,top]]);
    band(highlight,w,h+0.035,0.03);
    band(shadow,w*.72,h+.119,.017);
    circle(16,a=>orb(highlight,w*.8*sin(a),h+.078,w*.8*cos(a),.023,.063,.029,a,-.53));
    band(highlight,w,top-0.035,0.03);
  });
  orb(gold,0,3.96,0,0.134,0.09,0.134);
  circle(10, a => orb(highlight,sin(a)*0.113,4.01,cos(a)*0.113,0.036,0.085,0.028,a,0.6));

  flush(model);
  const jets = floats.map(([x,z]) => [x*metres,z*metres]);
  for (const [x,z] of jets) {
    disk(stone,x,0.011,z,0.676,0.077);
    disk(iron,x,0.054,z,0.575,0.022);
    disk(shadow,x,0.083,z,0.225,0.028);
    circle(8, b => {
      disk(gold,x+.14*sin(b),.138,z+.14*cos(b),.022,.088,8);
      disk(iron,x+.26*sin(b),.063,z+.26*cos(b),.032,.05,8);
    },Math.PI/8);
    circle(8, b => {
      orb(yellow,x+0.464*sin(b),0.048,z+0.464*cos(b),0.178,0.037,0.292,b);
      orb(shadow,x+0.643*sin(b),0.082,z+0.643*cos(b),0.022);
    });
    lathe(iron,[[0.122,0.07],[0.085,0.21],[0.097,0.25],[0.09,0.28],[0,0.28]],24,x,z);
    disk(gold,x,0.22,z,0.099,0.038,24);
  }

  function flush(parent) {
    for (const [material,parts] of batches) {
      const mesh = new T.Mesh(mergeGeometries(parts),material);
      applySurface(mesh.geometry,material,maps);
      mesh.name = material.name;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
    batches.clear();
  }
  const pontoons=new T.Group();
  pontoons.name='Floating nozzles';
  flush(pontoons);
  model.add(pontoons);
  const banks = new T.Group();
  banks.name = 'Lenin Square';
  banks.scale.setScalar(metres);
  banks.add(buildBanks({add,box,lathe,orb,line,disk,finish,rand,iron,stone,wood,globe}));
  flush(banks);
  model.add(banks);
  const {clock,pickClock}=townClocks(banks,iron);
  // Sample only the sky above the horizon. Buildings and ground are modelled.
  const sky = new T.Mesh(new T.SphereGeometry(6,32,16),new T.ShaderMaterial({
    uniforms: { aurora:{value:0}, flow:{value:0}, night:{value:0}, panorama: {value:maps.sky}, available: {value:!!maps.sky} },
    side: T.BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix)*dir,1.)).xyww;
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform bool available;
      uniform float night, aurora, flow;
      varying vec3 dir;
      void main() {
        vec3 n=normalize(dir);
        float h=clamp(n.y,0.,1.);
        vec2 st=vec2(atan(n.z,n.x)*.15915494+.55, .559+asin(h)*.272);
        vec3 color=available ? textureLod(panorama,st,0.5).rgb : vec3(.6,.79,.92);
        vec3 cloud=mix(color,vec3(.69,.75,.81),.36);
        vec3 horizon=mix(vec3(.64,.72,.78),cloud,smoothstep(.0,.19,h));
        vec3 backdrop=mix(vec3(.009,.02,.025),vec3(.056,.097,.109),1.+n.y);
        // Integrate small stars over the pixel footprint during camera pans.
        vec2 cell=n.xz*68.;
        float seed=fract(sin(dot(floor(cell),vec2(13.7,51.13)))*4651.7);
        float footprint=max(.052,length(fwidth(cell)));
        float spot=length(fract(cell)-.5);
        float stars=step(.946,seed)*smoothstep(.1,.55,h)
          *(1.-smoothstep(.0,min(.5,footprint*1.35),spot))*pow(.052/footprint,2.);
        horizon=mix(horizon,horizon*vec3(.014,.028,.072)+stars*.8,night);
        if(aurora>.5) {
          float angle=atan(n.z,n.x);
          float drift=flow*.32;
          float band=h-.24-.07*sin(5.*angle+drift)-.024*sin(angle*11.-drift);
          float glow=exp(-abs(band)*9.)*smoothstep(-.095,.0,band);
          float curtain=.65+.22*sin(angle*53.+drift)+.13*sin(angle*113.-drift*2.);
          horizon+=mix(vec3(.016,.65,.36),vec3(.39,.11,.73),smoothstep(.0,.21,band))*curtain*glow;
        }
        gl_FragColor=vec4(mix(backdrop,horizon,smoothstep(-.38,-.045,n.y)),1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.name = 'Daylight';
  model.add(sky);
  // Anchor the shadow taps to the light instead of rotating the filter at
  // every screen pixel. Otherwise a pan makes still branches sparkle.
  const stablePCF=T.ShaderChunk.shadowmap_pars_fragment.replaceAll(
    'interleavedGradientNoise( gl_FragCoord.xy )','0.37');
  model.traverse(o=>{
    const m=o.material;
    if(!m?.isMeshStandardMaterial || !o.receiveShadow) return;
    const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-fixed-sun';
    m.onBeforeCompile=(shader,renderer)=>{
      compile.call(m,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',stablePCF);
    };
  });
  const water = createWater(model, bowls, jets, rand);
  sky.material.uniforms.flow=water.time;
  const seasons=createSeasons(model,water,sky,clock);
  return { model, seasons, pickClock, town:townSecrets(banks), animate: water.animate, dispose() { water.dispose(); maps.sky?.dispose(); } };
}
