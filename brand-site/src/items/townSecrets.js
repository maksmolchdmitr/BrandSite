import * as T from 'three';

const {sin,cos,PI}=Math;
const places=[
  ['bird',6,11], ['flutter',7,12], ['flutter',23], ['spoons',16], ['spoons',22],
  ['engine',17], ['cat',20], ['planes',21],
];

// Only a deliberate double tap in a local view reveals these props.
// Keep the survey model, normal lighting and street sounds unchanged.
export function townSecrets(banks) {
  const root=new T.Group();
  root.name='Town surprises';
  root.visible=false;
  banks.add(root);
  const ball=new T.SphereGeometry(1,16,12), box=new T.BoxGeometry();
  const paint=color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.39});
  const light=color=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide});
  const gold=light(0xffc447), fire=light(0xff5022), white=light(0xfff2d4), blue=light(0x74d9ff);
  const red=paint(0xdb2523), dark=paint(0x241815), orange=paint(0xf58331);
  function group(parent) {
    const obj=new T.Group();
    parent.add(obj);
    return obj;
  }
  function part(parent,m,x,y,z,w,h=w,d=w,g=ball) {
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z);
    o.scale.set(w,h,d);
    parent.add(o);
    return o;
  }
  // Alternate views of the same spot share a prop. Distinct locations
  // have separate transforms even when their props look alike.
  const byView=new Map();
  for(const [name,id,...aliases] of places) {
    const obj=group(root);
    obj.name=name;
    obj.visible=false;
    const site={id,name,obj};
    byView.set(id,site);
    for(const alias of aliases) byView.set(alias,site);
  }
  const bird=byView.get(6).obj, engine=byView.get(17).obj, cat=byView.get(20).obj;
  // Firebird over the portico. Articulate each wing at its shoulder.
  part(bird,fire,0,0,0,.52,.62,1);
  part(bird,gold,0,.44,.69,.43);
  part(bird,fire,0,.35,1.14,.19,.12,.32);
  const wings=[-1,1].map(s=>{
    part(bird,dark,s*.19,.52,1.02,.079);
    const wing=group(bird);
    for(let i=0;i<8;i++){
      const len=2.3-.13*i;
      part(wing,i%2?gold:fire,s*len*.55,.08,.54-i*.21,len*.57,.093,.21).rotation.y=-s*.18;
    }
    for(let j=1;j<=3;j++) part(bird,j%2?gold:fire,s*.21*j,-.23,-1.68,.16,.13,1.51).rotation.y=-s*j*.15;
    return wing;
  });
  const makeButterflies=parent=>Array.from({length:24},(_,i)=>{
    const moth=group(parent);
    part(moth,dark,0,0,0,.053,.17,.047);
    const wings=[-1,1].map(s=>{
      const wing=group(moth);
      part(wing,i%3?gold:blue,s*.21,.13,0,.23,.17,.021).rotation.z=s*.51;
      part(wing,fire,s*.14,-.095,0,.14,.12,.025);
      part(wing,white,s*.28,.14,.03,.044);
      return wing;
    });
    return {moth,wings};
  });
  // Folded paper planes with a central keel and upturned wingtips.
  const paper=new T.BufferGeometry();
  paper.setAttribute('position',new T.Float32BufferAttribute([
    0,0,1.4, -1,.27,-1, -.09,0,-.8, 0,0,1.4, -.09,0,-.8, 0,-.37,-.91,
    0,0,1.4, 0,-.37,-.91, .09,0,-.8, 0,0,1.4, .09,0,-.8, 1,.27,-1
  ],3));
  const planes=[white,blue,gold,white,fire].map(m=>part(byView.get(21).obj,m,0,0,0,1,1,1,paper));
  // A ginger cat peeks over the workshop roof and waves.
  part(cat,orange,0,0,0,.89,.73,.68);
  for(const s of [-1,1]){
    part(cat,orange,s*.55,.68,0,.31,.65,.31,new T.ConeGeometry(1,1,12)).rotation.z=-s*.23;
    part(cat,dark,s*.36,.07,.61,.082,.14,.07);
    part(cat,white,s*.19,-.17,.62,.23,.16,.12);
    for(const dy of [-.08,.06]) part(cat,white,s*.64,-.21+dy,.69,.34,.016,.016).rotation.z=s*dy;
  }
  part(cat,dark,0,-.095,.78,.08,.054,.047);
  const paw=part(cat,orange,.89,0,.58,.18,.35,.17);
  part(cat,orange,-.51,-.59,.48,.21,.17,.26);

  // Wind-up fire engine, with ladder, hubs, roof beacon and twin lamps.
  const block=(m,x,y,z,w,h,d)=>part(engine,m,x,y,z,w,h,d,box);
  block(red,0,1,0,2.1,1.39,4.62);
  block(red,0,1.98,1.22,2.16,1.27,1.98);
  block(dark,0,2.07,2.225,1.91,.73,.062);
  block(white,0,.81,2.36,2.18,.21,.16);
  const beacon=part(engine,blue,0,2.83,1.28,.27,.25,.27);
  for(const s of [-1,1]){
    block(white,s*1.065,1.24,0,.06,.22,4.51);
    block(dark,s*1.09,2.07,1.23,.035,.68,1.52);
    part(engine,gold,s*.71,1.09,2.32,.174,.149,.12);
    for(const z of [-1.46,1.42]){
      part(engine,dark,s*1.02,.51,z,.25,.51,.51);
      part(engine,white,s*1.25,.51,z,.051,.23,.23);
    }
    block(white,s*.4,1.98,-1,.088,.14,2.72);
  }
  for(let i=0;i<8;i++) block(white,0,1.98,-2.16+i*.31,.81,.061,.079);

  const makeSpoons=parent=>[-1,1].map(s=>{
    const spoon=group(parent);
    part(spoon,gold,0,0,0,.13,2.25,.14);
    part(spoon,dark,0,1.73,0,.72,1.06,.22);
    part(spoon,red,0,1.73,.19,.58,.93,.066);
    for(let i=0;i<8;i++) {
      const a=i*PI/4;
      part(spoon,gold,.31*sin(a),1.73+.49*cos(a),.25,.093,.177,.04).rotation.z=-a;
    }
    part(spoon,dark,0,1.73,.29,.16,.16,.03);
    spoon.position.x=s*1.32;
    return spoon;
  });

  for(const site of new Set(byView.values())) {
    if(site.name==='flutter') site.butterflies=makeButterflies(site.obj);
    if(site.name==='spoons') site.spoons=makeSpoons(site.obj);
  }
  const active=new Map();
  let last;
  function tap(id,e) {
    const site=byView.get(id);
    if(!site) return false;
    const pair=last?.id===id && e.timeStamp-last.t<540 && Math.hypot(last.x-e.clientX,last.y-e.clientY)<32;
    last=pair?null:{id,x:e.clientX,y:e.clientY,t:e.timeStamp};
    if(pair && !active.has(site)) active.set(site,{age:0});
    return true;
  }
  const eye=new T.Vector3();
  function update(dt,camera,sound) {
    if(!active.size) return;
    banks.worldToLocal(eye.copy(camera.position));
    for(const [site,event] of active) {
      event.age+=dt;
      if(event.age>=10) {
        site.obj.visible=false;
        active.delete(site);
        continue;
      }
      site.obj.visible=true;
      animate(site,event.age,camera);
      sound?.(site.name,event.age,event);
    }
    root.visible=active.size>0;
  }
  function animate({name,id,obj,butterflies,spoons},t,camera) {
    obj.scale.setScalar(Math.min(1,t*3,(10-t)*2));
    const face=()=>{obj.rotation.y=Math.atan2(eye.x-obj.position.x,eye.z-obj.position.z);};
    if(name==='bird') {
      obj.position.set(18+7*sin(t*1.1),10+1.6*sin(t*2.2),87+cos(t*1.1));
      face();
      bird.rotation.z=.31*cos(t*1.1);
      wings[0].rotation.z=.62*sin(t*8);
      wings[1].rotation.z=-wings[0].rotation.z;
    } else if(name==='cat') {
      obj.position.set(4.44,6.69+.54*Math.min(1,t)+.12*sin(2*t),-43.7);
      face();
      paw.position.y=.23+.38*sin(7*t);
      paw.rotation.z=.56*sin(7*t);
      cat.rotation.z=.09*cos(2*t);
    } else if(name==='engine') {
      obj.position.set(-39,1.14,-54+17*Math.sin(PI*t/10)**2);
      beacon.material=sin(9*t)>0?blue:white;
    } else if(name==='spoons') {
      if(id===16) obj.position.set(111,8,1.4);
      else obj.position.set(94,6.6,-29);
      face();
      const swing=.16+.43*(.5+.5*cos(t*7));
      spoons[0].rotation.z=-swing;
      spoons[1].rotation.z=swing;
    } else if(name==='planes') {
      obj.position.set(-76,6,19);
      planes.forEach((plane,i)=>{
        const a=t*.95+i*1.26;
        plane.position.set(10*sin(a),1.14*sin(a*2),4*cos(a));
        plane.rotation.set(-.19*cos(a*2),Math.atan2(10*cos(a),-4*sin(a)),.52,'YXZ');
      });
    } else {
      if(id===23) obj.position.set(-47,3.12,25);
      else obj.position.set(-20.72,3.12,50.22);
      butterflies.forEach(({moth,wings},i)=>{
        const a=i*2.4+t*(.57+i*.025), r=id===23?2+i%3:4+i%6;
        moth.position.set(r*cos(a),1.27*sin(a*3)+.29*sin(4*t+i),r*sin(a));
        moth.quaternion.copy(camera.quaternion);
        moth.rotateZ(.37*sin(a*4));
        wings[0].rotation.y=.96*sin(t*21+i);
        wings[1].rotation.y=-wings[0].rotation.y;
      });
    }
  }
  return {tap,update};
}
