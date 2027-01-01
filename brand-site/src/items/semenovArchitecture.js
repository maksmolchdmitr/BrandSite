import * as T from 'three';

// Fronts face the pond. u is measured across a facade, d out towards
// the viewer, relative to the front wall at pavement level.
export function buildPerimeter({add,box,orb,disk,line,finish,rand,pale,stone,iron}) {
  const {sin,cos,PI}=Math;
  const cream = finish('Plasterwork',0xfff4dd);
  const mustard = finish('Ochre stucco',0xffdb8b);
  const culture = finish('Cultural centre',0xffe6a1);
  const lime = finish('Lime render',0xfff7e5);
  const slate = finish('Roofing',0x8192a3,.36,.53);
  const brick = finish('Brickwork',0xae6a53);
  const panes = [0x29343e,0x405367,0x53646d,0x2c3638,0x526576].map(c=>finish('Window glass',c,.28,.21));
  const lead = finish('Zinc',0x656c71,.56,.45);
  const plinth = finish('Block masonry',0x585558);
  const terracotta = finish('Shop fascia',0x8e3424);
  const gold = finish('Clock trim',0xf3bd31,.4,.35);
  const black = finish('Recess',0x181818);
  const roofShape = new T.BufferGeometry();
  // Hipped roof with a longitudinal ridge.
  roofShape.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,1, 1,0,1, .61,1,0, -1,0,1,.61,1,0,-.61,1,0,
    1,0,-1,-1,0,-1,-.61,1,0,1,0,-1,-.61,1,0,.61,1,0,
    -1,0,-1,-1,0,1,-.61,1,0,1,0,1,1,0,-1,.61,1,0,
  ],3));
  roofShape.computeVertexNormals();
  function block(mat,x,z,yaw,width,depth,h,bays,floors,style='plain') {
    const pt=(u,y,d)=>[x+u*cos(yaw)+d*sin(yaw),y+1.1,z-u*sin(yaw)+d*cos(yaw)];
    function part(m,u,y,d,w,hh,t) { box(m,...pt(u,y,d),w,hh,t,yaw); }
    const arch = style==='merchant';
    const municipal = mat===culture;
    const blank = style==='blind' || style==='entrance';
    part(mat,0,h/2,-depth/2,width,h,depth);
    part(plinth,0,.384,-depth/2,width+.08,.79,depth+.08);
    for(let i=0;i<4;i++) part(lead,0,.21*i,.06,width,.014,.025);
    part(lead,0,.835,.09,width+.13,.066,.14);
    for (const [height,overhang,thickness] of [[.28,.19,.16],[.52,.1,.092],[.17,.23,.09]]) {
      part(cream,0,h-height,-depth/2,width+overhang*2,thickness,depth+overhang*2);
    }
    const pitch = Math.min(2.46,depth*.14);
    part(lead,0,h-.03,-depth/2,width+.63,.132,depth+.65);
    if(!blank) {
      add(slate,roofShape.clone().scale(width*.5+.28,pitch,depth*.5+.31),...pt(0,h,-depth/2),yaw);
      part(lead,0,h+pitch,-depth/2,width*.62,.108,.18);
      const n = Math.round(width/.68);
      for(let i=0;i<=n;i++) {
        const u=(i/n-.5)*width;
        const t=Math.min(1,(width/2-Math.abs(u))/(width*.19));
        line(slate,[pt(u,h+.025,.28),pt(u,h+.025+pitch*t,.28-(depth/2+.28)*t-.001)],.018,1);
      }
      for(const s of [-1,1]) {
        const a=s*width*.275;
        part(mat,a,h+pitch-.19,-depth*.41,.6,1.31,.53);
        part(lead,a,h+pitch+.49,-depth*.41,.76,.11,.68);
        if(municipal) {
          part(black,a,h+.7,-depth*.18,1.02,.58,.68);
          for(const k of [-1,1]) {
            const panel=new T.BoxGeometry(.8,.082,1.5).rotateZ(-k*.67);
            add(slate,panel,...pt(a+k*.31,h+.97,-depth*.19),yaw);
          }
        }
      }
    }
    for(const k of [-1,1]) {
      const u=k*(width*.5-.32);
      part(arch?cream:mat,u,h/2,.055,.58,h,.14);
      line(lead,[pt(u,h,.31),pt(u,h-.54,.31),pt(u,h-.94,.18),pt(u,.45,.18),pt(u,.25,.32)],.052,8);
      for(let j=1;j<h;j+=1.75) part(iron,u,j,.18,.13,.034,.136);
    }
    if(style==='entrance') {
      part(cream,0,4.35,1.55,width+.84,.32,3.8);
      for(const k of [-1,1]) {
        part(iron,k*4.4,2.1,3,.123,4.2,.123);
        part(panes[0],k*2.18,2.11,.1,3.6,2.95,.15);
        for(let i=-1;i<=1;i++) part(iron,k*2.18+i*.9,2.1,.23,.054,3,.12);
      }
      for(let i=0;i<6;i++) part(stone,0,.52-i*.105,2+i*.29,12,1,3.7);
      const face=(material,u,y,d,r,thickness)=>add(material,new T.CylinderGeometry(r,r,thickness,44).rotateX(PI/2),...pt(u,y,d),yaw);
      face(gold,3.6,8.65,.17,1.52,.27);
      face(pale,3.6,8.65,.33,1.07,.08);
      for(let i=0;i<12;i++){
        const a=i*PI/6;
        part(black,3.6+.88*sin(a),8.65+.88*cos(a),.385,.062,.105,.043);
        orb(terracotta,...pt(3.6+1.32*sin(a),8.65+1.32*cos(a),.325),.106,.151,.09);
      }
      line(iron,[pt(3.15,9.12,.42),pt(3.6,8.65,.42),pt(4.21,8.14,.42)],.046,4);
      if (typeof document !== 'undefined') {
        const canvas=document.createElement('canvas');
        canvas.width=1024;canvas.height=400;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#ac2f18';ctx.textAlign='center';
        ctx.font='900 203px Arial';ctx.fillText('ДОМ',512,189);
        ctx.font='900 151px Arial';ctx.fillText('КУЛЬТУРЫ',512,360);
        const sign=finish('Entrance lettering',0xffffff);
        sign.map=new T.CanvasTexture(canvas);
        sign.map.colorSpace=T.SRGBColorSpace;
        sign.alphaTest=.4;
        add(sign,new T.PlaneGeometry(7.7,3),...pt(-1.88,7.53,.21),yaw);
      }
    }
    if(blank) return;
    for(let i=0;i<bays;i++) {
      const u=(i-(bays-1)/2)*(width-1.6)/bays;
      if(arch||municipal) part(mat,u+(width-1.6)/bays*.5,h*.53,.075,.29,h*.86,.155);
      for(let j=0;j<floors;j++) {
        const loft=(h-.77)/floors, y=loft*(j+.53)+.22;
        const w=Math.min(municipal?2.54:1.75,(width-1.6)/bays*.61);
        const hh=municipal ? 1.94 : loft*.57;
        part(plinth,u,y-.045,.004,w+.34,hh+.33,.064);
        part(arch?cream:pale,u,y,.053,w+.21,hh+.18,.105);
        part(panes[Math.floor(rand()*panes.length)],u,y,.145,w,hh,.066);
        for(const k of municipal?[-1,1]:[0]) part(pale,u+k*w/6,y,.19,.065,hh,.06);
        part(pale,u,y+hh*.18,.2,w,.067,.071);
        part(pale,u,y-hh*.54,.17,w+.41,.11,.26);
        if (j>0) {
          const shadow = panes[2+(i%3)];
          part(shadow,u,y+hh*.363,.186,w-.029,hh*.258,.012);
          if (!municipal) part(pale,u,y+hh*.363,.205,.048,hh*.25,.026);
        }
        if(arch && j>0) {
          const points = Array.from({length:11},(_,k)=>pt(u+cos(PI*k/10)*w*.55,y+hh*.5+.46*sin(PI*k/10),.121));
          line(cream,points,.112,12);
          part(cream,u,y+hh*.5+.49,.18,.21,.27,.25);
          for(const k of [-1,1]) part(cream,u+k*w*.58,y,.13,.146,hh,.2);
        }
      }
    }
    if(floors===2 && !municipal) part(cream,0,(h-.66)/2,.12,width,.16,.28);
    if(arch) {
      for(let i=0;i<width/.45;i++) part(cream,-width/2+i*.45,h-.47,.17,.22,.295,.25);
      part(cream,0,h+.49,.05,width*.19,1.36,.41);
      part(slate,0,h+1.17,.05,width*.2,.136,.58);
      part(terracotta,0,3.46,.24,width*.41,.694,.28);
      for(const k of [-1,1]) part(plinth,k*width*.1,1.41,.33,1.24,2.77,.16);
    }
    // Side elevations visible from the ends of the promenade.
    for(const k of [-1,1]) for(let i=1;i<depth/3.15;i++) for(let j=0;j<floors;j++) {
      const y=h*(.28+j*.46);
      part(cream,k*(width*.5+.035),y,-i*3.1,.11,2.08,1.6);
      part(panes[(i+j)%5],k*(width*.5+.12),y,-i*3.1,.055,1.87,1.39);
      part(pale,k*(width*.5+.17),y,-i*3.1,.064,1.87,.058);
    }
  }
  block(mustard,-87,20,PI/2,39,16,9,13,2,'merchant');
  block(cream,-68,-8,PI/2,16,22,8.6,5,2);
  block(brick,-86,-36,PI/2,17,17,7.3,5,2);
  block(lime,6,-41,0,10,12,6.7,3,2);
  block(cream,62,-42,0,54,10,7,17,2);
  block(brick,-36,-54,0,37,17,8,11,2);
  block(culture,21.2,27.5,PI,13.8,12,10.8,4,2);
  block(lime,51.4,26.8,PI,13.8,12,11.6,0,2,'blind');
  block(culture,36.3,36.1,PI,17.1,23,9.1,5,2);
  block(lime,36,32.6,PI,10,4,5.25,0,1);
  block(lime,13.8,29.3,PI,5.55,7,4.43,0,1);
  block(culture,11.4,44,-PI/2,11,24,10.5,4,2);
  block(lime,13,53.8,PI,14,26,11.8,0,2,'entrance');
  block(mustard,115,-18,-PI/2,38,12,9.83,12,2,'merchant');
  block(cream,118,14,-PI/2,33,12,8.6,10,2,'merchant');
  block(cream,110,58,-PI/2,17,15,8.8,5,2);
  block(brick,106,-69,-PI/2,18,14,7.5,6,2);

  // Parked cars along the perimeter road, away from the pedestrian deck.
  const paint = [0x273b50,0x6a7379,0xcacdd0,0x242428,0x663333].map(c=>finish('Paint',c,.45,.29));
  function car(x,z,a,c) {
    const pt=(u,y,v)=>[x+cos(a)*u+sin(a)*v,1.147+y,z+cos(a)*v-sin(a)*u];
    const m=paint[c];
    box(m,...pt(0,.63,0),4.34,.57,1.78,a);
    box(m,...pt(.45,.924,0),3.49,.128,1.75,a);
    const cabin=new T.CylinderGeometry(.68,1,1,4).rotateY(PI/4).scale(1.95,.584,1.18);
    add(panes[0],cabin,...pt(.22,1.218,0),a);
    box(m,...pt(.22,1.524,0),1.99,.071,1.22,a);
    for(const s of [-1,1]) {
      box(m,...pt(.33,1.207,s*.712),.103,.6,.092,a);
      box(lead,...pt(0,.387,s*.896),3.72,.071,.022,a);
      box(pale,...pt(-2.19,.768,s*.61),.065,.149,.38,a);
      box(terracotta,...pt(2.19,.747,s*.642),.065,.16,.34,a);
      box(black,...pt(s*2.176,.53,0),.064,.21,.65,a);
      for (const k of [-1,1]) {
        add(black,new T.CylinderGeometry(.344,.344,.244,14).rotateX(PI/2),...pt(k*1.37,.35,s*.836),a);
        add(lead,new T.CylinderGeometry(.194,.194,.013,12).rotateX(PI/2),...pt(k*1.37,.35,s*.962),a);
      }
    }
  }
  for(const [z,c] of [[-21,2],[-16,0],[-8,3],[-1,1],[9,0],[12,2],[16,1]]) {
    car(97,z,0,c);
    car(-51.5,z,PI,(c+1)%5);
  }
  for(const [x,c] of [[-22,1],[-14,3],[-3,0],[11,2],[21,4],[33,2]]) car(x,-26.35,0,c);
  // Lattice communications mast on the far side of the road.
  function mast(x,z,h) {
    const corner=(k,y)=>{
      const w=2.2-1.76*y/h;
      return [x+w*cos(PI*k/2),y+1.1,z+w*sin(PI*k/2)];
    };
    for(let k=0;k<4;k++) {
      line(lead,[corner(k,0),corner(k,h)],.074,1);
      for(let i=0;i<14;i++) {
        const y=i*h/14;
        line(lead,[corner(k,y),corner(k+1,y),corner(k,y+h/14)],.033,4);
      }
    }
    for (const y of [h*.57,h*.88,h]) {
      disk(lead,x,y+1,z,1.49,.12,12);
      for(let i=0;i<6;i++) disk(lead,x+1.4*cos(i*PI/3),y+1.71,z+1.4*sin(i*PI/3),.045,1.56,6);
    }
  }
  mast(53,-72,43);
  disk(lead,57,12.5,-47,.21,23,12);
  disk(lead,57,23.5,-47,1.19,.25,16);
  for (let i=0;i<7;i++) disk(lead,57+sin(i),24.27,-47+cos(i),.047,1.43,6);
}
