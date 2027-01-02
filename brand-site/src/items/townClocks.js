import * as T from 'three';
import { grabHand } from './clockHands.js';

export function townClocks(banks, iron) {
  const faces = [
    ['Hall',23.17,10.32,80.78,0,1],
    ['Kirova',115.35,11.68,6.8,-Math.PI/2,1.18],
  ].map(([name,x,y,z,yaw,size])=>{
    const face=new T.Group();
    face.name=name+' clock';
    face.position.set(x,y,z);
    face.rotation.y=yaw;
    face.scale.setScalar(size);
    banks.add(face);
    const hands=[.58,.85].map((length,i)=>{
      const hand=new T.Mesh(new T.BoxGeometry(i?.054:.082,length,.046).translate(0,length*.5,0),iron);
      hand.name=i?'Minute hand':'Hour hand';
      hand.position.z=i*.064;
      face.add(hand);
      return hand;
    });
    return {face,hands};
  });
  let minute;
  function clock(h,m) {
    minute=h*60+m;
    for (const {hands} of faces) {
      hands[0].rotation.z=-Math.PI*minute/360;
      hands[1].rotation.z=-Math.PI*minute/30;
    }
  }
  // Project the pointer onto the actual dial plane, even at an angle.
  // Discard back faces and any dial hidden by a closer facade.
  const walls=banks.children.filter(o=>o.isMesh && !['Iron','Brass inlay'].includes(o.name));
  function pickClock(raycaster) {
    for(const {face} of faces) {
      const inverse=face.matrixWorld.clone().invert();
      const plane=new T.Plane(new T.Vector3(0,0,1),0);
      function point(ray) {
        const local=ray.clone().applyMatrix4(inverse);
        return local.direction.z<-.12 && local.intersectPlane(plane,new T.Vector3());
      }
      const p=point(raycaster.ray);
      if(!p || p.length()>1.19) continue;
      const distance=face.localToWorld(p.clone()).distanceTo(raycaster.ray.origin);
      if(raycaster.intersectObjects(walls,false)[0]?.distance < distance-.06) continue;
      const move=grabHand(minute,p.x,p.y);
      return ray=>{
        const q=point(ray);
        if(q) return move(q.x,q.y);
      };
    }
  }
  clock(10,55);
  return {clock,pickClock};
}
