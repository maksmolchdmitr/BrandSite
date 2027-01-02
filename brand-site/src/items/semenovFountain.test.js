import { Matrix4, Vector3 } from 'three';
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

test('trunks, branches and even the corners of leaf cards clear the cultural centre', () => {
  const {model,dispose} = createFountain();
  const point = new Vector3();
  const instance = new Matrix4();
  for (const name of ['Trunks','Limewash','Crown interior','Foliage','Spruce','New growth']) {
    const mesh = model.getObjectByName(name);
    assert.ok(mesh, name);
    const positions = mesh.geometry.attributes.position;
    let clearance = Infinity;
    for (let i=0; i<(mesh.isInstancedMesh ? mesh.count : 1); i++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i,instance);
      for (let j=0; j<positions.count; j++) {
        point.fromBufferAttribute(positions,j).applyMatrix4(instance);
        clearance = Math.min(clearance,hallClearance(point.x,point.z));
      }
    }
    assert.ok(clearance > .48, name + ' too close to the facade at ' + clearance);
  }
  assert.equal(model.getObjectByName('Paint'),undefined);
  dispose();
});
