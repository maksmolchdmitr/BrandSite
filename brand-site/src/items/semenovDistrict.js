import * as T from 'three';

// Street-facing sections only. Local metres, aligned to the long shore.
// Keep the same bounds for the buildings and the tree exclusion tests.
export const frontages = {
  kirova: [116,138,-33.5,13.8],
  shops: [118,138,13.8,34],
  soviet: [34.1,92.6,-53.6,-42.2],
  back: [59.3,74.9,-69.4,-53.6],
  studio: [.3,10.1,-52.2,-40.5],
  station: [-45.7,-32.3,-74.7,-57.2],
  offices: [-32.3,-15,-67.5,-54.9],
  stair: [-52.3,-45.7,-65.5,-55.4],
  annex: [-94,-67.4,-16,.45],
  school: [-118,-102.5,13.3,26.6],
  leftWing: [-118,-88.7,2.8,13.3],
  rightWing: [-118,-88.7,26.6,39.4],
};
const lots=Object.values(frontages);
export function streetClearance(x,z) {
  return Math.min(...lots.map(([l,r,n,f])=>Math.hypot(Math.max(l-x,0,x-r),Math.max(n-z,0,z-f))));
}

// A single chamfered plinth with a closed underside and a narrow brass reveal.
export const outline=[[-122,-20],[-60,-80],[106,-80],[144,-42],[144,40],[57,137],[-60,137],[-122,47]];
export function buildPlinth({add,finish,park,rectangle,slab}) {
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  slab(park,shape.clone(),rectangle(49,25),1.01,1.42);
  function layer(name,color,y,h,bevel,metal) {
    const geom=new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:bevel*.38,bevelSize:bevel,bevelSegments:3});
    add(finish(name,color,metal,.45),geom.rotateX(-Math.PI/2),0,y,0);
  }
  layer('Slate foundation',0x213031,-5.7,4.87,.88,.14);
  layer('Brass inlay',0xe8b365,-1.34,.44,1,.46);
  layer('Stone rim',0x485858,-.74,.35,.75,.19);
  layer('Recessed foot',0x122425,-6.8,1.07,.23,.17);
}

export function buildDistrict({add,box,line,disk,orb,finish,iron,asphalt,park,path,chalk,tree,rand}) {
  const {sin,cos,PI}=Math;
  const ivory=finish('Street cornices',0xfff4db);
  const mustard=finish('Ochre stucco',0xe6b66c);
  const peach=finish('Salmon render',0xf3b695);
  const taupe=finish('Engine house',0xb7b19e);
  const white=finish('School plaster',0xeee9db);
  const timber=finish('Log walls',0x734834);
  const blue=finish('Painted timber',0x6889a1);
  const dark=finish('Window recesses',0x332c29);
  const glass=finish('Street glazing',0x435463,.28,.21);
  const burgundy=finish('Burgundy metal',0x8e4841,.32,.6);
  const slate=finish('Sheet metal',0x707078,.34,.54);
  const crimson=finish('Shop fascia',0xbe3124);
  const pine=finish('Street hedges',0x385721);
  const y0=1.08;
  // Hips and ridges are oriented along the longer axis of each block.
  function block(name,wall,h,roof,rise) {
    const [l,r,n,f]=frontages[name], x=(l+r)/2,z=(n+f)/2,w=r-l,d=f-n,y=y0+h;
    box(wall,x,y0+h/2-.07,z,w,h+.14,d);
    box(dark,x,1.36,z,w+.14,.71,d+.14);
    box(ivory,x,y-.22,z,w+.32,.26,d+.32);
    box(roof,x,y,z,w+.63,.17,d+.63);
    const a=[l-.31,y,n-.31], b=[r+.31,y,n-.31], c=[r+.31,y,f+.31], e=[l-.31,y,f+.31];
    const end=Math.min(w,d)*.32;
    const u=w>d?[l+end,y+rise,z]:[x,y+rise,n+end];
    const v=w>d?[r-end,y+rise,z]:[x,y+rise,f-end];
    const tri=w>d?[a,u,b,b,u,v,b,v,c,c,v,e,e,v,u,e,u,a]:[a,u,b,b,u,c,c,u,v,c,v,e,e,v,a,a,v,u];
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(tri.flat(),3));
    g.computeVertexNormals();
    add(roof,g);
    for(const [p,q] of [[u,v],[a,u],[b,w>d?v:u],[c,v],[e,w>d?u:v]]) line(roof,[p,q],.076,1);
  }
  function face(x,z,yaw) {
    const pos=(u,y,v)=>[x+u*cos(yaw)+v*sin(yaw),y,z-u*sin(yaw)+v*cos(yaw)];
    const panel=(m,u,y,w,h,t=.14,v=.04)=>box(m,...pos(u,y,v),w,h,t,yaw);
    function arch(m,u,y,r,rise,v,thickness) {
      const curve=Array.from({length:11},(_,i)=>pos(u+r*cos(i*PI/10),y+rise*sin(i*PI/10),v));
      line(m,curve,thickness,14);
    }
    function bay(u,y,w,h,arched=false,frame=ivory) {
      panel(dark,u,y,w+.21,h+.21,.13,.09);
      panel(frame,u,y,w+.09,h+.08,.08,.17);
      panel(glass,u,y,w-.09,h-.09,.05,.22);
      panel(frame,u,y,.055,h,.06,.26);
      panel(frame,u,y+.21*h,w,.058,.06,.26);
      panel(frame,u,y-h/2-.11,w+.38,.12,.43,.15);
      if(arched) arch(frame,u,y+h/2+.05,w*.62,.32,.155,.095);
    }
    function drain(u,top) {
      line(slate,[pos(u,top,.33),pos(u,top-.36,.23),pos(u,1.66,.23),pos(u,1.46,.46)],.062,8);
      for(let y=2;y<top;y+=2) panel(iron,u,y,.19,.04,.12,.246);
    }
    function pier(u,y,h) {
      panel(ivory,u,y,.34,h,.22);
      for(const s of [-1,1]) panel(ivory,u,y+s*(h/2-.17),.59,.26,.33);
    }
    return {pos,panel,bay,arch,pier,drain};
  }
  function lettering(text,x,y,z,width,height,yaw) {
    if(typeof document==='undefined') return;
    const canvas=document.createElement('canvas');
    canvas.width=1024;
    canvas.height=96;
    const c=canvas.getContext('2d');
    c.font='bold 80px Arial';
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillStyle='#fff9df';
    c.fillText(text,512,50,1006);
    const label=finish(text,0xffffff);
    label.map=new T.CanvasTexture(canvas);
    label.map.colorSpace=T.SRGBColorSpace;
    label.alphaTest=.32;
    label.emissive.setHex(0x413526);
    add(label,new T.PlaneGeometry(width,height),x,y,z,yaw);
  }
  // Kirova 5. Ten mustard bays and four under the clock, then the
  // recessed arcade, modern upper glazing and glazed corner of 5A.
  block('kirova',mustard,9.34,slate,2.59);
  const k=face(116,0,-PI/2);
  for (const z of [-33.18,-20.3,-.74,13.43]) k.drain(z,10.32);
  for (const y of [1.71,4.52,5.63,9.98]) k.panel(ivory,-9.85,y,47.51,.115,.39);
  // Low roof rail with thin uprights and a projecting metal gutter.
  for (const y of [10.47,10.94]) k.panel(slate,-16.46,y,34.4,.046,.078,.31);
  for (let j=0;j<=22;j++) k.panel(slate,-33.5+j*1.56,10.68,.041,.59,.041,.31);
  k.panel(ivory,-9.85,10.09,47.5,.51,.36);
  k.panel(crimson,-16.31,5.08,34.41,.95,.4,.32);
  lettering('Пятёрочка',115.44,5.08,-15.08,11.44,.91,-PI/2);
  for(const [m,r,v] of [[ivory,.72,.56],[crimson,.63,.66]]) {
    add(m,new T.CylinderGeometry(r,r,.09,32).rotateX(PI/2),...k.pos(-22.8,5.09,v),-PI/2);
  }
  lettering('5',115.24,5.09,-22.8,1.02,1.07,-PI/2);
  for(let j=0;j<68;j++) k.panel(ivory,-32.97+j*.49,9.67,.17,.27,.25);
  for(let i=0;i<14;i++) {
    const u=-31.72+3.26*i;
    k.bay(u,7.63,1.28,2.21,true);
    k.arch(ivory,u,8.85,1.46,.63,.18,.12);
    k.pier(u-1.54,7.65,4.67);
    if(i===1 || i===2 || i===3 || i===5 || i===7 || i===10) {
      k.panel(white,u,6.12,1.04,.55,.72,.36);
      for(let j=-2;j<3;j++) k.panel(slate,u+.14*j,6.12,.052,.35,.12,.721);
    }
    if(i===13) {
      k.panel(dark,u,2.74,1.98,3.2);
      for(let j=-5;j<=5;j++) {
        const a=j*.173;
        add(burgundy,new T.BoxGeometry(.37,.105,1.84).rotateZ(-a),...k.pos(u+1.91*sin(a),3.49+1.91*cos(a),.84),-PI/2);
      }
      k.panel(timber,u,2.77,1.56,2.93,.11,.17);
      k.panel(ivory,u-.51,2.84,.041,.49,.079,.26);
    } else if (i===6 || i===7) {
      k.panel(dark,u,3.03,3.29,3.14,.42,.18);
      for(const dx of [-.744,.744]) {
        k.panel(glass,u+dx,3.06,1.36,2.77,.075,.435);
        k.panel(ivory,u+dx,3.92,1.43,.059,.046,.49);
        k.panel(slate,u+dx*.38,2.81,.06,.65,.09,.513);
      }
    } else k.bay(u,3.04,i<10?1.87:1.45,1.68);
  }
  for(let j=0;j<4;j++) k.panel(slate,-6.84,1.21+j*.088,15.92,.109,3.8-.51*j,1.94-.25*j);
  for(const z of [-17,-11,-5]) {
    k.panel(dark,z,11.02,1.67,1.02,3,-2.62);
    const gable=new T.Shape([new T.Vector2(-.9,0),new T.Vector2(.9,0),new T.Vector2(0,.61)]);
    add(timber,new T.ExtrudeGeometry(gable,{depth:.13,bevelEnabled:false}),...k.pos(z,11.39,-.99),-PI/2);
    k.panel(ivory,z,11.03,.96,.78,.11,-1.09);
    k.panel(glass,z,11.03,.78,.62,.09,-.98);
    for(const s of [-1,1]) add(slate,new T.BoxGeometry(1.34,.14,4).rotateZ(-s*.57),...k.pos(z+s*.52,11.76,-1.7),-PI/2);
  }
  for(let i=0;i<5;i++) k.panel(ivory,6.8,10.42+i*.53,13.45-i*2.69,.55,.42);
  for(const [m,r,v] of [[burgundy,1.43,.34],[ivory,1.21,.47]]) {
    add(m,new T.CylinderGeometry(r,r,.15,36).rotateX(PI/2),...k.pos(6.8,11.68,v),-PI/2);
  }
  for(let i=0;i<12;i++) orb(iron,...k.pos(6.8+1.01*sin(i*PI/6),11.68+1.01*cos(i*PI/6),.57),.069);
  line(iron,[k.pos(6.12,12.02,.58),k.pos(6.8,11.68,.58),k.pos(7.06,12.45,.58)],.053,4);
  block('shops',white,8.98,burgundy,1.46);
  const shop=face(118,0,-PI/2);
  for(let i=0;i<6;i++) {
    const u=15.65+i*2.93;
    shop.bay(u,7.03,1.13,2.78,true);
    shop.arch(ivory,u,8.28,1.4,.94,.18,.14);
    shop.panel(dark,u,2.62,2.57,3.04);
    shop.arch(dark,u,4.04,1.13,.53,.17,.27);
    shop.pier(u-1.43,5.53,8.29);
  }
  box(glass,126,11.36,24.5,12,3.1,17.4);
  box(slate,126,13,24.5,12.53,.21,18);
  for(let i=0;i<=10;i++) box(iron,119.93,11.35,15.87+1.72*i,.18,3.19,.084);
  disk(glass,120.4,6.82,33.18,2.26,11.49,20);
  for(let i=0;i<6;i++) disk(slate,120.4,1.72+i*2.18,33.18,2.34,.12,20);

  block('soviet',peach,8.63,burgundy,2.02);
  block('back',peach,8.57,burgundy,1.83);
  const s=face(0,-42.2,0);
  for(const x of [34.48,53.35,72.7,92.24]) s.drain(x,9.64);
  for(const y of [4.76,6.02,9.25]) s.panel(ivory,63.35,y,58.56,.15,.25);
  for(let i=0;i<18;i++) {
    const u=35.8+i*3.23;
    s.bay(u,7.64,1.42,2.29);
    s.bay(u,2.97,1.47,1.39,true);
    if(i%3===0) s.pier(u-1.4,5.39,8.3);
  }
  const end=face(34.1,0,-PI/2);
  for(const u of [-51.5,-48,-44.5]) {
    end.bay(u,7.42,1.47,2.12);
    end.bay(u,3.13,1.36,1.51,true);
  }
  block('studio',timber,3.61,timber,1.92);
  const atelier=face(0,-40.5,0);
  for(let i=0;i<18;i++) atelier.panel(timber,5.19,1.36+.18*i,9.84,.137,.16);
  for(const x of [3.7,5.43,7.16,8.89]) {
    atelier.bay(x,3.1,.99,1.86,false,blue);
    atelier.panel(blue,x,4.13,1.42,.19,.3);
  }
  atelier.panel(blue,1.67,2.66,1.54,3.08,.24);
  atelier.panel(glass,1.67,3.18,1.04,1.19,.052,.21);
  atelier.panel(timber,1.67,2.18,1.1,.64,.04,.2);
  atelier.panel(iron,2.18,2.51,.065,.33,.09,.26);
  const loft=face(0,-41.41,0);
  loft.panel(timber,3.38,5.4,1.88,1.15,3.26,-1.55);
  loft.panel(dark,3.38,5.54,1.28,.6,.11,.16);
  for(const side of [-1,1]) add(timber,new T.BoxGeometry(1.37,.12,3.86).rotateZ(-side*.41),
    ...loft.pos(3.38+side*.59,6.14,-1.55));
  for(let i=0;i<59;i++) box(blue,-14.5+i*.25,2.32,-40.51,.241,2.55,.12);
  for(const y of [1.73,3.16]) box(blue,-7.2,y,-40.41,14.95,.11,.08);
  block('station',taupe,7.55,slate,1.32);
  block('stair',taupe,7.61,slate,1.37);
  block('offices',taupe,7.2,slate,1.21);
  const engine=face(0,-57.2,0);
  for (const u of [-45.41,-32.62]) engine.drain(u,8.48);
  for(const u of [-43.25,-39.02,-34.79]) {
    engine.bay(u,7.05,1.86,1.62);
    engine.panel(ivory,u,2.98,3.62,3.82);
    engine.panel(slate,u,2.97,3.39,3.65,.12,.19);
    for(let i=0;i<7;i++) engine.panel(taupe,u,1.51+i*.43,3.35,.037,.04,.268);
    for(const dx of [-.78,0,.78]) engine.panel(dark,u+dx,4,.63,.36,.1,.29);
  }
  engine.panel(glass,-39.03,5.44,12.87,.71,.22);
  lettering('ПРЕДУПРЕЖДЕНИЕ  СПАСЕНИЕ  ПОМОЩЬ',-39.03,5.44,-57.01,12.41,.63,0);
  for(const z of [-55.4,-54.9]) {
    const wing=face(0,z,0);
    for(const u of z===-55.4?[-49]:[-29.7,-26.1,-22.79,-19.2]) {
      wing.bay(u,6.72,1.88,1.74);
      wing.bay(u,3.26,1.82,1.65);
    }
  }
  const flagBlue=finish('Blue cloth',0x245eab);
  for(const [i,x] of [-23,-21.6,-20.2].entries()) {
    disk(iron,x,5.15,-41.74,.055,8.12,8);
    for(let j=0;j<3;j++) {
      const m=i===1?[crimson,flagBlue,chalk][j]:i===0?chalk:flagBlue;
      for(let k=0;k<8;k++) box(m,x+.084+.147*k,8.36+.282*j+.068*sin(k*.87),-41.74+.095*cos(k*.81),.17,.302,.038);
    }
  }
  for(let i=0;i<7;i++) box(burgundy,-13.93+i*2,2.13,-55.14,2.03,2.22,.19);

  block('annex',white,8.06,burgundy,2.36);
  block('leftWing',white,8.18,burgundy,2.07);
  block('rightWing',white,8.18,burgundy,2.07);
  block('school',white,8.49,burgundy,1.83);
  for(const [x,z,n,span] of [[-67.4,-7.78,5,16],[-88.7,8,4,10.5],[-88.7,33,5,12.6],[-102.5,20,6,13]]) {
    const f=face(x,z,PI/2);
    f.panel(ivory,0,4.58,span,.26,.38);
    for(let i=0;i<n;i++) {
      const u=(i-(n-1)/2)*span/n;
      f.bay(u,6.81,1.17,2.01,true);
      f.arch(ivory,u,7.65,span/n*.46,.68,.21,.128);
      if(x!==-102.5 || Math.abs(u)>1.9) f.bay(u,2.98,1.01,1.34);
    }
    if(x===-102.5) {
      f.panel(slate,0,2.58,2.9,3);
      f.panel(burgundy,0,4.33,5.2,.22,2.44,1.2);
      f.panel(ivory,0,9.97,4.35,.95,.34);
      orb(ivory,...f.pos(0,10.49,.14),.32,1.01,1.01);
      orb(dark,...f.pos(0,10.49,.44),.17,.43,.43);
    }
  }
  for(const [z,yaw] of [[2.8,PI],[39.4,0],[.45,0]]) {
    const f=face(z===.45?-81:-103,z,yaw);
    for(let j=-4;j<=4;j++) {
      f.bay(j*2.86,6.74,1.21,2.01,true);
      f.bay(j*2.86,3.04,1.04,1.43);
    }
  }
  // Streets approach the pond at an angle. Continue through the junctions
  // and stop at the model boundary instead of extending an infinite plane.
  // Sidewalks must clear the road even where the approach strips overlap.
  function strip(m,x,z,u,v,width,y=m===path?1.222:1.158,h=.16) {
    box(m,(x+u)/2,y-h/2,(z+v)/2,width,h,Math.hypot(u-x,v-z),Math.atan2(u-x,v-z));
  }
  const curb=finish('Verge edging',0xc3bfb0);
  strip(asphalt,24,-79.86,25,-31,10);
  strip(asphalt,42,-22,73,21,10.6,1.15);
  strip(asphalt,73,20,79,107,10.5);
  strip(asphalt,69,21,108,-50,10.7,1.166);
  strip(asphalt,-55,-27,-86,-54,9);
  strip(asphalt,-56,46,-59,132,9);
  strip(asphalt,-59,19,-83,19,6);
  strip(path,-64,-16,-64,51,2.5);
  strip(path,-101.5,20,-82,20,4.7);
  strip(path,109,-35,109,32,8.4);
  strip(asphalt,95.3,-36,95.3,22,18.3,1.11);
  strip(asphalt,56.6,-4,56.6,25.8,14.4,1.175);
  for(let i=0;i<7;i++) strip(chalk,49.28,1+i*3.13,55.7,1+i*3.13,.09,1.19,.018);
  strip(park,3,-36.57,16,-36.57,3.54,1.238);
  strip(curb,1,-34.69,16,-34.69,.16,1.26);
  strip(park,-61.03,-15,-61.03,39,2.4,1.14);
  strip(curb,-50.42,22,-50.42,45,.22,1.25);
  for(let j=0;j<20;j++) strip(j%2?chalk:curb,-50.41,-21+j*1.41,-50.41,-19.59+j*1.41,.2,1.28);

  strip(path,94,-37,32,-37,2.78);
  strip(asphalt,-40,-55,-40,-32,19,1.203);
  strip(asphalt,102,-35,102,31,9.7,1.173);
  strip(asphalt,88,30,125,40,8.4,1.177);
  for(let i=0;i<13;i++) strip(chalk,104,-33+2.63*i,106.8,-33+2.63*i,.08,1.19,.02);
  strip(path,-26,-53.18,-26,-36,12.5);
  strip(path,-78,0,-78,36,3.18,1.23);
  strip(path,-84,40,-62,40,2.87);
  strip(path,61,83,67,85,4);
  strip(path,-50,85,7,85,4.6,1.235);
  strip(asphalt,-50,86,-57,86,8,1.174);
  strip(asphalt,53,92,79,92,8,1.176);

  for(const x of [-44,-38,-32,-26,-20,-14,-8,-2,4,10,16,22,28,34,40,46,52])
    strip(chalk,x,106,x+2.92,106,.13,1.224,.035);
  for(const x of [-45,-39,-33,-27,-21,-15,-9,-3,3,9,15,21,27,33,39,45,51])
    strip(chalk,x,122,x+2.92,122,.13,1.224,.035);
  for(const [x,z,u,v] of [[18,-78,19,-36],[30,-78,31,-36],[67,25,72,97],
    [80,22,85,97],[114,-36,114,34],[-60,-17,-60,15],[-61,23,-63,78]]) strip(curb,x,z,u,v,.24,1.235);
  for(const [x,z,u,v] of [[24,-79,25,-36],[74,28,79,104],[77,6,105,-46],[-55,-14,-56,45]]) {
    const n=Math.floor(Math.hypot(x-u,z-v)/5.5);
    for(let i=0;i<n;i++) {
      const a=i/n,b=(i+.52)/n;
      strip(chalk,x+(u-x)*a,z+(v-z)*a,x+(u-x)*b,z+(v-z)*b,.103,1.181,.012);
    }
  }
  for(const x of [-39,22]) for(let i=0;i<8;i++) box(chalk,x,1.149,-32.88+i,3.35,.012,.47);
  for(let i=0;i<87;i++) {
    const z=-15+i*.75;
    if(Math.abs(z-19)<3.33) continue;
    box(iron,-65.5,1.99,z,.042,1.95,.044);
    for(const h of [1.46,2.74]) box(iron,-65.5,h,z,.064,.045,.78);
  }
  for(const z of [-13,-3,6,14,25,34,41]) disk(iron,-65.5,2.09,z,.104,2.14,8);
  // The school gate is centred on the path rather than on a utility pole.
  for(const side of [-1,1]) {
    const z=19+side*1.67;
    box(chalk,-65.51,2.51,z,.083,.061,3.3);
    box(chalk,-65.51,1.4,z,.083,.061,3.3);
    for(let i=-6;i<=6;i++) box(chalk,-65.51,1.96,z+i*.25,.039,1.12,.032);
    for(let i=0;i<10;i++) {
      const centre=z+side*(2.14+i*.75);
      line(iron,[[-65.51,1.42,centre-.36],[-65.51,1.95,centre],[-65.51,1.42,centre+.36]],.018,2);
    }
  }
  box(burgundy,-87.5,4.45,8.09,2.55,.18,7.77);
  for(const z of [5.06,11.02]) disk(iron,-86.34,2.8,z,.055,3.25,8);
  const poles=[[-61,45],[-61,30],[-61,-9],[-52,-34],[-19,-35],[14,-36],[32,-34]];
  for(const [i,[x,z]] of poles.entries()) {
    disk(taupe,x,5.33,z,.117,8.61,8);
    box(iron,x,9.43,z,.18,.14,1.55);
    if(!i) continue;
    const [px,pz]=poles[i-1];
    for(const dz of [-.64,.64]) line(iron,[[px,9.41,pz+dz],[(px+x)/2,8.48,(pz+z)/2+dz],[x,9.41,z+dz]],.021,12);
  }
  // Raised planting bed and accessible ramp in front of Kirova 5.
  box(park,110.26,1.32,-15.86,5.38,.55,32.8);
  for(const x of [107.52,113]) box(curb,x,1.38,-15.86,.19,.61,33.02);
  for(const z of [-32.34,.62]) box(curb,110.23,1.38,z,5.65,.61,.18);
  for(const z of [1.06,2.63]) {
    for(let j=0;j<6;j++) disk(slate,107.61+j*1.32,1.63+j*.059,z,.031,.89,8);
    for(const h of [1.77,2.06]) line(slate,[[107.56,h,z],[114.27,h+.3,z]],.034,1);
  }
  // Twin charging posts with hanging cable loops beside the marked bays.
  box(iron,106.98,2.14,-14.5,.63,1.91,1.03);
  box(ivory,106.98,3.13,-14.5,.68,.14,1.08);
  for(const side of [-1,1]) {
    const z=-14.5+side*.31;
    box(slate,106.64,2.74,z,.09,.42,.33);
    line(iron,[[106.52,2.54,z],[106.21,1.42,z+side*.22],[106.69,1.23,z+side*.45],[107,2.61,z+side*.28]],.024,14);
  }
  for(const [x,z] of [[-82,-20],[-78,-25],[-69,-26],[-72,-31],[-85,-21],[-78,46],[-82,49],
    [-84,58],[-79,68],[-76,75],[-71,82],[-70,89],[-71,96],[-68,102],[-67,109],[-68,115],
    [94,25],[99,48],[104,51],[97,63],[89,76],[94,84],[91,90],[88,94],
    [-75,6],[-74,11],[-75,28],[-74,34],[-69,42],[-68,47],[-58,-40],
    [72,-25],[77,-30],[69,-35],[63,-36],[81,-34],[86,-35],[84,-37],[112,-39],[110,-29],[110,-8],
    [65,34],[66,39],[65,43],[66,49],[85,34],[89,43],[85,52],[85,60],[84,71],[44,-36],
    [-9,-46],[-6,-44],[12.25,-42],[-14,-42],[-18,-43],[-63,23.96],[-64,28],[69,32],[67,29],[-68,26],[-64,25],[-70,10],[-54,-56],[-59,-56],[-7,-73],[0,-72],[7,-70],[-52,-45],[-58,-48],[14,-47],[14,-55]]) {
    tree(x,z,7.4+rand()*3.88,3.17+rand()*1.14,false);
  }
  for(let j=0;j<24;j++) {
    const a=j*2.4,r=2.8+rand()*5;
    orb(pine,70+sin(a)*r,1.48+rand()*.29,-15+cos(a)*r,.95,.69,.91);
  }
}
