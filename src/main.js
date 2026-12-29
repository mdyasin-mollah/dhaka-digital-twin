import * as THREE from 'three';
import './style.css';

const sectors = {
  motijheel: { name: 'MOTIJHEEL SECTOR', lat: 23.7330, lon: 90.4172, box: [23.724, 90.408, 23.741, 90.428], zoom: 1 },
  paltan: { name: 'PALTAN SECTOR', lat: 23.7365, lon: 90.4142, box: [23.729, 90.405, 23.744, 90.424], zoom: 1 },
  gulshan: { name: 'GULSHAN SECTOR', lat: 23.7925, lon: 90.4140, box: [23.780, 90.401, 23.805, 90.428], zoom: 1.3 },
  banani: { name: 'BANANI SECTOR', lat: 23.7937, lon: 90.4043, box: [23.784, 90.394, 23.804, 90.415], zoom: 1.2 },
  dhanmondi: { name: 'DHANMONDI SECTOR', lat: 23.7461, lon: 90.3742, box: [23.735, 90.361, 23.757, 90.388], zoom: 1.2 },
  hatirjheel: { name: 'HATIRJHEEL SECTOR', lat: 23.7750, lon: 90.4120, box: [23.765, 90.397, 23.785, 90.428], zoom: 1 }
};

const canvas = document.querySelector('#city-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 5000);
const city = new THREE.Group();
scene.add(city);
scene.add(new THREE.AmbientLight(0x7bbbd0, 0.7));
const keyLight = new THREE.DirectionalLight(0x42dfff, 1.3);
keyLight.position.set(30, 100, 50);
scene.add(keyLight);

const grid = new THREE.GridHelper(320, 64, 0x087e9a, 0x123447);
grid.position.y = -0.45;
grid.material.transparent = true;
grid.material.opacity = 0.22;
scene.add(grid);

const roadMaterial = new THREE.LineBasicMaterial({ color: 0x1a8da8, transparent: true, opacity: 0.55 });
const outlineMaterial = new THREE.LineBasicMaterial({ color: 0x00eaff, transparent: true, opacity: 0.72 });
let active = 'motijheel';
let loaded = false;
let fly = false;
let flyT = 0;
let activeCurve = null;
let target = new THREE.Vector3();
let currentRequest = 0;
const cameraState = { rot: 0.65, tilt: 0.52, dist: 180, dragging: false, x: 0, y: 0 };

function project(lat, lon, origin) {
  return [(lon - origin.lon) * 111320 * Math.cos(origin.lat * Math.PI / 180), -(lat - origin.lat) * 110540];
}
function disposeGroup(group) {
  group.traverse(object => {
    if (object.geometry) object.geometry.dispose();
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => material.dispose());
    }
  });
  group.clear();
}
function addLine(group, points, material = outlineMaterial) {
  if (points.length < 2) return;
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
}
function addBuilding(group, element, origin) {
  const coordinates = element.geometry?.map(node => project(node.lat, node.lon, origin));
  if (!coordinates || coordinates.length < 4) return;
  const shape = new THREE.Shape();
  coordinates.forEach(([x, z], index) => index ? shape.lineTo(x, -z) : shape.moveTo(x, -z));
  shape.closePath();
  const taggedHeight = Number.parseFloat(element.tags?.height);
  const levels = Number.parseFloat(element.tags?.['building:levels']);
  const height = Math.max(3, Math.min(120, taggedHeight || (levels ? levels * 3.2 : 8 + (element.id % 13) * 2.2)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x00dff5, wireframe: true, transparent: true, opacity: 0.48 }));
  group.add(mesh);
  const edges = new THREE.EdgesGeometry(geometry);
  group.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x00eaff, transparent: true, opacity: 0.72 })));
}
function addLandmark(group, origin, lat, lon, label) {
  const [x, z] = project(lat, lon, origin);
  const marker = new THREE.Group();
  marker.position.set(x, 0.8, z);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.4 + i * 2.1, 3.55 + i * 2.1, 64), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = i * 0.04;
    marker.add(ring);
  }
  const pin = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd36b }));
  pin.position.y = 0.8;
  marker.add(pin);
  group.add(marker);
  marker.userData.label = label;
}
function addHatirjheelWater(group, origin) {
  const [x, z] = project(23.7750, 90.4120, origin);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(92, 96),
    new THREE.MeshBasicMaterial({ color: 0x087b9a, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
  );
  water.rotation.x = -Math.PI / 2;
  water.scale.set(1.45, 0.56, 1);
  water.position.set(x, -0.08, z);
  group.add(water);
  const edge = new THREE.Mesh(new THREE.RingGeometry(91.5, 92.2, 96), new THREE.MeshBasicMaterial({ color: 0x12dfff, transparent: true, opacity: 0.48, side: THREE.DoubleSide }));
  edge.rotation.x = -Math.PI / 2;
  edge.scale.copy(water.scale);
  edge.position.set(x, 0.02, z);
  group.add(edge);
  // Stylized bridge spans are visual accents, not surveyed bridge geometry.
  [-38, 0, 39].forEach((offset, index) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(82 + index * 10, 0.9, 2.2), new THREE.MeshBasicMaterial({ color: 0x42dfff, wireframe: true, transparent: true, opacity: 0.7 }));
    bridge.position.set(x + offset, 2.2, z + (index - 1) * 24);
    group.add(bridge);
  });
}
function buildCameraPath(bounds) {
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const radius = Math.max(size.x, size.z, 90) * 0.72;
  target.set(center.x, 0, center.z);
  activeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(center.x - radius * 1.35, 32, center.z + radius * 1.25),
    new THREE.Vector3(center.x - radius * 0.8, 58, center.z + radius * 0.1),
    new THREE.Vector3(center.x + radius * 0.15, 44, center.z - radius * 0.9),
    new THREE.Vector3(center.x + radius * 1.15, 30, center.z - radius * 0.25),
    new THREE.Vector3(center.x + radius * 0.65, 65, center.z + radius * 1.1),
    new THREE.Vector3(center.x - radius * 1.35, 32, center.z + radius * 1.25)
  ], true, 'catmullrom', 0.5);
  cameraState.dist = Math.max(65, Math.max(size.x, size.z) * 1.15);
  cameraState.rot = 0.65;
  cameraState.tilt = 0.52;
}
function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2800);
}
async function fetchOverpass(query) {
  const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  let lastError;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { method: 'POST', body: query, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, signal: AbortSignal.timeout(35000) });
      if (!response.ok) throw new Error('Map provider returned ' + response.status);
      return await response.json();
    } catch (error) { lastError = error; }
  }
  throw lastError || new Error('No map data provider available');
}
async function loadSector(key) {
  const requestId = ++currentRequest;
  const sector = sectors[key];
  active = key;
  fly = false;
  document.querySelector('#data-status').textContent = 'REQUESTING OPENSTREETMAP DATA…';
  document.querySelector('#scene-name').textContent = sector.name;
  document.querySelector('#coordinates').textContent = sector.lat.toFixed(4) + '° N / ' + sector.lon.toFixed(4) + '° E';
  const [south, west, north, east] = sector.box;
  const query = `[out:json][timeout:30];(way["building"](${south},${west},${north},${east});way["highway"](${south},${west},${north},${east}););out geom;`;
  try {
    const data = await fetchOverpass(query);
    if (requestId !== currentRequest) return;
    const nextCity = new THREE.Group();
    let buildings = 0;
    let roads = 0;
    for (const element of data.elements || []) {
      if (!element.geometry) continue;
      if (element.tags?.building) { addBuilding(nextCity, element, sector); buildings++; }
      else if (element.tags?.highway) {
        const points = element.geometry.map(node => {
          const [x, z] = project(node.lat, node.lon, sector);
          return new THREE.Vector3(x, 0.08, z);
        });
        addLine(nextCity, points, roadMaterial);
        roads++;
      }
    }
    if (key === 'motijheel') addLandmark(nextCity, sector, 23.7334, 90.4172, 'SHAPLA CHATTER');
    if (key === 'hatirjheel') addHatirjheelWater(nextCity, sector);
    if (!buildings && !roads) throw new Error('The map provider returned no mapped features for this area');
    const oldChildren = [...city.children];
    oldChildren.forEach(child => city.remove(child));
    nextCity.children.slice().forEach(child => city.add(child));
    nextCity.clear();
    oldChildren.forEach(child => {
      child.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).filter(material => material !== roadMaterial && material !== outlineMaterial).forEach(material => material.dispose());
      });
    });
    loaded = true;
    buildCameraPath(new THREE.Box3().setFromObject(city));
    document.querySelector('#data-status').textContent = `DATA READY / ${buildings} BUILDINGS / ${roads} ROAD SEGMENTS`;
    notify(`${key.toUpperCase()} LOADED · ${buildings} BUILDINGS`);
  } catch (error) {
    if (requestId !== currentRequest) return;
    console.error('Sector loading failed:', error);
    document.querySelector('#data-status').textContent = 'MAP DATA UNAVAILABLE / RETRY';
    notify('MAP DATA REQUEST FAILED — PLEASE RETRY');
  }
}

document.querySelector('#load-city').addEventListener('click', () => loadSector(active));
document.querySelector('#flythrough').addEventListener('click', () => {
  if (!loaded) { notify('INITIALIZE CITY DATA FIRST'); return; }
  fly = !fly;
  flyT = 0;
  notify(fly ? 'CINEMATIC FLYTHROUGH STARTED' : 'FLIGHT PAUSED');
});
document.querySelector('#record-video').addEventListener('click', () => {
  if (!loaded || !activeCurve) { notify('INITIALIZE A SECTOR BEFORE RECORDING'); return; }
  if (!('MediaRecorder' in window) || !canvas.captureStream) {
    notify('VIDEO RECORDING IS NOT SUPPORTED BY THIS BROWSER');
    return;
  }
  const button = document.querySelector('#record-video');
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) { notify('NO SUPPORTED WEBM VIDEO ENCODER FOUND'); return; }
  const stream = canvas.captureStream(60);
  const chunks = [];
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 12000000 });
  const previousFly = fly;
  const previousFlyT = flyT;
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.onerror = event => {
    console.error('Video recording error:', event.error);
    notify('RECORDING FAILED — CHECK BROWSER PERMISSIONS');
    stream.getTracks().forEach(track => track.stop());
    button.disabled = false;
    button.innerHTML = 'RECORD 30 SEC <span>●</span>';
  };
  recorder.onstop = () => {
    const video = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(video);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dhaka-digital-twin-${active}-cinematic.webm`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    stream.getTracks().forEach(track => track.stop());
    fly = previousFly;
    flyT = previousFlyT;
    button.disabled = false;
    button.innerHTML = 'RECORD 30 SEC <span>●</span>';
    notify('30-SECOND CINEMATIC WEBM EXPORTED');
  };
  button.disabled = true;
  button.textContent = 'RECORDING… 30 SEC';
  fly = true;
  flyT = 0;
  recorder.start(250);
  notify('RECORDING STARTED · KEEP THIS TAB OPEN');
  window.setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 30000);
});
document.querySelectorAll('.sector').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.sector').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  loadSector(button.dataset.sector);
}));
canvas.addEventListener('pointerdown', event => {
  cameraState.dragging = true;
  cameraState.x = event.clientX;
  cameraState.y = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!cameraState.dragging) return;
  cameraState.rot -= (event.clientX - cameraState.x) * 0.006;
  cameraState.tilt = THREE.MathUtils.clamp(cameraState.tilt + (event.clientY - cameraState.y) * 0.004, 0.15, 1.25);
  cameraState.x = event.clientX;
  cameraState.y = event.clientY;
  fly = false;
});
canvas.addEventListener('pointerup', () => { cameraState.dragging = false; });
canvas.addEventListener('pointercancel', () => { cameraState.dragging = false; });
canvas.addEventListener('wheel', event => {
  cameraState.dist = THREE.MathUtils.clamp(cameraState.dist + event.deltaY * 0.12, 25, 700);
  fly = false;
}, { passive: true });

function animate() {
  requestAnimationFrame(animate);
  if (fly && activeCurve) {
    flyT = (flyT + 0.00075) % 1;
    const position = activeCurve.getPointAt(flyT);
    const look = activeCurve.getPointAt((flyT + 0.035) % 1);
    camera.position.copy(position);
    camera.lookAt(look.x, 0, look.z);
  } else {
    const distance = cameraState.dist;
    camera.position.set(
      target.x + Math.sin(cameraState.rot) * distance,
      target.y + Math.sin(cameraState.tilt) * distance * 0.75 + 12,
      target.z + Math.cos(cameraState.rot) * distance
    );
    camera.lookAt(target);
  }
  renderer.render(scene, camera);
}
animate();
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
