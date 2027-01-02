import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { grabHand } from './clockHands.js';
import { townClocks } from './townClocks.js';
import { townSecrets } from './townSecrets.js';
import { makeEffect, createSecretAudio } from './secretAudio.js';

test('clock hands retain the minute, cross midnight and separate at twelve',()=>{
  const hour=grabHand(0,0,.55);
  assert.equal(hour(1,0),180);
  assert.equal(hour(0,-1),360);
  const minute=grabHand(0,0,.85);
  assert.equal(minute(-1,0),1425);
  assert.equal(minute(0,1),0);
  assert.equal(minute(1,0),15);
  assert.equal(minute(0,-1),30);
  assert.equal(minute(-1,0),45);
  assert.equal(minute(0,1),60);
});

test('both tower faces share time and can only be dragged from the front',()=>{
  const town=new Group();
  const {clock,pickClock}=townClocks(town);
  clock(12,0);
  town.updateMatrixWorld(true);
  for(const face of town.children) {
    const at=(x,y,z)=>new Raycaster(face.localToWorld(new Vector3(x,y,z)),
      new Vector3(0,0,-Math.sign(z)).transformDirection(face.matrixWorld));
    const turn=pickClock(at(0,.84,3));
    assert.equal(turn(at(.84,0,3).ray),735);
    assert.equal(pickClock(at(0,0,-4)),undefined);
    assert.equal(pickClock(at(3,0,4)),undefined);
  }
  clock(12,15);
  for(const face of town.children) assert.equal(face.children[1].rotation.z,-Math.PI*735/30);
});

test('local gestures only reveal the matching scene, pause and expire',()=>{
  const town=new Group(), camera=new PerspectiveCamera();
  const secrets=townSecrets(town);
  const tap=(i,t)=>secrets.tap(i,{timeStamp:t,clientX:21,clientY:32});
  const update=dt=>{
    const cues=[];
    secrets.update(dt,camera,(name,age)=>cues.push({name,age}));
    return cues;
  };
  for(const [i,name] of [[6,'bird'],[7,'flutter'],[16,'spoons'],[17,'engine'],[20,'cat'],[21,'planes']]){
    tap(i,10);
    assert.deepEqual(update(.1),[]);
    tap(i,140);
    assert.deepEqual(update(1),[{name,age:1}]);
    assert.deepEqual(update(0),[{name,age:1}]);
    assert.deepEqual(update(10),[]);
  }
  assert.equal(tap(0,300),false);
  assert.equal(town.children[0].visible,false);
});

test('each secret has a finite, non-silent effect with headroom',()=>{
  for(const name of ['fireworks','visitor','heart','fireflies','regatta','aurora','splash','ice',
    'snowman','ducks','engine','spoons','planes','cat','bird','flutter']) {
    const data=makeEffect(name,32000);
    const peak=data.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
    assert.ok(peak>.005 && peak<.85,name+' peak '+peak);
  }
});

test('firework cues use particle phases and cancel on mute without a timer',()=>{
  let starts=0,stops=0;
  const context={
    sampleRate:48000,currentTime:0,
    createGain:()=>({connect(){},disconnect(){},gain:{setTargetAtTime(){}}}),
    createBuffer:()=>({copyToChannel(){}}),
    createBufferSource:()=>({connect(){},playbackRate:{},start(){starts++;},stop(){stops++;}}),
  };
  const audio=createSecretAudio(context);
  const event={};
  const step=t=>{context.currentTime=t;audio.update('fireworks',t,event);};
  step(0);
  assert.equal(starts,0);
  audio.sync(.7);
  for(const t of [.01,.1,.24,.43,.65,1.04,1.24,1.62,1.75]) step(t);
  assert.equal(starts,4);
  audio.sync(0);
  step(4);
  assert.equal(starts,4);
  assert.equal(stops,4);
  audio.dispose();
});

test('street effects retain location and age across views and expire separately',()=>{
  const town=new Group(), camera=new PerspectiveCamera();
  const secrets=townSecrets(town);
  function reveal(id) {
    for(const timeStamp of [10,100]) secrets.tap(id,{timeStamp,clientX:21,clientY:32});
  }
  const visible=()=>town.children[0].children.filter(obj=>obj.visible);
  reveal(16);
  secrets.update(3,camera);
  const first=visible()[0];
  const anchor=first.position.clone();
  reveal(22);
  reveal(21);
  reveal(16);
  secrets.update(1,camera);
  assert.deepEqual(first.position,anchor);
  assert.equal(visible().length,3);
  assert.equal(visible().filter(obj=>obj.name==='spoons').length,2);
  assert.ok(visible().some(obj=>obj.name==='spoons' && !obj.position.equals(anchor)));
  secrets.update(6,camera);
  assert.equal(first.visible,false);
  assert.equal(visible().length,2);
  secrets.update(3,camera);
  assert.equal(visible().length,0);
});

test('overlapping cues start together, keep their own repeat phases and stop only on mute',()=>{
  let starts=0,stops=0;
  const context={
    sampleRate:32000,currentTime:0,
    createGain:()=>({connect(){},disconnect(){},gain:{setTargetAtTime(){}}}),
    createBuffer:()=>({copyToChannel(){}}),
    createBufferSource:()=>({connect(){},playbackRate:{},start(){starts++;},stop(){stops++;}}),
  };
  const audio=createSecretAudio(context);
  const ducks={},heart={},cat={};
  audio.sync(.7);
  function frame(t) {
    context.currentTime=t;
    audio.update('ducks',t,ducks);
    audio.update('heart',t,heart);
    audio.update('cat',t,cat);
  }
  frame(0);
  audio.play('splash');
  assert.equal(starts,4);
  frame(.25);
  assert.equal(starts,4);
  frame(1.6);
  assert.equal(starts,5);
  frame(3.21);
  assert.equal(starts,7);
  assert.equal(stops,0);
  audio.sync(0);
  assert.equal(stops,starts);
  audio.dispose();
});
