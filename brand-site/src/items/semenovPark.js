import * as T from 'three';
import { streetClearance } from './semenovDistrict.js';
import { hallClearance } from './semenovArchitecture.js';

// OSM ways 88887416, 205463102, 1076995309 and 1076995313,
// in local metres. The two diagonal walks meet in the circular clearing.
const walks = [
  [[10.3,19.7],[-13.4,43.1],[-21,50.7],[-40.5,70]],
  [[-48.6,20],[-21,50.7],[-1.2,72.1],[9,83.2]],
  [[17.9,19.7],[5.5,31.3],[3.7,33.6],[2.3,36.3],[1.5,39.1],[.4,43.3],[-1.2,72.1]],
  [[-52,82],[9,83.2]],
];
const centre = [-20.72,50.22];
const ring = 10.1;
function inWalk(x,z) {
  if (Math.hypot(x-centre[0],z-centre[1])<ring+3.1) return true;
  return walks.some(points=>points.slice(1).some(([x1,z1],i)=>{
    const [x0,z0]=points[i], dx=x1-x0, dz=z1-z0;
    const t=T.MathUtils.clamp(((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-x0-dx*t,z-z0-dz*t)<2.13;
  }));
}

export function buildPark({lamps,add,box,disk,orb,line,tree,finish,rand,path,iron,globe,wood,bark,top}) {
  const {sin,cos,PI}=Math;
  const [cx,cz]=centre;
  const bricks=finish('Park paving',0xdedbc9);
  const seat=finish('Park benches',0x73523d);
  const dirt=finish('Garden soil',0x584732);
  const leaf=finish('Perennial foliage',0x407227);
  const pine=finish('Spruce',0x273b25);
  const tips=finish('New growth',0x536939);
  // Randomised branch fans taper away from the stem. Draw the needles in
  // shared alpha maps so the distant conifers keep a fine silhouette.
  if(typeof document!=='undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');
    c.strokeStyle='white';
    function twig(x,y,u,v,w) {
      c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    twig(128,255,128,22,6);
    for(let i=0;i<38;i++) {
      const t=i/38, y=244-219*t;
      const dx=(i%2?1:-1)*(65+rand()*49)*(1-t*.84);
      twig(128,y,128+dx,y-48,3);
      for(let j=0;j<20;j++) {
        const x=128+dx*j/20,v=y-48*j/20;
        twig(x,v,x+rand()*24-12,v-8-rand()*12,1.9);
      }
    }
    tips.map=new T.CanvasTexture(canvas);
    tips.alphaTest=.31;
    tips.side=T.DoubleSide;
    tips.alphaToCoverage=true;
  }
  const ground=top+.045;
  for(const [j,points] of walks.entries()) {
    for(let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[u,v]=points[i];
      const length=Math.hypot(u-x,v-z);
      // Keep joins clear of the lawn and the circular walkway. Alternate
      // adjoining slabs by a few millimetres to avoid coincident faces.
      const level=ground+.012+j*.011+(i%2)*.005;
      box(bricks,(x+u)/2,level-.048,(z+v)/2,2.38,.096,length+.26,Math.atan2(u-x,v-z));
      if(i<points.length-1) disk(bricks,u,level-.058,v,1.19,.095,24);
    }
  }
  // Unwrap along the circumference so the brick courses follow the walk.
  const circle=new T.RingGeometry(ring-1.74,ring+1.68,144);
  for(let i=0;i<circle.attributes.uv.count;i++) {
    circle.attributes.uv.setXY(i,32*(i%145)/144,i<145?0:1.78);
  }
  add(finish('Circular paving',0xdedbc9),circle,cx,ground+.056,cz,0,-PI/2);
  // A low border of perennials around the curved walk.
  for(let i=0;i<148;i++) {
    const a=2*PI*i/148, r=ring-2.34+rand()*.32;
    if(Math.abs(Math.cos(a*2))<.32) continue;
    const x=cx+sin(a)*r,z=cz+cos(a)*r;
    orb(dirt,x,ground,z,.42,.055,.42);
    for(let j=0;j<4;j++) orb(leaf,x+.2*rand(),ground+.09,z+.2*rand(),.059,.11+rand()*.15,.052,a+j,.67);
  }
  function globeLamp(x,z) {
    lamps.push([x,z]);
    disk(iron,x,top+1.66,z,.041,3.32,10);
    disk(iron,x,top+.24,z,.095,.48,10);
    disk(iron,x,top+3.28,z,.107,.116,10);
    orb(globe,x,top+3.53,z,.241);
  }
  for(let i=0;i<4;i++) {
    for (const shift of [-.29,0,.29]) {
      const a=i*PI/2+shift, r=ring+1.25;
      const pos=(u,y,v)=>[cx+sin(a)*(r+v)+u*cos(a),ground+y,cz+cos(a)*(r+v)-u*sin(a)];
      for(let j=-2;j<=2;j++) box(seat,...pos(0,.485,j*.1),2.26,.066,.094,a);
      for(const s of [-1,1]) {
        for(const k of [-1,1]) line(iron,[pos(s*.81,.05,k*.24),pos(s*.81,.17,k*.135),
          pos(s*.81,.36,k*.19),pos(s*.81,.45,k*.226)],.032,8);
        box(iron,...pos(s*.81,.42,0),.052,.074,.51,a);
      }
      add(iron,new T.CylinderGeometry(.212,.155,.59,4).rotateY(PI/4),...pos(1.37,.315,0),a);
      box(iron,...pos(1.37,.62,0),.378,.031,.378,a);
      box(dirt,...pos(1.37,.635,0),.298,.012,.298,a);
      for(const k of [-1,1]) {
        box(iron,...pos(1.37+.2*k,.34,0),.03,.674,.033,a);
        box(iron,...pos(1.37+.2*k,.064,0),.048,.042,.41,a);
        line(iron,[pos(.81*k,.41,.135),pos(.81*k,.22,.025),pos(.81*k,.28,-.056),pos(.81*k,.34,.002)],.016,6);
      }
    }
    const a=i*PI/2-.5;
    globeLamp(cx+12*sin(a),cz+12*cos(a));
  }
  for(const p of [[-25,28],[-19.8,28],[-37.8,36],[-6.3,32.7],[-9.4,66],[-39.5,65]]) globeLamp(...p);
  // Regular avenues seen from the pond and grass areas mapped as woodland.
  for (const [x0,z0,x1,z1] of [[-49,31,-31,41],[-47,37,-31,46],[-47,69,-4,79],
    [-12,27,-16,42],[-14,61,-4,72],[-46,56,-31,62],[-8,40,-5,59],[-47,77,-14,77],
    [-33,25,-31,37],[-43,28,-45,72],[-49,34,-49,77],[3,40,4,74]]) {
    const n=Math.ceil(Math.hypot(x0-x1,z0-z1)/5.5);
    for(let i=0;i<n;i++) {
      const x=x0+(x1-x0)*i/n+rand()-.5,z=z0+(z1-z0)*i/n+rand()-.5;
      if(inWalk(x,z)) continue;
      tree(x,z,7.7+rand()*2.9,3.04+rand()*1.34,false);
    }
  }
  // Evergreens visible beyond the portico and by the low pond-side wing.
  function spruce(x,z,h) {
    if (Math.min(hallClearance(x,z),streetClearance(x,z))<h*.28+.48) return;
    disk(bark,x,top+h*.48,z,.103,h*.96,12);
    for(let j=0;j<23;j++) {
      const t=j/23, r=.225*h*(1-t**1.53);
      for(let i=0;i<10;i++) {
        const a=i*PI/5+j*2.39+rand()*.21, l=r*(.61+.45*rand());
        const y=top+.63+t*(h-.51);
        const dir=new T.Vector3(sin(a),-.17+.8*t+rand()*.38,cos(a)).normalize();
        const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir);
        const branch=new T.ConeGeometry(.106*l+.018,l+.14,5).applyQuaternion(q);
        add(pine,branch,x+dir.x*l*.48,y+dir.y*l*.48,z+dir.z*l*.48);
        for (const roll of [0,1.57]) {
          const needles=new T.PlaneGeometry(l*.87+.14,l*1.16+.2).rotateY(roll+a).applyQuaternion(q);
          add(tips,needles,x+dir.x*l*.61,y+dir.y*l*.61,z+dir.z*l*.61);
        }
      }
    }
  }
  for(const [x,z,h] of [[109.7,-22,3.68],[110.4,-18,4.6],[109.4,-13,2.88],[110.7,-5,3.53],[109.3,-2.62,2.77],[-65,-18.6,9.43],[-65.97,24.21,7.77],[-69,32,8.6],[-27,-43.1,4.81],[-25,-42,4.64],[30.5,76,11.8],[35.8,76.4,8.8],[41,75.2,9.97],[32.25,24.4,6.88],[21,-22.3,5.26],[7.3,-23.32,4.41],[-17,26.8,5.68]]) spruce(x,z,h);
}
