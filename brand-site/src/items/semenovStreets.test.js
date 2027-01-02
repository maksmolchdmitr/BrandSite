import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { createFountain } from './semenovFountain.js';
import { onRoad } from './semenovRoads.js';
import streets from './semenovStreets.json' with { type: 'json' };

test('one continuous carriageway with no overlapping top surface, gaps or tree trunks', () => {
  const { model, dispose } = createFountain();
  const mesh = model.getObjectByName('Road surface');
  const { index, attributes:{position:p} } = mesh.geometry;
  assert.equal(streets.roads.length,1);
  function area(ring) {
    return Math.abs(ring.reduce((sum,[x,z],i) => {
      const [u,v] = ring[(i+1)%ring.length];
      return sum+x*v-z*u;
    },0)/2);
  }
  const [outside,...islands]=streets.roads[0];
  const expected=area(outside)-islands.reduce((a,b)=>a+area(b),0);
  let total=0;
  for(let i=0;i<index.count;i+=3) {
    const [a,b,c] = index.array.subarray(i,i+3);
    if([a,b,c].some(j=>Math.abs(p.getY(j)-1.14)>.0001)) continue;
    total+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-
                    (p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a)))/2;
  }
  assert.ok(Math.abs(total-expected)<.01, 'Triangulation must cover the street polygon exactly once');
  const routes=[
    // Last samples stay inside the chamfer at the end of the square.
    [[-60.8,115.1],[-56.4,18.9],[-54.8,-16.7],[-52.1,-24.7],[-41.4,-29.5],
      [25.3,-29.7],[34.2,-28.9],[40,-25],[70.8,17],[74,21.4],[80.25,110]],
    [[-81,18.7],[-56.4,18.9]], [[-56,48.5],[-107,49.8]], [[-52.1,-24.7],[-82,-52]],
    [[25.3,-29.7],[24,-79]], [[70.8,17],[92.7,-23.3],[102.9,-38.3],[119.9,-56.4]],
    // Last samples stay inside the chamfer at the end of the square.
    [[-60.8,115.1],[20.7,112.9],[78.9,112.2]], [[74,21.4],[84.5,32.6],[95.2,39.4]],
  ];
  for (const route of routes) for (let j=1;j<route.length;j++) {
    const [x,z]=route[j-1], [u,v]=route[j];
    for(let i=0;i<=100;i++) assert.ok(onRoad(x+(u-x)*i/100,z+(v-z)*i/100),
      'Missing road between '+route[j-1]+' and '+route[j]);
  }
  for(const [x,z] of [[0,0],[43,1],[-20,50],[30,42],[110,-19]]) assert.ok(!onRoad(x,z));
  const trunks=model.getObjectByName('Trunks').geometry.attributes.position;
  for(let i=0;i<trunks.count;i++) {
    if(trunks.getY(i)>1.4) continue;
    const x=trunks.getX(i),z=trunks.getZ(i);
    assert.ok(!onRoad(x,z),'Road intersects a trunk at '+[x,z]);
  }
  dispose();
});

test('clock scenes can be entered and cancelled on ice and open water', () => {
  const { model, seasons, animate, dispose } = createFountain();
  const obj = name=>model.getObjectByName(name);
  for(const season of ['winter','summer']) {
    seasons.apply(season,true,false,1);
    model.updateMatrixWorld(true);
    for(const [h,m,name] of [[4,4,'Flying saucer'],[12,34,'Paper regatta'],
        [0,0,'Light drawings'],[11,11,'Light drawings'],[20,20,'Light drawings']]) {
      seasons.clock(h,m);
      animate(.25);
      seasons.update();
      assert.ok(obj('Pond secrets').visible && obj(name).visible,name);
      seasons.clock(8,10);
      seasons.update();
      assert.equal(obj('Pond secrets').visible,false);
    }
    const sky=obj('Daylight').material.uniforms;
    seasons.clock(22,22);
    assert.equal(sky.aurora.value,1);
    seasons.clock(8,10);
    assert.equal(sky.aurora.value,0);
    const ray=new Raycaster(new Vector3(3,10,0),new Vector3(0,-1,0));
    seasons.touch(ray,false);
    seasons.touch(ray,false);
    animate(.4);
    seasons.update();
    assert.ok(obj(season==='winter'?'Snowman':'Duck parade').visible);
    seasons.touch(ray,false);
    animate(.4);
    seasons.update();
    assert.ok(obj('Light drawings').visible);
    const pose=obj('Light drawings').instanceMatrix.array.slice();
    animate(0);
    seasons.update();
    assert.deepEqual(obj('Light drawings').instanceMatrix.array,pose);
    animate(11);
    seasons.update();
    assert.equal(obj('Pond secrets').visible,false);
  }
  dispose();
});

test('ducks keep their trajectory during a fish jump, multiple light drawings and a clock change',()=>{
  const { model, seasons, animate, dispose }=createFountain();
  const obj=name=>model.getObjectByName(name);
  const ray=x=>new Raycaster(new Vector3(x,10,0),new Vector3(0,-1,0));
  const ducks=obj('Duck parade'), fish=obj('Golden visitor'), lights=obj('Light drawings');
  seasons.apply('summer',false,false,1);
  model.updateMatrixWorld(true);
  seasons.touch(ray(3),false);
  seasons.touch(ray(3),false);
  animate(1.1);
  seasons.update();
  assert.ok(ducks.visible && !fish.visible);
  const anchor=ducks.position.clone();
  const first=ducks.children[0];
  const position=first.position.clone();
  seasons.touch(ray(-3),false);
  animate(.4);
  seasons.update();
  assert.ok(ducks.visible && fish.visible && lights.visible);
  assert.notDeepEqual(first.position,position);
  assert.equal(lights.count,216);
  const jump=fish.position.clone();
  seasons.touch(ray(2),false);
  seasons.touch(ray(2),false);
  seasons.clock(0,0);
  seasons.apply('summer',true,true,-1);
  seasons.update();
  assert.deepEqual(fish.position,jump);
  assert.deepEqual(ducks.position,anchor);
  assert.ok(Math.abs(first.position.x-3.9*Math.sin(1.5*.58))<1e-6);
  assert.equal(lights.count,432);
  seasons.touch(ray(0),false);
  seasons.update();
  assert.equal(lights.count,648);
  animate(8.6);
  seasons.update();
  assert.ok(!ducks.visible && !fish.visible);
  assert.equal(lights.count,648);
  animate(2);
  seasons.update();
  assert.equal(lights.count,216);
  seasons.clock(12,0);
  seasons.update();
  assert.equal(obj('Pond secrets').visible,false);
  dispose();
});
