// Short Foley effects. Generate each buffer once, on demand after opt-in.
// No timers: cue boundaries use the same scene time as the geometry.
export function makeEffect(name, rate) {
  const boom=name==='fireworks';
  const samples=new Float32Array(Math.ceil(rate*(boom?1.64:1.24)));
  let seed=8129;
  const noise=()=>2*(seed=seed*16807%2147483647)/2147483647-1;
  // A damped resonator with a changing pitch and a band of filtered noise.
  function hit(at, duration, from, to, tone, hiss, cutoff, attack=.004, decay=4, flutter=0) {
    let phase=0, low=0;
    const start=Math.floor(at*rate);
    for(let i=0;i<duration*rate && i+start<samples.length;i++){
      const t=i/rate, u=t/duration;
      const envelope=Math.min(1,t/attack,(1-u)*16)*Math.exp(-u*decay);
      phase+=Math.PI*2*(from+(to-from)*u+flutter*Math.sin(t*37))/rate;
      low+=cutoff*(noise()-low);
      samples[start+i]+=envelope*(tone*Math.sin(phase)+hiss*low);
    }
  }
  switch(name) {
    case 'fireworks':
      hit(0,.15,153,42,.14,.29,.45,.001);
      hit(.018,1.51,78,36,.094,.59,.056,.003,5);
      for(const delay of [.16,.34,.53]) hit(delay,.79,88,45,.018,.17,.09);
      for(let i=0;i<68;i++) hit(.06+Math.abs(noise())*.93,.04,0,0,0,.073,.8,.001);
      break;
    case 'heart':
      for(const delay of [0,.24]) hit(delay,.35,102,46,.115,.063,.17,.019);
      break;
    case 'visitor':
      hit(0,1.21,165,812,.047,.035,.16,.14,1.3,62);
      hit(.06,1.12,174,796,.04,.027,.1,.18,1.8,53);
      break;
    case 'ducks':
      for(const delay of [0,.33]) for(let h=1;h<=5;h++)
        hit(delay,.23,414*h,206*h,.057/h,.018,.23,.033,2,18*h);
      break;
    case 'ice':
      hit(0,.45,1322,1320,.049,.18,.89,.001,8);
      hit(.03,.81,2484,2475,.024,.01,.46);
      break;
    case 'snowman':
      for (const delay of [0,.32,.53]) hit(delay,.23,230,121,.021,.17,.25,.031);
      break;
    case 'regatta':
    case 'splash':
      hit(0,.63,0,0,0,.19,.29,.02);
      for(let j=0;j<14;j++) {
        const f=540+302*noise();
        hit(.04+j*.028,.094,f,f*2.7,.038,.023,.47);
      }
      if(name==='regatta') hit(.28,.92,0,0,0,.082,.68,.21);
      break;
    case 'fireflies':
      for(let j=0;j<7;j++) hit(j*.057,.04,3540,3940,.02,.004,.71,.009,1.4);
      break;
    case 'aurora':
      hit(0,1.22,427,110,.037,.13,.087,.38,1.4,6);
      hit(.06,1.16,1281,330,.018,.01,.37,.45,1.4);
      break;
    case 'flutter':
      for(let j=0;j<12;j++) hit(j*.065,.071,0,0,0,.065,.43,.018);
      break;
    case 'planes':
      hit(0,1.22,390,127,.014,.21,.23,.36,1.4);
      hit(.33,.86,0,0,0,.097,.67,.23,1.7);
      break;
    case 'engine':
      for(const at of [0,.28]) for(const f of [287,374,569])
        hit(at,.24,f,f-7,.027,.014,.18,.017,1.1,3);
      hit(.42,.81,99,59,.029,.16,.11,.14,2);
      break;
    case 'spoons':
      hit(0,.15,820,685,.08,.19,.64,.001,8);
      hit(.017,.19,407,356,.084,.085,.33,.001,7);
      break;
    case 'bird':
      for(const t of [0,.26,.54]) hit(t,.23,2420,1210,.037,.003,.5,.054,1.6,350);
      break;
    case 'cat':
      for(let h=1;h<=4;h++) {
        hit(0,.32,479*h,822*h,.033/h,.009,.21,.148,.52,16);
        hit(.23,.71,806*h,331*h,.061/h,.013,.21,.083,2.1,21);
      }
      break;
    default: throw new Error('Unknown effect '+name);
  }
  return samples;
}

const repeats={heart:Math.PI/2,visitor:2*Math.PI/1.43,ducks:3.2,regatta:4.7,
  fireflies:4.2,aurora:6.4,snowman:Math.PI,bird:3.9,planes:2*Math.PI/4.75,flutter:3.9,cat:4.6,engine:4,spoons:2*Math.PI/7};

export function createSecretAudio(context) {
  const bus=context.createGain();
  bus.gain.value=0;
  bus.connect(context.destination);
  const voices=new Set(), cache=new Map();
  let active=false;
  // Cue phases belong to individual animations, even when two locations
  // use the same sound. Expired events can be garbage-collected.
  let phases=new WeakMap();
  const lastCue=new Map();
  function stop(){
    for(const source of voices) source.stop(context.currentTime+.035);
    voices.clear();
    phases=new WeakMap();
    lastCue.clear();
  }
  function sync(volume) {
    active=volume>0;
    bus.gain.setTargetAtTime(volume,context.currentTime,.007);
    if(!active) stop();
  }
  function play(name,variation=0) {
    if(!active || voices.size>=20 || context.currentTime-(lastCue.get(name) ?? -1)<.028) return;
    if(!cache.has(name)) {
      const rate=Math.min(32000,context.sampleRate);
      const data=makeEffect(name,rate);
      const buffer=context.createBuffer(1,data.length,rate);
      buffer.copyToChannel(data,0);
      cache.set(name,buffer);
    }
    const source=context.createBufferSource();
    source.buffer=cache.get(name);
    source.playbackRate.value=1+variation;
    source.connect(bus);
    voices.add(source);
    source.onended=()=>{ voices.delete(source); source.disconnect(); };
    source.start();
    lastCue.set(name,context.currentTime);
  }
  function update(name,t,event) {
    if(!active) return;
    const last=phases.get(event) ?? -1;
    if(name==='fireworks') {
      // The four shells are staggered by .27 turns in the particle shader.
      for(let i=0;i<4;i++) {
        const phase=time=>Math.floor(time*.46+i*.27);
        if(last<0 ? i===0 : phase(t)>phase(last)) play(name,(i-1.5)*.069);
      }
    } else if(last<0 || Math.floor(t/repeats[name])>Math.floor(last/repeats[name])) play(name);
    phases.set(event,t);
  }
  return {sync,play,update,dispose(){stop();bus.disconnect();cache.clear();}};
}
