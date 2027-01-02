import * as T from 'three';

// Rectified to the pond axes from OSM way 114688965. [west,east,near,far]
// are local x and z bounds in metres. Include the portico in the exclusion zone.
export const hallFootprint = [
  [14,28,27,38], [49,54.2,25.8,51], [28,44,36,60.6],
  [11,28,38,51], [5.3,10,39.8,50.4], [12.4,25.9,50.4,80],
  [25.9,28,51,60.6], [42.4,52.4,51,63.5], [10.5,29,80,86],
  [10.3,14,34.4,38], [54.2,61.1,25.8,36], [44,49,32,51],
];

export function hallClearance(x,z) {
  return Math.min(...hallFootprint.map(([l,r,n,f]) =>
    Math.hypot(Math.max(l-x,0,x-r), Math.max(n-z,0,z-f))));
}

export function buildPerimeter({add,box,orb,disk,line,finish,iron}) {
  const pale = finish('Window frames',0xfbf9ee);
  const {sin,cos,PI}=Math;
  const ochre=finish('Cultural centre',0xffedb5);
  const white=finish('Lime render',0xfff9ec);
  const roof=finish('Roofing',0xaeb8c3,.35,.55);
  const zinc=finish('Zinc',0x747881,.51,.42);
  const base=finish('Block masonry',0x514b47);
  const glass=finish('Window glass',0x687780,.26,.28);
  const door=finish('Door',0x473b32);

  const gold=finish('Gilded leaves',0xf3b933,.42,.35);
  const brick=finish('Entrance granite',0x834c45);
  const ground=1.28;
  // The wings share walls around the raised stage house. Do not scatter
  // window bays round the building or through the neighbouring volumes.
  function wing(index,mat,h,pitch=0,ridgeAlongZ=false) {
    const [l,r,n,f]=hallFootprint[index];
    const x=(l+r)/2, z=(n+f)/2, w=r-l, d=f-n;
    box(mat,x,ground+h/2-.16,z,w,h+.32,d);
    box(base,x,ground+.23,z,w+.14,.81,d+.14);
    box(zinc,x,ground+.67,z,w+.18,.055,d+.18);
    box(white,x,ground+h-.12,z,w+.3,.23,d+.3);
    box(zinc,x,ground+h,z,w+.38,.08,d+.38);
    if (!pitch) return;
    const half=(ridgeAlongZ?w:d)/2+.24;
    const length=(ridgeAlongZ?d:w)+.45;
    const angle=Math.atan2(pitch,half);
    const yaw=ridgeAlongZ?PI/2:0;
    const along=Math.hypot(half,pitch);
    for(const s of [-1,1]) {
      const px=x+s*half*.5*sin(yaw), pz=z+s*half*.5*cos(yaw);
      add(roof,new T.BoxGeometry(length,.13,along),px,ground+h+pitch/2,pz,yaw,s*angle);
      const nSeams=Math.round(length/.68);
      for(let j=0;j<=nSeams;j++) {
        const u=(j/nSeams-.5)*length;
        add(zinc,new T.BoxGeometry(.014,.028,along),px+u*cos(yaw),ground+h+pitch/2+.074,pz-u*sin(yaw),yaw,s*angle);
      }
      const gable=new T.Shape([new T.Vector2(-half,0),new T.Vector2(half,0),new T.Vector2(0,pitch)]);
      add(mat,new T.ExtrudeGeometry(gable,{depth:.13,bevelEnabled:false}),
        x+s*(length*.5-.24)*cos(yaw),ground+h,z-s*(length*.5-.24)*sin(yaw),yaw+PI/2);
    }
    box(zinc,x,ground+h+pitch+.09,z,length,.13,.18,yaw);
  }
  // The grey hipped roof visible from above belongs to the low extension.
  // The taller three-window wall starts another eleven metres inland.
  wing(0,white,3.55);
  const hip = new T.BufferGeometry();
  const a=[13.68,4.94,26.67], b=[28.32,4.94,26.67];
  const c=[28.32,4.94,38.13], d=[13.68,4.94,38.13];
  const e=[18.8,6.25,32.4], f=[23.2,6.25,32.4];
  hip.setAttribute('position',new T.Float32BufferAttribute(
    [a,e,b, b,e,f, b,f,c, c,f,d, d,f,e, d,e,a].flat(),3));
  hip.computeVertexNormals();
  add(roof,hip);
  for(const [p,q] of [[a,e],[b,f],[c,f],[d,e],[e,f]]) line(zinc,[p,q],.044,1);
  box(base,19.5,6.25,32.4,.33,.75,.32);
  box(zinc,19.5,6.67,32.4,.48,.12,.48);
  for(const x of [14.3,27.7]) line(zinc,[[x,4.87,26.7],[x,4.55,26.85],[x,1.48,26.86]],.053,5);
  wing(1,white,10.6);
  // Street end of the fly tower, the low service room and its single window.
  wing(10,white,3.09,.84);
  wing(11,ochre,9.97);
  windowAt(55.48,25.8,3.01,PI,1.21,1.33);
  box(zinc,51.86,2.53,25.7,1.28,2.52,.17);
  box(base,51.86,3.84,25.59,1.43,.08,.28);
  box(iron,51.37,2.57,25.58,.04,.26,.09);
  for (const x of [49.3,53.97]) {
    line(zinc,[[x,11.86,25.6],[x,11.9,25.51],[x,1.48,25.51]],.054,3);
  }
  wing(2,ochre,7.65,2.4);
  wing(3,ochre,10.35,1.55);
  box(ochre,27.94,12.5,44.5,.24,2.4,13.3);
  box(zinc,27.94,13.74,44.5,.31,.06,13.5);
  wing(4,white,4.55,1.03);
  wing(5,ochre,10.81,1.22,true);
  wing(6,ochre,8.02);
  wing(7,white,10.9);
  wing(9,white,3.38,.58);
  // Walls rising above the lower pitched roofs.
  box(ochre,34.2,7.16,48.2,12.3,11.31,13.4);
  box(zinc,34.2,12.86,48.2,12.47,.12,13.61);
  box(white,19.15,7.56,80.09,13.63,12.63,.34);
  box(zinc,19.15,13.91,80.09,13.79,.084,.47);
  function windowAt(x,z,y,yaw,w=1.8,h=1.74,transom=true) {
    function part(m,u,v,d,width,height,depth) {
      box(m,x+u*cos(yaw)+d*sin(yaw),y+v,z-u*sin(yaw)+d*cos(yaw),width,height,depth,yaw);
    }
    part(base,0,0,.015,w+.2,h+.2,.04);
    part(pale,0,0,.06,w+.14,h+.14,.075);
    part(glass,0,0,.109,w,h,.036);
    for(const s of [-1,1]) part(pale,s*w/6,0,.152,.058,h,.067);
    if (transom) part(pale,0,h*.194,.156,w,.071,.07);
    part(pale,0,-h/2-.077,.14,w+.32,.105,.32);
    part(zinc,0,-h/2-.013,.203,w+.27,.031,.27);
    part(base,0,h/2+.033,.124,w+.18,.045,.073);
  }
  for(const x of [15.71,20.56,25.32]) {
    windowAt(x,38,9.82,PI,1.91,1.46);
    windowAt(x,38,6.23,PI,1.98,1.86);
    box(ochre,x+2.35,6.51,37.95,.35,9.84,.16);
    box(ochre,x+1.85,10.43,37.91,1.13,.14,.12);
    box(ochre,x+1.32,11,37.91,.094,1.24,.12);
  }
  box(pale,12.35,2.63,34.3,1.61,2.7,.19);
  box(iron,12.35,2.59,34.18,.035,2.58,.04);
  box(door,29.24,2.54,35.88,2.16,2.56,.25);
  for(const x of [11.5,27.56]) {
    const z=37.73;
    line(zinc,[[x,11.16,z],[x,10.85,z-.19],[x,10.4,z],[x,1.8,z],[x,1.54,z-.24]],.063,12);
    for(let i=2;i<=10;i+=2) disk(base,x,i,z,.081,.05,8);
  }
  for(const x of [20.55]) {
    const z=38.85, y=12.18;
    const front=new T.Shape([new T.Vector2(-.52,0),new T.Vector2(.52,0),new T.Vector2(0,.81)]);
    add(door,new T.ExtrudeGeometry(front,{depth:2.4,bevelEnabled:false}),x,y,z+1.93);
    for(const s of [-1,1]) add(roof,new T.BoxGeometry(1.12,.09,2.54).rotateZ(-s*.99),x+s*.31,y+.42,z+3.07);
  }
  box(zinc,32.8,10.15,41.8,2.1,.42,.8);
  box(door,32.8,10.23,41.34,1.66,.25,.13);
  box(roof,32.8,10.41,41.8,2.42,.09,.96);
  for (const z of [62.63,66.34,70.1,73.85,77.57]) {
    for (const y of [4.08,9.76]) windowAt(25.9,z,y,PI/2,1.91,2.66);
  }
  for (const x of [27.9,31.05,34.2,37.35,40.5,45.46]) {
    for(const y of [3.74,7.18]) windowAt(x,x>42?63.5:60.6,y,0,1.86,1.58);
  }
  // The service room has a single window on the parking side (above).
  // Its low roof ends at z=36. The taller storeys return to the tower
  // wall, several metres behind the former floating row of frames.
  const [,towerX,,towerEnd]=hallFootprint[1];
  const serviceEnd=hallFootprint[10][3];
  for(const z of [38.5,42,45.5,49]) {
    if(z-1.12<=serviceEnd || z+1.12>=towerEnd) continue;
    for(const y of [3.7,7.26]) windowAt(towerX,z,y,PI/2,1.86,1.72);
  }
  // Facing the square, opposite the pond. Rounded right-hand landing,
  // red stone stairs, dark posts, glazed doors and the clock on the sign.
  function landing(m,y,h,r) {
    box(m,18.1,y,82.48,15.2,h,2*r);
    disk(m,25.68,y,82.48,r,h,48);
  }
  landing(brick,1.74,1.12,2.42);
  landing(white,6.06,.53,2.67);
  for(let i=0;i<6;i++) box(brick,16.22,1.32+i*.17,86.51-i*.34,9.45,.205,.41);
  for(const x of [11.38,19.12,26.4]) disk(iron,x,4.01,83.95,.074,3.56,12);
  for(let i=0;i<4;i++) {
    const r=2.42;
    const a=Array.from({length:16},(_,j)=>[25.68+r*sin(j*PI/30),2.47+i*.31,82.48+r*cos(j*PI/30)]);
    line(iron,a,.023,16);
  }
  for(let i=1;i<=5;i++) disk(iron,25.68+2.42*sin(i*PI/10),2.85,82.48+2.42*cos(i*PI/10),.026,1.13,8);
  for(const [x,w] of [[11.01,.88],[23.36,5]]) {
    for(let j=0;j<=4;j++) box(iron,x+(j/4-.5)*w,2.85,84.84,.045,1.13,.05);
    for(let j=0;j<4;j++) box(iron,x,2.47+j*.31,84.84,w,.043,.043);
  }
  // The notice board under the portico is recessed. Represent its framed
  // panes without inventing event titles.
  box(zinc,15.97,3.68,80.34,6.26,2.57,.14);
  box(glass,15.97,3.68,80.43,6.1,2.41,.05);
  for(let i=0;i<5;i++) {
    const x=13.58+1.19*i;
    box(pale,x,3.66,80.49,1.08,2.18,.025);
    box([brick,zinc,glass][i%3],x,3.46,80.52,.98,1.33,.012);
  }
  for(const x of [11,25.72]) {
    line(iron,[[x,2.28,85],[x,3.26,85],[x,3.26,83.8]],.038,4);
  }
  box(door,21.96,3.58,80.25,4.23,2.72,.24);
  for(let j=0;j<4;j++) {
    box(glass,20.44+j*1.01,3.79,80.39,.92,1.94,.062);
    box(pale,20.84+j*1.01,3.38,80.46,.035,.42,.078);
  }
  for(let i=0;i<6;i++) add(brick,new T.BoxGeometry(.28,.28,.09).rotateZ(PI/4),13.58+i*2.15,5.34,80.28);
  if (typeof document !== 'undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=2048;canvas.height=1024;
    const ctx=canvas.getContext('2d');
    // Hand-drawn foliage and berries around the face. The transparent
    // parts leave the rendered plaster and the raised clock visible.
    ctx.scale(2048/13.6,1024/6.8);
    ctx.translate(-12.35,13.54);
    ctx.textAlign='center';
    ctx.save();
    ctx.translate(16.65,-9.4);
    ctx.scale(.009,.009);
    ctx.shadowColor='#492215';ctx.shadowBlur=9;ctx.shadowOffsetY=6;
    ctx.fillStyle='#be321b';ctx.font='900 177px Arial';ctx.fillText('ДОМ',0,0);
    ctx.font='900 124px Arial';ctx.fillText('КУЛЬТУРЫ',0,170);
    ctx.restore();
    const leaf=(x,y,a,l,c)=>{
      ctx.save();ctx.translate(x,-y);ctx.rotate(a);ctx.scale(l,l);
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(.13,-.42,.51,-.07,1,-.38);
      ctx.bezierCurveTo(.76,.11,.44,.32,0,0);
      ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#4a2316';ctx.lineWidth=.024;ctx.stroke();
      ctx.beginPath();ctx.moveTo(.06,0);ctx.quadraticCurveTo(.49,-.008,.83,-.24);
      ctx.strokeStyle='#ffe8a4';ctx.stroke();ctx.restore();
    };
    for(const [x,y,r] of [[13.53,9.94,.37],[19.79,9.94,.37],[21.98,11.82,.57],[23.13,12.14,.67],
      [24.46,12.1,.64],[24.96,11,.62],[24.94,9.9,.55],[24.48,8.92,.67],[23.81,8.46,.39]]) {
      for(let i=0;i<15;i++) leaf(x,y,i*2*PI/15,r*(1.15+.22*cos(i*3)),i%2?'#cc331e':'#b3751b');
      for(let i=0;i<6;i++) {
        const a=i*PI/3;
        ctx.beginPath();ctx.arc(x+sin(a)*.32*r,-y+cos(a)*.32*r,r*.18,0,PI*2);
        ctx.fillStyle='#aa170d';ctx.fill();ctx.strokeStyle='#491d0b';ctx.lineWidth=.016;ctx.stroke();
      }
    }
    const sign=finish('Entrance lettering',0xffffff);
    sign.map=new T.CanvasTexture(canvas);sign.map.colorSpace=T.SRGBColorSpace;sign.alphaTest=.35;
    add(sign,new T.PlaneGeometry(13.6,6.8),19.15,10.14,80.29);
  }
  const face=(material,d,r,thickness)=>add(material,new T.CylinderGeometry(r,r,thickness,64).rotateX(PI/2),23.17,10.32,d);
  face(iron,80.41,1.15,.22);
  face(gold,80.56,1.06,.11);
  face(pale,80.64,.985,.08);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    add(iron,new T.BoxGeometry(.045,.15,.046).rotateZ(-a),23.17+.85*sin(a),10.32+.85*cos(a),80.71);
  }

  // Two antenna silhouettes on the skyline in the summer deck photograph.
  for(let k=0;k<4;k++) {
    function corner(i,h) {
      const w=2.2-1.76*h/43;
      return [53+w*cos(PI*i/2),1.1+h,-72+w*sin(PI*i/2)];
    }
    line(zinc,[corner(k,0),corner(k,43)],.074,1);
    for(let i=0;i<14;i++) {
      const y=i*43/14;
      line(zinc,[corner(k,y),corner(k+1,y)],.038,1);
      line(zinc,[corner(k+1,y),corner(k,y+43/14)],.036,1);
    }
  }
  for(const y of [25,38,43]) disk(zinc,53,y,-72,1.54,.18,12);
  disk(zinc,55,12.5,-60,.21,23,12);
  disk(zinc,55,23.5,-60,1.19,.25,16);
  for (let i=0;i<7;i++) disk(zinc,55+sin(i),24.27,-60+cos(i),.047,1.43,6);
}
