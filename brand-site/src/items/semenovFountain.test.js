import { resolveScene } from './semenovSeasons.js';
import { outline, streetClearance } from './semenovDistrict.js';
import { Matrix4, Vector3, Raycaster } from 'three';
import { hallClearance } from './semenovArchitecture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { surfaceMaps } from './semenovMaterials.js';
import { metres } from './semenovPond.js';
import { createFountain } from './semenovFountain.js';

test('the fountain animates the pond, all tiers and spray on one clock', async () => {
  const fountain = createFountain();
  const { model } = fountain;
  const pond = model.getObjectByName('Town pond');
  const spray = model.getObjectByName('Spray');
  const pools = model.children.filter(child => child.name === 'Basin water');
  assert.equal(pools.length, 3);
  assert.ok(spray.isPoints);
  const { time, sources } = pond.material.uniforms;
  for (const mesh of [spray, ...pools, model.getObjectByName('Jets')]) {
    assert.equal(mesh.material.uniforms.time, time);
  }
  fountain.animate(0.25);
  fountain.animate(0);
  assert.equal(time.value, 0.25);
  pond.geometry.computeBoundingBox();
  const bounds = pond.geometry.boundingBox;
  const length = (bounds.max.x-bounds.min.x)/metres;
  const width = (bounds.max.y-bounds.min.y)/metres;
  assert.ok(Math.abs(length-71.6) < 0.2 && Math.abs(width-30.2) < 0.2);
  assert.equal(sources.value.length, 6);
  assert.ok(sources.value.every(p => p.length()/metres > 5 && p.length()/metres < 8));
  assert.ok(model.getObjectByName('Weathered decking').isMesh);
  const ring = model.getObjectByName('Circular paving').geometry.attributes;
  assert.equal(ring.uv.count, ring.position.count);
  // Both ends of the unwrapped paving must meet on a whole tile repeat.
  const seam = ring.uv.count/2 - 1;
  assert.ok(ring.uv.getX(seam) > 1 && Number.isInteger(ring.uv.getX(seam)));
  assert.equal(ring.uv.getX(0), 0);
  assert.ok(ring.uv.getY(seam+1) > ring.uv.getY(0));
  assert.ok(model.getObjectByName('Foliage').isInstancedMesh);
  assert.ok(model.getObjectByName('Roundwood').isMesh);
  assert.ok(model.getObjectByName('Cultural centre').isMesh);
  const margin = model.getObjectByName('Water under decking');
  margin.geometry.computeBoundingBox();
  assert.ok(margin.position.y < 0 && margin.geometry.boundingBox.max.x > bounds.max.x);
  const attrs = spray.geometry.attributes;
  for (let i = 0; i < attrs.position.count; i++) {
    const t = attrs.params.getY(i);
    const y = attrs.position.getY(i) + attrs.velocity.getY(i)*t - 4.905*t*t;
    assert.ok(t > 0 && y > -0.001 && y < 3.55);
  }
  let released = false;
  pond.getRenderTarget().addEventListener('dispose', () => { released = true; });
  fountain.dispose();
  assert.ok(released);
  const poster = await readFile(new URL('../../public/items/semenov-fountain/poster.webp', import.meta.url));
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
});

test('all seven local surface maps are valid WebP containers', async () => {
  assert.equal(surfaceMaps.length, 7);
  for (const key of surfaceMaps) {
    const data = await readFile(new URL(`../../public/items/semenov-fountain/${key}.webp`, import.meta.url));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF');
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.equal(data.readUInt32LE(4) + 8, data.length);
  }
});

test('trunks, branches and even the corners of leaf cards clear the hall and all street facades', () => {
  const {model,dispose} = createFountain();
  const point = new Vector3();
  const instance = new Matrix4();
  for (const name of ['Trunks','Limewash','Crown interior','Foliage','Spruce','New growth','Bare branches']) {
    const mesh = model.getObjectByName(name);
    assert.ok(mesh, name);
    const positions = mesh.geometry.attributes.position;
    let clearance = Infinity;
    for (let i=0; i<(mesh.isInstancedMesh ? mesh.count : 1); i++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i,instance);
      else instance.identity();
      for (let j=0; j<positions.count; j++) {
        point.fromBufferAttribute(positions,j).applyMatrix4(instance);
        clearance = Math.min(clearance,hallClearance(point.x,point.z),streetClearance(point.x,point.z));
      }
    }
    assert.ok(clearance > .48, name + ' too close to the facade at ' + clearance);
  }
  assert.equal(model.getObjectByName('Paint'),undefined);
  dispose();
});

test('season and light always follow local time',()=>{
  for (const [month,season] of [[11,'winter'],[0,'winter'],[2,'spring'],[5,'summer'],[8,'autumn']]) {
    const date=new Date(2026,month,17,13,0);
    assert.deepEqual(resolveScene(date),{season,night:false});
    date.setHours(19);
    assert.equal(resolveScene(date).night,month!==5);
    date.setHours(23);
    assert.deepEqual(resolveScene(date),{season,night:true});
  }
});

test('the live scene follows midnight and the changing length of daylight',()=>{
  const now=new Date(2026,1,28,23,59);
  assert.deepEqual(resolveScene(now),{season:'winter',night:true});
  now.setMinutes(60);
  assert.deepEqual(resolveScene(now),{season:'spring',night:true});
  for (const hour of [5,17]) {
    const june=new Date(2026,5,21,hour);
    const december=new Date(2026,11,21,hour);
    assert.equal(resolveScene(june).night,false);
    assert.equal(resolveScene(december).night,true);
  }
});

test('winter stows the pontoons, and the water responds to taps after thawing',()=>{
  const {model,seasons,animate,dispose}=createFountain();
  const mesh=name=>model.getObjectByName(name);
  const u=mesh('Town pond').material.uniforms;
  seasons.apply('winter',true,false,1);
  assert.equal(u.ice.value,1);
  // No second view of the falling snow should be rendered through opaque ice.
  assert.doesNotThrow(() => mesh('Town pond').onBeforeRender());
  assert.equal(u.night.value,1);
  assert.ok(mesh('Bare branches').visible && mesh('Lantern light').visible);
  for(const name of ['Floating nozzles','Jets','Spray','Foliage']) assert.equal(mesh(name).visible,false);
  seasons.apply('summer',false,false,1);
  model.updateMatrixWorld(true);
  assert.equal(u.ice.value,0);
  assert.ok(mesh('Floating nozzles').visible && mesh('Jets').visible);
  const ray=new Raycaster(new Vector3(3,10,0),new Vector3(0,-1,0));
  for(let i=0;i<3;i++) seasons.touch(ray,false);
  assert.equal(u.show.value,0);
  animate(.41);
  seasons.update();
  assert.ok(mesh('Golden visitor').visible && mesh('Golden visitor').position.y>.9);
  animate(1);
  seasons.update();
  assert.equal(mesh('Golden visitor').visible,false);
  dispose();
});

test('the plinth leaves the water open and contains the street geometry',()=>{
  const {model,dispose}=createFountain();
  for(const name of ['Stone rim','Brass inlay','Slate foundation','Recessed foot']) {
    const g=model.getObjectByName(name).geometry;
    g.computeBoundingBox();
    assert.ok(g.boundingBox.max.y < 0,name);
  }
  for(const mesh of model.getObjectByName('Lenin Square').children) {
    if(!mesh.isMesh || ['Stone rim','Brass inlay','Slate foundation','Recessed foot'].includes(mesh.name)) continue;
    const p=mesh.geometry.attributes.position;
    let overhang=0;
    for(let i=0;i<outline.length;i++) {
      const [x,z]=outline[i], [u,v]=outline[(i+1)%outline.length];
      const width=Math.hypot(u-x,v-z);
      for(let j=0;j<p.count;j++) {
        overhang=Math.max(overhang,((p.getX(j)-x)*(v-z)-(p.getZ(j)-z)*(u-x))/width);
      }
    }
    assert.ok(overhang<.01,mesh.name+' overhangs the plinth by '+overhang);
  }
  dispose();
});

test('hall glazing has a solid wall behind the centre and corners of every pane', () => {
  const { model, dispose }=createFountain();
  const panes=model.getObjectByName('Window glass').geometry.attributes;
  const walls=['Lime render','Cultural centre'].map(name=>model.getObjectByName(name));
  const ray=new Raycaster();
  ray.far=.38;
  // Each merged window box has 24 vertices. Its local +Z face points
  // out of the building, including on the two perpendicular returns.
  const v=i=>new Vector3().fromBufferAttribute(panes.position,i);
  for(let i=0;i<panes.position.count;i+=24) {
    const center=v(i+16).lerp(v(i+19),.5);
    const inward=new Vector3().fromBufferAttribute(panes.normal,i+16).negate();
    for(const f of [0,1,2,3,4]) {
      const point=f===4?center:v(i+16+f).lerp(center,.05);
      ray.set(point,inward);
      assert.ok(ray.intersectObjects(walls,false).length,'Detached pane at '+point.toArray());
    }
    const ids=panes.room.array.subarray(i,i+24);
    assert.ok(ids.every(id=>id===ids[0]));
  }
  dispose();
});
