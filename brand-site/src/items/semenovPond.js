import * as T from 'three';

// Metres, x along the long axis, z towards the cultural centre.
// Trace the shoreline independently of the two projecting staircases.
export const metres = 0.88;
export const floats = [[-0.1,-6.45],[5.6,-3.6],[5.6,4.7],[-0.45,5.75],[-6.85,0.93],[-4.45,-4.43]];
export function shoreline(pad = 0) {
  const shape = new T.Shape();
  const x = 35.8+pad, z = 15.1+pad, r = 3.1+pad;
  shape.moveTo(-x+r,-z);
  shape.lineTo(x-r,-z);
  shape.absarc(x-r,-z+r,r,-Math.PI/2,0);
  shape.lineTo(x,z-r);
  shape.absarc(x-r,z-r,r,0,Math.PI/2);
  shape.lineTo(-x+r,z);
  shape.absarc(-x+r,z-r,r,Math.PI/2,Math.PI);
  shape.lineTo(-x,-z+r);
  shape.absarc(-x+r,-z+r,r,Math.PI,Math.PI*1.5);
  return shape;
}

export function buildBanks({add,box,lathe,orb,line,disk,finish,rand,iron,stone,wood,globe}) {
  const {sin,cos,PI} = Math;
  const path = finish('Rose paving',0xb98d81);
  const grass = finish('Lawns',0x6a813e);
  const plank = finish('Weathered decking',0x837d78);
  const timber = finish('Timber fascia',0x8c704d);
  const asphalt = finish('Road surface',0x64666a);
  const ochre = finish('Canopy',0xdab43d);
  const bark = finish('Trunks',0x4c4031);
  const pale = finish('Limewash',0xe8e5da);
  const trim = finish('Stone coping',0xb3ada4);
  const board = finish('Deck nosing',0x8b8077);
  // Texture coordinates come from the assembled geometry, so joints continue
  // across adjoining pieces of the promenade.
  function surface(mat, scale, stagger, axis = 'xz') {
    mat.customProgramCacheKey = () => mat.name;
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n site = position;');
      shader.fragmentShader = 'varying vec3 site;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st = site.${axis} * vec2(${scale}) + vec2(.15,.43);
        st.x += mod(floor(st.y),2.) * ${stagger};
        vec2 edge = abs(fract(st)-.5);
        vec2 lines = 1.-smoothstep(vec2(.46),vec2(.5),edge);
        float tile = fract(sin(dot(floor(st),vec2(12.9898,78.233)))*4375.5);
        float grain = fract(sin(dot(floor(st*vec2(110.,15.)),vec2(25.95,39.17)))*1083.);
        float detail = 1.-smoothstep(.2,1.3,length(fwidth(st)));
        diffuseColor.rgb *= mix(.95,(.7+.3*min(lines.x,lines.y))*(.81+.22*tile+.16*grain),detail);
      `);
    };
  }
  surface(path,'2.6,4.9','0.5');
  surface(plank,'6.7,.32','0.');
  surface(timber,'6.7,0.22','0.','xy');
  surface(board,'.36,6.8','0.');
  surface(grass,'1.7,1.9','0.32');
  const top = 1.28;
  function slab(mat, outer, inner, y, depth) {
    if (inner) outer.holes.push(inner);
    const geo = new T.ExtrudeGeometry(outer,{depth,bevelEnabled:false,curveSegments:12});
    add(mat,geo.rotateX(-PI/2),0,y-depth,0);
  }
  const rectangle = (x,z) => new T.Shape([[-x,-z],[x,-z],[x,z],[-x,z]].map(v=>new T.Vector2(...v)));
  slab(asphalt,rectangle(57,32),rectangle(49,25),top-0.14,1.6);
  slab(path,rectangle(49,25),shoreline(2.95),top,1.56);
  slab(plank,shoreline(2.95),shoreline(),top,0.23);
  slab(timber,shoreline(3),shoreline(0.035),top-0.22,1.28);
  slab(board,shoreline(0.18),shoreline(-0.025),top+0.012,0.08);
  const rail = (x1,z1,x2,z2,floral=false) => {
    const length = Math.hypot(x2-x1,z2-z1);
    const a = -Math.atan2(z2-z1,x2-x1);
    const n = Math.ceil(length/1.94);
    for (const h of [0.1,0.93]) box(iron,(x1+x2)/2,top+h,(z1+z2)/2,length,0.043,0.048,a);
    if (floral) {
      // Forged flower stems on the two viewing platforms.
      const point = (t,y) => [x1+(x2-x1)*t,top+y,z1+(z2-z1)*t];
      for(const side of [-1,1]) {
        line(iron,[point(.5,.1),point(.5+side*.17,.46),point(.5+side*.49,.81)],.016,6);
        orb(iron,...point(.5+side*.22,.54),.075,.046,.075);
      }
      line(iron,[point(.5,.11),point(.44,.49),point(.51,.75)],.014,6);
      orb(iron,...point(.51,.75),.058);
    }
    for (let i=0;i<=n*7;i++) {
      const t = i/(n*7), x = x1+(x2-x1)*t, z = z1+(z2-z1)*t;
      if (i%7===0) {
        box(iron,x,top+.5,z,.063,1,.063,a);
        orb(iron,x,top+1.018,z,.054);
      } else if (!floral) box(iron,x,top+.51,z,.017,.84,.017,a);
    }
  };
  function bench(x,z,s) {
    for (const dx of [-1.04,1.04]) {
      for (const dz of [-.205,.205]) box(iron,x+dx,top+.23,z+dz,.07,.46,.085);
      box(iron,x+dx,top+.71,z+s*.24,.06,.58,.055);
      box(iron,x+dx,top+.426,z,.086,.055,.59);
    }
    for (let i=0;i<5;i++) box(wood,x,top+.48,z-.22+i*.11,2.77,.048,.095);
    for (let i=0;i<4;i++) box(wood,x,top+.625+i*.112,z+s*.222,2.77,.097,.046);
  }
  function lamp(x,z,triple=false) {
    const h = top+(triple ? 4.65 : 3.34);
    lathe(iron,[[.16,top],[.155,top+.21],[.1,top+.28],[.084,top+.7],[.05,top+.88],
      [.043,h-.4],[.093,h-.34],[.092,h-.3],[0,h-.3]],12,x,z);
    for (let i=0;i<(triple?3:1);i++) {
      const a = 2*PI*i/3, dx = triple ? .41*sin(a) : 0, dz = triple ? .41*cos(a) : 0;
      if (triple) line(iron,[[x,h-.61,z],[x+dx,h-.48,z+dz],[x+dx,h-.22,z+dz]],.03,7);
      const px = x+dx,pz = z+dz;
      orb(iron,px,h-.25,pz,.139,.086,.139);
      orb(globe,px,h,pz,.183,.256,.183);
      orb(iron,px,h+.212,pz,.116,.028,.116);
      orb(globe,px,h+.261,pz,.091,.101,.091);
      orb(iron,px,h+.359,pz,.021,.047,.021);
    }
  }
  for (const s of [-1,1]) {
    const mid = s<0 ? -1.6 : 0, width = s<0 ? 35.8 : 37.2;
    const left = mid-width/2, right = mid+width/2;
    for (let i=0;i<5;i++) {
      const y = top-i*.192, z = s*(14.74-i*.752);
      box(timber,mid,y/2-.117,z,width,y+.22,.753);
      box(board,mid,y-.029,z,width+.06,.058,.768);
      box(iron,mid,y-.065,z-s*.376,width,.026,.02);
    }
    rail(-32.7,s*15.19,left,s*15.19);
    rail(right,s*15.19,32.7,s*15.19);
    for (const k of [-1,1]) {
      const cx = k*32.7, cz = s*12;
      for(let j=0;j<5;j++) {
        const a = j*PI/10,b = (j+1)*PI/10;
        rail(cx+k*3.19*sin(a),cz+s*3.19*cos(a),cx+k*3.19*sin(b),cz+s*3.19*cos(b));
      }
    }
    // Segmental wooden overlooks cut into the short ends of the pond.
    const radius = 7.24, offset = 2.91, angle = Math.acos(offset/radius);
    const deck = new T.Shape();
    const cx = s*(35.8+offset);
    const rotation = s>0 ? PI : 0;
    deck.absarc(cx,0,radius,rotation-angle,rotation+angle);
    deck.closePath();
    slab(timber,deck,null,top-.08,top+.1);
    const cap = new T.Shape(deck.getPoints(32));
    slab(plank,cap,null,top,.09);
    for(let i=0;i<13;i++) {
      const a = rotation-angle+2*angle*i/13, b = a+2*angle/13;
      rail(cx+radius*cos(a),radius*sin(a),cx+radius*cos(b),radius*sin(b),true);
    }
    for (const k of [-1,1]) rail(s*35.89,k*6.63,s*35.89,k*12);
    for(const x of [-15.3,-3.87,7.56]) bench(x,s*19.22,s);
    for(const x of [-13.32,-1.89,9.54,20.97]) lamp(x,s*19.33);
    lamp(42*s,s*17.84,true);
    // Yellow circular swing shelters at either end.
    const x = 44.6*s;
    disk(ochre,x,top+3.1,0,3.54,.12,48);
    add(ochre,new T.CylinderGeometry(.13,3.54,.48,36),x,top+3.39,0);
    for (let j=0;j<8;j++) {
      const a = j*PI/4;
      const px = x+sin(a)*3.12,pz = cos(a)*3.12;
      disk(iron,px,top+1.54,pz,.046,3.08,8);
      if (j%2) continue;
      const b = a+PI/8;
      box(wood,x+2.8*sin(b),top+.52,2.8*cos(b),1.53,.1,.48,b);
      for(const da of [-.24,.24]) disk(iron,x+2.87*sin(b+da),top+1.8,2.87*cos(b+da),.016,2.56,6);
    }
  }
  // Procedural branch clusters. Every leaf shares the same geometry.
  const leafShape = new T.PlaneGeometry(1,1);
  // Several pointed leaves per twig, drawn into a single cutout texture.
  const pixels = new Uint8Array(96*96*4);
  for (let j = 0; j<17; j++) {
    const a = j*2.39, r = Math.sqrt(j/17)*30;
    for(let i=0;i<96*96;i++) {
      const dx = i%96-48-r*sin(a), dy = Math.floor(i/96)-48-r*cos(a);
      const u = (dx*cos(a)-dy*sin(a))/9, v = (dx*sin(a)+dy*cos(a))/17;
      if (Math.abs(u)+v*v > 1) continue;
      const shade = Math.round(153+49*(u+.55)+21*v);
      pixels.set([shade,shade,shade,255],i*4);
    }
  }
  const leafTexture = new T.DataTexture(pixels,96,96);
  leafTexture.generateMipmaps = true;
  leafTexture.magFilter = T.LinearFilter;
  leafTexture.minFilter = T.LinearMipmapLinearFilter;
  leafTexture.needsUpdate = true;
  const trees = [];
  function tree(x,z,h,r,clipped) {
    const y = top+h;
    trees.push({x,y,z,r,clipped});
    if (clipped) box(bark,x,top+.012,z,1.28,.026,1.28);
    lathe(bark,[[r*.086,top],[r*.065,top+.28],[r*.04,y]],9,x,z);
    if (!clipped) disk(pale,x,top+.54,z,r*.069,1.08,9);
    for(let i=0;i<7;i++) {
      const a = i*2.39;
      line(bark,[[x,y-h*.52,z],[x+.23*r*sin(a),y-h*.26,z+.23*r*cos(a)],
        [x+.66*r*sin(a),y+.28*r*rand(),z+.66*r*cos(a)]],r*.018,4);
    }
  }
  for(const s of [-1,1]) {
    for(const x of [-18.65,-7.22,4.21,15.64,27.07]) {
      if ((x===15.64 && s===-1) || (x===27.07 && s===-1)) continue;
      const rad = 1.59+rand()*.65;
      tree(x,s*19.52,2.1+rad*.81,rad,true);
    }
    for (const z of [-8,8]) tree(41*s,z,3.2,1.52,true);
    box(trim,0,top-.04,s*24.94,98,.12,.17);
  }
  box(grass,0,top+.02,-23.14,52,.065,3.53);
  box(grass,1,top+.02,23.14,27,.065,3.54);
  box(grass,27,top+.02,23.14,19,.065,3.54);
  box(grass,-48,top+.02,11.38,1.93,.065,9.9);
  for (let i=0;i<12;i++) tree(-24+i*4.38,-23+rand(),4+rand()*2.9,1.65+rand()*1.1,false);
  for (let i=0;i<8;i++) tree(-12+i*2.14,25+rand(),5+rand()*3.4,2.34+rand()*1.4,false);

  tree(28,23,4.65,2.66,false);
  // Background masses for the perimeter of Lenin Square. Only the elevations
  // facing the pond are detailed. The pond itself remains the focus.
  const cream = finish('Plasterwork',0xe2d6c3);
  const mustard = finish('Ochre stucco',0xcea654);
  const ochreBrick = finish('Cultural centre',0xe9ca97);
  const slate = finish('Roofing',0x67737f,.18,.64);
  const brick = finish('Brickwork',0x9e5942);
  const panes = finish('Window glass',0x374957,.46,.21);
  const park = finish('Park grass',0x52632d);
  slab(park,rectangle(128,114),rectangle(49,25),1.01,1.3);
  box(asphalt,0,1.068,-29.3,207,.12,8.52);
  box(asphalt,-55,1.066,0,9,.12,180);
  box(path,-63,1.1,0,6,.12,125);
  box(path,0,1.133,-37.4,176,.12,7.36);
  box(path,0,1.111,27,116,.139,5);
  box(path,49.2,1.12,-6,15,.11,38);
  box(park,5.5,1.175,29.3,18,.24,15);
  box(park,25.5,1.177,24,17,.24,5.4);
  box(path,-6.8,1.184,40,4,.09,32);
  box(path,4.6,1.265,32,2.1,.132,24,-.58);
  box(path,14.4,1.256,34,2.4,.136,22,.31);
  for (let i=0;i<23;i++) {
    const x = -47+i*3.86;
    tree(x,40+rand()*12,6+rand()*4,3.8+rand()*2.9,false);
  }
  for(const z of [-19,-11,-4,4,11,18,26]) {
    if (z>6) tree(-48+rand(),z,6.1+rand()*3.1,3.1+rand(),false);
    tree(64+rand()*3,z,6.1+rand()*4,3.3+rand()*1.5,false);
  }
  for(const x of [-71,-65,-43,-39,-12,-6,0,13,16,30,36,41,78]) {
    tree(x,-35+rand(),4.3+rand()*3.8,2.8+rand()*1.24,false);
  }
  function block(mat,x,z,yaw,width,depth,h,bays,floors) {
    // All coordinates relative to the centre of the principal facade.
    function part(m,u,y,d,w,hh,t) {
      box(m,x+u*cos(yaw)+d*sin(yaw),y+1.1,z-u*sin(yaw)+d*cos(yaw),w,hh,t,yaw);
    }
    part(mat,0,h/2,-depth/2,width,h,depth);
    part(stone,0,.33,-depth/2,width+.18,.66,depth+.2);
    part(cream,0,h-.3,-depth/2,width+.34,.24,depth+.31);
    part(cream,0,h-.66,-depth/2,width+.12,.105,depth+.11);
    part(slate,0,h-.03,-depth/2,width+.6,.23,depth+.65);
    const roof = new T.CylinderGeometry(.54,1,1,4).rotateY(PI/4).scale(width*.724,1.84,depth*.725);
    add(slate,roof,x-depth*.5*sin(yaw),h+2.01,z-depth*.5*cos(yaw),yaw);
    for(const k of [-1,1]) part(cream,k*(width*.5-.3),h/2,.055,.6,h,.14);
    for(let i=0;i<bays;i++) {
      const u = (i-(bays-1)/2)*(width-1.6)/bays;
      for(let j=0;j<floors;j++) {
        const loft = (h-.7)/floors, y = loft*(j+.53);
        const w = Math.min(1.63,(width-1.6)/bays*.52), hh = loft*.61;
        part(cream,u,y,.065,w+.28,hh+.26,.12);
        part(panes,u,y,.14,w,hh,.066);
        part(pale,u,y,.19,.06,hh,.06);
        part(pale,u,y+hh*.18,.2,w,.06,.062);
        part(pale,u,y-hh*.54,.17,w+.41,.112,.22);
      }
    }
    if (floors===2) part(cream,0,(h-.7)/2,.12,width,.16,.28);
  }
  block(mustard,-87,20,PI/2,39,16,9,13,2);
  block(cream,-68,-8,PI/2,16,22,8.6,5,2);
  block(brick,-86,-36,PI/2,17,17,7.3,5,2);
  block(cream,6,-41,0,10,12,6.7,3,2);
  block(cream,62,-42,0,54,10,7,17,2);
  block(brick,-36,-54,0,37,17,8,11,2);
  block(ochreBrick,21.2,27.5,PI,13.8,12,9.3,5,2);
  block(ochreBrick,51.4,26.8,PI,13.8,12,9.3,5,2);
  block(ochreBrick,36.3,36.1,PI,17.1,23,11.1,5,2);
  block(ochreBrick,11.4,44,-PI/2,11,24,10.5,4,2);
  block(ochreBrick,13,67,-PI/2,26,13,10.5,7,2);
  for (const z of [-18,-11,-4,3]) tree(-49.3,z,3.56,1.93,true);
  for (const z of [18,25,32,39,46,53]) tree(-71,z,7.56,4.23,false);
  for (const z of [-16,4,19]) tree(53.8,z,4.1,2.1,true);
  for (const x of [-48,-32,37,43]) tree(x,23,6,3.4,false);
  for (let i=0;i<13;i++) tree(-96+rand()*3,-53+9*i,6.4+rand()*6,3.53+rand()*2.9,false);
  const leafMaterial = finish('Linden foliage',0xffffff);
  leafMaterial.side = T.DoubleSide;
  leafMaterial.map = leafTexture;
  leafMaterial.alphaTest = .38;
  const leafCount = (x,z) => (Math.abs(x)>46 || Math.abs(z)>32) ? 225 : 315;
  const count = trees.reduce((v,t)=>v+leafCount(t.x,t.z),0);
  const canopy = new T.InstancedMesh(leafShape,leafMaterial,count);
  canopy.name = 'Foliage';
  canopy.castShadow = canopy.receiveShadow = true;
  const dummy = new T.Object3D();
  const c = new T.Color();
  let idx = 0;
  const interior = finish('Shaded crowns',0x30421a);
  for (const {x,y,z,r,clipped} of trees) {
    const height = clipped ? .8 : 1.34;
    orb(interior,x,y,z,.82*r,.77*r*height,.82*r);
    for(let i=0;i<leafCount(x,z);i++) {
      const a = rand()*2*PI, b = rand()*2-1, s = Math.sqrt(1-b*b);
      const l = r*(.77+.22*rand()+.065*sin(7*a)*sin(9*b));
      const size = r*(.27+.26*rand());
      dummy.position.set(x+s*l*sin(a),y+b*l*height,z+s*l*cos(a));
      dummy.rotation.set(rand()*PI,a+rand(),rand()*2*PI);
      dummy.scale.set(size,size*1.35,size);
      dummy.updateMatrix();
      canopy.setMatrixAt(idx,dummy.matrix);
      c.setHSL(.223+rand()*.055,.43+rand()*.24,.056+.118*rand()+.075*(1+b));
      canopy.setColorAt(idx++,c);
    }
  }
  return canopy;
}
