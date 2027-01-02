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
      texture.anisotropy = 4;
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
  'Road surface': ['road', .25, .25, 1.67],
  'Trunks': ['bark', .79, .53, 1.15],
  'Lawns': ['soil', .24, .24, 1.21],
  'Park grass': ['soil', .15, .15, .95],
  'Circular paving': ['paving',1,1,2.38,'polar'],
  'Park paving': ['paving', .52,.52,2.38],
  'Park benches': ['deck', .72,.36,2.18,'along'],
  'Rose paving': ['paving', .38, .52, 2.84],
  'Cultural centre': ['plaster', .21, .21, 3.75],
  'Lime render': ['plaster', .22, .22, 3.77],
  'Plasterwork': ['plaster', .25, .25, 3.65],
  'School plaster': ['plaster',.22,.22,3.8],
  'Salmon render': ['plaster',.22,.22,3.95],
  'Engine house': ['plaster',.19,.19,3.65],
  'Log walls': ['deck',.5,.4,1.7],
  'Sheet metal': ['plaster',.24,.24,3.6],
  'Burgundy metal': ['plaster',.22,.22,3.3],
  'Ochre stucco': ['plaster', .23, .23, 3.67],
  'Entrance granite': ['road', .42, .42, 2.36],
  'Granite': ['road', .66, .66, 2.44],
  'Oiled larch': ['deck', .82, .31, 2.6, 'along'],
};

export function applySurface(geometry,material,maps) {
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
    material.bumpMap = maps[key];
    material.bumpScale = key==='plaster' ? .003 : .012;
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
        const l = 7+rand()*14;
        const value = .38+rand()*.58;
        ctx.save();
        ctx.translate(x+dx*length*t,y+dy*length*t);
        ctx.rotate(angle+(j%2 ? 1 : -1)*(.38+rand()*1.23));
        ctx.scale(l*(.48+rand()*.54),l);
        const grad=ctx.createLinearGradient(-.36,0,.33,0);
        const shade = k => 'rgb('+[160,193,78].map(c=>Math.round(c*k*value)).join(',')+')';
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
  mat.alphaTest = .34;
  mat.alphaToCoverage = true;
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 siteLeaf;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      siteLeaf=(instanceMatrix * vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader = 'varying vec3 siteLeaf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 cell=floor(siteLeaf*15.);
      float stipple=fract(sin(dot(cell,vec3(3.57,13.8,4.6)))*3647.);
      float variation=fract(sin(dot(floor(siteLeaf*5.),vec3(4.,56.4,23.)))*1279.);
      diffuseColor.rgb *= (.73+.59*pow(stipple,2.))*(.78+.4*variation);
    `);
  };
  mat.roughness = .98;
  // Thicker parts of the crown are shaded by the foliage above.
  const inside = finish('Crown interior',0x203b12);
  inside.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 q;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n q = position;');
    shader.fragmentShader = 'varying vec3 q;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 cell=floor(q*17.);
      float leaf=fract(sin(dot(cell,vec3(3.57,13.8,4.6)))*3647.);
      diffuseColor.rgb *= .4+leaf*leaf*2.7;
    `);
  };
  const count = t => !t.shrub && Math.abs(t.x)<50 && Math.abs(t.z)<31 ? (t.clipped?465:510) : 142;
  const canopy = new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,trees.reduce((v,t)=>v+count(t),0));
  canopy.name = 'Foliage';
  canopy.castShadow = canopy.receiveShadow = true;
  const dummy = new T.Object3D();
  const color = new T.Color();
  let idx=0;
  for (const tree of trees) {
    const {x,y,z,r,clipped} = tree;
    const height = clipped ? .58 : tree.shrub ? .76 : 1.01+rand()*.44;
    const tilt=(rand()-.5)*.24;
    const hue=.9+rand()*.34;
    const lobes=[];
    for (let j=0;j<18;j++) {
      const a=j*2.4, b=(j+.5)/9-1, s=Math.sqrt(1-b*b);
      const radius=clipped ? .684 : .55+rand()*.19;
      const dx=s*radius*Math.sin(a), dz=s*radius*Math.cos(a);
      const dy=clipped?Math.max(-.295,b*radius):b*radius;
      lobes.push([dx,dy,dz]);
      orb(inside,x+r*dx*.92,y+r*height*dy*.92,z+r*dz*.92,r*.339,r*height*.32,r*.339);
    }
    for (let i=0;i<count(tree);i++) {
      const [cx,cy,cz]=lobes[i%lobes.length];
      const a=rand()*Math.PI*2, b=2*rand()-1, s=Math.sqrt(1-b*b);
      const l=clipped ? .3+rand()*.059 : .29+rand()*.17;
      const dx=cx+s*l*Math.sin(a), dy=cy+l*b, dz=cz+s*l*Math.cos(a);
      const size=r*(.31+.22*rand())*(count(tree)<300?1.24:1);
      dummy.position.set(x+r*(dx+dy*tilt),y+r*height*(clipped?Math.max(-.48,dy):dy),z+r*dz);
      dummy.rotation.set((rand()-.5)*1.95,Math.atan2(dx,dz)+rand()*1.7-.85,rand()*6.28,'YXZ');
      dummy.scale.set(size,size*(clipped ? .84 : 1.04),size);
      dummy.updateMatrix();
      canopy.setMatrixAt(idx,dummy.matrix);
      const sun = Math.max(0, -.54*dx+.71*dy+.45*dz);
      const shade = (.58+rand()*.63)*(.69+sun*1.08+dy*.31);
      color.setRGB(shade*hue*(clipped?1.06:.68),shade*(clipped?1.15:.94),shade*(1.9-hue*.38));
      canopy.setColorAt(idx++,color);
    }
  }
  return canopy;
}
