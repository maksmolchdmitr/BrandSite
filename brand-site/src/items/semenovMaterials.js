import * as T from 'three';

export const surfaceMaps = ['deck','bark','paving','soil','road','plaster','sky'];

export async function loadSurfaces(urlFor, onProgress) {
  const loader = new T.TextureLoader();
  let ready = 0;
  const items = await Promise.all(surfaceMaps.map(async name => {
    const url = urlFor(name);
    // Retain the solid base colour if one of the material files is unavailable.
    const texture = await loader.loadAsync(url).catch(() => null);
    if (texture) {
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = 8;
      texture.colorSpace = T.SRGBColorSpace;
    }
    onProgress?.(Math.round(++ready / surfaceMaps.length * 90));
    return [name,texture];
  }));
  return Object.fromEntries(items);
}

// The meshes are already in the coordinate system of the square. Project
// across adjacent pieces to keep the direction and scale of their grain.
const surfaces = {
  'Roofing': ['plaster',.3,.24,3.8],
  'Weathered decking': ['deck', .93, .41, 2.12, 'along'],
  'Deck nosing': ['deck', .89, .41, 2.23, 'along'],
  'Timber fascia': ['deck', .84, .39, 1.94],
  'Roundwood': ['deck', .78, .35, 2.18],
  'Town square': ['road', .19,.19,3.8],
  'Road surface': ['road', .153, .153, 2.26],
  'Trunks': ['bark', .79, .53, 1.15],
  'Lawns': ['soil', .24, .24, 1.21],
  'Park grass': ['soil', .15, .15, .95],
  'Circular paving': ['paving',1,1,2.38,'polar'],
  'Park paving': ['paving', .52,.52,2.38],
  'Park benches': ['deck', .72,.36,2.18,'along'],
  'Rose paving': ['paving', .38, .52, 2.84],
  'Cultural centre': ['plaster', .21, .21, 4.65],
  'Lime render': ['plaster', .22, .22, 5.85],
  'Plasterwork': ['plaster', .25, .25, 3.65],
  'School plaster': ['plaster',.22,.22,7.3],
  'Salmon render': ['plaster',.22,.22,5.31],
  'Engine house': ['plaster',.19,.19,5.19],
  'Log walls': ['deck',.5,.4,2.48],
  'Sheet metal': ['plaster',.24,.24,3.6],
  'Burgundy metal': ['plaster',.22,.22,3.3],
  'Terracotta brick': ['plaster',.23,.23,3.23],
  'Ochre stucco': ['plaster', .23, .23, 5.09],
  'Entrance granite': ['road', .42, .42, 2.36],
  'Granite': ['road', .66, .66, 2.44],
  'Oiled larch': ['deck', .82, .31, 2.6, 'along'],
};

// Match the courses across adjoining pieces of wall, including the piers.
// Filter fine mortar, cladding and mullion details before they become subpixel.
function facadeFinish(material) {
  const name=material.name;
  const glass=name==='Window glass' || name==='Street glazing';
  const masonry=name==='Terracotta brick' || name==='Ochre stucco' || name==='Block masonry';
  const ribs=name==='Engine house';
  const render=['Lime render','Cultural centre','School plaster','Salmon render'].includes(name);
  if (!glass && !masonry && !ribs && !render) return;
  material.customProgramCacheKey=()=> 'facade-'+name;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n facadePoint=position;');
    if(glass) shader.vertexShader='attribute float room; varying float windowLight;\n'+
      shader.vertexShader.replace('facadePoint=position;', 'facadePoint=position; windowLight=room;');
    shader.fragmentShader=(glass?'varying float windowLight;\n':'')+'varying vec3 facadePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 site=facadePoint;
      float u=site.x+site.z;
      float y=site.y;
      float grime=sin(u*2.+cos(y*1.6))*.022+sin(u*7.7+y*.75)*.018;
      diffuseColor.rgb *= (.79+.21*smoothstep(1.3,3.8,y))*(1.+grime);
      ${glass ? `
        // Uneven reflection of sky above a darker belt of street trees.
        float pane=windowLight;
        float skyline=sin(u*1.6)*.15+sin(u*4.9)*.055;
        float sky=smoothstep(.35,.68,fract((y-.9)/4.3)+skyline);
        diffuseColor.rgb *= .47+.87*sky+.21*pane;
        diffuseColor.rgb += vec3(.024,.037,.054)*sky;
      ` : ''}
      ${masonry ? `
        vec2 p=vec2(u/.27,y/.088);
        vec2 w=fwidth(p);
        p.x+=.5*mod(floor(p.y),2.);
        vec2 edge=abs(fract(p+.5)-.5);
        vec2 line=(1.-smoothstep(vec2(.016,.038)-w*.45,vec2(.036,.073)+w*.45,edge))
                  *(1.-smoothstep(.26,.9,w));
        float tile=fract(sin(dot(mod(floor(p),113.),vec2(12.74,63.73)))*2743.);
        diffuseColor.rgb*=1.+.18*(tile-.5)*(1.-smoothstep(.4,1.4,w.y))-.26*max(line.x,line.y);
      ` : ''}
      ${ribs ? `
        diffuseColor.rgb *= 1.+.125*cos(u*39.)*(1.-smoothstep(.016,.09,fwidth(u)));
      ` : ''}
    `);
    if(glass) shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=mix(.005,.76,smoothstep(.33,.86,pane))*vec3(1.,.61+.28*pane,.31+.19*pane);
    `);
  };
}

export function applySurface(geometry,material,maps) {
  facadeFinish(material);
  if (material.name === 'Road surface') {
    material.roughness = .91;
    material.onBeforeCompile = shader => {
      shader.uniforms.streetMask={value:material.roadMask};
      shader.vertexShader = 'varying vec3 street;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n street=position;');
      shader.fragmentShader = 'uniform sampler2D streetMask; varying vec3 street;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=street.xz;
        float value=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        float repair=sin(.61*st.x+.18*st.y+sin(st.y*.54))*cos(st.y*.32-st.x*.3);
        float lane=abs(abs(st.y+29.7+sin(st.x*.25)*.038)-2.36);
        float wear=(1.-smoothstep(.15,.83,lane))*(1.-smoothstep(27.,39.,abs(st.x)));
        float seam=abs(st.x+.545*st.y-81.+sin(.31*st.y)*.37);
        float repairLane=(1.-smoothstep(1.05,1.5,seam+.21*repair))*smoothstep(62.,81.,st.x);
        wear+=1.84*repairLane;
        // Average the aggregate at a distance, retaining low-frequency wear.
        vec2 paint=texture2D(streetMask,(st+vec2(128.,100.))/256.).rg;
        float grit=clamp(value-.12,-.09,.12);
        float rough=sin(.91*st.x+sin(2.4*st.y))+sin(2.2*st.y+.83*st.x);
        float tarStrip=abs(st.x-.73*st.y-58.+.36*repair+.046*rough);
        float track=(1.-smoothstep(.59,.82,tarStrip))*smoothstep(27.,38.,st.x);
        float wet=paint.g*(.64+.23*repair+.085*rough);
        wet+=.63*track+.32*wear;
        // A worn strip on the square, tar seams and a darker drainage line.
        float grain=grit*(1.-smoothstep(.06,.42,length(fwidth(st))));
        vec3 base=vec3(.153,.135,.112)*(1.+.14*repair+.035*rough)+grain*.37;
        base*=1.+.19*smoothstep(87.,96.,st.y);
        base=mix(base,vec3(.028,.029,.03)+grain*.11,clamp(wet,0.,.9));
        diffuseColor.rgb=mix(base,vec3(.52,.47,.379),paint.r*(.75+.16*repair));
      `);
    };
  }
  if (['Gilt bronze','Bright edges','Antique gold','Roofing','Roundwood','Block masonry'].includes(material.name)) {
    const {position, normal} = geometry.attributes;
    const colors = new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
      const age = Math.sin(x*17+2*Math.cos(z*5))+Math.cos(y*41+z*13)+Math.sin(z*45-x*44);
      const ao = .76+.18*normal.getY(i)+.053*age;
      colors[i*3]=ao;
      colors[i*3+1]=ao*(.97+.019*age);
      colors[i*3+2]=ao*(.96+.051*age);
    }
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    material.vertexColors = true;
  }
  if (material.name === 'Weathered decking' || material.name === 'Deck nosing') {
    // Filter subpixel gaps between boards at grazing angles. Modelling each
    // seam as a thin strip caused moiré when looking along the promenade.
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 timberPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n timberPos=position;');
      shader.fragmentShader = 'varying vec3 timberPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st = abs(timberPos.zx);
        if (st.y>32.8 && st.x<14.) st=st.yx;
        float b = st.y/.165;
        float w = clamp(fwidth(b),.002,.5);
        float dist = abs(fract(b+.5)-.5);
        float seam = 1.-smoothstep(.022-w*.5,.033+w*.5,dist);
        float visibility = 1.-smoothstep(.18,.5,w);
        float pin = length(vec2((fract(b)-.29)*.165,abs(st.x-16.6)-1.31));
        float fixings = 1.-smoothstep(.005,.011,pin);
        diffuseColor.rgb *= 1.-visibility*(seam*.93+fixings*.63);
      `);
    };
  }
  const def = surfaces[material.name];
  if (!def || !maps[def[0]]) return;
  const [key,u,v,gain,orientation] = def;
  if (orientation !== 'polar') {
    const { position:p, normal:n } = geometry.attributes;
    const coords = new Float32Array(p.count*2);
    for (let i=0; i<p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const top = Math.abs(n.getY(i))>.65;
      let a = top || Math.abs(n.getZ(i)) > .65 ? x : z;
      let b = top ? z : y;
      if (key === 'deck' && top && Math.abs(x)>32 && Math.abs(z)<14) [a,b]=[b,a];
      if (orientation === 'along') [a,b]=[b,a];
      coords[2*i]=a*u;
      coords[2*i+1]=b*v;
    }
    geometry.setAttribute('uv',new T.BufferAttribute(coords,2));
  }
  if (!material.map) {
    material.map = maps[key];
    if (key !== 'road') material.bumpMap = maps[key];
    material.bumpScale = key==='plaster' ? .002 : .006;
    material.color.multiplyScalar(gain);
  }
}

// A twig with many individual blades, lit on both sides. Alpha testing
// preserves the fine, irregular silhouette in shadow maps as well.
function twigTexture(rand) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  function branch(x,y,angle,length,level) {
    const dx = Math.sin(angle), dy = -Math.cos(angle);
    const ex=x+length*dx, ey=y+length*dy;
    ctx.strokeStyle = level===2 ? '#725638' : '#746538';
    ctx.lineWidth = level*1.35+.8;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+length*(dx*.38-.04),y+length*dy*.42,ex,ey);
    ctx.stroke();
    if (level>0) {
      const count = level===2 ? 11 : 6;
      for(let j=0;j<count;j++) {
        const t = .16+.83*(j+rand()*.45)/count;
        const turn = (j%2 ? 1 : -1)*(.51+rand()*.84);
        branch(x+dx*length*t,y+dy*length*t,angle+turn,length*(.59+rand()*.21)*(1-.35*t),level-1);
      }
    } else {
      for (let j=0;j<14;j++) {
        const t = .11+j*.066;
        const l = 7+rand()*11;
        const value = .38+rand()*.58;
        ctx.save();
        ctx.translate(x+dx*length*t,y+dy*length*t);
        ctx.rotate(angle+(j%2 ? 1 : -1)*(.38+rand()*1.23));
        ctx.scale(l*(.48+rand()*.54),l);
        const grad=ctx.createLinearGradient(-.36,0,.33,0);
        const shade = k => 'rgb('+[143,174,79].map(c=>Math.round(c*k*value)).join(',')+')';
        grad.addColorStop(0,shade(.7));
        grad.addColorStop(.48,shade(1.05));
        grad.addColorStop(.54,shade(.86));
        grad.addColorStop(1,shade(1.17));
        ctx.fillStyle=grad;
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.bezierCurveTo(-.45,-.08,-.32,-.61,.08,-1.05);
        ctx.bezierCurveTo(.12,-.76,.62,-.16,0,0);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  for(const angle of [-.68,.56,.05]) branch(256,458,angle,angle===.05?310:238,2);
  const edge=ctx.createRadialGradient(256,256,178,256,256,255);
  edge.addColorStop(0,'#fff');edge.addColorStop(1,'#fff0');
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=edge;
  ctx.fillRect(0,0,512,512);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

export function treeCrowns(trees,rand,finish,orb) {
  const mat = finish('Summer foliage',0xffffff);
  mat.side = T.DoubleSide;
  mat.map = twigTexture(rand);
  mat.alphaTest = .23;
  mat.alphaToCoverage = true;
  if(mat.map) mat.map.anisotropy=4;
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 siteLeaf;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      siteLeaf=(instanceMatrix * vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `);
    // Curve the lighting normals across each spray of leaves so an entire
    // branch does not light up as one flat rectangle at a grazing angle.
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=normalize(vec3(position.xy*1.7,.56));
    `);
    // A centred transition keeps the silhouette intact when the mip
    // footprint straddles the cutout. Avoid zero-width smoothsteps.
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      float edgeWidth=clamp(fwidth(diffuseColor.a)*.55,.055,.23);
      diffuseColor.a=smoothstep(alphaTest-edgeWidth,alphaTest+edgeWidth,diffuseColor.a);
      if(diffuseColor.a<=.001) discard;
    `);
    // The light follows the crown, not the side of a card facing the eye.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(normal*faceDirection*.65+mat3(viewMatrix)*vec3(.08,.28,.01));
    `);
    shader.fragmentShader = 'varying vec3 siteLeaf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 cell=floor(siteLeaf*10.);
      float stipple=fract(sin(dot(cell,vec3(3.57,13.8,4.6)))*3647.);
      float variation=fract(sin(dot(floor(siteLeaf*5.),vec3(4.,56.4,23.)))*1279.);
      float detail=1.-smoothstep(.013,.079,length(fwidth(siteLeaf)));
      diffuseColor.rgb *= mix(.64,(.58+.23*stipple*stipple)*(.88+.21*variation),detail);
    `);
  };
  mat.roughness = .98;
  // Thicker parts of the crown are shaded by the foliage above.
  const inside = finish('Crown interior',0x293d16);
  // Back the leaf sprays with irregular clusters rather than smooth balls.
  inside.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 q;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n q = position; transformed += .055*sin(position*8.+cos(position.yzx*6.));');
    shader.fragmentShader = 'varying vec3 q;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float span=length(fwidth(q));
      vec3 branch=sin(q*6.+1.8*cos(q.zxy*4.));
      vec3 detail=sin(q*23.+branch*4.);
      float tuft=dot(branch,vec3(.16,.18,.12));
      diffuseColor.rgb *= .93+tuft*(1.-smoothstep(.1,.45,span))
        +dot(detail,vec3(.21,.14,.12))*(1.-smoothstep(.025,.11,span));
    `);
  };
  const count = t => !t.shrub && Math.abs(t.x)<50 && Math.abs(t.z)<31 ? (t.clipped?580:660) : (t.shrub?128:345);
  const canopy = new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,trees.reduce((v,t)=>v+count(t),0));
  canopy.name = 'Foliage';
  canopy.castShadow = canopy.receiveShadow = true;
  const dummy = new T.Object3D();
  const color = new T.Color();
  let idx=0;
  for (const tree of trees) {
    const {x,y,z,r,clipped} = tree;
    const height = clipped ? .574 : tree.shrub ? .8 : .94+rand()*.21;
    const tilt=(rand()-.5)*.24;
    const hue=.75+rand()*.53;
    const spread=clipped ? 1 : .96+rand()*.16;
    const lean=rand()*6.28;
    const lobes=[];
    for (let j=0;j<18;j++) {
      const a=j*2.4+lean, b=(j+.5)/9-1, s=Math.sqrt(1-b*b);
      const radius=clipped ? .61 : .39+rand()*.33;
      const dx=s*radius*Math.sin(a)*spread, dz=s*radius*Math.cos(a);
      const dy=clipped?Math.max(-.295,b*radius):b*radius;
      lobes.push([dx,dy,dz]);
      const sinLobe=Math.sin(a*7);
      orb(inside,x+r*dx*.92,y+r*height*dy*.92,z+r*dz*.92,r*(.134+.034*sinLobe),r*height*.14,r*(.142-.032*sinLobe));
    }
    for (let i=0;i<count(tree);i++) {
      const [cx,cy,cz]=lobes[i%lobes.length];
      const a=rand()*Math.PI*2, b=2*rand()-1, s=Math.sqrt(1-b*b);
      const l=clipped ? .3+rand()*.059 : .29+rand()*.17;
      const dx=cx+s*l*Math.sin(a), dy=cy+l*b, dz=cz+s*l*Math.cos(a);
      const size=r*(.374+.206*rand())*(count(tree)<300?1.15:1);
      dummy.position.set(x+r*(dx+dy*tilt),y+r*height*(clipped?Math.max(-.48,dy):dy),z+r*dz);
      dummy.rotation.set((rand()-.5)*1.95,Math.atan2(dx,dz)+rand()*1.7-.85,rand()*6.28,'YXZ');
      dummy.scale.set(size,size*(clipped ? .84 : 1.04),size);
      dummy.updateMatrix();
      canopy.setMatrixAt(idx,dummy.matrix);
      const sun = Math.max(0, .43*dx+.72*dy-.54*dz);
      const shade = (.71+rand()*.57)*(.48+sun*.76+dy*.23);
      color.setRGB(shade*hue*(clipped?1.26:1.04),shade*(clipped?1.29:1.13),shade*(1.46-hue*.46));
      canopy.setColorAt(idx++,color);
    }
  }
  return canopy;
}
