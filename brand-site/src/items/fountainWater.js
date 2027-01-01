import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Reflect the actual scene across the pond, perturb the reflected rays with
// travelling waves and add smaller rings where the jets land.
const pondShader = {
  ...Reflector.ReflectorShader,
  uniforms: { ...Reflector.ReflectorShader.uniforms, time: { value: 0 }, night: { value: 0 } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 mirror;
    varying vec2 p;
    void main() {
      p = position.xy;
      mirror = textureMatrix * vec4(position,1.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time, night;
    varying vec4 mirror;
    varying vec2 p;
    float noise(vec2 v) {
      return fract(sin(dot(v,vec2(23.347,71.625)))*2731.27);
    }
    void main() {
      float r = length(p);
      vec2 local = vec2(abs(p.x),abs(p.y));
      vec2 f = local.y > local.x * .57735 ? vec2(1.59,2.754) : vec2(3.18,0.);
      float d = distance(local,f);
      float t = time;
      float w1 = sin(17.*p.y+5.*p.x+t*2.1+sin(p.x*7.+t));
      float w2 = sin(24.*p.x-39.*p.y-t*2.6+2.*w1);
      float w3 = sin(73.*p.y+21.*p.x+t*3.2+w1*2.+w2);
      float ripple = sin(41.*d-6.*t+w2*.3)*exp(-abs(d-.78)*2.);
      float ring = sin(38.*r-5.8*t+w1*.4)*exp(-abs(r-2.)*1.7);
      vec2 slope = vec2(w2*.5+w3*.26+ring*.8, w1*.54+w3*.37+ripple+ring*.6);
      vec4 reflected = texture2D(tDiffuse,mirror.xy/mirror.w+slope*vec2(.007,.018));
      vec3 deep = mix(vec3(.01,.085,.11),vec3(.003,.026,.072),night);
      vec3 sky = mix(vec3(.089,.34,.36),vec3(.016,.11,.21),night);
      vec3 col = mix(deep,sky,.31+.19*slope.y+.08*w2);
      col = mix(col,reflected.rgb,.46*reflected.a);
      col *= .54 + .46*smoothstep(.72,2.,r);
      float foam = exp(-12.*abs(d-.83)) + exp(-13.*abs(r-2.02));
      float sparkle = smoothstep(1.14,1.48,slope.y+.36*slope.x);
      float lit = exp(-2.2*d)+exp(-2.*abs(r-1.98));
      col += mix(vec3(.57,.86,.92),vec3(.16,.76,1.),night) *
             (foam*(.21+noise(floor(p*85.)+floor(time*13.))*.65)+sparkle*.33+lit*night*.48);
      gl_FragColor = vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createWater(model, bowls, floats, rand) {
  const pond = new Reflector(new T.CircleGeometry(5.01,160), {
    textureWidth: 512, textureHeight: 512, multisample: 0, shader: pondShader, clipBias: 0.0001,
  });
  pond.name = 'Town pond';
  pond.rotation.x = -Math.PI/2;
  model.add(pond);
  const { time, night } = pond.material.uniforms;
  const basin = new T.ShaderMaterial({
    uniforms: { time, night },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float time, night;
      void main() {
        float r = length(p);
        float w = sin(r*54.-time*6.+sin(p.x*24.+time)+sin(p.y*35.-time*2.));
        float n = sin(p.y*112.+p.x*35.+time*3.+w*3.);
        vec3 c = mix(vec3(.021,.27,.25),vec3(.006,.068,.15),night);
        c *= .77 + .26*w + .22*n;
        c += vec3(.34,.62,.7)*smoothstep(1.59,2.,w+n);
        c += vec3(.3,.17,.035)*exp(-6.*r);
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const [radius,height] of bowls) {
    const pool = new T.Mesh(new T.CircleGeometry(radius-0.012,96),basin);
    pool.rotation.x = -Math.PI/2;
    pool.position.y = height-0.002;
    pool.name = 'Basin water';
    model.add(pool);
  }
  const origins = [], velocities = [], params = [];
  const streams = [];
  // A continuous core at the nozzle breaks up into spray above it.
  function stream(x,y,z,a,range,peak,end,radius,length) {
    const v = Math.sqrt(2*g*peak);
    const duration = (v+Math.sqrt(v*v+2*g*(y-end)))/g;
    const points = [];
    for (let i=0; i<=14; i++) {
      const t = duration*length*i/14;
      points.push(new T.Vector3(x+Math.sin(a)*range*t/duration,y+v*t-0.5*g*t*t,z+Math.cos(a)*range*t/duration));
    }
    streams.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,radius,5));
  }
  const g = 9.81;
  const tau = 2*Math.PI;
  // Each particle stores its launch point, velocity, flight time and phase.
  // Time advances entirely on the GPU. The same parabolas run in the reflection.
  function jet(x,y,z,angle,range,peak,end,count,width,spread,alpha) {
    for (let i=0; i<count; i++) {
      const v = Math.sqrt(2*g*peak)*(1-spread*rand()*0.32);
      const duration = (v+Math.sqrt(v*v+2*g*(y-end)))/g;
      const a = angle+(rand()-0.5)*spread;
      const length = range*(1+spread*(rand()-0.5));
      origins.push(x,y,z);
      velocities.push(Math.sin(a)*length/duration,v,Math.cos(a)*length/duration);
      params.push((i+rand())/count,duration,width*(0.6+rand()*0.72),alpha*(0.67+rand()*0.33));
    }
  }
  function crown(x,y,z,scale,n) {
    for (let i=0; i<n; i++) {
      const a = i*tau/n;
      const height = scale*(i%2 ? 0.57 : 0.74);
      const range = i%2 ? 1.03 : 0.84;
      const px = x+0.07*Math.sin(a), pz = z+0.07*Math.cos(a);
      stream(px,y,pz,a,range,height,0,0.009,0.365);
      jet(px,y,pz,a,range,height,0,205,0.023,0.09,0.88);
      jet(px,y,pz,a,range,height,0,138,0.026,0.55,0.36);
      jet(x+range*Math.sin(a),0.012,z+range*Math.cos(a),a,0.2,0.085,0,32,0.023,4,0.71);
    }
    stream(x,y,z,0,0.05,scale,0,0.017,0.38);
    for (let i=0; i<4; i++) jet(x,y,z,i*1.57,0.18,scale,0,310,0.031,0.52,0.68);
  }
  for (const [x,z] of floats) crown(x,0.28,z,3.54,10);
  // Upper bouquet falls back into the tiers below.
  for (let i=0; i<10; i++) {
    const a = i*tau/10;
    stream(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.97,1.85+0.32*(i%2),2.83,0.012,0.32);
    jet(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.97,1.85+0.32*(i%2),2.83,253,0.029,0.14,0.91);
    jet(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.93,2.05,2.83,203,0.028,0.66,0.54);
  }
  for (const [i,[r,y]] of bowls.entries()) {
    const n = [156,88,36][i];
    for (let j=0; j<n; j++) {
      const a = (j+rand()*0.61)*tau/n;
      const x = Math.sin(a)*r, z = Math.cos(a)*r;
      const landing = i ? bowls[i-1][1] : 0;
      const range = (0.075+rand()*0.17)*(i ? 0.72 : 1);
      if (j%2 === 0) stream(x,y,z,a,range,0.003,landing,0.008,0.65+0.34*rand());
      jet(x,y,z,a,range,0.003,landing,18+Math.floor(rand()*32),0.023,0.39,0.52);
      jet(x+range*Math.sin(a),landing+0.012,z+range*Math.cos(a),a,0.15,0.045,landing,9,0.026,5,0.48);
    }
  }
  const jets = new T.Mesh(mergeGeometries(streams),new T.ShaderMaterial({
    uniforms: { time, night }, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time, night;
      varying vec2 v;
      void main() {
        float glint = .5+.5*sin(v.x*46.-time*27.+v.y*8.);
        vec3 c = mix(vec3(.79,1.,1.),vec3(.21,.76,1.),night);
        gl_FragColor = vec4(c, (.38+.5*glint)*(1.-smoothstep(.38,1.,v.x)));
        #include <colorspace_fragment>
      }`,
  }));
  jets.name = 'Jets';
  model.add(jets);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(origins,3));
  geo.setAttribute('velocity',new T.Float32BufferAttribute(velocities,3));
  geo.setAttribute('params',new T.Float32BufferAttribute(params,4));
  const drops = new T.Points(geo,new T.ShaderMaterial({
    uniforms: { time, night, pixels: { value: 600 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time, night, pixels;
      attribute vec3 velocity;
      attribute vec4 params;
      varying vec4 tint;
      void main() {
        float u = fract(time/params.y+params.x);
        float t = u*params.y;
        vec3 p = position+velocity*t;
        p.y -= 4.905*t*t;
        float flicker = sin(params.x*630.+t*9.);
        p.xz += vec2(flicker, cos(params.x*115.+t*12.))*.018*smoothstep(.05,.4,u);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        float size = params.z * pixels / max(.02,gl_Position.w);
        gl_PointSize = clamp(size,1.05,14.);
        vec3 day = mix(vec3(.46,.79,.92),vec3(1.8,2.,2.),.5+.5*flicker);
        vec3 dusk = mix(vec3(.085,.5,1.45),vec3(1.6,.82,.22),smoothstep(3.,4.7,p.y));
        tint = vec4(mix(day,dusk,night),params.w*min(1.,size)*(.8+.2*flicker));
      }`,
    fragmentShader: `
      varying vec4 tint;
      void main() {
        vec2 p = gl_PointCoord-.5;
        gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.07,.25,dot(p,p))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  drops.name = 'Spray';
  drops.frustumCulled = false;
  const viewport = new T.Vector4();
  drops.onBeforeRender = (renderer, scene, camera) => {
    const h = renderer.getCurrentViewport(viewport).w;
    drops.material.uniforms.pixels.value = h * 0.5 * camera.projectionMatrix.elements[5] * model.scale.x;
  };
  model.add(drops);
  return { night, animate(delta) { time.value += delta; }, dispose() { pond.getRenderTarget().dispose(); } };
}
