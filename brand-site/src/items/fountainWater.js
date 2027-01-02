import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shoreline, metres } from './semenovPond.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Reflect the actual scene across the pond, perturb the reflected rays with
// travelling waves and add smaller rings where the jets land.
const pondShader = {
  ...Reflector.ReflectorShader,
  uniforms: { ...Reflector.ReflectorShader.uniforms, time: { value: 0 }, sources: { value: null }, night:{value:0}, ice:{value:0}, show:{value:-30}, tap:{value:new T.Vector3(0,0,-30)} },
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
    uniform float time;
    uniform vec2 sources[6];
    uniform float night, ice, show;
    uniform vec3 tap;
    varying vec4 mirror;
    varying vec2 p;
    float noise(vec2 v) {
      return fract(sin(dot(v,vec2(23.347,71.625)))*2731.27);
    }
    // Interpolate stationary drifts in pond space. Rotate each finer layer
    // so the underlying grid never lines up across scales.
    float drift(vec2 point) {
      vec2 cell = floor(point);
      vec2 f = fract(point);
      f = f*f*(3.-2.*f);
      return mix(mix(noise(cell),noise(cell+vec2(1.,0.)),f.x),
                 mix(noise(cell+vec2(0.,1.)),noise(cell+vec2(1.)),f.x),f.y);
    }
    void main() {
      float r = length(p);
      float d = 100.;
      for (int i=0; i<6; i++) d = min(d, distance(p,sources[i]));
      float t = time;
      // Fade wavelengths below the pixel footprint at shallow viewing angles.
      vec2 span = fwidth(p);
      float fine = 1.-smoothstep(1.2,5.,dot(span,vec2(21.,73.)));
      float medium = 1.-smoothstep(1.6,6.,dot(span,vec2(24.,39.)));
      float w1 = sin(12.*p.y+4.*p.x+t*1.6+sin(p.x*5.+t))*(1.-smoothstep(2.,7.,dot(span,vec2(4.,12.))));
      float w2 = sin(24.*p.x-39.*p.y-t*2.1+1.23*w1)*medium;
      float w3 = sin(73.*p.y+21.*p.x+t*2.8+w1+w2)*fine;
      float ripple = sin(41.*d-6.*t+w2*.3)*exp(-abs(d-1.6)*2.);
      float ring = sin(38.*r-5.8*t+w1*.4)*exp(-abs(r-2.)*1.7);
      vec2 slope = vec2(w2*.5+w3*.26+ring*.8, w1*.54+w3*.37+ripple+ring*.6);
      float age=t-tap.z;
      float ringDist=distance(p,tap.xy)-age*2.7;
      float wave=exp(-abs(ringDist)*2.1)*cos(ringDist*16.)*(1.-smoothstep(.4,3.8,age));
      slope+=vec2(wave, -wave);
      vec4 reflected = vec4(0.);
      if(ice<.5) reflected=texture2D(tDiffuse,mirror.xy/mirror.w+slope*vec2(.004,.012));
      vec3 deep = vec3(.019,.028,.012);
      vec3 sky = vec3(.19,.25,.27);
      float facing = abs(normalize(cameraPosition - vec3(p.x,0.,-p.y)*.39).y);
      float fresnel = pow(1.-facing,3.);
      vec3 col = mix(deep,sky,(.025+.29*fresnel)*(.9+.28*slope.y+.13*w2));
      col = mix(col,reflected.rgb,(.017+.59*fresnel)*reflected.a);
      col *= .54 + .46*smoothstep(.72,2.,r);
      float bank = min(35.8*.88-abs(p.x),15.1*.88-abs(p.y));
      col *= .2+.8*smoothstep(-.4,.78,bank);
      float foam = exp(-8.*abs(d-1.62+.07*w2+.135*sin(atan(p.y,p.x)*24.))) + exp(-13.*abs(r-2.02));
      float sparkle = smoothstep(1.25,1.72,slope.y+.3*slope.x);
      float sunPatch = smoothstep(.7,1.,sin(p.x*3.+w3*.7)*cos(p.y*2.+t*.6+w1));
      col+=vec3(.12,.073,.018)*sunPatch*exp(-.16*r);
      float chop=fine*sin(125.*p.x+85.*p.y+t*2.7+w3);
      col*=1.+.085*chop+.06*w2;
      sparkle+=smoothstep(1.91,2.38,chop+w3+.25*w1)*.52;
      col += vec3(.69,.8,.82) *
             (foam*(.115+.068*chop+.032*w2)+sparkle*(.028+.19*fresnel));
      float pulse=1.-smoothstep(5.,9.,t-show);
      vec3 lights=.55+.45*cos(vec3(0.,2.1,4.2)+t*1.7+r*.96);
      col+=.28*max(wave,0.);
      col=mix(col,col*vec3(.18,.24,.43)+reflected.rgb*.36,night);
      col+=(night*vec3(.03,.25,.49)+pulse*lights)*exp(-d*.84)*(.88+.25*w2);
      if(ice>.5) {
        mat2 turn=mat2(.8,.6,-.6,.8);
        vec2 q=(turn*p)*vec2(.13,.21)+vec2(7.5,2.4);
        float cover=.51*drift(q);
        q=turn*q*2.35;
        cover+=.27*drift(q);
        q=turn*q*2.21;
        cover+=.15*drift(q)+.07*drift(turn*q*2.67);
        float detail=1.-smoothstep(.2,.8,max(span.x,span.y)*9.);
        float dust=(drift(p*9.)-.5)*detail;
        float snow=smoothstep(.22,.75,cover+.09*dust);
        col=mix(vec3(.31,.445,.51),vec3(.73,.81,.9),snow)+.035*dust;
        col*=mix(vec3(1.),vec3(.077,.13,.24),night);
        col+=vec3(.24,.56,.83)*max(wave,0.);
      }
      gl_FragColor = vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createWater(model, bowls, floats, rand) {
  const underside = shoreline(1.08);
  underside.holes.push(shoreline(.035));
  const margin = new T.Mesh(new T.ShapeGeometry(underside,24).scale(metres,metres,1),
    new T.MeshBasicMaterial({ color:0x182122 }));
  margin.rotation.x=-Math.PI/2;
  margin.position.y=-.002;
  margin.name='Water under decking';
  model.add(margin);
  const pond = new Reflector(new T.ShapeGeometry(shoreline(.05),24).scale(metres,metres,1), {
    textureWidth: 768, textureHeight: 512, multisample: 0, shader: pondShader, clipBias: 0.0001,
  });
  pond.name = 'Town pond';
  pond.rotation.x = -Math.PI/2;
  model.add(pond);
  const { time, sources, night, ice, tap, show } = pond.material.uniforms;
  // Snow-covered ice is opaque. Avoid rendering an entire second moving
  // scene behind the ice (including snow and subpixel winter branches).
  const reflect = pond.onBeforeRender;
  pond.onBeforeRender = function (...args) {
    if (!ice.value) reflect.apply(this,args);
  };
  const reflection = pond.getRenderTarget().texture;
  reflection.generateMipmaps = true;
  reflection.minFilter = T.LinearMipmapLinearFilter;
  sources.value = floats.map(([x,z]) => new T.Vector2(x,-z));
  const basin = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float time;
      void main() {
        float r = length(p);
        float w = sin(r*54.-time*6.+sin(p.x*24.+time)+sin(p.y*35.-time*2.));
        float n = sin(p.y*112.+p.x*35.+time*3.+w*3.)*(1.-smoothstep(1.5,5.,dot(fwidth(p),vec2(35.,112.))));
        vec3 c = vec3(.11,.145,.12);
        c *= .92 + .16*w + .11*n;
        c += vec3(.18,.24,.25)*smoothstep(1.59,2.,w+n);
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
      const height = scale*(i%2 ? 0.46 : 0.65);
      const range = i%2 ? 1.75 : 1.53;
      const px = x+0.07*Math.sin(a), pz = z+0.07*Math.cos(a);
      stream(px,y,pz,a,range,height,0,0.009,0.33);
      jet(px,y,pz,a,range,height,0,255,0.023,0.11,0.79);
      jet(px,y,pz,a,range,height,0,315,0.035,0.63,0.37);
      jet(x+range*Math.sin(a),0.012,z+range*Math.cos(a),a,0.2,0.085,0,80,0.024,4,0.71);
    }
    stream(x,y,z,0,0.05,scale,0,0.017,0.38);
    for (let i=0; i<4; i++) jet(x,y,z,i*1.57,0.18,scale,0,496,0.033,0.66,0.57);
  }
  for (const [x,z] of floats) crown(x,0.28,z,4.72,10);
  // Upper bouquet falls back into the tiers below.
  for (let i=0; i<10; i++) {
    const a = i*tau/10;
    stream(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.97,1.68+0.32*(i%2),2.83,0.012,0.32);
    jet(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.97,1.68+0.32*(i%2),2.83,253,0.029,0.14,0.91);
    jet(0.1*Math.sin(a),4.05,0.1*Math.cos(a),a,0.93,2.05,2.83,203,0.028,0.66,0.54);
  }
  for (const [i,[r,y]] of bowls.entries()) {
    const n = [156,88,36][i];
    for (let j=0; j<n; j++) {
      const a = (j+rand()*0.61)*tau/n;
      const x = Math.sin(a)*r, z = Math.cos(a)*r;
      const landing = i ? bowls[i-1][1] : 0;
      const range = (0.075+rand()*0.17)*(i ? 0.72 : 1);
      if (j%2 === 0) stream(x,y,z,a,range,0.003,landing,0.0043,0.22+0.29*rand());
      jet(x,y,z,a,range,0.003,landing,18+Math.floor(rand()*32),0.018,0.49,0.43);
      jet(x+range*Math.sin(a),landing+0.012,z+range*Math.cos(a),a,0.15,0.045,landing,9,0.026,5,0.48);
    }
  }
  const jets = new T.Mesh(mergeGeometries(streams),new T.ShaderMaterial({
    uniforms: { time, night, show }, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time,night,show;
      varying vec2 v;
      void main() {
        float glint = .5+.3*sin(v.x*38.-time*14.+v.y*6.);
        vec3 c = mix(vec3(.79,.88,.95),vec3(.11,.7,1.),night);
        c=mix(c,.58+.51*cos(vec3(0.,2.1,4.2)+time*2.+v.x*6.),1.-smoothstep(5.,9.,time-show));
        gl_FragColor = vec4(c, (.26+.49*glint)*(1.-smoothstep(.38,1.,v.x)));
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
    uniforms: { time, night, show, pixels: { value: 600 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time, pixels, night, show;
      attribute vec3 velocity;
      attribute vec4 params;
      varying vec4 tint;
      varying vec2 trail;
      void main() {
        float u = fract(time/params.y+params.x);
        float t = u*params.y;
        vec3 p = position+velocity*t;
        p.y -= 4.905*t*t;
        float flicker = sin(params.x*630.+t*9.);
        p.xz += vec2(flicker, cos(params.x*115.+t*12.))*.028*smoothstep(.05,.4,u);
        float wind = smoothstep(0.,2.8,p.y)*smoothstep(.0,.48,u);
        p.xz += wind * vec2(.067+.048*sin(time*1.6+p.z),.057*cos(1.8*time+p.x));
        p.y += wind*.065*sin(time*5.-u*5.+position.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        float size = params.z * pixels / max(.02,gl_Position.w);
        // Integrate each drop along its projected velocity for a short
        // exposure. A subpixel drop should never flash as a solid white dot.
        vec3 speed = mat3(modelViewMatrix)*(velocity-vec3(0.,9.81*t,0.));
        vec2 dir = speed.xy;
        float radius = clamp(size,1.85,13.);
        float blur = min(3.,length(dir)*pixels*.019/max(.02,gl_Position.w));
        gl_PointSize = radius+blur;
        trail = vec2(dir.x,-dir.y)/max(.001,length(dir))*blur/gl_PointSize;
        vec3 day = mix(vec3(.46,.79,.92),vec3(1.8,2.,2.),.5+.5*flicker);
        day=mix(day,vec3(.11,.64,1.4)*(.96+.59*flicker),night);
        day=mix(day,.73+.72*cos(vec3(0.,2.1,4.2)+time*2.+length(p.xz)*.74+p.y),1.-smoothstep(5.,9.,time-show));
        tint = vec4(day,params.w*min(1.,size/radius)*(.52+.1*flicker)*radius/gl_PointSize);
      }`,
    fragmentShader: `
      varying vec4 tint;
      varying vec2 trail;
      void main() {
        vec2 p = gl_PointCoord-.5;
        float along=clamp(dot(p,trail)/max(dot(trail,trail),.0001),-.5,.5);
        float dist=length(p-trail*along)/max(.05,1.-length(trail));
        gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.08,.5,dist)));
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
  return { pond,time,night,ice,tap,show, animate(delta) { time.value += delta; }, dispose() { pond.getRenderTarget().dispose(); } };
}
