import * as THREE from 'three';
import './style.css';

const sectors = {
  motijheel: {name:'MOTIJHEEL SECTOR',lat:23.7330,lon:90.4172,box:[23.724,90.408,23.741,90.428],zoom:1},
  paltan: {name:'PALTAN SECTOR',lat:23.7365,lon:90.4142,box:[23.729,90.405,23.744,90.424],zoom:1},
  gulshan: {name:'GULSHAN SECTOR',lat:23.7925,lon:90.4140,box:[23.780,90.401,23.805,90.428],zoom:1.3},
  banani: {name:'BANANI SECTOR',lat:23.7937,lon:90.4043,box:[23.784,90.394,23.804,90.415],zoom:1.2},
  dhanmondi: {name:'DHANMONDI SECTOR',lat:23.7461,lon:90.3742,box:[23.735,90.361,23.757,90.388],zoom:1.2},
  hatirjheel: {name:'HATIRJHEEL SECTOR',lat:23.દ્ય,lon:90.412,box:[23.765,90.397,23.785,90.428],zoom:1}
};
// Corrected numeric centre for Hatirjheel.
sectors.hatirjheel.lat = 23.7750;

const canvas=document.querySelector('#city-canvas');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.setClearColor(0x000000,0);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,5000);
camera.position.set(95,105,120);
const city=new THREE.Group();scene.add(city);
const ambient=new THREE.AmbientLight(0x7bbbd0,.7);scene.add(ambient);
const key=new THREE.DirectionalLight(0x42dfff,1.3);key.position.set(30,100,50);scene.add(key);
const grid=new THREE.GridHelper(260,52,0x087e9a,0x123447);grid.position.y=-.4;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
const glowMat=new THREE.LineBasicMaterial({color:0x00eaff,transparent:true,opacity:.85});
const roadMat=new THREE.LineBasicMaterial({color:0x1a8da8,transparent:true,opacity:.55});
const buildingMat=new THREE.MeshBasicMaterial({color:0x00dff5,wireframe:true,transparent:true,opacity:.68});
let active='motijheel',loaded=false,fly=false,flyT=0;
let target=new THREE.Vector3(0,0,0);
const controls={drag:false,x:0,y:0,rot:0,tilt:.52,dist:180};
function project(lat,lon,origin){const x=(lon-origin.lon)*111320*Math.cos(origin.lat*Math.PI/180);const z=-(lat-origin.lat)*110540;return [x,z]}
function clearCity(){while(city.children.length){const o=city.children.pop();o.geometry?.dispose();if(o.material?.dispose)o.material.dispose();}}
function addLine(points,mat=glowMat){if(points.length<2)return;const g=new THREE.BufferGeometry().setFromPoints(points);city.add(new THREE.Line(g,mat))}
function addBuilding(el,origin){let coords=el.geometry?.map(n=>project(n.lat,n.lon,origin));if(!coords||coords.length<4)return;const shape=new THREE.Shape();coords.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));const h=Math.max(3,Math.min(95,Number(el.tags?.height)||Number(el.tags?.['building:levels'])*3.2||8+((el.id%13)*2.2)));const geom=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geom.rotateX(-Math.PI/2);const mesh=new THREE.Mesh(geom,buildingMat);mesh.position.y=0;city.add(mesh);const edges=new THREE.EdgesGeometry(geom);const outline=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0x00eaff,transparent:true,opacity:.7}));outline.position.copy(mesh.position);city.add(outline);}
async function loadSector(key){active=key;const s=sectors[key];document.querySelector('#data-status').textContent='CONNECTING TO OPENSTREETMAP…';document.querySelector('#scene-name').textContent=s.name;document.querySelector('#coordinates').textContent=s.lat.toFixed(4)+'° N / '+s.lon.toFixed(4)+'° E';clearCity();const [south,west,north,east]=s.box;const query=`[out:json][timeout:25];(way["building"](${south},${west},${north},${east});way["highway"](${south},${west},${north},${east}););out geom;`;try{const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:query});if(!response.ok)throw new Error('Overpass response '+response.status);const data=await response.json();let buildings=0,roads=0;for(const el of data.elements){if(!el.geometry)continue;if(el.tags?.building){addBuilding(el,s);buildings++}else if(el.tags?.highway){const pts=el.geometry.map(n=>{const [x,z]=project(n.lat,n.lon,s);return new THREE.Vector3(x,.12,z)});addLine(pts,roadMat);roads++}}loaded=true;document.querySelector('#data-status').textContent=`DATA READY / ${buildings} BUILDINGS / ${roads} ROADS`;notify(`SECTOR LOADED · ${buildings} BUILDINGS`);frameCity();}catch(err){console.error(err);document.querySelector('#data-status').textContent='DATA REQUEST FAILED / RETRY';notify('MAP DATA UNAVAILABLE — TRY AGAIN');} }
function frameCity(){const b=new THREE.Box3().setFromObject(city);if(!b.isEmpty()){const c=b.getCenter(new THREE.Vector3());target.set(c.x,0,c.z);const size=b.getSize(new THREE.Vector3());controls.dist=Math.max(55,Math.max(size.x,size.z)*1.15);}}
function notify(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
document.querySelector('#load-city').addEventListener('click',()=>loadSector(active));
document.querySelectorAll('.sector').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.sector').forEach(x=>x.classList.remove('active'));btn.classList.add('active');loadSector(btn.dataset.sector)}));
document.querySelector('#flythrough').addEventListener('click',()=>{if(!loaded){notify('INITIALIZE CITY DATA FIRST');return}fly=!fly;flyT=0;notify(fly?'CINEMATIC FLYTHROUGH STARTED':'FLIGHT PAUSED')});
canvas.addEventListener('pointerdown',e=>{controls.drag=true;controls.x=e.clientX;controls.y=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!controls.drag)return;controls.rot-=(e.clientX-controls.x)*.006;controls.tilt=Math.max(.15,Math.min(1.25,controls.tilt+(e.clientY-controls.y)*.004));controls.x=e.clientX;controls.y=e.clientY;fly=false});
canvas.addEventListener('pointerup',()=>controls.drag=false);
canvas.addEventListener('wheel',e=>{controls.dist=Math.max(25,Math.min(700,controls.dist+e.deltaY*.12));fly=false},{passive:true});
function animate(){requestAnimationFrame(animate);if(fly){flyT+=.003;controls.rot=flyT*1.2;controls.tilt=.32+Math.sin(flyT*2)*.13;controls.dist=95+Math.sin(flyT*1.5)*22}const d=controls.dist;camera.position.set(target.x+Math.sin(controls.rot)*d,target.y+Math.sin(controls.tilt)*d*.75+12,target.z+Math.cos(controls.rot)*d);camera.lookAt(target);renderer.render(scene,camera)}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
