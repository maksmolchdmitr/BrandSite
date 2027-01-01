import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createWater } from './fountainWater.js';

const tau = Math.PI * 2;
const { sin, cos } = Math;
const circle = (count, draw, offset = 0) => {
  for (let i = 0; i < count; i++) draw(offset + i * tau / count, i);
};

// A cutaway of the town pond. Dimensions are relative to the main bowl.
export function createFountain() {
  const model = new T.Group();
  model.name = 'Semyonov';
  model.scale.setScalar(0.39);
  let seed = 431;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const batches = new Map();
  function finish(name, color, metalness = 0, roughness = 0.7) {
    return new T.MeshStandardMaterial({ name, color, metalness, roughness });
  }
  const gold = finish('Gilt bronze', 0xe7a342, 0.69, 0.31);
  const highlight = finish('Bright edges', 0xffce68, 0.66, 0.22);
  const shadow = finish('Antique gold', 0x9e521c, 0.67, 0.37);
  const plinth = finish('Deep green enamel', 0x123438, 0.35, 0.3);
  const stone = finish('Granite', 0x968276);
  const steps = finish('Limestone', 0xc3ac98);
  const iron = finish('Iron', 0x293232, 0.63, 0.42);
  const wood = finish('Oiled larch', 0xa45528);
  const globe = finish('Opaline glass', 0xfff5dc, 0.06, 0.24);
  const yellow = finish('Sunflower pontoons', 0xffc51a, 0.15, 0.35);
  const leaves = [0x225447, 0x39724c, 0x699532, 0x98b63c, 0xc3ca54].map(c => finish('Linden', c));

  const pose = new T.Object3D();
  function add(material, geometry, x = 0, y = 0, z = 0, yaw = 0, tilt = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(tilt, yaw, 0, 'YXZ');
    pose.updateMatrix();
    geometry.applyMatrix4(pose.matrix);
    geometry.deleteAttribute('uv');
    if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }
  const lathe = (mat, path, n = 96, x = 0, z = 0) =>
    add(mat, new T.LatheGeometry(path.map(([r, h]) => new T.Vector2(r, h)), n), x, 0, z);
  const orb = (mat, x, y, z, w, h = w, d = w, a = 0, tilt = 0) =>
    add(mat, new T.SphereGeometry(1, 10, 7).scale(w, h, d), x, y, z, a, tilt);
  const box = (mat, x, y, z, w, h, d, a = 0) => add(mat, new T.BoxGeometry(w, h, d), x, y, z, a);
  const band = (mat, r, h, wire) => add(mat, new T.TorusGeometry(r, wire, 8, 144), 0, h, 0, 0, Math.PI / 2);
  const disk = (mat, x, y, z, r, h, n = 48) => add(mat, new T.CylinderGeometry(r, r, h, n), x, y, z);
  const line = (mat, points, r, segments = 14) => add(mat, new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), segments, r, 6));

  // Enamelled display stand and its brass mouldings.
  lathe(plinth, [[0,-0.75],[4.81,-0.75],[4.96,-0.68],[4.96,-0.57],[5.12,-0.53],
    [5.16,-0.46],[5.16,-0.11],[5.22,-0.05],[5.22,0.06],[5.13,0.13],[5,0.13],[4.99,-0.1],[0,-0.1]], 180);
  for (const [r, h, size] of [[4.92,-0.67,0.046],[5.11,-0.53,0.045],[5.16,-0.42,0.012],
    [5.16,-0.16,0.012],[5.2,0.03,0.046],[5.04,0.122,0.026]]) band(gold, r, h, size);
  circle(72, (a, i) => {
    const r = 5.159;
    orb(i % 3 ? shadow : highlight, sin(a)*r,-0.29,cos(a)*r,0.026,i % 3 ? 0.026 : 0.076,0.018,a);
  });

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
    band(highlight,w,top-0.035,0.03);
  });
  orb(gold,0,3.96,0,0.134,0.09,0.134);
  circle(10, a => orb(highlight,sin(a)*0.113,4.01,cos(a)*0.113,0.036,0.085,0.028,a,0.6));

  const floats = [];
  circle(6, a => {
    const x = 3.18*sin(a), z = 3.18*cos(a);
    floats.push([x,z]);
    disk(shadow,x,0.036,z,0.422,0.084);
    circle(6, b => {
      orb(yellow,x+0.295*sin(b),0.103,z+0.295*cos(b),0.146,0.063,0.25,b);
      orb(highlight,x+0.415*sin(b),0.146,z+0.415*cos(b),0.025);
    });
    lathe(iron,[[0.122,0.08],[0.085,0.21],[0.097,0.25],[0.09,0.28],[0,0.28]],24,x,z);
    disk(gold,x,0.22,z,0.099,0.038,24);
  }, Math.PI/6);

  // The promenade occupies one bank, leaving the opposite shore open for viewing.
  function arc(mat, inside, outside, height, start, end, bottom = -0.025) {
    const points = [[inside,bottom],[outside,bottom],[outside,height],[inside,height],[inside,bottom]];
    add(mat,new T.LatheGeometry(points.map(p => new T.Vector2(...p)),64, start,end-start));
    for (const a of [start,end]) {
      const r = (inside+outside)/2;
      box(mat,sin(a)*r,(height+bottom)/2,cos(a)*r,0.012,height-bottom,outside-inside,a);
    }
  }
  const pi = Math.PI;
  arc(stone,4.28,5.08,0.33,pi-1.42,pi+1.42);
  const lanterns = [];
  for (const sign of [-1,1]) {
    const side = pi+sign*0.87;
    arc(steps,4.245,5.095,0.375,side-0.55,side+0.55,0.33);
    for (let i = 0; i <= 8; i++) {
      const a = side-0.54+0.135*i;
      box(stone,4.66*sin(a),0.375,4.66*cos(a),0.012,0.004,0.82,a);
    }
    const a = pi+sign*0.64;
    const local = (r,u) => [r*sin(a)+u*cos(a),r*cos(a)-u*sin(a)];
    for (const u of [-0.42,0.42]) {
      for (const r of [4.52,4.83]) {
        const [x,z] = local(r,u);
        box(iron,x,0.53,z,0.045,0.316,0.045,a);
        if (r > 4.7) box(iron,x,0.83,z,0.044,0.43,0.04,a);
      }
    }
    for (let i = 0; i < 4; i++) {
      const [x,z] = local(4.5+0.1*i,0);
      box(wood,x,0.69,z,1.17,0.05,0.087,a);
      const [bx,bz] = local(4.816,0);
      box(wood,bx,0.781+0.082*i,bz,1.17,0.069,0.045,a);
    }
    for (const offset of [0.37,1.32]) {
      const x = -sign*4.55*sin(offset), z = -4.55*cos(offset);
      lathe(iron,[[0.109,0.37],[0.11,0.473],[0.065,0.53],[0.06,0.76],[0.034,0.87],
        [0.028,2.12],[0.085,2.16],[0.105,2.2],[0,2.2]],16,x,z);
      disk(gold,x,0.77,z,0.073,0.043,16);
      orb(globe,x,2.32,z,0.134,0.164,0.134);
      lanterns.push([x,2.32,z]);
      orb(iron,x,2.469,z,0.063,0.042,0.063);
      orb(gold,x,2.51,z,0.024,0.047,0.024);
    }
    for (const [angle,height,radius] of [[1.04,2.32,0.92],[1.21,1.89,0.66]]) {
      const x = sign*4.76*sin(angle), z = -4.76*cos(angle);
      disk(iron,x,0.42,z,0.29,0.1,24);
      lathe(wood,[[0.098,0.38],[0.072,0.52],[0.045,height]],10,x,z);
      circle(6, b => line(wood,[[x,1.03,z],[x+0.18*sin(b),height-0.5,z+0.18*cos(b)],
        [x+0.42*sin(b),height,z+0.42*cos(b)]],0.027,5));
      orb(leaves[0],x,height,z,radius*0.88,radius*0.77,radius*0.88);
      for (let i=0; i<680; i++) {
        const y = rand()*2-1, a = tau*rand(), s = Math.sqrt(1-y*y);
        const length = radius*(0.78+0.23*rand()), k = 0.043+rand()*0.094;
        const color = Math.floor(T.MathUtils.clamp(1.48+y*1.63-s*sin(a)*0.64+rand()*1.36,0,4));
        const tuft = new T.IcosahedronGeometry(k).scale(0.89,0.78,1.19);
        add(leaves[color],tuft,x+s*length*sin(a),height+y*length*0.86,z+s*length*cos(a),a,-Math.asin(y));
      }
    }
  }
  for (let i=0; i<4; i++) arc(i%2 ? steps : stone,3.89+i*0.17,4.06+i*0.17,0.105+0.09*i,pi-0.32,pi+0.32);
  arc(steps,4.57,5.09,0.375,pi-0.32,pi+0.32,0.33);

  // Static geometry is batched once, including all of the individual leaves.
  for (const [material,parts] of batches) {
    const mesh = new T.Mesh(mergeGeometries(parts),material);
    mesh.name = material.name;
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
  }
  batches.clear();
  const water = createWater(model, bowls, floats, rand);
  const shade = new T.Mesh(new T.PlaneGeometry(12.3,12.3),new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv - .5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      void main() {
        gl_FragColor = vec4(.006,.009,.014,.52*(1.-smoothstep(.35,.50,length(v))));
      }`,
  }));
  shade.rotation.x = -Math.PI/2;
  shade.position.y = -0.759;
  shade.name = 'Contact shadow';
  model.add(shade);
  const halos = new T.Group();
  halos.name = 'Lamp halos';
  const halo = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv - .5;
        vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
        center.xy += position.xy * .56;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 v;
      void main() {
        gl_FragColor = vec4(1.,.61,.19, .45 * pow(max(0.,1.-length(v)*2.), 3.));
      }`,
  });
  const panel = new T.PlaneGeometry();
  for (const position of lanterns) {
    const light = new T.Mesh(panel,halo);
    light.position.set(...position);
    light.renderOrder = 2;
    halos.add(light);
  }
  model.add(halos);
  function setNight(night) {
    halos.visible = night;
    gold.emissive.setHex(night ? 0x602704 : 0);
    highlight.emissive.setHex(night ? 0x8e490e : 0);
    globe.emissive.setHex(night ? 0xffa43e : 0xffecbf);
    globe.emissiveIntensity = night ? 3.8 : 0.22;
    water.night.value = Number(night);
  }
  return { model, setNight, animate: water.animate, dispose: water.dispose };
}
