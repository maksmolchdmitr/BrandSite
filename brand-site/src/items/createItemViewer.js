import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clampSpeed, DETENT, pointerDialDelta, speedAfterTurn } from './dialControl.js';
import { resolveScene } from './semenovSeasons.js';
import { createFountainAudio, readFountainVolumes } from './fountainAudio.js';
import { createGardenAudio, readGardenVolumes } from './gardenAudio.js';
import { addGardenPaths } from './gardenPaths.js';
import { createGardenRabbit } from './gardenRabbit.js';
import { normalizeClipOrigin } from './modelTime.js';

export function createItemViewer(host, { createFountain, waterUrl, streetUrl, label, onState, onProgress, onError, onAudioError, onClockOpen, onClockChange }) {
  let disposed = false;
  let model;
  let fountain;
  let mixer;
  let rabbit;
  let dial;
  let dialRest;
  let dialAxis;
  let dialAngle = 0;
  let drag = null;
  let rabbitPress = null;
  let orbiting = false;
  let frame;
  let lastFrame = performance.now();
  let lastHover = 0;
  const state = { speed: 1, playing: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, view: 0, soundEnabled: false, audioReady: false, volumes: createFountain ? readFountainVolumes() : readGardenVolumes(), dragging: false, ready: false };
  state.frozen = false;
  const abort = new AbortController();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  // OrbitControls handles mouse, keyboard and pinch on a virtual boom.
  // Street panoramas render from its fixed eye, using the boom length
  // as a zoom lens. Panning and walking still translate the whole rig.
  const streetCamera = camera.clone();
  const panoramic = () => [3,5,6].includes(state.view) || (state.view>=8 && state.view<=12) || state.view===14 || state.view>=16;
  const eyeCamera = () => panoramic() ? streetCamera : camera;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  // On 1x displays the thin rails and twigs can be smaller than a sample.
  // Downsample the complete frame, keeping native rendering on Retina.
  const nativeRatio = window.devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(2, Math.max(createFountain ? 1.5 : 1, nativeRatio)));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  host.appendChild(canvas);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.65;
  room.dispose();
  pmrem.dispose();
  const sky = new THREE.HemisphereLight(0xf3f7ed, 0x6c705b, 1.8);
  scene.add(sky);
  const key = new THREE.DirectionalLight(0xffe1b3, 3.2);
  key.position.set(-3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.0001;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe8f4ff, 1.3);
  fill.position.set(4, 3, -2);
  scene.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.minDistance = 0.12;
  controls.maxDistance = 13;
  controls.minPolarAngle = 0.035;
  controls.maxPolarAngle = Math.PI - 0.035;
  const initialPosition = new THREE.Vector3();
  const initialTarget = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const centerWorld = new THREE.Vector3();
  const worldAxis = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const pickables = [];
  const movementKeys = new Set();
  const movementCodes = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract',
  ]);
  const cameraOffset = new THREE.Vector3();
  const cameraOrbit = new THREE.Spherical();
  const cameraForward = new THREE.Vector3();
  const cameraRight = new THREE.Vector3();
  const targetOffset = new THREE.Vector3();
  const verticalAxis = new THREE.Vector3(0, 1, 0);
  let readGamepads = navigator.getGamepads?.bind(navigator);
  const draco = new DRACOLoader();
  draco.setDecoderPath(`${import.meta.env.BASE_URL}items/draco/`);
  draco.setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco);

  const effectiveSpeed = () => state.playing ? state.speed : 0;
  const emit = () => { if (!disposed) onState({ ...state, volumes: { ...state.volumes } }); };
  const makeAudio = createFountain ? createFountainAudio : createGardenAudio;
  const audio = makeAudio({
    url: waterUrl ?? `${import.meta.env.BASE_URL}items/semenov-fountain/water.mp3`,
    streetUrl: streetUrl ?? `${import.meta.env.BASE_URL}items/semenov-fountain/street.mp3`,
    volumes: state.volumes,
    getTime: () => mixer?.time || 0,
    getSpeed: effectiveSpeed,
    onReady: (ready) => {
      if (state.audioReady === ready) return;
      state.audioReady = ready;
      emit();
    },
    onError: () => {
      state.soundEnabled = false;
      emit();
      if (!disposed) onAudioError?.();
    },
  });

  // No network requests or persisted device identifiers. Screen changes
  // affect the density and drift of weather, never the positions of buildings.
  let previousScene = '';
  let lastMinute = -1;
  let manualMinute = null;
  function refreshScene() {
    if (disposed || !model) return;
    const date = new Date();
    lastMinute = Math.floor(date.getTime()/60000);
    if (manualMinute !== null) date.setHours(Math.floor(manualMinute/60), manualMinute%60);
    if (!fountain) {
      const dim = resolveScene(date).night;
      sky.intensity = dim ? .72 : 1.8;
      key.intensity = dim ? 1.32 : 3.2;
      key.color.setHex(dim ? 0xb1ceff : 0xffe1b3);
      scene.environmentIntensity = dim ? .23 : .65;
      host.classList.toggle('moonlit',dim);
      return;
    }
    fountain.seasons.clock(date.getHours(),date.getMinutes());
    const {season,night} = resolveScene(date);
    const small = camera.aspect < 1 || window.matchMedia('(pointer: coarse)').matches;
    const signature = [season,night,small,camera.aspect<1].join('/');
    if (signature === previousScene) return;
    previousScene = signature;
    state.frozen = season === 'winter';
    audio.setEnvironment(state.frozen, night);
    sky.intensity = night ? .45 : 1.39;
    sky.color.setHex(night ? 0x9dbbf4 : 0xe2edff);
    sky.groundColor.setHex(season==='winter' ? 0xbfcade : 0x927c62);
    key.intensity = night ? .79 : 2.68;
    key.position.set(19,season==='winter'?26:52,-49);
    fill.intensity = night ? .21 : .34;
    key.color.setHex(night ? 0x94b6ff : 0xffefd6);
    scene.fog.color.setHex(night ? 0x183154 : 0xd1dadf);
    scene.environmentIntensity = night ? .074 : .24;
    fountain.seasons.apply(season,night,small,camera.aspect<1?-1:1);
    renderer.shadowMap.needsUpdate = true;
    emit();
  }
  // Wheel events can arrive in bursts between display frames. Integrate
  // their logarithmic distance, preserving total travel across frame rates.
  let wheelTravel = 0;
  let waterPress = null;
  if (createFountain) {
    const options = {signal:abort.signal};
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.addEventListener('wheel', event => {
        if (!state.ready || !controls.enabled || !controls.enableZoom || event.ctrlKey) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
        const travel = -Math.log(.95) * event.deltaY * unit / 100;
        if (travel * wheelTravel < 0) wheelTravel = 0;
        wheelTravel = THREE.MathUtils.clamp(wheelTravel + travel, -.75, .75);
      },{...options,capture:true,passive:false});
    }
    let handDrag;
    function project(e) {
      const r=canvas.getBoundingClientRect();
      pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
      raycaster.setFromCamera(pointer,eyeCamera());
    }
    canvas.addEventListener('pointerdown', e=>{
      if(!fountain || !onClockChange || !e.isPrimary || e.button!==0) return;
      project(e);
      const turn=fountain.pickClock(raycaster);
      if(!turn) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      wheelTravel=0;
      handDrag={turn,id:e.pointerId,x:e.clientX,y:e.clientY};
      controls.enabled=false;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor='grabbing';
    },{...options,capture:true});
    canvas.addEventListener('pointermove', e=>{
      if(handDrag?.id!==e.pointerId) return;
      if(Math.hypot(e.clientX-handDrag.x,e.clientY-handDrag.y)<3 && !handDrag.moved) return;
      handDrag.moved=true;
      project(e);
      const time=handDrag.turn(raycaster.ray);
      if(time!==undefined && time!==manualMinute) onClockChange(time);
    },options);
    function releaseClock(e) {
      if(handDrag?.id!==e.pointerId) return;
      if(e.type==='pointerup' && !handDrag.moved) onClockOpen?.();
      handDrag=null;
      controls.enabled=true;
      canvas.style.cursor='grab';
    }
    for(const event of ['pointerup','lostpointercapture','pointercancel']) canvas.addEventListener(event,releaseClock,options);
    canvas.addEventListener('pointerdown', e=>{
      waterPress = e.isPrimary && e.button===0 ? e : null;
    },options);
    canvas.addEventListener('pointercancel', ()=>{waterPress=null;},options);
    canvas.addEventListener('pointerup', e=>{
      const start = waterPress;
      waterPress = null;
      if (!start || !fountain || !effectiveSpeed() || start.pointerId!==e.pointerId) return;
      const coarse = e.pointerType==='touch';
      if (Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>(coarse?10:4)) return;
      project(e);
      if(!fountain.town.tap(state.view,e)) fountain.seasons.touch(raycaster,coarse,audio.splash);
    },options);
    window.addEventListener('pageshow',refreshScene,options);
  }

  // Frame size in pixels, eye in metres, yaw and pitch in degrees,
  // focal length in pixels and distance to the orbit centre in metres.
  const fountainPhotos = [
    [811, 608, 19.35882, 2.859, -13.24651, -60.1, -0.63653, 1372.50332, 23], // Fountain close-up
    [811, 608, -17.74889, 2.86478, 18.14187, 116.51923, -0.74036, 951.88886, 26], // Along the boardwalk
    [650, 488, -23.03493, 2.81148, -14.8924, 44.36, 5.228, 1493.95354, 66], // Across to the hall
    [650, 488, 22.69777, 3.10979, 142.27801, 176.40372, 4.9, 795, 62], // From the square
    [586, 440, -29.75, 2.86, 56.5, 196.55, -8.94, 465, 8], // Park benches
    [1200, 675, -1.06, 113, 1.61, 154.7, -89.98, 1123, 113], // Aerial view
    [1280, 504, 52.73378, 3.78752, -14.31539, -66.1, -3.74299, 428.55942, 54], // From the street
  ];

  // Camera centres shared by street views, fitted to visible landmarks.
  const street = (eye, yaw, focus) => [960,378,...eye,yaw,-2.35,321.42,focus];
  const kirova = [87.1,3.64,-10.65];
  const junction = [-54.9,3.89,-13.6];
  const shore = [-4.5,3.92,-30.18];
  const school = [-57.05,3.97,17.55];
  const streets = [
    street(kirova,96.63,28),
    street(junction,174.8,43),
    street(shore,-97.29,37),
    street(shore,5.28,24),
    street(shore,132.34,14),
    street(school,-101.35,35),
    street(kirova,163.27,34),
    street(school,43.28,17),
    street([52.73378,3.78752,-14.31539],-26.1,31),
    street(junction,85.28,34),
  ];

  function frameFountain() {
    const aspect = camera.aspect;
    // Approximate photo poses in pond coordinates. Keep the eye fixed
    // on resize and vary the lens to include the photographed frame.
    const reference = state.view >= 16 ? streets[state.view - 16] : fountainPhotos[state.view - 8];
    controls.minDistance=.12;
    controls.rotateSpeed=1;
    controls.minPolarAngle = reference ? .0001 : .035;
    controls.maxPolarAngle = panoramic() ? Math.PI-.02 : reference ? Math.PI * .535 : Math.PI * .495;
    if (state.view === 15) {
      initialTarget.set(3.4,-4.5,7.2);
      const distance = Math.max(144,194/aspect);
      initialPosition.set(-.42,.88,-1).normalize().multiplyScalar(distance).add(initialTarget);
      camera.fov = 35;
      camera.updateProjectionMatrix();
      controls.maxDistance = Math.max(205,distance*1.25);
      return;
    }
    if (reference) {
      const [w,h,x,y,z,yaw,pitch,focal,focus] = reference;
      const scale = .39 * .88;
      const a = THREE.MathUtils.degToRad(yaw);
      const b = THREE.MathUtils.degToRad(pitch);
      const forward = new THREE.Vector3(Math.sin(a)*Math.cos(b), Math.sin(b), Math.cos(a)*Math.cos(b));
      initialPosition.set(x,y,z).multiplyScalar(scale);
      initialTarget.copy(initialPosition).addScaledVector(forward,focus*scale);
      camera.fov = Math.min(87, THREE.MathUtils.radToDeg(2*Math.atan(Math.max(h,w/aspect)/(2*focal))));
      camera.updateProjectionMatrix();
      controls.minDistance = panoramic() ? focus*scale/8 : .12;
      controls.maxDistance = panoramic() ? focus*scale*1.35 : 205;
      return;
    }
    const deck = THREE.MathUtils.clamp((aspect-.6)/1.18,0,1);
    const preset = [
      { target: [0,.93,0], direction: [-.46,0.081,-1], distance: 6.24 },
      { target: [0,0.38,0], direction: [.52,.96,-1], distance: Math.max(37,48/aspect) },
      { target: [-0.15,0,0.53], direction: [-0.016,1,0.034], distance: Math.max(36.7,47/aspect) },
      { target: [.48+1.36*deck,.85,2.54*deck], direction: [-1,.035,.83-.4*deck], distance: 7.94 },
      { target: [0,.81,0], direction: [-.92,.082,-.36], distance: Math.max(3.12,2.87/aspect) },
      { target: [7.94,2.12,9.72], direction: [-.51,.063,-1], distance: 12 },
      { target: [9.25,2.36,27.15], direction: [.18,.035,1], distance: Math.max(13.45,11/aspect) },
      { target: [-7.08,.63,17.1], direction: [.12,1,.45], distance: Math.max(17,21/aspect) },
    ][state.view];
    // A longer dolly on narrow screens puts the observer inside the trees.
    // Instead widen the vertical lens for the views from the bank.
    const width = state.view === 0 ? 1.53 : state.view === 5 ? 1.1 : state.view === 3 ? 1.17 : 0;
    camera.fov = THREE.MathUtils.clamp(2*Math.atan(.3153*width/aspect)*180/Math.PI,35,72);
    camera.updateProjectionMatrix();
    if(panoramic()) controls.minDistance=preset.distance/8;
    controls.maxDistance = panoramic() ? preset.distance*1.35 : Math.max(205,preset.distance*1.35);
    initialTarget.set(...preset.target);
    initialPosition.set(...preset.direction).normalize().multiplyScalar(preset.distance).add(initialTarget);
  }

  const gardenCenter = new THREE.Vector3();
  const gardenSize = new THREE.Vector3();
  function frameGarden() {
    // All four cameras frame the capsule, including on narrow screens.
    const directions = [[.1, .15, 1], [.94, .36, .51], [-.97, .35, .38], [0, 1, .065]];
    // Reserve room for the controls below the dial on short viewports.
    const height = host.clientHeight || 1;
    const visible = Math.max(.64, 1 - 120 / height);
    const vertical = state.view === 3 ? gardenSize.z : gardenSize.y / visible;
    const span = Math.max(vertical, gardenSize.x / camera.aspect);
    const distance = span * .58 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    controls.maxDistance = Math.max(13, distance * 1.25);
    initialTarget.copy(gardenCenter);
    initialPosition.set(...directions[state.view]).normalize().multiplyScalar(distance).add(gardenCenter);
  }

  function resize() {
    if (disposed) return;
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    // Assigning canvas.width even to its current value discards the frame.
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) ||
        canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
    }
    const atHome = state.ready && camera.position.distanceTo(initialPosition) < .001;
    camera.aspect = width / height;
    if (fountain) {
      frameFountain();
      refreshScene();
    } else if (model) frameGarden();
    if (atHome) {
      camera.position.copy(initialPosition);
      controls.target.copy(initialTarget);
    }
    camera.updateProjectionMatrix();
  }

  function setSpeed(value) {
    state.speed = clampSpeed(value);
    if (mixer) mixer.timeScale = effectiveSpeed();
    audio.sync();
    emit();
  }

  function dialCenter() {
    const rect = canvas.getBoundingClientRect();
    const p = dial.getWorldPosition(centerWorld).clone().project(camera);
    return { x: rect.left + (p.x + 1) * rect.width / 2, y: rect.top + (1 - p.y) * rect.height / 2 };
  }

  function pick(event) {
    if (!state.ready || createFountain) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
    let object = raycaster.intersectObjects(pickables, false)[0]?.object;
    while (object) {
      if (object === dial || object === rabbit.rabbit) return object;
      object = object.parent;
    }
  }

  function pointerDown(event) {
    if (drag || rabbitPress || event.button !== 0 || !event.isPrimary) return;
    const subject = pick(event);
    if (!subject) return;
    focusScene(event);
    event.preventDefault();
    event.stopImmediatePropagation();
    controls.enabled = false;
    // Stop any camera damping inherited from an earlier orbit before interacting.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    canvas.setPointerCapture(event.pointerId);
    if (subject === rabbit.rabbit) {
      rabbitPress = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, distance: 0 };
      rabbit.setHeld(true);
      rabbit.pet(effectiveSpeed() > 0);
      canvas.style.cursor = 'grabbing';
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    dial.getWorldQuaternion(quaternion);
    worldAxis.copy(dialAxis).applyQuaternion(quaternion);
    const center = dialCenter();
    const facing = worldAxis.dot(camera.position.clone().sub(dial.getWorldPosition(centerWorld)));
    drag = { id: event.pointerId, point, center, mode: Math.hypot(point.x - center.x, point.y - center.y) < 12 ? 'linear' : 'angular', sign: facing >= 0 ? -1 : 1 };
    canvas.style.cursor = 'ew-resize';
    state.dragging = true;
    emit();
  }

  function pointerMove(event) {
    if (rabbitPress?.id === event.pointerId) {
      const distance = Math.hypot(event.clientX - rabbitPress.x, event.clientY - rabbitPress.y);
      const elapsed = event.timeStamp - rabbitPress.time;
      rabbitPress.x = event.clientX;
      rabbitPress.y = event.clientY;
      rabbitPress.time = event.timeStamp;
      rabbitPress.distance = elapsed > 140 || distance < elapsed * 0.18
        ? 0 : rabbitPress.distance + distance;
      if (rabbitPress.distance >= 16) {
        rabbitPress.distance = 0;
        rabbit.pet(effectiveSpeed() > 0);
      }
      return;
    }
    if (drag && event.pointerId === drag.id) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const point = { x: event.clientX, y: event.clientY };
      const delta = THREE.MathUtils.clamp(pointerDialDelta(drag.point, point, drag.center, drag.mode), -0.4, 0.4);
      drag.point = point;
      const speed = speedAfterTurn(state.speed, delta);
      if (speed === state.speed) return;
      const oldDetent = Math.floor(dialAngle / DETENT);
      dialAngle += (speed - state.speed) * Math.PI / 1.5 * drag.sign;
      if (oldDetent !== Math.floor(dialAngle / DETENT)) audio.click(delta);
      state.playing = true;
      setSpeed(speed);
      return;
    }
    if (!orbiting && performance.now() - lastHover > 45) {
      lastHover = performance.now();
      const subject = pick(event);
      canvas.style.cursor = subject && subject === dial ? 'ew-resize' : subject ? 'pointer' : 'grab';
    }
  }

  function endDrag(event) {
    if (rabbitPress && (!event || event.pointerId === rabbitPress.id)) {
      const { id } = rabbitPress;
      rabbitPress = null;
      rabbit.setHeld(false);
      controls.enabled = true;
      canvas.style.cursor = 'grab';
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    if (!drag || (event?.pointerId != null && event.pointerId !== drag.id)) return;
    const id = drag.id;
    drag = null;
    state.dragging = false;
    controls.enabled = true;
    canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    emit();
  }

  function orbitStart() { orbiting = true; canvas.style.cursor = 'grabbing'; }
  function orbitEnd() { orbiting = false; if (!drag) canvas.style.cursor = 'grab'; }
  controls.addEventListener('start', orbitStart);
  controls.addEventListener('end', orbitEnd);
  canvas.addEventListener('pointerdown', pointerDown, true);
  canvas.addEventListener('pointermove', pointerMove, true);
  canvas.addEventListener('pointerup', endDrag, true);
  canvas.addEventListener('pointercancel', endDrag, true);
  canvas.addEventListener('lostpointercapture', endDrag);
  // A ResizeObserver runs after animation callbacks. Resizing the drawing
  // buffer there can present an empty canvas until the next animation frame.
  let resizePending = false;
  const observer = new ResizeObserver(() => { resizePending = true; });
  observer.observe(host);

  function focusScene(event) {
    if (event.button === 0) canvas.focus({ preventScroll: true });
  }

  function pressMovementKey(event) {
    if (!movementCodes.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    movementKeys.add(event.code);
  }

  function releaseMovementKey(event) {
    movementKeys.delete(event.code);
  }

  function stickAxis(value = 0) {
    const deadZone = 0.2;
    return Math.sign(value) * Math.max(0, Math.abs(value) - deadZone) / (1 - deadZone);
  }

  function moveCamera(delta) {
    if (!state.ready || !controls.enabled || drag || rabbitPress || orbiting || !document.hasFocus()) return;
    const held = code => Number(movementKeys.has(code));
    let forward = held('KeyW') - held('KeyS');
    let strafe = held('KeyD') - held('KeyA');
    const rise = held('KeyE') - held('KeyQ');
    let yaw = held('ArrowRight') - held('ArrowLeft');
    let pitch = held('ArrowDown') - held('ArrowUp');
    let zoom = Math.max(held('Equal'), held('NumpadAdd')) - Math.max(held('Minus'), held('NumpadSubtract'));
    if (readGamepads) {
      try {
        const pad = Array.from(readGamepads()).find(gamepad => gamepad?.connected && gamepad.axes.length >= 2);
        if (pad) {
          strafe += stickAxis(pad.axes[0]);
          forward -= stickAxis(pad.axes[1]);
          yaw += stickAxis(pad.axes[2]);
          pitch += stickAxis(pad.axes[3]);
          if (pad.mapping === 'standard') zoom += (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
        }
      } catch {
        // Embedded viewers can be denied gamepad access by the host.
        readGamepads = undefined;
      }
    }
    if (!forward && !strafe && !rise && !yaw && !pitch && !zoom) return;

    const clampAxis = value => THREE.MathUtils.clamp(value, -1, 1);
    cameraOffset.copy(camera.position).sub(controls.target);
    cameraOrbit.setFromVector3(cameraOffset);
    cameraOrbit.theta += clampAxis(yaw) * delta * 1.45;
    cameraOrbit.phi = THREE.MathUtils.clamp(
      cameraOrbit.phi - clampAxis(pitch) * delta * 1.2,
      controls.minPolarAngle,
      controls.maxPolarAngle,
    );
    if (zoom) {
      cameraOrbit.radius = THREE.MathUtils.clamp(
        cameraOrbit.radius * Math.exp(-clampAxis(zoom) * delta * 1.35),
        controls.minDistance,
        controls.maxDistance,
      );
    }
    cameraOffset.setFromSpherical(cameraOrbit);

    // Translate the viewpoint and its orbit centre together.
    cameraForward.copy(cameraOffset).normalize().negate();
    cameraRight.crossVectors(cameraForward, verticalAxis).normalize();
    const travel = delta * (fountain ? 4.8 : 2.4);
    targetOffset.copy(controls.target).sub(initialTarget)
      .addScaledVector(cameraForward, clampAxis(forward) * travel)
      .addScaledVector(cameraRight, clampAxis(strafe) * travel)
      .addScaledVector(verticalAxis, rise * travel)
      .clampLength(0, fountain ? 20 : 8);
    controls.target.copy(initialTarget).add(targetOffset);
    camera.position.copy(controls.target).add(cameraOffset);
  }

  const clearMovementKeys = () => movementKeys.clear();
  canvas.addEventListener('pointerdown', focusScene);
  canvas.addEventListener('keydown', pressMovementKey);
  canvas.addEventListener('keyup', releaseMovementKey);
  canvas.addEventListener('blur', clearMovementKeys);
  window.addEventListener('blur', clearMovementKeys);

  function tick(now) {
    if (disposed) return;
    if (resizePending) {
      resizePending = false;
      resize();
    }
    const delta = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    mixer?.update(delta);
    fountain?.animate(delta * effectiveSpeed());
    if (rabbit) rabbit.animate(delta, effectiveSpeed());
    // The scene clip may contain static transforms. Apply the user-controlled pose last.
    if (dial && dialRest) dial.quaternion.copy(dialRest).multiply(quaternion.setFromAxisAngle(dialAxis, dialAngle));
    moveCamera(delta);
    if (wheelTravel) {
      const travel = Math.abs(wheelTravel) < .00004
        ? wheelTravel : wheelTravel * (1 - Math.exp(-18 * delta));
      wheelTravel -= travel;
      camera.position.sub(controls.target).multiplyScalar(Math.exp(travel)).add(controls.target);
    }
    if(controls.enabled) controls.update(delta);
    if (state.ready && lastMinute !== Math.floor(Date.now()/60000)) refreshScene();
    const eye=eyeCamera();
    if (fountain) {
      if(panoramic()) {
        eye.position.copy(initialPosition).add(controls.target).sub(initialTarget);
        eye.quaternion.copy(camera.quaternion);
        eye.aspect=camera.aspect;
        eye.fov=camera.fov;
        eye.zoom=initialPosition.distanceTo(initialTarget)/camera.position.distanceTo(controls.target);
        eye.updateProjectionMatrix();
        controls.rotateSpeed=-.44/eye.zoom;
      }
      // A street camera can orbit below its target. Stop it before the
      // near plane slices through asphalt, including a zoom into the kerb.
      const bank = Math.max(Math.abs(eye.position.x) - 10.6, Math.abs(eye.position.z) - 4.1);
      const floorY = .16 + .47 * THREE.MathUtils.smoothstep(bank, 0, .87);
      if (eye.position.y < floorY) {
        eye.position.y = floorY;
        if(!panoramic()) eye.lookAt(controls.target);
      }
      const event=fountain.town.update(state.view,delta*effectiveSpeed(),eye);
      if(event) audio.effect(event.name,event.age);
      fountain.seasons.update(eye,event ? undefined : audio.effect);
      const distance = eye.position.length();
      // Keep sub-centimetre layers distinct even in the aerial views.
      const near = Math.max(.12, eye.position.y - 17, distance - 86);
      if (eye.near !== near) {
        eye.near = near;
        eye.far = Math.max(220, distance + 100);
        eye.updateProjectionMatrix();
      }
      scene.fog.density = .0105 * (1-THREE.MathUtils.smoothstep(distance,40,107));
      audio.setListener(eye.position.x, eye.position.y, eye.position.z);
    }
    renderer.render(scene, eye);
    frame = requestAnimationFrame(tick);
  }

  function visibilityChanged() {
    wheelTravel = 0;
    clearMovementKeys();
    endDrag();
    cancelAnimationFrame(frame);
    audio.setActive(!document.hidden);
    if (!document.hidden && !disposed) { lastFrame = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function contextLost(event) {
    event.preventDefault();
    if (!disposed) { cancelAnimationFrame(frame); audio.setActive(false); onError(); }
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  canvas.addEventListener('webglcontextlost', contextLost);
  resize();
  frame = requestAnimationFrame(tick);

  function disposeModel(root) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    root.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : []) {
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
      if (object.isInstancedMesh) object.dispose();
      object.skeleton?.dispose();
    });
    for (const texture of textures) { texture.dispose(); texture.image?.close?.(); }
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
  }

  async function loadGarden(url) {
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error(`Model ${response.status}`);
    const total = Number(response.headers.get('content-length'));
    let buffer;
    if (response.body && total > 0) {
      const reader = response.body.getReader();
      const chunks = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); loaded += value.byteLength;
        if (!disposed) onProgress(Math.min(95, Math.round(loaded / total * 95)));
      }
      const bytes = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      buffer = bytes.buffer;
    } else buffer = await response.arrayBuffer();
    const gltf = await loader.parseAsync(buffer, url.slice(0, url.lastIndexOf('/') + 1));
    if (disposed) { disposeModel(gltf.scene); return; }
    model = gltf.scene;
    scene.add(model);
    dial = model.getObjectByName('WeatherDial');
    const axis = model.getObjectByName('WeatherDialAxis');
    if (!dial || !axis) throw new Error('Dial missing from model');
    dialRest = dial.quaternion.clone();
    dialAxis = axis.position.clone().normalize();
    model.traverse((object) => {
      if (!object.isMesh) return;
      const shell = object.userData.glassShell || object.material?.name === 'Web capsule glass';
      object.castShadow = !shell;
      object.receiveShadow = !shell;
      if (shell) {
        object.material.depthWrite = false;
        object.material.side = THREE.FrontSide;
        object.renderOrder = 2;
      } else pickables.push(object);
    });
    addGardenPaths(model);
    rabbit = createGardenRabbit(() => audio.land());
    model.add(rabbit.rabbit);
    rabbit.rabbit.traverse(object => { if (object.isMesh) pickables.push(object); });
    mixer = new THREE.AnimationMixer(model);
    // Scene exports can use absolute frame times. Normalise the common origin once.
    for (const clip of gltf.animations) {
      normalizeClipOrigin(clip);
      mixer.clipAction(clip).play();
    }
    mixer.timeScale = effectiveSpeed();
    mixer.update(0);
    scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    bounds.getSize(gardenSize);
    bounds.getCenter(gardenCenter);
    floor.position.y = bounds.min.y - 0.004;
    frameGarden();
  }

  function setView(view) {
    if (!state.ready || !Number.isInteger(view) || view < 0 || view >= (fountain ? 16 + streets.length : 4)) return;
    wheelTravel = 0;
    state.view = view;
    if (fountain) frameFountain();
    else frameGarden();
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    camera.position.copy(initialPosition);
    controls.target.copy(initialTarget);
    controls.update();
    emit();
  }

  return {
    async load(url) {
      try {
        if (createFountain) {
          fountain = await createFountain(onProgress);
          if (disposed) { fountain.dispose(); disposeModel(fountain.model); return; }
          model = fountain.model;
          scene.add(model);
          // Dynamic particles and water do not cast shadows.
          renderer.shadowMap.autoUpdate = false;
          renderer.shadowMap.needsUpdate = true;
          floor.visible = false;
          key.target.position.set(0,0,8);
          scene.add(key.target);
          key.shadow.camera.far = 158;
          fill.position.set(-5,5,7);
          key.shadow.camera.left = key.shadow.camera.bottom = -61;
          key.shadow.camera.right = key.shadow.camera.top = 61;
          key.shadow.camera.updateProjectionMatrix();
          key.shadow.mapSize.set(2048,2048);
          key.shadow.normalBias = .014;
          key.shadow.radius = 1.55;
          renderer.toneMappingExposure = 1.03;
          scene.environmentIntensity = 0.36;
          scene.background = new THREE.Color(0xd0e0e9);
          scene.fog = new THREE.FogExp2(0xb3c6d8,0.011);
          camera.near = .12;
          camera.far = 220;
          camera.updateProjectionMatrix();
          controls.enablePan = true;
          controls.maxTargetRadius = 64;
          refreshScene();
          frameFountain();
        } else {
          await loadGarden(url);
          if (disposed) return;
          refreshScene();
        }
        camera.position.copy(initialPosition);
        controls.target.copy(initialTarget);
        controls.update();
        state.ready = true;
        audio.setEnabled(state.soundEnabled);
        onProgress(100);
        emit();
      } catch (error) {
        if (!disposed && error.name !== 'AbortError') onError();
      }
    },
    setView,
    setClock(minute) {
      if (minute !== null && (!Number.isInteger(minute) || minute < 0 || minute >= 1440)) return;
      manualMinute = minute;
      refreshScene();
    },
    setPlaying(value) {
      state.playing = value;
      if (mixer) mixer.timeScale = effectiveSpeed();
      audio.sync();
      emit();
    },
    setVolume(channel, percent) {
      audio.setVolume(channel, percent);
      emit();
    },
    toggleSound() {
      state.soundEnabled = !state.soundEnabled;
      audio.setEnabled(state.soundEnabled);
      emit();
    },
    resetView() {
      endDrag();
      setView(0);
    },
    dispose() {
      if (disposed) return;
      endDrag();
      disposed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.classList.remove('moonlit');
      document.removeEventListener('visibilitychange', visibilityChanged);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('pointerdown', pointerDown, true);
      canvas.removeEventListener('pointermove', pointerMove, true);
      canvas.removeEventListener('pointerup', endDrag, true);
      canvas.removeEventListener('pointercancel', endDrag, true);
      canvas.removeEventListener('lostpointercapture', endDrag);
      controls.removeEventListener('start', orbitStart);
      controls.removeEventListener('end', orbitEnd);
      canvas.removeEventListener('pointerdown', focusScene);
      canvas.removeEventListener('keydown', pressMovementKey);
      canvas.removeEventListener('keyup', releaseMovementKey);
      canvas.removeEventListener('blur', clearMovementKeys);
      window.removeEventListener('blur', clearMovementKeys);
      controls.dispose();
      fountain?.dispose();
      audio.dispose();
      draco.dispose();
      if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(model); }
      if (model) { scene.remove(model); disposeModel(model); }
      floor.geometry.dispose(); floor.material.dispose();
      key.shadow.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
