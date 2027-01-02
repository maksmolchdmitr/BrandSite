import * as T from 'three';
import { buildRoads, onRoad, promenade } from './semenovRoads.js';
import { winterTwigs, lanternPools } from './semenovSeasons.js';
import { buildPlinth, buildDistrict, streetClearance } from './semenovDistrict.js';
import { buildPark } from './semenovPark.js';
import { buildPerimeter, hallClearance } from './semenovArchitecture.js';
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
  const path = finish('Rose paving',0xf9dfcd);
  const grass = finish('Lawns',0x688439);
  const plank = finish('Weathered decking',0xf3f3ff);
  const timber = finish('Timber fascia',0xb6b9b8);
  const asphalt = finish('Road surface',0xc7d7e8);
  const ochre = finish('Canopy',0xb0a34e);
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
  slab(path,promenade(),shoreline(2.95),top,1.56);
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
  const lamps=[];
  function lamp(x,z,triple=false) {
    lamps.push([x,z]);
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
      box(board,mid,y-.024,z,width+.06,.058,.768);
      box(iron,mid,y-.065,z-s*.376,width,.026,.02);
      box(gap,mid,y+.013,z+s*.359,width,.006,.047);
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
    if(s>0) bench(18.86,19.22,s);
    for(const x of [-13.32,-1.89,9.54,20.97]) lamp(x,s*19.33);
    lamp(s>0?39.12:-41,s>0?-17.42:16.85,true);
    if(s<0) lamp(-38.3,-21.38,true);
    // From above the yellow canopy is elongated parallel to the short bank.
    // The street panorama shows suspended timber seats with high slatted backs.
    const sx = (s>0?47.12:46.32)*s;
    const sz = s>0 ? -.21 : 2.4;
    add(ochre,new T.CylinderGeometry(1,1,.105,48).scale(2.21,1,4.59),sx,top+2.87,sz);
    add(ochre,new T.CylinderGeometry(.13,1,.21,48).scale(2.21,1,4.59),sx,top+3.027,sz);
    for(let i=0;i<20;i++) {
      const a=i*PI/10;
      line(trim,[[sx,top+3.13,sz],[sx+2.21*sin(a),top+2.914,sz+4.59*cos(a)]],.018,1);
    }
    for(const k of [-1,1]) {
      for(const dz of [-2.84,0,2.84]) {
        disk(iron,sx+1.17*k,top+1.43,sz+dz,.066,2.86,10);
        disk(iron,sx+1.17*k,top+.035,sz+dz,.112,.07,10);
      }
      for(const side of [-1,1]) {
        const x=sx+.77*k, z=sz+side*1.41;
        for (let i=0;i<5;i++) {
          box(wood,x+k*(i-2)*.108,top+.52,z,.093,.055,1.66);
          box(wood,x-k*(.26+.021*i),top+.604+i*.108,z,.058,.094,1.66);
        }
        for(const dz of [-.77,.77]) {
          const u=z+dz;
          line(iron,[[x+k*.235,top+.5,u],[x,top+.77,u],[x,top+2.85,u]],.017,4);
          line(iron,[[x+k*.24,top+.48,u],[x-k*.26,top+.48,u],[x-k*.37,top+1.06,u]],.029,6);
        }
      }
    }
  }
  const trees = [];
  const tips=[];
  function tree(x,z,h,r,clipped) {
    // A tilted leaf card can extend up to 1.7 crown radii. Keep a
    // further metre free for eaves, downpipes and the entrance canopy.
    r = Math.min(r, (Math.min(hallClearance(x,z),streetClearance(x,z))-1)/1.73);
    if (r<1 || onRoad(x,z) || trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.76)) return;
    // The avenue branches low above the whitewash. The former height
    // floor grew with crown width and left a clear gap over the hedge.
    const low=Math.abs(z+23)<2.7;
    const y = top+(clipped ? h : Math.max(low?Math.min(h,5.92):h*.89,r*1.12+1.05));
    trees.push({x,y,z,r,clipped});
    if (clipped) box(grass,x,top+.012,z,1.76,.026,1.76);
    const radius=clipped ? .108 : Math.min(.226,r*(.038+.009*cos(x*13+z)));
    const wash=clipped?0:1.04+.18*sin(3*x-z);
    const split=top+wash;
    // Continuous taper avoids a second coincident cylinder near the roots.
    if(!clipped) lathe(pale,[[radius*1.74,1],[radius*1.22,top+.2],[radius,split]],10,x,z);
    lathe(bark,[[radius,clipped?1:split],[radius*.93,split+.25],[radius*.51,y]],10,x,z);
    tips.push([x,y,z,r,rand()*6.28,clipped]);
    for(let i=0;i<6;i++) {
      const a = i*2.39+x*11.3;
      const arm = (.54+.15*sin(a*7.1))*r;
      const end=[x+arm*sin(a),y+r*(.63*rand()-.29),z+arm*cos(a)];
      tips.push([...end,r,a,clipped]);
      const start = y-h*(clipped?.24:.53+.13*cos(a));
      const bend=a+.58*cos(a*3.1);
      const elbow=[x+.28*r*sin(bend),start+(end[1]-start)*(.54+.14*sin(a)),z+.28*r*cos(bend)];
      line(bark,[[x,start,z],elbow,end],radius*.38,5);
      if(!clipped) {
        const second=[x+arm*sin(a+.84),y+r*(.094+.24*sin(a*1.15)),z+arm*cos(a+.84)];
        line(bark,[elbow,second],radius*.23,3);
        for(const s of [-1,1]) {
          const u=a+.84+.76*s;
          line(bark,[second,[second[0]+r*.23*sin(u),second[1]+r*(.33+.13*sin(u)),second[2]+r*.23*cos(u)]],radius*.105,2);
        }
      }
    }
  }
  for(const s of [-1,1]) {
    for(const x of [-18.65,-7.22,4.21,15.64,27.07]) {
      if ((x===15.64 && s===-1) || (x===27.07 && s===-1)) continue;
      const rad = x===27.07 && s>0 ? 1.28 : (x===-7.22 && s>0 ? 3.17 : 2.02)+rand()*.39;
      tree(x,s*19.52,1.67+rad*.68,rad,true);
    }
    for (const z of [-8,8]) tree(40*s,z,2.96,2.08,true);
    box(trim,s<0?-5:0,top-.04,s*24.82,s<0?61:92,.12,.15);
  }
  box(grass,0,top+.02,-23.14,52,.065,3.53);
  box(grass,1,top+.02,23.14,27,.065,3.54);
  box(grass,27,top+.02,23.14,19,.065,3.54);

  for(const x of [-23.8,-19.7,-14.5,-8.7,-5.7,-1.4,4.7,11.63,15.2]) {
    tree(x,-23+rand(),6.2+rand()*1.3,3.42+rand()*.88,false);
  }
  // The gaps between whitewashed trunks contain low planting, not a row
  // of mature trees. Keep the bushes below the canopy sightline.
  const hedge=finish('Roadside hedge',0x4c6a2c);
  for(let i=0;i<78;i++) {
    const x=-25+i*.61;
    const height=1.86+.14*cos(i*.49)+.11*sin(i*.13);
    orb(hedge,x,height,-23,.58,.49,.59);
    trees.push({x,y:height+.05,z:-22.71-rand()*.52,r:.85+rand()*.29,shrub:true});
  }
  for (let i=0;i<5;i++) tree(-12+i*2.69,24+rand(),6+rand()*3.4,2.34+rand()*1.4,false);

  tree(28,22.58,2.55,1.38,true);
  const park = finish('Park grass',0x658442);
  buildPlinth({add,finish,park,rectangle,slab});


  const chalk=finish('White kerbstones',0xf3ecd1);
  buildRoads({slab,finish,asphalt,box,iron,grass});
  const black=finish('Painted kerbstones',0x4b4d46);

  // Summer street view, sign beside the spruce and the road junction.
  const blue=finish('Crossing blue',0x104dad);
  const yellow=finish('Reflective surround',0xd3ed39);
  for(const [x,z,yaw] of [[25.95,-23.95,PI/2],[-40.2,-21.92,-PI/2],[-61.55,12.37,PI/2],[-49.82,20.55,-PI/2]]) {
    disk(iron,x,2.68,z,.038,3.12,8);
    box(yellow,x,4.14,z,.83,.83,.057,yaw);
    for(const k of [-1,1]) {
      box(blue,x+k*.033,4.14,z,.672,.672,.018,yaw);
      const triangle=new T.Shape([new T.Vector2(-.3,-.25),new T.Vector2(.3,-.25),new T.Vector2(0,.27)]);
      add(chalk,new T.ShapeGeometry(triangle),x+k*.048,4.14,z,k*PI/2);
      const m=x+k*.057;
      orb(iron,m,4.226,z,.029);
      line(iron,[[m,4.19,z],[m,4.082,z-.022],[m,3.99,z+.083]],.016,3);
      line(iron,[[m,4.082,z-.022],[m,3.99,z-.109]],.016,1);
      for(let j=-2;j<3;j++) box(iron,m,3.957,z+j*.088,.012,.033,.053);
    }
  }

  // Back of the triangular give-way sign visible from the far bank.
  const post=finish('Galvanised signs',0x696963,.27,.54);
  disk(post,-47.47,3.03,-17.91,.039,3.7,10);
  const triangle = new T.Shape([[-.49,.29],[.49,.29],[0,-.55]].map(p=>new T.Vector2(...p)));
  add(post,new T.ExtrudeGeometry(triangle,{depth:.052,bevelEnabled:false}),-47.47,5.08,-17.91,-1.19);
  for(const y of [3.71,4.17]) box(post,-47.47,y,-17.91,.72,.36,.069,-1.19);
  disk(iron,-46.47,1.304,-15.52,.332,.018,32);
  box(path,.9,1.16,-37.57,28.2,.12,5.8);
  box(park,-19.7,1.136,52.7,60.8,.28,60);
  box(path,35,1.18,55,50,.2,56);
  box(path,9,1.184,45.4,9,.2,12.4);
  box(path,20,1.183,85.3,65,.2,4.52);
  box(park,39.3,1.288,72.4,23.1,.066,17.1);

  for(let i=0;i<33;i++) box(i%2?ochre:black,7.8+i*1.48,1.237,87.79,1.477,.145,.2);
  for(const x of [38.7,40.5,42.3]) {
    disk(iron,x,4.9,82,.035,7.25,8);
    orb(chalk,x,8.58,82,.056);
  }

  for(const p of [[-46.9,-12.95],[-46.5,-9.6],[-46,-1],[-48,4],[-44,24],[-41,26],[-39,29]]) tree(...p,9.12,3.54,false);
  for(const x of [-29,-24,-20,-16,-11,-6,-2,3]) tree(x,73+rand()*7,8+rand()*3,4.62,false);
  tree(2,26.4,8.68,3.26,false);
  tree(-9.45,21.9,7.28,3.81,false);
  buildPerimeter({add,box,orb,disk,line,finish,iron});
  buildPark({lamps,add,box,disk,orb,line,tree,finish,rand,path,iron,globe,wood,bark,top});
  // The tall, irregular row behind the clipped trees is visible from
  // both staircases. Keep the unrecorded street frontage open.
  for(const [x,z,h,r] of [[45,-37,10,3.87],[41,-38,8.67,4.1],[38,-37,6.56,3.21],
    [54,-37,8.71,3.61],[61,-38,8.16,4.26],[65,-30,8.7,3.78],[66,-22,10.26,4.7],[64,-17,7.12,3.28],[67,-26,8.43,3.92],[-47,11,9.86,4.88],
    [-46,14,9.31,4.66],[-47,26,8.47,3.89],[-40,24,7.2,3.34],[-36,25,8.11,4.55]]) {
    tree(x,z,h,r,false);
  }
  for(const [x,z,h,r] of [[48,-37,11,4.91],[34,-39,8,4.12],[32,-37,9,3.7],[15,-37,7.8,3.57],
    [-46,7,9.3,4.63],[-45,-4,8,3.76],[-44,31,9.51,4.59],[-40,38,7.65,4.16],
    [55.65,66.8,9.5,4.38],[55,71.5,8,3.8],[68,67,9.5,4.38],[70,72,8.35,4.6],[67,77,8.67,4.15],[64,81,8.5,4.18]]) {
    tree(x,z,h,r,false);
  }
  // Dense low foliage beneath the mature rows at the end of the park.
  for(let i=0;i<18;i++) {
    trees.push({x:-47.95+rand()*1.36, y:1.82+rand()*.38, z:i<13?-13+i*1.36:33+(i-13)*1.36, r:.92+rand()*.39, shrub:true});
  }
  buildDistrict({add,box,line,disk,orb,finish,iron,park,path,chalk,tree,rand});
  // Low screens seen between the trunks from the school and workshop.
  for(const [x,z,r] of [[-48,-8,1.35],[-47,-5,1.46],[-48,-2,1.51],[-48,1,1.7],
    [-47.4,11,1.46],[-47.8,14,1.4],[-5.7,-41.3,1.64],[-9,-41,1.61],[-12,-41,1.7],
    [-65.9,11.87,1.32],[-66,25.08,1.51],[-69,26,1.51],[-70,28,1.32]]) {
    if(!onRoad(x,z) && streetClearance(x,z)>r*1.74+1) trees.push({x,y:2.38,z,r,shrub:true});
  }
  const canopy = treeCrowns(trees,rand,finish,orb);
  // Diffuse occlusion immediately below the trunks, benches and hedgerows.
  const contacts = new T.Group();
  contacts.name = 'Planting and shadows';
  contacts.add(canopy);
  contacts.add(winterTwigs(tips),lanternPools(lamps));
  const spots = trees.map(t => [t.x,t.z,t.r*1.62,t.r*1.62,t.clipped?1.297:1.335]);
  for(const s of [-1,1]) for(const x of [-15.3,-3.87,7.56]) spots.push([x,s*19.22,4.9,1.6,1.296]);
  spots.push([18.86,19.22,4.9,1.6,1.296]);
  const occlusion = new T.InstancedMesh(new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms:{strength:{value:.62}},
      transparent:true, depthWrite:false,
      vertexShader:`
        varying vec2 offset;
        void main(){
          offset=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float strength;
        varying vec2 offset;
        void main(){
          gl_FragColor=vec4(.023,.026,.031,strength*pow(max(1.-2.*length(offset),0.),2.));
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
