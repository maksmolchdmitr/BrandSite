import * as T from 'three';

// Street-facing sections only. Local metres, aligned to the long shore.
// Keep the same bounds for the buildings and the tree exclusion tests.
export const frontages = {
  corner: [104.4,116.8,-77.4,-65.3],
  kirova: [116,138,-33.5,13.8],
  shops: [118,138,13.8,34],
  soviet: [34.1,92.6,-53.6,-42.2],
  back: [59.3,74.9,-69.4,-53.6],
  studio: [.3,10.1,-52.2,-40.5],
  station: [-45.7,-32.3,-74.7,-57.2],
  offices: [-32.3,-15,-67.5,-54.9],
  stair: [-52.3,-45.7,-65.5,-55.4],
  vaneeva: [-76,-61,-63.15,-59.6],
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
  slab(park,shape.clone(),rectangle(40,20),1.01,1.42);
  function layer(name,color,y,h,bevel,metal) {
    const geom=new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:bevel*.38,bevelSize:bevel,bevelSegments:3});
    add(finish(name,color,metal,.45),geom.rotateX(-Math.PI/2),0,y,0);
  }
  layer('Slate foundation',0x213031,-5.7,4.87,.88,.14);
  layer('Brass inlay',0xe8b365,-1.34,.44,1,.46);
  layer('Stone rim',0x485858,-.74,.35,.75,.19);
  layer('Recessed foot',0x122425,-6.8,1.07,.23,.17);
}

export function buildDistrict({add,box,line,disk,orb,finish,iron,park,path,chalk,tree,rand}) {
  const {sin,cos,PI}=Math;
  const ivory=finish('Street cornices',0xfff4db);
  const mustard=finish('Ochre stucco',0xe6b66c);
  const peach=finish('Salmon render',0xf3b695);
  const taupe=finish('Engine house',0xb7b19e);
  const white=finish('School plaster',0xfffbf1);
  const timber=finish('Log walls',0x936b52);
  const blue=finish('Painted timber',0x526f83);
  const dark=finish('Window recesses',0x332c29);
  const glass=finish('Street glazing',0x535f64,.19,.33);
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
  function lettering(text,x,y,z,width,height,yaw,font='bold 80px Arial') {
    if(typeof document==='undefined') return;
    const canvas=document.createElement('canvas');
    canvas.width=1024;
    canvas.height=96;
    const c=canvas.getContext('2d');
    c.font=font;
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillStyle='#fff9df';
    c.fillText(text,512,50,1006);
    const label=finish(text,0xffffff);
    label.map=new T.CanvasTexture(canvas);
    label.map.colorSpace=T.SRGBColorSpace;
    label.alphaTest=.19;
    label.alphaToCoverage=true;
    label.emissive.setHex(0x675342);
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
  for(const z of [-32.91,-20.16,-.6,13.19]) {
    for(let i=0;i<17;i++) k.panel(mustard,z,1.96+i*.448,.49,.376,.27,.12);
  }
  k.panel(crimson,-16.31,5.08,34.41,.95,.4,.32);
  lettering('Пятёрочка',...k.pos(-12.95,5.08,.57),12.8,.98,-PI/2,'italic bold 80px Arial');
  // Raised enamel faces keep the numeral legible from both streets.
  const shopWhite=finish('Shop enamel',0xfffdf1);
  shopWhite.emissive.setHex(0xb7aa8c);
  const ruby=finish('Shop roundel',0xe3201b);
  ruby.emissive.setHex(0x750702);
  const green=finish('Shop leaf',0x69bd34);
  green.emissive.setHex(0x245807);
  const five=new T.Shape();
  five.moveTo(-.21,.38);
  five.lineTo(.31,.38);
  five.lineTo(.23,.20);
  five.lineTo(-.09,.20);
  five.lineTo(-.13,.07);
  five.bezierCurveTo(.12,.17,.34,.04,.30,-.18);
  five.bezierCurveTo(.24,-.51,-.24,-.54,-.38,-.24);
  five.lineTo(-.22,-.16);
  five.bezierCurveTo(-.13,-.34,.10,-.30,.11,-.15);
  five.bezierCurveTo(.12,-.02,-.06,-.01,-.16,-.10);
  five.lineTo(-.32,-.06);
  five.closePath();
  const leaf=new T.Shape();
  leaf.moveTo(.01,.39);
  leaf.bezierCurveTo(.10,.60,.34,.50,.53,.63);
  leaf.bezierCurveTo(.45,.37,.31,.32,.01,.39);
  function badge(u,depth,scale) {
    for(const [m,r,v] of [[shopWhite,.72,0],[ruby,.645,.085]]) {
      add(m,new T.CylinderGeometry(r*scale,r*scale,.08,64).rotateX(PI/2),
        ...k.pos(u,5.09,depth+v),-PI/2);
    }
    for(const [shape,m,v] of [[five,shopWhite,.13],[leaf,green,.17]]) {
      const relief=new T.ExtrudeGeometry(shape,{depth:.034,bevelEnabled:false,curveSegments:16});
      add(m,relief.scale(scale,scale,1),...k.pos(u,5.09,depth+v),-PI/2);
    }
  }
  badge(-16.82,.58,1.12);
  k.panel(crimson,1.23,5.08,4.7,1.05,1.65,.84);
  badge(1.23,1.71,.76);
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
    } else if (i===10) {
      k.panel(dark,u,3.03,3.29,3.14,.42,.18);
      for(const dx of [-.744,.744]) {
        k.panel(glass,u+dx,3.06,1.36,2.77,.075,.435);
        k.panel(ivory,u+dx,3.92,1.43,.059,.046,.49);
        k.panel(slate,u+dx*.38,2.81,.06,.65,.09,.513);
      }
    } else k.bay(u,3.04,i<10?1.87:1.45,1.68);
  }
  for(let j=0;j<4;j++) k.panel(slate,1.33,1.21+j*.088,3.95,.109,2.61-.43*j,1.35-.215*j);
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
  for(let i=0;i<9;i++) {
    const z=-30+i*3.23;
    k.panel(ivory,z,2.92,.048,1.47,.05,.255);
    k.panel(mustard,z,4.06,1.86,.13,.22,.14);
  }
  // Lattice communications mast behind the ridge on Kirova.
  for(let i=0;i<4;i++) {
    const corner=(k,y)=>[132+(2.53-y*.041)*cos(k*PI/2),y,-15+(2.53-y*.041)*sin(k*PI/2)];
    line(burgundy,[corner(i,11),corner(i,42)],.09,1);
    for(let j=0;j<10;j++) {
      const y=11+j*3.1;
      line(slate,[corner(i,y),corner(i+1,y),corner(i,y+3.1)],.057,2);
    }
  }
  block('shops',white,8.98,burgundy,1.46);
  const shop=face(118,0,-PI/2);
  const shopEnd=face(128,34,0);
  for (let j=-2;j<=2;j++) {
    const u=j*3.12;
    shopEnd.bay(u,7.25,1.37,2.44,true);
    shopEnd.panel(dark,u,2.83,2.52,3.2);
    shopEnd.arch(dark,u,4.25,1.13,.53,.17,.27);
    shopEnd.pier(u-1.54,5.57,8.24);
  }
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

  // The diagonal frontage closing the sightline down Kirova. Its mapped
  // footprint continues past the cut edge, so stop behind the ridge.
  const corner=face(109.2,-69.8,-.753);
  const clay=finish('Terracotta brick',0xac5c42);
  corner.panel(clay,0,4.55,13.16,7.14,3.8,-1.9);
  corner.panel(dark,0,1.58,13.29,1.08,3.94,-1.9);
  for(const y of [4.23,7.86,8.15]) corner.panel(ivory,0,y,13.38,.16,4.04,-1.88);
  for(const side of [-1,1]) {
    corner.pier(6.26*side,5,6.12);
    add(slate,new T.BoxGeometry(13.71,.14,2.52),...corner.pos(0,8.66,-1.86+side*1.14),-.753,side*.4);
  }
  for(const u of [-4.94,-2.47,0,2.47,4.94]) {
    corner.bay(u,6.05,1.25,1.97,true);
    corner.bay(u,3.06,1.14,1.61);
  }
  // Metal gates beside the end bay of the peach building opposite.
  for(let i=0;i<2;i++) {
    const x=94.46+i*3.48;
    box(slate,x,2.47,-46.8,3.45,2.86,5.9);
    box(dark,x,2.32,-43.8,3.19,2.54,.12);
    box(slate,x,3.96,-46.8,3.58,.15,6.37);
    for(let j=0;j<12;j++) box(blue,x-1.42+j*.258,2.35,-43.716,.222,2.45,.07);
  }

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
  // Pale pilasters and basement window surrounds at the bend in
  // Sovetskaya. The horizontal courses continue round the corner.
  for(const y of [1.71,4.76,6.02,9.25]) end.panel(ivory,-47.9,y,11.64,.13,.22);
  for(const u of [-53.37,-49.67,-46.27,-42.51]) end.pier(u,5.51,8.13);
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
  // Timber frame, glazed transom and the two gate leaves.
  const gate=finish('Gate blue',0x405972);
  for(const x of [.86,2.52,10.03]) atelier.panel(blue,x,2.94,.18,3.54,.29,.16);
  atelier.panel(dark,1.67,4.02,1.21,.48,.12,.21);
  for(let i=0;i<5;i++) atelier.panel(blue,1.17+i*.25,4.02,.04,.48,.055,.31);
  for(const x of [-4.3,-1.96,.21]) {
    atelier.panel(gate,x,2.29,.116,2.63,.19,.11);
    atelier.panel(gate,x,3.63,.19,.094,.23,.11);
  }
  for(const x of [-3.23,-.83]) {
    atelier.panel(gate,x,3.28,2.18,.08,.08,.17);
    atelier.panel(gate,x,1.66,2.18,.08,.08,.17);
  }
  atelier.panel(ivory,-3.22,2.84,.85,.39,.065,.17);
  for(let i=0;i<3;i++) atelier.panel(burgundy,-3.22,2.93-i*.092,.6,.039,.037,.22);
  const loft=face(0,-41.41,0);
  loft.panel(timber,3.38,5.4,1.88,1.15,3.26,-1.55);
  loft.panel(dark,3.38,5.54,1.28,.6,.11,.16);
  loft.bay(3.38,5.44,.55,.63,false,gate);
  for(const side of [-1,1]) add(timber,new T.BoxGeometry(1.37,.12,3.86).rotateZ(-side*.41),
    ...loft.pos(3.38+side*.59,6.14,-1.55));
  for(const x of [3.7,5.43,7.16,8.89]) {
    for(const side of [-1,1]) {
      atelier.panel(blue,x+side*.59,3.09,.1,2.19,.15,.25);
      atelier.panel(ivory,x+side*.5,4.24,.26,.07,.17,.22);
    }
    atelier.panel(blue,x,2.01,1.43,.13,.29,.26);
  }
  atelier.panel(burgundy,1.68,2.86,.52,.32,.11,.34);
  atelier.panel(blue,1.68,4.4,2.3,.16,.64,.36);
  for(let i=0;i<59;i++) box(blue,-14.5+i*.25,2.32,-40.51,.241,2.55,.12);
  for(const y of [1.73,3.16]) box(blue,-7.2,y,-40.41,14.95,.11,.08);
  // Timber gable visible on the left of the three station doors.
  block('vaneeva',timber,4.2,slate,2.24);
  const cottage=face(0,-59.6,0);
  for(const x of [-74,-71.4,-68.8,-66.2,-63.6]) {
    cottage.bay(x,3.3,1.24,2.05,false,ivory);
    cottage.panel(burgundy,x,4.52,1.78,.23,.27);
  }
  for(const x of [-75.6,-61.36]) cottage.pier(x,3.33,4.17);
  block('station',taupe,8.08,slate,1.36);
  block('stair',taupe,8.13,slate,1.37);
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
  for (const x of [-45.9,-41.2,-36.88,-32.1]) engine.panel(ivory,x,3.24,.18,4.1,.26);
  for (const x of [-44,-41.8,-38.9]) disk(iron,x,11.6,-61,.028,5.6,8);
  const enamel=finish('Station enamel',0x224c74,.18,.4);
  engine.panel(enamel,-39.03,5.44,12.87,.89,.22);
  const doorSteel=finish('Sectional doors',0xaaa79a,.16,.68);
  for(const u of [-43.25,-39.02,-34.79]) {
    engine.panel(doorSteel,u,2.95,3.19,3.6,.035,.25);
    for(let i=0;i<6;i++) engine.panel(slate,u,1.56+i*.46,3.2,.021,.022,.28);
    engine.panel(iron,u-.74,2.38,.26,.047,.092,.31);
  }
  const stationWest=face(0,-55.4,0);
  stationWest.panel(enamel,-49,5.04,1.83,.85,.09,.19);
  for(const [j,m] of [ivory,crimson,ivory].entries()) stationWest.panel(m,-49.52+.52*j,5.06,.36,.57,.046,.263);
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
  const curb=finish('Verge edging',0x998e7c);
  // Paved entrances are set behind the continuous street kerbs.
  box(path,-64.25,1.15,-.25,2.1,.16,31.9);
  box(path,-64.25,1.123,18.79,2.1,.09,6.21);
  box(path,-64.45,1.15,32.6,2.1,.16,21.5);
  box(path,-91.7,1.144,18.75,21.4,.16,4.7);
  box(path,111.35,1.158,-1.5,8.82,.16,67);
  box(park,6,1.202,-36.57,19,.126,3.54);
  box(path,60.4,1.123,-37.93,54,.22,2.78);
  box(path,-78,1.175,7.6,3.18,.16,15.2);
  box(path,-78,1.186,29,3.18,.16,14);
  box(path,-73,1.175,40,22,.16,2.87);
  box(path,-21.5,1.164,85,56,.15,4.6);
  box(path,57,1.15,84.6,8.95,.16,4.2);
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
    for(let i=-5;i<=5;i++) {
      const d=z+i*.251;
      line(chalk,[[-65.46,1.41,d],[-65.46,1.96,d+.21],[-65.46,2.5,d]],.014,2);
    }
    for(const d of [z-side*1.63,z+side*1.63]) box(chalk,-65.49,1.99,d,.11,1.81,.11);
    for(let i=0;i<10;i++) {
      const centre=z+side*(2.14+i*.75);
      line(iron,[[-65.51,1.42,centre-.36],[-65.51,1.95,centre],[-65.51,1.42,centre+.36]],.018,2);
    }
  }
  // Projecting eaves, masonry jambs and hood spanning the school steps.
  const schoolSide=face(-88.7,33,PI/2);
  for(const y of [1.87,4.85,8.71]) schoolSide.panel(ivory,0,y,12.96,.139,.23,.19);
  for(let i=0;i<6;i++) schoolSide.pier(-6.07+i*2.43,6.67,4.13);
  const portal=face(-102.5,20,PI/2);
  for(const side of [-1,1]) {
    portal.panel(ivory,2.06*side,2.76,.22,3.34,.23,1.84);
    portal.panel(glass,.63*side,2.72,1.11,2.44,.1,.22);
    portal.panel(ivory,.63*side,3.17,1.14,.074,.08,.295);
    add(burgundy,new T.BoxGeometry(2.84,.18,2.87).rotateZ(-side*.27),
      ...portal.pos(side*1.29,4.6,1.36),PI/2);
  }
  for(let i=0;i<3;i++) portal.panel(white,0,1.14+i*.11,5.56,.14,3.78-i*.47,1.85-i*.235);
  add(burgundy,new T.BoxGeometry(2.67,.17,7.86).rotateZ(-.32),-87.5,4.32,33.02);
  box(white,-87.42,2.34,33,2.5,2.69,7.75);
  box(burgundy,-87.5,4.45,8.09,2.55,.18,7.77);
  for(const z of [5.06,11.02]) disk(iron,-86.34,2.8,z,.055,3.25,8);
  // Twin lantern and utility cover at the entrance to Vaneeva.
  const lens=finish('Frosted lantern',0xffe6aa);
  const lampX=-59.88, lampZ=-23.62;
  disk(iron,lampX,3.69,lampZ,.075,5.39,12);
  disk(iron,lampX,1.71,lampZ,.146,1.42,12);
  disk(iron,lampX,6.57,lampZ,.066,.61,10);
  for(const side of [-1,1]) {
    const dx=1.07*side;
    line(iron,[[lampX,6.07,lampZ],[lampX+dx*.33,6.31,lampZ],[lampX+dx,6.31,lampZ]],.041,6);
    add(lens,new T.CylinderGeometry(.217,.116,.52,6),lampX+dx,6.58,lampZ);
    add(iron,new T.ConeGeometry(.288,.17,6),lampX+dx,6.925,lampZ);
    disk(iron,lampX+dx,7.04,lampZ,.038,.115,7);
    for(let j=0;j<6;j++) {
      const a=PI*j/3;
      line(iron,[[lampX+dx+.121*sin(a),6.32,lampZ+.121*cos(a)],
        [lampX+dx+.22*sin(a),6.84,lampZ+.22*cos(a)]],.013,1);
    }
  }
  disk(curb,-59.95,1.026,-21.68,.54,.04,28);
  disk(iron,-59.95,1.052,-21.68,.347,.025,28);
  const poles=[[-63.5,41],[-63,30],[-64,-9],[-64,-28],[-57,-43],[-21,-42],[11.3,-36.4],[32,-37]];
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
  for(const z of [-29.7,-19.2,-8.7,-.85]) {
    disk(iron,107.82,2.38,z,.046,2.42,10);
    orb(ivory,107.82,3.66,z,.165,.187,.165);
  }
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
    [-75,6],[-74,11],[-76,41],[-86,43],[-69,42],[-68,47],[-58,-40],
    [76,-23],[79,-31],[86,-42],[113,-44],[111,-40],[110,-49],
    [65,34],[66,39],[65,43],[66,49],[85,34],[89,43],[85,52],[85,60],[84,71],[44,-36],
    [-9,-46],[-6,-44],[12.25,-42],[-14,-42],[-18,-43],[-70,30],[-65.9,37],[69,32],[67,29],[-68,26],[-64,25],[-70,10],[-54,-56],[-59,-56],[-7,-73],[0,-72],[7,-70],[-52,-45],[-58,-48],[14,-47],[14,-55]]) {
    const h=7.4+rand()*3.88, r=3.17+rand()*1.14;
    if(x>106 && z<0) tree(x,z,h*.67,r*.87,false);
    else tree(x,z,h,r,false);
  }
  // Tree lines framing the school gate, behind the end of the hall,
  // and at the timber fence. Positions are fitted against the summer views.
  for(const [x,z,r,h] of [[-64,11,3.6,6.8],[-64.4,36,3.5,7.4],[-72,14,4.4,6.4],
    [-76,28.5,2.37,4.4],[-63,5,4.2,7],[-67,-22.3,4.5,7],[-74,-24,5.9,6.2],
    [-82,-31,5.4,7],[-70,-32,4.2,5.7],[-70,-40,4.1,6],[-64,-52,4.7,7],
    [-56,-48,4.8,7.5],[-58,-44,4.6,6.9],[-8,-43,5.2,7.2],[-3.4,-45,5.4,8.5],
    [13.7,-45.6,4.4,8.1],[16.4,-49,5.1,7.5],[112,-42,5.3,6.9],
    [69.6,37,4.2,6.7],[70,42,4.6,6.9],[70.2,47,3.9,6.5],[71,57,4.2,7],
    [89,49,4.2,6.3],[88,57,5,7.4],[85,65,4.7,7.3],[87,78,4.2,7.2],
    [62.5,-38.7,3.5,6.4],[63.2,-32,5.2,7.1],[68,-29,4.7,6.3]]) tree(x,z,h,r,false);
  tree(110.3,-7.2,3.43,1.7,false);
  tree(109.5,-25.5,2.67,1.39,false);
  // Dense border behind the blue fence and along the far junction.
  for(const [x,z,r,h] of [[-11,-40,4.3,4],[-7,-40,3.6,3.2],[-13,-46,4.8,7.9],
    [13.7,-53.8,5.2,8],[14.5,-60.8,5.3,9],[34,-56.6,4.1,7.5],
    [-76,-39,4.5,7.3],[-81,-42,5.1,7.9],[-82,-48,4.5,7.6],
    [117,-41,4.5,8],[126,-43,4.5,8],[102,-55,4,6],[102,-61,5,8],
    [65,27,3.3,6.2],[70.7,34,4.4,6.8],[69.8,52,4.3,7.5],
    [-47.5,26,4.1,7.1],[-45.7,32.6,4.7,7.6],[-46.2,37.1,4.6,8.3]]) tree(x,z,h,r,false);
  for(let j=0;j<24;j++) {
    const a=j*2.4,r=2.8+rand()*5;
    orb(pine,70+sin(a)*r,1.48+rand()*.29,-15+cos(a)*r,.95,.69,.91);
  }
}
