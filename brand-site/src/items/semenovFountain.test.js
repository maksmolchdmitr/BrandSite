import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFountain } from './semenovFountain.js';

test('the fountain animates the pond, all tiers and spray on one clock', async () => {
  const fountain = createFountain();
  const { model } = fountain;
  const pond = model.getObjectByName('Town pond');
  const spray = model.getObjectByName('Spray');
  const pools = model.children.filter(child => child.name === 'Basin water');
  assert.equal(pools.length, 3);
  assert.ok(spray.isPoints);
  const { time, night } = pond.material.uniforms;
  for (const mesh of [spray, ...pools, model.getObjectByName('Jets')]) {
    assert.equal(mesh.material.uniforms.time, time);
    assert.equal(mesh.material.uniforms.night, night);
  }
  fountain.animate(0.25);
  fountain.animate(0);
  assert.equal(time.value, 0.25);
  for (const enabled of [false, true, false]) {
    fountain.setNight(enabled);
    assert.equal(night.value, Number(enabled));
    assert.equal(model.getObjectByName('Lamp halos').visible, enabled);
  }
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
