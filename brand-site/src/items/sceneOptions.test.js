import test from 'node:test';
import assert from 'node:assert/strict';
import { townPlaces, gardenPlaces, sceneShortcut, seasonChoices } from './sceneOptions.js';
import { resolveScene } from './semenovSeasons.js';

test('places cover every camera exactly once, with distinct shortcuts', () => {
  for (const [places, count] of [[townPlaces, 26], [gardenPlaces, 4]]) {
    assert.equal(new Set(places.map(p => p.digit)).size, places.length);
    const ids = places.flatMap(p => p.views.map(([id]) => id));
    assert.deepEqual([...ids].sort((a,b) => a-b), Array.from({length:count}, (_,i) => i));
    for (const [i,id] of ids.entries()) {
      const next = ids[(i+1)%count];
      assert.deepEqual(sceneShortcut({code:'BracketRight'}, places, id), {view:next});
      assert.deepEqual(sceneShortcut({code:'BracketLeft'}, places, next), {view:id});
    }
  }
});

test('pressing the same number cycles within a place on both keyboards', () => {
  for (const place of townPlaces) {
    for (const prefix of ['Digit','Numpad']) {
      const event = {code:prefix+place.digit};
      let current = -1;
      for (const [id] of [...place.views,place.views[0]]) {
        current = sceneShortcut(event, townPlaces, current).view;
        assert.equal(current, id);
      }
    }
  }
});

test('season keys wrap, respect browser shortcuts and stay local to the town', () => {
  const event = {code:'KeyC',key:'с'};
  let current = 'auto';
  for (const season of [...seasonChoices.slice(1),'auto']) {
    assert.equal(sceneShortcut({...event, shiftKey:true}, townPlaces, 0, season).season, current);
    current = sceneShortcut(event, townPlaces, 0, current).season;
    assert.equal(current, season);
  }
  for (const modifier of ['altKey','ctrlKey','metaKey','isComposing']) {
    assert.equal(sceneShortcut({...event,[modifier]:true}, townPlaces, 0, current), undefined);
  }
  assert.equal(sceneShortcut(event, gardenPlaces, 0), undefined);
  assert.equal(sceneShortcut({code:'Digit5'}, gardenPlaces, 0), undefined);
});

test('manual seasons change daylight while preserving clock time and automatic date', () => {
  const date = new Date(2027,0,2,18,0);
  const stamp = date.getTime();
  assert.deepEqual(resolveScene(date,'summer'), {season:'summer',night:false});
  assert.deepEqual(resolveScene(date,'auto'), {season:'winter',night:true});
  assert.equal(date.getTime(), stamp);
  date.setMonth(6);
  assert.deepEqual(resolveScene(date,'winter'), {season:'winter',night:true});
  assert.deepEqual(resolveScene(date,'auto'), {season:'summer',night:false});
  for (const name of seasonChoices.slice(1)) assert.equal(resolveScene(date,name).season, name);
});
