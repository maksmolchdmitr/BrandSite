import * as T from 'three';
import { buildPerimeter } from './semenovArchitecture.js';
import { treeCrowns } from './semenovMaterials.js';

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
  const path = finish('Rose paving',0xfff0ec);
  const grass = finish('Lawns',0x9aca60);
  const plank = finish('Weathered decking',0xf3f3ff);
  const timber = finish('Timber fascia',0xb6b9b8);
  const asphalt = finish('Road surface',0xafc5d6);
  const ochre = finish('Canopy',0xdab43d);
  const bark = finish('Trunks',0xc0c6d1);
  const pale = finish('Limewash',0xe8e5da);
  const trim = finish('Stone coping',0xb3ada4);
  const board = finish('Deck nosing',0xeef1f6);
  const logs = finish('Roundwood',0xfff9df);
  const gap = finish('Under the decking',0x1d2121);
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
  slab(timber,shoreline(3),shoreline(0.035),top-0.22,.47);
  slab(gap,shoreline(3),shoreline(.83),top-.64,.71);
  for (const s of [-1,1]) box(board,0,top+.007,s*17.98,65.6,.026,.13);
  // Half-round timber cladding with an open shadow gap above the water.
  function fascia(x1,z1,x2,z2,y0,y1) {
    const length = Math.hypot(x2-x1,z2-z1);
    const n = Math.ceil(length/.142);
    for(let i=0;i<n;i++) {
      const t = (i+.5)/n;
      const x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;
      const height = y1-y0+.015*Math.sin(i*42.3);
      disk(logs,x,y1-height/2,z,length/n*.513,height,8);
      if (i%18===8 && y0>.18) box(stone,x,y0/2-.012,z,.088,y0+.058,.088);
    }
  }
  slab(board,shoreline(0.18),shoreline(-0.025),top+0.012,0.08);
  const rail = (x1,z1,x2,z2,floral=true) => {
    fascia(x1,z1,x2,z2,.58,top-.084);
    const length = Math.hypot(x2-x1,z2-z1);
    const a = -Math.atan2(z2-z1,x2-x1);
    const n = Math.max(1,Math.round(length/2.84));
    for (const h of [.035,.931,.977]) box(iron,(x1+x2)/2,top+h,(z1+z2)/2,length,.018,.033,a);
    for (let i=0;i<=n;i++) {
      const x=x1+(x2-x1)*i/n, z=z1+(z2-z1)*i/n;
      box(iron,x,top+.51,z,.058,1.02,.058,a);
      orb(iron,x,top+1.04,z,.037);
    }
    for (let i=0;i<n;i++) {
      const at = (u,h) => {
        const t=(i+u)/n;
        return [x1+(x2-x1)*t,top+h,z1+(z2-z1)*t];
      };
      for(let j=1;j<18;j++) {
        const t=j/18, y=.04+.56*Math.sin(Math.PI*Math.abs(t-.5))**2;
        box(iron,...at(t,(.931+y)/2),.011,.931-y,.011,a);
        if (j%3===0) orb(iron,...at(t,.951),.018);
      }
      if (!floral) continue;
      for(const mirror of [1,-1]) {
        const pos=(u,h)=>at(mirror===1?u:1-u,h);
        const curl=(pts,r=.008)=>line(iron,pts.map(([u,h])=>pos(u,h)),r,13);
        curl([[.5,.04],[.38,.14],[.22,.48],[.13,.575],[.03,.54],[.06,.46],[.085,.51]]);
        curl([[.035,.04],[.14,.085],[.204,.21],[.16,.32],[.125,.21]]);
        curl([[.32,.04],[.25,.1],[.2,.3],[.29,.34],[.32,.22],[.275,.21]]);
        curl([[.02,.12],[.04,.21],[.095,.24],[.14,.09]]);
        const [x,y,z] = pos(.43,.64);
        const sign=mirror;
        for (const [w,h,angle] of [[.06,.124,.74],[.052,.083,-.52]]) {
          add(iron,new T.SphereGeometry(1,7,5).scale(w,h,.009).rotateZ(sign*angle),
            x+sign*(angle>0?-.04:.03)*cos(a),y+(angle>0?.02:-.03),z-sign*(angle>0?-.04:.03)*sin(a),a);
        }
      }
    }
  };
  function bench(x,z,s) {
    for (const dx of [-1.04,1.04]) {
      for (const dz of [-.205,.205]) box(iron,x+dx,top+.23,z+dz,.07,.46,.085);
      box(iron,x+dx,top+.71,z+s*.24,.06,.58,.055);
      box(iron,x+dx,top+.426,z,.086,.055,.59);
    }
    for (const side of [-1,1]) {
      line(iron,[[x+side*1.04,top+.36,z-.23],[x+side*1.04,top+.688,z-.18],
        [x+side*1.04,top+.72,z+.18],[x+side*1.04,top+.38,z+.23]],.023,8);
    }
    const bx=x+1.82;
    add(iron,new T.CylinderGeometry(.238,.166,.585,8),bx,top+.34,z);
    disk(gap,bx,top+.635,z,.208,.006,8);
    for(const side of [-1,1]) box(iron,bx+.215*side,top+.334,z,.023,.67,.025);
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
      box(gap,mid,y-.125,z,width,.18,.72);
      if (i===4) fascia(left,z-s*.33,right,z-s*.33,.064,y-.045);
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
    slab(timber,deck,null,top-.08,.59);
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
  const trees = [];
  function tree(x,z,h,r,clipped) {
    const y = top+h;
    trees.push({x,y,z,r,clipped});
    if (clipped) box(bark,x,top+.012,z,1.28,.026,1.28);
    lathe(bark,[[r*.086,top],[r*.065,top+.28],[r*.04,y]],9,x,z);
    if (!clipped) disk(pale,x,top+.54,z,r*.069,1.08,9);
    for(let i=0;i<6;i++) {
      const a = i*2.39;
      line(bark,[[x,y-h*.52,z],[x+.23*r*sin(a),y-h*.26,z+.23*r*cos(a)],
        [x+.66*r*sin(a),y+.28*r*rand(),z+.66*r*cos(a)]],r*.018,4);
    }
  }
  for(const s of [-1,1]) {
    for(const x of [-18.65,-7.22,4.21,15.64,27.07]) {
      if ((x===15.64 && s===-1) || (x===27.07 && s===-1)) continue;
      const rad = 1.75+rand()*.49;
      tree(x,s*19.52,2.06+rad*.75,rad,true);
    }
    for (const z of [-8,8]) tree(41*s,z,3.2,1.52,true);
    box(trim,0,top-.04,s*24.94,98,.12,.17);
  }
  box(grass,0,top+.02,-23.14,52,.065,3.53);
  box(grass,1,top+.02,23.14,27,.065,3.54);
  box(grass,27,top+.02,23.14,19,.065,3.54);
  box(grass,-48,top+.02,11.38,1.93,.065,9.9);
  for (let i=0;i<12;i++) tree(-24+i*4.38,-23+rand(),3.6+rand()*4.6,1.92+rand()*1.38,false);
  for (let i=0;i<8;i++) tree(-12+i*2.14,25+rand(),5+rand()*3.4,2.34+rand()*1.4,false);

  tree(28,23,4.65,2.66,false);
  const park = finish('Park grass',0x8bc270);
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
    if (z>9 || z<-14) tree(64+rand()*3,z,7.8+rand()*3,3.2+rand()*1.5,false);
  }
  for(const x of [-71,-65,-43,-39,-12,-6,0,13,16,30,36,41,78]) {
    tree(x,-35+rand(),4.3+rand()*3.8,2.8+rand()*1.24,false);
  }
  buildPerimeter({add,box,orb,disk,line,finish,rand,pale,stone,iron});
  box(asphalt,101,1.066,0,9,.12,162);
  box(path,110,1.083,2,9,.126,75);
  box(path,78,1.034,1,44,.075,33);
  for (const z of [-40,-31,-22,-12,11,23,32]) tree(92,z,5.86+rand()*2.2,3.54,false);
  for (const z of [-18,-11,-4,3]) tree(-49.3,z,3.36,1.73,true);
  for (const z of [18,25,32,39,46,53]) tree(-71,z,7.56,4.23,false);
  for (const z of [-16,4,19]) tree(53.8,z,4.1,2.1,true);
  for (const x of [-48,-32,37,43]) tree(x,23,6,3.4,false);
  for (let i=0;i<13;i++) tree(-96+rand()*3,-53+9*i,6.4+rand()*6,3.53+rand()*2.9,false);
  for (let i=0;i<17;i++) tree(-101+rand()*4,-61+i*7.9,8+rand()*5.6,4.7,false);
  for (let i=0;i<16;i++) tree(-84+i*11,-86+rand()*4,9+rand()*4.1,5.53,false);
  for (const x of [51,54,60]) tree(x,-20+rand()*4,9.3+rand()*2.4,3.3,false);
  tree(-9.45,21.9,6.3,4.14,false);
  tree(-47.5,5.7,7.8,5.28,false);
  tree(-46.5,11.9,8.2,4.13,false);
  tree(37.8,-12.1,8.12,3.25,false);
  tree(43,-15.6,8.85,3.9,false);
  tree(52,-24.3,8.24,2.91,false);
  tree(83,-8.4,6.32,3.18,false);
  for(let i=0;i<11;i++) tree(103+rand()*6,-54+i*9,8+rand()*3,3.5+rand()*1.1,false);
  // Trees behind the path cast broken shade over the long viewing deck.
  tree(-9.8,19.92,5.6,3.55,false);
  const canopy = treeCrowns(trees,rand,finish,orb);
  // Diffuse occlusion immediately below the trunks, benches and hedgerows.
  const contacts = new T.Group();
  contacts.name = 'Planting and shadows';
  contacts.add(canopy);
  const spots = trees.map(t => [t.x,t.z,t.r*1.62,t.r*1.62,t.clipped?1.297:1.335]);
  for(const s of [-1,1]) for(const x of [-15.3,-3.87,7.56]) spots.push([x,s*19.22,4.9,1.6,1.296]);
  const occlusion = new T.InstancedMesh(new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false,
      vertexShader:`
        varying vec2 offset;
        void main(){
          offset=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 offset;
        void main(){
          gl_FragColor=vec4(.023,.026,.031,.61*pow(max(1.-2.*length(offset),0.),2.));
        }`,
    }),spots.length);
  occlusion.name='Contact shading';
  const pivot=new T.Object3D();
  pivot.rotation.x=-PI/2;
  spots.forEach(([x,z,w,d,y],i)=>{
    pivot.position.set(x,y,z);
    pivot.scale.set(w,d,1);
    pivot.updateMatrix();
    occlusion.setMatrixAt(i,pivot.matrix);
  });
  contacts.add(occlusion);
  return contacts;
}
