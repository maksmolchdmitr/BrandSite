import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
  assert.ok(model.getObjectByName('Foliage').isInstancedMesh);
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
