import * as T from 'three';
import streets from './semenovStreets.json' with { type: 'json' };

// Local survey plane in metres. Convert once, before the district transform.
function shape(ring) {
  return new T.Shape(ring.map(([x,z]) => new T.Vector2(x,-z)));
}
export const promenade = () => shape(streets.apron);

function inside(x,z,ring) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [u,v]=ring[i], [a,b]=ring[j];
    if ((v>z)!==(b>z) && x<(a-u)*(z-v)/(b-v)+u) hit=!hit;
  }
  return hit;
}

export function onRoad(x,z) {
  return streets.roads.some(([outer,...holes]) =>
    inside(x,z,outer) && !holes.some(ring=>inside(x,z,ring)));
}

export function buildRoads({slab,finish,asphalt,box,iron,grass}) {
  // One watertight carriageway. Cut the islands and promenade out of it
  // before triangulation so no second asphalt layer can win a depth test.
  function layer(polygons,material,level,depth) {
    for(const [outer,...holes] of polygons) {
      const area=shape(outer);
      area.holes=holes.map(shape);
      slab(material,area,null,level,depth);
    }
  }
  layer(streets.roads,asphalt,1.14,.32);
  layer(streets.yard,finish('School yard',0xa59884),1.125,.25);
  layer(streets.verge,grass,1.293,.33);
  // Paint directly on the continuous kerb, including its vertical face.
  // Separate blocks would leave a second, floating kerb on the bends.
  const kerb=finish('Kerb',0x958877);
  kerb.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 kerbPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nkerbPoint=position.xz;');
    shader.fragmentShader='varying vec2 kerbPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=kerbPoint;
      float segment=(p.x < -44. ? p.y/1.49 : p.x)*3.14159;
      float width=max(.01,fwidth(segment));
      float paint=mix(.43,smoothstep(-width,width,sin(segment)),1.-smoothstep(.7,3.,width));
      if ((abs(p.y+25.)<.22 && abs(p.x)<24.) ||
          (p.x < -47. && p.x > -54. && p.y > -21. && p.y < 51.))
        diffuseColor.rgb=mix(vec3(.032,.029,.023),vec3(.41,.39,.33),paint);
    `);
  };
  layer(streets.kerb,kerb,1.304,.37);

  // Paint and wet edges share the asphalt's depth. Filtering the mask
  // integrates narrow stripes even when many fall into one screen pixel.
  const canvas=typeof document==='undefined' ? null : document.createElement('canvas');
  const ctx=canvas?.getContext('2d');
  if(ctx) {
    canvas.width=canvas.height=2048;
    ctx.fillRect(0,0,2048,2048);
    ctx.setTransform(8,0,0,8,1024,800);
    ctx.fillStyle='#00ff00';
    for(const polygon of streets.gutter) {
      ctx.beginPath();
      for(const ring of polygon) {
        ctx.moveTo(...ring[0]);
        for(const [x,z] of ring) ctx.lineTo(x,z);
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
    ctx.strokeStyle='#ff0000';
    const mask=new T.CanvasTexture(canvas);
    mask.flipY=false;
    mask.anisotropy=8;
    asphalt.roadMask=mask;
  }
  function mark(x,z,u,v,width=.11) {
    if(!ctx) return;
    ctx.beginPath();
    ctx.lineWidth=width;
    ctx.moveTo(x,z);
    ctx.lineTo(u,v);
    ctx.stroke();
  }
  function divider(x,z,u,v) {
    const n=Math.floor(Math.hypot(u-x,v-z)/6);
    for(let i=0;i<n;i++) {
      const a=i/n,b=(i+.5)/n;
      mark(x+(u-x)*a,z+(v-z)*a,x+(u-x)*b,z+(v-z)*b);
    }
  }
  divider(-54.87,-17,-56.2,13);
  divider(-56.7,25,-57.48,43);
  divider(-58.1,55,-59.2,80);
  divider(23.95,-79,25,-38);
  divider(74.6,30,78.65,87);
  divider(-56.8,-29,-79.9,-50.2);
  for(const z of [106,122]) divider(-46,z,54,z);
  for(const x of [-40.5,20.5]) for(let i=0;i<8;i++) {
    const z=-32.94+i;
    mark(x-1.6,z,x+1.6,z,.43);
  }
  for(let i=0;i<=7;i++) mark(50.07,1+i*3.13,55.55,1+i*3.13,.09);
  for(let i=0;i<=14;i++) {
    const z=-33+2.63*i;
    mark(100.85,z+.73,106.27,z,.096);
  }
  // Two rows along the square, with a clear entrance ramp opposite the hall.
  for(const z of [94.2,99.4]) mark(-2.5,z,54.5,z);
  for(let i=0;i<18;i++) mark(3+i*2.6,94.3,3+i*2.6,99.3,.085);
  // Recessed storm drains at the kerb, clear of the pedestrian crossings.
  const grating=finish('Drain slots',0x1e2022);
  for(const x of [-34,-12,6,28]) {
    box(iron,x,1.161,-25.34,.83,.016,.42);
    for(let j=0;j<9;j++) box(grating,x-.35+j*.087,1.174,-25.34,.045,.01,.36);
  }
}
