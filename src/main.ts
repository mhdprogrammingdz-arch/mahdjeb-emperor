import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

type Station = 'dough' | 'filling' | 'griddle' | 'serve';
type GameStep = 0 | 1 | 2 | 3;
type ProductId = 'classic' | 'chicken' | 'meat' | 'cheese' | 'sardine' | 'merguez' | 'harissa';
type OrderLine = { id: ProductId; name: string; quantity: number; price: number };
type IngredientId = 'flour'|'oil'|'onion'|'tomato'|'pepper'|'chicken'|'meat'|'cheese'|'sardine'|'merguez'|'harissa';
const ingredientLabels:Record<IngredientId,string>={flour:'السميد',oil:'الزيت',onion:'البصل',tomato:'الطماطم',pepper:'الفلفل',chicken:'الدجاج',meat:'اللحم',cheese:'الجبن',sardine:'السردين',merguez:'المرقاز',harissa:'الهريسة'};
const ingredientBasePrice:Record<IngredientId,number>={flour:18,oil:20,onion:12,tomato:10,pepper:9,chicken:40,meat:55,cheese:25,sardine:38,merguez:42,harissa:12};
const marketPrices:Record<IngredientId,number>={...ingredientBasePrice};
const ingredientRecipes:Record<ProductId,Partial<Record<IngredientId,number>>>={classic:{flour:1,oil:1,onion:1,tomato:1,pepper:1},chicken:{flour:1,oil:1,onion:1,chicken:1},meat:{flour:1,oil:1,onion:1,meat:1},cheese:{flour:1,oil:1,onion:1,cheese:1},sardine:{flour:1,oil:1,onion:1,tomato:1,sardine:1},merguez:{flour:1,oil:1,onion:1,pepper:1,merguez:1},harissa:{flour:1,oil:1,onion:1,tomato:1,pepper:1,harissa:1}};
const productMenu: Record<ProductId, { name: string; price: number }> = {
  classic: { name: 'محجوبة عادية', price: 150 },
  chicken: { name: 'محجوبة بالدجاج', price: 200 },
  meat: { name: 'محجوبة باللحم', price: 250 },
  cheese: { name: 'محجوبة بالجبن', price: 180 },
  sardine: { name: 'محجوبة بالسردين', price: 220 },
  merguez: { name: 'محجوبة بالمرقاز', price: 230 },
  harissa: { name: 'محجوبة حارة بالهريسة', price: 170 }
};

const app = document.querySelector<HTMLDivElement>('#app')!;
const moneyEl = document.querySelector<HTMLSpanElement>('#money')!;
const repEl = document.querySelector<HTMLSpanElement>('#reputation')!;
const ordersEl = document.querySelector<HTMLSpanElement>('#orders')!;
const promptEl = document.querySelector<HTMLDivElement>('#prompt')!;
const toastEl = document.querySelector<HTMLDivElement>('#toast')!;
const orderText = document.querySelector<HTMLDivElement>('#order-text')!;
const stepsEl = document.querySelector<HTMLDivElement>('#steps')!;
const startScreen = document.querySelector<HTMLDivElement>('#start-screen')!;
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!;
const paymentPanel = document.querySelector<HTMLDivElement>('#payment-panel')!;
const paymentTotal = document.querySelector<HTMLSpanElement>('#payment-total')!;
const cashInput = document.querySelector<HTMLInputElement>('#cash-input')!;
const paymentMessage = document.querySelector<HTMLDivElement>('#payment-message')!;
const paymentForm = document.querySelector<HTMLFormElement>('#payment-form')!;
const dialoguePanel = document.querySelector<HTMLDivElement>('#dialogue-panel')!;
const dialogueText = document.querySelector<HTMLDivElement>('#dialogue-text')!;
const dialogueLines = document.querySelector<HTMLDivElement>('#dialogue-lines')!;
const dialogueTotal = document.querySelector<HTMLSpanElement>('#dialogue-total')!;
const suggestionText = document.querySelector<HTMLSpanElement>('#suggestion-text')!;
const suggestionAccept = document.querySelector<HTMLButtonElement>('#suggestion-accept')!;
const suggestionReject = document.querySelector<HTMLButtonElement>('#suggestion-reject')!;
const suggestionPanel = document.querySelector<HTMLDivElement>('#suggestion-panel')!;
const dialogueMessage = document.querySelector<HTMLDivElement>('#dialogue-message')!;
const dialogueAccept = document.querySelector<HTMLButtonElement>('#dialogue-accept')!;
const dialogueCancel = document.querySelector<HTMLButtonElement>('#dialogue-cancel')!;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9c5c7);
scene.fog = new THREE.Fog(0xb9c5c7, 35, 88);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 150);
const isMobileDevice = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: !isMobileDevice, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobileDevice ? 1.25 : 1.6));
renderer.shadowMap.enabled = !isMobileDevice;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
app.prepend(renderer.domElement);

// Interior orbit camera: touch-drag or mouse-drag rotates the view around the chef.
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.075;
orbit.enablePan = false;
orbit.enableZoom = true;
orbit.minDistance = 3.2;
orbit.maxDistance = 8.5;
orbit.minPolarAngle = 0.2;
orbit.maxPolarAngle = 1.42;
orbit.rotateSpeed = isMobileDevice ? 0.72 : 0.85;
orbit.zoomSpeed = 0.7;
orbit.target.set(3, 1.2, -3.35);
renderer.domElement.style.touchAction = 'none';

const mat = (color: string, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const materials = {
  wall: mat('#d8c5a4'), floor: mat('#9b7651'), dark: mat('#39271b'),
  wood: mat('#704326'), woodLight: mat('#a66b37'), metal: mat('#777c80', .35, .72),
  cream: mat('#f1e6cf'), red: mat('#a73c2c'), green: mat('#4d7046'),
  dough: mat('#e9c783'), tomato: mat('#b9432d'), onion: mat('#d8b7d1'),
  skin: mat('#b9784f'), shirt: mat('#31566a'), pants: mat('#252d38'),
  gold: mat('#d69a36', .35, .3), black: mat('#191919')
};

scene.add(new THREE.HemisphereLight(0xe8f2ff, 0x796044, 2.0));
const sun = new THREE.DirectionalLight(0xffe2b5, 3.1);
sun.position.set(-5, 10, 7); sun.castShadow = !isMobileDevice;
sun.shadow.mapSize.set(isMobileDevice ? 512 : 1024, isMobileDevice ? 512 : 1024);
sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
scene.add(sun);

function box(parent: THREE.Object3D, x:number,y:number,z:number,w:number,h:number,d:number, material:THREE.Material, cast=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(x,y,z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function cylinder(parent: THREE.Object3D,x:number,y:number,z:number,r1:number,r2:number,h:number,material:THREE.Material,segments=24) {
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function sphere(parent: THREE.Object3D,x:number,y:number,z:number,r:number,material:THREE.Material) {
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),material);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
}

// Shop shell
box(scene,0,-.18,0,24,.35,22,materials.floor);
box(scene,0,2.1,-10.85,24,4.5,.3,materials.wall);
box(scene,-11.85,2.1,0,.3,4.5,22,materials.wall);
box(scene,11.85,2.1,0,.3,4.5,22,materials.wall);
box(scene,0,4.35,0,24,.25,22,materials.cream);
// Decorative interior wall strips
for (let x=-11;x<12;x+=1.4) box(scene,x,.15,-10.65,.06,3.8,.08,materials.woodLight,false);
box(scene,0,1.1,-10.62,23.5,.12,.12,materials.wood);

// Warm, practical interior refresh: tiled customer floor, clearly separated work zones,
// wall menu, waiting benches and ceiling pendants. All props stay against the walls.
const floorTileA=mat('#b9a17d',.94),floorTileB=mat('#cbb797',.94),floorGrout=mat('#6f5740',.98);
for(let ix=0;ix<10;ix++)for(let iz=0;iz<8;iz++){
 const x=-9+ix*2,z=-7.5+iz*2;
 box(scene,x,-.002,z,1.94,.025,1.94,(ix+iz)%2?floorTileA:floorTileB,false);
}
for(const x of [-10.02,10.02])box(scene,x,.018,0,.055,.035,19.2,materials.gold,false);
for(const z of [-9.52,9.52])box(scene,0,.018,z,20.1,.035,.055,materials.gold,false);
// A framed, legible menu board adds a real restaurant focal point.
box(scene,1.55,3.05,-10.55,5.35,2.05,.16,materials.dark);
box(scene,1.55,3.05,-10.445,5.12,1.82,.045,materials.woodLight,false);
const interiorMenuCanvas=document.createElement('canvas');interiorMenuCanvas.width=1024;interiorMenuCanvas.height=420;
const interiorMenuCtx=interiorMenuCanvas.getContext('2d')!;
interiorMenuCtx.fillStyle='#24412f';interiorMenuCtx.fillRect(0,0,1024,420);
interiorMenuCtx.strokeStyle='#d8ad65';interiorMenuCtx.lineWidth=12;interiorMenuCtx.strokeRect(12,12,1000,396);
interiorMenuCtx.fillStyle='#ffe5b0';interiorMenuCtx.textAlign='center';interiorMenuCtx.font='bold 64px Cairo,sans-serif';interiorMenuCtx.fillText('قائمة المحاجب',512,88);
interiorMenuCtx.font='bold 34px Cairo,sans-serif';
interiorMenuCtx.fillText('عادية 150 دج     دجاج 200 دج     لحم 250 دج',512,180);
interiorMenuCtx.fillText('جبن 180 دج     سردين 220 دج     مرقاز 230 دج',512,250);
interiorMenuCtx.font='bold 27px Cairo,sans-serif';interiorMenuCtx.fillStyle='#e7c88c';interiorMenuCtx.fillText('محضّرة طازجة كل يوم · بالصحة والراحة',512,340);
const interiorMenuTexture=new THREE.CanvasTexture(interiorMenuCanvas);interiorMenuTexture.colorSpace=THREE.SRGBColorSpace;
const interiorMenuMesh=new THREE.Mesh(new THREE.PlaneGeometry(4.95,1.72),new THREE.MeshBasicMaterial({map:interiorMenuTexture}));
interiorMenuMesh.position.set(1.55,3.05,-10.405);scene.add(interiorMenuMesh);

// Algerian national identity wall display: framed flag and a sourced archival portrait.
function makeWallCaption(label:string,subLabel:string){
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=180;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#17231c';ctx.fillRect(0,0,800,180);
 ctx.fillStyle='#d8b16c';ctx.fillRect(0,0,800,7);
 ctx.fillStyle='#fff0d2';ctx.font='bold 48px Cairo,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(label,400,68);
 ctx.fillStyle='#d7c5a5';ctx.font='bold 25px Cairo,sans-serif';ctx.fillText(subLabel,400,132);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
function addWallFrame(parent:THREE.Object3D,width:number,height:number){
 box(parent,0,0,0,width,height,.16,materials.dark);
 box(parent,0,0,.088,width-.12,height-.12,.035,materials.gold);
 box(parent,0,0,.11,width-.22,height-.22,.025,materials.black);
}
// The flag artwork is drawn to the exact two-panel layout, with the red crescent and five-point star.
const algerianFlagCanvas=document.createElement('canvas');algerianFlagCanvas.width=900;algerianFlagCanvas.height=600;
const algerianFlagCtx=algerianFlagCanvas.getContext('2d')!;
algerianFlagCtx.fillStyle='#006633';algerianFlagCtx.fillRect(0,0,450,600);
algerianFlagCtx.fillStyle='#ffffff';algerianFlagCtx.fillRect(450,0,450,600);
algerianFlagCtx.fillStyle='#d21034';
algerianFlagCtx.beginPath();algerianFlagCtx.arc(420,300,112,0,Math.PI*2);algerianFlagCtx.fill();
algerianFlagCtx.fillStyle='#ffffff';
algerianFlagCtx.beginPath();algerianFlagCtx.arc(462,264,98,0,Math.PI*2);algerianFlagCtx.fill();
// Five-point star, positioned in the opening of the crescent.
algerianFlagCtx.fillStyle='#d21034';
algerianFlagCtx.beginPath();
for(let p=0;p<10;p++){
 const angle=-Math.PI/2+p*Math.PI/5,radius=p%2===0?83:36;
 const x=488+Math.cos(angle)*radius,y=300+Math.sin(angle)*radius;
 if(p===0)algerianFlagCtx.moveTo(x,y);else algerianFlagCtx.lineTo(x,y);
}
algerianFlagCtx.closePath();algerianFlagCtx.fill();
const algerianFlagTexture=new THREE.CanvasTexture(algerianFlagCanvas);algerianFlagTexture.colorSpace=THREE.SRGBColorSpace;
const flagWallDisplay=new THREE.Group();flagWallDisplay.position.set(-9.05,2.72,-10.48);scene.add(flagWallDisplay);
addWallFrame(flagWallDisplay,2.05,1.53);
const flagImage=new THREE.Mesh(new THREE.PlaneGeometry(1.78,1.18),new THREE.MeshBasicMaterial({map:algerianFlagTexture}));
flagImage.position.set(0,.035,.132);flagWallDisplay.add(flagImage);
const flagCaption=new THREE.Mesh(new THREE.PlaneGeometry(1.78,.23),new THREE.MeshBasicMaterial({map:makeWallCaption('العلم الوطني الجزائري','راية الجزائر')}));
flagCaption.position.set(0,-.62,.133);flagWallDisplay.add(flagCaption);
const flagAccent=new THREE.PointLight(0xffe0aa,isMobileDevice?.3:.48,3.8);flagAccent.position.set(-9.05,3.35,-9.45);scene.add(flagAccent);

// Archival portrait of President Houari Boumediene (Wikimedia Commons, PD-Algeria).
const portraitWallDisplay=new THREE.Group();portraitWallDisplay.position.set(7.72,2.73,-10.48);scene.add(portraitWallDisplay);
addWallFrame(portraitWallDisplay,1.78,2.43);
const portraitFallbackCanvas=document.createElement('canvas');portraitFallbackCanvas.width=520;portraitFallbackCanvas.height=690;
const portraitFallbackCtx=portraitFallbackCanvas.getContext('2d')!;
portraitFallbackCtx.fillStyle='#d9d5cc';portraitFallbackCtx.fillRect(0,0,520,690);
portraitFallbackCtx.fillStyle='#34443a';portraitFallbackCtx.fillRect(0,0,520,690);
portraitFallbackCtx.fillStyle='#e8dfca';portraitFallbackCtx.font='bold 52px Cairo,sans-serif';portraitFallbackCtx.textAlign='center';portraitFallbackCtx.fillText('هواري بومدين',260,355);
portraitFallbackCtx.font='30px Cairo,sans-serif';portraitFallbackCtx.fillText('صورة تاريخية',260,420);
const portraitFallbackTexture=new THREE.CanvasTexture(portraitFallbackCanvas);portraitFallbackTexture.colorSpace=THREE.SRGBColorSpace;
const boumedienePortraitMaterial=new THREE.MeshBasicMaterial({map:portraitFallbackTexture});
const boumedienePortrait=new THREE.Mesh(new THREE.PlaneGeometry(1.43,1.78),boumedienePortraitMaterial);
boumedienePortrait.position.set(0,.17,.132);portraitWallDisplay.add(boumedienePortrait);
const portraitCaption=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.27),new THREE.MeshBasicMaterial({map:makeWallCaption('الرئيس هواري بومدين','صورة أرشيفية · Wikimedia Commons')}));
portraitCaption.position.set(0,-1.02,.133);portraitWallDisplay.add(portraitCaption);
const portraitAccent=new THREE.PointLight(0xffd9a0,isMobileDevice?.34:.55,4.5);portraitAccent.position.set(7.72,3.55,-9.45);scene.add(portraitAccent);
const boumedienePortraitUrl='https://upload.wikimedia.org/wikipedia/commons/3/3b/Houari_Boumediene%27s_Portrait.jpg';
new THREE.TextureLoader().load(boumedienePortraitUrl,(texture)=>{
 texture.colorSpace=THREE.SRGBColorSpace;
 boumedienePortraitMaterial.map=texture;
 boumedienePortraitMaterial.needsUpdate=true;
},undefined,()=>{
 console.warn('تعذر تحميل الصورة الأرشيفية لهواري بومدين؛ سيبقى إطار الصورة الاحتياطي ظاهراً.');
});
// Pendant lights give the counter and cooking line a warm, readable focus.
const interiorPendantLights:THREE.PointLight[]=[];
for(const x of [-7,0,7]){
 cylinder(scene,x,4.02,-6.8,.055,.055,.42,materials.metal,12);
 const shade=new THREE.Mesh(new THREE.ConeGeometry(.48,.28,24,1,true),materials.gold);
 shade.position.set(x,3.78,-6.8);shade.rotation.x=Math.PI;scene.add(shade);
 sphere(scene,x,3.64,-6.8,.105,mat('#ffe0a0'));
 const glow=new THREE.PointLight(0xffd49a,isMobileDevice?.48:.72,7);glow.position.set(x,3.55,-6.8);scene.add(glow);interiorPendantLights.push(glow);
}
// Waiting benches and potted greenery are placed at the perimeter, away from the service aisle.
for(const x of [-8.65,8.65]){
 const bench=new THREE.Group();bench.position.set(x,0,6.6);scene.add(bench);
 box(bench,0,.62,0,2.45,.16,.62,materials.woodLight);
 box(bench,0,1.18,-.24,2.45,1.12,.14,materials.wood);
 for(const legX of [-1,1])for(const legZ of [-.2,.2])box(bench,legX*1.02,.29,legZ,.12,.58,.12,materials.metal);
 const pot=cylinder(scene,x,.25,8.7,.38,.32,.5,mat('#a65b3a'),20);
 cylinder(scene,x,.51,8.7,.31,.31,.07,materials.dark,20);
 const plant=new THREE.Group();plant.position.set(x,.55,8.7);scene.add(plant);
 for(let leaf=0;leaf<7;leaf++){const a=leaf*Math.PI*2/7,blade=new THREE.Mesh(new THREE.ConeGeometry(.12,.72,8),mat(leaf%2?'#3f754b':'#56844e'));blade.position.set(Math.cos(a)*.2,.43,Math.sin(a)*.2);blade.rotation.z=Math.cos(a)*-.48;blade.rotation.x=Math.sin(a)*.48;plant.add(blade);}
}

// Digital cashier station: a physical desktop computer on the service counter.
const cashierStation=new THREE.Group();cashierStation.position.set(-2.0,1.30,-3.1);scene.add(cashierStation);
const computerDark=mat('#171c1b',.38,.25),computerTrim=mat('#b18a50',.32,.55),screenBlack=mat('#07120e',.2,.18);
box(cashierStation,0,.055,0,1.12,.11,.64,computerDark);
box(cashierStation,0,.115,0,1.04,.025,.58,computerTrim,false);
const monitor=new THREE.Group();monitor.position.set(0,.16,-.19);cashierStation.add(monitor);
box(monitor,0,.48,0,1.18,.78,.105,computerDark);
box(monitor,0,.48,.058,1.08,.68,.025,computerTrim,false);
const cashierCanvas=document.createElement('canvas');cashierCanvas.width=1000;cashierCanvas.height=640;
const cashierCtx=cashierCanvas.getContext('2d')!;
const cashierTexture=new THREE.CanvasTexture(cashierCanvas);cashierTexture.colorSpace=THREE.SRGBColorSpace;
const cashierScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.64),new THREE.MeshBasicMaterial({map:cashierTexture}));cashierScreen.position.set(0,.48,.075);monitor.add(cashierScreen);
box(monitor,0,.075,.02,.24,.2,.18,computerDark);
box(monitor,0,-.035,.015,.5,.055,.34,computerDark);
const keyboard=new THREE.Group();keyboard.position.set(0,.14,.22);cashierStation.add(keyboard);
box(keyboard,0,0,0,.78,.045,.29,computerDark);
const keyboardKeys:THREE.Mesh[]=[];
for(let row=0;row<4;row++)for(let col=0;col<13;col++){
 const key=box(keyboard,-.34+col*.056,.029,-.105+row*.067,.043,.018,.048,mat((row===3&&col===12)?'#d1a45c':'#64736b',.5,.12),false);
 keyboardKeys.push(key);
}
const cashierMouse=box(cashierStation,.48,.18,.22,.13,.045,.19,computerDark,false);
let cashierTypingTime=0,cashierScreenMode:'idle'|'payment'|'sale'='idle';
function updateCashierScreen(mode:'idle'|'payment'|'sale'='idle'){
 cashierScreenMode=mode;const ctx=cashierCtx;ctx.clearRect(0,0,1000,640);ctx.fillStyle='#07130e';ctx.fillRect(0,0,1000,640);
 ctx.fillStyle='#173b2b';ctx.fillRect(0,0,1000,82);ctx.fillStyle='#e9d19b';ctx.font='bold 34px Cairo,sans-serif';ctx.textAlign='right';ctx.fillText('نظام محاسبة محل المحاجب',960,54);
 const expenses=finance.supplies+finance.payroll+finance.upgrades;const net=finance.sales+finance.rewards-expenses;
 const cards:Array<[string,number,string]>=[['مبيعات المحل',finance.sales,'#83d6a1'],['المصاريف',expenses,'#e5a36e'],['صافي الربح',net,net>=0?'#a9dfa1':'#ef8b79']];
 cards.forEach((item,index)=>{const x=42+index*315;ctx.fillStyle='#10251a';ctx.fillRect(x,112,286,120);ctx.strokeStyle='#52765a';ctx.lineWidth=2;ctx.strokeRect(x,112,286,120);ctx.fillStyle='#b9cdbb';ctx.font='bold 24px Cairo,sans-serif';ctx.textAlign='right';ctx.fillText(item[0],x+266,150);ctx.fillStyle=item[2] as string;ctx.font='bold 34px Cairo,sans-serif';ctx.fillText(Math.round(item[1] as number).toLocaleString('en-US')+' دج',x+266,203);});
 ctx.fillStyle='#dce8dc';ctx.font='bold 25px Cairo,sans-serif';ctx.textAlign='right';ctx.fillText(mode==='payment'?'فاتورة جديدة · إدخال ثمن الطلبية':mode==='sale'?'تم تسجيل عملية البيع بنجاح':'لوحة التحكم · ملخص الحسابات',960,294);
 ctx.fillStyle='#a8bca9';ctx.font='22px Cairo,sans-serif';ctx.fillText('عدد الطلبيات المكتملة: '+completed,960,350);
 ctx.fillText('إجمالي المدخول من البيع: '+finance.sales.toLocaleString('en-US')+' دج',960,394);
 ctx.fillText('المواد والأجور والتجهيزات: '+expenses.toLocaleString('en-US')+' دج',960,438);
 if(currentCustomer){
  const total=currentCustomer.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
  ctx.fillStyle='#f0d18d';ctx.font='bold 25px Cairo,sans-serif';ctx.fillText('الزبون: '+currentCustomer.customerName+'  |  قيمة الطلب: '+total+' دج',960,490);
  if(mode==='payment'){
   ctx.fillStyle='#0d2b1b';ctx.fillRect(90,510,820,88);ctx.strokeStyle='#e0bd76';ctx.lineWidth=3;ctx.strokeRect(90,510,820,88);
   ctx.fillStyle='#a9c9ad';ctx.font='bold 21px Cairo,sans-serif';ctx.fillText('المبلغ المُدخل من لوحة الدفع',880,540);
   ctx.fillStyle='#ffe19a';ctx.font='bold 42px Cairo,sans-serif';ctx.fillText((cashInput.value||'0')+' دج',880,584);
  }else if(mode==='sale'){
   ctx.fillStyle='#9fe3ae';ctx.font='bold 31px Cairo,sans-serif';ctx.fillText('تم تسجيل البيع بنجاح ✓',900,560);
  }
  currentCustomer.order.forEach((line,index)=>{ctx.fillStyle='#d2dfd0';ctx.font='19px Cairo,sans-serif';ctx.fillText(line.name+' × '+line.quantity+' = '+(line.price*line.quantity)+' دج',960,610+index*22);});
 }
 ctx.fillStyle='#79b98b';ctx.font='18px Cairo,sans-serif';ctx.textAlign='left';ctx.fillText('MAHAJEB POS  •  SECURE CASHIER',35,605);
 cashierTexture.needsUpdate=true;
}
function updateCashierTyping(dt:number){
 if(paymentPanel.classList.contains('hidden')){keyboardKeys.forEach(key=>key.position.y=THREE.MathUtils.damp(key.position.y,.029,12,dt));return;}
 cashierTypingTime+=dt;keyboardKeys.forEach((key,index)=>{const pulse=Math.sin(cashierTypingTime*13+index*1.7);key.position.y=THREE.MathUtils.damp(key.position.y,.029+(pulse>.82?.012:0),24,dt);});
}
// Cashier screen is initialized after the finance and order state declarations.
// Split the service counter to create a real walk-through opening for the player.
box(scene,-2.0,.65,-3.1,5.6,1.1,1.0,materials.wood);
box(scene,-2.0,1.23,-3.1,5.8,.12,1.12,materials.woodLight);
box(scene,3.5,.65,-3.1,1.8,1.1,1.0,materials.wood);
box(scene,3.5,1.23,-3.1,2.0,.12,1.12,materials.woodLight);
box(scene,3.4,.55,-4.8,2.5,1.0,1.0,materials.wood);
box(scene,3.4,1.08,-4.8,2.65,.12,1.1,materials.metal);
// Griddle
cylinder(scene,3.4,1.22,-4.8,.72,.72,.13,materials.metal,48);
cylinder(scene,3.4,1.30,-4.8,.57,.57,.035,mat('#292d2f'),48);
const griddleGlow = new THREE.PointLight(0xff8b37, 0, 3);
griddleGlow.position.set(3.4,1.65,-4.8);scene.add(griddleGlow);
const steamParticles:THREE.Mesh[]=[];for(let i=0;i<12;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.055+(i%3)*.012,10,8),new THREE.MeshBasicMaterial({color:0xf4eee5,transparent:true,opacity:0,depthWrite:false}));puff.position.set(3.4,1.48,-4.8);puff.visible=false;puff.userData={age:i/12,seed:i};scene.add(puff);steamParticles.push(puff);}
function updateCookingSteam(dt:number){const active=cookingTime>0&&cookingView;steamParticles.forEach((puff,i)=>{if(!active){puff.visible=false;return;}puff.visible=true;let age=(puff.userData.age as number)+dt*(.48+(i%4)*.035);if(age>1)age-=1;puff.userData.age=age;const seed=puff.userData.seed as number,spread=age*.2;puff.position.set(3.4+Math.sin(seed*4+age*5)*spread,1.48+age*.95,-4.8+Math.cos(seed*3+age*4)*spread);const scale=.45+age*1.9;puff.scale.set(scale,scale*1.25,scale);const material=puff.material as THREE.MeshBasicMaterial;material.opacity=Math.sin(age*Math.PI)*.2;});}
const oilFilmMaterial=new THREE.MeshPhysicalMaterial({color:0xd5a43c,roughness:.2,metalness:.22,transparent:true,opacity:.42,clearcoat:.9,clearcoatRoughness:.12,depthWrite:false});
const oilFilm=new THREE.Mesh(new THREE.TorusGeometry(.535,.012,8,72),oilFilmMaterial);
oilFilm.rotation.x=Math.PI/2;oilFilm.position.set(3.4,1.342,-4.8);oilFilm.visible=false;scene.add(oilFilm);
const oilGlints:THREE.Mesh[]=[];
for(let i=0;i<6;i++){
 const glint=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),new THREE.MeshBasicMaterial({color:0xffe5a0,transparent:true,opacity:0,depthWrite:false}));
 const a=i*Math.PI/3,r=.535;glint.position.set(3.4+Math.cos(a)*r,1.348,-4.8+Math.sin(a)*r);glint.scale.set(1.8,.12,.42);glint.visible=false;glint.userData={phase:i*.9};scene.add(glint);oilGlints.push(glint);
}
const fryingBubbles:THREE.Mesh[]=[];
for(let i=0;i<14;i++){
 const bubble=new THREE.Mesh(new THREE.SphereGeometry(.014+(i%3)*.004,10,8),new THREE.MeshPhysicalMaterial({color:0xf4d27a,roughness:.16,metalness:.12,transparent:true,opacity:0,clearcoat:1,depthWrite:false}));
 const a=i*2.399,r=.505+(i%4)*.018;bubble.position.set(3.4+Math.cos(a)*r,1.35,-4.8+Math.sin(a)*r);bubble.visible=false;bubble.userData={phase:i*.73,angle:a,radius:r};scene.add(bubble);fryingBubbles.push(bubble);
}
function updateCookingOil(dt:number){
 const active=cookingTime>0&&cookingView;
 oilFilm.visible=active;oilGlints.forEach((glint,i)=>{glint.visible=active;if(!active)return;const phase=clock.elapsedTime*3.2+(glint.userData.phase as number);const material=glint.material as THREE.MeshBasicMaterial;material.opacity=.12+(.32*(.5+.5*Math.sin(phase)));glint.position.y=1.345+Math.sin(phase*1.7)*.002;});
 if(!active){fryingBubbles.forEach(b=>b.visible=false);return;}
 oilFilm.rotation.z=Math.sin(clock.elapsedTime*1.4)*.018;
 oilFilmMaterial.opacity=.3+(.16*(.5+.5*Math.sin(clock.elapsedTime*2.1)));
 fryingBubbles.forEach((bubble,i)=>{
  const phase=clock.elapsedTime*4.4+(bubble.userData.phase as number),radius=bubble.userData.radius as number,angle=(bubble.userData.angle as number)+Math.sin(phase*.32)*.025;
  const pulse=.55+.45*(.5+.5*Math.sin(phase));
  bubble.visible=true;bubble.position.set(3.4+Math.cos(angle)*radius,1.345+Math.max(0,Math.sin(phase))* .018,-4.8+Math.sin(angle)*radius);
  bubble.scale.setScalar(.55+pulse*.75);
  (bubble.material as THREE.MeshPhysicalMaterial).opacity=.22+pulse*.48;
 });
}
// Interactive 3D dough and ingredient tray.
const doughMaterial=mat('#e8c78c',.68),cookedDoughMaterial=mat('#b8753d',.72),doughEdgeMaterial=mat('#d9ad70',.78);
const cookingDough=new THREE.Group();cookingDough.position.set(3.4,1.39,-4.8);cookingDough.visible=false;scene.add(cookingDough);
const doughBase=new THREE.Mesh(new THREE.CylinderGeometry(.49,.51,.045,64),doughMaterial);doughBase.castShadow=true;cookingDough.add(doughBase);
const doughEdge=new THREE.Mesh(new THREE.TorusGeometry(.49,.025,10,64),doughEdgeMaterial);doughEdge.rotation.x=Math.PI/2;doughEdge.position.y=.018;cookingDough.add(doughEdge);
const doughSpots:THREE.Mesh[]=[];for(let i=0;i<25;i++){const angle=i*2.399,r=.1+Math.sqrt((i+.5)/25)*.34,spotMaterial=mat(i%4===0?'#61351f':'#9c6038',.9),spot=new THREE.Mesh(new THREE.CircleGeometry(.018+(i%3)*.007,12),spotMaterial);spot.rotation.x=-Math.PI/2;spot.position.set(Math.cos(angle)*r,.027,Math.sin(angle)*r);spot.visible=false;cookingDough.add(spot);doughSpots.push(spot);}
const doughUndersideSpots:THREE.Mesh[]=[];for(let i=0;i<25;i++){const angle=i*2.399,r=.1+Math.sqrt((i+.5)/25)*.34,spotMaterial=mat(i%4===0?'#61351f':'#9c6038',.9),spot=new THREE.Mesh(new THREE.CircleGeometry(.018+(i%3)*.007,12),spotMaterial);spot.rotation.x=Math.PI/2;spot.position.set(Math.cos(angle)*r,-.027,Math.sin(angle)*r);spot.visible=false;cookingDough.add(spot);doughUndersideSpots.push(spot);}
const doughFlapGroup=new THREE.Group();doughFlapGroup.position.set(0,.075,0);doughFlapGroup.visible=false;cookingDough.add(doughFlapGroup);
const doughFlapShape=new THREE.Shape();doughFlapShape.moveTo(-.48,0);doughFlapShape.absarc(0,0,.48,Math.PI,0,true);doughFlapShape.lineTo(-.48,0);
const doughFlapMesh=new THREE.Mesh(new THREE.ShapeGeometry(doughFlapShape,32),doughMaterial);doughFlapMesh.rotation.x=0;doughFlapMesh.material.side=THREE.DoubleSide;doughFlapMesh.castShadow=true;doughFlapGroup.add(doughFlapMesh);
const doughBubbles:THREE.Mesh[]=[];for(let i=0;i<7;i++){const bubble=new THREE.Mesh(new THREE.SphereGeometry(.025+(i%3)*.006,12,8),mat('#e7c995',.55));const angle=i*2.4,r=.12+(i%3)*.1;bubble.position.set(Math.cos(angle)*r,.035,Math.sin(angle)*r);bubble.scale.y=.38;bubble.visible=false;cookingDough.add(bubble);doughBubbles.push(bubble);}
function updateDoughAppearance(progress:number){const p=THREE.MathUtils.clamp(progress,0,1),baseColor=new THREE.Color('#e8c78c').lerp(new THREE.Color('#b8753d'),p*.88),edgeColor=new THREE.Color('#d9ad70').lerp(new THREE.Color('#70401f'),p*.82);(doughBase.material as THREE.MeshStandardMaterial).color.copy(baseColor);(doughEdge.material as THREE.MeshStandardMaterial).color.copy(edgeColor);doughSpots.forEach((spot,i)=>{const threshold=.16+(i%7)*.085;spot.visible=p>=threshold;const scale=.7+Math.min(1,(p-threshold)*5);spot.scale.setScalar(Math.max(.05,scale));});doughUndersideSpots.forEach((spot,i)=>{const threshold=.2+(i%7)*.085;spot.visible=p>=threshold;const scale=.7+Math.min(1,(p-threshold)*5);spot.scale.setScalar(Math.max(.05,scale));});doughBubbles.forEach((bubble,i)=>{bubble.visible=p>.28+(i%4)*.1;bubble.position.y=.035+Math.sin(clock.elapsedTime*4+i)*.008;});}
const ingredientTray=new THREE.Group();ingredientTray.position.set(4.35,1.32,-4.15);scene.add(ingredientTray);box(ingredientTray,0,-.08,0,3.0,.14,2.0,materials.woodLight);
const foodMat=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.8});
const foodMaterials:Record<IngredientId,THREE.Material>={flour:foodMat('#ead9b7'),oil:foodMat('#d7a92e'),onion:foodMat('#c99bb7'),tomato:foodMat('#bd3928'),pepper:foodMat('#4d963f'),chicken:foodMat('#d5a16c'),meat:foodMat('#8b392d'),cheese:foodMat('#f2c94d'),sardine:foodMat('#8cabb5'),merguez:foodMat('#a83e2e'),harissa:foodMat('#a92920')};
const cookingIngredientModels=new Map<IngredientId,THREE.Group>(),toppingGroup=new THREE.Group();cookingDough.add(toppingGroup);
// A visible paper takeaway bag used in the final hand-off scene.
const servingBag=new THREE.Group();
const paperMaterial=mat('#c99a5b',.95),paperFold=mat('#e2bd83',.95);
box(servingBag,0,.25,0,.48,.5,.25,paperMaterial);
box(servingBag,0,.51,0,.5,.055,.27,paperFold,false);
const bagHandle=new THREE.Mesh(new THREE.TorusGeometry(.105,.018,8,24,Math.PI),paperMaterial);bagHandle.position.set(0,.58,-.005);bagHandle.rotation.z=Math.PI;servingBag.add(bagHandle);
const bagLogo=box(servingBag,0,.29,.132,.22,.12,.012,materials.red,false);
const packageBrandCanvas=document.createElement('canvas');packageBrandCanvas.width=512;packageBrandCanvas.height=256;
const packageBrandCtx=packageBrandCanvas.getContext('2d')!;
const packageBrandTexture=new THREE.CanvasTexture(packageBrandCanvas);packageBrandTexture.colorSpace=THREE.SRGBColorSpace;
const packageBrandLabel=new THREE.Mesh(new THREE.PlaneGeometry(.205,.105),new THREE.MeshBasicMaterial({map:packageBrandTexture,transparent:true,depthWrite:false}));
packageBrandLabel.position.set(0,.29,.145);servingBag.add(packageBrandLabel);
servingBag.position.set(3.4,1.38,-4.8);servingBag.visible=false;scene.add(servingBag);
// A freshly cooked mahjouba, with visible toasted surface and filling, for the serving animation.
const servingMahjouba=new THREE.Group();
const servingBreadMat=mat('#bd7838',.92),servingToastMat=mat('#754126',.9),servingFillingMat=mat('#a93d28',.85);
const servingBread=box(servingMahjouba,0,0,0,.62,.075,.42,servingBreadMat);
servingBread.rotation.y=.08;
for(let k=0;k<5;k++){const mark=box(servingMahjouba,-.23+k*.115,.041,.005,.012,.008,.34,servingToastMat,false);mark.rotation.y=.08;}
for(let k=0;k<4;k++){const filling=box(servingMahjouba,-.18+k*.12,.048,.015,.055,.012,.19,servingFillingMat,false);filling.rotation.y=.08;}
servingMahjouba.visible=false;scene.add(servingMahjouba);
const servingCutter=new THREE.Group();
box(servingCutter,0,0,0,.025,.28,.025,materials.wood);
box(servingCutter,0,-.17,0,.22,.025,.035,materials.metal);
servingCutter.visible=false;servingCutter.position.set(0,-.48,.13);
function coneFood(parent:THREE.Object3D,x:number,y:number,z:number,r:number,h:number,material:THREE.Material){const o=new THREE.Mesh(new THREE.ConeGeometry(r,h,8),material);o.position.set(x,y,z);parent.add(o);return o;}
function makeFoodModel(id:IngredientId){const g=new THREE.Group(),m=foodMaterials[id];if(id==='oil'){cylinder(g,0,.25,0,.14,.16,.5,m);cylinder(g,0,.53,0,.05,.05,.1,materials.cream);}else if(id==='flour'){cylinder(g,0,.08,0,.28,.3,.16,materials.metal);sphere(g,0,.19,0,.21,m);}else if(id==='onion'){const b=sphere(g,0,.2,0,.22,m);b.scale.y=.8;}else if(id==='tomato'){const b=sphere(g,0,.2,0,.22,m);b.scale.y=.8;for(let i=0;i<4;i++)coneFood(g,Math.cos(i*Math.PI/2)*.08,.38,Math.sin(i*Math.PI/2)*.08,.04,.1,foodMat('#557a37'));}else if(id==='pepper'){const b=sphere(g,0,.19,0,.2,m);b.scale.set(.82,1.15,.72);cylinder(g,0,.42,0,.025,.025,.12,foodMat('#426b32'));}else if(id==='sardine'){const body=sphere(g,0,.17,0,.19,m);body.scale.set(1.55,.58,.62);const tail=new THREE.Mesh(new THREE.ConeGeometry(.105,.22,3),m);tail.position.set(-.31,.17,0);tail.rotation.z=Math.PI/2;g.add(tail);const eye=sphere(g,.23,.2,.105,.025,foodMat('#171717'));}else if(id==='merguez'){for(let i=0;i<3;i++){const sausage=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.22,4,8),m);sausage.rotation.z=Math.PI/2;sausage.position.set((i-1)*.17,.13,Math.sin(i)*.08);g.add(sausage);}}else if(id==='harissa'){cylinder(g,0,.08,0,.22,.24,.12,materials.cream);cylinder(g,0,.17,0,.19,.2,.045,m);const oilDot=sphere(g,.06,.2,.05,.035,foodMat('#e6a52f'));}else if(id==='chicken'||id==='meat'){for(let i=0;i<4;i++){const p=sphere(g,(i%2-.5)*.16,.13,(Math.floor(i/2)-.5)*.16,.12,m);p.scale.set(1.2,.7,.8);}}else for(let i=0;i<4;i++)box(g,(i-1.5)*.075,.12,0,.06,.045,.32,m);return g;}
const cookingIngredientIds:IngredientId[]=['oil','onion','tomato','pepper','chicken','meat','cheese','sardine','merguez','harissa','flour'];
cookingIngredientIds.forEach((id,i)=>{const g=makeFoodModel(id);g.position.set(-1.05+(i%4)*.7,.12,-.68+Math.floor(i/4)*.62);g.scale.setScalar(.82);g.userData.ingredientId=id;g.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.userData.ingredientId=id;}});ingredientTray.add(g);cookingIngredientModels.set(id,g);g.visible=false;});
// Ingredient bowls
for (let i=0;i<3;i++) {
  const x=-3.7+i*1.15;
  cylinder(scene,x,1.38,-3.05,.38,.42,.18,materials.metal);
  cylinder(scene,x,1.48,-3.05,.31,.31,.035,[materials.tomato,materials.onion,materials.green][i]);
}
// Register and display
box(scene,1.25,1.45,-3.0,.65,.42,.48,materials.dark);
box(scene,1.25,1.68,-3.0,.5,.05,.36,materials.green);
box(scene,-1.8,1.62,-3.68,3.8,.42,.06,materials.dark);
for(let i=0;i<5;i++) box(scene,-3.2+i*.7,1.64,-3.63,.55,.22,.035,materials.gold,false);
// Menu board
box(scene,-5.1,3.25,-6.05,3.8,1.4,.15,materials.dark);
box(scene,-5.1,3.25,-5.95,3.6,1.2,.04,materials.woodLight,false);
// Sign lettering as canvas texture
const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=160;
const ctx=signCanvas.getContext('2d')!;
ctx.fillStyle='#754522';ctx.fillRect(0,0,512,160);
ctx.fillStyle='#ffe2a2';ctx.font='bold 62px Cairo, sans-serif';ctx.textAlign='center';ctx.fillText('محل المحاجب',256,100);
const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;
const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.95),new THREE.MeshBasicMaterial({map:signTex}));
sign.position.set(-5.1,3.25,-5.91);scene.add(sign);
const brandSignCanvas=document.createElement('canvas');brandSignCanvas.width=640;brandSignCanvas.height=150;
const brandSignCtx=brandSignCanvas.getContext('2d')!;
const brandSignTexture=new THREE.CanvasTexture(brandSignCanvas);brandSignTexture.colorSpace=THREE.SRGBColorSpace;
const brandSignMesh=new THREE.Mesh(new THREE.PlaneGeometry(5.8,1.12),new THREE.MeshBasicMaterial({map:brandSignTexture}));
brandSignMesh.position.set(0,3.48,11.14);scene.add(brandSignMesh);
// Door opening / storefront
box(scene,-7.2,2.1,10.95,5,.35,.3,materials.wood);
box(scene,7.2,2.1,10.95,5,.35,.3,materials.wood);
box(scene,0,4.15,10.95,6.5,.35,.3,materials.wood);
for(let x=-9;x<=9;x+=1) {
  if(Math.abs(x)>3.2) box(scene,x,2.05,10.85,.12,4.0,.18,materials.woodLight);
}
// Outside pavement and a proper double-leaf entrance door.

box(scene,0,-.24,14,24,.15,7,mat('#77716a'));
// Algerian neighborhood street outside the shop: road, pavements, homes and local storefronts.
const streetAsphalt=mat('#34383a'),streetConcrete=mat('#a69d8d'),streetCurb=mat('#d4c9b5'),streetWhite=mat('#e7dfce');
box(scene,0,-.31,43,15,.12,58,streetAsphalt,false);
// Continue the asphalt road into the plaza entrance so there is no floating or untextured gap.
box(scene,0,-.31,80,15,.12,16,streetAsphalt,false);
box(scene,-9.1,-.22,80,3.2,.18,16,streetConcrete,false);
box(scene,9.1,-.22,80,3.2,.18,16,streetConcrete,false);
for(let z=73;z<=85;z+=4.2)box(scene,0,-.235,z,.14,.025,1.9,streetWhite,false);
box(scene,-9.1,-.22,43,3.2,.18,58,streetConcrete,false);
box(scene,9.1,-.22,43,3.2,.18,58,streetConcrete,false);
box(scene,0,-.20,18.2,24,.16,1.2,streetCurb,false);
for(let z=21;z<77;z+=5.5)box(scene,0,-.235,z,.14,.025,2.4,streetWhite,false);
for(const x of [-7.55,7.55])box(scene,x,-.17,43,.16,.18,58,streetCurb,false);

// Small shop signs use real Arabic lettering rather than placeholder labels.
function streetSign(x:number,y:number,z:number,label:string,color:string){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;
 const ctx=canvas.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,512,144);
 ctx.fillStyle='#fff0ce';ctx.font='bold 58px Cairo,sans-serif';ctx.textAlign='center';ctx.fillText(label,256,94);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const signMesh=new THREE.Mesh(new THREE.PlaneGeometry(4.1,1.15),new THREE.MeshBasicMaterial({map:texture}));
 signMesh.position.set(x,y,z);scene.add(signMesh);
}
type PlazaBusinessId='bakery'|'cafe';
type CafeState={revenue:number;costs:number;served:number;visits:number;level:number;nextCustomerIn:number};
type CafeVisitor={group:THREE.Group;target:THREE.Vector3;state:'arriving'|'waiting'|'leaving';wait:number;name:string;orderName:string;price:number;supplyCost:number};
type PlazaBusiness={id:PlazaBusinessId;name:string;x:number;z:number;width:number;doorPosition:THREE.Vector3;counterPosition:THREE.Vector3;doorOpen:boolean;doorCloseTimer:number;leftDoor:THREE.Group;rightDoor:THREE.Group};
const plazaBusinesses:PlazaBusiness[]=[];
function streetBuilding(x:number,z:number,width:number,height:number,wallColor:string,signText:string,signColor:string,businessId?:PlazaBusinessId){
 const wall=mat(wallColor),trim=mat('#eee0c7'),windowMat=new THREE.MeshStandardMaterial({color:0x8ba8ad,roughness:.25,metalness:.12});
 if(!businessId){
  box(scene,x,height/2,z,width,height,12,wall,false);
  box(scene,x,height*.36,z+6.08,width+.18,.22,.24,trim,false);
  for(let wx=x-width/2+1.4;wx<x+width/2-1;wx+=2.7){
   box(scene,wx,height*.62,z+6.12,1.45,1.55,.12,windowMat,false);
   box(scene,wx,height*.62-.88,z+6.2,1.6,.12,.22,trim,false);
   box(scene,wx,height*.62+.82,z+6.2,1.6,.12,.22,trim,false);
  }
  box(scene,x,.75,z+6.16,1.7,1.5,.16,materials.wood,false);
  streetSign(x,Math.min(height-1.2,3.4),z+6.23,signText,signColor);
  box(scene,x,height+.12,z,width+.5,.22,12.5,trim,false);
  for(let wx=x-width/2+2;wx<x+width/2-1;wx+=3.4){
   box(scene,wx,2.35,z+6.35,1.9,.08,.65,materials.metal,false);
   box(scene,wx,2.65,z+6.65,1.9,.55,.07,materials.metal,false);
  }
  return;
 }
 // Open-front shop shells: the player can walk inside instead of seeing a solid block.
 const shell=new THREE.Group();shell.position.set(x,0,z);scene.add(shell);
 const floorMaterial=mat(businessId==='bakery'?'#c9aa7d':'#8d887b');
 box(shell,0,.045,0,width-.3,.12,11.55,floorMaterial,false);
 box(shell,0,height/2,-5.88,width,height,.24,wall,false);
 box(shell,-width/2+.12,height/2,0,.24,height,12,wall,false);
 box(shell,width/2-.12,height/2,0,.24,height,12,wall,false);
 const doorWidth=1.7,wingWidth=(width-doorWidth)/2;
 box(shell,-(doorWidth/2+wingWidth/2),height/2,5.88,wingWidth,height,.24,wall,false);
 box(shell,(doorWidth/2+wingWidth/2),height/2,5.88,wingWidth,height,.24,wall,false);
 box(shell,0,height-.38,5.88,doorWidth,.76,.24,wall,false);
 // A deep lintel and pillars frame the doorway without hiding the room.
 box(shell,-width/2+.14,2.1,6.02,.25,4.2,.36,trim,false);
 box(shell,width/2-.14,2.1,6.02,.25,4.2,.36,trim,false);
 box(shell,0,height+.12,0,width+.5,.22,12.5,trim,false);
 box(shell,0,2.92,6.06,width-.15,.12,.55,trim,false);
 // Shopfront glazing and a warm hanging interior lamp.
 for(const side of [-1,1]){
  const pane=box(shell,side*1.67,4.45,6.01,1.18,1.35,.06,windowMat,false);
  pane.material=windowMat;
 }
 streetSign(x,Math.min(height-1.2,3.4),z+6.23,signText,signColor);
 const leftDoor=new THREE.Group();leftDoor.position.set(-doorWidth/2,0,6.02);shell.add(leftDoor);
 box(leftDoor,doorWidth/4,1.15,0,doorWidth/2,2.3,.13,materials.wood);
 box(leftDoor,doorWidth/4,1.15,-.08,.11,2.15,.025,materials.gold,false);
 sphere(leftDoor,doorWidth*.39,1.1,.12,.07,materials.gold);
 const rightDoor=new THREE.Group();rightDoor.position.set(doorWidth/2,0,6.02);shell.add(rightDoor);
 box(rightDoor,-doorWidth/4,1.15,0,doorWidth/2,2.3,.13,materials.wood);
 box(rightDoor,-doorWidth/4,1.15,-.08,.11,2.15,.025,materials.gold,false);
 sphere(rightDoor,-doorWidth*.39,1.1,.12,.07,materials.gold);
 const counterZ=3.1;
 box(shell,0,.57,counterZ,3.65,1.08,.92,materials.wood);
 box(shell,0,1.14,counterZ,3.78,.12,1.02,materials.woodLight);
 // A human-sized shopkeeper gives each venue a visible, occupied service point.
 const clerk=new THREE.Group();clerk.position.set(0,0,1.85);shell.add(clerk);
 box(clerk,0,1.02,0,.48,.82,.34,mat(businessId==='bakery'?'#7a4c32':'#315744'));
 sphere(clerk,0,1.68,0,.22,mat('#b9784f'));
 box(clerk,0,1.96,0,.42,.12,.4,mat(businessId==='bakery'?'#f2e6d2':'#293d34'));
 box(clerk,-.29,1.1,0,.13,.62,.13,mat('#b9784f'));
 box(clerk,.29,1.1,0,.13,.62,.13,mat('#b9784f'));
 if(businessId==='bakery'){
  // Rack of fresh mahjouba-friendly bread and a working-looking stone oven.
  box(shell,-1.58,1.36,-3.55,.92,2.45,.55,materials.wood);
  for(const y of [.62,1.35,2.08])box(shell,-1.58,y,-3.22,.98,.09,.72,materials.woodLight);
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
   const loaf=sphere(shell,-1.9+col*.3,.83+row*.72,-3.08,.19,mat((row+col)%2?'#d7a45c':'#bd8444'));
   loaf.scale.set(1.2,.7,.82);
  }
  box(shell,1.48,1.12,-3.65,1.65,2.1,1.5,materials.metal);
  box(shell,1.48,1.08,-2.87,1.12,.92,.045,mat('#552c1d'));
  box(shell,1.48,1.08,-2.82,.9,.68,.035,mat('#d26a33'));
  for(const sx of [-.65,.65]){
   const sack=sphere(shell,sx,.55,-.7,.42,mat('#e5d6b4'));sack.scale.set(.9,1.3,.9);
   cylinder(shell,sx,.99,-.7,.27,.27,.05,materials.cream,20);
  }
 }else{
  // Coffee machine, cups, wall shelving and two small seating sets.
  box(shell,1.25,1.68,-3.7,1.5,1.2,.85,materials.metal);
  box(shell,1.25,1.4,-3.22,.82,.46,.05,mat('#26312f'));
  for(const cx of [.9,1.55])cylinder(shell,cx,2.05,-3.55,.12,.12,.18,materials.cream,16);
  for(const [tx,tz] of [[-1.25,-1.75],[1.15,-1.65]]){
   cylinder(shell,tx,.82,tz,.58,.58,.12,materials.woodLight,24);
   cylinder(shell,tx,.43,tz,.12,.16,.72,materials.metal,16);
   for(const side of [-1,1])box(shell,tx+side*.88,.4,tz,.46,.72,.45,materials.wood);
  }
  for(let i=0;i<3;i++)box(shell,-1.45+i*.52,2.45,-4.7,.42,.1,.18,materials.woodLight);
  const coffeeGlow=new THREE.PointLight(0xffbd72,.55,5);coffeeGlow.position.set(1.1,2.1,-3.2);shell.add(coffeeGlow);
 }
 const roomGlow=new THREE.PointLight(businessId==='bakery'?0xffd29a:0xffc58a,.8,10);roomGlow.position.set(0,4.6,-.6);shell.add(roomGlow);
 plazaBusinesses.push({id:businessId,name:businessId==='bakery'?'مخبزة الحومة':'مقهى الساحة',x,z,width,doorPosition:new THREE.Vector3(x,0,z+6.62),counterPosition:new THREE.Vector3(x,0,z+4.02),doorOpen:false,doorCloseTimer:0,leftDoor,rightDoor});
 // Solid furniture in the bakery and cafe must keep the player at a natural distance.
 if(businessId==='bakery'){
  addPlayerObstacle('رفوف المخبزة '+x,x-1.58,z-3.55,.62,.48);
  addPlayerObstacle('فرن المخبزة '+x,x+1.48,z-3.65,.95,.88);
  addPlayerObstacle('أكياس المخبزة '+x,x,z-.7,1.35,.58);
 }else{
  addPlayerObstacle('آلة القهوة '+x,x+1.25,z-3.7,.9,.58);
  for(const [tx,tz] of [[-1.25,-1.75],[1.15,-1.65]] as [number,number][]){
   addPlayerObstacle('طاولة مقهى '+x+' '+tx,x+tx,z+tz,.72,.72);
   for(const side of [-1,1])addPlayerObstacle('كرسي مقهى '+x+' '+tx+' '+side,x+tx+side*.88,z+tz,.34,.34);
  }
 }

}
function updatePlazaBusinesses(dt:number){
 for(const business of plazaBusinesses){
  // Doors open from either side and stay open while the player is crossing.
  const approachingDoor=Math.abs(player.position.x-business.x)<1.8&&player.position.z>business.z+4.3&&player.position.z<business.z+7.8;
  // Never close the entrance while the player is still inside the shop: doing so can trap them behind the collision gate.
  const playerInsideShop=Math.abs(player.position.x-business.x)<business.width/2-.28&&player.position.z>business.z-5.45&&player.position.z<business.z+5.45;
  if(approachingDoor||playerInsideShop){
   business.doorOpen=true;
   business.doorCloseTimer=5.5;
  }else if(business.doorCloseTimer>0){
   business.doorCloseTimer=Math.max(0,business.doorCloseTimer-dt);
  }else{
   business.doorOpen=false;
  }
  const open=business.doorOpen?1:0;
  business.leftDoor.rotation.y=THREE.MathUtils.damp(business.leftDoor.rotation.y,-1.28*open,8,dt);
  business.rightDoor.rotation.y=THREE.MathUtils.damp(business.rightDoor.rotation.y,1.28*open,8,dt);
 }
}
function canMoveThroughPlazaBusiness(from:THREE.Vector3,to:THREE.Vector3){
 for(const business of plazaBusinesses){
  const inRoom=(position:THREE.Vector3)=>Math.abs(position.x-business.x)<business.width/2-.28&&position.z>business.z-5.45&&position.z<business.z+5.45;
  const nearDoor=(position:THREE.Vector3)=>Math.abs(position.x-business.x)<.98&&position.z>business.z+5.25&&position.z<business.z+6.8;
  const overlaps=Math.abs(to.x-business.x)<business.width/2+.22&&to.z>business.z-6.1&&to.z<business.z+6.8;
  if(!overlaps)continue;
  if(!business.doorOpen)return false;
  const fromInside=inRoom(from),toInside=inRoom(to);
  if(!fromInside&&!toInside&&!(nearDoor(from)||nearDoor(to)))return false;
  if(!fromInside&&toInside&&!nearDoor(from))return false;
  if(fromInside&&!toInside&&!nearDoor(to))return false;
 }
 return true;
}
type PlayerObstacle={id:string;x:number;z:number;halfX:number;halfZ:number;enabled?:()=>boolean};
const PLAYER_COLLISION_RADIUS=.38;
const playerObstacles:PlayerObstacle[]=[];
function addPlayerObstacle(id:string,x:number,z:number,halfX:number,halfZ:number,enabled?:()=>boolean){playerObstacles.push({id,x,z,halfX,halfZ,enabled});}
function overlapsPlayerObstacle(position:THREE.Vector3,obstacle:PlayerObstacle){
 if(obstacle.enabled&&!obstacle.enabled())return false;
 const nearestX=THREE.MathUtils.clamp(position.x,obstacle.x-obstacle.halfX,obstacle.x+obstacle.halfX);
 const nearestZ=THREE.MathUtils.clamp(position.z,obstacle.z-obstacle.halfZ,obstacle.z+obstacle.halfZ);
 const dx=position.x-nearestX,dz=position.z-nearestZ;
 return dx*dx+dz*dz<PLAYER_COLLISION_RADIUS*PLAYER_COLLISION_RADIUS;
}
function isPlayerPositionBlocked(position:THREE.Vector3){
 if(playerObstacles.some(obstacle=>overlapsPlayerObstacle(position,obstacle)))return true;
 for(const business of plazaBusinesses){
  if(overlapsPlayerObstacle(position,{id:business.id+' counter',x:business.x,z:business.z+3.1,halfX:1.92,halfZ:.58}))return true;
  if(overlapsPlayerObstacle(position,{id:business.id+' clerk',x:business.x,z:business.z+1.85,halfX:.38,halfZ:.28}))return true;
  if(overlapsPlayerObstacle(position,{id:business.id+' back wall',x:business.x,z:business.z-5.45,halfX:business.width/2,halfZ:.18}))return true;
  if(overlapsPlayerObstacle(position,{id:business.id+' left wall',x:business.x-business.width/2,z:business.z,halfX:.18,halfZ:5.45}))return true;
  if(overlapsPlayerObstacle(position,{id:business.id+' right wall',x:business.x+business.width/2,z:business.z,halfX:.18,halfZ:5.45}))return true;
 }
 for(const branchWorld of branchWorlds){
  const x=branchWorld.group.position.x,z=branchWorld.group.position.z;
  if(overlapsPlayerObstacle(position,{id:'branch counter '+branchWorld.id,x,z:z-.7,halfX:1.9,halfZ:.62}))return true;
  if(overlapsPlayerObstacle(position,{id:'branch rear wall '+branchWorld.id,x,z:z-2.25,halfX:2.65,halfZ:.18}))return true;
  if(overlapsPlayerObstacle(position,{id:'branch left wall '+branchWorld.id,x:x-2.55,z,halfX:.18,halfZ:2.35}))return true;
  if(overlapsPlayerObstacle(position,{id:'branch right wall '+branchWorld.id,x:x+2.55,z,halfX:.18,halfZ:2.35}))return true;
  if(overlapsPlayerObstacle(position,{id:'branch front left '+branchWorld.id,x:x-1.3,z:z+2.18,halfX:1.28,halfZ:.16}))return true;
  if(overlapsPlayerObstacle(position,{id:'branch front right '+branchWorld.id,x:x+1.3,z:z+2.18,halfX:1.28,halfZ:.16}))return true;
  for(let shelf=0;shelf<5;shelf++)if(overlapsPlayerObstacle(position,{id:'branch shelf '+branchWorld.id+' '+shelf,x:x-1.7+shelf*.85,z:z-1.7,halfX:.38,halfZ:.34}))return true;
 }
 for(const car of neighborhoodTraffic)if(overlapsPlayerObstacle(position,{id:'moving traffic',x:car.group.position.x,z:car.group.position.z,halfX:1.08,halfZ:1.92}))return true;
 return false;
}
function canMovePlayer(from:THREE.Vector3,to:THREE.Vector3){return canMoveThroughPlazaBusiness(from,to)&&!isPlayerPositionBlocked(to);}
streetBuilding(-16,34,12,8.5,'#d8b88e','بقالة الحومة','#42634a');
streetBuilding(16,39,12,9,'#d6c3a7','قهوة الحومة','#68412d');
streetBuilding(0,56,25,10,'#c58e72','مرحبا بيكم في حومتنا','#8b3e2f');

// Street lamps with warm glowing lanterns.
const streetLampLights:THREE.PointLight[]=[];
for(const x of [-7.1,7.1])for(const z of [23,37,51]){
 addPlayerObstacle('عمود إنارة الشارع '+x+' '+z,x,z,.16,.16);
 cylinder(scene,x,2.45,z,.075,.075,4.7,materials.metal,12);
 box(scene,x+(x<0?.42:-.42),4.72,z,.9,.07,.08,materials.metal,false);
 const lamp=sphere(scene,x+(x<0?.82:-.82),4.52,z,.19,mat('#f4c56e'));
 const glow=new THREE.PointLight(0xffd28a,0,8);glow.position.copy(lamp.position);scene.add(glow);streetLampLights.push(glow);
}

// A parked neighborhood car, a scooter, planters and a little produce stand.
function streetCar(x:number,z:number,color:string){
 const paint=mat(color,.38,.18),glass=new THREE.MeshStandardMaterial({color:0x8daeb5,roughness:.22,metalness:.18});
 const car=new THREE.Group();scene.add(car);car.position.set(x,0,z);
 box(car,0,.62,0,2.15,.72,3.8,paint);
 box(car,0,1.18,-.12,1.72,.72,2.0,glass);
 for(const wx of [-1,1])for(const wz of [-1.25,1.25]){
  const wheel=cylinder(car,wx,.38,wz,.37,.37,.2,materials.black,16);wheel.rotation.z=Math.PI/2;
 }
 box(car,0,.72,1.94,1.65,.18,.08,materials.cream,false);
}
streetCar(-5.25,31,'#557b79');
streetCar(5.25,43,'#9b5741');
addPlayerObstacle('سيارة متوقفة 1',-5.25,31,1.18,1.98);
addPlayerObstacle('سيارة متوقفة 2',5.25,43,1.18,1.98);
const scooter=new THREE.Group();scene.add(scooter);scooter.position.set(6.3,0,25.5);
for(const z of [-.52,.52]){const wheel=cylinder(scooter,0,.28,z,.27,.27,.12,materials.black,16);wheel.rotation.z=Math.PI/2;}
box(scooter,0,.72,0,.48,.58,.95,materials.red);
cylinder(scooter,0,1.12,-.2,.035,.035,.65,materials.metal,10);
addPlayerObstacle('دراجة الحومة',6.3,25.5,.42,.72);
for(const x of [-10.1,10.1])for(const z of [27,40,52]){
 addPlayerObstacle('حوض شارع '+x+' '+z,x,z,.52,.52);
 const pot=cylinder(scene,x,.28,z,.48,.48,.55,mat('#9a6847'),16);
 cylinder(scene,x,.66,z,.34,.34,.2,mat('#4b7548'),12);
 for(let n=0;n<5;n++)sphere(scene,x+Math.cos(n*1.25)*.24,.98+(n%2)*.12,z+Math.sin(n*1.25)*.24,.28,mat(n%2?'#527d4c':'#6d914f'));
}
const produceStand= new THREE.Group();scene.add(produceStand);produceStand.position.set(-8.1,0,39);
addPlayerObstacle('طاولة بقالة الحومة',-8.1,39,1.28,.62);
box(produceStand,0,.75,0,2.1,1.4,.85,materials.wood);
for(let i=0;i<7;i++)sphere(produceStand,-.78+(i%4)*.48,1.55+(i%2)*.08,-.12+Math.floor(i/4)*.28,.19,mat(['#b84432','#e0a53e','#63834b'][i%3]));
box(produceStand,0,2.0,0,2.35,.12,1.05,materials.woodLight);
box(produceStand,0,2.55,0,2.9,.16,1.65,materials.red);
box(produceStand,-1.22,1.75,.42,.12,1.6,.12,materials.woodLight);
box(produceStand,1.22,1.75,.42,.12,1.6,.12,materials.woodLight);
box(produceStand,0,2.18,.45,2.5,.58,.08,materials.wood);
for(let i=0;i<4;i++){
 const sack=cylinder(produceStand,-.92+i*.61,.48,-.18,.22,.24,.72,i%2?materials.cream:materials.green,18);
 sack.rotation.z=(i%2?.05:-.04);
}
const grocerySignCanvas=document.createElement('canvas');grocerySignCanvas.width=512;grocerySignCanvas.height=144;
const grocerySignCtx=grocerySignCanvas.getContext('2d')!;
grocerySignCtx.fillStyle='#244632';grocerySignCtx.fillRect(0,0,512,144);
grocerySignCtx.fillStyle='#fff0c9';grocerySignCtx.font='bold 62px Cairo,sans-serif';grocerySignCtx.textAlign='center';grocerySignCtx.fillText('بقالة الحومة',256,94);
const grocerySignTexture=new THREE.CanvasTexture(grocerySignCanvas);grocerySignTexture.colorSpace=THREE.SRGBColorSpace;
const grocerySign=new THREE.Mesh(new THREE.PlaneGeometry(2.35,.66),new THREE.MeshBasicMaterial({map:grocerySignTexture}));
grocerySign.position.set(0,2.2,.51);produceStand.add(grocerySign);
const marketLocation=new THREE.Vector3(-8.1,0,39);
// The road opens into a walkable public square beyond the original neighborhood street.
const plazaStone=mat('#b7ab98'),plazaLightStone=mat('#d4c7ae'),plazaDarkStone=mat('#887d6c'),plazaWater=mat('#68aeb3',.18,.18),plazaLeaf=mat('#4c794a');
box(scene,0,-.24,82.2,8.2,.18,12,streetConcrete,false);
box(scene,0,-.265,96,25.5,.2,31,plazaStone,false);
box(scene,0,-.15,82.5,8.5,.12,2.2,streetCurb,false);
for(let x=-11.5;x<=11.5;x+=2.3)for(let z=85;z<=107;z+=2.3){
 const tile=box(scene,x,-.145,z,2.12,.025,2.12,((Math.round((x+z)*10))%3===0)?plazaLightStone:plazaDarkStone,false);tile.receiveShadow=true;
}
for(const x of [-12.4,12.4])box(scene,x,-.06,96,.22,.34,31,streetCurb,false);
streetBuilding(-11,100,5.2,7.2,'#d8b88e','مخبزة الحومة','#9b593d','bakery');
streetBuilding(11,100,5.2,7.2,'#d6c3a7','مقهى الساحة','#315b4b','cafe');
// A welcoming arch marks the transition from the road into the square.
for(const x of [-6.8,6.8]){
 addPlayerObstacle('دعامة مدخل الساحة '+x,x,82.8,.32,.38);
 box(scene,x,1.9,82.8,.48,3.8,.55,materials.woodLight);
 box(scene,x,3.85,82.8,.78,.18,.85,materials.gold);
}
box(scene,0,3.8,82.8,14,.5,.65,materials.wood);
const plazaWelcomeCanvas=document.createElement('canvas');plazaWelcomeCanvas.width=1024;plazaWelcomeCanvas.height=220;
const plazaWelcomeCtx=plazaWelcomeCanvas.getContext('2d')!;plazaWelcomeCtx.fillStyle='#234b38';plazaWelcomeCtx.fillRect(0,0,1024,220);plazaWelcomeCtx.strokeStyle='#e7c987';plazaWelcomeCtx.lineWidth=12;plazaWelcomeCtx.strokeRect(10,10,1004,200);plazaWelcomeCtx.fillStyle='#fff0cd';plazaWelcomeCtx.textAlign='center';plazaWelcomeCtx.font='bold 92px Cairo,sans-serif';plazaWelcomeCtx.fillText('ساحة الحومة · مرحبا بيكم',512,142);
const plazaWelcomeTexture=new THREE.CanvasTexture(plazaWelcomeCanvas);plazaWelcomeTexture.colorSpace=THREE.SRGBColorSpace;
const plazaWelcomeSign=new THREE.Mesh(new THREE.PlaneGeometry(8.2,1.76),new THREE.MeshBasicMaterial({map:plazaWelcomeTexture}));plazaWelcomeSign.position.set(0,3.85,83.14);scene.add(plazaWelcomeSign);
// Center fountain with a visible water surface and a warm evening accent.
addPlayerObstacle('نافورة الساحة',0,96,1.88,1.88);
cylinder(scene,0,.05,96,1.72,1.82,.26,plazaDarkStone,48);
cylinder(scene,0,.22,96,1.45,1.52,.12,plazaLightStone,48);
cylinder(scene,0,.32,96,1.25,1.25,.08,plazaWater,48);
cylinder(scene,0,.63,96,.24,.3,.62,plazaDarkStone,24);
cylinder(scene,0,.97,96,.68,.78,.15,plazaLightStone,32);
cylinder(scene,0,1.08,96,.59,.59,.05,plazaWater,32);
const fountainGlow=new THREE.PointLight(0x72c8cb,.5,7);fountainGlow.position.set(0,1.5,96);scene.add(fountainGlow);
// Seating, cafe tables, planters and flowering beds make the square useful as a social hub.
function addPlazaBench(x:number,z:number,rotation=0){
 addPlayerObstacle('مقعد الساحة '+x+' '+z,x,z,1.02,.42);
 const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);
 box(group,0,.52,0,1.9,.16,.52,materials.woodLight);
 box(group,0,.93,-.22,1.9,.72,.14,materials.wood);
 for(const side of [-.7,.7])box(group,side,.25,0,.12,.5,.12,materials.metal);
}
addPlazaBench(-4.6,87.7,0);addPlazaBench(4.6,87.7,0);addPlazaBench(-4.6,104.2,Math.PI);addPlazaBench(4.6,104.2,Math.PI);
function addPlazaTable(x:number,z:number){
 addPlayerObstacle('طاولة الساحة '+x+' '+z,x,z,.62,.62);
 for(let side=0;side<3;side++){const a=side*Math.PI*2/3;addPlayerObstacle('كرسي الساحة '+x+' '+z+' '+side,x+Math.cos(a)*.78,z+Math.sin(a)*.78,.34,.34);}
 cylinder(scene,x,.82,z,.48,.48,.12,materials.woodLight,24);
 cylinder(scene,x,.4,z,.11,.16,.72,materials.metal,16);
 for(let side=0;side<3;side++){const a=side*Math.PI*2/3;box(scene,x+Math.cos(a)*.78,.38,z+Math.sin(a)*.78,.46,.72,.44,materials.wood);}
}
addPlazaTable(8,91.8);addPlazaTable(8,97.2);
for(const x of [-10.8,10.8])for(const z of [88.5,104.8]){
 addPlayerObstacle('حوض زهور الساحة '+x+' '+z,x,z,.72,.72);
 cylinder(scene,x,.23,z,.68,.72,.45,mat('#986d4e'),20);
 cylinder(scene,x,.49,z,.54,.54,.16,plazaLeaf,20);
 for(let i=0;i<6;i++){const leaf=sphere(scene,x+Math.cos(i*Math.PI/3)*.34,.92+(i%2)*.15,z+Math.sin(i*Math.PI/3)*.34,.28,mat(i%2?'#487248':'#6c965b'));leaf.scale.set(.8,1.3,.8);}
}
for(const x of [-9,9])for(const z of [88,99,106]){
 addPlayerObstacle('عمود إنارة الساحة '+x+' '+z,x,z,.15,.15);
 cylinder(scene,x,2.1,z,.055,.065,4.1,materials.metal,12);
 box(scene,x,4.12,z,.62,.07,.08,materials.metal);
 const bulb=sphere(scene,x,3.98,z,.14,mat('#f1c779'));
 const light=new THREE.PointLight(0xffd18b,0,6);light.position.copy(bulb.position);scene.add(light);streetLampLights.push(light);
}

type TrafficCar={group:THREE.Group;direction:number;speed:number;wheels:THREE.Group[];headlights:THREE.PointLight[]};
const neighborhoodTraffic:TrafficCar[]=[];
function createNeighborhoodCar(x:number,z:number,direction:number,paint:string,speed:number){
 const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
 const body=mat(paint,.34,.2),glass=new THREE.MeshStandardMaterial({color:0x71919a,roughness:.2,metalness:.16});
 box(group,0,.56,0,1.9,.62,3.6,body);
 box(group,0,1.08,-.1,1.55,.58,1.9,glass);
 box(group,0,.91,1.82,1.55,.16,.08,mat('#b8a98d'),false);
 const wheels:THREE.Group[]=[];
 for(const side of [-1,1])for(const wz of [-1.12,1.12]){
  const wheel=new THREE.Group();wheel.position.set(side*.98,.34,wz);group.add(wheel);
  const tire=cylinder(wheel,0,0,0,.29,.29,.17,materials.black,16);tire.rotation.z=Math.PI/2;
  const hub=cylinder(wheel,0,0,0,.13,.13,.18,materials.metal,12);hub.rotation.z=Math.PI/2;wheels.push(wheel);
 }
 const headlights:THREE.PointLight[]=[];
 for(const side of [-1,1]){
  const lamp=sphere(group,side*.58,.83,direction>0?1.84:-1.84,.09,mat('#ffe1a1'));
  const light=new THREE.PointLight(0xffd99a,0,7);light.position.copy(lamp.position);group.add(light);headlights.push(light);
  box(group,side*.58,.75,direction>0?-1.84:1.84,.16,.12,.06,mat('#c44b3e'),false);
 }
 neighborhoodTraffic.push({group,direction,speed,wheels,headlights});
}
createNeighborhoodCar(-2.75,21,1,'#4a7774',4.25);
createNeighborhoodCar(2.75,75,-1,'#9b5540',4.7);


// Bespoke Three.js delivery motorcycle, branded insulated box, rider and doorstep recipient.
const courierMat=mat('#173e32',.3,.32),courierMetal=mat('#aab4b7',.24,.82),courierTire=mat('#17191b',.94),courierCloth=mat('#244b3d',.78),courierHelmetMat=mat('#e8e3d5',.28,.22),courierVisorMat=mat('#263d48',.16,.4),courierRedMat=mat('#bd3930',.32,.15),courierGlowMat=new THREE.MeshStandardMaterial({color:0xffe8b2,emissive:0xffb94d,emissiveIntensity:2.2});
const courierBike=new THREE.Group();courierBike.visible=false;scene.add(courierBike);
const courierWheels:THREE.Group[]=[];
function courierBar(parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,material:THREE.Material){const d=b.clone().sub(a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),material);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
function courierWheel(z:number){const wheel=new THREE.Group();wheel.position.set(0,.39,z);courierBike.add(wheel);const tire=new THREE.Mesh(new THREE.TorusGeometry(.32,.075,12,32),courierTire);tire.rotation.y=Math.PI/2;tire.castShadow=true;wheel.add(tire);const hub=cylinder(wheel,0,0,0,.105,.105,.17,courierMetal,20);hub.rotation.z=Math.PI/2;for(let n=0;n<8;n++){const spoke=courierBar(wheel,new THREE.Vector3(0,0,0),new THREE.Vector3(0,Math.cos(n*Math.PI/4)*.27,Math.sin(n*Math.PI/4)*.27),.012,courierMetal);spoke.position.x=0;}courierWheels.push(wheel);}
courierWheel(-.82);courierWheel(.91);
courierBar(courierBike,new THREE.Vector3(0,.53,-.8),new THREE.Vector3(0,1.0,-.1),.055,courierMetal);
courierBar(courierBike,new THREE.Vector3(0,.53,.9),new THREE.Vector3(0,1.15,.52),.05,courierMetal);
courierBar(courierBike,new THREE.Vector3(0,1.02,-.12),new THREE.Vector3(0,.76,.5),.065,courierMat);
courierBar(courierBike,new THREE.Vector3(0,.77,.48),new THREE.Vector3(0,.58,-.68),.07,courierMat);
const courierEngine=cylinder(courierBike,0,.62,-.12,.3,.34,.42,mat('#4c5556',.42,.72),16);courierEngine.rotation.z=Math.PI/2;
const courierTank=sphere(courierBike,0,1.04,-.12,.34,courierMat);courierTank.scale.set(.72,.72,1.05);
box(courierBike,0,1.05,-.55,.48,.17,.74,mat('#252a2b',.72));
box(courierBike,0,.78,-.78,.48,.34,.3,courierRedMat);
const courierFender=new THREE.Mesh(new THREE.TorusGeometry(.36,.045,8,24,Math.PI),courierMat);courierFender.rotation.set(Math.PI/2,0,Math.PI);courierFender.position.set(0,.42,.91);courierBike.add(courierFender);
const courierHeadlight=sphere(courierBike,0,1.22,.66,.17,courierGlowMat),courierHeadGlow=new THREE.PointLight(0xffd58a,1.5,5);courierHeadGlow.position.copy(courierHeadlight.position);courierBike.add(courierHeadGlow);
box(courierBike,0,1.05,-1,.24,.12,.08,courierRedMat);box(courierBike,0,1.18,.52,.82,.055,.08,courierMetal);
const courierBox=new THREE.Group();courierBox.position.set(0,1.48,-.72);courierBike.add(courierBox);
box(courierBox,0,.12,0,.9,.72,.76,courierMat);box(courierBox,0,.49,0,.94,.09,.8,courierMetal);
for(const x of [-.43,.43])box(courierBox,x,.12,0,.035,.65,.79,courierMetal,false);
const courierLogoCanvas=document.createElement('canvas');courierLogoCanvas.width=512;courierLogoCanvas.height=256;const courierLogoCtx=courierLogoCanvas.getContext('2d')!;const courierLogoTexture=new THREE.CanvasTexture(courierLogoCanvas);courierLogoTexture.colorSpace=THREE.SRGBColorSpace;
const courierLogo=new THREE.Mesh(new THREE.PlaneGeometry(.78,.38),new THREE.MeshBasicMaterial({map:courierLogoTexture}));courierLogo.position.set(0,.18,.386);courierBox.add(courierLogo);
const courierCargo=new THREE.Group();courierCargo.position.set(0,.56,0);courierBox.add(courierCargo);box(courierCargo,0,.16,0,.58,.3,.52,mat('#c99d61'));box(courierCargo,0,.32,0,.6,.035,.54,materials.cream);box(courierCargo,0,.16,.264,.16,.28,.018,materials.red,false);courierCargo.visible=false;
const courierRider=new THREE.Group();courierBike.add(courierRider);box(courierRider,0,1.48,-.16,.55,.7,.4,courierCloth);cylinder(courierRider,0,1.91,-.02,.105,.105,.17,mat('#b77d56'),12);sphere(courierRider,0,2.08,.02,.24,mat('#b77d56'));const riderHelmet=sphere(courierRider,0,2.19,.02,.29,courierHelmetMat);riderHelmet.scale.set(1,1.05,1.06);box(courierRider,0,2.15,.255,.36,.14,.055,courierVisorMat);
const riderArms:THREE.Group[]=[];
for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.2,1.17,-.18);courierRider.add(leg);courierBar(leg,new THREE.Vector3(0,0,0),new THREE.Vector3(side*.13,-.34,.25),.105,courierCloth);courierBar(leg,new THREE.Vector3(side*.13,-.34,.25),new THREE.Vector3(side*.13,-.61,.54),.09,mat('#252a2b',.72));box(leg,side*.13,-.62,.58,.2,.12,.34,courierTire);const arm=new THREE.Group();arm.position.set(side*.28,1.7,-.12);courierRider.add(arm);courierBar(arm,new THREE.Vector3(0,0,0),new THREE.Vector3(side*.13,-.2,.32),.095,courierCloth);courierBar(arm,new THREE.Vector3(side*.13,-.2,.32),new THREE.Vector3(side*.16,-.43,.62),.075,courierCloth);sphere(arm,side*.16,-.43,.62,.085,mat('#b77d56'));riderArms.push(arm);}
const courierRecipient=new THREE.Group();courierRecipient.visible=false;scene.add(courierRecipient);
box(courierRecipient,0,.78,0,.48,.72,.28,mat('#d4b98c'));sphere(courierRecipient,0,1.34,0,.22,mat('#bd8159'));const recipientHair=sphere(courierRecipient,0,1.48,-.035,.23,mat('#30241e'));recipientHair.scale.set(1,.48,1);
const recipientArm=new THREE.Group();recipientArm.position.set(.24,1.02,0);courierRecipient.add(recipientArm);courierBar(recipientArm,new THREE.Vector3(0,0,0),new THREE.Vector3(.24,-.18,.26),.07,mat('#d4b98c'));sphere(recipientArm,.24,-.18,.26,.075,mat('#bd8159'));
for(const x of [-.14,.14])box(courierRecipient,x,.25,0,.15,.5,.18,mat('#343b45'));
const courierDropMarker=new THREE.Group();courierDropMarker.visible=false;scene.add(courierDropMarker);const courierArrivalScene=new THREE.Group();courierArrivalScene.visible=false;scene.add(courierArrivalScene);let courierArrivalName='';
const dropRing=new THREE.Mesh(new THREE.TorusGeometry(.72,.045,10,48),mat('#e6bd70',.3,.45));dropRing.rotation.x=Math.PI/2;dropRing.position.y=.05;courierDropMarker.add(dropRing);box(courierDropMarker,0,.025,0,1.45,.05,1.1,mat('#c7b18a'),false);
const dropSignCanvas=document.createElement('canvas');dropSignCanvas.width=512;dropSignCanvas.height=128;const dropSignCtx=dropSignCanvas.getContext('2d')!;dropSignCtx.fillStyle='#214a36';dropSignCtx.fillRect(0,0,512,128);dropSignCtx.fillStyle='#fff0d2';dropSignCtx.font='bold 58px Cairo,sans-serif';dropSignCtx.textAlign='center';dropSignCtx.fillText('بلدية تلمسان',256,86);const dropSignTexture=new THREE.CanvasTexture(dropSignCanvas);dropSignTexture.colorSpace=THREE.SRGBColorSpace;const dropSign=new THREE.Mesh(new THREE.PlaneGeometry(1.65,.42),new THREE.MeshBasicMaterial({map:dropSignTexture}));dropSign.position.set(0,2.1,0);courierDropMarker.add(dropSign);
const courierHandoffPackage=new THREE.Group();courierHandoffPackage.visible=false;scene.add(courierHandoffPackage);box(courierHandoffPackage,0,0,0,.42,.3,.32,mat('#c99d61'));box(courierHandoffPackage,0,.155,0,.45,.025,.35,mat('#f1dfbd'));const handoffLogo=new THREE.Mesh(new THREE.PlaneGeometry(.27,.12),new THREE.MeshBasicMaterial({map:courierLogoTexture}));handoffLogo.position.set(0,.16,.166);courierHandoffPackage.add(handoffLogo);
const courierStart=new THREE.Vector3(0,.12,18.6);
function courierDestination(job:DeliveryJob){const index=Math.max(0,tlemcenMunicipalities.indexOf(job.neighborhood as typeof tlemcenMunicipalities[number]));const column=index%7,row=Math.floor(index/7);return {x:(column-3)*2.05,z:31+row*6};}

function prepareMunicipalityArrival(job:DeliveryJob){
 if(courierArrivalName===job.neighborhood)return;
 courierArrivalName=job.neighborhood;
 while(courierArrivalScene.children.length){const child=courierArrivalScene.children[0];courierArrivalScene.remove(child);child.traverse(object=>{const mesh=object as THREE.Mesh;if(mesh.geometry)mesh.geometry.dispose();if(Array.isArray(mesh.material))mesh.material.forEach(m=>m.dispose());else if(mesh.material)mesh.material.dispose();});}
 const info=municipalityInfo(job.neighborhood),palette=info.zone==='coastal'?{wall:'#d7c8ad',trim:'#f4e8cf',accent:'#287b91',ground:'#c7b58e'}:info.zone==='mountain'?{wall:'#b89a78',trim:'#e8d7b8',accent:'#55734c',ground:'#8d8a68'}:info.zone==='urban'?{wall:'#d2b58d',trim:'#f1dfc1',accent:'#315c49',ground:'#8e8b83'}:{wall:'#d7bd91',trim:'#f4e4c6',accent:'#8b6236',ground:'#b49c70'};
 const ground=new THREE.Mesh(new THREE.BoxGeometry(18,.18,22),mat(palette.ground));ground.position.set(0,-.13,4);ground.receiveShadow=true;courierArrivalScene.add(ground);
 const road=new THREE.Mesh(new THREE.BoxGeometry(6,.04,22),mat('#3c4140'));road.position.set(0,-.025,4);courierArrivalScene.add(road);
 for(const x of [-3.12,3.12]){const line=new THREE.Mesh(new THREE.BoxGeometry(.09,.025,18),mat('#e8dfc9'));line.position.set(x,.012,4);courierArrivalScene.add(line);}
 const pillarMat=mat(palette.accent),trimMat=mat(palette.trim),wallMat=mat(palette.wall);
 for(const x of [-4.25,4.25]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.62,3.15,.7),pillarMat);pillar.position.set(x,1.55,-3.1);pillar.castShadow=true;courierArrivalScene.add(pillar);const cap=new THREE.Mesh(new THREE.BoxGeometry(.9,.22,.92),trimMat);cap.position.set(x,3.18,-3.1);courierArrivalScene.add(cap);}
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(9.1,.48,.85),trimMat);lintel.position.set(0,3.25,-3.1);lintel.castShadow=true;courierArrivalScene.add(lintel);
 const signCanvas=document.createElement('canvas');signCanvas.width=1200;signCanvas.height=300;const ctx=signCanvas.getContext('2d')!;ctx.fillStyle=palette.accent;ctx.fillRect(0,0,1200,300);ctx.strokeStyle='#e7c986';ctx.lineWidth=16;ctx.strokeRect(12,12,1176,276);ctx.fillStyle='#fff4d8';ctx.textAlign='center';ctx.font='bold 82px Cairo,sans-serif';ctx.fillText('بلدية '+info.name+' ترحب بكم',600,142,1100);ctx.font='bold 38px Cairo,sans-serif';ctx.fillStyle='#f1dba9';ctx.fillText('ولاية تلمسان · '+info.feature,600,218,1100);
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(8.2,2.05),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));sign.position.set(0,3.25,-2.64);courierArrivalScene.add(sign);
 for(const side of [-1,1]){const building=new THREE.Mesh(new THREE.BoxGeometry(4.2,2.8,3.1),wallMat);building.position.set(side*6.1,1.3,5.5);building.castShadow=true;building.receiveShadow=true;courierArrivalScene.add(building);const roof=new THREE.Mesh(new THREE.BoxGeometry(4.45,.22,3.35),trimMat);roof.position.set(side*6.1,2.82,5.5);courierArrivalScene.add(roof);for(const wx of [-.95,.95]){const window=new THREE.Mesh(new THREE.BoxGeometry(.72,.9,.08),mat('#83a9ad',.25,.1));window.position.set(side*6.1+wx,1.75,3.91);courierArrivalScene.add(window);}}
 if(info.zone==='coastal'){const sea=new THREE.Mesh(new THREE.BoxGeometry(18,.08,3.5),mat('#397f91',.35,.15));sea.position.set(0,.02,11);courierArrivalScene.add(sea);for(const x of [-7.6,7.6]){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.19,2.6,8),mat('#765438'));trunk.position.set(x,1.2,1);courierArrivalScene.add(trunk);for(let k=0;k<5;k++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.18,2.3,5),mat('#47764a'));leaf.position.set(x+Math.cos(k*1.25)*.65,2.5,1+Math.sin(k*1.25)*.65);leaf.rotation.z=Math.cos(k*1.25)*.7;leaf.rotation.x=Math.sin(k*1.25)*.7;courierArrivalScene.add(leaf);}}}
 else if(info.zone==='mountain'){for(const x of [-7,7]){const hill=new THREE.Mesh(new THREE.ConeGeometry(4.2,7,5),mat('#64734f'));hill.position.set(x,2.6,10);courierArrivalScene.add(hill);for(let k=0;k<3;k++){const tree=new THREE.Mesh(new THREE.ConeGeometry(.55,2.1,7),mat('#31583e'));tree.position.set(x+(k-1)*1.15,1,6+k*2);courierArrivalScene.add(tree);}}}
 else if(info.zone==='urban'){for(const x of [-7.2,7.2]){const lamp=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,3.6,8),mat('#454a48'));pole.position.y=1.8;lamp.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(.8,.07,.07),mat('#454a48'));arm.position.set(.32,3.45,0);lamp.add(arm);const light=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),new THREE.MeshBasicMaterial({color:'#ffe2a0'}));light.position.set(.68,3.4,0);lamp.add(light);lamp.position.set(x,0,1);courierArrivalScene.add(lamp);}}
 else{for(const x of [-7,7]){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,1.8,8),mat('#765438'));trunk.position.set(x,.85,2);courierArrivalScene.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.05,12,10),mat('#557447'));crown.position.set(x,2.05,2);crown.scale.set(1.25,.85,1);courierArrivalScene.add(crown);}}
 const destination=courierDestination(job);courierArrivalScene.position.set(destination.x,0,destination.z);courierArrivalScene.visible=false;
 dropSignCtx.clearRect(0,0,512,128);dropSignCtx.fillStyle=palette.accent;dropSignCtx.fillRect(0,0,512,128);dropSignCtx.fillStyle='#fff0d2';dropSignCtx.font='bold 42px Cairo,sans-serif';dropSignCtx.textAlign='center';dropSignCtx.fillText(info.name,256,83,480);dropSignTexture.needsUpdate=true;
}
function courierPathPoint(job:DeliveryJob,progress:number){const dest=courierDestination(job),p0=courierStart,p1=new THREE.Vector3(dest.x*.22,.12,25),p2=new THREE.Vector3(dest.x*.95,.12,dest.z-7),p3=new THREE.Vector3(dest.x,.12,dest.z);const q=1-progress;return new THREE.Vector3().copy(p0).multiplyScalar(q*q*q).addScaledVector(p1,3*q*q*progress).addScaledVector(p2,3*q*progress*progress).addScaledVector(p3,progress*progress*progress);}
let courierHandoffTime=0,courierHandoffElapsed=0;
function updateCourierVisual(dt:number){const job=delivery.active;if(!job){courierCargo.visible=false;courierBike.visible=false;courierRecipient.visible=false;courierHandoffPackage.visible=false;courierDropMarker.visible=false;courierArrivalScene.visible=false;return;}courierCargo.visible=true;prepareMunicipalityArrival(job);const dest=courierDestination(job);courierDropMarker.position.set(dest.x,0,dest.z);courierRecipient.position.set(dest.x,0,dest.z+.25);courierHandoffPackage.position.set(dest.x+.25,1,dest.z+.15);if(delivery.timeLeft>0){courierArrivalScene.visible=false;const duration=Math.max(1,delivery.tripDuration||delivery.timeLeft),progress=THREE.MathUtils.clamp(1-delivery.timeLeft/duration,0,1),point=courierPathPoint(job,progress),ahead=courierPathPoint(job,Math.min(1,progress+.012));courierBike.visible=true;courierRecipient.visible=false;courierHandoffPackage.visible=false;courierDropMarker.visible=false;courierBike.position.copy(point);const tangent=ahead.sub(point).normalize();courierBike.rotation.y=Math.atan2(tangent.x,tangent.z);courierWheels.forEach(w=>w.rotation.x-=dt*13);courierRider.rotation.x=-.02+Math.sin(clock.elapsedTime*5)*.012;riderArms.forEach((arm,i)=>arm.rotation.z=(i===0?1:-1)*.035);courierHeadGlow.intensity=1.2+Math.sin(clock.elapsedTime*8)*.2;return;}courierBike.visible=false;courierDropMarker.visible=true;courierArrivalScene.visible=true;courierRecipient.visible=true;courierHandoffPackage.visible=true;courierHandoffElapsed+=dt;const p=THREE.MathUtils.clamp(courierHandoffElapsed/3.2,0,1);recipientArm.rotation.x=-.35+Math.sin(p*Math.PI)*.8;recipientArm.rotation.z=-.45;courierHandoffPackage.position.y=1+Math.sin(p*Math.PI)*.22;courierHandoffPackage.scale.setScalar(.75+.25*Math.sin(p*Math.PI));dropRing.scale.setScalar(1+Math.sin(clock.elapsedTime*4)*.08);}
function refreshCourierBrand(){courierLogoCtx.clearRect(0,0,512,256);courierLogoCtx.fillStyle='#173d30';courierLogoCtx.fillRect(0,0,512,256);courierLogoCtx.strokeStyle='#dfbd78';courierLogoCtx.lineWidth=12;courierLogoCtx.strokeRect(8,8,496,240);courierLogoCtx.fillStyle='#fff0ce';courierLogoCtx.textAlign='center';courierLogoCtx.font='bold 55px Cairo,sans-serif';courierLogoCtx.fillText(brand.name,256,112,460);courierLogoCtx.font='bold 28px Cairo,sans-serif';courierLogoCtx.fillStyle='#e9ca8d';courierLogoCtx.fillText('توصيل سريع · تلمسان',256,174,460);courierLogoTexture.needsUpdate=true;}


// Second branch storefront: a separate, recognizable shop the player can visit.
const branchStore=new THREE.Group();branchStore.position.set(8.15,0,30.5);scene.add(branchStore);
const branchWall=mat('#c9a77e'),branchTrim=mat('#f1dfbd'),branchGlass=new THREE.MeshStandardMaterial({color:0x91b4b6,roughness:.22,metalness:.12,transparent:true,opacity:.72});
box(branchStore,0,1.55,-2.25,5.25,3.1,.2,branchWall);
box(branchStore,-2.55,1.55,0,.18,3.1,4.7,branchWall);
box(branchStore,2.55,1.55,0,.18,3.1,4.7,branchWall);
box(branchStore,0,3.18,0,5.55,.24,5.05,branchTrim);
box(branchStore,-1.35,.95,2.18,2.55,1.9,.18,branchGlass);
box(branchStore,1.35,.95,2.18,2.55,1.9,.18,branchGlass);
box(branchStore,0,2.95,2.35,5.7,.3,1.0,materials.red);
box(branchStore,0,.58,-.7,3.5,1.15,.8,materials.wood);
for(let i=0;i<5;i++){
 const shelf=box(branchStore,-1.7+i*.85,1.15,-1.7,.58,.12,.45,materials.woodLight);
 for(let j=0;j<3;j++)cylinder(branchStore,-1.7+i*.85,.98+j*.12,-1.7,.09,.09,.1,[materials.tomato,materials.green,materials.cream][j],10);
}
const branchDoorLeft=new THREE.Group();branchDoorLeft.position.set(-.52,0,2.4);branchStore.add(branchDoorLeft);
const branchDoorRight=new THREE.Group();branchDoorRight.position.set(.52,0,2.4);branchStore.add(branchDoorRight);
for(const door of [branchDoorLeft,branchDoorRight]){
 box(door,0,1.05,0,.98,2.1,.12,materials.wood);
 box(door,0,1.48,.08,.72,.72,.035,branchGlass);
 cylinder(door,.35,.95,.12,.035,.035,.07,materials.gold,10);
}
const branchSignCanvas=document.createElement('canvas');branchSignCanvas.width=640;branchSignCanvas.height=150;
const branchSignCtx=branchSignCanvas.getContext('2d')!;
branchSignCtx.fillStyle='#263c2b';branchSignCtx.fillRect(0,0,640,150);
branchSignCtx.fillStyle='#ffebc4';branchSignCtx.font='bold 58px Cairo,sans-serif';branchSignCtx.textAlign='center';branchSignCtx.fillText('فرع المحاجب 02',320,98);
const branchSignTexture=new THREE.CanvasTexture(branchSignCanvas);branchSignTexture.colorSpace=THREE.SRGBColorSpace;
const branchSign=new THREE.Mesh(new THREE.PlaneGeometry(4.5,.92),new THREE.MeshBasicMaterial({map:branchSignTexture}));
branchSign.position.set(0,3.62,2.92);branchStore.add(branchSign);
const branchStatusLamp=sphere(branchStore,2.05,2.68,2.88,.12,mat('#c85b43'));
const branchLocation=new THREE.Vector3(8.15,0,34.15);
branchDoorLeft.name='branch-door-left';branchDoorRight.name='branch-door-right';branchSign.name='branch-sign';branchStatusLamp.name='branch-lamp';
type BranchWorld={id:number;group:THREE.Group;left:THREE.Group;right:THREE.Group;sign:THREE.Mesh;signContext:CanvasRenderingContext2D;signTexture:THREE.CanvasTexture;lamp:THREE.Mesh;location:THREE.Vector3};
const branchWorlds:BranchWorld[]=[{id:2,group:branchStore,left:branchDoorLeft,right:branchDoorRight,sign:branchSign,signContext:branchSignCtx,signTexture:branchSignTexture,lamp:branchStatusLamp,location:branchLocation}];
function addBranchWorld(id:number,x:number,z:number,name:string){
 const group=branchStore.clone(true);group.position.set(x,0,z);scene.add(group);
 const left=group.getObjectByName('branch-door-left') as THREE.Group;
 const right=group.getObjectByName('branch-door-right') as THREE.Group;
 const sign=group.getObjectByName('branch-sign') as THREE.Mesh;
 const lamp=group.getObjectByName('branch-lamp') as THREE.Mesh;
 const signMaterial=(sign.material as THREE.MeshBasicMaterial).clone();
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=150;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#263c2b';ctx.fillRect(0,0,640,150);ctx.fillStyle='#ffebc4';ctx.font='bold 58px Cairo,sans-serif';ctx.textAlign='center';ctx.fillText(name,320,98);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;signMaterial.map=texture;signMaterial.needsUpdate=true;sign.material=signMaterial;
 lamp.material=(lamp.material as THREE.Material).clone();
 const world={id,group,left,right,sign,signContext:ctx,signTexture:texture,lamp,location:new THREE.Vector3(x,0,z+3.65)};
 branchWorlds.push(world);
}
addBranchWorld(3,8.15,50.5,'فرع المنصورة 03');
addBranchWorld(4,-8.15,65.5,'فرع إمامة 04');


const entranceDoor=new THREE.Group();scene.add(entranceDoor);
const doorLeft=new THREE.Group();doorLeft.position.set(-1.55,0,10.72);entranceDoor.add(doorLeft);
const doorRight=new THREE.Group();doorRight.position.set(1.55,0,10.72);entranceDoor.add(doorRight);
for(const panel of [doorLeft,doorRight]){
 box(panel,0,1.9,0,1.52,3.75,.16,materials.wood);
 box(panel,0,2.85,.1,1.22,1.35,.05,materials.woodLight);
 box(panel,0,1.05,.1,1.22,1.15,.05,materials.woodLight);
 cylinder(panel,.58,1.85,.18,.055,.055,.09,materials.gold,12);
}
const entranceSignCanvas=document.createElement('canvas');entranceSignCanvas.width=512;entranceSignCanvas.height=128;
const entranceCtx=entranceSignCanvas.getContext('2d')!;
entranceCtx.fillStyle='#3b2416';entranceCtx.fillRect(0,0,512,128);
entranceCtx.fillStyle='#ffe0a0';entranceCtx.font='bold 54px Cairo,sans-serif';entranceCtx.textAlign='center';entranceCtx.fillText('محل المحاجب',256,58);entranceCtx.font='bold 25px Cairo,sans-serif';entranceCtx.fillText('المدخل والخروج من هنا  ↔',256,105);
const entranceSignTexture=new THREE.CanvasTexture(entranceSignCanvas);entranceSignTexture.colorSpace=THREE.SRGBColorSpace;
const entranceSign=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.8),new THREE.MeshBasicMaterial({map:entranceSignTexture}));
entranceSign.position.set(0,3.45,10.48);scene.add(entranceSign);

// Lamps
for(const x of [-5,0,5]){
  cylinder(scene,x,3.95,-5.7,.12,.12,.08,materials.gold);
  const lamp=new THREE.PointLight(0xffd39a,18,8);lamp.position.set(x,3.65,-4.8);scene.add(lamp);
}

// Shelves, sacks and props
for(let i=0;i<4;i++){
  box(scene,6.8,.8,-4.8+i*.85, .6,.9,.6,materials.wood);
  cylinder(scene,6.8,1.32,-4.8+i*.85,.22,.25,.2,materials.cream);
}
box(scene,5.9,.08,-1.0,.1,.1,8,materials.wood,false);

// Player model
const player=new THREE.Group();scene.add(player);player.position.set(0,0,13.0);player.rotation.y=Math.PI;
// Keep the entry corridor clear of both the service counter and the chef's side tool rack.
// The old x=-4.4 corridor grazed the tool-rack collision box and could stop the automatic walk.
// Finish clearly behind the split counter, not on its narrow front clearance line.
const shopEntryTarget=new THREE.Vector3(1.45,0,-4.75);
const shopEntryRoute=[new THREE.Vector3(0,0,8.7),new THREE.Vector3(-3.8,0,8.7),new THREE.Vector3(-3.8,0,-4.75),shopEntryTarget];
let shopEntryWaypointIndex=0;
let enteringShop=false,doorOpen=0;
const playerBody=new THREE.Group();player.add(playerBody);
const torso= new THREE.Mesh(new THREE.CapsuleGeometry(.32,.55,5,10),materials.shirt);
torso.position.y=1.18;torso.castShadow=true;playerBody.add(torso);
const head=sphere(playerBody,0,1.95,0,.25,materials.skin);
const hair=sphere(playerBody,0,2.1,-.025,.255,materials.dark);hair.scale.set(1,.48,1);
const apron=box(playerBody,0,1.18,.27,.48,.65,.07,materials.cream);
const legs:THREE.Group[]=[];
for(const x of [-.16,.16]){
 const leg=new THREE.Group();leg.position.set(x,.72,0);playerBody.add(leg);
 box(leg,0,-.25,0,.17,.55,.19,materials.pants);
 box(leg,0,-.55,.06,.2,.12,.32,materials.black);
 legs.push(leg);
}
const arms:THREE.Group[]=[];
for(const x of [-.42,.42]){
 const arm=new THREE.Group();arm.position.set(x,1.48,0);playerBody.add(arm);
 const a=cylinder(arm,0,-.25,0,.095,.11,.5,materials.skin,12);a.rotation.z=x<0?-.18:.18;
 sphere(arm,0,-.51,.015,.105,materials.skin);
 arms.push(arm);
}
servingCutter.position.set(0,-.48,.13);arms[1].add(servingCutter);

// Customer builder
type CustomerLook={skin:THREE.Material;hair:THREE.Material;shirt:THREE.Material;pants:THREE.Material;height:number;hat:boolean;beard:boolean};
const customerLooks:CustomerLook[]=[
 {skin:mat('#b9784f'),hair:mat('#211a17'),shirt:mat('#8d4638'),pants:mat('#303744'),height:1,hat:false,beard:true},
 {skin:mat('#d69a70'),hair:mat('#30231c'),shirt:mat('#426c50'),pants:mat('#343b48'),height:.94,hat:true,beard:false},
 {skin:mat('#9b6042'),hair:mat('#181818'),shirt:mat('#66558b'),pants:mat('#282d35'),height:1.06,hat:false,beard:true},
 {skin:mat('#c88962'),hair:mat('#77716b'),shirt:mat('#b17a32'),pants:mat('#3e4c55'),height:.91,hat:true,beard:true},
 {skin:mat('#e0ad83'),hair:mat('#4a3025'),shirt:mat('#31566a'),pants:mat('#252d38'),height:.98,hat:false,beard:false},
 {skin:mat('#a86e50'),hair:mat('#24201e'),shirt:mat('#a73c2c'),pants:mat('#343434'),height:1.03,hat:false,beard:false}
];
function makeCustomer(look:CustomerLook) {
 const {shirt,pants,skin,hair:hairMaterial,height,hat,beard}=look;
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.5,5,10),shirt);body.position.y=1.05;body.castShadow=true;g.add(body);
 const head=sphere(g,0,1.78,0,.23,skin);
 const hair=sphere(g,0,1.91,-.015,.235,hairMaterial);hair.scale.y=.45;
 const face=new THREE.Group();face.position.set(0,1.78,.205);g.add(face);
 const eyeWhite=mat('#fff4e8'),eyeDark=mat('#211a18'),browMat=hairMaterial,mouthMat=mat('#6e302c');
 const eyes:THREE.Mesh[]=[];
 for(const x of[-.078,.078]){const eye=sphere(face,x,.018,0,.034,eyeWhite);eye.scale.set(.82,1.12,.42);eyes.push(eye);sphere(face,x,.018,.012,.014,eyeDark).scale.set(.9,1,.5);const brow=box(face,x,.075,-.004,.065,.014,.018,browMat);brow.rotation.z=x<0?-.12:.12;}
 const mouth=new THREE.Mesh(new THREE.BoxGeometry(.09,.014,.018),mouthMat);mouth.position.set(0,-.075,.012);face.add(mouth);
 const cheeks:THREE.Mesh[]=[];for(const x of[-.125,.125]){const cheek=sphere(face,x,-.045,.002,.032,mat('#c97869'));cheek.scale.set(1,.55,.25);cheek.visible=false;cheeks.push(cheek);}
 g.userData.customerFace=face;g.userData.customerEyes=eyes;g.userData.customerMouth=mouth;g.userData.customerCheeks=cheeks;
 if(hat){cylinder(g,0,2.02,0,.245,.245,.09,mat('#3c3028'));sphere(g,0,2.08,-.01,.19,mat('#5b4635')).scale.set(1,.42,1);}
 if(beard){const beardMesh=sphere(g,0,1.63,.105,.14,hairMaterial);beardMesh.scale.set(.82,.62,.48);}
 g.userData.customerBody=body;g.userData.customerHead=head;g.userData.customerHair=hair;
 const legs:THREE.Group[]=[];
 for(const x of[-.13,.13]){
  const leg=new THREE.Group();leg.position.set(x,.7,0);g.add(leg);
  box(leg,0,-.2,0,.14,.46,.16,pants);box(leg,0,-.44,.045,.17,.1,.25,materials.black);legs.push(leg);
 }
 const arms:THREE.Group[]=[];
 for(const x of[-.32,.32]){
  const arm=new THREE.Group();arm.position.set(x,1.42,0);g.add(arm);
  const sleeve=cylinder(arm,0,-.2,0,.085,.095,.38,shirt,12);sleeve.rotation.z=x<0?-.12:.12;
  sphere(arm,0,-.42,0,.085,materials.skin);arms.push(arm);
 }
 g.userData.walkLegs=legs;g.userData.walkArms=arms;
 return g;
}
function setCustomerGesture(customer:Customer,gesture:'greet'|'order'|'pay'|'thanks'|'happy'|'neutral'|'angry'){
 customer.group.userData.gesture=gesture;
 customer.group.userData.gestureAt=clock.elapsedTime;
}
function animateCustomerGesture(customer:Customer,dt:number){
 const arms=customer.group.userData.walkArms as THREE.Group[];
 const gesture=customer.group.userData.gesture as string|undefined;
 const elapsed=clock.elapsedTime-(customer.group.userData.gestureAt as number||0);
 const wave=Math.sin(clock.elapsedTime*8)*.22;
 let left=0,right=0;
 if(gesture==='greet'){right=-1.9+wave;}
 else if(gesture==='order'){right=-.85;left=-.18;}
 else if(gesture==='pay'){right=-1.35;left=-.25;}
 else if(gesture==='thanks'){right=-1.8+wave;left=-.35;}
  else if(gesture==='happy'){right=-2.65+wave;left=-2.45-wave;}
  else if(gesture==='neutral'){right=-.65+wave*.25;left=-.65-wave*.25;}
  else if(gesture==='angry'){right=-.25+Math.sin(clock.elapsedTime*17)*.32;left=-.25-Math.sin(clock.elapsedTime*17)*.32;}
 arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,left,10,dt);
 arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,right,10,dt);
 const head=customer.group.userData.customerHead as THREE.Mesh;
 const body=customer.group.userData.customerBody as THREE.Mesh;
 const idle=gesture===undefined||gesture==='neutral';
 const breath=1+Math.sin(clock.elapsedTime*2.1+(customer.group.position.x*.7))*0.012;
 body.scale.y=THREE.MathUtils.damp(body.scale.y,breath,4,dt);
 head.rotation.x=gesture==='order'?Math.sin(clock.elapsedTime*2)*.05:gesture==='angry'?Math.sin(clock.elapsedTime*15)*.12:gesture==='happy'?-0.12+Math.sin(elapsed*7)*.035:Math.sin(elapsed*(idle?1.35:5))*(idle?.012:.025);
 head.rotation.z=THREE.MathUtils.damp(head.rotation.z,idle?Math.sin(clock.elapsedTime*.8+customer.group.position.z)*.025:0,3,dt);
  const eyes=customer.group.userData.customerEyes as THREE.Mesh[];const mouth=customer.group.userData.customerMouth as THREE.Mesh;const cheeks=customer.group.userData.customerCheeks as THREE.Mesh[];
  const happy=gesture==='happy'||gesture==='thanks',angry=gesture==='angry';
  eyes.forEach(eye=>{eye.scale.y=happy?1.25:angry?.72:gesture==='neutral'?.95:1.12;});
  mouth.scale.y=happy?2.7:angry?1.5:gesture==='neutral'?.7:1;mouth.scale.x=happy?1.28:angry?.82:1;
  cheeks.forEach(cheek=>cheek.visible=happy);mouth.position.y=happy?-.078:angry?-.09:-.075;
}
function poseCustomer(group:THREE.Group,seated:boolean){
 const body=group.userData.customerBody as THREE.Mesh;
 const head=group.userData.customerHead as THREE.Mesh;
 const hair=group.userData.customerHair as THREE.Mesh;
 body.position.y=seated?.82:1.05;head.position.y=seated?1.55:1.78;hair.position.y=seated?1.68:1.91;
 const legs=group.userData.walkLegs as THREE.Group[];
 const arms=group.userData.walkArms as THREE.Group[];
 legs.forEach((leg,i)=>{leg.rotation.x=seated?-.95:0;leg.rotation.z=0;});
 arms.forEach((arm,i)=>{arm.rotation.x=seated?-.28:0;});
 group.position.y=seated?.48:0;
 group.userData.isSeated=seated;
}
// Separate queue and dine-in areas.
const waitingSeats=[new THREE.Vector3(-8.3,0,1.25),new THREE.Vector3(-8.3,0,3.25),new THREE.Vector3(-8.3,0,5.25)];
const diningSeats=[new THREE.Vector3(6.45,0,.72),new THREE.Vector3(6.45,0,2.92),new THREE.Vector3(9.35,0,.72),new THREE.Vector3(9.35,0,2.92)];
const diningSet=new THREE.Group();scene.add(diningSet);
// Purchasable fixtures appear in the 3D shop after purchase.
const shopFurniture=new Map<string,THREE.Group>();
function registerFixture(id:string,g:THREE.Group){g.visible=false;scene.add(g);shopFurniture.set(id,g);}
const fridgeFixture=new THREE.Group();box(fridgeFixture,0,.95,0,1.05,1.9,.82,mat('#d7e1df',.3,.18));box(fridgeFixture,0,.95,.425,.88,1.68,.035,mat('#a9c5c7',.24,.12));box(fridgeFixture,.34,1,.455,.045,.62,.035,materials.metal);registerFixture('fridge',fridgeFixture);fridgeFixture.position.set(-9.7,0,-6.8);
const acFixture=new THREE.Group();box(acFixture,0,0,0,2.25,.48,.55,mat('#eee9dd',.32,.12));box(acFixture,0,-.17,.285,1.75,.08,.035,mat('#8da4a2',.35,.1));registerFixture('ac',acFixture);acFixture.position.set(0,3.35,-10.48);
const signFixture=new THREE.Group();box(signFixture,0,0,0,3.6,.78,.12,materials.dark);box(signFixture,0,0,.075,3.35,.59,.025,materials.red,false);registerFixture('sign',signFixture);signFixture.position.set(0,3.25,-10.42);
const extraTables=new THREE.Group();for(const [x,z] of [[-5.7,1.5],[-5.7,4.1]] as [number,number][]){box(extraTables,x,.78,z,1.55,.14,1.18,materials.woodLight);for(const lx of[-.58,.58])for(const lz of[-.42,.42])box(extraTables,x+lx,.38,z+lz,.09,.76,.09,materials.wood);}registerFixture('tables',extraTables);
for(const x of[6.45,9.35]){box(diningSet,x,.78,1.82,1.65,.14,1.25,materials.woodLight);for(const lx of[-.62,.62])for(const z of[1.34,2.30])box(diningSet,x+lx,.38,z,.11,.76,.11,materials.wood);box(diningSet,x,.86,1.82,1.18,.025,.12,materials.red,false);cylinder(diningSet,x,.91,1.82,.22,.22,.045,materials.cream,20);}
function addDiningChair(parent:THREE.Object3D,x:number,z:number,rot:number){const chair=new THREE.Group();chair.position.set(x,0,z);chair.rotation.y=rot;parent.add(chair);box(chair,0,.48,0,.72,.12,.7,materials.woodLight);box(chair,0,.95,-.29,.72,.82,.12,materials.wood);for(const lx of[-.28,.28])for(const lz of[-.25,.25])box(chair,lx,.23,lz,.09,.46,.09,materials.wood);}
for(const x of[6.45,9.35]){addDiningChair(diningSet,x,.55,0);addDiningChair(diningSet,x,3.08,Math.PI);}
// Matching collision segments leave a 1.8m central passage into the kitchen.
addPlayerObstacle('طاولة الخدمة اليسرى',-2.0,-3.1,2.8,.57);
addPlayerObstacle('طاولة الخدمة اليمنى',3.5,-3.1,.9,.57);
// Match the collision footprint to the actual tajine table; the previous oversized box
// overlapped the clear approach lane and trapped the player before the kitchen.
addPlayerObstacle('طاولة الطاجين',3.4,-4.8,1.12,.62);
// Keep the prep table solid, but use its real footprint so it does not seal the only aisle into the cooking station.
addPlayerObstacle('طاولة تحضير المكونات',4.35,-4.15,1.02,.56);
addPlayerObstacle('موقد الطهي',3.4,-6.05,1.2,.42);
addPlayerObstacle('حوض التحضير الخلفي',4.9,-6.35,.78,.42);
addPlayerObstacle('رف أدوات الطاهي',-4.95,-5.65,.52,.42);
addPlayerObstacle('رف التخزين الجانبي',5.9,-1,.15,4.02);
for(let i=0;i<4;i++)addPlayerObstacle('رف الأكياس '+i,6.8,-4.8+i*.85,.38,.38);
for(const x of [6.45,9.35]){
 addPlayerObstacle('طاولة الجلوس '+x,x,1.82,1.02,.82);
 addPlayerObstacle('كرسي أمامي '+x,x,.55,.48,.46);
 addPlayerObstacle('كرسي خلفي '+x,x,3.08,.48,.46);
}
box(scene,-8.65,.48,3.25,1.0,.16,4.9,materials.woodLight);box(scene,-8.65,.91,3.25,1.0,.72,.12,materials.wood);
for(const z of[1.1,2.55,3.95,5.35])for(const x of[-9.02,-8.28])box(scene,x,.23,z,.09,.46,.09,materials.wood);
addPlayerObstacle('مقعد انتظار الزبائن',-8.65,3.25,.58,2.55);
box(scene,10.55,1.18,-5.15,1.15,2.36,1.35,materials.cream);box(scene,9.955,1.18,-5.15,.055,2.16,1.12,mat('#9bc8c8',.22,.12));box(scene,9.91,1.18,-5.15,.035,2.12,.055,materials.metal);
for(const y of[.48,.98,1.48,1.92])box(scene,9.91,y,-5.15,.045,.045,1.0,materials.metal,false);
addPlayerObstacle('خزانة العرض',10.55,-5.15,.66,.78);
for(const [x,z] of[[-10.1,-8.7],[10.1,7.2]] as [number,number][]) {cylinder(scene,x,.25,z,.34,.4,.5,materials.red);const leaves=mat('#527b43');for(let i=0;i<5;i++){const leaf=sphere(scene,x+Math.cos(i*Math.PI*2/5)*.2,.85+(i%2)*.12,z+Math.sin(i*Math.PI*2/5)*.2,.22,leaves);leaf.scale.set(.55,1.5,.55);}}
addPlayerObstacle('مطبخ العامل المستقل',-7.25,-6.15,1.92,1.02);
addPlayerObstacle('طاولة تجهيز العامل',-7.25,-4.85,1.48,.42);
addPlayerObstacle('رف مخزون العامل',-9.45,-5.25,.42,1.25);
addPlayerObstacle('طاولة الاستراحة',7.1,7.65,.62,.58);
addPlayerObstacle('مقعد الاستراحة',8.45,7.8,1.08,.52);
addPlayerObstacle('نبات الاستراحة 1',-10.1,-8.7,.46,.46);
addPlayerObstacle('نبات الاستراحة 2',10.1,7.2,.46,.46);
addPlayerObstacle('الثلاجة',-9.7,-6.8,.58,.48,()=>fridgeFixture.visible);
addPlayerObstacle('طاولة تطوير 1',-5.7,1.5,.84,.66,()=>extraTables.visible);
addPlayerObstacle('طاولة تطوير 2',-5.7,4.1,.84,.66,()=>extraTables.visible);
type SpeechBubble={sprite:THREE.Sprite;canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;texture:THREE.CanvasTexture;expiresAt:number};
const speechBubbles:SpeechBubble[]=[];
type CustomerKind='student'|'worker'|'family'|'negotiator'|'neighbor';
type Customer={group:THREE.Group; state:'arriving'|'waiting'|'dining'|'leaving'; target:THREE.Vector3; patience:number; patienceMax:number; patienceStage:0|1|2; queueLineShown:boolean; serviceStartedAt:number; color:number; order:OrderLine[]; bubble:SpeechBubble;seatSlot:number;diningUntil:number;suggestion:ProductId|null;personality:'calm'|'energetic'|'impatient'|'friendly';kind:CustomerKind;walkSpeed:number;customerName:string;returning:boolean;previousVisits:number;prestigeGuest?:boolean;prestigeTitle?:string};
function createSpeechBubble(parent:THREE.Group):SpeechBubble{
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const ctx=canvas.getContext('2d')!;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
 sprite.position.set(0,2.65,0);sprite.scale.set(2.45,.92,1);sprite.visible=false;parent.add(sprite);
 const bubble={sprite,canvas,ctx,texture,expiresAt:0};
 speechBubbles.push(bubble);return bubble;
}
function drawSpeechBubble(bubble:SpeechBubble,message:string){
 const {ctx,canvas,texture}=bubble;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='rgba(255,248,232,.97)';ctx.strokeStyle='#9b622e';ctx.lineWidth=8;
 ctx.beginPath();ctx.roundRect(12,10,488,158,28);ctx.fill();ctx.stroke();
 ctx.fillStyle='#352012';ctx.font='bold 32px Cairo, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const words=message.split(' ');let lines:string[]=[];let line='';
 for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>440&&line){lines.push(line);line=word;}else line=test;}
 if(line)lines.push(line);
 lines.slice(0,3).forEach((part,i)=>ctx.fillText(part,256,58+i*42));
 texture.needsUpdate=true;
 bubble.expiresAt=clock.elapsedTime+5;
 bubble.sprite.visible=true;
}
function updateSpeechBubbles(){
 for(const bubble of speechBubbles){
  if(bubble.sprite.visible&&clock.elapsedTime>=bubble.expiresAt)bubble.sprite.visible=false;
  if(cookingView)bubble.sprite.visible=false;
 }
}
const sellerBubble=createSpeechBubble(player);
const audioContext=new (window.AudioContext|| (window as any).webkitAudioContext)();
let sizzleSource:AudioBufferSourceNode|null=null,sizzleGain:GainNode|null=null;
function startCookingSizzle(){if(sizzleSource)return;if(audioContext.state==='suspended')void audioContext.resume();const length=audioContext.sampleRate*2,buffer=audioContext.createBuffer(1,length,audioContext.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(.35+Math.random()*.3);const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=1450;filter.Q.value=.65;gain.gain.setValueAtTime(.0001,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.035,audioContext.currentTime+.35);source.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);source.start();sizzleSource=source;sizzleGain=gain;}
function stopCookingSizzle(){if(!sizzleSource||!sizzleGain)return;const source=sizzleSource,gain=sizzleGain;gain.gain.cancelScheduledValues(audioContext.currentTime);gain.gain.setTargetAtTime(.0001,audioContext.currentTime,.08);source.stop(audioContext.currentTime+.35);sizzleSource=null;sizzleGain=null;}
function playShopSound(kind:'arrival'|'cook'|'cash'){
 if(audioContext.state==='suspended')void audioContext.resume();
 const notes=kind==='arrival'?[660,880]:kind==='cook'?[440,660,880]:[880,1175];
 notes.forEach((frequency,index)=>{
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
  oscillator.type=kind==='cash'?'triangle':'sine';oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.0001,audioContext.currentTime+index*.11);
  gain.gain.exponentialRampToValueAtTime(.09,audioContext.currentTime+index*.11+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+index*.11+.16);
  oscillator.connect(gain);gain.connect(audioContext.destination);
  oscillator.start(audioContext.currentTime+index*.11);oscillator.stop(audioContext.currentTime+index*.11+.18);
 });
}
const customers:Customer[]=[];
const customerColors=[mat('#8d4638'),mat('#426c50'),mat('#66558b'),mat('#b17a32')];
let customerTimer=34;
type NeighborhoodEvent={id:string;title:string;description:string;duration:number;spawnFactor:number;marketFactor:number};
const neighborhoodEvents:NeighborhoodEvent[]=[
 {id:'rush',title:'🚦 ساعة الذروة',description:'الحومة عامرة والطلبات تزيد بسرعة. حضّر مخزونك!',duration:75,spawnFactor:.68,marketFactor:1},
 {id:'market',title:'🧺 سوق الجملة',description:'الممون خفّض أسعار المكونات مؤقتاً.',duration:75,spawnFactor:1,marketFactor:.78},
 {id:'calm',title:'☕ هدوء الحومة',description:'الحركة خفيفة؛ فرصة لترتيب المحل وتجديد المخزون.',duration:65,spawnFactor:1.35,marketFactor:1},
 {id:'festival',title:'🎉 أجواء الحومة',description:'الناس خارجة تتمشى والطلب على المحاجب يرتفع!',duration:75,spawnFactor:.76,marketFactor:.92}
];
let activeNeighborhoodEvent:NeighborhoodEvent|null=null;
let neighborhoodEventTime=0;
let nextNeighborhoodEvent=48;
function updateNeighborhoodEvent(dt:number){
 if(!started)return;
 if(activeNeighborhoodEvent){neighborhoodEventTime-=dt;if(neighborhoodEventTime<=0){activeNeighborhoodEvent=null;nextNeighborhoodEvent=95;refreshManagement();}}
 else{nextNeighborhoodEvent-=dt;if(nextNeighborhoodEvent<=0){activeNeighborhoodEvent=neighborhoodEvents[Math.floor(Math.random()*neighborhoodEvents.length)];neighborhoodEventTime=activeNeighborhoodEvent.duration;updateMarketPrices();refreshManagement();}}
}
function spawnCustomer(){
 if(!started||customers.length>=(isMobileDevice?2:3+helperLevel))return;
 const look=customerLooks[Math.floor(Math.random()*customerLooks.length)];
 const c=makeCustomer(look);c.scale.setScalar(look.height);c.userData.brandReferral=brandLevel()>=3&&Math.random()<Math.min(.32,.08+brand.referrals*.003);
 c.position.set((Math.random()-.5)*2,0,7.8);scene.add(c);
 const ids: ProductId[]=['classic','chicken','meat','cheese','sardine','merguez','harissa'];
 const kinds:CustomerKind[]=['student','worker','family','negotiator','neighbor'];
 const worldPhase=getWorldPhase();const kind=worldPhase==='evening'&&Math.random()<.34?'family':worldPhase==='lunch'&&Math.random()<.3?'worker':kinds[Math.floor(Math.random()*kinds.length)];
 const customerNames=['سفيان','ياسين','مراد','بلال','كمال','رياض','أمين','وليد','إلياس','عبد الرحمن','حمزة','أنيس','فارس','أيوب'];
 const knownCustomers=Object.entries(customerProfiles).filter(([,profile])=>profile.visits>0&&profile.lastRating>=3);
 const bringBackChance=Math.min(.58,.08+reputation/220);
 const returningProfile=knownCustomers.length&&Math.random()<bringBackChance?knownCustomers[Math.floor(Math.random()*knownCustomers.length)]:null;
 const prestigeGuest=Math.random()<Math.min(.16,.055+brandLevel()*.025+(brand.awareness>=140?.025:0));
 const prestigeTitle=prestigeGuest?(['صانع محتوى محلي معروف','رجل أعمال من تلمسان','ناقد ذواق للمأكولات','شخصية معروفة في الحومة'][Math.floor(Math.random()*4)]):undefined;
 const customerName=prestigeGuest?(['مراد بن عيسى','سليم قادري','نذير بوعلام','ياسين شريف'][Math.floor(Math.random()*4)]):(returningProfile?.[0]??customerNames[Math.floor(Math.random()*customerNames.length)]);
 const previousVisits=customerProfiles[customerName]?.visits??0;
 const returning=!!returningProfile;
 const lineCount=prestigeGuest?3+Math.floor(Math.random()*2):kind==='worker'||kind==='student'||kind==='negotiator'?1:kind==='family'?2+Math.floor(Math.random()*2):1+Math.floor(Math.random()*2);
 const pool=kind==='student'&&!prestigeGuest?['classic','cheese'] as ProductId[]:ids;
 const chosen=pool.sort(()=>Math.random()-.5).slice(0,lineCount);
 const signatureRequest=brandLevel()>=2&&Math.random()<Math.min(.72,.16+brandLevel()*.11+(brand.campaignTime>0?.12:0));
 const customerProfile=customerProfiles[customerName]??{visits:0,lastRating:3,totalSpent:0,points:0,freeMeals:0};
 const customerTier=loyaltyTier(previousVisits);
 const order=chosen.map((id,index)=>({id,name:signatureRequest&&index===0?'محجوبة إمضاء «'+brand.name+'» · '+productMenu[id].name:customerTier.discount>0?customerTier.icon+' '+productMenu[id].name+' · خصم '+Math.round(customerTier.discount*100)+'%':productMenu[id].name,price:Math.max(0,Math.round(productMenu[id].price*(1-customerTier.discount)/5)*5),quantity:prestigeGuest?2+Math.floor(Math.random()*2):kind==='family'?2:kind==='student'||kind==='worker'?1:1+Math.floor(Math.random()*2)}));
 if(customerProfile.freeMeals&&customerProfile.freeMeals>0)order.push({id:'classic',name:'🎁 محجوبة مجانية من بطاقة الولاء',price:0,quantity:1});
 if(signatureRequest)brand.requests++;
 const occupiedDiningSeats=new Set(customers.filter(item=>item.state==='dining').map(item=>item.seatSlot));
 let seatSlot=diningSeats.findIndex((_,index)=>!occupiedDiningSeats.has(index));if(seatSlot<0)seatSlot=customers.length%diningSeats.length;
 const queueSlot=customers.filter(item=>item.state==='waiting').length%waitingSeats.length;
 const target=currentCustomer?waitingSeats[queueSlot].clone():new THREE.Vector3(-1.1,0,1.0);
 const availableSuggestions=ids.filter(id=>!chosen.includes(id));
 const suggestion=availableSuggestions[Math.floor(Math.random()*availableSuggestions.length)]??null;
 const personality:Customer['personality']=kind==='worker'?'impatient':kind==='family'?'energetic':kind==='neighbor'?'friendly':'calm';
 const patienceMax=personality==='impatient'?62:personality==='calm'?155:personality==='energetic'?92:125;
 const customer:Customer={group:c,state:'arriving',target,patience:prestigeGuest?patienceMax+35:patienceMax,patienceMax:prestigeGuest?patienceMax+35:patienceMax,patienceStage:0,queueLineShown:false,serviceStartedAt:clock.elapsedTime,color:0,order,bubble:createSpeechBubble(c),seatSlot,diningUntil:0,suggestion,personality,kind,walkSpeed:personality==='energetic'?2.6:personality==='calm'?1.55:2.0,customerName,returning,previousVisits,prestigeGuest,prestigeTitle};
 if(prestigeGuest){const badgeCanvas=document.createElement('canvas');badgeCanvas.width=512;badgeCanvas.height=128;const badgeCtx=badgeCanvas.getContext('2d')!;badgeCtx.fillStyle='rgba(48,34,17,.94)';badgeCtx.beginPath();badgeCtx.roundRect(8,8,496,112,36);badgeCtx.fill();badgeCtx.strokeStyle='#edc56e';badgeCtx.lineWidth=8;badgeCtx.stroke();badgeCtx.fillStyle='#ffe4a1';badgeCtx.font='bold 48px Cairo,sans-serif';badgeCtx.textAlign='center';badgeCtx.textBaseline='middle';badgeCtx.fillText('👑 ضيف مميز · VIP',256,66);const badgeTexture=new THREE.CanvasTexture(badgeCanvas);badgeTexture.colorSpace=THREE.SRGBColorSpace;const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:badgeTexture,transparent:true,depthWrite:false}));badge.position.set(0,3.35,0);badge.scale.set(1.75,.44,1);c.add(badge);const vipRing=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,8,32),new THREE.MeshBasicMaterial({color:0xe7b957}));vipRing.rotation.x=Math.PI/2;vipRing.position.y=.055;c.add(vipRing);}
 const greetings:Record<CustomerKind,string>={student:'السلام عليكم خويا، ديرلي محجوبة بسومة طالب!',worker:'خويا راني مستعجل، عندي الخدمة!',family:'السلام عليكم، نحتاجو محاجب للعائلة كامل.',negotiator:'خويا شحال السومة؟ ماكانش تخفيض؟',neighbor:'واش راك جارنا؟ جيت نشجعك ونذوق الجديد!'};
 drawSpeechBubble(customer.bubble,prestigeGuest?'السلام عليكم! أنا '+prestigeTitle+'، سمعت بسمعة محلك وجيت نجرب المحاجب. نحتاج طلبية كبيرة!':returning?'آه خويا '+customerName+'! رجعتلنا؟ المحاجب تاعك راهي تستناك!':greetings[kind]);setCustomerGesture(customer,'greet');
 playShopSound('arrival');
 customers.push(customer);
 refreshRequestInboxes();
 showToast('زبون جديد وصل إلى المحل!');
}

function showToast(_message:string){toastEl.classList.add('hidden');}

// Stations with simple glowing markers
type StationData={id:Station;name:string;position:THREE.Vector3;mesh:THREE.Object3D;hint:string};
const stations:StationData[]=[];
function addStation(id:Station,name:string,x:number,z:number,hint:string,color:string){
 const base=cylinder(scene,x,.08,z,.48,.48,.12,mat('#30251c'));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.035,8,32),new THREE.MeshBasicMaterial({color}));
 ring.rotation.x=Math.PI/2;ring.position.set(x,.16,z);scene.add(ring);
 const marker=new THREE.Group();marker.position.set(x,.2,z);scene.add(marker);
 const orb=sphere(marker,0,.7,0,.13,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.8}));
 stations.push({id,name,position:new THREE.Vector3(x,0,z),mesh:marker,hint});
}
addStation('dough','العجين · خلف الطاولة',-3.8,-4.15,'افرد العجينة','0xffc66d');
addStation('filling','الحشوة · خلف الطاولة',-1.45,-4.15,'أضف الحشوة','0xe78b54');
addStation('griddle','الطاجين · موقد البائع',3.4,-4.8,'اطهُ المحجوبة','0xff7040');
addStation('serve','الكاشير · بجانب الطاجين',1.25,-3.75,'قدّم الطلب واستلم المال','0x7ee0a0');

// Game state
const SAVE_KEY='mahjouba-simulator-save-v1';
const SAVE_BACKUP_KEY=SAVE_KEY+'-backup';
const DAILY_MISSIONS_KEY=SAVE_KEY+'-daily-missions';
const levelThresholds=[0,50,130,240,380,550,760,1000,1280,1600];
const levelNames=['بداية الحومة','محل معروف','محبوب الزبائن','ملك المحاجب','مطعم الحومة','اسم مشهور','علامة محلية','إمبراطور المحاجب','أسطورة المدينة','الاسم الأول'];
type CustomerProfile={visits:number;lastRating:number;totalSpent:number;points?:number;freeMeals?:number;prestigeVisits?:number};
type FinanceCategory='sales'|'supplies'|'payroll'|'upgrades'|'rewards';
type FinanceEntry={kind:'income'|'expense';category:FinanceCategory;label:string;amount:number;at:number};
type FinanceLedger={sales:number;supplies:number;payroll:number;upgrades:number;rewards:number;entries:FinanceEntry[]};
type BranchState={open:boolean;manager:boolean;paused:boolean;managerSkill:number;managerName:string;stock:number;totalSales:number;totalExpenses:number;investment:number;ordersServed:number;customerVisits:number;lastCustomer?:string;cycleProgress:number};
type EmpireBranch=BranchState&{id:number;name:string;neighborhood:string};
type Competitor={id:string;name:string;neighborhood:string;priceFactor:number;quality:number;reputation:number;stock:number;sales:number;customers:number;cycleProgress:number;campaignTime:number};
type CompetitionState={qualityLevel:number;marketingTime:number;marketCycle:number;competitors:Competitor[]};
type BrandState={name:string;slogan:string;awareness:number;requests:number;sales:number;referrals:number;campaignTime:number};
type DeliveryJob={id:number;neighborhood:string;customer:string;order:OrderLine[];createdAt:number;prepared?:boolean};
const tlemcenMunicipalities=["تلمسان","بني مستر","عين تالوت","الرمشي","الفحول","صبرة","الغزوات","السواني","جبالة","وادي الأخضر","عين فزة","أولاد ميمون","عمير","عين يوسف","زناتة","بني سنوس","باب العسة","دار يغمراسن","فلاوسن","لعزايل","السبعة شيوخ","تيرني بني هديل","بن سكران","عين النحالة","الحناية","مغنية","حمام بوغرارة","السواحلية","مسيردة الفواقة","عين فتاح","سوق الثلاثاء","سيدي العبدلي","سبدو","بني ورسوس","سيدي مجاهد","بني بوسعيد","مرسى بن مهيدي","ندرومة","بني بحدل","حنين","تيانت","أولاد رياح","بوحلو","بني خلاد","عين الغرابة","شتوان","المنصورة","بني صميل","العين الكبيرة"] as const;
type MunicipalityZone='urban'|'coastal'|'mountain'|'plain';
type MunicipalityInfo={name:string;zone:MunicipalityZone;feature:string};
const coastalMunicipalities=new Set(['الغزوات','السواني','باب العسة','السواحلية','مسيردة الفواقة','مرسى بن مهيدي','ندرومة','حنين','تيانت']);
const mountainMunicipalities=new Set(['جبالة','بني سنوس','دار يغمراسن','فلاوسن','لعزايل','تيرني بني هديل','عين فتاح','سبدو','سيدي مجاهد','بني بوسعيد','بني بحدل','بوحلو','عين الغرابة','بني خلاد']);
const urbanMunicipalities=new Set(['تلمسان','الرمشي','الغزوات','أولاد ميمون','مغنية','الحناية','شتوان','المنصورة','ندرومة','مرسى بن مهيدي']);
const municipalityInfo=(name:string):MunicipalityInfo=>({name,zone:coastalMunicipalities.has(name)?'coastal':mountainMunicipalities.has(name)?'mountain':urbanMunicipalities.has(name)?'urban':'plain',feature:coastalMunicipalities.has(name)?'واجهة ساحلية وهواء البحر':mountainMunicipalities.has(name)?'مرتفعات خضراء وطرقات جبلية':urbanMunicipalities.has(name)?'شوارع تجارية ومبانٍ حضرية':'سهول وبساتين وبيوت ريفية'});type DeliveryDriver={id:number;name:string;level:number;deliveries:number;earnings:number;bike:boolean};type DeliveryState={bikeOwned:boolean;drivers:DeliveryDriver[];selectedDriverId:number;activeDriverId:number;pending:DeliveryJob|null;active:DeliveryJob|null;timeLeft:number;tripDuration?:number;nextIn:number;completed:number;revenue:number;selectedMunicipality?:string};
type DailyMissionId='market'|'cleanup'|'parcel';
type DailyMissionState={day:number;completed:DailyMissionId[];activeId:DailyMissionId|null;flourBought:number;oilBought:number;litterCollected:number;parcelPicked:boolean};
type SavedGame={money:number;reputation:number;completed:number;xp:number;level:number;ingredientStock:Record<IngredientId,number>;equipmentLevel:number;helperLevel:number;dailyMissions?:Partial<DailyMissionState>;worldDay?:number;worldDayElapsed?:number;worldWeather?:'clear'|'cloudy'|'rain';shopUpgrades?:string[];staff?:{name:string;role:string;morale:number;fatigue?:number;experience?:number;isSupervisor?:boolean;shiftElapsed?:number;shiftBreaks?:number}[];customerProfiles?:Record<string,CustomerProfile>;finance?:Partial<FinanceLedger>;branch?:Partial<BranchState>;empireBranches?:Partial<EmpireBranch>[];competition?:Partial<CompetitionState>;brand?:Partial<BrandState>;delivery?:Partial<DeliveryState>;cafe?:Partial<CafeState>};
function readSavedGame():Partial<SavedGame>{
 const readValid=(key:string):Partial<SavedGame>|null=>{try{const raw=localStorage.getItem(key);if(!raw)return null;const value=JSON.parse(raw) as Partial<SavedGame>;return value&&typeof value==='object'&&!Array.isArray(value)?value:null;}catch{return null;}};
 return readValid(SAVE_KEY)??readValid(SAVE_BACKUP_KEY)??{};
}
const savedGame=readSavedGame();
let worldDay=Math.max(1,Math.min(9999,validNumber(savedGame.worldDay,1,1,9999)));
let worldDayElapsed=typeof savedGame.worldDayElapsed==='number'&&Number.isFinite(savedGame.worldDayElapsed)?Math.max(0,Math.min(359.99,savedGame.worldDayElapsed)):42.35;
type WorldWeather='clear'|'cloudy'|'rain';
let worldWeather:WorldWeather=savedGame.worldWeather==='rain'||savedGame.worldWeather==='cloudy'?savedGame.worldWeather:'clear';
let worldWeatherTimer=72,worldSaveTimer=14,worldHudTimer=0;
function getWorldClock(){const minutes=360+(worldDayElapsed/360)*1020;return {minutes,hour:Math.floor(minutes/60),minute:Math.floor(minutes%60)};}
function getWorldPhase(){const {hour}=getWorldClock();return hour<10?'morning':hour<14?'lunch':hour<17?'afternoon':hour<21?'evening':'night';}
function getWorldPhaseLabel(){const phase=getWorldPhase();return phase==='morning'?'صباح الحومة':phase==='lunch'?'ذروة الغداء':phase==='afternoon'?'هدوء العصر':phase==='evening'?'حركة العشية':'آخر الليل';}
function getWorldDemandFactor(){const phase=getWorldPhase();const factor=phase==='morning'?1.02:phase==='lunch'?.78:phase==='afternoon'?1.08:phase==='evening'?.83:1.2;return factor*(worldWeather==='rain'?.94:worldWeather==='cloudy'?1.02:1);}
function getDeliveryDemandFactor(){return (worldWeather==='rain'?1.18:1)*(getWorldPhase()==='evening'?1.08:1);}
function getWorldTimeText(){const {hour,minute}=getWorldClock();return String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');}
const missionIds:DailyMissionId[]=['market','cleanup','parcel'];
function readDailyMissionSave():Partial<DailyMissionState>{
 try{const raw=localStorage.getItem(DAILY_MISSIONS_KEY);if(raw){const value=JSON.parse(raw);if(value&&typeof value==='object')return value as Partial<DailyMissionState>;}}catch{}
 return savedGame.dailyMissions??{};
}
const savedMissions=readDailyMissionSave();
let dailyMissions:DailyMissionState={
 day:validNumber(savedMissions?.day,worldDay,1,9999),
 completed:Array.isArray(savedMissions?.completed)?[...new Set(savedMissions.completed.filter((id):id is DailyMissionId=>missionIds.includes(id as DailyMissionId)))]:[],
 activeId:missionIds.includes(savedMissions?.activeId as DailyMissionId)?savedMissions!.activeId as DailyMissionId:null,
 flourBought:validNumber(savedMissions?.flourBought,0,0,1000),
 oilBought:validNumber(savedMissions?.oilBought,0,0,1000),
 litterCollected:validNumber(savedMissions?.litterCollected,0,0,3),
 parcelPicked:savedMissions?.parcelPicked===true
};
if(dailyMissions.day!==worldDay)dailyMissions={day:worldDay,completed:[],activeId:null,flourBought:0,oilBought:0,litterCollected:0,parcelPicked:false};
function validNumber(value:unknown,fallback:number,min=0,max=1000000){return typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,Math.floor(value))):fallback;}
let money=validNumber(savedGame.money,2000), reputation=validNumber(savedGame.reputation,100,0,100), completed=validNumber(savedGame.completed,0);
const finance:FinanceLedger={
 sales:validNumber(savedGame.finance?.sales,0,0,1000000000),
 supplies:validNumber(savedGame.finance?.supplies,0,0,1000000000),
 payroll:validNumber(savedGame.finance?.payroll,0,0,1000000000),
 upgrades:validNumber(savedGame.finance?.upgrades,0,0,1000000000),
 rewards:validNumber(savedGame.finance?.rewards,0,0,1000000000),
 entries:Array.isArray(savedGame.finance?.entries)?savedGame.finance!.entries!.filter((entry):entry is FinanceEntry=>!!entry&&typeof entry==='object'&&(entry.kind==='income'||entry.kind==='expense')&&typeof entry.label==='string'&&typeof entry.amount==='number'&&Number.isFinite(entry.amount)&&entry.amount>=0&&['sales','supplies','payroll','upgrades','rewards'].includes(entry.category)).slice(-30):[]
};
const branch:BranchState={
 open:savedGame.branch?.open===true,
 manager:savedGame.branch?.manager===true,
 paused:savedGame.branch?.paused===true,
 managerSkill:validNumber(savedGame.branch?.managerSkill,1,1,3),
 managerName:typeof savedGame.branch?.managerName==='string'?savedGame.branch.managerName:'سفيان',
 stock:validNumber(savedGame.branch?.stock,0,0,300),
 totalSales:validNumber(savedGame.branch?.totalSales,0,0,1000000000),
 totalExpenses:validNumber(savedGame.branch?.totalExpenses,0,0,1000000000),
 investment:validNumber(savedGame.branch?.investment,0,0,1000000000),
 ordersServed:validNumber(savedGame.branch?.ordersServed,0,0,10000000),
 customerVisits:validNumber(savedGame.branch?.customerVisits,0,0,10000000),
 lastCustomer:typeof savedGame.branch?.lastCustomer==='string'?savedGame.branch.lastCustomer:'',
 cycleProgress:validNumber(savedGame.branch?.cycleProgress,0,0,59)
};
const empireBranchDefaults:EmpireBranch[]=[
 {id:3,name:'فرع المنصورة',neighborhood:'المنصورة',open:false,manager:false,paused:false,managerSkill:1,managerName:'مراد',stock:0,totalSales:0,totalExpenses:0,investment:0,ordersServed:0,customerVisits:0,lastCustomer:'',cycleProgress:0},
 {id:4,name:'فرع إمامة',neighborhood:'إمامة',open:false,manager:false,paused:false,managerSkill:1,managerName:'ياسين',stock:0,totalSales:0,totalExpenses:0,investment:0,ordersServed:0,customerVisits:0,lastCustomer:'',cycleProgress:0}
];
const competitionDefaults:Competitor[]=[
 {id:'rival-bab-el-khemis',name:'محاجب باب الخميس',neighborhood:'باب الخميس',priceFactor:1.08,quality:3.7,reputation:74,stock:45,sales:0,customers:0,cycleProgress:0,campaignTime:0},
 {id:'rival-imama',name:'محاجب الذواق',neighborhood:'إمامة',priceFactor:.94,quality:4.2,reputation:82,stock:38,sales:0,customers:0,cycleProgress:0,campaignTime:0},
 {id:'rival-mansourah',name:'محاجب الحومة',neighborhood:'المنصورة',priceFactor:1.16,quality:3.3,reputation:61,stock:52,sales:0,customers:0,cycleProgress:0,campaignTime:0}
];
const competition:CompetitionState={
 qualityLevel:validNumber(savedGame.competition?.qualityLevel,1,1,5),
 marketingTime:typeof savedGame.competition?.marketingTime==='number'?Math.max(0,Math.min(180,savedGame.competition.marketingTime)):0,
 marketCycle:typeof savedGame.competition?.marketCycle==='number'?Math.max(0,Math.min(59,savedGame.competition.marketCycle)):0,
 competitors:competitionDefaults.map(defaults=>{const saved=savedGame.competition?.competitors?.find(item=>item.id===defaults.id);return {...defaults,priceFactor:typeof saved?.priceFactor==='number'?Math.max(.75,Math.min(1.4,saved.priceFactor)):defaults.priceFactor,quality:typeof saved?.quality==='number'?Math.max(1,Math.min(5,saved.quality)):defaults.quality,reputation:validNumber(saved?.reputation,defaults.reputation,0,100),stock:validNumber(saved?.stock,defaults.stock,0,200),sales:validNumber(saved?.sales,0,0,1000000000),customers:validNumber(saved?.customers,0,0,10000000),cycleProgress:typeof saved?.cycleProgress==='number'?Math.max(0,Math.min(59,saved.cycleProgress)):0,campaignTime:typeof saved?.campaignTime==='number'?Math.max(0,Math.min(90,saved.campaignTime)):0};})
};
const brand:BrandState={name:typeof savedGame.brand?.name==='string'&&savedGame.brand.name.trim().length>=2?savedGame.brand.name.trim().slice(0,28):'محاجب الإمبراطور',slogan:typeof savedGame.brand?.slogan==='string'&&savedGame.brand.slogan.trim().length>=2?savedGame.brand.slogan.trim().slice(0,56):'الذوق اللي يجمع الحومة',awareness:validNumber(savedGame.brand?.awareness,0,0,100000),requests:validNumber(savedGame.brand?.requests,0,0,10000000),sales:validNumber(savedGame.brand?.sales,0,0,10000000),referrals:validNumber(savedGame.brand?.referrals,0,0,10000000),campaignTime:typeof savedGame.brand?.campaignTime==='number'?Math.max(0,Math.min(240,savedGame.brand.campaignTime)):0};
const deliveryDrivers:DeliveryDriver[]=Array.isArray(savedGame.delivery?.drivers)?savedGame.delivery!.drivers!.filter((d):d is DeliveryDriver=>!!d&&typeof d==='object'&&typeof d.id==='number'&&typeof d.name==='string').slice(0,4).map(d=>({id:validNumber(d.id,1,1,99999),name:d.name.slice(0,32),level:validNumber(d.level,1,1,3),deliveries:validNumber(d.deliveries,0,0,1000000),earnings:validNumber(d.earnings,0,0,1000000000),bike:d.bike===true})):savedGame.delivery?.bikeOwned?[{id:1,name:'السائق الرئيسي',level:1,deliveries:0,earnings:0,bike:true}]:[];
const delivery:DeliveryState={bikeOwned:deliveryDrivers.some(d=>d.bike),drivers:deliveryDrivers,selectedDriverId:validNumber(savedGame.delivery?.selectedDriverId,deliveryDrivers[0]?.id??0,0,99999),activeDriverId:validNumber(savedGame.delivery?.activeDriverId,deliveryDrivers[0]?.id??0,0,99999),pending:savedGame.delivery?.pending&&typeof savedGame.delivery.pending==='object'?savedGame.delivery.pending:null,active:savedGame.delivery?.active&&typeof savedGame.delivery.active==='object'?savedGame.delivery.active:null,timeLeft:validNumber(savedGame.delivery?.timeLeft,0,0,300),tripDuration:validNumber(savedGame.delivery?.tripDuration,0,0,300),nextIn:validNumber(savedGame.delivery?.nextIn,105,0,300),completed:validNumber(savedGame.delivery?.completed,0,0,1000000),revenue:validNumber(savedGame.delivery?.revenue,0,0,1000000000),selectedMunicipality:typeof savedGame.delivery?.selectedMunicipality==='string'&&tlemcenMunicipalities.includes(savedGame.delivery.selectedMunicipality as typeof tlemcenMunicipalities[number])?savedGame.delivery.selectedMunicipality:''};

/* Physical dispatch desk: the board is driven by the live delivery state. */
const deliveryBoard=new THREE.Group();
deliveryBoard.visible=false; // Remove the oversized task/delivery sign from the player's view; delivery logic remains active.
deliveryBoard.position.set(-.2,0,-3.62);scene.add(deliveryBoard);
box(deliveryBoard,0,2.08,0,3.95,1.96,.18,materials.wood);
box(deliveryBoard,0,2.08,.102,3.72,1.73,.035,materials.dark,false);
const deliveryBoardCanvas=document.createElement('canvas');deliveryBoardCanvas.width=1024;deliveryBoardCanvas.height=480;
const deliveryBoardCtx=deliveryBoardCanvas.getContext('2d')!;
const deliveryBoardTexture=new THREE.CanvasTexture(deliveryBoardCanvas);deliveryBoardTexture.colorSpace=THREE.SRGBColorSpace;
const deliveryBoardScreen=new THREE.Mesh(new THREE.PlaneGeometry(3.66,1.67),new THREE.MeshBasicMaterial({map:deliveryBoardTexture}));
deliveryBoardScreen.position.set(0,2.08,.125);deliveryBoard.add(deliveryBoardScreen);
const deliveryParcelShelf=new THREE.Group();deliveryParcelShelf.position.set(0,0,.44);deliveryBoard.add(deliveryParcelShelf);
box(deliveryParcelShelf,0,.43,0,2.12,.12,.72,materials.woodLight);
for(const x of [-.94,.94])for(const z of [-.27,.27])box(deliveryParcelShelf,x,.21,z,.09,.42,.09,materials.wood);
const deliveryPackingParcel=new THREE.Group();deliveryPackingParcel.position.set(0,.67,0);deliveryParcelShelf.add(deliveryPackingParcel);
box(deliveryPackingParcel,0,.15,0,.62,.3,.54,mat('#c99d61'));
box(deliveryPackingParcel,0,.31,0,.65,.035,.57,materials.cream);
box(deliveryPackingParcel,0,.15,.276,.2,.29,.018,materials.red,false);
const deliveryParcelLabelCanvas=document.createElement('canvas');deliveryParcelLabelCanvas.width=512;deliveryParcelLabelCanvas.height=256;
const deliveryParcelLabelCtx=deliveryParcelLabelCanvas.getContext('2d')!;deliveryParcelLabelCtx.fillStyle='#f7e7c6';deliveryParcelLabelCtx.fillRect(0,0,512,256);deliveryParcelLabelCtx.strokeStyle='#8d5b31';deliveryParcelLabelCtx.lineWidth=12;deliveryParcelLabelCtx.strokeRect(7,7,498,242);deliveryParcelLabelCtx.fillStyle='#254b37';deliveryParcelLabelCtx.font='bold 42px Cairo,sans-serif';deliveryParcelLabelCtx.textAlign='center';deliveryParcelLabelCtx.fillText('طلب توصيل',256,105);deliveryParcelLabelCtx.font='bold 27px Cairo,sans-serif';deliveryParcelLabelCtx.fillText('محاجب الإمبراطور',256,165);
const deliveryParcelLabelTexture=new THREE.CanvasTexture(deliveryParcelLabelCanvas);deliveryParcelLabelTexture.colorSpace=THREE.SRGBColorSpace;
const deliveryParcelLabel=new THREE.Mesh(new THREE.PlaneGeometry(.42,.22),new THREE.MeshBasicMaterial({map:deliveryParcelLabelTexture}));deliveryParcelLabel.position.set(0,.17,.287);deliveryPackingParcel.add(deliveryParcelLabel);
deliveryPackingParcel.visible=false;
for(const x of [-1.82,1.82])for(const y of [1.28,2.88])sphere(deliveryBoard,x,y,.15,.045,materials.gold);
const deliveryBoardLamp=sphere(deliveryBoard,1.62,2.78,.17,.055,materials.green);
let deliveryBoardTimer=0;
function refreshDeliveryBoard(){
 const ctx=deliveryBoardCtx;ctx.clearRect(0,0,1024,480);
 deliveryPackingParcel.visible=!!delivery.pending;
 ctx.fillStyle='#172820';ctx.fillRect(0,0,1024,480);
 ctx.fillStyle='#244c37';ctx.fillRect(0,0,1024,86);
 ctx.strokeStyle='#d6b16b';ctx.lineWidth=9;ctx.strokeRect(10,10,1004,460);
 ctx.fillStyle='#fff0cf';ctx.font='bold 43px Cairo,sans-serif';ctx.textAlign='right';ctx.direction='rtl';ctx.fillText('مكتب التوصيل · دفتر الطلبات',970,58);
 let status='جاهز لاستقبال الطلبات',accent='#80c98a';
 if(delivery.active&&delivery.timeLeft>0){status='السائق في الطريق';accent='#efc36b';}
 else if(delivery.active){status='وصل السائق · التسليم جارٍ';accent='#80c8df';}
 else if(delivery.pending){status=delivery.pending.prepared?'الطرد جاهز · ينتظر الإرسال':'تجهيز الوجبة وتغليف الطرد';accent='#efc36b';}
 ctx.fillStyle=accent;ctx.fillRect(36,112,12,292);
 ctx.fillStyle='#f4e7cb';ctx.font='bold 32px Cairo,sans-serif';ctx.fillText(status,970,152);
 ctx.fillStyle='#d4c6a8';ctx.font='25px Cairo,sans-serif';
 if(delivery.active){
  const job=delivery.active;
  ctx.fillText('الزبون: '+job.customer,970,215);
  ctx.fillText('الوجهة: بلدية '+job.neighborhood,970,264);
  ctx.fillText(job.order.map(line=>line.name+' × '+line.quantity).join(' · ').slice(0,52),970,316);
  const duration=Math.max(1,delivery.tripDuration||delivery.timeLeft||1);
  const pct=delivery.timeLeft>0?Math.round((1-delivery.timeLeft/duration)*100):100;
  ctx.fillStyle='#f1d18a';ctx.font='bold 29px Cairo,sans-serif';ctx.fillText(delivery.timeLeft>0?'تقدم الرحلة: '+pct+'%':'وصلت الطلبية · جاري التسليم',970,370);
  ctx.fillStyle='#435447';ctx.fillRect(58,400,908,18);ctx.fillStyle='#d6b16b';ctx.fillRect(58,400,908*pct/100,18);
 }else if(delivery.pending){
  const job=delivery.pending,total=job.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
  ctx.fillText('الزبون: '+job.customer,970,215);
  ctx.fillText('الوجهة: بلدية '+job.neighborhood,970,264);
  ctx.fillText(job.order.map(line=>line.name+' × '+line.quantity).join(' · ').slice(0,52),970,316);
  ctx.fillStyle='#f1d18a';ctx.font='bold 29px Cairo,sans-serif';ctx.fillText('قيمة الوجبات '+total+' دج  +  100 دج توصيل',970,370);
  ctx.fillStyle='#c9d6c9';ctx.font='22px Cairo,sans-serif';ctx.fillText(job.prepared?'الطرد مغلق وجاهز لوضعه في صندوق الدراجة':'الموظف يراجع الأصناف ويجهّز الوجبة',970,424);
 }else{
  const driverCount=delivery.drivers.filter(d=>d.bike).length;
  ctx.fillText('لا توجد طلبات معلّقة حالياً',970,226);
  ctx.fillText('الطلب القادم خلال '+Math.ceil(delivery.nextIn)+' ثانية',970,286);
  ctx.fillText('دراجات جاهزة: '+driverCount+' · رحلات مكتملة: '+delivery.completed,970,346);
  ctx.fillStyle='#c9d6c9';ctx.font='22px Cairo,sans-serif';ctx.fillText('تظهر الطلبات الجديدة هنا تلقائياً',970,408);
 }
 ctx.textAlign='left';ctx.direction='ltr';
 deliveryBoardTexture.needsUpdate=true;
 (deliveryBoardLamp.material as THREE.MeshStandardMaterial).color.set(accent);
}
refreshDeliveryBoard();

const cafe:CafeState={revenue:validNumber(savedGame.cafe?.revenue,0,0,1000000000),costs:validNumber(savedGame.cafe?.costs,0,0,1000000000),served:validNumber(savedGame.cafe?.served,0,0,1000000),visits:validNumber(savedGame.cafe?.visits,0,0,1000000),level:validNumber(savedGame.cafe?.level,1,1,3),nextCustomerIn:typeof savedGame.cafe?.nextCustomerIn==='number'?Math.max(8,Math.min(110,savedGame.cafe.nextCustomerIn)):38};
let cafeVisitor:CafeVisitor|null=null;let cafeCustomerSequence=0;let cafeCustomerTimer=0;
if(delivery.active&&!delivery.tripDuration)delivery.tripDuration=Math.max(1,delivery.timeLeft);
if(delivery.active&&delivery.timeLeft<=0)courierHandoffTime=3.2;
const empireBranches:EmpireBranch[]=empireBranchDefaults.map(defaults=>{
 const saved=savedGame.empireBranches?.find(item=>item.id===defaults.id);
 return {...defaults,
  open:saved?.open===true,manager:saved?.manager===true,paused:saved?.paused===true,
  managerSkill:validNumber(saved?.managerSkill,1,1,3),
  managerName:typeof saved?.managerName==='string'?saved.managerName:defaults.managerName,
  stock:validNumber(saved?.stock,0,0,300),
  totalSales:validNumber(saved?.totalSales,0,0,1000000000),
  totalExpenses:validNumber(saved?.totalExpenses,0,0,1000000000),
  investment:validNumber(saved?.investment,0,0,1000000000),
  ordersServed:validNumber(saved?.ordersServed,0,0,10000000),
  customerVisits:validNumber(saved?.customerVisits,0,0,10000000),
  lastCustomer:typeof saved?.lastCustomer==='string'?saved.lastCustomer:'',
  cycleProgress:validNumber(saved?.cycleProgress,0,0,59)
 };
});
const customerProfiles:Record<string,CustomerProfile>={};
if(savedGame.customerProfiles&&typeof savedGame.customerProfiles==='object')Object.entries(savedGame.customerProfiles).forEach(([name,profile])=>{if(profile&&typeof profile==='object')customerProfiles[name]={visits:validNumber(profile.visits,0,0,9999),lastRating:validNumber(profile.lastRating,3,1,5),totalSpent:validNumber(profile.totalSpent,0,0,100000000),points:validNumber(profile.points,0,0,999999),freeMeals:validNumber(profile.freeMeals,0,0,99),prestigeVisits:validNumber(profile.prestigeVisits,0,0,9999)};});
let xp=validNumber(savedGame.xp,0), playerLevel=1, gameStep:GameStep=0, started=false, playerCoffeeBoost=0;
function levelForXp(value:number){let level=1;for(let i=1;i<levelThresholds.length;i++)if(value>=levelThresholds[i])level=i+1;return level;}
playerLevel=levelForXp(xp);
let ingredientStock:Record<IngredientId,number>={flour:24,oil:24,onion:24,tomato:12,pepper:12,chicken:8,meat:8,cheese:8,sardine:8,merguez:8,harissa:12,...(savedGame.ingredientStock||{})};
(Object.keys(ingredientStock) as IngredientId[]).forEach(id=>{ingredientStock[id]=validNumber(ingredientStock[id],24,0,9999);});
let equipmentLevel=validNumber(savedGame.equipmentLevel,0,0,5), helperLevel=validNumber(savedGame.helperLevel,0,0,10);
const shopUpgradeCatalog=[{id:'fridge',name:'ثلاجة حفظ المواد',cost:1200,benefit:'حفظ المكونات وتنظيم التخزين'},{id:'tables',name:'طاولات وكراسٍ إضافية',cost:1600,benefit:'أماكن جلوس أكثر للعائلات'},{id:'sign',name:'لافتة مضيئة للمحل',cost:900,benefit:'واجهة أجمل وسمعة أفضل'},{id:'ac',name:'مكيّف هواء',cost:2200,benefit:'راحة الزبائن داخل المحل'}];
const purchasedShopUpgrades=new Set<string>((savedGame.shopUpgrades||[]).filter(id=>shopUpgradeCatalog.some(item=>item.id===id)));
purchasedShopUpgrades.forEach(id=>{const fixture=shopFurniture.get(id);if(fixture)fixture.visible=true;});
const griddleUpgrades=[{level:1,required:2,cost:900,name:'طاجين حديدي محسّن',benefit:'تقليل وقت الطهي'},{level:2,required:4,cost:1600,name:'طاجين مزدوج',benefit:'طهي أسرع بكثير'},{level:3,required:6,cost:2600,name:'طاجين احترافي',benefit:'تحضير أسرع للطلبات'},{level:4,required:8,cost:4200,name:'مطبخ نصف احترافي',benefit:'أداء مطبخ أفضل'},{level:5,required:10,cost:6500,name:'مطبخ المحترفين',benefit:'أقصى سرعة للطهي'}];
function orderRequirements(order:OrderLine[]){const required:Record<IngredientId,number>={flour:0,oil:0,onion:0,tomato:0,pepper:0,chicken:0,meat:0,cheese:0,sardine:0,merguez:0,harissa:0};for(const line of order){for(const [key,amount] of Object.entries(ingredientRecipes[line.id]))required[key as IngredientId]+=amount!*line.quantity;}return required;}
function consumeIngredients(order:OrderLine[]){const req=orderRequirements(order);(Object.keys(req) as IngredientId[]).forEach(id=>ingredientStock[id]-=req[id]);}
function autoRestock(ids:IngredientId[]){
 const depleted=[...new Set(ids)].filter(id=>ingredientStock[id]<=0);
 if(!depleted.length)return true;
 const cost=depleted.reduce((sum,id)=>sum+marketPrices[id]*10,0);
 if(money<cost){triggerGameOver();return false;}
 money-=cost;recordFinance('expense','supplies','تزويد تلقائي بالمكونات',cost);depleted.forEach(id=>ingredientStock[id]+=10);
 updateHud();refreshManagement();
 if(money<=0){triggerGameOver();return false;}
 return true;
}
function prepareStockForOrder(order:OrderLine[]){
 const req=orderRequirements(order);
 const missing=(Object.keys(req) as IngredientId[]).filter(id=>ingredientStock[id]<req[id]);
 const cost=missing.reduce((sum,id)=>sum+Math.ceil((req[id]-ingredientStock[id])/10)*10*marketPrices[id],0);
 if(money<cost){triggerGameOver();return false;}
 money-=cost;recordFinance('expense','supplies','شراء مكونات ناقصة للطلب',cost);
 missing.forEach(id=>ingredientStock[id]+=Math.ceil((req[id]-ingredientStock[id])/10)*10);
 if(money<=0){triggerGameOver();return false;}
 updateHud();refreshManagement();return true;
}
function deliveryJobPreparationCost(job:DeliveryJob){const req=orderRequirements(job.order),missing=(Object.keys(req) as IngredientId[]).filter(id=>ingredientStock[id]<req[id]);return missing.reduce((sum,id)=>sum+Math.ceil((req[id]-ingredientStock[id])/10)*10*marketPrices[id],0);}
function prepareDeliveryJob(job:DeliveryJob){
 if(job.prepared)return true;
 const required=deliveryJobPreparationCost(job)+45;
 if(money<required){showToast('ميزانية تجهيز الطلب والوقود غير كافية؛ المطلوب '+required+' دج على الأقل.');return false;}
 if(!prepareStockForOrder(job.order))return false;
 consumeIngredients(job.order);
 job.prepared=true;
 saveGameState();refreshDeliveryBoard();refreshDeliveryPanel();
 return true;
}
function lowIngredients(){return (Object.keys(ingredientStock) as IngredientId[]).filter(id=>ingredientStock[id]<=3);}
const salaryPerWorker=80;
const payrollInterval=90;
let payrollTimer=payrollInterval;
const managementButton=document.createElement('button');
managementButton.id='management-toggle';managementButton.type='button';managementButton.innerHTML='إدارة المحل <span id="stock-warning-badge" class="stock-warning-badge hidden">!</span>';
const managementPanel=document.createElement('section');managementPanel.id='management-panel';managementPanel.className='hidden';
managementPanel.innerHTML='<div class="management-head"><strong>إدارة محل المحاجب</strong><button id="management-close" type="button" aria-label="إغلاق">×</button></div><p>المخزون والتطوير</p><button id="branch-manage-toggle" class="branch-manage-toggle" type="button">🏬 إمبراطورية المحاجب · إدارة الفروع</button><button id="finance-toggle" class="finance-toggle" type="button">📊 دفتر الحسابات والأرباح</button><button id="competition-toggle" class="competition-toggle" type="button">⚔️ سوق المنافسة · منافسو الحومة</button><section id="competition-panel" class="competition-panel hidden"><div class="competition-heading"><strong>⚔️ نبض السوق والمنافسة</strong><span>أسعار المنافسين · الجودة · السمعة · حركة الزبائن</span></div><div id="competition-overview" class="competition-overview"></div><div id="competitor-list" class="competitor-list"></div><div class="competition-actions"><button id="competition-advertise" type="button">📣 حملة إشهارية · 1,800 دج</button><button id="competition-quality" type="button">⭐ تحسين الجودة · 5,000 دج</button></div><small id="competition-feedback" class="competition-feedback">راقب السوق، اضبط أسعارك، وحافظ على جودة محاجبك لتكسب زبائن الحومة.</small></section><button id="brand-toggle" class="brand-toggle" type="button">🏆 العلامة التجارية · سمعة الإمبراطورية</button><section id="brand-panel" class="brand-panel hidden"><div class="brand-panel-heading"><strong>🏆 هوية العلامة التجارية</strong><span id="brand-level"></span></div><div class="brand-preview"><div class="brand-preview-emblem">🥘</div><div><strong id="brand-preview-name">محاجب الإمبراطور</strong><small id="brand-preview-slogan">الذوق اللي يجمع الحومة</small></div></div><label class="brand-field">اسم العلامة<input id="brand-name" maxlength="28" /></label><label class="brand-field">شعار العلامة<input id="brand-slogan" maxlength="56" /></label><button id="brand-save" class="brand-save" type="button">حفظ الهوية وتحديث لافتات الفروع</button><div class="brand-progress-track"><span id="brand-progress-fill"></span></div><small id="brand-awareness"></small><div id="brand-stats" class="brand-stats"></div><button id="brand-campaign" class="brand-campaign" type="button">📣 إشهار العلامة · 2,500 دج</button><small id="brand-explanation" class="brand-explanation"></small></section><section id="finance-panel" class="finance-panel hidden"><div class="finance-panel-heading"><strong>الحسابات المالية</strong><span>ملخص محفوظ لتجارتك</span></div><div id="finance-metrics" class="finance-metrics"></div><div class="finance-transactions-heading">آخر الحركات المالية</div><div id="finance-transactions" class="finance-transactions"></div></section><h3>🏪 تطوير المحل</h3><div id="shop-upgrade-list" class="shop-upgrade-list"></div><div id="stock-alert" class="stock-alert hidden" role="status"></div><div class="payroll-status" id="payroll-status">أجرة كل موظف: 80 دج كل 90 ثانية</div><h3>📦 مخزون المكونات</h3><div id="ingredient-list" class="ingredient-list"></div><small>تتغير أسعار الجملة كل 90 ثانية حسب السوق. كل صنف يحتاج مكونات مختلفة.</small><div class="management-actions"><button id="upgrade-griddle" type="button">تطوير الطاجين</button><div id="unlock-list" class="unlock-list"></div><button id="applicant-now" type="button">استقبال مترشح للعمل</button></div><h3>فريق العمل</h3><div id="staff-list"></div><h3>حدد أسعار المحاجب</h3><div id="price-editor"></div><small>المترشحون يزورون المحل تلقائياً أيضاً.</small>';
const deliveryToggle=document.createElement('button');deliveryToggle.id='delivery-toggle';deliveryToggle.className='delivery-toggle';deliveryToggle.type='button';deliveryToggle.textContent='🛵 خدمة التوصيل للمنازل';
const deliveryPanel=document.createElement('section');deliveryPanel.id='delivery-panel';deliveryPanel.className='delivery-panel hidden';deliveryPanel.innerHTML='<div class="delivery-hero"><span class="delivery-bike">🛵</span><div><strong>أسطول محاجب الإمبراطور</strong><small>إدارة السائقين والدراجات · شبكة 49 بلدية من ولاية تلمسان</small></div></div><div class="municipality-selector"><div class="municipality-selector-head"><strong>🗺️ وجهة التوصيل · ولاية تلمسان</strong><span>49 بلدية</span></div><input id="municipality-search" type="search" placeholder="ابحث عن بلدية بالاسم…" autocomplete="off"><div id="municipality-grid" class="municipality-grid"></div><small>اختر البلدية لتوجيه الطلب القادم إليها، أو اختر كل البلديات للوجهات التلقائية.</small></div><div id="delivery-stats" class="delivery-stats"></div><div id="delivery-fleet" class="delivery-fleet"></div><div class="delivery-actions"><button id="delivery-hire-driver" type="button">＋ توظيف سائق · 1,200 دج</button><button id="delivery-bike-buy" type="button">شراء دراجة · 1,600 دج</button><button id="delivery-upgrade-driver" type="button">ترقية السائق · 1,400 دج</button></div><div id="delivery-status" class="delivery-status"></div><div class="delivery-actions"><button id="delivery-action" type="button" disabled>قبول طلب التوصيل</button></div><small class="delivery-note">توظيف السائق يكلف 1,200 دج، ولكل سائق دراجته الخاصة (1,600 دج). الوقود 45 دج لكل رحلة، وأجر السائق 55–85 دج حسب مستواه. الترقية ترفع السرعة والإكرامية.</small>';
managementPanel.insertBefore(deliveryToggle,managementPanel.querySelector('#brand-toggle'));
managementPanel.insertBefore(deliveryPanel,managementPanel.querySelector('#brand-toggle'));
const municipalityGrid=deliveryPanel.querySelector<HTMLElement>('#municipality-grid')!;const allMunicipalitiesButton=document.createElement('button');allMunicipalitiesButton.type='button';allMunicipalitiesButton.className='municipality-chip all-municipalities';allMunicipalitiesButton.dataset.municipality='';allMunicipalitiesButton.textContent='🌐 كل البلديات';municipalityGrid.append(allMunicipalitiesButton);tlemcenMunicipalities.forEach(name=>{const button=document.createElement('button');button.type='button';button.className='municipality-chip';button.dataset.municipality=name;button.textContent=name;municipalityGrid.append(button);});municipalityGrid.addEventListener('click',event=>{const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-municipality]');if(!button)return;delivery.selectedMunicipality=button.dataset.municipality||'';saveGameState();refreshDeliveryPanel();showToast(delivery.selectedMunicipality?'تم تحديد وجهة الطلب القادم: بلدية '+delivery.selectedMunicipality:'تم تفعيل التوزيع التلقائي على بلديات الولاية.');});deliveryPanel.querySelector<HTMLInputElement>('#municipality-search')!.addEventListener('input',event=>{const query=(event.target as HTMLInputElement).value.trim();municipalityGrid.querySelectorAll<HTMLButtonElement>('.municipality-chip').forEach(button=>{button.hidden=!!query&&!button.textContent!.includes(query);});});deliveryToggle.addEventListener('click',()=>{deliveryPanel.classList.toggle('hidden');refreshDeliveryPanel();});
deliveryPanel.querySelector<HTMLButtonElement>('#delivery-bike-buy')!.addEventListener('click',()=>{let driver=delivery.drivers.find(d=>d.id===delivery.selectedDriverId);if(!driver&&!delivery.drivers.length){if(money<1600){showToast('تحتاج 1,600 دج لشراء الدراجة الأولى.');return;}driver={id:1,name:'السائق الرئيسي',level:1,deliveries:0,earnings:0,bike:true};delivery.drivers.push(driver);delivery.selectedDriverId=1;delivery.bikeOwned=true;money-=1600;recordFinance('expense','upgrades','شراء أول دراجة توصيل',1600);}else{if(!driver){showToast('اختر سائقاً أولاً.');return;}if(driver.bike)return;if(money<1600){showToast('تحتاج 1,600 دج لشراء الدراجة.');return;}money-=1600;driver.bike=true;recordFinance('expense','upgrades','شراء دراجة للسائق '+driver.name,1600);delivery.bikeOwned=true;}saveGameState();updateHud();refreshDeliveryPanel();showToast('تم تجهيز دراجة السائق بنجاح.');});
deliveryPanel.querySelector<HTMLButtonElement>('#delivery-hire-driver')!.addEventListener('click',()=>{if(delivery.drivers.length>=4){showToast('وصل الأسطول إلى الحد الأقصى: 4 سائقين.');return;}if(money<1200){showToast('تحتاج 1,200 دج لتوظيف سائق.');return;}const names=['ياسين','نذير','أمين','بلال','سليم','مراد','فارس','كمال'];const used=new Set(delivery.drivers.map(d=>d.name));const name=names.find(n=>!used.has(n))||('سائق '+(delivery.drivers.length+1));const id=Math.max(0,...delivery.drivers.map(d=>d.id))+1;money-=1200;delivery.drivers.push({id,name,level:1,deliveries:0,earnings:0,bike:false});delivery.selectedDriverId=id;recordFinance('expense','payroll','توظيف سائق توصيل '+name,1200);saveGameState();updateHud();refreshDeliveryPanel();showToast('تم توظيف '+name+'! اشترِ له دراجة ليبدأ العمل.');});
deliveryPanel.querySelector<HTMLButtonElement>('#delivery-upgrade-driver')!.addEventListener('click',()=>{const driver=delivery.drivers.find(d=>d.id===delivery.selectedDriverId);if(!driver){showToast('اختر سائقاً أولاً.');return;}if(driver.level>=3){showToast('السائق وصل إلى أعلى مستوى.');return;}if(money<1400){showToast('تحتاج 1,400 دج للترقية.');return;}money-=1400;driver.level++;recordFinance('expense','upgrades','تدريب وترقية '+driver.name+' إلى المستوى '+driver.level,1400);saveGameState();updateHud();refreshDeliveryPanel();showToast('ترقية ناجحة! أصبح '+driver.name+' في المستوى '+driver.level+'.');});
deliveryPanel.querySelector<HTMLElement>('#delivery-fleet')!.addEventListener('click',event=>{const target=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-driver-id]');if(!target)return;delivery.selectedDriverId=Number(target.dataset.driverId)||0;saveGameState();refreshDeliveryPanel();});
deliveryPanel.querySelector<HTMLButtonElement>('#delivery-action')!.addEventListener('click',()=>{if(delivery.active){showToast('السائق في الطريق؛ انتظر حتى يعود.');return;}const driver=delivery.drivers.find(d=>d.id===delivery.selectedDriverId);if(!driver||!driver.bike){showToast('اختر سائقاً مجهزاً بدراجة أولاً.');return;}if(!delivery.pending){showToast('لا يوجد طلب جاهز حالياً.');return;}const job=delivery.pending;const total=job.order.reduce((sum,line)=>sum+line.price*line.quantity,0);if(!prepareDeliveryJob(job))return;if(money<45){showToast('تحتاج 45 دج للوقود قبل الانطلاق.');return;}money-=45;recordFinance('expense','supplies','وقود رحلة توصيل إلى '+job.neighborhood,45);delivery.active=job;delivery.activeDriverId=driver.id;delivery.selectedDriverId=driver.id;delivery.pending=null;delivery.timeLeft=Math.max(13,27+Math.floor(Math.random()*8)-(driver.level-1)*5);delivery.tripDuration=delivery.timeLeft;courierHandoffTime=0;courierRecipient.visible=false;courierHandoffPackage.visible=false;courierCargo.visible=true;courierBike.visible=true;updateHud();saveGameState();refreshDeliveryPanel();showToast('انطلق السائق نحو بلدية '+job.neighborhood+'! الطلبية: '+total+' دج.');});
app.append(managementButton,managementPanel);
managementButton.addEventListener('click',()=>managementPanel.classList.toggle('hidden'));
managementPanel.querySelector('#management-close')!.addEventListener('click',()=>managementPanel.classList.add('hidden'));
managementPanel.querySelector<HTMLButtonElement>('#branch-manage-toggle')!.addEventListener('click',()=>openBranchPanel());
managementPanel.querySelector<HTMLButtonElement>('#finance-toggle')!.addEventListener('click',()=>{
 const panel=managementPanel.querySelector<HTMLElement>('#finance-panel')!;
 panel.classList.toggle('hidden');refreshFinancePanel();
});
const competitionToggle=managementPanel.querySelector<HTMLButtonElement>('#competition-toggle')!;
const competitionPanel=managementPanel.querySelector<HTMLElement>('#competition-panel')!;
competitionToggle.addEventListener('click',()=>{competitionPanel.classList.toggle('hidden');refreshCompetitionPanel();});
const brandToggle=managementPanel.querySelector<HTMLButtonElement>('#brand-toggle')!;
const brandPanel=managementPanel.querySelector<HTMLElement>('#brand-panel')!;
brandToggle.addEventListener('click',()=>{brandPanel.classList.toggle('hidden');refreshBrandPanel();});
managementPanel.querySelector<HTMLButtonElement>('#brand-save')!.addEventListener('click',()=>{
 const nameInput=brandPanel.querySelector<HTMLInputElement>('#brand-name')!;
 const sloganInput=brandPanel.querySelector<HTMLInputElement>('#brand-slogan')!;
 const name=nameInput.value.trim(),slogan=sloganInput.value.trim();
 if(name.length<2||name.length>28||slogan.length<2||slogan.length>56){showToast('اكتب اسماً من 2 إلى 28 حرفاً وشعاراً من 2 إلى 56 حرفاً.');return;}
 brand.name=name;brand.slogan=slogan;drawBrandIdentity();saveGameState();refreshBrandPanel();showToast('تم تحديث هوية العلامة التجارية على محلك وفروعك.');
});
managementPanel.querySelector<HTMLButtonElement>('#brand-campaign')!.addEventListener('click',()=>{
 if(brand.campaignTime>0){showToast('حملة العلامة التجارية ما زالت نشطة.');return;}
 if(money<2500){showToast('تحتاج 2,500 دج لإطلاق حملة العلامة التجارية.');return;}
 money-=2500;brand.awareness=Math.min(100000,brand.awareness+18);brand.campaignTime=180;recordFinance('expense','upgrades','حملة إشهارية للعلامة التجارية '+brand.name,2500);drawBrandIdentity();updateHud();refreshBrandPanel();showToast('انطلقت حملة '+brand.name+' في أحياء المدينة!');
});
managementPanel.querySelector<HTMLButtonElement>('#competition-advertise')!.addEventListener('click',()=>{
 if(money<1800){showToast('تحتاج 1,800 دج لإطلاق الحملة الإشهارية.');return;}
 money-=1800;competition.marketingTime=120;recordFinance('expense','upgrades','حملة إشهارية لمواجهة المنافسين',1800);
 showToast('انطلقت حملة الإشهار! سيلاحظ زبائن الحومة عروضك خلال الدقيقتين القادمتين.');
 updateHud();refreshCompetitionPanel();
});
managementPanel.querySelector<HTMLButtonElement>('#competition-quality')!.addEventListener('click',()=>{
 if(competition.qualityLevel>=5){showToast('وصلت جودة محلك إلى أعلى مستوى.');return;}
 if(money<5000){showToast('تحتاج 5,000 دج لتحسين الجودة.');return;}
 money-=5000;competition.qualityLevel++;recordFinance('expense','upgrades','تحسين جودة المحاجب · المستوى '+competition.qualityLevel,5000);
 showToast('تحسنت جودة محاجبك! أصبحت أكثر قدرة على منافسة المحلات الأخرى.');
 updateHud();refreshCompetitionPanel();
});
function averagePlayerPrice(){const values=Object.values(productMenu).map(item=>item.price);return values.reduce((sum,value)=>sum+value,0)/Math.max(1,values.length);}
function competitorAveragePrice(rival:Competitor){return Math.round(190*rival.priceFactor);}
function getCompetitionMetrics(){
 const ownPrice=averagePlayerPrice();
 const ownQuality=Math.min(5,3+competition.qualityLevel*.35+equipmentLevel*.08+staffMembers.length*.035+brandLevel()*.04);
 const ownRating=Math.min(100,reputation*.85+Math.min(10,completed/12));
 const ownPriceAppeal=Math.max(.65,Math.min(1.3,1+(ownPrice-Object.values(competition.competitors).reduce((sum,r)=>sum+competitorAveragePrice(r),0)/3)/-350));
 const ownAppeal=(ownRating*.55+ownQuality*8)*ownPriceAppeal*(competition.marketingTime>0?1.22:1)*(brand.campaignTime>0?1.12:1)*(1+brandLevel()*.075);
 const rivals=competition.competitors.map(rival=>{const rivalAppeal=(rival.reputation*.55+rival.quality*8)*Math.max(.65,Math.min(1.3,1+(competitorAveragePrice(rival)-ownPrice)/-350))*(rival.campaignTime>0?1.18:1);return {rival,appeal:rivalAppeal};});
 const total=ownAppeal+rivals.reduce((sum,item)=>sum+item.appeal,0);
 return {ownPrice,ownQuality,ownRating,ownShare:total?ownAppeal/total*100:0,rivals:rivals.map(item=>({...item,share:total?item.appeal/total*100:0}))};
}
function refreshCompetitionPanel(){
 const panel=managementPanel.querySelector<HTMLElement>('#competition-panel');if(!panel)return;
 const overview=panel.querySelector<HTMLElement>('#competition-overview')!;
 const list=panel.querySelector<HTMLElement>('#competitor-list')!;
 const metrics=getCompetitionMetrics();overview.innerHTML='';
 [{label:'متوسط سعرك',value:Math.round(metrics.ownPrice)+' دج'},{label:'جودة محلك',value:metrics.ownQuality.toFixed(1)+'/5'},{label:'حصتك التقديرية',value:metrics.ownShare.toFixed(1)+'%'},{label:'الإشهار',value:competition.marketingTime>0?Math.ceil(competition.marketingTime)+' ث':'غير نشط'}].forEach(item=>{const card=document.createElement('article');card.className='competition-metric';const label=document.createElement('small');label.textContent=item.label;const value=document.createElement('strong');value.textContent=item.value;card.append(label,value);overview.append(card);});
 list.innerHTML='';
 metrics.rivals.sort((a,b)=>b.share-a.share).forEach(({rival,share})=>{
  const card=document.createElement('article');card.className='competitor-card';
  const top=document.createElement('div');top.className='competitor-card-top';
  const name=document.createElement('strong');name.textContent='🏪 '+rival.name;
  const area=document.createElement('small');area.textContent='📍 '+rival.neighborhood;
  top.append(name,area);card.append(top);
  const facts=document.createElement('div');facts.className='competitor-facts';
  [{label:'متوسط السعر',value:competitorAveragePrice(rival)+' دج'},{label:'الجودة',value:rival.quality.toFixed(1)+'/5'},{label:'السمعة',value:rival.reputation+'%'},{label:'المخزون',value:rival.stock+' وجبة'},{label:'زبائن خدمهم',value:rival.customers.toLocaleString('fr-FR')},{label:'مبيعات تراكمية',value:rival.sales.toLocaleString('fr-FR')+' دج'},{label:'حصة السوق',value:share.toFixed(1)+'%'}].forEach(item=>{const fact=document.createElement('div');fact.className='competitor-fact';const label=document.createElement('small');label.textContent=item.label;const value=document.createElement('b');value.textContent=item.value;fact.append(label,value);facts.append(fact);});
  card.append(facts);
  const track=document.createElement('div');track.className='competitor-share-track';const fill=document.createElement('span');fill.style.width=Math.max(2,share)+'%';track.append(fill);card.append(track);
  const trend=document.createElement('small');trend.className='competitor-trend';trend.textContent=rival.campaignTime>0?'📣 عرض إشهاري نشط':rival.stock<8?'⚠️ مخزونه شبه منتهٍ':'السوق يتغير حسب الأسعار والجودة والسمعة';card.append(trend);list.append(card);
 });
 const ad=panel.querySelector<HTMLButtonElement>('#competition-advertise')!;ad.disabled=money<1800||competition.marketingTime>0;ad.textContent=competition.marketingTime>0?'📣 الحملة نشطة · '+Math.ceil(competition.marketingTime)+' ثانية':'📣 حملة إشهارية · 1,800 دج';
 const quality=panel.querySelector<HTMLButtonElement>('#competition-quality')!;quality.disabled=money<5000||competition.qualityLevel>=5;quality.textContent=competition.qualityLevel>=5?'⭐ الجودة القصوى · 5/5':'⭐ تحسين الجودة · 5,000 دج ('+competition.qualityLevel+'/5)';
 const feedback=panel.querySelector<HTMLElement>('#competition-feedback')!;
 feedback.textContent=metrics.ownShare>=40?'أداؤك قوي! حافظ على الجودة والمخزون لتوسيع حصتك.':metrics.ownShare>=30?'منافسة متوازنة؛ الإشهار أو تحسين الجودة قد يرفعان إقبال الزبائن.':'المنافسون يجذبون حصة أكبر حالياً؛ راجع أسعارك وجودة منتجاتك.';
}
function brandLevel(){return brand.awareness>=260?4:brand.awareness>=140?3:brand.awareness>=65?2:brand.awareness>=20?1:0;}
function loyaltyTier(visits:number){return visits>=25?{name:'VIP الماسي',discount:.06,icon:'💎'}:visits>=12?{name:'ذهبي',discount:.04,icon:'🥇'}:visits>=5?{name:'فضي',discount:.02,icon:'🥈'}:{name:'جديد',discount:0,icon:'🎟️'};}
function brandLevelName(){return ['علامة جديدة','معروفة في الحومة','منتج بإمضاء العلامة','شهرة على مستوى المدينة','علامة أسطورية'][brandLevel()];}
function refreshBrandPanel(){
 const panel=managementPanel.querySelector<HTMLElement>('#brand-panel');if(!panel)return;
 const level=brandLevel(),next=[20,65,140,260][level]??260;
 const title=panel.querySelector<HTMLElement>('#brand-level');if(title)title.textContent=brandLevelName()+' · المستوى '+level+'/4';
 const awareness=panel.querySelector<HTMLElement>('#brand-awareness');if(awareness)awareness.textContent=brand.awareness.toLocaleString('fr-FR')+' / '+(level>=4?'MAX':next)+' نقطة شهرة';
 const fill=panel.querySelector<HTMLElement>('#brand-progress-fill');if(fill){const base=[0,20,65,140,260][level]??260;fill.style.width=(level>=4?100:Math.max(0,Math.min(100,(brand.awareness-base)/(next-base)*100)))+'%';}
 const stats=panel.querySelector<HTMLElement>('#brand-stats');if(stats){stats.innerHTML='';[{label:'طلبات بالاسم',value:brand.requests},{label:'مبيعات العلامة',value:brand.sales},{label:'زبائن جدد بالتوصية',value:brand.referrals}].forEach(item=>{const card=document.createElement('div');card.className='brand-stat';const label=document.createElement('small');label.textContent=item.label;const value=document.createElement('strong');value.textContent=item.value.toLocaleString('fr-FR');card.append(label,value);stats.append(card);});}
 const name=panel.querySelector<HTMLInputElement>('#brand-name')!;if(document.activeElement!==name)name.value=brand.name;
 const slogan=panel.querySelector<HTMLInputElement>('#brand-slogan')!;if(document.activeElement!==slogan)slogan.value=brand.slogan;
 const previewName=panel.querySelector<HTMLElement>('#brand-preview-name');if(previewName)previewName.textContent=brand.name;
 const previewSlogan=panel.querySelector<HTMLElement>('#brand-preview-slogan');if(previewSlogan)previewSlogan.textContent=brand.slogan;
 const campaign=panel.querySelector<HTMLButtonElement>('#brand-campaign')!;campaign.disabled=money<2500||brand.campaignTime>0;campaign.textContent=brand.campaignTime>0?'📣 حملة العلامة نشطة · '+Math.ceil(brand.campaignTime)+' ث':'📣 إشهار العلامة · 2,500 دج';
 const explanation=panel.querySelector<HTMLElement>('#brand-explanation')!;
 explanation.textContent=level<2?'قدّم خدمة ممتازة وارفع شهرة العلامة. عند المستوى 2 سيبدأ الزبائن بطلب محاجبك بالاسم.':level<3?'الزبائن بدأوا يطلبون منتجاتك بالاسم؛ واصل بناء السمعة للوصول إلى أحياء المدينة.':level<4?'علامتك مشهورة في المدينة. الزبائن يوصون بها وتستفيد فروعك من قوة الاسم.':'أصبحت علامتك أسطورية! حافظ على الجودة والخدمة في كل الفروع.';
}
function drawBrandIdentity(){
 const draw=(ctx:CanvasRenderingContext2D,width:number,height:number,subtitle:string)=>{
  const gradient=ctx.createLinearGradient(0,0,width,height);gradient.addColorStop(0,'#173d30');gradient.addColorStop(.55,'#28563d');gradient.addColorStop(1,'#132c25');ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='#d9b36a';ctx.lineWidth=7;ctx.strokeRect(9,9,width-18,height-18);
  const cx=height*.52,cy=height*.5,r=height*.34;ctx.fillStyle='#f0d49a';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#75452b';ctx.beginPath();ctx.ellipse(cx,cy+height*.045,r*.66,r*.34,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#75452b';ctx.lineWidth=4;for(let n=0;n<3;n++){ctx.beginPath();ctx.moveTo(cx+(n-1)*height*.1,cy-height*.12);ctx.bezierCurveTo(cx+(n-1)*height*.18,cy-height*.28,cx+(n-1)*height*.02,cy-height*.28,cx+(n-1)*height*.08,cy-height*.37);ctx.stroke();}
  ctx.textAlign='center';ctx.fillStyle='#fff0d0';ctx.font=`bold ${Math.round(height*.34)}px Cairo,sans-serif`;ctx.fillText(brand.name,width*.59,height*.47,width*.76);
  ctx.fillStyle='#e9ca8d';ctx.font=`bold ${Math.round(height*.13)}px Cairo,sans-serif`;ctx.fillText(subtitle||brand.slogan,width*.59,height*.77,width*.75);
 };
 draw(brandSignCtx,640,150,brand.slogan);brandSignTexture.needsUpdate=true;
 branchWorlds.forEach(world=>{draw(world.signContext,640,150,getBranchName(world.id));world.signTexture.needsUpdate=true;});
 packageBrandCtx.clearRect(0,0,512,256);packageBrandCtx.fillStyle='#f4dfb8';packageBrandCtx.fillRect(0,0,512,256);packageBrandCtx.strokeStyle='#79502d';packageBrandCtx.lineWidth=12;packageBrandCtx.strokeRect(8,8,496,240);packageBrandCtx.fillStyle='#75452b';packageBrandCtx.textAlign='center';packageBrandCtx.font='bold 54px Cairo,sans-serif';packageBrandCtx.fillText(brand.name,256,112,460);packageBrandCtx.fillStyle='#9a6a39';packageBrandCtx.font='bold 30px Cairo,sans-serif';packageBrandCtx.fillText('🥘 '+brand.slogan,256,178,460);packageBrandTexture.needsUpdate=true;refreshCourierBrand();
}
let brandUiRefresh=0;
function updateBrand(dt:number){
 if(!started)return;
 const before=Math.ceil(brand.campaignTime);brand.campaignTime=Math.max(0,brand.campaignTime-dt);
 if(Math.ceil(brand.campaignTime)!==before){brandUiRefresh-=dt;if(brandUiRefresh<=0){brandUiRefresh=1;refreshBrandPanel();}}
}
function updateCompetition(dt:number){
 if(!started)return;
 competition.marketingTime=Math.max(0,competition.marketingTime-dt);
 competition.marketCycle+=dt;
 for(const rival of competition.competitors)rival.campaignTime=Math.max(0,rival.campaignTime-dt);
 if(competition.marketCycle<60)return;
 competition.marketCycle-=60;
 for(const rival of competition.competitors){
  const meals=rival.stock>0?Math.min(rival.stock,3+Math.floor(Math.random()*5)):0;
  rival.stock-=meals;rival.customers+=meals?1+Math.floor(meals/2):0;
  rival.sales+=meals*Math.round(averagePlayerPrice()*rival.priceFactor);
  rival.reputation=Math.max(35,Math.min(98,rival.reputation+(Math.random()>.52?1:-1)));
  rival.quality=Math.max(2,Math.min(5,Math.round((rival.quality+(Math.random()-.5)*.08)*10)/10));
  rival.priceFactor=Math.max(.78,Math.min(1.32,Math.round((rival.priceFactor+(Math.random()-.5)*.035)*100)/100));
  if(rival.stock<12)rival.stock+=18+Math.floor(Math.random()*13);
  if(Math.random()<.16)rival.campaignTime=35;
 }
 saveGameState();refreshCompetitionPanel();
}
function refreshDeliveryPanel(){
 delivery.bikeOwned=delivery.drivers.some(d=>d.bike);
 const municipalityGrid=deliveryPanel.querySelector<HTMLElement>('#municipality-grid');if(municipalityGrid)municipalityGrid.querySelectorAll<HTMLButtonElement>('[data-municipality]').forEach(button=>{const selected=(button.dataset.municipality||'')===delivery.selectedMunicipality;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});
 const stats=deliveryPanel.querySelector<HTMLElement>('#delivery-stats')!;stats.innerHTML='';
 [{label:'طلبات مكتملة',value:String(delivery.completed)},{label:'إجمالي المقبوضات',value:delivery.revenue.toLocaleString('fr-FR')+' دج'},{label:'السائقون / الدراجات',value:delivery.drivers.length+' / '+delivery.drivers.filter(d=>d.bike).length}].forEach(item=>{const card=document.createElement('div');card.className='delivery-stat';const small=document.createElement('small');small.textContent=item.label;const strong=document.createElement('strong');strong.textContent=item.value;card.append(small,strong);stats.append(card);});
 const fleet=deliveryPanel.querySelector<HTMLElement>('#delivery-fleet')!;fleet.innerHTML='';
 delivery.drivers.forEach(driver=>{const card=document.createElement('button');card.type='button';card.className='delivery-driver-card'+(driver.id===delivery.selectedDriverId?' selected':'');card.dataset.driverId=String(driver.id);const busy=delivery.active&&delivery.activeDriverId===driver.id;card.innerHTML='<span class="driver-avatar">🧑‍✈️</span><span class="driver-info"><strong></strong><small></small></span><span class="driver-level"></span>';card.querySelector('strong')!.textContent=driver.name;card.querySelector('small')!.textContent=(driver.bike?'🛵 دراجة جاهزة':'🚫 بلا دراجة')+' · '+(busy?'في رحلة':'متاح')+' · '+driver.deliveries+' رحلة';card.querySelector('.driver-level')!.textContent='مستوى '+driver.level;fleet.append(card);});
 const status=deliveryPanel.querySelector<HTMLElement>('#delivery-status')!;const action=deliveryPanel.querySelector<HTMLButtonElement>('#delivery-action')!;const buy=deliveryPanel.querySelector<HTMLButtonElement>('#delivery-bike-buy')!;const hire=deliveryPanel.querySelector<HTMLButtonElement>('#delivery-hire-driver')!;const upgrade=deliveryPanel.querySelector<HTMLButtonElement>('#delivery-upgrade-driver')!;
 const selected=delivery.drivers.find(d=>d.id===delivery.selectedDriverId);hire.disabled=delivery.drivers.length>=4;hire.textContent=delivery.drivers.length>=4?'اكتمل الأسطول · 4 سائقين':'＋ توظيف سائق · 1,200 دج';
 buy.disabled=!!selected&&selected.bike;buy.textContent=!selected?'شراء أول دراجة · 1,600 دج':selected.bike?'✓ دراجة '+selected.name+' جاهزة':'شراء دراجة للسائق · 1,600 دج';
 upgrade.disabled=!selected||selected.level>=3;upgrade.textContent=!selected?'ترقية السائق':selected.level>=3?'★ أعلى مستوى للسائق':'ترقية '+selected.name+' · 1,400 دج';
 
 if(delivery.active&&delivery.timeLeft>0){const pct=Math.round(100*(1-delivery.timeLeft/Math.max(1,delivery.tripDuration||delivery.timeLeft))),driver=delivery.drivers.find(d=>d.id===delivery.activeDriverId);status.textContent='🛵 '+(driver?.name||'السائق')+' في الطريق إلى بلدية '+delivery.active.neighborhood+' · '+delivery.active.customer+'\\nتقدم الرحلة: '+pct+'% · '+Math.ceil(delivery.timeLeft)+' ثانية متبقية';action.disabled=true;action.textContent='السائق في الطريق…';return;}
 if(delivery.active){status.textContent='🏁 وصل '+(delivery.drivers.find(d=>d.id===delivery.activeDriverId)?.name||'السائق')+' إلى بلدية '+delivery.active.neighborhood+'؛ لافتة الترحيب والمشهد المحلي ظاهران أثناء التسليم.';action.disabled=true;action.textContent='تسليم الطلب جارٍ…';return;}
 if(delivery.pending){const job=delivery.pending,total=job.order.reduce((sum,line)=>sum+line.price*line.quantity,0),prepared=job.prepared===true;status.textContent=(prepared?'📦 الطرد جاهز ومغلق':'🥘 يجري تجهيز وتغليف الطلب')+' · '+job.customer+' · بلدية '+job.neighborhood+'\\n'+job.order.map(line=>line.name+' × '+line.quantity).join('، ')+'\\nقيمة الوجبات '+total+' دج + 100 دج توصيل';action.disabled=!selected||!selected.bike;action.textContent=selected?.bike?(prepared?'إرسال '+selected.name+' للتوصيل':'تجهيز الطرد وإرسال '+selected.name):selected?'جهّز دراجة للسائق':'اشترِ دراجة لاستلام الطلب';return;}
 status.textContent='لا يوجد طلب جديد الآن. الطلب القادم خلال '+Math.ceil(delivery.nextIn)+' ثانية.'+(delivery.drivers.length?'':' · اشترِ دراجة أو وظّف سائقاً حتى تتمكن من إرسال الطلبات.');action.disabled=true;action.textContent='بانتظار طلب جديد';
}
function finishDelivery(job:DeliveryJob){const food=job.order.reduce((sum,line)=>sum+line.price*line.quantity,0),driver=delivery.drivers.find(d=>d.id===delivery.activeDriverId),tip=Math.random()<Math.min(.82,.48+(driver?.level||1)*.1)?20+Math.floor(Math.random()*61):0,payment=food+100+tip,wage=driver?40+driver.level*15:0;delivery.active=null;delivery.activeDriverId=0;delivery.timeLeft=0;delivery.tripDuration=0;delivery.completed++;delivery.revenue+=payment;if(driver){driver.deliveries++;driver.earnings+=wage;}const courierEmployee=staffMembers.find(item=>item.role==='موظف التوصيل');if(courierEmployee)grantStaffExperience(courierEmployee,10);money+=payment;completed++;xp+=Math.max(8,Math.round(food/40));reputation=Math.min(100,reputation+(tip?1:0));brand.awareness=Math.min(100000,brand.awareness+2);brand.sales++;recordFinance('income','sales','توصيل إلى بلدية '+job.neighborhood+' · '+job.customer,payment);if(wage){money-=wage;recordFinance('expense','payroll','أجرة رحلة '+(driver?.name||'السائق'),wage);}delivery.bikeOwned=delivery.drivers.some(d=>d.bike);saveGameState();showToast('اكتمل التوصيل في بلدية '+job.neighborhood+'! تسلّم '+job.customer+' الطلب مع '+(driver?.name||'السائق')+'. المقبوضات '+payment+' دج · أجرة السائق '+wage+' دج'+(tip?' · إكرامية '+tip+' دج':'')+'.');courierHandoffTime=0;courierHandoffElapsed=0;courierRecipient.visible=false;courierHandoffPackage.visible=false;courierDropMarker.visible=false;courierArrivalScene.visible=false;courierArrivalName='';courierCargo.visible=false;deliveryPackingParcel.visible=false;updateHud();refreshDeliveryPanel();}
function updateDelivery(dt:number){if(!started)return;if(delivery.active){if(delivery.timeLeft>0){const previous=Math.ceil(delivery.timeLeft);delivery.timeLeft=Math.max(0,delivery.timeLeft-dt);if(delivery.timeLeft===0){courierHandoffTime=3.2;courierHandoffElapsed=0;showToast('وصل السائق إلى بلدية '+delivery.active.neighborhood+'؛ لافتة الترحيب ظاهرة الآن.');}if(Math.ceil(delivery.timeLeft)!==previous)refreshDeliveryPanel();}else if(courierHandoffTime>0){courierHandoffTime=Math.max(0,courierHandoffTime-dt);if(courierHandoffTime===0)finishDelivery(delivery.active);}return;}if(!delivery.pending){delivery.nextIn-=dt*getDeliveryDemandFactor();if(delivery.nextIn<=0){const neighborhoods=delivery.selectedMunicipality?[delivery.selectedMunicipality]:[...tlemcenMunicipalities];const names=['سليم','نذير','ياسين','مروان','أمين','كمال','فارس','بلال'];const ids:ProductId[]=['classic','chicken','meat','cheese','sardine','merguez','harissa'];const count=Math.random()<.35?2:1;const used=new Set<ProductId>();const order:OrderLine[]=[];for(let n=0;n<count;n++){let id=ids[Math.floor(Math.random()*ids.length)];while(used.has(id))id=ids[Math.floor(Math.random()*ids.length)];used.add(id);order.push({id,name:productMenu[id].name,quantity:1+Math.floor(Math.random()*2),price:productMenu[id].price});}delivery.pending={id:Date.now(),neighborhood:neighborhoods[Math.floor(Math.random()*neighborhoods.length)],customer:names[Math.floor(Math.random()*names.length)],order,createdAt:Date.now(),prepared:false};delivery.nextIn=110+Math.floor(Math.random()*61);saveGameState();refreshDeliveryPanel();refreshDeliveryBoard();showToast('طلب توصيل جديد من بلدية '+delivery.pending.neighborhood+'! افتح إدارة المحل.');}}}
function refreshFinancePanel(){
 const panel=managementPanel.querySelector<HTMLElement>('#finance-panel');if(!panel)return;
 const metrics=panel.querySelector<HTMLElement>('#finance-metrics')!;
 metrics.innerHTML='';
 const expenses=finance.supplies+finance.payroll+finance.upgrades;
 const cards=[
  {label:'إجمالي المبيعات',value:finance.sales,kind:'income'},
  {label:'تكاليف التموين',value:finance.supplies,kind:'expense'},
  {label:'أجور العمال',value:finance.payroll,kind:'expense'},
  {label:'التطويرات',value:finance.upgrades,kind:'expense'},
  {label:'صافي التشغيل',value:finance.sales-expenses,kind:finance.sales-expenses>=0?'income':'expense'},
  {label:'المكافآت',value:finance.rewards,kind:'reward'}
 ];
 cards.forEach(item=>{
  const card=document.createElement('article');card.className='finance-metric '+item.kind;
  const label=document.createElement('small');label.textContent=item.label;
  const value=document.createElement('strong');value.textContent=item.value.toLocaleString('fr-FR')+' دج';
  card.append(label,value);metrics.append(card);
 });
 const list=panel.querySelector<HTMLElement>('#finance-transactions')!;list.innerHTML='';
 const recent=finance.entries.slice(-10).reverse();
 if(!recent.length){const empty=document.createElement('small');empty.className='finance-empty';empty.textContent='لا توجد حركات بعد. ابدأ البيع أو اشترِ المكونات لتظهر حسابات المحل هنا.';list.append(empty);}
 recent.forEach(entry=>{
  const row=document.createElement('div');row.className='finance-entry '+entry.kind;
  const label=document.createElement('span');label.textContent=entry.label;
  const amount=document.createElement('b');amount.textContent=(entry.kind==='income'?'+':'−')+entry.amount.toLocaleString('fr-FR')+' دج';
  row.append(label,amount);list.append(row);
 });
}
function getEmpireBranch(id:number):BranchState{return id===2?branch:empireBranches.find(item=>item.id===id)!;}
function getBranchWorld(id:number){return branchWorlds.find(item=>item.id===id)!;}
function updateOneBranchVisual(id:number){
 const state=getEmpireBranch(id),world=getBranchWorld(id);
 world.left.position.x=state.open?-1.18:-.52;world.right.position.x=state.open?1.18:.52;
 const lampMaterial=world.lamp.material as THREE.MeshStandardMaterial;
 lampMaterial.color.set(state.open?'#55c77b':'#c85b43');
 lampMaterial.emissive.set(state.open?'#1e6b36':'#68251c');
 lampMaterial.emissiveIntensity=state.open?.65:.18;
 world.signContext.fillStyle=state.open?'#244a32':'#493326';
 world.signContext.fillRect(0,0,640,150);world.signContext.fillStyle='#ffebc4';
 world.signContext.font='bold 58px Cairo,sans-serif';world.signContext.textAlign='center';
 world.signContext.fillText(state.open?'فرع المحاجب · مفتوح':'فرع جديد · قريباً',320,98);
 world.signTexture.needsUpdate=true;
}
function updateBranchStoreVisual(){branchWorlds.forEach(world=>updateOneBranchVisual(world.id));}
updateBranchStoreVisual();
function recordFinance(kind:'income'|'expense',category:FinanceCategory,label:string,amount:number){
 const value=Math.max(0,Math.round(amount));if(!value)return;
 if(category==='sales')finance.sales+=value;
 else if(category==='supplies')finance.supplies+=value;
 else if(category==='payroll')finance.payroll+=value;
 else if(category==='upgrades')finance.upgrades+=value;
 else finance.rewards+=value;
 finance.entries.push({kind,category,label,amount:value,at:Date.now()});
 if(finance.entries.length>30)finance.entries.splice(0,finance.entries.length-30);
 saveGameState();refreshFinancePanel();
}
function refreshManagement(){
 const low=lowIngredients();
 let eventPanel=managementPanel.querySelector<HTMLElement>('#neighborhood-event-panel');
 if(!eventPanel){eventPanel=document.createElement('section');eventPanel.id='neighborhood-event-panel';eventPanel.className='neighborhood-event-panel';managementPanel.prepend(eventPanel);}
 eventPanel.innerHTML='';
 const eventTitle=document.createElement('strong');eventTitle.textContent=activeNeighborhoodEvent?activeNeighborhoodEvent.title:'🏘️ أخبار الحومة';eventPanel.append(eventTitle);
 const eventDescription=document.createElement('span');eventDescription.textContent=activeNeighborhoodEvent?activeNeighborhoodEvent.description:'لا يوجد حدث الآن. ترقّب حركة الحومة؛ الأحداث تتغير أثناء اللعب.';eventPanel.append(eventDescription);
 const eventTimer=document.createElement('small');eventTimer.textContent=activeNeighborhoodEvent?'ينتهي الحدث بعد '+Math.ceil(neighborhoodEventTime)+' ثانية':'الحدث القادم خلال '+Math.max(0,Math.ceil(nextNeighborhoodEvent))+' ثانية';eventPanel.append(eventTimer);
 let loyaltyPanel=managementPanel.querySelector<HTMLElement>('#customer-loyalty-panel');
 if(!loyaltyPanel){loyaltyPanel=document.createElement('section');loyaltyPanel.id='customer-loyalty-panel';loyaltyPanel.className='customer-loyalty-panel';managementPanel.append(loyaltyPanel);}
 const loyalEntries=Object.entries(customerProfiles).filter(([,profile])=>profile.visits>0).sort((a,b)=>b[1].visits-a[1].visits).slice(0,5);
 const loyalTotal=Object.keys(customerProfiles).filter(name=>customerProfiles[name].visits>0).length;
 loyaltyPanel.innerHTML='';
 const loyaltyTitle=document.createElement('strong');loyaltyTitle.textContent='💳 بطاقات الولاء وVIP · '+loyalTotal+' زبون';loyaltyPanel.append(loyaltyTitle);
 const tierSummary=document.createElement('div');tierSummary.className='loyalty-tier-summary';tierSummary.innerHTML='<span>🥈 فضي · 5 زيارات · خصم 2%</span><span>🥇 ذهبي · 12 زيارة · خصم 4%</span><span>💎 VIP · 25 زيارة · خصم 6%</span>';loyaltyPanel.append(tierSummary);
 const packagingInfo=document.createElement('div');packagingInfo.className='packaging-info';packagingInfo.innerHTML='<strong>🥡 تغليف العلامة التجارية</strong><small>كل طلب جاهز يُسلّم في كيس ورقي يحمل اسم وشعار محلك، مع ختم بصري موحّد للفروع.</small>';loyaltyPanel.append(packagingInfo);
 if(!loyalEntries.length){const empty=document.createElement('small');empty.textContent='اهتم بجودة المحاجب وسرعة الخدمة ليعود الزبائن مرة أخرى.';loyaltyPanel.append(empty);}
 const prestigePanel=document.createElement('section');prestigePanel.className='prestige-guest-panel';const prestigeTitle=document.createElement('strong');prestigeTitle.textContent='👑 سجل الضيوف المميزين والطلبيات الكبيرة';prestigePanel.append(prestigeTitle);const prestigeEntries=Object.entries(customerProfiles).filter(([,profile])=>(profile.prestigeVisits??0)>0).sort((a,b)=>(b[1].prestigeVisits??0)-(a[1].prestigeVisits??0)).slice(0,4);if(!prestigeEntries.length){const hint=document.createElement('small');hint.textContent='قد يزورك صانع محتوى أو رجل أعمال أو ذواق معروف. قدّم أفضل خدمة لتحصل على إكرامية وسمعة إضافية.';prestigePanel.append(hint);}else prestigeEntries.forEach(([name,profile])=>{const row=document.createElement('div');row.className='prestige-guest-row';const guest=document.createElement('span');guest.textContent='👑 '+name;const visits=document.createElement('b');visits.textContent=(profile.prestigeVisits??0)+' زيارة مميزة';row.append(guest,visits);prestigePanel.append(row);});loyaltyPanel.append(prestigePanel);
 loyalEntries.forEach(([name,profile])=>{const row=document.createElement('article');row.className='loyal-customer-row vip-card '+(profile.visits>=25?'vip-diamond':profile.visits>=12?'vip-gold':profile.visits>=5?'vip-silver':'');const tier=loyaltyTier(profile.visits);const identity=document.createElement('div');identity.className='vip-card-identity';const label=document.createElement('strong');label.textContent=name;const detail=document.createElement('small');detail.textContent=tier.icon+' '+tier.name+' · '+profile.visits+' زيارة';identity.append(label,detail);const balance=document.createElement('div');balance.className='vip-card-balance';const points=document.createElement('b');points.textContent=(profile.points??0)+'/10 نقطة';const reward=document.createElement('small');reward.textContent=(profile.freeMeals??0)+' وجبة مجانية';balance.append(points,reward);const rating=document.createElement('span');rating.className='vip-card-rating';rating.textContent='★'.repeat(profile.lastRating)+'☆'.repeat(5-profile.lastRating);row.append(identity,balance,rating);loyaltyPanel.append(row);});
 const stockBadge=managementButton.querySelector<HTMLElement>('#stock-warning-badge');
 const stockAlert=managementPanel.querySelector<HTMLElement>('#stock-alert');
 if(stockBadge){stockBadge.classList.toggle('hidden',low.length===0);stockBadge.textContent=low.length?String(low.length):'!';}
 if(stockAlert){stockAlert.classList.toggle('hidden',low.length===0);stockAlert.classList.toggle('out-of-stock',low.some(id=>ingredientStock[id]===0));stockAlert.textContent=low.length?'تنبيه المخزون: '+low.map(id=>ingredientLabels[id]+' ('+ingredientStock[id]+')').join('، ')+'. اشترِ النواقص قبل قبول طلب يحتاجها.':'';}
 const ingredientList=managementPanel.querySelector<HTMLElement>('#ingredient-list');
 if(ingredientList){ingredientList.innerHTML='';(Object.keys(ingredientLabels) as IngredientId[]).forEach(id=>{const row=document.createElement('div');row.className='ingredient-row';const info=document.createElement('span');info.textContent=ingredientLabels[id]+': '+ingredientStock[id]+' وحدة';row.append(info);ingredientList.append(row);});}
 const unlockList=managementPanel.querySelector<HTMLElement>('#unlock-list');
 if(unlockList){unlockList.innerHTML='';const title=document.createElement('strong');title.textContent='تطويرات تُفتح مع تقدمك';unlockList.append(title);griddleUpgrades.forEach(item=>{const row=document.createElement('div');row.className='unlock-row'+(playerLevel>=item.required?' available':' locked');const name=document.createElement('b');name.textContent=item.name;const detail=document.createElement('span');detail.textContent=playerLevel>=item.required?item.benefit+' · '+item.cost+' دج':'يفتح في المستوى '+item.required;const state=document.createElement('small');state.textContent=equipmentLevel>=item.level?'تم الشراء':playerLevel>=item.required?'متاح للشراء':'مقفل';row.append(name,detail,state);unlockList.append(row);});}
 const shopList=managementPanel.querySelector<HTMLElement>('#shop-upgrade-list');if(shopList){shopList.innerHTML='';shopUpgradeCatalog.forEach(item=>{const row=document.createElement('div');row.className='shop-upgrade-row';const info=document.createElement('div');const title=document.createElement('strong');title.textContent=item.name;const detail=document.createElement('small');detail.textContent=item.benefit;info.append(title,detail);const button=document.createElement('button');button.type='button';const bought=purchasedShopUpgrades.has(item.id);button.textContent=bought?'تم الشراء':'شراء · '+item.cost+' دج';button.disabled=bought||money<item.cost;button.addEventListener('click',()=>purchaseShopUpgrade(item.id));row.append(info,button);shopList.append(row);});}
 const upgradeButton=managementPanel.querySelector<HTMLButtonElement>('#upgrade-griddle');if(upgradeButton){const next=griddleUpgrades[equipmentLevel];upgradeButton.disabled=!next||playerLevel<next.required||money<next.cost;upgradeButton.textContent=!next?'اكتمل تطوير المطبخ':playerLevel<next.required?'يفتح التطوير التالي في المستوى '+next.required:'شراء '+next.name+' · '+next.cost+' دج';}
 const payrollStatus=managementPanel.querySelector<HTMLElement>('#payroll-status');if(payrollStatus)payrollStatus.textContent=`راتب الموظف: ${salaryPerWorker} دج كل 90 ثانية · الدفعة القادمة بعد ${Math.ceil(payrollTimer)} ثانية`;
 const staffList=managementPanel.querySelector<HTMLElement>('#staff-list');if(staffList){staffList.innerHTML='';staffMembers.forEach(worker=>{const card=document.createElement('div');card.className='staff-card';card.dataset.staffId=String(worker.id);const info=document.createElement('span');info.textContent=worker.name+' · '+worker.role+' · '+worker.morale+'%';const task=document.createElement('small');task.className='staff-task-status';task.textContent='📍 '+worker.taskLabel;const summary=staffTaskSummary(worker);const meta=document.createElement('div');meta.className='staff-task-meta';meta.dataset.staffMeta=String(worker.id);meta.textContent=(summary.priority==='عالية'?'🔴 أولوية عالية':'🟢 أولوية عادية')+' · '+summary.state+' · '+summary.eta;const fatigueMeter=document.createElement('div');fatigueMeter.className='staff-fatigue-meter';fatigueMeter.title='مستوى الإرهاق';const fatigueFill=document.createElement('span');fatigueFill.className='staff-fatigue-fill';fatigueFill.style.width=worker.fatigue+'%';fatigueFill.classList.toggle('is-tired',worker.fatigue>=65);fatigueFill.classList.toggle('is-critical',worker.fatigue>=85);fatigueMeter.append(fatigueFill);const fatigueLabel=document.createElement('small');fatigueLabel.className='staff-fatigue-label';fatigueLabel.textContent='الإرهاق '+Math.round(worker.fatigue)+'%';const shiftMeta=document.createElement('small');shiftMeta.className='staff-shift-meta';shiftMeta.textContent=staffShiftStatus(worker);const skillMeta=document.createElement('small');skillMeta.className='staff-skill-meta';skillMeta.textContent=staffSkillLabel(worker);const leadershipMeta=document.createElement('small');leadershipMeta.className='staff-leadership-meta';leadershipMeta.textContent=staffLeadershipLabel(worker);const skillProgress=document.createElement('div');skillProgress.className='staff-skill-meter';skillProgress.title='تقدم خبرة الموظف';const skillFill=document.createElement('span');skillFill.className='staff-skill-fill';skillFill.style.width=staffSkillProgress(worker.experience).percent+'%';skillProgress.append(skillFill);const roleSelect=document.createElement('select');roleSelect.className='staff-role-select';roleSelect.disabled=!!staffMeeting?.active;staffRoles.forEach(role=>{const option=document.createElement('option');option.value=role;option.textContent=role;option.selected=worker.role===role;option.disabled=staffMembers.some(other=>other.id!==worker.id&&other.role===role);roleSelect.append(option);});roleSelect.addEventListener('change',()=>{worker.role=roleSelect.value;worker.taskStage='idle';worker.taskTimer=18;delete worker.resumeTaskStage;delete worker.resumeTaskTimer;worker.target.copy(staffTarget(worker.role));worker.taskLabel='ينتقل إلى موقع العمل';const tool=worker.group.userData.cleaningTool as THREE.Group|undefined;if(worker.role==='عامل النظافة')attachCleanerTool(worker.group);else if(tool)tool.visible=false;if(worker.role==='موظف المشتريات')attachSupplyCrate(worker.group);if(worker.role==='موظف التوصيل')attachDeliveryClipboard(worker.group);else{const clipboard=worker.group.userData.deliveryClipboard as THREE.Group|undefined;if(clipboard)clipboard.visible=false;}saveGameState();refreshManagement();});const actions=document.createElement('div');actions.className='staff-actions';const supervisorButton=document.createElement('button');supervisorButton.type='button';supervisorButton.className='staff-supervisor-button';supervisorButton.textContent=worker.isSupervisor?'إعفاء من رئاسة القسم':staffMembers.some(member=>member.isSupervisor)?'تعيين كرئيس بديل':'تعيين رئيس القسم';supervisorButton.disabled=worker.level<3&&!worker.isSupervisor;supervisorButton.title=worker.level<3&&!worker.isSupervisor?'تحتاج إلى المستوى الثالث على الأقل':'تعيين أو إعفاء رئيس القسم';supervisorButton.addEventListener('click',()=>appointStaffSupervisor(worker.id));const meetingButton=worker.isSupervisor?document.createElement('button'):null;if(meetingButton){meetingButton.type='button';meetingButton.className='staff-meeting-button';meetingButton.textContent=staffMeeting?.active?'الاجتماع جارٍ…':'اجتماع الفريق';meetingButton.disabled=!!staffMeetingBlockReason(worker.id);meetingButton.title=staffMeetingBlockReason(worker.id)||'استدعاء اجتماع تنسيقي قصير للفريق';meetingButton.addEventListener('click',()=>startStaffMeeting(worker.id));}const rest=document.createElement('button');rest.type='button';rest.className='staff-rest-button';rest.textContent=worker.restTimer>0?(worker.group.position.distanceTo(staffRestSpot)>.8?'متجه للاستراحة':'في الاستراحة'):'إرسال للراحة';const urgentRest=staffHasUrgentWork(worker),restOccupied=staffRestOccupied(worker);rest.disabled=worker.restTimer>0||urgentRest||restOccupied||worker.taskStage==='teamMeeting';rest.textContent=worker.taskStage==='teamMeeting'?'في اجتماع الفريق':worker.restTimer>0?(worker.group.position.distanceTo(staffRestSpot)>.8?'متجه للاستراحة':'في الاستراحة'):urgentRest?'مشغول بمهمة عاجلة':restOccupied?'الاستراحة مشغولة':'إرسال للراحة';rest.title=urgentRest?'الموظف مرتبط بمهمة عاجلة حالياً':restOccupied?'موظف آخر يستريح حالياً':'إرسال الموظف إلى ركن الاستراحة';rest.addEventListener('click',()=>{if(worker.restTimer>0)return;if(staffHasUrgentWork(worker)){showToast('لا يمكن إيقاف هذا الموظف الآن؛ لديه مهمة عاجلة.');return;}if(staffRestOccupied(worker)){showToast('ركن الاستراحة مشغول؛ سيذهب الموظف بعد عودة زميله.');return;}worker.fatigue=Math.max(worker.fatigue,70);worker.restTimer=9;worker.restTravelTimer=0;worker.restReason='manager';worker.shiftElapsed=0;worker.shiftBreakPending=false;worker.taskLabel='يتوجه إلى ركن الاستراحة بأمر المدير';drawSpeechBubble(worker.bubble,'وصلني الأمر، نروح نرتاح شوية ونرجع.');saveGameState();refreshManagement();showToast('تم إرسال '+worker.name+' إلى الاستراحة.');});const slap=document.createElement('button');slap.type='button';slap.textContent='صفعة كرتونية';slap.addEventListener('click',()=>slapEmployee(worker.id));const fire=document.createElement('button');fire.type='button';fire.textContent='طرد';fire.addEventListener('click',()=>fireEmployee(worker.id));actions.append(supervisorButton);if(meetingButton)actions.append(meetingButton);actions.append(rest,slap,fire);card.append(info,task,meta,fatigueMeter,fatigueLabel,shiftMeta,skillMeta,leadershipMeta,skillProgress,roleSelect,actions);staffList.append(card);});if(!staffMembers.length)staffList.textContent='لا يوجد موظفون حالياً.';}
 const editor=managementPanel.querySelector<HTMLElement>('#price-editor');if(!editor)return;editor.innerHTML='';
 (Object.keys(productMenu) as ProductId[]).forEach(id=>{const row=document.createElement('label');row.className='price-row';const name=document.createElement('span');name.textContent=productMenu[id].name;const input=document.createElement('input');input.type='number';input.min='50';input.max='1000';input.step='10';input.value=String(productMenu[id].price);input.inputMode='numeric';input.setAttribute('aria-label','سعر '+productMenu[id].name);input.addEventListener('change',()=>{productMenu[id].price=Math.max(50,Math.min(1000,Math.round(Number(input.value)||productMenu[id].price)));input.value=String(productMenu[id].price);refreshCompetitionPanel();showToast('تم تحديث سعر '+productMenu[id].name);});row.append(name,input);editor.append(row);});
 refreshFinancePanel();refreshBrandPanel();
}

const marketPanel=document.createElement('section');
marketPanel.id='market-panel';marketPanel.className='hidden';
marketPanel.innerHTML='<div class="market-shell"><header class="market-header"><div><span class="market-eyebrow">سوق الحومة · تموين المحل</span><h2>🧺 بقالة الحومة</h2><p>اشري بالجملة، عمّر المخزون وارجع حضّر المحاجب.</p></div><button id="market-close" type="button" aria-label="إغلاق">×</button></header><div class="market-summary"><span>رصيدك: <b id="market-wallet">0 دج</b></span><span>كل حزمة = 10 وحدات</span></div><div id="market-catalog" class="market-catalog"></div><footer class="market-footer"><div><small>إجمالي السلة</small><strong id="market-total">0 دج</strong></div><button id="market-buy" type="button">تأكيد الشراء</button></footer></div>';
app.append(marketPanel);
const marketCart:Record<IngredientId,number>={flour:0,oil:0,onion:0,tomato:0,pepper:0,chicken:0,meat:0,cheese:0,sardine:0,merguez:0,harissa:0};
const marketClose=marketPanel.querySelector<HTMLButtonElement>('#market-close')!;
function renderMarketCatalog(){
 const catalog=marketPanel.querySelector<HTMLElement>('#market-catalog')!;
 const wallet=marketPanel.querySelector<HTMLElement>('#market-wallet')!;
 const totalEl=marketPanel.querySelector<HTMLElement>('#market-total')!;
 wallet.textContent=money.toLocaleString('fr-FR')+' دج';
 catalog.innerHTML='';
 (Object.keys(ingredientLabels) as IngredientId[]).forEach(id=>{
  const row=document.createElement('article');row.className='market-item';
  const details=document.createElement('div');details.className='market-item-details';
  const name=document.createElement('strong');name.textContent=ingredientLabels[id];
  const price=document.createElement('span');price.textContent=(marketPrices[id]*10).toLocaleString('fr-FR')+' دج / حزمة';
  const stock=document.createElement('small');stock.textContent='مخزون المحل: '+ingredientStock[id]+' وحدة';
  details.append(name,price,stock);
  const controls=document.createElement('div');controls.className='market-quantity';
  const minus=document.createElement('button');minus.type='button';minus.dataset.marketChange='-1';minus.dataset.ingredient=id;minus.textContent='−';minus.setAttribute('aria-label','إنقاص');
  const count=document.createElement('b');count.textContent=String(marketCart[id]);
  const plus=document.createElement('button');plus.type='button';plus.dataset.marketChange='1';plus.dataset.ingredient=id;plus.textContent='+';
  controls.append(minus,count,plus);row.append(details,controls);catalog.append(row);
 });
 const total=(Object.keys(marketCart) as IngredientId[]).reduce((sum,id)=>sum+marketCart[id]*marketPrices[id]*10,0);
 totalEl.textContent=total.toLocaleString('fr-FR')+' دج';
 const buy=marketPanel.querySelector<HTMLButtonElement>('#market-buy')!;
 buy.disabled=total<=0||total>money;
 buy.textContent=total>money?'الرصيد غير كافٍ':'تأكيد الشراء';
}
marketPanel.addEventListener('click',event=>{
 const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-market-change]');
 if(!button)return;
 const id=button.dataset.ingredient as IngredientId,change=Number(button.dataset.marketChange);
 if(!id||!Number.isFinite(change))return;
 marketCart[id]=Math.max(0,Math.min(30,marketCart[id]+change));
 renderMarketCatalog();
});
marketClose.addEventListener('click',()=>{marketPanel.classList.add('hidden');orbit.enabled=true;});

const plazaBusinessPanel=document.createElement('section');
plazaBusinessPanel.id='plaza-business-panel';plazaBusinessPanel.className='hidden';
plazaBusinessPanel.innerHTML='<div class="plaza-business-shell"><header><div><span id="plaza-business-kicker">خدمات الحومة</span><h2 id="plaza-business-title">متجر الحومة</h2></div><button id="plaza-business-close" type="button" aria-label="إغلاق">×</button></header><p id="plaza-business-description"></p><div id="plaza-business-status"></div><button id="plaza-business-buy" type="button">شراء</button><button id="plaza-business-bulk" type="button">تموين بالجملة</button><button id="cafe-serve-order" type="button" class="cafe-serve-order" hidden>تقديم طلب الزبون · 140 دج</button><button id="cafe-upgrade" type="button" class="cafe-upgrade" hidden>تطوير تجهيزات المقهى</button><small id="plaza-business-footnote">تتحدث الأسعار والخدمات حسب رصيد المحل.</small></div>';
app.append(plazaBusinessPanel);
let activePlazaBusiness:PlazaBusiness|null=null;
function openPlazaBusinessPanel(business:PlazaBusiness){
 activePlazaBusiness=business;
 plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-kicker')!.textContent=business.id==='bakery'?'مخبزة الحومة · تموين طازج':'مقهى الساحة · استراحة الفريق';
 plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-title')!.textContent=business.name;
 plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-description')!.textContent=business.id==='bakery'?'الخباز يجهّز حزم سميد طازج للمحلات القريبة. كل حزمة تضيف 10 وحدات إلى مخزونك.' :'المقهى مشروعك التجاري: استقبل الزبائن، حضّر المشروبات وقدّمها عند الكاونتر. طوّر آلة القهوة لفتح قائمة أوسع ورفع قيمة المبيعات.';
  plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-status')!.textContent=business.id==='bakery'?'رصيدك الحالي: '+money.toLocaleString('fr-FR')+' دج · المخزون: سميد '+ingredientStock.flour+' / زيت '+ingredientStock.oil:'الرصيد: '+money.toLocaleString('fr-FR')+' دج · المستوى: '+cafe.level+'/3 · المبيعات: '+cafe.revenue.toLocaleString('fr-FR')+' دج · صافي الربح: '+(cafe.revenue-cafe.costs).toLocaleString('fr-FR')+' دج · الطلبات: '+cafe.served+' · '+(cafeVisitor?.state==='waiting'?'طلب '+cafeVisitor.orderName+' ينتظر عند الكاونتر':'لا يوجد زبون ينتظر');
 plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-buy')!.textContent=business.id==='bakery'?'شراء 10 وحدات سميد · 150 دج':'قهوة للفريق · 60 دج';
 const bulkButton=plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-bulk')!;
 bulkButton.hidden=business.id!=='bakery';
 bulkButton.textContent='تموين بالجملة: سميد + زيت · 240 دج (توفير 20 دج)';
 bulkButton.disabled=money<240;
  const cafeServeButton=plazaBusinessPanel.querySelector<HTMLButtonElement>('#cafe-serve-order')!;cafeServeButton.hidden=business.id!=='cafe';cafeServeButton.disabled=business.id==='cafe'&&cafeVisitor?.state!=='waiting';cafeServeButton.textContent=cafeVisitor?.state==='waiting'?'تقديم '+cafeVisitor.orderName+' · '+cafeVisitor.price+' دج':'لا يوجد طلب جاهز حالياً';
 const cafeUpgradeButton=plazaBusinessPanel.querySelector<HTMLButtonElement>('#cafe-upgrade')!;cafeUpgradeButton.hidden=business.id!=='cafe';const nextCafeUpgrade=cafe.level===1?900:1800;cafeUpgradeButton.disabled=business.id==='cafe'&&(cafe.level>=3||money<nextCafeUpgrade);cafeUpgradeButton.textContent=cafe.level>=3?'⭐ المقهى بأعلى تجهيز · المستوى 3':'⬆️ ترقية المقهى إلى المستوى '+(cafe.level+1)+' · '+nextCafeUpgrade.toLocaleString('fr-FR')+' دج';
 plazaBusinessPanel.classList.remove('hidden');orbit.enabled=false;
}
plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-close')!.addEventListener('click',()=>{plazaBusinessPanel.classList.add('hidden');activePlazaBusiness=null;orbit.enabled=true;});
plazaBusinessPanel.querySelector<HTMLButtonElement>('#cafe-serve-order')!.addEventListener('click',()=>serveCafeCustomer());
plazaBusinessPanel.querySelector<HTMLButtonElement>('#cafe-upgrade')!.addEventListener('click',()=>upgradeCafe());
plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-bulk')!.addEventListener('click',()=>{
 const business=activePlazaBusiness;if(!business||business.id!=='bakery')return;
 const cost=240;if(money<cost){showToast('رصيد المحل غير كافٍ لشراء حزمة التموين بالجملة.');return;}
 money-=cost;ingredientStock.flour+=10;ingredientStock.oil+=10;
 recordFinance('expense','supplies','تموين بالجملة من مخبزة الحومة: سميد وزيت',cost);
 saveGameState();updateHud();
 plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-status')!.textContent='رصيدك: '+money.toLocaleString('fr-FR')+' دج · المخزون: سميد '+ingredientStock.flour+' / زيت '+ingredientStock.oil;
 showToast('تم استلام التموين بالجملة: +10 سميد و+10 زيت. وفّرت 20 دج!');
 plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-bulk')!.disabled=money<240;
});
plazaBusinessPanel.querySelector<HTMLButtonElement>('#plaza-business-buy')!.addEventListener('click',()=>{
 const business=activePlazaBusiness;if(!business)return;
 if(business.id==='bakery'){
  const cost=150;if(money<cost){showToast('رصيد المحل غير كافٍ لشراء حزمة السميد.');return;}
  money-=cost;ingredientStock.flour+=10;recordFinance('expense','supplies','حزمة سميد طازج من مخبزة الحومة',cost);
  showToast('وصلت حزمة السميد الطازج إلى مخزون المحل · +10 وحدات.');
 }else{
  const cost=60;if(money<cost){showToast('رصيد المحل غير كافٍ لشراء القهوة.');return;}
  money-=cost;playerCoffeeBoost=65;recordFinance('expense','supplies','قهوة واستراحة فريق العمل',cost);
  staffMembers.forEach(worker=>{worker.morale=Math.min(100,worker.morale+12);worker.fatigue=Math.max(0,worker.fatigue-8);});
  showToast(staffMembers.length?'القهوة جاهزة! معنويات الفريق +12% والإرهاق -8%، وسرعتك ارتفعت مؤقتاً.':'القهوة جاهزة! زادت سرعة حركتك مؤقتاً.');
  refreshManagement();
 }
 saveGameState();updateHud();
 plazaBusinessPanel.querySelector<HTMLElement>('#plaza-business-status')!.textContent='رصيدك الحالي: '+money.toLocaleString('fr-FR')+' دج'+(business.id==='cafe'?' · تأثير القهوة: '+Math.ceil(playerCoffeeBoost)+' ثانية':' · مخزون السميد: '+ingredientStock.flour);
});


const branchPanel=document.createElement('section');
branchPanel.id='branch-panel';branchPanel.className='hidden';
branchPanel.innerHTML='<div class="branch-shell empire-shell"><header class="branch-header"><div><span class="branch-kicker">MAHDJEB EMPIRE · HEAD OFFICE</span><h2>🏙️ القيادة المركزية للإمبراطورية</h2><p>شبكة فروع مستقلة عبر أحياء المدينة، لكل فرع مديره وزبائنه وحساباته.</p></div><button id="branch-close" type="button" aria-label="إغلاق">×</button></header><div id="empire-summary" class="empire-summary"></div><div class="empire-city-strip"><span>خريطة التوسّع</span><strong>وسط المدينة ← المنصورة ← إمامة</strong><small>تجوّل في الشوارع للوصول إلى كل فرع.</small></div><div id="branch-cards" class="branch-cards"></div><p class="branch-footnote">كل فرع يملك طلباً محلياً مستقلاً، ومديراً بكفاءة قابلة للتطوير، ومخزوناً ونتائج مالية منفصلة. الأرباح والمصاريف تُدمج في دفتر الحسابات العام.</p></div>';
app.append(branchPanel);
function getBranchName(id:number){return id===2?'فرع وسط المدينة':empireBranches.find(item=>item.id===id)?.name??'فرع المحاجب';}
function getBranchNeighborhood(id:number){return id===2?'وسط المدينة':empireBranches.find(item=>item.id===id)?.neighborhood??'الحومة';}
function getBranchUnlockCost(id:number){return id===2?18000:id===3?38000:65000;}
function getBranchManagerCost(id:number){return id===2?2500:id===3?4500:6500;}
function getBranchRequirements(id:number){
 if(id===2)return {level:5,orders:12,rep:55};
 if(id===3)return {level:8,orders:35,rep:65};
 return {level:12,orders:75,rep:75};
}
function branchProfit(state:BranchState){return state.totalSales-state.totalExpenses-state.investment;}
function renderBranchPanel(){
 const summary=branchPanel.querySelector<HTMLElement>('#empire-summary')!;
 const cards=branchPanel.querySelector<HTMLElement>('#branch-cards')!;
 const all=[{id:2,state:branch},...empireBranches.map(item=>({id:item.id,state:item as BranchState}))];
 const openCount=all.filter(item=>item.state.open).length;
 const sales=all.reduce((sum,item)=>sum+item.state.totalSales,0);
 const costs=all.reduce((sum,item)=>sum+item.state.totalExpenses+item.state.investment,0);
 const profit=sales-costs;
 summary.innerHTML='';
 [{label:'الفروع المفتوحة',value:openCount+' / 3'},{label:'إجمالي المبيعات',value:sales.toLocaleString('fr-FR')+' دج'},{label:'صافي نتائج الشبكة',value:profit.toLocaleString('fr-FR')+' دج'},{label:'زبائن خُدموا',value:all.reduce((sum,item)=>sum+item.state.customerVisits,0).toLocaleString('fr-FR')}].forEach(item=>{
  const tile=document.createElement('article');tile.className='empire-summary-tile';
  const label=document.createElement('small');label.textContent=item.label;
  const value=document.createElement('strong');value.textContent=item.value;
  tile.append(label,value);summary.append(tile);
 });
 cards.innerHTML='';
 all.forEach(({id,state})=>{
  const card=document.createElement('article');card.className='empire-branch-card '+(state.open?'is-open':'is-locked');
  const header=document.createElement('div');header.className='empire-branch-card-head';
  const heading=document.createElement('div');
  const title=document.createElement('h3');title.textContent='🏬 '+getBranchName(id);
  const area=document.createElement('small');area.textContent='📍 '+getBranchNeighborhood(id);
  heading.append(title,area);
  const badge=document.createElement('span');badge.className='empire-branch-badge';badge.textContent=!state.open?'مغلق':!state.manager?'يحتاج مدير':state.paused?'متوقف مؤقتاً':'يعمل';
  header.append(heading,badge);card.append(header);
  const status=document.createElement('p');status.className='empire-branch-status';
  status.textContent=!state.open?'استثمر لفتح هذا الموقع وابدأ بناء قاعدة زبائنه.':!state.manager?'المحل مفتوح، عيّن مديراً لتشغيله تلقائياً.':state.paused?'المدير محفوظ، لكن نشاط الفرع متوقف ولن تُخصم أجرة.':'المدير يستقبل زبائن الحي ويبيع الوجبات بصورة مستقلة.';
  card.append(status);
  const manager=document.createElement('div');manager.className='empire-manager-line';
  manager.textContent=state.manager?'👨‍💼 '+state.managerName+' · كفاءة '+state.managerSkill+'/3 · '+(180+(state.managerSkill-1)*90)+' دج/دقيقة':'👤 لا يوجد مدير معيّن';
  card.append(manager);
  const metrics=document.createElement('div');metrics.className='empire-branch-metrics';
  [{label:'المخزون',value:state.stock+' وجبة'},{label:'المبيعات',value:state.totalSales.toLocaleString('fr-FR')+' دج'},{label:'المصاريف',value:(state.totalExpenses+state.investment).toLocaleString('fr-FR')+' دج'},{label:'صافي الفرع',value:branchProfit(state).toLocaleString('fr-FR')+' دج'},{label:'الوجبات المباعة',value:state.ordersServed.toLocaleString('fr-FR')},{label:'الزبائن المحليون',value:state.customerVisits.toLocaleString('fr-FR')}].forEach(item=>{const cell=document.createElement('div');cell.className='empire-branch-metric';const label=document.createElement('small');label.textContent=item.label;const value=document.createElement('strong');value.textContent=item.value;cell.append(label,value);metrics.append(cell);});
  card.append(metrics);
  if(state.customerVisits>0){const last=document.createElement('small');last.className='empire-last-customer';last.textContent='آخر زبون: '+(state.lastCustomer||'زبون من الحي');card.append(last);}
  const actions=document.createElement('div');actions.className='empire-branch-actions';
  const add=(action:string,label:string,disabled=false,kind='primary')=>{const button=document.createElement('button');button.type='button';button.dataset.branchAction=action;button.dataset.branchId=String(id);button.className='branch-action '+kind;button.textContent=label;button.disabled=disabled;actions.append(button);};
  if(!state.open){
   const req=getBranchRequirements(id),cost=getBranchUnlockCost(id);
   const eligible=playerLevel>=req.level&&completed>=req.orders&&reputation>=req.rep&&money>=cost;
   add('unlock','افتتاح الفرع · '+cost.toLocaleString('fr-FR')+' دج',!eligible);
   const missing:string[]=[];if(playerLevel<req.level)missing.push('المستوى '+req.level);if(completed<req.orders)missing.push(req.orders+' طلباً');if(reputation<req.rep)missing.push('سمعة '+req.rep+'%');if(money<cost)missing.push('رصيد '+cost.toLocaleString('fr-FR')+' دج');
   const note=document.createElement('small');note.className='empire-requirements';note.textContent='الشروط: '+(missing.length?missing.join(' · '):'جميع الشروط مستوفاة');actions.append(note);
  }else if(!state.manager){
   add('hire','تعيين مدير · '+getBranchManagerCost(id).toLocaleString('fr-FR')+' دج',money<getBranchManagerCost(id));
  }else{
   add('restock','تموين 24 وجبة · 900 دج',money<900||state.stock>276);
   if(state.managerSkill<3)add('train','تدريب المدير إلى المستوى '+(state.managerSkill+1)+' · '+(2000*state.managerSkill).toLocaleString('fr-FR')+' دج',money<2000*state.managerSkill);
   add('pause',state.paused?'استئناف العمل':'إيقاف مؤقت',false,'secondary');
  }
  card.append(actions);cards.append(card);
 });
}
function openBranchPanel(){renderBranchPanel();branchPanel.classList.remove('hidden');orbit.enabled=false;}
branchPanel.querySelector<HTMLButtonElement>('#branch-close')!.addEventListener('click',()=>{branchPanel.classList.add('hidden');orbit.enabled=true;});
branchPanel.addEventListener('click',event=>{
 const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-branch-action]');
 if(!button||button.disabled)return;
 const id=Number(button.dataset.branchId),state=getEmpireBranch(id),action=button.dataset.branchAction;
 if(action==='unlock'){
  const req=getBranchRequirements(id),cost=getBranchUnlockCost(id);
  if(state.open||playerLevel<req.level||completed<req.orders||reputation<req.rep||money<cost)return;
  money-=cost;state.open=true;state.investment+=cost;state.cycleProgress=0;
  recordFinance('expense','upgrades','تأسيس '+getBranchName(id),cost);
  updateOneBranchVisual(id);showToast('مبروك! افتتحت '+getBranchName(id)+' في '+getBranchNeighborhood(id)+'.');
 }else if(action==='hire'){
  const cost=getBranchManagerCost(id);if(!state.open||state.manager||money<cost)return;
  money-=cost;state.manager=true;state.paused=false;state.investment+=cost;state.managerSkill=1;state.managerName=(id===2?'سفيان':id===3?'مراد':'ياسين');
  recordFinance('expense','upgrades','توظيف مدير '+getBranchName(id),cost);
  showToast('تم تعيين '+state.managerName+' مديراً لـ '+getBranchName(id)+'.');
 }else if(action==='restock'){
  if(!state.open||!state.manager||money<900||state.stock>276)return;
  money-=900;state.stock+=24;state.totalExpenses+=900;
  recordFinance('expense','supplies','تموين '+getBranchName(id)+' · 24 وجبة',900);
  showToast('وصلت 24 وجبة إلى '+getBranchName(id)+'.');
 }else if(action==='train'){
  const cost=2000*state.managerSkill;if(!state.manager||state.managerSkill>=3||money<cost)return;
  money-=cost;state.managerSkill++;state.totalExpenses+=cost;
  recordFinance('expense','payroll','تدريب مدير '+getBranchName(id),cost);
  showToast('ارتفعت كفاءة مدير '+getBranchName(id)+' إلى '+state.managerSkill+'/3.');
 }else if(action==='pause'){
  state.paused=!state.paused;showToast(state.paused?'تم إيقاف الفرع مؤقتاً دون فصل المدير.':'عاد الفرع إلى العمل.');
 }
 updateHud();saveGameState();renderBranchPanel();refreshManagement();
});
function updateBranchEconomy(dt:number){
 if(!started)return;
 const all=[{id:2,state:branch},...empireBranches.map(item=>({id:item.id,state:item as BranchState}))];
 for(const {id,state} of all){
  if(!state.open||!state.manager||state.paused)continue;
  state.cycleProgress+=dt;if(state.cycleProgress<60)continue;state.cycleProgress-=60;
  const salary=180+(state.managerSkill-1)*90;
  if(money<salary){state.manager=false;state.cycleProgress=0;showToast('توقف '+getBranchName(id)+' لعدم كفاية الرصيد لدفع أجرة المدير.');saveGameState();renderBranchPanel();continue;}
  money-=salary;state.totalExpenses+=salary;
  recordFinance('expense','payroll','أجرة مدير '+getBranchName(id),salary);
  if(state.stock>=4){
   const meals=3+state.managerSkill;
   state.stock-=meals;
   const avg=Object.values(productMenu).reduce((sum,item)=>sum+item.price,0)/Object.keys(productMenu).length;
   const neighborhoodFactor=id===3?1.12:id===4?.94:1;
   const brandFactor=1+brandLevel()*.035;
   const demandFactor=(activeNeighborhoodEvent?(activeNeighborhoodEvent.spawnFactor>=1.2?1.15:activeNeighborhoodEvent.spawnFactor<=.85?.9:1.05):1)*neighborhoodFactor;
   const revenue=Math.round(meals*avg*(.85+reputation/300)*demandFactor*(1+(state.managerSkill-1)*.08)*brandFactor);
   const names=id===2?['سفيان','ياسين','مراد','بلال','كمال']:id===3?['أمين','وليد','إلياس','حمزة','فارس']:['رياض','أنيس','أيوب','عبد الرحمن','نبيل'];
   const lastCustomer=names[(state.customerVisits+Math.floor(clock.elapsedTime/60))%names.length];
   state.lastCustomer=lastCustomer;
   state.customerVisits++;state.stock=Math.max(0,state.stock);
   money+=revenue;state.totalSales+=revenue;state.ordersServed+=meals;
   recordFinance('income','sales','مبيعات '+getBranchName(id)+' · '+meals+' وجبات',revenue);
   showToast(getBranchName(id)+': '+lastCustomer+' اشترى '+meals+' وجبات · '+revenue.toLocaleString('fr-FR')+' دج.');
  }else showToast('مخزون '+getBranchName(id)+' نفد. أرسل التموين.');
  updateHud();renderBranchPanel();saveGameState();
 }
}
marketPanel.querySelector<HTMLButtonElement>('#market-buy')!.addEventListener('click',()=>{
 const total=(Object.keys(marketCart) as IngredientId[]).reduce((sum,id)=>sum+marketCart[id]*marketPrices[id]*10,0);
 if(total<=0){showToast('اختار المكونات التي تحتاجها أولاً.');return;}
 if(total>money){showToast('رصيدك لا يكفي لهذه المشتريات.');return;}
 money-=total;recordFinance('expense','supplies','تموين من بقالة الحومة',total);
 recordDailyMarketPurchase({...marketCart});
 (Object.keys(marketCart) as IngredientId[]).forEach(id=>{ingredientStock[id]+=marketCart[id]*10;marketCart[id]=0;});
 updateHud();refreshManagement();renderMarketCatalog();
 showToast('تم الشراء بنجاح! المكونات وصلت إلى مخزون محل المحاجب.');
});
let marketTimer=90;
function purchaseShopUpgrade(id:string){const item=shopUpgradeCatalog.find(entry=>entry.id===id),fixture=shopFurniture.get(id);if(!item||!fixture||purchasedShopUpgrades.has(id))return;if(money<item.cost){showToast('رصيدك غير كافٍ لشراء '+item.name+'.');return;}money-=item.cost;recordFinance('expense','upgrades','تطوير المحل: '+item.name,item.cost);purchasedShopUpgrades.add(id);fixture.visible=true;if(id==='sign')reputation=Math.min(100,reputation+3);updateHud();refreshManagement();showToast('تم شراء '+item.name+' وإضافتها إلى المحل!');}
function updateMarketPrices(){(Object.keys(marketPrices) as IngredientId[]).forEach(id=>{const discount=activeNeighborhoodEvent?.marketFactor??1;marketPrices[id]=Math.max(5,Math.round(ingredientBasePrice[id]*(.88+Math.random()*.25)*discount));});refreshManagement();if(!marketPanel.classList.contains('hidden'))renderMarketCatalog();showToast('تغيّرت أسعار الجملة في السوق! راجع أسعار المكونات قبل الشراء.');}
managementPanel.querySelector('#upgrade-griddle')!.addEventListener('click',()=>{const next=griddleUpgrades[equipmentLevel];if(!next){showToast('وصلت إلى أقصى تطوير للمطبخ!');return;}if(playerLevel<next.required){showToast('تحتاج إلى المستوى '+next.required+' لفتح هذا التطوير.');return;}if(money<next.cost){showToast('تحتاج '+next.cost+' دج لشراء '+next.name+'.');return;}money-=next.cost;recordFinance('expense','upgrades','تطوير المطبخ: '+next.name,next.cost);equipmentLevel=next.level;updateHud();refreshManagement();if(money<=0)triggerGameOver();});
managementPanel.querySelector('#applicant-now')!.addEventListener('click',()=>{if(staffMembers.length>=4){showToast('الفريق مكتمل حالياً، لا توجد مناصب شاغرة.');return;}if(applicant){showToast('هناك مترشح ينتظر قرارك بالفعل.');applicantPanel.classList.remove('hidden');return;}applicantTimer=0;showToast('سيصل مترشح للعمل إلى باب المحل.');});
let orderAccepted=false;
let currentCustomer:Customer|null=null;
updateCashierScreen(); // All finance and order state used by the screen is initialized now.
let gameOver=false;
let orderTotal=0;
let cashTendered=0;
let changeDue=0;
let cookingTime=0,isCooked=false,cookingView=false,cookingFlipDone=false,cookingElapsed=0;
let doughFlipActive=false,doughFlipProgress=0;
let savedPlayerYaw=0,handoffActive=false,handoffShot=false,handoffElapsed=0;
const handoffStart=new THREE.Vector3(3.4,1.38,-4.8),handoffEnd=new THREE.Vector3(2.55,1.12,-2.75);
const handoffCameraPosition=new THREE.Vector3(6.6,3.45,.45),handoffCameraTarget=new THREE.Vector3(2.8,1.25,-3.15);
let requiredCookingIngredients:IngredientId[]=[];const addedCookingIngredients=new Set<IngredientId>();
type ChefTransfer={id:IngredientId;object:THREE.Group;start:THREE.Vector3;target:THREE.Vector3;elapsed:number;duration:number};
let chefTransfer:ChefTransfer|null=null,chefChopTime=0,chefPrepTime=0,chefPrepStarted=false;
const chefKnife=new THREE.Group();box(chefKnife,0,-.035,0,.045,.16,.055,materials.wood);box(chefKnife,0,-.19,0,.018,.22,.075,materials.metal);chefKnife.position.set(0,-.52,.11);arms[1].add(chefKnife);chefKnife.visible=false;
const chefSpatula=new THREE.Group();box(chefSpatula,0,-.12,0,.035,.32,.045,materials.wood);box(chefSpatula,0,-.31,0,.22,.035,.19,materials.metal);chefSpatula.position.set(0,-.52,.16);arms[0].add(chefSpatula);chefSpatula.visible=false;
const cookCameraTarget=new THREE.Vector3(4.25,1.25,-4.55),cookCameraPosition=new THREE.Vector3(7.75,3.75,-1.05);
let savedCameraPosition:THREE.Vector3|null=null,savedCameraTarget:THREE.Vector3|null=null,cookingHud:HTMLDivElement|null=null;
function updateCookingHud(_message?:string){if(!cookingHud){cookingHud=document.createElement('div');cookingHud.id='cooking-hud';app.append(cookingHud);}const total=requiredCookingIngredients.length,done=addedCookingIngredients.size;cookingHud.innerHTML='<div class="cook-progress"><i style="width:'+(total?done/total*100:0)+'%"></i></div>';cookingHud.classList.toggle('hidden',!cookingView);}
function prepareCookingScene(){cookingView=true;handoffActive=false;chefTransfer=null;chefChopTime=0;chefPrepTime=0;chefPrepStarted=false;chefKnife.visible=false;chefSpatula.visible=false;cookingDough.scale.set(1,1,1);cookingFlipDone=false;cookingElapsed=0;cookingTime=0;isCooked=false;savedPlayerYaw=player.rotation.y;player.rotation.y=Math.atan2(3.4-player.position.x,-4.8-player.position.z);savedCameraPosition=camera.position.clone();savedCameraTarget=orbit.target.clone();addedCookingIngredients.clear();toppingGroup.clear();doughFlapGroup.visible=false;doughFlapGroup.rotation.x=0;cookingDough.visible=true;cookingDough.rotation.set(0,0,0);cookingDough.position.y=1.39;doughFlipActive=false;doughFlipProgress=0;doughUndersideSpots.forEach(s=>{s.visible=false;s.scale.setScalar(1);});doughBase.material=doughMaterial;(doughBase.material as THREE.MeshStandardMaterial).color.set('#e8c78c');(doughEdge.material as THREE.MeshStandardMaterial).color.set('#d9ad70');doughSpots.forEach(s=>{s.visible=false;s.scale.setScalar(1);});doughBubbles.forEach(b=>b.visible=false);const needed=new Set<IngredientId>();for(const line of currentCustomer?.order||[])Object.keys(ingredientRecipes[line.id]).forEach(k=>needed.add(k as IngredientId));requiredCookingIngredients=Array.from(needed);cookingIngredientModels.forEach((g,id)=>g.visible=needed.has(id));ingredientTray.visible=true;griddleGlow.intensity=5;orbit.enabled=false;updateCookingHud('اختر المكونات الطازجة من الصينية وضعها على العجينة');}
function beginDoughPreparation(){if(chefPrepStarted||!cookingView)return;chefPrepStarted=true;doughFlapGroup.visible=true;doughFlapGroup.rotation.x=0;chefPrepTime=1.65;chefKnife.visible=false;chefSpatula.visible=true;updateCookingHud();}
function placeCookingIngredient(id:IngredientId){
 const m=foodMaterials[id],count=id==='onion'?11:id==='tomato'?9:id==='pepper'?8:id==='oil'?7:id==='harissa'?6:7;
 for(let i=0;i<count;i++){
  const angle=i*2.399+(id==='pepper'?.35:0),radius=.055+Math.sqrt((i+.5)/count)*.31,x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
  let piece:THREE.Mesh;
  if(id==='onion'){
   const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.055,0,-.018),new THREE.Vector3(-.018,.012,.018),new THREE.Vector3(.025,.006,.01),new THREE.Vector3(.055,0,-.012)]);
   piece=new THREE.Mesh(new THREE.TubeGeometry(curve,8,.009,5,false),m);
  }else if(id==='pepper'){
   const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.065,0,-.012),new THREE.Vector3(-.025,.012,.018),new THREE.Vector3(.025,.008,.012),new THREE.Vector3(.065,0,-.012)]);
   piece=new THREE.Mesh(new THREE.TubeGeometry(curve,9,.014,6,false),m);
  }else if(id==='tomato'||id==='harissa'){
   piece=new THREE.Mesh(new THREE.SphereGeometry(id==='tomato'?.055:.075,12,8),m);piece.scale.set(1.25,.24,.8);
  }else if(id==='cheese'){
   piece=new THREE.Mesh(new THREE.BoxGeometry(.105,.035,.075),m);piece.rotation.y=angle;
  }else if(id==='merguez'){
   piece=new THREE.Mesh(new THREE.CylinderGeometry(.026,.031,.105,10),m);piece.rotation.z=Math.PI/2;piece.rotation.y=angle;
  }else if(id==='sardine'){
   piece=new THREE.Mesh(new THREE.CapsuleGeometry(.025,.09,3,7),m);piece.rotation.z=Math.PI/2;piece.rotation.y=angle;piece.scale.set(1,.72,1);
  }else if(id==='oil'){
   piece=new THREE.Mesh(new THREE.SphereGeometry(.035,10,7),m);piece.scale.set(1,.12,.8);
  }else{
   piece=new THREE.Mesh(new THREE.DodecahedronGeometry(id==='chicken'?.052:.058,1),m);piece.scale.set(1,.62,.82);
  }
  piece.position.set(x,.065+(i%3)*.004,z);piece.rotation.y=angle;piece.castShadow=true;toppingGroup.add(piece);
 }
 if(id==='tomato'||id==='harissa'){
  const sauceMat=new THREE.MeshPhysicalMaterial({color:id==='tomato'?0xb73527:0x9e201a,roughness:.24,metalness:.02,clearcoat:.8});
  for(let i=0;i<3;i++){const a=i*2.1,streak=new THREE.Mesh(new THREE.SphereGeometry(.11,12,8),sauceMat);streak.scale.set(1.5,.055,.32);streak.position.set(Math.cos(a)*.13,.045,Math.sin(a)*.13);streak.rotation.y=a;toppingGroup.add(streak);}
 }
 playShopSound('cook');chefChopTime=['onion','tomato','pepper','sardine','merguez'].includes(id)?.62:0;
 if(addedCookingIngredients.size===requiredCookingIngredients.length){updateCookingHud('');window.setTimeout(()=>{if(cookingView&&!chefTransfer&&chefChopTime<=0)beginDoughPreparation();},850);}else updateCookingHud();
}
function addCookingIngredient(id:IngredientId){if(!cookingView||cookingTime>0||isCooked||chefTransfer||chefChopTime>0||addedCookingIngredients.has(id)||!requiredCookingIngredients.includes(id))return;const src=cookingIngredientModels.get(id);if(!src)return;addedCookingIngredients.add(id);src.updateWorldMatrix(true,false);const start=src.getWorldPosition(new THREE.Vector3());src.visible=false;const held=src.clone(true);held.visible=true;held.scale.multiplyScalar(.72);held.position.copy(start);scene.add(held);const offset=(addedCookingIngredients.size%4)*.075-.11;const target=cookingDough.localToWorld(new THREE.Vector3(offset,.12,(addedCookingIngredients.size%3)*.09-.09));chefTransfer={id,object:held,start,target,elapsed:0,duration:.72};updateCookingHud();}
function updateChefCookingAnimation(dt:number){if(!cookingView)return;playerBody.rotation.x=THREE.MathUtils.damp(playerBody.rotation.x,.08,7,dt);if(chefPrepTime>0){chefPrepTime=Math.max(0,chefPrepTime-dt);const p=1-chefPrepTime/1.65,press=Math.sin(p*Math.PI*3);doughFlapGroup.rotation.x=-Math.PI/2*(p*p*(3-2*p));cookingDough.scale.x=1-.13*Math.max(0,press);cookingDough.scale.z=1-.13*Math.max(0,press);arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,-1.15+Math.sin(p*Math.PI*5)*.18,15,dt);arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,-1.2-Math.sin(p*Math.PI*5)*.16,15,dt);arms[0].rotation.z=THREE.MathUtils.damp(arms[0].rotation.z,-.28,12,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,.24,12,dt);chefSpatula.rotation.z=Math.sin(p*Math.PI*5)*.18;if(chefPrepTime===0){doughFlapGroup.rotation.x=-Math.PI/2;cookingDough.scale.set(1,1,1);chefSpatula.visible=false;arms[0].rotation.z=0;arms[1].rotation.z=0;cookingTime=Math.max(4.2,6.2-equipmentLevel*.3-staffMembers.length*.25);startCookingSizzle();updateCookingHud();}return;}if(chefTransfer){const action=chefTransfer;action.elapsed+=dt;const p=THREE.MathUtils.clamp(action.elapsed/action.duration,0,1),ease=p*p*(3-2*p);action.object.position.lerpVectors(action.start,action.target,ease);action.object.position.y+=Math.sin(p*Math.PI)*.48;action.object.rotation.z=Math.sin(p*Math.PI)*.28;arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,p<.5?-.95:-1.42,12,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,p<.5?-.52:-.18,12,dt);arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,-.72+Math.sin(p*Math.PI)*.12,10,dt);chefKnife.visible=p>.78&&['onion','tomato','pepper','sardine','merguez'].includes(action.id);chefSpatula.visible=false;if(p>=1){scene.remove(action.object);action.object.clear();chefTransfer=null;placeCookingIngredient(action.id);}return;}if(chefChopTime>0){chefChopTime=Math.max(0,chefChopTime-dt);const chop=Math.sin((.62-chefChopTime)*34);arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,-1.35-Math.max(0,chop)*.28,22,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,-.2,12,dt);chefKnife.visible=true;if(chefChopTime===0)chefKnife.visible=false;return;}const knead=Math.sin(clock.elapsedTime*5.5);arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,-.8+knead*.08,7,dt);arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,-.92-knead*.1,7,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,-.28,7,dt);chefKnife.visible=false;chefSpatula.visible=false;}
const cookRaycaster=new THREE.Raycaster(),cookPointer=new THREE.Vector2();let cookPointerDown:{x:number;y:number}|null=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(cookingView)cookPointerDown={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',e=>{if(!cookingView||!cookPointerDown)return;const moved=Math.hypot(e.clientX-cookPointerDown.x,e.clientY-cookPointerDown.y);cookPointerDown=null;if(moved>9||cookingTime>0)return;const r=renderer.domElement.getBoundingClientRect();cookPointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);cookRaycaster.setFromCamera(cookPointer,camera);for(const hit of cookRaycaster.intersectObjects(ingredientTray.children,true)){let n:THREE.Object3D|null=hit.object;while(n&&n!==ingredientTray&&!n.userData.ingredientId)n=n.parent;if(n?.userData.ingredientId){addCookingIngredient(n.userData.ingredientId as IngredientId);return;}}});
function startServingHandoff(){cookingView=false;ingredientTray.visible=false;if(cookingHud)cookingHud.classList.add('hidden');handoffActive=true;handoffShot=true;handoffElapsed=0;servingBag.position.copy(handoffStart);servingBag.visible=true;servingMahjouba.position.set(handoffStart.x,handoffStart.y+.42,handoffStart.z+.08);servingMahjouba.rotation.set(0,0,0);servingMahjouba.scale.setScalar(1);servingMahjouba.visible=true;servingCutter.visible=true;player.rotation.y=Math.atan2(handoffEnd.x-player.position.x,-2.25-player.position.z);if(currentCustomer){currentCustomer.target.set(2.35,0,-2.25);setCustomerGesture(currentCustomer,'order');}camera.position.copy(handoffCameraPosition);orbit.target.copy(handoffCameraTarget);orbit.enabled=false;arms[0].rotation.x=-.35;arms[1].rotation.x=-.9;updateCookingHud('');}
function updateServingHandoff(dt:number){if(!handoffActive)return;handoffElapsed+=dt;const t=handoffElapsed;const cut=THREE.MathUtils.clamp((t-.35)/.7,0,1);servingCutter.rotation.z=Math.sin(cut*Math.PI)*-.75;arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,-.92-Math.sin(t*9)*.16,9,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,-.18,8,dt);if(t<1.35){const lift=THREE.MathUtils.clamp(t/.65,0,1);servingMahjouba.position.set(handoffStart.x-.28*lift,handoffStart.y+.42+.18*Math.sin(lift*Math.PI/2),handoffStart.z+.08+.12*lift);servingMahjouba.rotation.z=-.08*Math.sin(lift*Math.PI);servingBag.position.copy(handoffStart);}else{const fold=THREE.MathUtils.clamp((t-1.35)/.55,0,1);servingMahjouba.position.set(handoffStart.x-.28+fold*.1,handoffStart.y+.56-fold*.25,handoffStart.z+.2+fold*.04);servingMahjouba.rotation.z=-fold*.48;servingMahjouba.scale.set(1-fold*.22,1,1-fold*.18);const reach=THREE.MathUtils.clamp((t-1.9)/1.05,0,1);const eased=reach*reach*(3-2*reach);servingBag.position.lerpVectors(handoffStart,handoffEnd,eased);servingMahjouba.position.set(servingBag.position.x,servingBag.position.y+.38,servingBag.position.z+.04);servingMahjouba.rotation.y=Math.sin(t*2)*.035;}servingBag.rotation.y=Math.sin(t*2)*.04;if(t>=3.45){handoffActive=false;servingBag.visible=false;servingMahjouba.visible=false;servingCutter.visible=false;servingCutter.rotation.set(0,0,0);arms[1].rotation.x=-.12;arms[1].rotation.z=0;if(currentCustomer){drawSpeechBubble(currentCustomer.bubble,'تفضل، محاجبك سخونة!');setCustomerGesture(currentCustomer,'thanks');}openPayment();}}
function finishCookingView(){stopCookingSizzle();steamParticles.forEach(p=>p.visible=false);handoffActive=false;handoffShot=false;if(chefTransfer){scene.remove(chefTransfer.object);chefTransfer=null;}chefChopTime=0;chefPrepTime=0;chefPrepStarted=false;chefKnife.visible=false;chefSpatula.visible=false;doughFlipActive=false;doughFlipProgress=0;cookingDough.position.y=1.39;cookingDough.rotation.set(0,0,0);cookingDough.scale.set(1,1,1);servingBag.visible=false;servingMahjouba.visible=false;servingCutter.visible=false;servingCutter.rotation.set(0,0,0);cookingView=false;ingredientTray.visible=false;cookingDough.visible=false;player.rotation.y=savedPlayerYaw;playerBody.rotation.x=0;arms.forEach((a,i)=>{a.rotation.x=i===1?-.12:.08;a.rotation.z=0;});if(cookingHud)cookingHud.classList.add('hidden');orbit.enabled=true;if(savedCameraPosition&&savedCameraTarget){camera.position.copy(savedCameraPosition);orbit.target.copy(savedCameraTarget);savedCameraPosition=null;savedCameraTarget=null;}orbit.update();griddleGlow.intensity=0;}
drawBrandIdentity();
refreshCourierBrand();
let toastCooldown=0;
const keys=new Set<string>();
let touchLookX=0,touchLookY=0;
let joystickVector={x:0,y:0};
let yaw=0, pitch=.22, pointerLocked=false;
const clock=new THREE.Clock();
const desiredCamera=new THREE.Vector3();
const movementVelocity=new THREE.Vector3();
const previousPlayerPosition=new THREE.Vector3();

function saveGameState(){
 try{const data:SavedGame={money,reputation,completed,xp,level:playerLevel,ingredientStock,equipmentLevel,helperLevel,dailyMissions:{...dailyMissions,completed:[...dailyMissions.completed]},worldDay,worldDayElapsed,worldWeather,shopUpgrades:[...purchasedShopUpgrades],staff:staffMembers.map(worker=>({name:worker.name,role:worker.role,morale:worker.morale,fatigue:worker.fatigue,experience:worker.experience,isSupervisor:worker.isSupervisor,shiftElapsed:worker.shiftElapsed,shiftBreaks:worker.shiftBreaks})),customerProfiles,finance,branch,empireBranches,competition,brand,delivery,cafe};const snapshot=JSON.stringify(data);localStorage.setItem(SAVE_KEY,snapshot);try{localStorage.setItem(SAVE_BACKUP_KEY,snapshot);}catch{}localStorage.setItem(DAILY_MISSIONS_KEY,JSON.stringify(dailyMissions));}catch{showToast('تعذر حفظ التقدم على هذا الجهاز.');}
}
// Preserve the latest progress when the player backgrounds or closes the game.
window.addEventListener('pagehide',saveGameState);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveGameState();});
let autosaveElapsed=0;
function renderProgressCard(){
 let card=document.querySelector<HTMLElement>('#progress-card');
 if(!card){card=document.createElement('section');card.id='progress-card';card.innerHTML='<div class="progress-top"><strong id="progress-level"></strong><span id="progress-title"></span></div><div class="progress-track"><span id="progress-fill"></span></div><div class="progress-bottom"><span id="progress-xp"></span><span id="progress-next"></span></div>';app.append(card);}
 const current=levelThresholds[playerLevel-1]??0,next=levelThresholds[playerLevel]??current;
 const gained=Math.max(0,xp-current),needed=Math.max(1,next-current),percent=playerLevel>=levelThresholds.length?100:Math.min(100,gained/needed*100);
 card.querySelector('#progress-level')!.textContent='المستوى '+playerLevel;
 card.querySelector('#progress-title')!.textContent=levelNames[playerLevel-1]||'أسطورة المحاجب';
 card.querySelector<HTMLElement>('#progress-fill')!.style.width=percent+'%';
 card.querySelector('#progress-xp')!.textContent=xp+' نقطة خبرة';
 card.querySelector('#progress-next')!.textContent=playerLevel>=levelThresholds.length?'أعلى مستوى':(next-xp)+' نقطة للمستوى التالي';
}
function updateHud(){
 saveGameState();renderProgressCard();
 moneyEl.textContent=String(money);repEl.textContent=String(reputation);ordersEl.textContent=String(completed);
 const names=['استقبال الطلب','تحضير العجين والحشوة','الطهي','استلام الدفع'];
 if(currentCustomer){
  orderTotal=currentCustomer.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
  const lines=currentCustomer.order.map(line=>`${line.name} × ${line.quantity} = ${line.price*line.quantity} دج`).join(' · ');
  orderText.textContent=`${lines} | المجموع: ${orderTotal} دج | ${names[gameStep]}`;
 }else orderText.textContent='بانتظار زبون جديد';
 stepsEl.innerHTML='';
 const stepLabels=['استقبال','تجهيز','طهي','دفع'];
 for(let i=0;i<4;i++){
  const d=document.createElement('div');
  d.className='step'+(i<gameStep?' done':i===gameStep&&currentCustomer?' active':'');
  d.textContent=stepLabels[i];
  d.setAttribute('aria-label',stepLabels[i]+(i<gameStep?' · مكتمل':i===gameStep&&currentCustomer?' · المرحلة الحالية':''));
  stepsEl.append(d);
 }
}
function renderDialogueOrder(){
 if(!currentCustomer)return;
 suggestionPanel.classList.toggle('hidden',!currentCustomer.suggestion);
 if(currentCustomer.suggestion){const item=productMenu[currentCustomer.suggestion];suggestionText.textContent=`${item.name} — ${item.price} دج`;}
 dialogueLines.innerHTML='';
 currentCustomer.order.forEach((line,index)=>{
  const row=document.createElement('div');row.className='dialogue-line';
  const name=document.createElement('strong');name.textContent=line.name;
  const price=document.createElement('span');price.textContent=`${line.price} دج / الوحدة`;
  const controls=document.createElement('div');controls.className='quantity-controls';
  const minus=document.createElement('button');minus.type='button';minus.textContent='−';minus.dataset.index=String(index);minus.dataset.change='-1';minus.setAttribute('aria-label','إنقاص الكمية');
  const quantity=document.createElement('b');quantity.textContent=String(line.quantity);
  const plus=document.createElement('button');plus.type='button';plus.textContent='+';plus.dataset.index=String(index);plus.dataset.change='1';plus.setAttribute('aria-label','زيادة الكمية');
  controls.append(minus,quantity,plus);row.append(name,price,controls);dialogueLines.append(row);
 });
 const total=currentCustomer.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
 dialogueTotal.textContent=String(total);
 dialogueAccept.disabled=currentCustomer.order.length===0;
}
type AlgerianDialogue={customer:string;seller:string;accepted:string;waiting:string;ready:string;thanks:string;tease?:string;comeback?:string};
const algerianDialogues:AlgerianDialogue[]=[
 {customer:'السلام عليكم خويا، عطيني محجوبة سخونة.',seller:'وعليكم السلام، مرحبا بيك! دروك حبيبي.',accepted:'دروك حبيبي، نحضرهالك سخونة!',waiting:'ربي يعيشك، راني نستنى.',ready:'واش هاذ الريحة الشابة! يعطيك الصحة.',thanks:'بالصحة والراحة خويا، نورتنا!',tease:'ههه فيها توسوس هاذي لعزيز!',comeback:'نقصد المحاجب حبيبي ههه، نيتك ما تروحش بعيد!'},
 {customer:'خويا عندك محاجب بالجبن؟ راني نشتهي فيهم.',seller:'كاينين حبيبي، غير قول واش تحب!',accepted:'دروك حبيبي، خليها عليا!',waiting:'ما تطولش عليا، راني جيعان ههه.',ready:'يا سلام، جات بنينة! صحيت.',thanks:'بالصحة، ارجع وقت ما تحب!'},
 {customer:'عطيني زوج محاجب، وحدة ليا ووحدة للدار.',seller:'من عيني خويا، نزيدلك كيس مليح.',accepted:'دروك حبيبي، سخونين وجايين!',waiting:'يعطيك الصحة، راني هنا.',ready:'ريحة المحاجب وصلت حتى للزنقة!',thanks:'بالصحة والهناء، سلملي على الجماعة!'},
 {customer:'خويا ديرلي محجوبة حارة، بصح ما تحرقنيش ههه.',seller:'هههه على حسابك، حارة بالعقل!',accepted:'دروك حبيبي، نضبطهالك كيما تحب.',waiting:'راك فاهمني خويا، شوية فلفل برك.',ready:'هايلة! هاذي هي الحارة الصح.',thanks:'بالصحة، المرة الجاية نزيدولك شوية!'},
 {customer:'واش راك خويا؟ عطيني محجوبة باللحم.',seller:'لاباس الحمد لله، مرحبا بيك في أي وقت.',accepted:'دروك حبيبي، محجوبة باللحم على حقها!',waiting:'ربي يحفظك، نستنى برك.',ready:'يعطيك الصحة، خدمة نظيفة!',thanks:'بالصحة خويا، ربي يسهلك!'},
 {customer:'خويا راني مستعجل، تقدر توجدلي وحدة؟',seller:'ما تقلقش حبيبي، نخدمهالك بسرعة وبالنية.',accepted:'دروك حبيبي، سخونة وتكون واجدة!',waiting:'صحيت، راني نحسب في الدقايق ههه.',ready:'ما شاء الله، جات في الوقت!',thanks:'بالصحة، طريق السلامة!'},
 {customer:'السلام عليكم، واش تنصحني نجرب اليوم؟',seller:'وعليكم السلام! محجوبة الدار راهي بنينة بزاف.',accepted:'دروك حبيبي، نخليهالك تشهي!',waiting:'على بركة الله، فاجئني خويا.',ready:'اختيار في بلاصتو، بنينة بزاف!',thanks:'بالصحة والراحة، مرحبا بيك ديما!'},
 {customer:'خويا عطيني محجوبة، وربي يباركلك في رزقك.',seller:'آمين خويا، ربي يبارك فيك حتى نتا.',accepted:'دروك حبيبي، من عيني هاذي!',waiting:'ربي يعيشك، راني نستنى.',ready:'تبارك الله عليك، يعطيك الصحة!',thanks:'بالصحة، ربي يفتح عليك!'}
];
let dialogueTurn=0;
let activeDialogue=algerianDialogues[0];

const staffRestSpot=new THREE.Vector3(7.15,0,7.25);
const staffMeetingSpot=new THREE.Vector3(-2.65,0,2.35);
const staffMeetingFloor=new THREE.Mesh(new THREE.CircleGeometry(1.42,36),new THREE.MeshBasicMaterial({color:0x9b733a,transparent:true,opacity:.13,depthWrite:false}));staffMeetingFloor.rotation.x=-Math.PI/2;staffMeetingFloor.position.set(staffMeetingSpot.x,.018,staffMeetingSpot.z);scene.add(staffMeetingFloor);
const staffMeetingRing=new THREE.Mesh(new THREE.RingGeometry(1.28,1.34,36),new THREE.MeshBasicMaterial({color:0xe5bb68,transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false}));staffMeetingRing.rotation.x=-Math.PI/2;staffMeetingRing.position.set(staffMeetingSpot.x,.026,staffMeetingSpot.z);scene.add(staffMeetingRing);
type StaffMember={id:number;name:string;role:string;group:THREE.Group;bubble:SpeechBubble;morale:number;fatigue:number;experience:number;level:number;isSupervisor:boolean;restTimer:number;restTravelTimer?:number;fatigueWarningSent?:boolean;shiftElapsed:number;shiftBreaks:number;shiftBreakPending:boolean;shiftBreakActive:boolean;restReason?:'shift'|'manager'|'fatigue';target:THREE.Vector3;hitTimer:number;taskTimer:number;cleanIndex:number;taskLabel:string;taskStage:string;resumeTaskStage?:string;resumeTaskTimer?:number};
const staffSkillThresholds=[0,60,150,270,420];
function staffSkillLevel(experience:number){let level=1;for(let index=1;index<staffSkillThresholds.length;index++){if(experience>=staffSkillThresholds[index])level=index+1;}return level;}
function staffSkillProgress(experience:number){const level=staffSkillLevel(experience),floor=staffSkillThresholds[level-1],next=staffSkillThresholds[level]??floor,needed=next-floor,current=Math.max(0,experience-floor);return {level,current,needed,percent:level>=5?100:Math.max(0,Math.min(100,current/Math.max(1,needed)*100))};}
function staffPurchaseDiscount(worker:StaffMember){return worker.role==='موظف المشتريات'?Math.min(.08,Math.max(0,worker.level-1)*.02):0;}
function staffPurchaseCost(worker:StaffMember,ids:IngredientId[]){const base=ids.reduce((sum,id)=>sum+marketPrices[id]*10,0);return Math.max(0,Math.round(base*(1-staffPurchaseDiscount(worker))));}
function staffSkillLabel(worker:StaffMember){const progress=staffSkillProgress(worker.experience),label=progress.level>=5?'⭐ المستوى 5 · خبير':'⭐ المستوى '+progress.level+' · '+progress.current+'/'+progress.needed+' خبرة';return worker.role==='موظف المشتريات'?label+' · خصم مورد '+Math.round(staffPurchaseDiscount(worker)*100)+'%':label;}
function grantStaffExperience(worker:StaffMember,amount:number){const previous=worker.level;worker.experience=Math.min(1000000,worker.experience+Math.max(0,Math.floor(amount)));worker.level=staffSkillLevel(worker.experience);if(worker.level>previous){drawSpeechBubble(worker.bubble,'ترقيت للمستوى '+worker.level+'! وليت نخدم أسرع وبخبرة أكثر.');showToast('ترقّى '+worker.name+' إلى المستوى '+worker.level+'؛ زادت كفاءته في العمل.');}const card=managementPanel.querySelector<HTMLElement>('[data-staff-id="'+worker.id+'"]');const skillMeta=card?.querySelector<HTMLElement>('.staff-skill-meta');if(skillMeta)skillMeta.textContent=staffSkillLabel(worker);const skillFill=card?.querySelector<HTMLElement>('.staff-skill-fill');if(skillFill)skillFill.style.width=staffSkillProgress(worker.experience).percent+'%';saveGameState();}
const staffShiftDuration=90;
const staffShiftBreakDuration=11;
function staffShiftStatus(worker:StaffMember){
 if(worker.restTimer>0){
  if(worker.shiftBreakActive)return '🛌 استراحة الوردية · '+Math.ceil(worker.restTimer)+'ث';
  if(worker.restReason==='manager')return '🛌 استراحة بطلب المدير';
  if(worker.restReason==='fatigue')return '🛌 راحة بسبب الإرهاق';
  return '🛌 في الاستراحة';
 }
 if(worker.shiftBreakPending)return '⏳ الاستراحة مستحقة · تنتظر انتهاء المهمة';
 const remaining=Math.max(0,Math.ceil(staffShiftDuration-worker.shiftElapsed));
 return '🕒 الوردية '+Math.min(100,Math.round(worker.shiftElapsed/staffShiftDuration*100))+'% · راحة بعد '+remaining+'ث';
}
function staffRestOccupied(worker?:StaffMember){return staffMembers.some(other=>other!==worker&&other.restTimer>0);}
function updateStaffShiftSchedules(dt:number){
 for(const worker of staffMembers){
  if(worker.restTimer>0||worker.taskStage==='teamMeeting')continue;
  worker.shiftElapsed=Math.min(staffShiftDuration,worker.shiftElapsed+Math.max(0,dt));
  if(worker.shiftElapsed>=staffShiftDuration)worker.shiftBreakPending=true;
 }
 if(staffMeeting?.active||staffMembers.some(worker=>worker.restTimer>0))return;
 const next=staffMembers.find(worker=>worker.shiftBreakPending&&!staffHasUrgentWork(worker));
 if(!next)return;
 next.shiftBreakPending=false;next.shiftBreakActive=true;next.restReason='shift';
 next.shiftElapsed=0;next.shiftBreaks++;
 next.restTimer=staffShiftBreakDuration;next.restTravelTimer=0;
 next.taskLabel='انتهت فترة العمل، يتوجه لاستراحة الوردية';
 drawSpeechBubble(next.bubble,'كملت فترة الخدمة، ناخذ استراحة قصيرة ونرجع نعاونكم.');
 showToast('بدأت استراحة الوردية للموظف '+next.name+'؛ بقية الفريق يواصل العمل.');
 saveGameState();
}
function staffTaskSummary(worker:StaffMember){
 const stockLow=(Object.keys(ingredientStock) as IngredientId[]).some(id=>ingredientStock[id]<=3);
 const dirtIndex=cleaningDirt.findIndex(patch=>patch.visible);
 let state='جاهز للمهمة',priority='عادية',eta='دورية مستمرة';
 if(worker.taskStage==='orderPrep'||worker.taskStage==='orderPrepPickup'||worker.taskStage==='orderPrepReturn'){state='يجهز طلب الزبون الحالي';priority='عالية';const rushBoost=staffRushMultiplier(worker);if(rushBoost>1)state+=' · تسريع تلقائي '+Math.round((rushBoost-1)*100)+'% بسبب طابور الزبائن';}
 else if(worker.role==='موظف التوصيل'){
  state=delivery.active?'يتابع التوصيل':delivery.pending?'طلب توصيل ينتظر السائق':'يراقب صندوق التوصيل';
  if(delivery.pending&&!delivery.active)priority='عالية';
  if(delivery.active)eta='باقي '+Math.max(1,Math.ceil(delivery.timeLeft))+' ث للتوصيل';
 }
 else if(worker.role==='موظف المشتريات'){
  state=worker.taskStage==='toMarket'?'يتسوق لشراء النواقص':worker.taskStage==='toShop'?'يرجع بالمشتريات':stockLow?'يستعد لتعويض المخزون':'يراجع المخزون';
  if(stockLow||worker.taskStage==='toMarket')priority='عالية';
 }
 else if(worker.role==='عامل النظافة'){
  state=dirtIndex>=0?'أولوية تنظيف بقعة ظاهرة':'دورية نظافة للمحل';
  if(dirtIndex>=0){priority='عالية';eta='يتجه إليها فوراً ثم ينظفها';}
 }
 else if(worker.role==='طباخ مستقل'){
  state=worker.taskStage==='cooking'?'يطبخ دفعة مستقلة':'يرتب مطبخه الخاص';
 }
 if(worker.taskStage!=='idle'&&worker.taskTimer>0&&worker.role!=='موظف التوصيل'&&worker.role!=='عامل النظافة')eta='حوالي '+Math.max(1,Math.ceil(worker.taskTimer))+' ث';
 if(worker.taskStage==='orderPrepPickup')eta='يجمع المكونات ثم ينقلها';
 if(worker.taskStage==='orderPrepReturn')eta='في طريقه إلى المطبخ';
 if(worker.taskStage==='toMarket')eta='شراء النواقص والعودة';
 if(worker.restTimer>0){const walkingToRest=worker.group.position.distanceTo(staffRestSpot)>.8;state=worker.shiftBreakActive?'استراحة الوردية':walkingToRest?'يتجه إلى مكان الاستراحة':'يأخذ استراحة قصيرة ويستعيد نشاطه';eta=walkingToRest?'الوصول ثم استراحة قصيرة':'العودة بعد '+Math.ceil(worker.restTimer)+' ث';}else if(worker.fatigue>=85){state+=' · يطلب استراحة قريباً';priority='عالية';}else if(worker.fatigue>=65){state+=' · متعب ويحتاج راحة قريباً';}
 if(worker.morale<=35){state+=' · معنويات منخفضة والأداء أبطأ';priority='عالية';}
 return {state,priority,eta};
}
type Applicant={name:string;role:string;group:THREE.Group;bubble:SpeechBubble;target:THREE.Vector3};
const staffMembers:StaffMember[]=[];
let staffMeeting:{active:boolean;timeLeft:number;gatherElapsed:number;startedAtMs:number;briefingStartedAtMs:number|null;participantIds:number[];phase:'gathering'|'briefing'}|null=null;
let staffOrderPrep:{active:boolean;ingredientsReady:boolean;doughReady:boolean;startedAt:number}|null=null;
function beginStaffOrderPrep(){if(staffMeeting?.active)finishStaffMeeting(false);if(staffOrderPrep?.active)return;const buyer=staffMembers.find(worker=>worker.role==='موظف المشتريات'),cook=staffMembers.find(worker=>worker.role==='طباخ مستقل');if(!buyer&&!cook){prepareCookingScene();return;}staffOrderPrep={active:true,ingredientsReady:!buyer,doughReady:!cook,startedAt:clock.elapsedTime};
 [buyer,cook].forEach(worker=>{if(worker&&worker.restTimer>0){worker.restTimer=0;worker.fatigue=Math.min(worker.fatigue,75);}});[buyer,cook].forEach(worker=>{if(worker&&!['orderPrep','orderPrepPickup','orderPrepReturn'].includes(worker.taskStage)){worker.resumeTaskStage=worker.taskStage;worker.resumeTaskTimer=worker.taskTimer;}});if(buyer){buyer.taskStage='orderPrepPickup';buyer.taskTimer=0;buyer.taskLabel='يجمع مكونات الطلب الحالي';drawSpeechBubble(buyer.bubble,'نوقف المهمة الثانوية لحظة ونجهز طلب الزبون أولاً.');}if(cook){cook.taskStage='orderPrep';cook.taskTimer=7+Math.min(5,currentCustomer?.order.reduce((sum,line)=>sum+line.quantity,0)??1);cook.taskLabel='يحضّر عجينة الطلب في مطبخه المستقل';drawSpeechBubble(cook.bubble,'نخلي الدفعة الاحتياطية ونجهز طلب الزبون أولاً.');}refreshManagement();showToast('أولوية الفريق الآن لطلب الزبون؛ المهام الثانوية تستأنف بعده.');}
function finishStaffOrderPrepIfReady(){if(!staffOrderPrep?.active||!staffOrderPrep.ingredientsReady||!staffOrderPrep.doughReady)return;staffOrderPrep.active=false;staffOrderPrep=null;staffMembers.forEach(worker=>{if(worker.resumeTaskStage!==undefined){worker.taskStage=worker.resumeTaskStage;worker.taskTimer=worker.resumeTaskTimer??20;delete worker.resumeTaskStage;delete worker.resumeTaskTimer;}else if(worker.taskStage==='orderPrep'||worker.taskStage==='orderPrepPickup'||worker.taskStage==='orderPrepReturn'){worker.taskStage='idle';worker.taskTimer=20;}});if(currentCustomer&&orderAccepted){drawSpeechBubble(currentCustomer.bubble,'يعطيكم الصحة، الفريق راه يجهز طلبيتي!');prepareCookingScene();showToast('اكتمل تجهيز الفريق! المهام الثانوية رجعت لطابورها، ودورك الآن تكمل الطهي.');}}
const staffRoles=['موظف التوصيل','موظف المشتريات','عامل النظافة','طباخ مستقل'];
function staffTarget(role:string){if(role==='موظف التوصيل')return new THREE.Vector3(-.2,0,-1.8);if(role==='موظف المشتريات')return new THREE.Vector3(-6.8,0,5.6);if(role==='عامل النظافة')return new THREE.Vector3(-5.2,0,1.8);return new THREE.Vector3(-7.25,0,-6.55);}
function attachSupplyCrate(group:THREE.Group){if(group.userData.supplyCrate)return;const crate=new THREE.Group();box(crate,0,0,0,.34,.28,.28,materials.wood);box(crate,0,.145,0,.36,.035,.3,materials.woodLight);box(crate,0,.03,.151,.22,.08,.018,materials.gold);sphere(crate,-.095,.17,-.035,.078,materials.red);sphere(crate,.055,.17,-.025,.075,materials.green);cylinder(crate,.12,.19,.055,.045,.052,.18,materials.gold,12);box(crate,0,.24,-.13,.32,.025,.025,materials.dark);crate.position.set(.39,.82,.25);crate.rotation.z=-.08;crate.visible=false;group.add(crate);group.userData.supplyCrate=crate;}
function attachDeliveryClipboard(group:THREE.Group){if(group.userData.deliveryClipboard)return;const arms=group.userData.walkArms as THREE.Group[]|undefined;if(!arms?.[1])return;const clipboard=new THREE.Group();box(clipboard,0,0,0,.29,.4,.035,materials.wood);box(clipboard,0,-.008,.021,.255,.35,.012,materials.cream,false);box(clipboard,0,.17,.03,.095,.035,.012,materials.gold,false);for(let i=0;i<4;i++)box(clipboard,0,.105-i*.065,.03,.19,.008,.006,materials.woodLight,false);const pencil=cylinder(clipboard,.105,.025,.05,.009,.009,.25,materials.red,8);pencil.rotation.z=-.12;clipboard.position.set(0,-.43,.13);clipboard.rotation.x=-.14;clipboard.rotation.z=-.1;arms[1].add(clipboard);group.userData.deliveryClipboard=clipboard;group.userData.deliveryPencil=pencil;clipboard.visible=false;}
function attachCleanerTool(group:THREE.Group){if(group.userData.cleaningTool)return;const broom=new THREE.Group();cylinder(broom,0,.4,0,.026,.026,.8,materials.wood,8);box(broom,0,.025,0,.34,.055,.13,materials.woodLight);for(let i=0;i<8;i++)box(broom,-.145+i*.041,-.035,0,.025,.085,.105,materials.dark,false);broom.position.set(.38,.09,.28);group.add(broom);group.userData.cleaningTool=broom;}
const staffRestCorner=new THREE.Group();staffRestCorner.position.set(8.45,0,7.8);scene.add(staffRestCorner);
box(staffRestCorner,0,.48,0,1.75,.16,.58,materials.wood);
for(const x of [-.72,.72])for(const z of [-.2,.2])box(staffRestCorner,x,.23,z,.1,.48,.1,materials.dark,false);
box(staffRestCorner,0,1.02,-.25,1.75,.88,.14,materials.wood);
const restTable=new THREE.Group();restTable.position.set(-1.35,0,-.15);staffRestCorner.add(restTable);box(restTable,0,.58,0,.58,.12,.58,materials.woodLight);for(const x of [-.2,.2])for(const z of [-.2,.2])box(restTable,x,.29,z,.055,.58,.055,materials.wood);
cylinder(restTable,0,.79,0,.12,.12,.28,materials.green,16);cylinder(restTable,0,.94,0,.09,.09,.04,materials.gold,16);
const staffKitchen=new THREE.Group();staffKitchen.position.set(-7.25,0,-6.15);scene.add(staffKitchen);box(staffKitchen,0,.62,0,3.35,1.05,1.45,materials.wood);box(staffKitchen,0,1.18,0,3.48,.12,1.58,materials.woodLight);cylinder(staffKitchen,0,1.31,-.08,.68,.68,.13,materials.metal,40);cylinder(staffKitchen,0,1.39,-.08,.53,.53,.035,mat('#292d2f'),40);box(staffKitchen,0,2.05,-.72,3.4,1.2,.12,materials.dark);box(staffKitchen,0,2.05,-.64,3.2,.98,.035,materials.green,false);
const staffKitchenLabelCanvas=document.createElement('canvas');staffKitchenLabelCanvas.width=512;staffKitchenLabelCanvas.height=128;const staffKitchenLabelCtx=staffKitchenLabelCanvas.getContext('2d')!;staffKitchenLabelCtx.fillStyle='#173c2a';staffKitchenLabelCtx.fillRect(0,0,512,128);staffKitchenLabelCtx.fillStyle='#fff0c9';staffKitchenLabelCtx.font='bold 54px Cairo,sans-serif';staffKitchenLabelCtx.textAlign='center';staffKitchenLabelCtx.fillText('مطبخ الطاهي المساعد',256,84);const staffKitchenTexture=new THREE.CanvasTexture(staffKitchenLabelCanvas);staffKitchenTexture.colorSpace=THREE.SRGBColorSpace;const staffKitchenSign=new THREE.Mesh(new THREE.PlaneGeometry(3.05,.72),new THREE.MeshBasicMaterial({map:staffKitchenTexture}));staffKitchenSign.position.set(0,2.05,-.615);staffKitchen.add(staffKitchenSign);const staffKitchenDough=new THREE.Mesh(new THREE.CylinderGeometry(.47,.49,.045,40),mat('#d8b477'));staffKitchenDough.position.set(0,1.49,-.08);staffKitchenDough.visible=false;staffKitchen.add(staffKitchenDough);const staffKitchenSpatula=new THREE.Group();box(staffKitchenSpatula,0,.18,0,.055,.36,.055,materials.wood);box(staffKitchenSpatula,0,-.02,0,.28,.035,.12,materials.metal);staffKitchenSpatula.position.set(.82,1.52,.05);staffKitchen.add(staffKitchenSpatula);const staffKitchenRollingPin=new THREE.Group();cylinder(staffKitchenRollingPin,0,0,0,.055,.055,.62,materials.woodLight,16).rotation.z=Math.PI/2;for(const x of[-.38,.38]){cylinder(staffKitchenRollingPin,x,0,0,.035,.035,.16,materials.dark,12).rotation.z=Math.PI/2;}staffKitchenRollingPin.position.set(-.42,1.56,.08);staffKitchenRollingPin.visible=false;staffKitchen.add(staffKitchenRollingPin);const staffKitchenGlow=new THREE.PointLight(0xff8b37,0,2.5);staffKitchenGlow.position.set(0,1.75,-.08);staffKitchen.add(staffKitchenGlow);const cleanerTargets=[new THREE.Vector3(-5.2,0,1.8),new THREE.Vector3(-1.8,0,1.7),new THREE.Vector3(2.1,0,2.2),new THREE.Vector3(5.4,0,1.6)];
// Visible floor mess gives the cleaner a real, measurable job instead of an endless empty patrol.
const cleaningDirt:THREE.Group[]=cleanerTargets.map((target,index)=>{
 const patch=new THREE.Group();patch.position.set(target.x,.012,target.z);
 const stain=new THREE.Mesh(new THREE.CircleGeometry(.24+(index%2)*.045,24),new THREE.MeshStandardMaterial({color:0x65472f,roughness:1,transparent:true,opacity:.72,depthWrite:false}));
 stain.rotation.x=-Math.PI/2;stain.scale.set(1.25,.72,1);patch.add(stain);
 for(let crumb=0;crumb<5;crumb++){const speck=new THREE.Mesh(new THREE.SphereGeometry(.025+(crumb%2)*.012,8,6),new THREE.MeshStandardMaterial({color:crumb%2?0x9b754b:0x4d3828,roughness:1}));const angle=crumb*2.4,r=.16+(crumb%3)*.055;speck.position.set(Math.cos(angle)*r,.006,Math.sin(angle)*r);speck.scale.set(1,.22,.8);patch.add(speck);}
 patch.visible=false;scene.add(patch);return patch;
});
function spawnCleaningDirt(){const clean=cleaningDirt.filter(patch=>!patch.visible);if(!clean.length)return;const patch=clean[Math.floor(Math.random()*clean.length)];patch.visible=true;}
const departingApplicants:{group:THREE.Group;target:THREE.Vector3;bubble:SpeechBubble}[]=[];
let applicant:Applicant|null=null;
let applicantTimer=24;
let nextStaffId=1;
// Rebuild the employee models from the local save after a page reload.
(savedGame.staff||[]).slice(0,4).forEach((saved,index)=>{
 const look=customerLooks[index%customerLooks.length],group=makeCustomer(look);group.scale.setScalar(look.height);group.position.set(-3+index*.5,0,-.65);scene.add(group);
 const bubble=createSpeechBubble(group),role=saved.role==='بائع'?'موظف التوصيل':saved.role==='طباخ'?'طباخ مستقل':staffRoles.includes(saved.role)?saved.role:'عامل النظافة';const target=staffTarget(role);staffMembers.push({id:nextStaffId++,name:saved.name,role,group,bubble,morale:validNumber(saved.morale,100,0,100),fatigue:validNumber(saved.fatigue,0,0,100),experience:validNumber(saved.experience,0,0,1000000),level:staffSkillLevel(validNumber(saved.experience,0,0,1000000)),isSupervisor:saved.isSupervisor===true,restTimer:0,shiftElapsed:validNumber(saved.shiftElapsed,index*18,0,90),shiftBreaks:validNumber(saved.shiftBreaks,0,0,100000),shiftBreakPending:false,shiftBreakActive:false,target,hitTimer:0,taskTimer:35+index*9,cleanIndex:index%4,taskLabel:'يستعد للعمل',taskStage:'idle'});group.userData.staff=true;if(role==='عامل النظافة')attachCleanerTool(group);if(role==='موظف المشتريات')attachSupplyCrate(group);if(role==='موظف التوصيل')attachDeliveryClipboard(group);
});
helperLevel=staffMembers.length;
const applicantPanel=document.createElement('section');applicantPanel.id='applicant-panel';applicantPanel.className='hidden';
applicantPanel.innerHTML='<div class="applicant-box"><strong>مترشح جديد للعمل</strong><p id="applicant-intro"></p><label for="reject-note">ملاحظتك عند الرفض (اختياري)</label><textarea id="reject-note" maxlength="90" placeholder="اكتب سبب الرفض..."></textarea><div class="applicant-actions"><button id="reject-applicant" type="button">رفض</button><button id="accept-applicant" type="button">قبول وتوظيف</button></div></div>';

app.append(applicantPanel);
const gameOverPanel=document.createElement('section');
gameOverPanel.id='game-over-panel';gameOverPanel.className='hidden';
gameOverPanel.innerHTML='<div class="game-over-box"><strong>انتهت الجولة</strong><p>نفد رأس المال أو لم يعد يكفي لشراء المكونات.</p><span>ابدأ من جديد برأس مال 2000 دج.</span><button id="restart-round" type="button">ابدأ جولة جديدة</button></div>';
app.append(gameOverPanel);
gameOverPanel.querySelector<HTMLButtonElement>('#restart-round')!.addEventListener('click',()=>{localStorage.removeItem(SAVE_KEY);window.location.reload();});
function triggerGameOver(){
 if(gameOver)return;
 gameOver=true;started=false;enteringShop=false;handoffActive=false;servingBag.visible=false;
 dialoguePanel.classList.add('hidden');paymentPanel.classList.add('hidden');applicantPanel.classList.add('hidden');managementPanel.classList.add('hidden');
 gameOverPanel.classList.remove('hidden');
}
const orderInbox=document.createElement('section');
orderInbox.id='order-inbox';orderInbox.className='request-inbox';
orderInbox.innerHTML='<div class="inbox-heading"><strong>🥘 طلبات المحاجب</strong><span id="order-inbox-count">0</span></div><div id="order-inbox-list" class="inbox-list"><small>لا توجد طلبات جديدة.</small></div>';
const hiringInbox=document.createElement('section');
hiringInbox.id='hiring-inbox';hiringInbox.className='request-inbox';
hiringInbox.innerHTML='<div class="inbox-heading"><strong>👷 طلبات التوظيف</strong><span id="hiring-inbox-count">0</span></div><div id="hiring-inbox-list" class="inbox-list"><small>لا يوجد مترشحون حالياً.</small></div>';
app.append(orderInbox,hiringInbox);
function refreshRequestInboxes(){
 const orderList=orderInbox.querySelector<HTMLElement>('#order-inbox-list')!;
 const orderCount=orderInbox.querySelector<HTMLElement>('#order-inbox-count')!;
 const pendingOrders=customers.filter(customer=>customer.state!=='leaving');
 orderCount.textContent=String(pendingOrders.length);
 orderList.innerHTML='';
 if(!pendingOrders.length)orderList.innerHTML='<small>لا توجد طلبات جديدة.</small>';
 pendingOrders.forEach((customer,index)=>{
  const card=document.createElement('div');card.className='inbox-item service-order-card';
  const total=customer.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
  const heading=document.createElement('div');heading.className='service-order-heading';
  const name=document.createElement('strong');name.textContent=(customer.prestigeGuest?'👑 ضيف مميز · ':'')+customer.customerName+(customer.returning?' · زبون دائم':'')+' · '+(customer.prestigeGuest?'طلبية خاصة كبيرة':customer.kind==='family'?'طلب عائلي':customer.kind==='worker'?'زبون مستعجل':customer.kind==='student'?'طالب':'زبون '+(index+1));
  const status=document.createElement('em');
  status.textContent=customer.state==='dining'?'يتناول الطعام':customer===currentCustomer?(orderAccepted?'قيد التحضير':'دورك الآن'):'في الانتظار';
  status.className=customer===currentCustomer&&customer.patience/customer.patienceMax<.35?'service-urgent':'';
  heading.append(name,status);
  const info=document.createElement('span');
  info.textContent=customer.order.map(line=>line.name+' × '+line.quantity).join('، ');
  const footer=document.createElement('div');footer.className='service-order-footer';
  const amount=document.createElement('b');amount.textContent=total+' دج';
  const action=document.createElement('button');action.type='button';action.dataset.request='order';action.dataset.customer=String(customers.indexOf(customer));action.textContent=customer===currentCustomer?'فتح الطلب':'عرض الطلب';
  action.disabled=customer.state==='dining'||!!(currentCustomer&&currentCustomer!==customer&&orderAccepted);
  footer.append(amount,action);
  card.append(heading,info);
  if(customer===currentCustomer&&customer.state==='waiting'){
   const meter=document.createElement('div');meter.className='service-patience';
   const fill=document.createElement('i');const remaining=Math.max(0,Math.min(1,customer.patience/customer.patienceMax));fill.style.width=(remaining*100)+'%';
   if(remaining<.35)fill.classList.add('critical');else if(remaining<.6)fill.classList.add('warning');
   meter.append(fill);card.append(meter);
  }
  card.append(footer);orderList.append(card);
 });
 const hiringList=hiringInbox.querySelector<HTMLElement>('#hiring-inbox-list')!;
 const hiringCount=hiringInbox.querySelector<HTMLElement>('#hiring-inbox-count')!;
 hiringCount.textContent=applicant?'1':'0';hiringList.innerHTML='';
 if(!applicant)hiringList.innerHTML='<small>لا يوجد مترشحون حالياً.</small>';
 else{
  const card=document.createElement('div');card.className='inbox-item';
  const info=document.createElement('span');info.textContent=applicant.name+' · '+applicant.role;
  const action=document.createElement('button');action.type='button';action.dataset.request='applicant';action.textContent='مراجعة الطلب';
  card.append(info,action);hiringList.append(card);
 }
}
app.addEventListener('click',event=>{
 const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-request]');
 if(!button)return;
 if(button.dataset.request==='applicant'){openApplicantDecision();return;}
 if(button.dataset.request==='order'){
  const customer=customers[Number(button.dataset.customer)];
  if(customer&&customer.state!=='leaving'&&(!currentCustomer||currentCustomer===customer||!orderAccepted))openOrderDialogue(customer);
 }
});

const applicantNames=['سفيان','ياسين','مراد','بلال','كمال','رياض','أمين','وليد'];
function openApplicantDecision(){if(!applicant)return;const intro=applicantPanel.querySelector<HTMLElement>('#applicant-intro')!;intro.textContent='السلام عليكم خويا، أنا '+applicant.name+'. نحب نخدم معاك كـ '+applicant.role+' في محل المحاجب. تقبلني؟';applicantPanel.querySelector<HTMLTextAreaElement>('#reject-note')!.value='';applicantPanel.classList.remove('hidden');drawSpeechBubble(applicant.bubble,'خويا، كاين خدمة؟ نحب نخدم معاك!');}
function acceptApplicant(){if(!applicant)return;if(staffMembers.length>=4){showToast('اكتمل فريق العمل: أربعة مناصب متخصصة.');return;}const candidate=applicant;applicant=null;const role=candidate.role;const target=staffTarget(role);staffMembers.push({id:nextStaffId++,name:candidate.name,role,group:candidate.group,bubble:candidate.bubble,morale:100,fatigue:0,experience:0,level:1,isSupervisor:false,restTimer:0,shiftElapsed:Math.min(90,staffMembers.length*18),shiftBreaks:0,shiftBreakPending:false,shiftBreakActive:false,target,hitTimer:0,taskTimer:45,cleanIndex:staffMembers.length%4,taskLabel:'يستعد للعمل',taskStage:'idle'});helperLevel=staffMembers.length;candidate.group.userData.staff=true;if(role==='عامل النظافة')attachCleanerTool(candidate.group);if(role==='موظف المشتريات')attachSupplyCrate(candidate.group);if(role==='موظف التوصيل')attachDeliveryClipboard(candidate.group);drawSpeechBubble(candidate.bubble,'يعطيك الصحة خويا! نبدأ الخدمة دروك.');applicantPanel.classList.add('hidden');refreshRequestInboxes();refreshManagement();updateHud();showToast('مبروك! '+candidate.name+' انضم لفريق محل المحاجب.');}
function rejectApplicant(){if(!applicant)return;const candidate=applicant;const note=applicantPanel.querySelector<HTMLTextAreaElement>('#reject-note')!.value.trim();applicant=null;departingApplicants.push({group:candidate.group,target:new THREE.Vector3(candidate.group.position.x,0,11),bubble:candidate.bubble});applicantPanel.classList.add('hidden');refreshRequestInboxes();drawSpeechBubble(sellerBubble,note?'ماتبغوش زوالي: '+note:'ماتبغوش زوالي!');drawSpeechBubble(candidate.bubble,'ماشي مشكل خويا، ربي يجيب الخير.');showToast('رفضت طلب التوظيف.');}
applicantPanel.querySelector('#accept-applicant')!.addEventListener('click',acceptApplicant);
applicantPanel.querySelector('#reject-applicant')!.addEventListener('click',rejectApplicant);
function slapEmployee(id:number){const worker=staffMembers.find(item=>item.id===id);if(!worker)return;if(worker.hitTimer>0){showToast('استنى شوية قبل الحركة الكرتونية التالية.');return;}worker.morale=Math.max(0,worker.morale-25);worker.hitTimer=1.1;drawSpeechBubble(worker.bubble,'آه خويا! راني نخدم معاك ههه!');drawSpeechBubble(sellerBubble,'صفعة كرتونية برك، ارجع للخدمة ههه!');reputation=Math.max(0,reputation-2);refreshManagement();updateHud();showToast('معنويات '+worker.name+': '+worker.morale+'%');}
function fireEmployee(id:number){if(staffMeeting?.active)finishStaffMeeting(false);const index=staffMembers.findIndex(item=>item.id===id);if(index<0)return;const worker=staffMembers[index];drawSpeechBubble(sellerBubble,'سمحلي '+worker.name+'، راك مطرود من الخدمة.');scene.remove(worker.group);staffMembers.splice(index,1);helperLevel=staffMembers.length;staffMembers.forEach((member,i)=>member.target.set(i===0?-3.1:-.2,0,-.65));refreshManagement();updateHud();showToast('تم طرد '+worker.name+' من المحل.');}
function updatePayroll(dt:number){if(!started||gameOver)return;if(!staffMembers.length){payrollTimer=payrollInterval;return;}payrollTimer-=dt;if(payrollTimer>0)return;payrollTimer=payrollInterval;let unpaid=0,paidTotal=0;for(const worker of staffMembers){if(money>=salaryPerWorker){money-=salaryPerWorker;paidTotal+=salaryPerWorker;worker.morale=Math.min(100,worker.morale+5);drawSpeechBubble(worker.bubble,'يعطيك الصحة خويا، وصلت الخلصة!');}else{worker.morale=Math.max(0,worker.morale-15);unpaid++;drawSpeechBubble(worker.bubble,'خويا، مازال ما خلصتنيش!');}}if(paidTotal)recordFinance('expense','payroll','دفع أجور الموظفين',paidTotal);if(money<=0){updateHud();triggerGameOver();return;}if(unpaid)reputation=Math.max(0,reputation-1);refreshManagement();updateHud();}
function updateHiring(dt:number){if(!started)return;applicantTimer-=dt;if(applicantTimer<=0&&!applicant&&staffMembers.length<4){const look=customerLooks[Math.floor(Math.random()*customerLooks.length)];const group=makeCustomer(look);group.scale.setScalar(look.height);group.position.set((Math.random()-.5)*2,0,7.2);scene.add(group);const name=applicantNames[Math.floor(Math.random()*applicantNames.length)];const bubble=createSpeechBubble(group);const occupiedRoles=new Set(staffMembers.map(member=>member.role));const availableRoles=staffRoles.filter(item=>!occupiedRoles.has(item));const role=availableRoles[Math.floor(Math.random()*availableRoles.length)]??staffRoles[0];applicant={name,role,group,bubble,target:new THREE.Vector3(.7,0,3.3)};refreshRequestInboxes();drawSpeechBubble(bubble,'نحب نخدم معاكم!');applicantTimer=75+Math.random()*35;showToast('مترشح جديد لمنصب '+role+' وصل للمحل!');}if(applicant){const delta=applicant.target.clone().sub(applicant.group.position);if(delta.length()>.12){applicant.group.position.addScaledVector(delta.normalize(),dt*1.65);applicant.group.rotation.y=Math.atan2(delta.x,delta.z);}else if(applicantPanel.classList.contains('hidden'))openApplicantDecision();}for(const leaving of [...departingApplicants]){const delta=leaving.target.clone().sub(leaving.group.position);if(delta.length()>.15){leaving.group.position.addScaledVector(delta.normalize(),dt*2);leaving.group.rotation.y=Math.atan2(delta.x,delta.z);}else{scene.remove(leaving.group);departingApplicants.splice(departingApplicants.indexOf(leaving),1);}}}
function completeStaffRest(worker:StaffMember){const wasShiftBreak=worker.shiftBreakActive;worker.restTimer=0;worker.shiftBreakActive=false;worker.restReason=undefined;delete worker.restTravelTimer;worker.fatigueWarningSent=false;worker.taskLabel='عاد من الاستراحة ويستأنف مهمته';drawSpeechBubble(worker.bubble,wasShiftBreak?'خلصت استراحة الوردية، نرجع نخدم بنشاط!':'ارتحت شوية، نرجع نخدم بنشاط!');saveGameState();}
function staffRushMultiplier(worker:StaffMember){if(!staffOrderPrep?.active||!['orderPrep','orderPrepPickup','orderPrepReturn'].includes(worker.taskStage))return 1;const waitingCount=customers.filter(customer=>customer!==currentCustomer&&(customer.state==='arriving'||customer.state==='waiting')).length;return waitingCount>=3?1.18:waitingCount>=1?1.1:1;}
function activeStaffSupervisor(){return staffMembers.find(worker=>worker.isSupervisor&&worker.restTimer<=0);}
function staffLeadershipBonus(worker:StaffMember){const leader=activeStaffSupervisor();if(!leader||leader.id===worker.id)return 0;return Math.min(.08,.05+Math.max(0,leader.level-3)*.015);}
function staffLeadershipLabel(worker:StaffMember){if(worker.isSupervisor){const rate=Math.min(.08,.05+Math.max(0,worker.level-3)*.015);return '👑 رئيس القسم · يرفع إنتاجية الفريق '+Math.round(rate*100)+'%';}const leader=activeStaffSupervisor();return leader?'🤝 تحت إشراف '+leader.name+' · تنسيق +'+Math.round(staffLeadershipBonus(worker)*100)+'%':'لا يوجد رئيس قسم حالياً';}
function appointStaffSupervisor(id:number){if(staffMeeting?.active)finishStaffMeeting(false);const worker=staffMembers.find(item=>item.id===id);if(!worker)return;if(worker.isSupervisor){worker.isSupervisor=false;drawSpeechBubble(worker.bubble,'سلمت مسؤولية القسم، نركز على خدمتي اليومية.');showToast('تم إعفاء '+worker.name+' من رئاسة القسم.');}else{if(worker.level<3){showToast('الترقية لرئاسة القسم متاحة ابتداءً من المستوى الثالث.');return;}staffMembers.forEach(member=>member.isSupervisor=false);worker.isSupervisor=true;drawSpeechBubble(worker.bubble,'يعطيكم الصحة، من اليوم ننظم الخدمة ونعاون الفريق كامل!');showToast('تم تعيين '+worker.name+' رئيساً للقسم؛ الفريق القريب يستفيد من تنسيق إضافي.');}saveGameState();refreshManagement();}
function staffMeetingBlockReason(id:number){
 const leader=staffMembers.find(worker=>worker.id===id);
 if(staffMeeting?.active)return 'اجتماع الفريق جارٍ بالفعل.';
 if(!leader?.isSupervisor)return 'استدعاء الاجتماع متاح لرئيس القسم فقط.';
 if(leader.restTimer>0)return 'رئيس القسم في الاستراحة حالياً.';
 if(staffMembers.length<2)return 'تحتاج إلى موظفين اثنين على الأقل لعقد الاجتماع.';
 if(staffOrderPrep?.active||orderAccepted)return 'الأولوية الآن لطلب زبون؛ أكمل الخدمة أولاً.';
 if(staffMembers.some(worker=>worker.restTimer>0))return 'انتظر عودة جميع الموظفين من الاستراحة.';
 if(staffMembers.some(worker=>worker.shiftBreakPending))return 'هناك موظف حان موعد استراحته؛ نظّم الاستراحات أولاً.';
 if(staffMembers.some(worker=>staffHasUrgentWork(worker)))return 'هناك مهمة عاجلة؛ لا توقف العمل الآن.';
 if(staffMembers.some(worker=>worker.fatigue>=96))return 'أحد الموظفين مرهق جداً ويحتاج إلى الراحة أولاً.';
 return '';
}
function staffMeetingTarget(worker:StaffMember){
 const meeting=staffMeeting;if(!meeting)return staffMeetingSpot.clone();
 const index=Math.max(0,meeting.participantIds.indexOf(worker.id));
 const angle=(Math.PI*2*index)/Math.max(1,meeting.participantIds.length);
 return new THREE.Vector3(staffMeetingSpot.x+Math.cos(angle)*.86,0,staffMeetingSpot.z+Math.sin(angle)*.86);
}
function startStaffMeeting(id:number){
 const reason=staffMeetingBlockReason(id);if(reason){showToast(reason);return;}
 const participants=staffMembers.slice();
 staffMeeting={active:true,timeLeft:6.5,gatherElapsed:0,startedAtMs:performance.now(),briefingStartedAtMs:null,participantIds:participants.map(worker=>worker.id),phase:'gathering'};
 participants.forEach(worker=>{
  worker.resumeTaskStage=worker.taskStage;worker.resumeTaskTimer=worker.taskTimer;
  worker.taskStage='teamMeeting';worker.taskLabel='يتجه إلى نقطة اجتماع الفريق';
 });
 const leader=participants.find(worker=>worker.id===id);
 if(leader)drawSpeechBubble(leader.bubble,'يا جماعة، نديروا اجتماع قصير وننظموا الخدمة!');
 saveGameState();refreshManagement();showToast('رئيس القسم استدعى اجتماعاً قصيراً؛ العمال يتجمعون في نقطة التنسيق.');
}
function finishStaffMeeting(completed:boolean,reason:'cancelled'|'timeout'='cancelled'){
 const meeting=staffMeeting;if(!meeting)return;
 const participants=meeting.participantIds.map(id=>staffMembers.find(worker=>worker.id===id)).filter((worker):worker is StaffMember=>!!worker);
 const leader=participants.find(worker=>worker.isSupervisor);
 staffMeeting=null;
 participants.forEach(worker=>{
  if(worker.taskStage==='teamMeeting'){
   worker.taskStage=worker.resumeTaskStage??'idle';worker.taskTimer=worker.resumeTaskTimer??20;
   delete worker.resumeTaskStage;delete worker.resumeTaskTimer;
   worker.taskLabel=completed?'عاد إلى مهمته بعد اجتماع الفريق':'استأنف مهمته بعد إيقاف الاجتماع';
  }
 });
 if(completed){
  const moraleGain=Math.min(12,8+Math.max(0,(leader?.level??3)-3)*2);
  participants.forEach(worker=>{
   worker.morale=Math.min(100,worker.morale+moraleGain);
   worker.fatigue=Math.max(0,worker.fatigue-2);
   grantStaffExperience(worker,4);
  });
  if(leader)drawSpeechBubble(leader.bubble,'يعطيكم الصحة! كل واحد يرجع لمهمته، نخدموا كفريق واحد.');
  showToast('انتهى اجتماع الفريق: تحسنت المعنويات +'+moraleGain+'% لكل موظف، واكتسب كل عامل 4 خبرة.');
 }else if(reason==='timeout')showToast('تعذر وصول الفريق إلى نقطة الاجتماع؛ عاد كل موظف إلى مهمته دون انتقال مفاجئ.');else showToast('تم إيقاف الاجتماع؛ عاد كل موظف إلى مهمته.');
 saveGameState();refreshManagement();
}
function updateStaffMeeting(dt:number){
 const meeting=staffMeeting;if(!meeting?.active)return;
 const participants=meeting.participantIds.map(id=>staffMembers.find(worker=>worker.id===id)).filter((worker):worker is StaffMember=>!!worker);
 if(participants.length!==meeting.participantIds.length||participants.some(worker=>worker.restTimer>0)){
  finishStaffMeeting(false);return;
 }
 const elapsed=Math.max(0,(performance.now()-meeting.startedAtMs)/1000);
 if(meeting.phase==='gathering'){
  const arrived=participants.every(worker=>worker.taskStage==='teamMeeting'&&worker.group.position.distanceTo(staffMeetingTarget(worker))<.72);
  meeting.gatherElapsed=Math.min(14,elapsed);
  if(!arrived&&elapsed<14)return;
  if(!arrived){finishStaffMeeting(false,'timeout');return;}
  meeting.phase='briefing';
  meeting.briefingStartedAtMs=performance.now();
  meeting.timeLeft=6.5;
  const leader=participants.find(worker=>worker.isSupervisor);
  if(leader)drawSpeechBubble(leader.bubble,'نراجعوا الخدمة ونقسموا المهام، كل واحد يعرف واش عليه.');
  showToast('اجتمع الفريق؛ بدأ التنسيق بين الموظفين.');
  refreshManagement();
 }
 const briefingElapsed=meeting.briefingStartedAtMs===null?0:Math.max(0,(performance.now()-meeting.briefingStartedAtMs)/1000);
 meeting.timeLeft=Math.max(0,6.5-briefingElapsed);
 if(meeting.timeLeft<=0)finishStaffMeeting(true);
}
function staffWorkRate(worker:StaffMember){const moraleRate=.7+Math.max(0,Math.min(100,worker.morale))*.003;const fatigueRate=1-Math.max(0,Math.min(100,worker.fatigue))*.0015;const skillRate=1+(Math.max(1,Math.min(5,worker.level))-1)*.035;const leadershipRate=1+staffLeadershipBonus(worker);return moraleRate*fatigueRate*skillRate*leadershipRate*staffRushMultiplier(worker);}
function staffHasUrgentWork(worker:StaffMember){if(['orderPrep','orderPrepPickup','orderPrepReturn'].includes(worker.taskStage))return true;if(worker.role==='موظف التوصيل')return !!delivery.pending||!!delivery.active;if(worker.role==='موظف المشتريات'){if(worker.taskStage==='toMarket'||worker.taskStage==='toShop')return true;const affordableRestock=lowIngredients().slice(0,4);const estimatedCost=staffPurchaseCost(worker,affordableRestock);return affordableRestock.length>0&&Number.isFinite(estimatedCost)&&estimatedCost>0&&money>=estimatedCost;}if(worker.role==='عامل النظافة')return cleaningDirt.some(patch=>patch.visible);return false;}
function moveStaff(worker:StaffMember,target:THREE.Vector3,dt:number,speed=1.65){
 worker.target.copy(target);
 const delta=target.clone().sub(worker.group.position);
 const arms=worker.group.userData.walkArms as THREE.Group[];
 const distanceToTarget=delta.length();
 if(distanceToTarget>.18){
  const desired=delta.normalize();
  const separation=new THREE.Vector3();
  // Every employee is a physical obstacle, including colleagues who are resting or in a briefing.
  for(const other of staffMembers){
   if(other===worker)continue;
   const offset=worker.group.position.clone().sub(other.group.position);offset.y=0;
   let distance=offset.length();
   if(distance<1.9){
    if(distance<.001){
     const side=worker.id<other.id?-1:1;
     offset.set(side,0,(worker.id%2===0?1:-1)*.65);distance=offset.length();
    }
    const strength=Math.pow(Math.max(0,(1.9-distance)/1.9),1.45);
    offset.normalize().multiplyScalar(strength*(distance<1.12?2.8:1.65));
    separation.add(offset);
   }
  }
  const steering=desired.clone();
  if(separation.lengthSq()>.0001)steering.addScaledVector(separation.clampLength(0,2.2),1.55);
  if(steering.lengthSq()<.025){
   const side=worker.id%2===0?1:-1;
   steering.set(-desired.z*side,0,desired.x*side);
  }
  steering.normalize();
  const workSpeed=speed*staffWorkRate(worker);
  const step=Math.min(distanceToTarget,dt*workSpeed);
  const next=worker.group.position.clone().addScaledVector(steering,step);
  // Hard minimum spacing prevents character meshes from intersecting when steering alone is insufficient.
  for(let pass=0;pass<3;pass++){
   for(const other of staffMembers){
    if(other===worker)continue;
    const away=next.clone().sub(other.group.position);away.y=0;
    let gap=away.length();
    if(gap<1.18){
     if(gap<.001){away.set(worker.id<other.id?-1:1,0,worker.id%2===0?.5:-.5);gap=away.length();}
     next.addScaledVector(away.normalize(),1.18-gap);
    }
   }
  }
  next.x=THREE.MathUtils.clamp(next.x,-12.4,12.4);
  next.z=THREE.MathUtils.clamp(next.z,-8.4,109.5);
  worker.group.position.copy(next);
  const facing=steering;
  worker.group.rotation.y=Math.atan2(facing.x,facing.z);
  worker.group.userData.staffVelocity=facing.clone().multiplyScalar(workSpeed);
  arms.forEach((arm,index)=>arm.rotation.x=Math.sin(clock.elapsedTime*9+index)*.42);
 }else{
  worker.group.userData.staffVelocity=new THREE.Vector3();
  arms.forEach((arm,index)=>arm.rotation.x=Math.sin(clock.elapsedTime*2.5+index)*.1);
 }
}
function updateStaffTasks(dt:number){if(!started||gameOver)return;deliveryBoardTimer-=dt;if(deliveryBoardTimer<=0){deliveryBoardTimer=.4;refreshDeliveryBoard();}updateStaffShiftSchedules(dt);updateStaffMeeting(dt);staffMembers.forEach(worker=>{if(worker.hitTimer>0){worker.hitTimer=Math.max(0,worker.hitTimer-dt);worker.group.rotation.z=Math.sin(worker.hitTimer*18)*.16;}if(worker.restTimer>0){if(worker.role==='طباخ مستقل'){staffKitchenDough.visible=false;staffKitchenRollingPin.visible=false;staffKitchenGlow.intensity=0;}const clipboardDuringRest=worker.group.userData.deliveryClipboard as THREE.Group|undefined;if(clipboardDuringRest)clipboardDuringRest.visible=false;const toolDuringRest=worker.group.userData.cleaningTool as THREE.Group|undefined;if(toolDuringRest)toolDuringRest.visible=false;const crateDuringRest=worker.group.userData.supplyCrate as THREE.Group|undefined;if(crateDuringRest)crateDuringRest.visible=false;const restSpot=staffRestSpot;const restDelta=restSpot.clone().sub(worker.group.position);if(restDelta.length()>.95){worker.restTravelTimer=(worker.restTravelTimer??0)+dt;worker.taskLabel='يتوجه إلى زاوية الاستراحة عبر مسار آمن';moveStaff(worker,restSpot,dt,2.0);}else{worker.restTravelTimer=7;worker.restTimer=Math.max(0,worker.restTimer-dt);worker.fatigue=Math.max(0,worker.fatigue-dt*5.5);worker.taskLabel='يستريح ويستعيد نشاطه';worker.group.userData.staffVelocity=new THREE.Vector3();if(worker.restTimer===0)completeStaffRest(worker);}return;}if(worker.fatigue>=85&&!worker.fatigueWarningSent){worker.fatigueWarningSent=true;drawSpeechBubble(worker.bubble,'خويا راني تعبت، نحتاج استراحة قريبة.');showToast(worker.name+' يطلب استراحة بسبب ضغط العمل.');}if(worker.fatigue>=100&&worker.taskStage!=='teamMeeting'&&!staffHasUrgentWork(worker)&&!staffRestOccupied(worker)){worker.restTimer=8+Math.random()*3;worker.restTravelTimer=0;worker.restReason='fatigue';worker.shiftElapsed=0;worker.shiftBreakPending=false;worker.taskLabel='يتوجه لاستراحة قصيرة بسبب الإرهاق';drawSpeechBubble(worker.bubble,'تعبت شوية خويا، ناخذ راحة قصيرة ونرجع.');showToast(worker.name+' أخذ استراحة قصيرة لاستعادة نشاطه.');return;}const highEffort=['orderPrep','orderPrepPickup','orderPrepReturn','toMarket','toShop','cooking'].includes(worker.taskStage)||(worker.role==='عامل النظافة'&&cleaningDirt.some(patch=>patch.visible))||(worker.role==='موظف التوصيل'&&!!delivery.active)||(worker.role==='موظف التوصيل'&&!!delivery.pending);worker.fatigue=Math.min(100,worker.fatigue+dt*(highEffort?.28:.12));const tool=worker.group.userData.cleaningTool as THREE.Group|undefined;if(tool)tool.visible=worker.role==='عامل النظافة';const crate=worker.group.userData.supplyCrate as THREE.Group|undefined;if(crate){const carrying=worker.role==='موظف المشتريات'&&['orderPrepReturn','toMarket','toShop'].includes(worker.taskStage);crate.visible=carrying;const moving=!!(worker.group.userData.staffVelocity as THREE.Vector3|undefined)?.lengthSq();crate.position.y=.82+(carrying?Math.sin(clock.elapsedTime*9+(worker.id||0))*(moving ? .035 : .008):0);crate.rotation.z=-.08+(carrying?Math.sin(clock.elapsedTime*8+(worker.id||0))*(moving ? .045 : .012):0);}
if(worker.taskStage==='teamMeeting'){const target=staffMeetingTarget(worker);moveStaff(worker,target,dt,1.8);worker.taskLabel='يشارك في اجتماع قصير لتنسيق المهام';const meetingArms=worker.group.userData.walkArms as THREE.Group[];meetingArms.forEach((arm,index)=>arm.rotation.x=-.18+Math.sin(clock.elapsedTime*2+index)*.08);}else if(worker.role==='موظف التوصيل'){
 const desk=new THREE.Vector3(-.2,0,-1.8);moveStaff(worker,desk,dt,1.45);
 const deskDistance=worker.group.position.distanceTo(desk);
 const clipboard=worker.group.userData.deliveryClipboard as THREE.Group|undefined;
 const pencil=worker.group.userData.deliveryPencil as THREE.Mesh|undefined;
 const arms=worker.group.userData.walkArms as THREE.Group[];
 const driver=delivery.drivers.find(item=>item.id===delivery.selectedDriverId&&item.bike)||delivery.drivers.find(item=>item.bike);
 const canPack=!!delivery.pending&&!delivery.pending.prepared&&!delivery.active&&deskDistance<.95&&money>=deliveryJobPreparationCost(delivery.pending)+45;
 const canDispatch=!!delivery.pending?.prepared&&!delivery.active&&!!driver&&money>=45&&deskDistance<.95;
 if(deskDistance<.95){
  worker.group.rotation.y=Math.PI;
  if(clipboard)clipboard.visible=true;
  const reviewing=worker.taskStage==='dispatching'||worker.taskStage==='packingDelivery';
  const packing=worker.taskStage==='packingDelivery';
  const phase=clock.elapsedTime*5.4+(worker.id||0);
  arms[0].rotation.x=reviewing?(packing?-.72:-.48)+Math.sin(phase)*.08:-.28;
  arms[0].rotation.z=reviewing?.12:0;
  arms[1].rotation.x=reviewing?(packing?-1.08:-.92)+Math.sin(phase)*.13:-.72+Math.sin(phase*.65)*.04;
  arms[1].rotation.z=reviewing?(packing?-.34:-.24)+Math.sin(phase)*.055:-.12;
  if(clipboard){clipboard.rotation.z=reviewing?-.16+Math.sin(phase)*.035:-.1;clipboard.rotation.x=reviewing?-.18: -.14;}
  if(pencil)pencil.rotation.z=reviewing?-.12+Math.sin(phase*1.7)*.1:-.12;
 }else if(clipboard)clipboard.visible=false;
 if(delivery.active){
  worker.taskLabel='يتابع لوحة الرحلات · '+delivery.active.neighborhood;
  if(worker.taskStage==='dispatching'||worker.taskStage==='packingDelivery')worker.taskStage='idle';
 }else if(canPack){
  if(worker.taskStage!=='packingDelivery'){
   worker.taskStage='packingDelivery';worker.taskTimer=4.8;
   worker.taskLabel='يراجع الأصناف ويجهز الوجبة داخل عبوة معزولة';
   drawSpeechBubble(worker.bubble,'نراجع الطلب ونغلف المحاجب مليح قبل ما تخرج للدراجة.');
  }else{
   worker.taskTimer=Math.max(0,worker.taskTimer-dt*staffWorkRate(worker));
   worker.taskLabel='يعبئ الوجبة ويغلق طرد التوصيل';
   if(worker.taskTimer<=0){
    const job=delivery.pending;
    if(job&&prepareDeliveryJob(job)){
     worker.taskStage='idle';worker.taskTimer=18;
     drawSpeechBubble(worker.bubble,'الطرد راه واجد ومغلق، نقدروا نبعثوا السائق.');
     showToast('تم تجهيز طرد '+job.customer+' وإغلاقه على رف التوصيل.');
    }else{worker.taskStage='awaitBudget';worker.taskTimer=8;worker.taskLabel='ينتظر ميزانية المكونات والوقود';}
   }
  }
 }else if(canDispatch){
  if(worker.taskStage!=='dispatching'){
   worker.taskStage='dispatching';worker.taskTimer=2.8;
   worker.taskLabel='يراجع بيانات الزبون والبلدية قبل الإرسال';
   drawSpeechBubble(worker.bubble,'وصل طلب جديد، نراجع الوجهة والوجبة ثم نبعث السائق.');
  }else{
   worker.taskTimer=Math.max(0,worker.taskTimer-dt*staffWorkRate(worker));
   worker.taskLabel='يسجل الطلب في الدفتر ويجهز السائق';
   if(worker.taskTimer<=0){
    const job=delivery.pending;
    if(job&&job.prepared&&money>=45){
     money-=45;recordFinance('expense','supplies','وقود توصيل آلي إلى '+job.neighborhood,45);
     delivery.active=job;delivery.activeDriverId=driver!.id;delivery.pending=null;
     delivery.timeLeft=Math.max(13,27+Math.floor(Math.random()*8)-(driver!.level-1)*5);
     delivery.tripDuration=delivery.timeLeft;courierHandoffTime=0;courierRecipient.visible=false;courierHandoffPackage.visible=false;courierCargo.visible=true;courierBike.visible=true;
     worker.taskStage='idle';worker.taskTimer=18;
     saveGameState();updateHud();refreshDeliveryPanel();refreshDeliveryBoard();
     drawSpeechBubble(worker.bubble,'سجلت الطلب! السائق خرج الآن إلى البلدية.');
     showToast(worker.name+' سجل الطلب ووجّه السائق إلى '+job.neighborhood+'.');
    }else{
     worker.taskTimer=1.8;worker.taskLabel='ينتظر توفر المكونات أو الميزانية لإرسال الطلب';
    }
   }
  }
 }else if(delivery.pending&&deskDistance>=.95){
  worker.taskStage='toDeliveryDesk';worker.taskLabel=delivery.pending.prepared?'يتجه إلى مكتب التوصيل لتسليم الطرد للسائق':'يتجه إلى رف التوصيل لتجهيز الطلب';
 }else if(delivery.pending&&!delivery.pending.prepared&&money<deliveryJobPreparationCost(delivery.pending)+45){
  worker.taskStage='awaitBudget';worker.taskLabel='طلب مسجل · ينتظر ميزانية المكونات والوقود';
 }else if(delivery.pending&&!driver){
  worker.taskStage='awaitBike';worker.taskLabel=delivery.pending.prepared?'الطرد جاهز في الرف · ينتظر دراجة للسائق':'طلب جديد في الدفتر · ينتظر دراجة للسائق';
 }else if(delivery.pending&&money<45){
  worker.taskStage='awaitBudget';worker.taskLabel='طلب مسجل · ينتظر ميزانية الوقود';
 }else{
  if(worker.taskStage==='dispatching'||worker.taskStage==='awaitBike'||worker.taskStage==='awaitBudget'){worker.taskStage='idle';worker.taskTimer=18;}
  worker.taskLabel='يراقب دفتر الطلبات وينتظر الطلب التالي';
 }
}
else if(worker.role==='موظف المشتريات'){worker.taskTimer-=dt*staffWorkRate(worker);if(worker.taskStage==='orderPrepPickup'){const shelf=new THREE.Vector3(-6.8,0,5.6);moveStaff(worker,shelf,dt,2.0);worker.taskLabel='يجمع مكونات الطلب من المخزن';if(worker.group.position.distanceTo(shelf)<1.05){worker.taskStage='orderPrepReturn';worker.taskTimer=12;drawSpeechBubble(worker.bubble,'جمعت المكونات، نديهم للمطبخ.');}}else if(worker.taskStage==='orderPrepReturn'){const pass=new THREE.Vector3(-6.1,0,-5.25);moveStaff(worker,pass,dt,2.1);worker.taskLabel='ينقل المكونات إلى طاولة التسليم';if(worker.group.position.distanceTo(pass)<1.15){if(staffOrderPrep)staffOrderPrep.ingredientsReady=true;worker.taskStage='idle';worker.taskTimer=24;if(crate)crate.visible=false;drawSpeechBubble(worker.bubble,'المكونات وصلت للطاهي، كلش حاضر!');grantStaffExperience(worker,8);finishStaffOrderPrepIfReady();}}else if(worker.taskStage==='toMarket'){moveStaff(worker,marketLocation,dt,2.05);worker.taskLabel='في الطريق إلى بقالة الحومة لشراء النواقص';if(worker.group.position.distanceTo(marketLocation)<1.25){const low=(Object.keys(ingredientStock) as IngredientId[]).filter(id=>ingredientStock[id]<=3).slice(0,4);const cost=staffPurchaseCost(worker,low);if(low.length&&money>=cost){money-=cost;low.forEach(id=>ingredientStock[id]+=10);recordFinance('expense','supplies','مشتريات الموظف '+worker.name+' من بقالة الحومة',cost);drawSpeechBubble(worker.bubble,'شريت النواقص وراني راجع للمحل!');grantStaffExperience(worker,7);updateHud();refreshManagement();}else drawSpeechBubble(worker.bubble,'ما لقيتش نواقص أو الميزانية ما كفاتش.');worker.taskStage='toShop';}}else if(worker.taskStage==='toShop'){const back=new THREE.Vector3(-6.8,0,5.6);moveStaff(worker,back,dt,2.05);worker.taskLabel='يرجع بالمشتريات إلى المخزن';if(worker.group.position.distanceTo(back)<1.1){worker.taskStage='idle';worker.taskTimer=72;}}else{const stockSpot=new THREE.Vector3(-6.8,0,5.6);moveStaff(worker,stockSpot,dt);const low=(Object.keys(ingredientStock) as IngredientId[]).filter(id=>ingredientStock[id]<=3);const estimatedCost=low.slice(0,4).reduce((sum,id)=>sum+marketPrices[id]*10,0);const canRestock=low.length>0&&money>=estimatedCost;worker.taskLabel=low.length?(canRestock?'يعطي أولوية عاجلة لتعويض المخزون':'ينتظر توفر ميزانية لشراء النواقص'):'يرتب المخزون داخل المحل';if(low.length&&canRestock&&worker.taskStage==='idle'){worker.taskStage='toMarket';worker.taskTimer=0;drawSpeechBubble(worker.bubble,'المخزون راه ينقص، نروح نشري النواقص قبل ما تتعطل الخدمة.');}else if(low.length&&!canRestock&&worker.taskTimer<=0)worker.taskTimer=18;}}
else if(worker.role==='عامل النظافة'){worker.taskTimer-=dt*staffWorkRate(worker);const dirtyIndex=cleaningDirt.findIndex(patch=>patch.visible);const target=dirtyIndex>=0?cleanerTargets[dirtyIndex]:cleanerTargets[worker.cleanIndex%cleanerTargets.length];moveStaff(worker,target,dt,dirtyIndex>=0?1.75:1.25);worker.taskLabel=dirtyIndex>=0?'أولوية عاجلة: يتجه لتنظيف بقعة قرب '+(['المدخل','منطقة الزبائن','أمام الطاولات','جانب المطبخ'][dirtyIndex]):'يتفقد '+(['المدخل','منطقة الزبائن','أمام الطاولات','جانب المطبخ'][worker.cleanIndex%4]);const arms=worker.group.userData.walkArms as THREE.Group[];if(worker.group.position.distanceTo(target)<.5){if(dirtyIndex>=0&&worker.taskTimer>3.5)worker.taskTimer=3.5;arms.forEach((arm,index)=>arm.rotation.x=-.72+Math.sin(clock.elapsedTime*8+index)*.38);if(tool){const sweep=Math.sin(clock.elapsedTime*8+worker.id)*.42;tool.rotation.z=sweep;tool.position.x=.38+Math.sin(clock.elapsedTime*8+worker.id)*.055;tool.rotation.y=Math.sin(clock.elapsedTime*4+worker.id)*.12;}arms[0].rotation.z=.12+Math.sin(clock.elapsedTime*8+worker.id)*.08;arms[1].rotation.z=-.12-Math.sin(clock.elapsedTime*8+worker.id)*.08;if(dirtyIndex>=0&&worker.taskTimer<=0){cleaningDirt[dirtyIndex].visible=false;worker.cleanIndex=(dirtyIndex+1)%cleanerTargets.length;worker.taskTimer=4;drawSpeechBubble(worker.bubble,'نحّيت الوسخ، المحل لازم يبقى نقي!');grantStaffExperience(worker,6);showToast(worker.name+' نظّف بقعة من أرضية المحل.');}else if(dirtyIndex<0&&worker.taskTimer<=0)worker.taskTimer=5;}else{if(tool){tool.rotation.set(0,0,0);tool.position.x=.38;}arms[0].rotation.z=0;arms[1].rotation.z=0;if(worker.taskTimer<=0)worker.taskTimer=2;}}
else if(worker.role==='طباخ مستقل'){const station=new THREE.Vector3(-7.25,0,-6.55);moveStaff(worker,station,dt,1.45);if(worker.group.position.distanceTo(station)<1.05)worker.taskTimer-=dt*staffWorkRate(worker);const arms=worker.group.userData.walkArms as THREE.Group[];if(worker.taskStage==='orderPrep'){worker.taskLabel='يعجن ويحضر قاعدة طلب الزبون في مطبخه الخاص';if(worker.group.position.distanceTo(station)<1.05){staffKitchenDough.visible=true;staffKitchenRollingPin.visible=true;staffKitchenGlow.intensity=1.8;const kneadPhase=clock.elapsedTime*7.5;staffKitchenSpatula.rotation.z=Math.sin(kneadPhase+1.1)*.62;staffKitchenSpatula.position.y=1.52+Math.max(0,Math.sin(kneadPhase+1.1))*.055;staffKitchenRollingPin.position.x=-.42+Math.sin(kneadPhase)*.24;staffKitchenRollingPin.rotation.z=Math.sin(kneadPhase)*.075;staffKitchenDough.rotation.y+=dt*1.4;staffKitchenDough.scale.set(1+Math.sin(kneadPhase)*.045,1,1+Math.cos(kneadPhase)*.035);arms[0].rotation.x=-.88+Math.sin(kneadPhase)*.18;arms[0].rotation.z=.16+Math.sin(kneadPhase)*.08;arms[1].rotation.x=-.78+Math.sin(kneadPhase+1.1)*.15;arms[1].rotation.z=-.18+Math.cos(kneadPhase)*.08;if(worker.taskTimer<=0){if(staffOrderPrep)staffOrderPrep.doughReady=true;worker.taskStage='idle';worker.taskTimer=24;staffKitchenDough.visible=false;staffKitchenRollingPin.visible=false;staffKitchenGlow.intensity=0;drawSpeechBubble(worker.bubble,'العجينة واجدة! خليت الطاجين مرتب ونظفت بلاصتي.');grantStaffExperience(worker,8);finishStaffOrderPrepIfReady();}}}else{worker.taskLabel=staffOrderPrep?.active?'ينتظر اكتمال طلب الزبون قبل استئناف الدفعة الاحتياطية':'يحضّر دفعات احتياطية في المطبخ المستقل';if(!staffOrderPrep?.active&&worker.taskStage!=='cooking'&&worker.taskTimer<=0){worker.taskStage='cooking';worker.taskTimer=11;drawSpeechBubble(worker.bubble,'نوجد دفعة جديدة في طاجيني الخاص.');}if(worker.group.position.distanceTo(station)<.65){staffKitchenDough.visible=worker.taskStage==='cooking';staffKitchenRollingPin.visible=staffKitchenDough.visible;staffKitchenGlow.intensity=staffKitchenDough.visible?1.6:0;const batchPhase=clock.elapsedTime*6.8;staffKitchenSpatula.rotation.z=staffKitchenDough.visible?Math.sin(batchPhase+1)*.58:0;staffKitchenRollingPin.position.x=-.42+Math.sin(batchPhase)*.22;staffKitchenRollingPin.rotation.z=Math.sin(batchPhase)*.07;arms[0].rotation.x=staffKitchenDough.visible?-.9+Math.sin(batchPhase)*.16:-.12;arms[0].rotation.z=staffKitchenDough.visible ? .14+Math.sin(batchPhase)*.07 : 0;arms[1].rotation.x=staffKitchenDough.visible?-.76+Math.sin(batchPhase+1)*.18:-.12;arms[1].rotation.z=staffKitchenDough.visible?-.16+Math.cos(batchPhase)*.07:0;if(worker.taskStage==='cooking'&&worker.taskTimer<7){staffKitchenDough.rotation.y+=dt*1.2;staffKitchenDough.scale.setScalar(1+Math.sin(clock.elapsedTime*5)*.025);}if(worker.taskStage==='cooking'&&worker.taskTimer<=0){worker.taskStage='idle';worker.taskTimer=16;staffKitchenDough.visible=false;staffKitchenRollingPin.visible=false;staffKitchenGlow.intensity=0;drawSpeechBubble(worker.bubble,'الدفعة واجدة، نبدأ اللي بعدها.');grantStaffExperience(worker,5);}}else{staffKitchenDough.visible=false;staffKitchenRollingPin.visible=false;staffKitchenGlow.intensity=0;}}}
});const staffList=managementPanel.querySelector<HTMLElement>('#staff-list');if(staffList)staffMembers.forEach(worker=>{const card=staffList.querySelector<HTMLElement>('[data-staff-id="'+worker.id+'"]');const status=card?.querySelector<HTMLElement>('.staff-task-status');if(status)status.textContent='📍 '+worker.taskLabel;const meta=card?.querySelector<HTMLElement>('.staff-task-meta');if(meta){const summary=staffTaskSummary(worker);meta.textContent=(summary.priority==='عالية'?'🔴 أولوية عالية':'🟢 أولوية عادية')+' · '+summary.state+' · '+summary.eta;meta.classList.toggle('is-urgent',summary.priority==='عالية');}const fatigueFill=card?.querySelector<HTMLElement>('.staff-fatigue-fill');if(fatigueFill){fatigueFill.style.width=Math.round(worker.fatigue)+'%';fatigueFill.classList.toggle('is-tired',worker.fatigue>=65);fatigueFill.classList.toggle('is-critical',worker.fatigue>=85);}const fatigueLabel=card?.querySelector<HTMLElement>('.staff-fatigue-label');if(fatigueLabel)fatigueLabel.textContent='الإرهاق '+Math.round(worker.fatigue)+'%';const shiftMeta=card?.querySelector<HTMLElement>('.staff-shift-meta');if(shiftMeta)shiftMeta.textContent=staffShiftStatus(worker);const skillMeta=card?.querySelector<HTMLElement>('.staff-skill-meta');if(skillMeta)skillMeta.textContent=staffSkillLabel(worker);const skillFill=card?.querySelector<HTMLElement>('.staff-skill-fill');if(skillFill)skillFill.style.width=staffSkillProgress(worker.experience).percent+'%';const leadershipMeta=card?.querySelector<HTMLElement>('.staff-leadership-meta');if(leadershipMeta)leadershipMeta.textContent=staffLeadershipLabel(worker);const supervisorButton=card?.querySelector<HTMLButtonElement>('.staff-supervisor-button');if(supervisorButton){supervisorButton.disabled=worker.level<3&&!worker.isSupervisor;supervisorButton.textContent=worker.isSupervisor?'إعفاء من رئاسة القسم':staffMembers.some(member=>member.isSupervisor)?'تعيين كرئيس بديل':'تعيين رئيس القسم';supervisorButton.title=worker.level<3&&!worker.isSupervisor?'تحتاج إلى المستوى الثالث على الأقل':'تعيين أو إعفاء رئيس القسم';}const meetingButton=card?.querySelector<HTMLButtonElement>('.staff-meeting-button');if(meetingButton){const reason=staffMeetingBlockReason(worker.id);meetingButton.disabled=!!reason;meetingButton.textContent=staffMeeting?.active?'الاجتماع جارٍ…':'اجتماع الفريق';meetingButton.title=reason||'استدعاء اجتماع تنسيقي قصير للفريق';}const restButton=card?.querySelector<HTMLButtonElement>('.staff-rest-button');if(restButton){const urgent=staffHasUrgentWork(worker),occupied=staffRestOccupied(worker);restButton.disabled=worker.restTimer>0||urgent||occupied||worker.taskStage==='teamMeeting';restButton.textContent=worker.taskStage==='teamMeeting'?'في اجتماع الفريق':worker.restTimer>0?(worker.group.position.distanceTo(staffRestSpot)>.8?'متجه للاستراحة':'في الاستراحة'):urgent?'مشغول بمهمة عاجلة':occupied?'الاستراحة مشغولة':'إرسال للراحة';restButton.title=urgent?'الموظف مرتبط بمهمة عاجلة حالياً':occupied?'موظف آخر يستريح حالياً':'إرسال الموظف إلى ركن الاستراحة';}});}
refreshManagement();
function openOrderDialogue(customer:Customer){
 if(document.pointerLockElement)document.exitPointerLock();
 currentCustomer=customer;orderAccepted=false;gameStep=0;
 const baseDialogue=algerianDialogues[dialogueTurn%algerianDialogues.length];dialogueTurn++;
 const banterPairs=[
  {customer:'هههه فيها توسوس هاذي لعزيز!',seller:'نقصد المحاجب حبيبي ههه، نيتك ما تروحش بعيد!'},
  {customer:'دير بالك خويا، ما تحرقليش صوابعي ههه!',seller:'هههه ما تخافش، المحجوبة سخونة ماشي فحمة!'},
  {customer:'واش السر خويا؟ ريحتها وصلت حتى للطريق!',seller:'السر في اليد والنية الزينة، مرحبا بيك!'},
  {customer:'إذا جات بنينة نولي زبون دائم ههه!',seller:'غير ذوقها ومن غدوة نكتبولك اسمك في دفتر الزبائن!'},
  {customer:'زيدلها شوية هريسة، اليوم راني شجاع!',seller:'هههه الشجاعة ساهلة، غير خلي الماء قريب!'},
  {customer:'ما تطولش عليا خويا، كرشي راهي تصفر!',seller:'دقيقة برك، نخليها تطيب مليح وما نغشكش!'},
  {customer:'ريحة المحاجب دارتلي اجتماع مع كرشي ههه!',seller:'هههه خلي الاجتماع علينا، والنتيجة محجوبة بنينة!'},
  {customer:'خويا هذي محجوبة ولا تحفة فنية؟',seller:'من يدين الطاهي يا لعزيز، الفن يتاكل سخون!'}
 ];
 const banter=banterPairs[Math.floor(Math.random()*banterPairs.length)];
 activeDialogue={...baseDialogue,tease:banter.customer,comeback:banter.seller};
 const teaseLine='\nالزبون: «'+activeDialogue.tease+'»\nالبائع: «'+activeDialogue.comeback+'»';
 const customerLines:Record<CustomerKind,{label:string;line:string}>={student:{label:'طالب جامعي',line:'خويا ديرلي حسابي، الميزانية تاع الطالب محدودة.'},worker:{label:'عامل مستعجل',line:'خويا راني داخل للخدمة، نحتاجها بسرعة.'},family:{label:'عائلة',line:'نحتاجو كمية تكفي العائلة كامل.'},negotiator:{label:'زبون يساوم',line:'السومة خويا؟ ما تديرليش تخفيض صغير؟'},neighbor:{label:'صديق الحومة',line:'واش راك جارنا؟ جيت نشوف الجديد ونشجعك!'}};
 const customerKind=customerLines[customer.kind];
 dialogueText.textContent='زبون: '+customerKind.label+'\nالزبون: «'+customerKind.line+'»\nالبائع: «'+activeDialogue.seller+'»'+teaseLine+'\nالطلب: '+customer.order.map(line=>line.name+' × '+line.quantity).join('، ');
 drawSpeechBubble(customer.bubble,customerKind.line);drawSpeechBubble(sellerBubble,activeDialogue.comeback ?? activeDialogue.seller);
 const tutorialTips=['تعليم 1/3: راجع الأصناف والكميات، واستعمل + و− لتعديل الطلب قبل القبول.','تعليم 2/3: جرّب اقتراح إضافة للزبون، فالطلبات العائلية تحتاج كمية أكبر.','تعليم 3/3: بعد الطهي استلم المبلغ، وإذا دفع أكثر احسب الباقي ثم أكد البيع.'];
 dialogueMessage.textContent=completed<3?tutorialTips[completed]:'راجع الطلب ثم اقبله، والطاهي يتكفل بالتحضير والطهي تلقائياً.';
 renderDialogueOrder();dialoguePanel.classList.remove('hidden');
 setCustomerGesture(customer,'order');
 updateHud();
}
dialogueLines.addEventListener('click',event=>{
 const target=event.target as HTMLElement;
 const button=target.closest<HTMLButtonElement>('button[data-index]');
 if(!button||!currentCustomer)return;
 const index=Number(button.dataset.index),change=Number(button.dataset.change);
 const line=currentCustomer.order[index];if(!line)return;
 line.quantity=Math.max(0,Math.min(10,line.quantity+change));
 if(line.quantity===0)currentCustomer.order.splice(index,1);
 renderDialogueOrder();
});
suggestionAccept.addEventListener('click',()=>{
 if(!currentCustomer?.suggestion)return;
 const id=currentCustomer.suggestion,menu=productMenu[id];
 const existing=currentCustomer.order.find(line=>line.id===id);
 if(existing)existing.quantity=Math.min(10,existing.quantity+1);
 else currentCustomer.order.push({id,name:menu.name,price:menu.price,quantity:1});
 currentCustomer.suggestion=null;
 dialogueMessage.textContent='قبلت اقتراح المحل! أُضيف الصنف إلى طلب الزبون.';
 drawSpeechBubble(currentCustomer.bubble,'فكرة مليحة! زيدلي واحدة من فضلك.');
 renderDialogueOrder();
});
suggestionReject.addEventListener('click',()=>{
 if(!currentCustomer)return;
 currentCustomer.suggestion=null;
 dialogueMessage.textContent='رفض الزبون الاقتراح. سيبقى طلبه الأصلي كما هو.';
 drawSpeechBubble(currentCustomer.bubble,'لا شكراً، نكتفي بالطلب الأول.');
 renderDialogueOrder();
});
dialogueAccept.addEventListener('click',()=>{
 if(!currentCustomer||currentCustomer.order.length===0)return;
 orderAccepted=true;dialoguePanel.classList.add('hidden');
  drawSpeechBubble(currentCustomer.bubble,activeDialogue.waiting);
  drawSpeechBubble(sellerBubble,activeDialogue.accepted);
  setCustomerGesture(currentCustomer,'order');
  if(!prepareStockForOrder(currentCustomer.order))return;
  consumeIngredients(currentCustomer.order);
  if(!autoRestock((Object.keys(ingredientStock) as IngredientId[]).filter(id=>ingredientStock[id]===0)))return;
  gameStep=2;beginStaffOrderPrep();
  refreshRequestInboxes();
  updateHud();
});
dialogueCancel.addEventListener('click',()=>{
 if(!currentCustomer)return;
 currentCustomer.state='leaving';currentCustomer.target.set(currentCustomer.group.position.x,0,10.5);
 drawSpeechBubble(currentCustomer.bubble,'لا بأس، ربما مرة أخرى.');
 currentCustomer=null;orderAccepted=false;gameStep=0;dialoguePanel.classList.add('hidden');
 showToast('ألغيت الطلب، والزبون يغادر المحل.');refreshRequestInboxes();updateHud();
});

function openPayment(){
 if(!currentCustomer)return;
 orderTotal=currentCustomer.order.reduce((sum,line)=>sum+line.price*line.quantity,0);
 paymentTotal.textContent=String(orderTotal);
 setCustomerGesture(currentCustomer,'pay');
 drawSpeechBubble(currentCustomer.bubble,activeDialogue.ready);
 cashInput.value=String(Math.ceil(orderTotal/100)*100);
 paymentMessage.textContent='المبلغ مضبوط تلقائياً على قيمة الطلب. يمكنك تغييره إذا دفع الزبون أكثر.';
  paymentMessage.className='';
 updateCashierScreen('payment');
 // Cinematic cut from the finished mahjouba hand-off to the cashier computer.
 camera.position.set(-2.0,2.55,-.15);orbit.target.set(-2.0,1.85,-3.05);orbit.update();
 paymentPanel.classList.remove('hidden');
 cashInput.focus();
}
function finishSale(){
 if(!currentCustomer)return;
 // Customers naturally leave small messes; the cleaner must physically reach and remove them.
 spawnCleaningDirt();
 if(cookingView||handoffShot||servingBag.visible)finishCookingView();
 playShopSound('cash');
 drawSpeechBubble(currentCustomer.bubble,activeDialogue.thanks);
 setCustomerGesture(currentCustomer,'thanks');
 const servedCustomer=currentCustomer;
 const serviceSeconds=Math.max(0,clock.elapsedTime-servedCustomer.serviceStartedAt);
 const patienceRatio=servedCustomer.patience/servedCustomer.patienceMax;
 const fairPrices:Record<ProductId,number>={classic:150,chicken:200,meat:250,cheese:180,sardine:220,merguez:230,harissa:170};
 const totalServings=Math.max(1,servedCustomer.order.reduce((sum,line)=>sum+line.quantity,0));
 const averagePriceRatio=servedCustomer.order.reduce((sum,line)=>sum+(line.price/fairPrices[line.id])*line.quantity,0)/totalServings;
 let rating=5;if(serviceSeconds>55)rating--;if(serviceSeconds>85)rating--;if(patienceRatio<.35)rating--;if(averagePriceRatio>1.2)rating--;if(averagePriceRatio>1.45)rating--;rating=Math.max(1,Math.min(5,rating));
 money+=orderTotal;recordFinance('income','sales','بيع طلب زبون',orderTotal);completed++;updateCashierScreen('sale');reputation=Math.max(0,Math.min(100,reputation+(rating>=4?2:rating===3?0:-3)));
 const oldLevel=playerLevel;xp+=10+rating*2;playerLevel=levelForXp(xp);
 if(playerLevel>oldLevel){const reward=(playerLevel-oldLevel)*250;money+=reward;recordFinance('income','rewards','مكافأة ترقية المستوى',reward);showToast('مبروك! وصلت للمستوى '+playerLevel+' وحصلت على مكافأة '+reward+' دج.');}
 const profile=customerProfiles[servedCustomer.customerName]??{visits:0,lastRating:3,totalSpent:0,points:0,freeMeals:0};
 profile.visits++;profile.lastRating=rating;profile.totalSpent+=orderTotal;
 profile.points=(profile.points??0)+Math.floor(orderTotal/100);
 while(profile.points>=10){profile.points-=10;profile.freeMeals=Math.min(99,(profile.freeMeals??0)+1);}
 if(servedCustomer.order.some(line=>line.name.includes('محجوبة مجانية من بطاقة الولاء')))profile.freeMeals=Math.max(0,(profile.freeMeals??0)-1);
 customerProfiles[servedCustomer.customerName]=profile;
 const loyaltyLine=(profile.freeMeals??0)>0?'🎁 بطاقة '+loyaltyTier(profile.visits).name+' · '+(profile.freeMeals??0)+' محجوبة مجانية جاهزة للزيارة القادمة.':profile.visits>=25?'💎 '+servedCustomer.customerName+' زبون VIP ماسي! يستفيد من خصم 6%.':profile.visits>=12?'🥇 '+servedCustomer.customerName+' زبون ذهبي! يستفيد من خصم 4%.':profile.visits>=5?'🥈 '+servedCustomer.customerName+' زبون فضي! يستفيد من خصم 2%.':'جمع '+(profile.points??0)+'/10 نقاط في بطاقة الولاء. '+servedCustomer.customerName+' · '+profile.visits+' زيارة.';
 let prestigeBonus=0;if(servedCustomer.prestigeGuest){profile.prestigeVisits=(profile.prestigeVisits??0)+1;if(rating>=4){prestigeBonus=Math.min(700,Math.round(orderTotal*.18/10)*10);money+=prestigeBonus;recordFinance('income','rewards','إكرامية ضيف مميز · '+servedCustomer.customerName,prestigeBonus);brand.awareness=Math.min(100000,brand.awareness+8);brand.referrals++;showToast('👑 الضيف المميز أعجبته المحاجب! إكرامية '+prestigeBonus+' دج وسمعة إضافية للعلامة.');}else{showToast('👑 الضيف المميز غادر دون إكرامية. حسّن جودة الطلبية القادمة!');}}
 brand.sales++;brand.awareness=Math.min(100000,brand.awareness+(rating>=5?3:rating===4?2:rating===3?1:0));
 if(rating===5&&brandLevel()>=3)brand.referrals++;drawBrandIdentity();refreshBrandPanel();
 
 const ratingText=(servedCustomer.prestigeGuest?'👑 ضيف مميز · '+servedCustomer.prestigeTitle+' · ':'')+'تقييم الزبون: '+('★'.repeat(rating))+('☆'.repeat(5-rating))+' ('+rating+'/5) · الخدمة '+(serviceSeconds<45?'سريعة':serviceSeconds<80?'مقبولة':'بطيئة')+' · السعر '+(averagePriceRatio<=1.05?'مناسب':averagePriceRatio<=1.2?'مرتفع قليلاً':'غالي');
 const reactionLine=servedCustomer.prestigeGuest&&rating>=4?'بصراحة المحاجب تستاهل الشهرة! راح نوصي الناس كامل يجربوها. يعطيك الصحة!':rating>=5?(servedCustomer.returning?'رجعت عندك وما خيبتنيش! المحاجب ديما بنينة، نولي زبون دائم!':'واااو! محجوبة بنينة بزاف، نرجع غدوة إن شاء الله!'):rating===4?'يعطيك الصحة خويا، جات بنينة ونستاهل نعاود!':rating===3?'مليحة خويا، المرة الجاية زيد حسنها شوية.':rating===2?'الصراحة ماشي كيما توقعت، تأخرت عليا بزاف.':'ما عجبتنيش خويا، لا الطياب لا الخدمة!';
 drawSpeechBubble(servedCustomer.bubble,reactionLine);setCustomerGesture(servedCustomer,rating>=4?'happy':rating===3?'neutral':'angry');refreshManagement();
 currentCustomer.state='dining';currentCustomer.diningUntil=0;
 currentCustomer.target.copy(diningSeats[currentCustomer.seatSlot]);
 currentCustomer=null;orderAccepted=false;gameStep=0;paymentPanel.classList.add('hidden');dialoguePanel.classList.add('hidden');
 showToast(`تم البيع · تقييم ${rating}/5 ⭐ · ${loyaltyLine}`);refreshRequestInboxes();saveGameState();
 updateHud();
}
paymentForm.addEventListener('submit',e=>{
 e.preventDefault();
 if(!currentCustomer)return;
 cashTendered=Math.floor(Number(cashInput.value));
 if(!Number.isFinite(cashTendered)||cashTendered<orderTotal){
  paymentMessage.textContent=`المبلغ غير كافٍ. المجموع ${orderTotal} دج، اطلب من الزبون مبلغًا أكبر أو مساويًا.`;
  paymentMessage.className='error';return;
 }
 changeDue=cashTendered-orderTotal;
 paymentMessage.textContent=`الباقي للزبون: ${changeDue} دج.`;
  paymentMessage.className='success';
  finishSale();
});
cashInput.addEventListener('input',()=>{
 const confirm=paymentForm.querySelector<HTMLButtonElement>('[type="submit"]')!;
 confirm.dataset.confirming='false';confirm.textContent='تأكيد استلام المبلغ';
 updateCashierScreen('payment');
});
function stationAction(_station:StationData){
 if(!currentCustomer){showToast('انتظر الزبون القادم.');return;}
 if(!orderAccepted){showToast('اقبل طلب الزبون أولاً.');return;}
 if(cookingTime>0){showToast('الطاهي يخدم، المحجوبة راهي تطيب!');return;}
 if(isCooked){openPayment();return;}
 showToast('الطاهي يتكفل بالتحضير والطهي تلقائياً.');
}
function upgradeCafe(){
 if(!activePlazaBusiness||activePlazaBusiness.id!=='cafe'||cafe.level>=3)return;
 const cost=cafe.level===1?900:1800;if(money<cost){showToast('رصيدك لا يكفي لتطوير تجهيزات المقهى.');return;}
 money-=cost;cafe.level++;recordFinance('expense','upgrades','ترقية تجهيزات مقهى الساحة إلى المستوى '+cafe.level,cost);
 saveGameState();updateHud();openPlazaBusinessPanel(activePlazaBusiness);
 showToast(cafe.level===2?'تم تركيب آلة قهوة احترافية! فُتحت قائمة الكابوتشينو والشاي.':'ممتاز! أصبح المقهى من الفئة الممتازة، وفتحت قائمة المشروبات الخاصة.');
}
function serveCafeCustomer(){
 if(!cafeVisitor||cafeVisitor.state!=='waiting'){showToast('ماكان حتى زبون ينتظر حالياً.');return;}
 const gross=cafeVisitor.price,supplyCost=cafeVisitor.supplyCost;money+=gross-supplyCost;cafe.revenue+=gross;cafe.costs+=supplyCost;cafe.served++;
 recordFinance('income','sales','بيع قهوة في مقهى الساحة',gross);recordFinance('expense','supplies','مواد تحضير قهوة المقهى',supplyCost);
 cafeVisitor.state='leaving';cafeVisitor.target.set(11,0,108.4);cafeVisitor.wait=0;saveGameState();updateHud();
 showToast('خدمت '+cafeVisitor.orderName+'! المبيعات '+gross+' دج · المواد '+supplyCost+' دج · الربح الصافي '+(gross-supplyCost)+' دج.');
 if(activePlazaBusiness?.id==='cafe')openPlazaBusinessPanel(activePlazaBusiness);
}
function spawnCafeCustomer(){
 if(!started||cafeVisitor)return;const cafeShop=plazaBusinesses.find(item=>item.id==='cafe');if(cafeShop)cafeShop.doorOpen=true;const look=customerLooks[Math.floor(Math.random()*customerLooks.length)],group=makeCustomer(look);
 group.scale.setScalar(look.height*.94);group.position.set(11,0,108.2);group.rotation.y=Math.PI;scene.add(group);
 const names=['مراد','ياسين','سليم','أمين','نذير','كمال','ليلى','سميرة'],name=names[cafeCustomerSequence++%names.length];
 const menu=cafe.level===1?[{name:'قهوة سخونة',price:140,cost:30}]:cafe.level===2?[{name:'قهوة',price:160,cost:34},{name:'شاي بالنعناع',price:130,cost:25},{name:'كابوتشينو',price:210,cost:60}]:[{name:'قهوة ممتازة',price:180,cost:38},{name:'شاي بالنعناع',price:150,cost:28},{name:'كابوتشينو',price:240,cost:68},{name:'شوكولا ساخنة',price:230,cost:65}];
 const order=menu[Math.floor(Math.random()*menu.length)];cafeVisitor={group,target:new THREE.Vector3(11+(Math.random()-.5)*.5,0,104.3),state:'arriving',wait:42,name,orderName:order.name,price:order.price,supplyCost:order.cost};cafe.visits++;
 const bubble=createSpeechBubble(group);drawSpeechBubble(bubble,'السلام عليكم، عطيني '+order.name+' من فضلك.');saveGameState();
}
function updateCafeBusiness(dt:number){
 if(!started)return;if(!cafeVisitor){cafeCustomerTimer+=dt;if(cafeCustomerTimer>=cafe.nextCustomerIn){cafeCustomerTimer=0;spawnCafeCustomer();cafe.nextCustomerIn=48+Math.random()*34;saveGameState();}return;}
 const visitor=cafeVisitor,dx=visitor.target.x-visitor.group.position.x,dz=visitor.target.z-visitor.group.position.z,dist=Math.hypot(dx,dz);
 if(dist>.12){const step=Math.min(dist,dt*1.35);visitor.group.position.x+=dx/dist*step;visitor.group.position.z+=dz/dist*step;visitor.group.rotation.y=Math.atan2(dx,dz);const legs=visitor.group.userData.walkLegs as THREE.Group[]|undefined;legs?.forEach((leg,i)=>leg.rotation.x=Math.sin(clock.elapsedTime*8+i*Math.PI)*.38);}
 else if(visitor.state==='arriving'){visitor.state='waiting';visitor.wait=42;visitor.group.rotation.y=Math.PI;if(activePlazaBusiness?.id==='cafe'&&!plazaBusinessPanel.classList.contains('hidden'))openPlazaBusinessPanel(activePlazaBusiness);}
 else if(visitor.state==='waiting'){visitor.wait-=dt;if(visitor.wait<=0){visitor.state='leaving';visitor.target.set(11,0,108.4);drawSpeechBubble(createSpeechBubble(visitor.group),'نرجع وقت آخر، صحا.');}}
 else if(visitor.group.position.distanceTo(visitor.target)<.35){scene.remove(visitor.group);cafeVisitor=null;cafeCustomerTimer=0;}
}
function interact(){
 if(!dialoguePanel.classList.contains('hidden')||!paymentPanel.classList.contains('hidden')||!marketPanel.classList.contains('hidden')||!branchPanel.classList.contains('hidden')||!plazaBusinessPanel.classList.contains('hidden'))return;
 if(handleDailyMissionInteraction())return;
 const atBusinessDoor=plazaBusinesses.find(business=>player.position.distanceTo(business.doorPosition)<2.55);
 if(atBusinessDoor&&!atBusinessDoor.doorOpen){atBusinessDoor.doorOpen=true;showToast('فتحت باب '+atBusinessDoor.name+'، ادخل وتوجّه إلى طاولة الخدمة.');return;}
 const atBusinessCounter=plazaBusinesses.find(business=>business.doorOpen&&player.position.distanceTo(business.counterPosition)<2.8);
 if(atBusinessCounter){openPlazaBusinessPanel(atBusinessCounter);return;}
 if(atBusinessDoor?.doorOpen){const inside=Math.abs(player.position.x-atBusinessDoor.x)<atBusinessDoor.width/2&&player.position.z<atBusinessDoor.z+5.45;if(inside){showToast('🚪 باب الخروج مفتوح! تابع المشي إلى الأمام للخروج إلى الحومة.');}else showToast('الباب مفتوح؛ ادخل إلى الداخل للتعامل مع صاحب المحل.');return;}
 if(player.position.distanceTo(tastingStandPosition)<3.2){startTastingCampaign();return;}
 if(player.position.distanceTo(marketLocation)<3.8){
  Object.keys(marketCart).forEach(id=>marketCart[id as IngredientId]=0);
  renderMarketCatalog();marketPanel.classList.remove('hidden');orbit.enabled=false;
  showToast('مرحبا بيك في بقالة الحومة! اختار المكونات والكمية.');
  return;
 }
 const nearbyBranch=branchWorlds.find(world=>player.position.distanceTo(world.location)<4.0);
 if(nearbyBranch){openBranchPanel();return;}
 if(player.position.z>16){
  let nearestPerson:THREE.Group|null=null,personDistance=2.7;
  for(const person of streetWalkers){const d=player.position.distanceTo(person.position);if(d<personDistance){nearestPerson=person;personDistance=d;}}
  if(nearestPerson){
   const lines=['السلام عليكم خويا! واش راك؟','ربي يبارك، المحل تاعك راهو معروف في الحومة!','واش كاين جديد اليوم؟ ريحة المحاجب وصلت حتى لزنقة!','صحا فطورك خويا، ربي يسهّل عليك التجارة!'];
   showToast(lines[Math.floor(Math.random()*lines.length)]);
   nearestPerson.rotation.y=Math.atan2(player.position.x-nearestPerson.position.x,player.position.z-nearestPerson.position.z);
   return;
  }
 }
 let nearest:StationData|null=null;let distance=2.1;
 for(const station of stations){const d=player.position.distanceTo(station.position);if(d<distance){nearest=station;distance=d;}}
 if(nearest)stationAction(nearest);else showToast('اقترب من شخص في الحومة أو من محطة العمل واضغط E.');
}
window.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase();
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();
 keys.add(key);
 if((key==='e'||key==='f')&&started&&paymentPanel.classList.contains('hidden'))interact();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='m'&&started&&!gameOver){e.preventDefault();managementPanel.classList.toggle('hidden');}
});

// Touch D-pad for walking around the neighborhood on phones.
const streetControls=document.createElement('div');
streetControls.id='street-controls';
streetControls.innerHTML='<div id="move-stick" aria-label="عصا الحركة"><div id="move-stick-knob"></div></div>';
app.append(streetControls);
const moveStick=streetControls.querySelector<HTMLElement>('#move-stick')!;
const moveStickKnob=streetControls.querySelector<HTMLElement>('#move-stick-knob')!;
let stickPointer:number|null=null;
function updateStick(event:PointerEvent){
 const rect=moveStick.getBoundingClientRect(),radius=rect.width*.34;
 const dx=event.clientX-(rect.left+rect.width/2),dy=event.clientY-(rect.top+rect.height/2);
 const length=Math.hypot(dx,dy),scale=length>radius?radius/length:1;
 const x=dx*scale,y=dy*scale;
 moveStickKnob.style.transform='translate('+x+'px,'+y+'px)';
 joystickVector={x:x/radius,y:y/radius};
}
function releaseStick(){
 stickPointer=null;joystickVector={x:0,y:0};moveStickKnob.style.transform='translate(0,0)';
}
moveStick.addEventListener('pointerdown',event=>{event.preventDefault();stickPointer=event.pointerId;moveStick.setPointerCapture(event.pointerId);updateStick(event);});
moveStick.addEventListener('pointermove',event=>{if(event.pointerId===stickPointer)updateStick(event);});
moveStick.addEventListener('pointerup',releaseStick);
moveStick.addEventListener('pointercancel',releaseStick);
moveStick.addEventListener('lostpointercapture',releaseStick);
const streetInteractButton=document.createElement('button');
streetInteractButton.id='street-interact';streetInteractButton.type='button';streetInteractButton.textContent='تفاعل';
streetInteractButton.addEventListener('click',()=>{if(started)interact();});
app.append(streetInteractButton);
const quickManageButton=document.createElement('button');
quickManageButton.id='quick-manage';quickManageButton.type='button';quickManageButton.textContent='⚙';
quickManageButton.setAttribute('aria-label','إدارة المحل');
quickManageButton.addEventListener('click',()=>managementPanel.classList.toggle('hidden'));
app.append(quickManageButton);
// The chef stays at the griddle; the player can orbit the camera freely from inside the shop.
startButton.addEventListener('click',()=>{
 if(enteringShop||started)return;
 enteringShop=true;shopEntryWaypointIndex=0;startButton.disabled=true;
 void audioContext.resume();
 startScreen.classList.add('hidden');
 showToast('يتم فتح باب المحل...');
});

function movePlayerSafely(delta:THREE.Vector3){
 const distance=Math.hypot(delta.x,delta.z);
 const steps=Math.max(1,Math.ceil(distance/.12));
 const increment=delta.clone().multiplyScalar(1/steps);
 let moved=false;
 for(let i=0;i<steps;i++){
  const from=player.position.clone(),next=from.clone().add(increment);
  next.x=THREE.MathUtils.clamp(next.x,-12.4,12.4);
  next.z=THREE.MathUtils.clamp(next.z,-8.4,109.5);
  if(canMovePlayer(from,next)){player.position.copy(next);moved=true;continue;}
  const slideX=from.clone(),slideZ=from.clone();slideX.x=next.x;slideZ.z=next.z;
  const first=Math.abs(increment.x)>=Math.abs(increment.z)?slideX:slideZ;
  const second=first===slideX?slideZ:slideX;
  if(canMovePlayer(from,first)){player.position.copy(first);moved=true;}
  else if(canMovePlayer(from,second)){player.position.copy(second);moved=true;}
  else break;
 }
 return moved;
}
function updatePlayer(dt:number){
 previousPlayerPosition.copy(player.position);
 if(handoffActive){legs.forEach(l=>l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt));arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,-.35,7,dt);return;}
 if(enteringShop){
  doorOpen=Math.min(1,doorOpen+dt*1.65);
  doorLeft.position.x=THREE.MathUtils.damp(doorLeft.position.x,-3.15,5,dt);
  doorRight.position.x=THREE.MathUtils.damp(doorRight.position.x,3.15,5,dt);
  const waypoint=shopEntryRoute[shopEntryWaypointIndex]??shopEntryTarget;
  const delta=waypoint.clone().sub(player.position);delta.y=0;
  if(doorOpen>.72&&delta.length()>.12){
   const step=delta.clone().normalize().multiplyScalar(Math.min(delta.length(),dt*2.5));
   // Scripted entrance follows the authored clear corridor; furniture collision
   // boxes must not strand the player during this one-time guided walk.
   player.position.add(step);
   player.position.x=THREE.MathUtils.clamp(player.position.x,-12.4,12.4);
   player.position.z=THREE.MathUtils.clamp(player.position.z,-8.4,109.5);
   const actual=new THREE.Vector3().subVectors(player.position,previousPlayerPosition);
   if(actual.lengthSq()>.00002)player.rotation.y=Math.atan2(actual.x,actual.z);
   const walk=clock.elapsedTime*9;
   legs.forEach((leg,i)=>leg.rotation.x=Math.sin(walk+i*Math.PI)*.62);
   arms.forEach((arm,i)=>arm.rotation.x=-Math.sin(walk+i*Math.PI)*.25);
  }else if(delta.length()<=.12&&shopEntryWaypointIndex<shopEntryRoute.length-1){
   shopEntryWaypointIndex++;
  }else if(delta.length()<=.12){
   player.position.copy(shopEntryTarget);player.rotation.y=0;
   legs.forEach(leg=>leg.rotation.x=0);
   arms.forEach((arm,i)=>arm.rotation.x=i===1?-.12:.08);
   enteringShop=false;started=true;startScreen.classList.add('hidden');
   customerTimer=34;applicantTimer=48;spawnCustomer();
   drawSpeechBubble(sellerBubble,'صباح الخير! اليوم رانا فاتحين المحل، ربي يجيب الربح.');
   showToast('وصلت لمكان البائع: الطهي والبيع واستلام المال من نفس الركن.');
  }
  return;
 }
 if(!started)return;
 if(playerCoffeeBoost>0)playerCoffeeBoost=Math.max(0,playerCoffeeBoost-dt);
 let walking=false;
 if(!cookingView&&!handoffShot&&marketPanel.classList.contains('hidden')&&branchPanel.classList.contains('hidden')&&plazaBusinessPanel.classList.contains('hidden')){
  const forwardInput=THREE.MathUtils.clamp(Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))-joystickVector.y,-1,1);
  const sideInput=THREE.MathUtils.clamp(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+joystickVector.x,-1,1);
  const inputLength=Math.hypot(forwardInput,sideInput);
  const cameraForward=new THREE.Vector3();
  camera.getWorldDirection(cameraForward);cameraForward.y=0;
  if(cameraForward.lengthSq()<.001)cameraForward.set(0,0,-1);
  cameraForward.normalize();
  const cameraRight=new THREE.Vector3().crossVectors(cameraForward,new THREE.Vector3(0,1,0)).normalize();
  const desiredMove=new THREE.Vector3().addScaledVector(cameraForward,forwardInput).addScaledVector(cameraRight,sideInput);
  if(desiredMove.lengthSq()>.001)desiredMove.normalize();
  const running=keys.has('shift');
  const maxSpeed=(running?5.35:3.65)*(playerCoffeeBoost>0?1.12:1);
  const targetVelocity=desiredMove.multiplyScalar(inputLength>0?maxSpeed:0);
  movementVelocity.x=THREE.MathUtils.damp(movementVelocity.x,targetVelocity.x,inputLength>0?13:10,dt);
  movementVelocity.z=THREE.MathUtils.damp(movementVelocity.z,targetVelocity.z,inputLength>0?13:10,dt);
  const step=new THREE.Vector3(movementVelocity.x*dt,0,movementVelocity.z*dt);
  if(step.lengthSq()>.00002){
   const nextPosition=player.position.clone().add(step);
    if(Math.abs(nextPosition.x)<2.65&&nextPosition.z>8.9&&nextPosition.z<12.8)doorOpen=1;
    movePlayerSafely(step);
    const actualMove=new THREE.Vector3().subVectors(player.position,previousPlayerPosition);
   if(actualMove.lengthSq()>.00003){
    walking=true;
    const facing=Math.atan2(actualMove.x,actualMove.z);
    player.rotation.y=THREE.MathUtils.damp(player.rotation.y,facing,14,dt);
   }
  }
  if(!walking&&movementVelocity.lengthSq()<.025)movementVelocity.set(0,0,0);
  if(walking){
   const stride=clock.elapsedTime*(running?12:9.5);
   const intensity=THREE.MathUtils.clamp(movementVelocity.length()/maxSpeed,.25,1);
   legs.forEach((leg,i)=>leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,Math.sin(stride+i*Math.PI)*.62*intensity,14,dt));
   arms.forEach((arm,i)=>arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-Math.sin(stride+i*Math.PI)*.25*intensity,12,dt));
  }
 }else{
  movementVelocity.set(0,0,0);
 }
 if(!walking)legs.forEach(l=>l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt));
 if(cookingView){updateChefCookingAnimation(dt);}
 else if(!walking){arms.forEach((a,i)=>{a.rotation.x=THREE.MathUtils.damp(a.rotation.x,i===1?-.12:.08,8,dt);a.rotation.z=THREE.MathUtils.damp(a.rotation.z,0,8,dt);});playerBody.rotation.x=THREE.MathUtils.damp(playerBody.rotation.x,0,8,dt);}
}
function updateCamera(dt:number){
 if(cookingView){camera.position.lerp(cookCameraPosition,1-Math.exp(-5*dt));orbit.target.lerp(cookCameraTarget,1-Math.exp(-5*dt));camera.lookAt(orbit.target);return;}
 if(handoffShot){camera.position.lerp(handoffCameraPosition,1-Math.exp(-5*dt));orbit.target.lerp(handoffCameraTarget,1-Math.exp(-5*dt));camera.lookAt(orbit.target);return;}
 // Smoothly follow the player without snapping the camera target each frame.
 const follow=1-Math.exp(-7.5*dt);
 orbit.target.x=THREE.MathUtils.lerp(orbit.target.x,player.position.x,follow);
 orbit.target.y=THREE.MathUtils.lerp(orbit.target.y,player.position.y+1.2,follow);
 orbit.target.z=THREE.MathUtils.lerp(orbit.target.z,player.position.z,follow);
 orbit.update();
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-14.2,14.2);
 camera.position.z=THREE.MathUtils.clamp(camera.position.z,-10.5,117.5);
 camera.position.y=THREE.MathUtils.clamp(camera.position.y,1.65,8.2);
}
let requestInboxRefreshTimer=0;
function updateCustomers(dt:number){
 requestInboxRefreshTimer-=dt;if(requestInboxRefreshTimer<=0){requestInboxRefreshTimer=1;refreshRequestInboxes();}
 if(!started)return;
 customerTimer-=dt;
 if(customerTimer<=0){spawnCustomer();const eventFactor=activeNeighborhoodEvent?.spawnFactor??1;const marketFactor=(getCompetitionMetrics().ownShare<25?1.22:getCompetitionMetrics().ownShare<33?1.1:getCompetitionMetrics().ownShare>43?.91:1)*(brandLevel()>=3?.92:brandLevel()>=2?.96:1);customerTimer=Math.max(16,(30+Math.random()*12-helperLevel*2)*eventFactor*marketFactor*getWorldDemandFactor());}
 for(const c of [...customers]){
  const delta=c.target.clone().sub(c.group.position);delta.y=0;
  const legs=c.group.userData.walkLegs as THREE.Group[];
  const arms=c.group.userData.walkArms as THREE.Group[];
  const navVelocity=(c.group.userData.navVelocity??=new THREE.Vector3()) as THREE.Vector3;
  const distance=delta.length();
  if(distance>.08){
   if(c.group.userData.isSeated)poseCustomer(c.group,false);
   const desiredSpeed=Math.min(c.walkSpeed,distance/Math.max(dt,.001));
   const desiredVelocity=delta.normalize().multiplyScalar(desiredSpeed);
   navVelocity.x=THREE.MathUtils.damp(navVelocity.x,desiredVelocity.x,8.5,dt);
   navVelocity.z=THREE.MathUtils.damp(navVelocity.z,desiredVelocity.z,8.5,dt);
   const stepLength=Math.min(distance,Math.hypot(navVelocity.x,navVelocity.z)*dt);
   if(stepLength>0)c.group.position.addScaledVector(new THREE.Vector3(navVelocity.x,0,navVelocity.z).normalize(),stepLength);
   const facing=Math.atan2(navVelocity.x,navVelocity.z);
   c.group.rotation.y=THREE.MathUtils.damp(c.group.rotation.y,facing,10,dt);
   const walk=clock.elapsedTime*9+c.group.position.x;
   const intensity=THREE.MathUtils.clamp(Math.hypot(navVelocity.x,navVelocity.z)/Math.max(.1,c.walkSpeed),0,1);
   legs.forEach((leg,i)=>leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,Math.sin(walk+i*Math.PI)*.58*intensity,12,dt));
   arms.forEach((arm,i)=>arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-Math.sin(walk+i*Math.PI)*.32*intensity,10,dt));
   c.group.position.y=THREE.MathUtils.damp(c.group.position.y,Math.abs(Math.sin(walk*2))*.025*intensity,10,dt);
  }else{
   navVelocity.set(0,0,0);
   c.group.position.y=THREE.MathUtils.damp(c.group.position.y,0,8,dt);
   legs.forEach(leg=>leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,0,9,dt));
   arms.forEach(arm=>arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,0,9,dt));
   if(c.state==='dining'){
    if(!c.group.userData.isSeated){poseCustomer(c.group,true);c.group.rotation.y=Math.PI;c.diningUntil=clock.elapsedTime+7+Math.random()*5;drawSpeechBubble(c.bubble,'بسم الله، المحجوبة بنينة!');}
    if(c.diningUntil>0&&clock.elapsedTime>=c.diningUntil){c.state='leaving';c.target.set(c.group.position.x,0,10.5);poseCustomer(c.group,false);drawSpeechBubble(c.bubble,'يعطيكم الصحة، نشوفكم على خير!');}
   }
   if(c.state==='waiting'&&c!==currentCustomer&&!c.group.userData.isSeated){
    poseCustomer(c.group,true);
    c.group.rotation.y=Math.PI;
    if(!c.queueLineShown){const queueLines:Record<CustomerKind,string>={student:'نستنى دوري خويا، غير ما تنساش حساب الطالب ههه.',worker:'نستنى برك، بصح راني مستعجل شوية.',family:'ماشي مشكل، رانا نستناو كامل.',negotiator:'نشوف واش عندك من عروض اليوم.',neighbor:'على راحتك خويا، راني في الحومة!'};drawSpeechBubble(c.bubble,queueLines[c.kind]);c.queueLineShown=true;}
   }
   if(c.state==='arriving'){
    c.state='waiting';
    if(!currentCustomer){
     c.target.set(-1.1,0,1.0);
     openOrderDialogue(c);
     drawSpeechBubble(c.bubble,c.group.userData.brandReferral?'سلام خويا! صاحبي نصحني بـ «'+brand.name+'»، جيت نذوق محاجبكم.':'السلام عليكم! نحب '+(c.order[0]?.name??'محاجب')+' خويا.');
     showToast('زبون جديد! استمع إلى طلبه ثم اختر ردك.');
    }else{
     c.target.copy(waitingSeats[c.seatSlot]);
     drawSpeechBubble(c.bubble,'سأنتظر دوري، شكراً.');
    }
   }
   if(c===currentCustomer||c.state==='dining'||c.group.userData.isSeated)animateCustomerGesture(c,dt);
  }
  if(c.state==='leaving'&&c.group.position.z>9.5){scene.remove(c.group);customers.splice(customers.indexOf(c),1);}
 }
 if(!currentCustomer){
  const next=customers.find(c=>c.state==='waiting');
  if(next){
   if(next.group.userData.isSeated)poseCustomer(next.group,false);
   next.target.set(-1.1,0,1.0);
   openOrderDialogue(next);
   drawSpeechBubble(next.bubble,activeDialogue.customer);
   showToast('حان دور زبون جديد! راجع طلبه قبل التحضير.');
  }
 }
 if(currentCustomer&&currentCustomer.state==='waiting'&&!staffOrderPrep?.active){
   currentCustomer.patience-=dt;
  const remaining=currentCustomer.patience/currentCustomer.patienceMax;
  if(remaining<=.5&&currentCustomer.patienceStage===0){currentCustomer.patienceStage=1;refreshRequestInboxes();const line=currentCustomer.personality==='impatient'?'خويا راني قلتلك مستعجل، واش راهي؟':'خويا طولنا شوية، كلش لاباس؟';drawSpeechBubble(currentCustomer.bubble,line);setCustomerGesture(currentCustomer,'order');}
  if(remaining<=.2&&currentCustomer.patienceStage===1){currentCustomer.patienceStage=2;refreshRequestInboxes();const line=currentCustomer.personality==='impatient'?'إذا تزيد تطول نروح نشري من بلاصة أخرى!':currentCustomer.personality==='friendly'?'خويا ما نحبش نضغط عليك، بصح راني جيعان.':'خويا راني نستنى من مدة، قربت؟';drawSpeechBubble(currentCustomer.bubble,line);}
  if(currentCustomer.patience<=0){
   reputation=Math.max(0,reputation-8);currentCustomer.state='leaving';
   currentCustomer.target.set(currentCustomer.group.position.x,0,10.5);
   currentCustomer=null;orderAccepted=false;gameStep=0;updateHud();showToast('غادر الزبون بسبب طول الانتظار!');
  }
 }
}
function updateStations(){
 promptEl.classList.add('hidden');
 const nearPerson=plazaResidents.some(item=>player.position.distanceTo(item.position)<3.7);
 const nearParcel=dailyMissions.activeId==='parcel'&&!dailyMissions.parcelPicked&&parcelPickup.visible&&player.position.distanceTo(parcelPickupPosition)<3.0;
 const nearStation=stations.some(item=>player.position.distanceTo(item.position)<2.1);
 streetInteractButton.classList.toggle('is-visible',started&&!gameOver&&!cookingView&&!handoffShot&&(nearPerson||nearParcel||nearStation));
 quickManageButton.classList.toggle('is-visible',started&&!gameOver);
}
const tastingStandPosition=new THREE.Vector3(8.85,0,30.25);
const tastingBooth=new THREE.Group();tastingBooth.position.copy(tastingStandPosition);scene.add(tastingBooth);
box(tastingBooth,0,.95,0,2.0,1.35,.82,materials.wood);
box(tastingBooth,0,1.67,0,2.18,.13,1.0,materials.woodLight);
for(const x of [-.9,.9])for(const z of [-.34,.34])box(tastingBooth,x,2.05,z,.08,.82,.08,materials.woodLight);
const tastingAwning=box(tastingBooth,0,2.54,0,2.48,.18,1.22,materials.red);
for(let i=0;i<6;i++)box(tastingBooth,-1.02+i*.408,2.66,.0,.19,.035,1.18,i%2?materials.cream:materials.gold,false);
const tastingSignCanvas=document.createElement('canvas');tastingSignCanvas.width=768;tastingSignCanvas.height=180;
const tastingSignCtx=tastingSignCanvas.getContext('2d')!;tastingSignCtx.fillStyle='#214b36';tastingSignCtx.fillRect(0,0,768,180);tastingSignCtx.strokeStyle='#eacb86';tastingSignCtx.lineWidth=8;tastingSignCtx.strokeRect(7,7,754,166);tastingSignCtx.fillStyle='#fff1d3';tastingSignCtx.font='bold 62px Cairo,sans-serif';tastingSignCtx.textAlign='center';tastingSignCtx.fillText('ذوق محاجبنا · مرحبا بيك',384,112);
const tastingSignTexture=new THREE.CanvasTexture(tastingSignCanvas);tastingSignTexture.colorSpace=THREE.SRGBColorSpace;
const tastingSign=new THREE.Mesh(new THREE.PlaneGeometry(2.12,.5),new THREE.MeshBasicMaterial({map:tastingSignTexture}));tastingSign.position.set(0,2.2,.53);tastingBooth.add(tastingSign);
const tastingTrays:THREE.Group[]=[];
for(let i=0;i<3;i++){
 const tray=new THREE.Group();tray.position.set(-.62+i*.62,1.78,.02);tastingBooth.add(tray);
 cylinder(tray,0,0,0,.24,.24,.045,materials.cream,24);
 const sample=new THREE.Mesh(new THREE.CylinderGeometry(.18,.19,.055,28),mat('#c58a48'));sample.position.y=.045;tray.add(sample);
 const filling=new THREE.Mesh(new THREE.CircleGeometry(.13,20),mat('#9c422c'));filling.rotation.x=-Math.PI/2;filling.position.y=.075;tray.add(filling);
 tray.userData.sample=sample; tastingTrays.push(tray);
}
const tastingRing=new THREE.Mesh(new THREE.TorusGeometry(1.35,.045,10,48),new THREE.MeshBasicMaterial({color:0xe7bf69,transparent:true,opacity:.72}));
tastingRing.rotation.x=Math.PI/2;tastingRing.position.set(tastingStandPosition.x,.06,tastingStandPosition.z);scene.add(tastingRing);
const tastingGlow=new THREE.PointLight(0xffbf5a,0,5);tastingGlow.position.set(tastingStandPosition.x,2.25,tastingStandPosition.z);scene.add(tastingGlow);
type TastingVisitor={group:THREE.Group;bubble:SpeechBubble;phase:'approach'|'taste'|'leave';timer:number;target:THREE.Vector3;rating:number};
type TastingCampaign={active:boolean;timeLeft:number;nextVisitorIn:number;lastFrameAt:number;spawned:number;served:number;score:number;visitors:TastingVisitor[]};
let tastingCampaign:TastingCampaign|null=null;
let tastingVisitorSequence=0;
let lastTastingScore=0,lastTastingServed=0;
function tastingNeeds(){return {flour:3,oil:3,onion:3,tomato:3,pepper:3} as Partial<Record<IngredientId,number>>;}
function startTastingCampaign(){
 if(tastingCampaign?.active){showToast('الزوار راهُم يتذوقوا؛ استنى اكتمال الحملة.');return;}
 if(currentCustomer||orderAccepted||cookingTime>0||staffOrderPrep?.active){showToast('أكمل طلب الزبون أولاً، ثم افتح حملة التذوق.');return;}
 const needs=tastingNeeds(),missing=(Object.keys(needs) as IngredientId[]).filter(id=>ingredientStock[id]<(needs[id]??0));
 if(missing.length){showToast('مخزون العينات ناقص: '+missing.map(id=>ingredientLabels[id]).join('، ')+'. اشترِ المكونات أولاً.');return;}
 if(money<120){showToast('تحتاج 120 دج لتجهيز عينات الحومة.');return;}
 (Object.keys(needs) as IngredientId[]).forEach(id=>ingredientStock[id]-=needs[id]??0);
 money-=120;recordFinance('expense','supplies','تجهيز حملة تذوق في الحومة',120);
 tastingTrays.forEach(tray=>tray.visible=true);
 tastingCampaign={active:true,timeLeft:75,nextVisitorIn:.5,lastFrameAt:performance.now(),spawned:0,served:0,score:0,visitors:[]};
 tastingGlow.intensity=2.3;saveGameState();updateHud();refreshManagement();
 drawSpeechBubble(sellerBubble,'يا جيران! تفضلوا ذوقوا محاجبنا سخونة، العينات علينا اليوم!');
 showToast('انطلقت حملة تذوق الحومة! سيزورك 3 جيران لتجربة العينات وتقييمها.');
}
function finishTastingCampaign(){
 const campaign=tastingCampaign;if(!campaign)return;
 const served=campaign.served,average=served?campaign.score/served:0,lastScore=campaign.score,referrals=campaign.visitors.filter(visitor=>visitor.rating>=4).length;
 lastTastingServed=served;
 campaign.visitors.forEach(visitor=>{scene.remove(visitor.group);visitor.bubble.sprite.visible=false;});
 campaign.visitors.length=0;
 tastingCampaign=null;tastingGlow.intensity=0;tastingTrays.forEach(tray=>tray.visible=false);
 lastTastingScore=lastScore;
 if(served){
  const reward=served*35+Math.round(average*18);
  money+=reward;recordFinance('income','rewards','مكافأة حملة تذوق الحومة',reward);
  reputation=Math.min(100,reputation+(average>=4?2:1));
  brand.awareness=Math.min(100000,brand.awareness+served*5);
  brand.referrals+=referrals;
  xp+=served*3;playerLevel=levelForXp(xp);
  showToast('نجحت حملة التذوق! '+served+' جيران ذاقوا المحاجب · متوسط '+average.toFixed(1)+'/5 · مكافأة '+reward+' دج وسمعة إضافية.');
 }else showToast('انتهت حملة التذوق دون زوار. راجع موقع الكشك وحركة الحومة.');
 saveGameState();updateHud();refreshBrandPanel();refreshManagement();
}
function spawnTastingVisitor(campaign:TastingCampaign){
 const look=customerLooks[Math.floor(Math.random()*customerLooks.length)];
 const group=makeCustomer(look);group.scale.setScalar(look.height);group.position.set(10.4,0,30.25+(campaign.spawned%2)*.9);scene.add(group);
 const bubble=createSpeechBubble(group),index=campaign.spawned++;
 campaign.visitors.push({group,bubble,phase:'approach',timer:0,target:new THREE.Vector3(tastingStandPosition.x+(index-1)*.72,0,tastingStandPosition.z+1.18),rating:0});
 drawSpeechBubble(bubble,'واش كاين هنا؟ ريحة المحاجب شهيّة!');
}
function updateTastingCampaign(dt:number){
 const campaign=tastingCampaign;if(!campaign?.active)return;
 // Side activities use elapsed wall time so low frame rates cannot silently skip visitors.
 const frameNow=performance.now(),campaignDt=Math.min(.35,Math.max(0,(frameNow-campaign.lastFrameAt)/1000));
 campaign.lastFrameAt=frameNow;
 campaign.timeLeft=Math.max(0,campaign.timeLeft-campaignDt);
 campaign.nextVisitorIn-=campaignDt;
 if(campaign.spawned<3&&campaign.nextVisitorIn<=0){spawnTastingVisitor(campaign);campaign.nextVisitorIn=3.6;}
 for(const visitor of [...campaign.visitors]){
  if(visitor.phase==='approach'){
   const delta=visitor.target.clone().sub(visitor.group.position);delta.y=0;visitor.timer+=campaignDt;
   if(delta.length()>.18&&visitor.timer<3.2){
    visitor.group.position.addScaledVector(delta.normalize(),campaignDt*2.45);visitor.group.rotation.y=Math.atan2(delta.x,delta.z);
    const phase=clock.elapsedTime*8+visitor.group.position.x;
    const legs=visitor.group.userData.walkLegs as THREE.Group[],arms=visitor.group.userData.walkArms as THREE.Group[];
    legs?.forEach((leg,i)=>leg.rotation.x=Math.sin(phase+i*Math.PI)*.48);
    arms?.forEach((arm,i)=>arm.rotation.x=-Math.sin(phase+i*Math.PI)*.3);
   }else{
    visitor.group.position.copy(visitor.target);visitor.phase='taste';visitor.timer=1.35;
    drawSpeechBubble(visitor.bubble,'ممم! ريحة المحجوبة بنينة، نعطيها فرصة!');
   }
  }else if(visitor.phase==='taste'){
   visitor.timer-=campaignDt;
   if(visitor.timer<=0){
    let rating=3+(reputation>=65?1:0)+(brandLevel()>=2?1:0)+(worldWeather==='rain'?-1:0)+(Math.random()>.52?1:0);
    visitor.rating=Math.max(2,Math.min(5,rating));campaign.score+=visitor.rating;campaign.served++;
    const tray=tastingTrays[campaign.served-1];if(tray)tray.visible=false;
    drawSpeechBubble(visitor.bubble,visitor.rating>=4?'واااو! محجوبة بنينة، نوصي بيها الجيران!':visitor.rating===3?'مليحة خويا، المرة الجاية نزيد نذوق.':'نحتاج شوية تحسين في المذاق، بصح صحيت على الضيافة.');
    visitor.phase='leave';visitor.target.set(10.7,0,35.5);
   }
  }else{
   const delta=visitor.target.clone().sub(visitor.group.position);delta.y=0;
   if(delta.length()>.18){
    visitor.group.position.addScaledVector(delta.normalize(),campaignDt*2.5);visitor.group.rotation.y=Math.atan2(delta.x,delta.z);
   }else{scene.remove(visitor.group);visitor.bubble.sprite.visible=false;campaign.visitors.splice(campaign.visitors.indexOf(visitor),1);}
  }
 }
 if((campaign.served>=3&&campaign.visitors.length===0)||campaign.timeLeft<=0)finishTastingCampaign();
}
const streetWalkers:THREE.Group[]=[];
function createStreetWalker(x:number,z:number,shirtColor:string,phase:number){
 const person=new THREE.Group();scene.add(person);person.position.set(x,0,z);
 const shirt=mat(shirtColor),skin=mat('#b9784f'),trousers=mat('#333b45');
 const body=box(person,0,1.08,0,.48,.78,.28,shirt);
 sphere(person,0,1.72,0,.22,skin);
 const legs:THREE.Group[]=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.14,.7,0);person.add(leg);
  box(leg,0,-.25,0,.15,.55,.16,trousers);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(side*.29,1.36,0);person.add(arm);
  box(arm,0,-.23,0,.12,.48,.12,skin);
  (person.userData.arms??=[]).push(arm);
 }
 person.userData.legs=legs;person.userData.phase=phase;person.userData.baseZ=z;person.userData.speed=.48+phase*.08;
 streetWalkers.push(person);
}
createStreetWalker(-8.65,25,'#41677b',.4);
createStreetWalker(8.65,34,'#7b4d3c',1.8);
createStreetWalker(-8.65,46,'#56744b',3.1);
createStreetWalker(8.65,54,'#9b6944',4.2);
createStreetWalker(-8.65,63,'#596c91',5.1);
createStreetWalker(7.8,69,'#875b72',6.2);
function updateStreetLife(dt:number){
 for(const person of streetWalkers){
  const phase=clock.elapsedTime*person.userData.speed+person.userData.phase;
  person.position.z=person.userData.baseZ+Math.sin(phase*.28)*3.4;
  const legs=person.userData.legs as THREE.Group[];
  const arms=person.userData.arms as THREE.Group[];
  legs.forEach((leg,i)=>leg.rotation.x=Math.sin(phase*3+i*Math.PI)*.48);
  arms.forEach((arm,i)=>arm.rotation.x=-Math.sin(phase*3+i*Math.PI)*.28);
 }
 neighborhoodTraffic.forEach(car=>{
  car.group.position.z+=car.direction*car.speed*dt;
  if(car.direction>0&&car.group.position.z>78)car.group.position.z=19;
  if(car.direction<0&&car.group.position.z<19)car.group.position.z=78;
  car.wheels.forEach(wheel=>wheel.rotation.x+=car.direction*dt*5);
  const night=getWorldPhase()==='night'||getWorldPhase()==='evening';
  car.headlights.forEach(light=>light.intensity=night?1.0:0);
 });
 cloudClusters.forEach(cloud=>{
  cloud.group.position.x+=cloud.speed*dt;
  if(cloud.group.position.x>19)cloud.group.position.x=-19;
 });
}
const cloudClusters:{group:THREE.Group;speed:number}[]=[];
const cloudMaterial=new THREE.MeshStandardMaterial({color:0xe9eef0,roughness:1,transparent:true,opacity:.62,depthWrite:false});
function createCloud(x:number,y:number,z:number,scale:number,speed:number){
 const group=new THREE.Group();group.position.set(x,y,z);scene.add(group);
 for(const [px,py,pz,r] of [[0,0,0,1],[.75,.12,0,.72],[-.72,.08,.1,.68],[.12,.35,-.08,.62]]){
  const puff=new THREE.Mesh(new THREE.SphereGeometry(r*scale,12,10),cloudMaterial);puff.position.set(px*scale,py*scale,pz*scale);group.add(puff);
 }
 cloudClusters.push({group,speed});
}
createCloud(-8,12,34,1.35,.18);createCloud(4,13,53,1.05,.12);createCloud(14,11,68,1.45,.16);
const rainCount=110,rainGeometry=new THREE.BufferGeometry(),rainPositions=new Float32Array(rainCount*6);
const rainOffsets=Array.from({length:rainCount},()=>({x:(Math.random()-.5)*22,z:(Math.random()-.5)*34,y:Math.random()*11}));
rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainLines=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:0xbcd5e4,transparent:true,opacity:.48}));
rainLines.frustumCulled=false;rainLines.visible=false;scene.add(rainLines);
const daySky=new THREE.Color('#a9c4cf'),nightSky=new THREE.Color('#101c31'),sunsetSky=new THREE.Color('#e5a36e');
const baseRoadColor=streetAsphalt.color.clone(),wetRoadColor=new THREE.Color('#222b32');
const worldHud=document.createElement('div');worldHud.id='world-hud';worldHud.innerHTML='<strong id="world-day">اليوم 1</strong><b id="world-clock">08:00</b><span id="world-period">صباح الحومة</span><span id="world-weather">☀️ صحو</span>';
app.append(worldHud);
const tastingHud=document.createElement('div');tastingHud.id='tasting-hud';tastingHud.className='hidden';tastingHud.innerHTML='<strong>🎪 حملة تذوق الحومة</strong><span id="tasting-progress">الزوار 0/3</span><span id="tasting-timer">42 ثانية</span>';
app.append(tastingHud);
function updateWorldEnvironment(dt:number){
 if(started){
  worldDayElapsed+=dt;
  if(worldDayElapsed>=360){worldDayElapsed-=360;worldDay++;resetDailyMissionsForNewDay();showToast('بدأ يوم جديد في الحومة! مهام جديدة تنتظر سكان الحومة.');saveGameState();}
  worldWeatherTimer-=dt;
  if(worldWeatherTimer<=0){
   const choices:WorldWeather[]=['clear','cloudy','rain'];let next=choices[Math.floor(Math.random()*choices.length)];
   if(next===worldWeather)next=choices[(choices.indexOf(next)+1)%choices.length];
   worldWeather=next;worldWeatherTimer=70+Math.random()*40;
   showToast(worldWeather==='rain'?'بدات الشتا في الحومة؛ التوصيل يزيد والشارع يهدأ.':worldWeather==='cloudy'?'السما غيمت؛ حركة الحومة تتبدل.':'رجع الجو صافي؛ الحومة تنشط من جديد.');
   saveGameState();
  }
  worldSaveTimer-=dt;if(worldSaveTimer<=0){worldSaveTimer=14;saveGameState();}
 }
 const {minutes}=getWorldClock(),progress=THREE.MathUtils.clamp((minutes-360)/1020,0,1);
 const daylight=Math.max(.08,Math.sin(progress*Math.PI));
 const dusk=Math.max(0,1-Math.abs(progress-.08)/.08)+Math.max(0,1-Math.abs(progress-.92)/.08);
 const targetSky=nightSky.clone().lerp(daySky,daylight).lerp(sunsetSky,Math.min(.42,dusk*.42));
 if(worldWeather==='cloudy')targetSky.lerp(nightSky,.12);
 if(worldWeather==='rain')targetSky.lerp(nightSky,.28);
 (scene.background as THREE.Color).copy(targetSky);
 if(scene.fog instanceof THREE.Fog){scene.fog.color.copy(targetSky);scene.fog.near=worldWeather==='rain'?18:35;scene.fog.far=worldWeather==='rain'?56:88;}
 sun.intensity=.38+daylight*2.85-(worldWeather==='rain'?.35:worldWeather==='cloudy'?.15:0);
 sun.position.set(-5+progress*11,2+daylight*11,7);
 const hemisphere=scene.children.find(child=>child instanceof THREE.HemisphereLight) as THREE.HemisphereLight|undefined;
 if(hemisphere)hemisphere.intensity=.58+daylight*1.45;
 const nightFactor=THREE.MathUtils.clamp(1-daylight*1.45,0,1);
 streetLampLights.forEach(light=>light.intensity=nightFactor*5.4);
 neighborhoodTraffic.forEach(car=>car.headlights.forEach(light=>light.intensity=nightFactor*1.1));
 rainLines.visible=worldWeather==='rain';
 cloudClusters.forEach((cloud,index)=>{cloud.group.visible=worldWeather!=='clear'||index===0;});
 const wetness=worldWeather==='rain'?1:worldWeather==='cloudy'?.24:0;
 streetAsphalt.color.copy(baseRoadColor).lerp(wetRoadColor,wetness*.65);streetAsphalt.roughness=worldWeather==='rain'?.28:worldWeather==='cloudy'?.62:.9;
 for(let i=0;i<rainCount;i++){
  const offset=rainOffsets[i],y=((offset.y+clock.elapsedTime*10.5)%11+11)%11;
  const index=i*6,x=player.position.x+offset.x,z=player.position.z+offset.z;
  rainPositions[index]=x;rainPositions[index+1]=y;rainPositions[index+2]=z;
  rainPositions[index+3]=x-.12;rainPositions[index+4]=y-.58;rainPositions[index+5]=z-.08;
 }
 rainGeometry.attributes.position.needsUpdate=true;
 worldHudTimer-=dt;
 if(worldHudTimer<=0){
  worldHudTimer=.45;refreshDailyMissionPanel();
  const clockText=getWorldTimeText(),phase=getWorldPhaseLabel(),weather=worldWeather==='rain'?'🌧️ أمطار':worldWeather==='cloudy'?'☁️ غائم':'☀️ صحو';
  worldHud.querySelector('#world-day')!.textContent='اليوم '+worldDay;
  worldHud.querySelector('#world-clock')!.textContent=clockText;
  worldHud.querySelector('#world-period')!.textContent=phase;
  worldHud.querySelector('#world-weather')!.textContent=weather;
  worldHud.classList.toggle('hidden',!started);
  const status=tastingHud.querySelector<HTMLElement>('#tasting-progress'),timer=tastingHud.querySelector<HTMLElement>('#tasting-timer');
  if(tastingCampaign){if(status)status.textContent='الزوار '+tastingCampaign.served+'/3';if(timer)timer.textContent=Math.ceil(tastingCampaign.timeLeft)+' ثانية';tastingHud.classList.remove('hidden');}else tastingHud.classList.add('hidden');
 }
}


type PlazaResident={id:DailyMissionId;name:string;role:string;group:THREE.Group;bubble:SpeechBubble;position:THREE.Vector3;marker:THREE.Sprite;ring:THREE.Mesh};
const plazaResidents:PlazaResident[]=[];
function createPlazaResident(id:DailyMissionId,name:string,role:string,x:number,z:number,lookIndex:number){
 const look=customerLooks[lookIndex%customerLooks.length],group=makeCustomer(look);
 group.scale.setScalar(look.height*1.04);group.position.set(x,0,z);group.rotation.y=Math.PI;scene.add(group);
 const bubble=createSpeechBubble(group);
 const badgeCanvas=document.createElement('canvas');badgeCanvas.width=256;badgeCanvas.height=256;
 const ctx=badgeCanvas.getContext('2d')!;ctx.fillStyle='#244c37';ctx.beginPath();ctx.arc(128,128,116,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f0d18e';ctx.lineWidth=12;ctx.stroke();ctx.fillStyle='#fff0c8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 142px Cairo,sans-serif';ctx.fillText('!',128,130);
 const badgeTexture=new THREE.CanvasTexture(badgeCanvas);badgeTexture.colorSpace=THREE.SRGBColorSpace;
 const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:badgeTexture,transparent:true,depthWrite:false}));marker.position.set(0,3.08,0);marker.scale.set(.72,.72,1);group.add(marker);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.035,8,32),new THREE.MeshBasicMaterial({color:0xe7c16f,transparent:true,opacity:.75}));ring.rotation.x=Math.PI/2;ring.position.set(x,.08,z);scene.add(ring);
 plazaResidents.push({id,name,role,group,bubble,position:new THREE.Vector3(x,0,z),marker,ring});
}
createPlazaResident('market','عمي رابح','تاجر الحومة',-7.1,89.5,0);
createPlazaResident('cleanup','ليلى','منسقة الحومة',7.1,89.5,4);
createPlazaResident('parcel','سفيان','ساعي الحومة',-7.1,102.5,2);
createStreetWalker(-3.6,88.7,'#d1a14a',.8);
createStreetWalker(3.8,104.9,'#537b63',2.4);
createStreetWalker(5.5,99.2,'#52708f',3.9);
const plazaTrash:Array<{group:THREE.Group;position:THREE.Vector3;active:boolean}>=[];
function createPlazaTrash(x:number,z:number,index:number){
 const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
 if(index===0){const paper=box(group,0,.035,0,.42,.045,.26,mat('#e5d7b7'));paper.rotation.y=.35;const fold=box(group,.12,.07,-.02,.18,.025,.14,mat('#b9a88e'));fold.rotation.y=-.4;}
 else if(index===1){const cup=cylinder(group,0,.12,0,.085,.1,.23,mat('#eee2c8'),12);cylinder(group,0,.245,0,.09,.09,.025,mat('#6b4936'),12);const straw=box(group,.015,.37,0,.025,.22,.025,mat('#d8b36a'));straw.rotation.z=-.18;}
 else{const wrapper=box(group,0,.035,0,.34,.05,.2,mat('#bf6c3e'));wrapper.rotation.y=-.5;const bottle=cylinder(group,.13,.12,.04,.07,.085,.2,mat('#83aeb0',.2,.1),12);bottle.rotation.z=.42;}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.025,7,24),new THREE.MeshBasicMaterial({color:0xe9ba69,transparent:true,opacity:.45}));ring.rotation.x=Math.PI/2;ring.position.y=.025;group.add(ring);
 plazaTrash.push({group,position:new THREE.Vector3(x,0,z),active:true});
}
createPlazaTrash(-3.5,91.2,0);createPlazaTrash(4.1,94.7,1);createPlazaTrash(-3.8,102.5,2);
const parcelPickupPosition=new THREE.Vector3(0,0,14.8);
const parcelPickup=new THREE.Group();parcelPickup.position.copy(parcelPickupPosition);scene.add(parcelPickup);
box(parcelPickup,0,.23,0,.92,.44,.82,materials.wood);
box(parcelPickup,0,.47,0,.96,.07,.86,materials.woodLight);
box(parcelPickup,0,.51,0,.12,.09,.9,materials.gold,false);
const parcelLabelCanvas=document.createElement('canvas');parcelLabelCanvas.width=384;parcelLabelCanvas.height=160;
const parcelLabelCtx=parcelLabelCanvas.getContext('2d')!;parcelLabelCtx.fillStyle='#244b37';parcelLabelCtx.fillRect(0,0,384,160);parcelLabelCtx.fillStyle='#fff1d2';parcelLabelCtx.textAlign='center';parcelLabelCtx.font='bold 55px Cairo,sans-serif';parcelLabelCtx.fillText('طرد الحومة',192,100);
const parcelLabelTexture=new THREE.CanvasTexture(parcelLabelCanvas);parcelLabelTexture.colorSpace=THREE.SRGBColorSpace;
const parcelLabel=new THREE.Mesh(new THREE.PlaneGeometry(.55,.23),new THREE.MeshBasicMaterial({map:parcelLabelTexture}));parcelLabel.position.set(0,.27,.416);parcelPickup.add(parcelLabel);
const parcelPickupRing=new THREE.Mesh(new THREE.TorusGeometry(.83,.045,8,40),new THREE.MeshBasicMaterial({color:0xe7bd6b,transparent:true,opacity:.82}));parcelPickupRing.rotation.x=Math.PI/2;parcelPickupRing.position.set(0,.07,0);parcelPickup.add(parcelPickupRing);
const carriedParcel=new THREE.Group();player.add(carriedParcel);carriedParcel.position.set(.43,1.04,.24);carriedParcel.rotation.y=-.16;carriedParcel.visible=false;
parcelPickup.visible=false;
box(carriedParcel,0,0,0,.48,.36,.42,materials.woodLight);box(carriedParcel,0,.19,0,.5,.05,.44,materials.cream);
const carriedParcelLabel=new THREE.Mesh(new THREE.PlaneGeometry(.3,.12),new THREE.MeshBasicMaterial({map:parcelLabelTexture}));carriedParcelLabel.position.set(0,.03,.213);carriedParcel.add(carriedParcelLabel);
const dailyMissionWidget=document.createElement('section');dailyMissionWidget.id='daily-mission-widget';dailyMissionWidget.className='hidden';
dailyMissionWidget.innerHTML='<button id="daily-mission-toggle" type="button">📜 مهام الحومة <span id="daily-mission-count">0/3</span></button><div id="daily-mission-list"></div>';
app.append(dailyMissionWidget);
const dailyMissionToggle=dailyMissionWidget.querySelector<HTMLButtonElement>('#daily-mission-toggle')!;
const dailyMissionList=dailyMissionWidget.querySelector<HTMLElement>('#daily-mission-list')!;
let dailyMissionPanelOpen=true;
dailyMissionToggle.addEventListener('click',()=>{dailyMissionPanelOpen=!dailyMissionPanelOpen;dailyMissionList.classList.toggle('hidden',!dailyMissionPanelOpen);});
const dailyMissionInfo:Record<DailyMissionId,{title:string;description:string;reward:number;xp:number;rep:number;resident:string}>={
 market:{title:'مشتريات عمي رابح',description:'اشترِ حزمة سميد وحزمة زيت من بقالة الحومة، ثم ارجع لعمي رابح.',reward:480,xp:10,rep:1,resident:'عمي رابح'},
 cleanup:{title:'نظافة الساحة',description:'اجمع ثلاث مخلفات من أرضية الساحة، ثم أخبر ليلى.',reward:380,xp:8,rep:1,resident:'ليلى'},
 parcel:{title:'طرد سفيان',description:'التقط الطرد أمام محل المحاجب وأوصله إلى سفيان في الساحة.',reward:600,xp:12,rep:2,resident:'سفيان'}
};
function resetDailyMissionsForNewDay(){
 dailyMissions={day:worldDay,completed:[],activeId:null,flourBought:0,oilBought:0,litterCollected:0,parcelPicked:false};
 carriedParcel.visible=false;
 parcelPickup.visible=false;
 plazaTrash.forEach(item=>{item.active=true;item.group.visible=true;});
 saveGameState();refreshDailyMissionPanel();
}
function recordDailyMarketPurchase(packs:Record<IngredientId,number>){
 if(dailyMissions.activeId!=='market')return;
 dailyMissions.flourBought=Math.min(10,dailyMissions.flourBought+(packs.flour??0)*10);
 dailyMissions.oilBought=Math.min(10,dailyMissions.oilBought+(packs.oil??0)*10);
 saveGameState();refreshDailyMissionPanel();
}
function dailyMissionReady(id:DailyMissionId){
 if(id==='market')return dailyMissions.flourBought>=10&&dailyMissions.oilBought>=10;
 if(id==='cleanup')return dailyMissions.litterCollected>=3;
 return dailyMissions.parcelPicked;
}
function dailyMissionProgressText(id:DailyMissionId){
 if(id==='market')return 'السميد '+dailyMissions.flourBought+'/10 · الزيت '+dailyMissions.oilBought+'/10';
 if(id==='cleanup')return 'المخلفات '+dailyMissions.litterCollected+'/3';
 return dailyMissions.parcelPicked?'الطرد معك · ارجع إلى سفيان':'التقط الطرد أمام المحل';
}
function dailyMissionPromptText(id:DailyMissionId){
 if(dailyMissions.completed.includes(id))return '✅ أتممت مهمة اليوم: '+dailyMissionInfo[id].title;
 if(dailyMissions.activeId===id)return dailyMissionReady(id)?'✅ المهمة جاهزة · اضغط E لتسليمها إلى '+dailyMissionInfo[id].resident:dailyMissionInfo[id].title+' · '+dailyMissionProgressText(id);
 if(dailyMissions.activeId)return 'أكمل أولاً مهمة '+dailyMissionInfo[dailyMissions.activeId].title;
 return 'اضغط E لاستلام مهمة: '+dailyMissionInfo[id].title;
}
function refreshDailyMissionPanel(){
 if(!dailyMissionWidget.isConnected)return;
 const count=dailyMissions.completed.length;
 dailyMissionWidget.classList.toggle('hidden',!started);
 dailyMissionToggle.querySelector('#daily-mission-count')!.textContent=count+'/3';
 plazaResidents.forEach(resident=>{const done=dailyMissions.completed.includes(resident.id),active=dailyMissions.activeId===resident.id;resident.marker.visible=!done;resident.ring.visible=!done;resident.marker.scale.setScalar(active?1.02:.72);});
 plazaTrash.forEach((item,index)=>{if(dailyMissions.activeId==='cleanup')item.active=index>=dailyMissions.litterCollected;else if(dailyMissions.completed.includes('cleanup'))item.active=false;else item.active=true;item.group.visible=item.active;});
 parcelPickup.visible=dailyMissions.activeId==='parcel'&&!dailyMissions.parcelPicked;
 carriedParcel.visible=dailyMissions.activeId==='parcel'&&dailyMissions.parcelPicked;
 dailyMissionList.innerHTML='';
 const heading=document.createElement('div');heading.className='daily-mission-day';heading.textContent='اليوم '+worldDay+' · '+count+' من 3 مهام';dailyMissionList.append(heading);
 (['market','cleanup','parcel'] as DailyMissionId[]).forEach(id=>{
  const data=dailyMissionInfo[id],done=dailyMissions.completed.includes(id),active=dailyMissions.activeId===id;
  const card=document.createElement('article');card.className='daily-mission-card'+(done?' is-done':active?' is-active':'');
  const title=document.createElement('strong');title.textContent=(done?'✓ ':active?'● ':'○ ')+data.title;
  const status=document.createElement('small');status.textContent=done?'مكتملة':active?dailyMissionProgressText(id):dailyMissions.activeId?'تُفتح بعد إنهاء المهمة الحالية':'تحدث مع '+data.resident;
  const reward=document.createElement('span');reward.textContent='المكافأة '+data.reward.toLocaleString('fr-FR')+' دج · '+data.xp+' خبرة';
  card.append(title,status,reward);dailyMissionList.append(card);
 });
 dailyMissionList.classList.toggle('hidden',!dailyMissionPanelOpen);
}
function startDailyMission(id:DailyMissionId,resident:PlazaResident){
 if(dailyMissions.completed.includes(id)){drawSpeechBubble(resident.bubble,'يعطيك الصحة! كملت مهمتي اليوم، ربي يسهّل عليك.');return;}
 if(dailyMissions.activeId&&dailyMissions.activeId!==id){drawSpeechBubble(resident.bubble,'كمّل المهمة اللي بديتها، ومن بعد نمدلك مهمة أخرى.');return;}
 if(dailyMissions.activeId===id){
  if(dailyMissionReady(id)){completeDailyMission(id,resident);return;}
  drawSpeechBubble(resident.bubble,dailyMissionInfo[id].description+'\n'+dailyMissionProgressText(id));showToast(dailyMissionProgressText(id));return;
 }
 dailyMissions.activeId=id;dailyMissions.flourBought=0;dailyMissions.oilBought=0;dailyMissions.litterCollected=0;dailyMissions.parcelPicked=false;
 if(id==='parcel')parcelPickup.visible=true;
 drawSpeechBubble(resident.bubble,id==='market'?'خويا نحتاج سميد وزيت من بقالة الحومة. كي تشريهم ارجع عندي.':id==='cleanup'?'الساحة لازمها تنظيف! اجمع ثلاث مخلفات ورجع قولي.':'عندي طرد قدام محلك، جيبو ليا لهنا وما تنساش.');
 showToast('قبلت مهمة '+dailyMissionInfo[id].title+'. تابع تقدمك في دفتر مهام الحومة.');
 saveGameState();refreshDailyMissionPanel();
}
function completeDailyMission(id:DailyMissionId,resident:PlazaResident){
 if(dailyMissions.activeId!==id||!dailyMissionReady(id))return;
 const data=dailyMissionInfo[id],oldLevel=playerLevel;
 money+=data.reward;xp+=data.xp;playerLevel=levelForXp(xp);reputation=Math.min(100,reputation+data.rep);
 recordFinance('income','rewards','مكافأة مهمة الحومة: '+data.title,data.reward);
 dailyMissions.completed.push(id);dailyMissions.activeId=null;dailyMissions.parcelPicked=false;
 carriedParcel.visible=false;parcelPickup.visible=false;
 drawSpeechBubble(resident.bubble,'يعطيك الصحة! خدمت خدمة مليحة للحومة، هذي مكافأتك.');
 if(playerLevel>oldLevel){const levelReward=(playerLevel-oldLevel)*250;money+=levelReward;recordFinance('income','rewards','مكافأة ترقية المستوى',levelReward);}
 showToast('اكتملت المهمة! +'+data.reward+' دج · +'+data.xp+' خبرة · سمعة +'+data.rep+'.');
 saveGameState();updateHud();refreshDailyMissionPanel();
}
function collectPlazaTrash(item:{group:THREE.Group;position:THREE.Vector3;active:boolean}){
 if(item.active===false)return;
 item.active=false;item.group.visible=false;dailyMissions.litterCollected=Math.min(3,dailyMissions.litterCollected+1);
 showToast('جمعت مخلفات من الساحة · '+dailyMissions.litterCollected+'/3');
 saveGameState();refreshDailyMissionPanel();
}
function pickUpDailyParcel(){
 if(dailyMissions.activeId!=='parcel'||dailyMissions.parcelPicked)return;
 dailyMissions.parcelPicked=true;parcelPickup.visible=false;carriedParcel.visible=true;
 drawSpeechBubble(sellerBubble,'الطرد واجد! نديه لسفيان في ساحة الحومة.');
 showToast('التقطت الطرد! توجّه إلى سفيان في الساحة.');
 saveGameState();refreshDailyMissionPanel();
}
function updatePlazaResidents(dt:number){
 plazaResidents.forEach((resident,index)=>{
  const phase=clock.elapsedTime*1.5+index*1.7;
  resident.marker.position.y=3.08+Math.sin(phase)*.11;
  (resident.marker.material as THREE.SpriteMaterial).opacity=dailyMissions.completed.includes(resident.id)?.18:.82+.14*Math.sin(phase*1.7);
  resident.group.position.y=Math.sin(phase*.6)*.012;
  (resident.ring.material as THREE.MeshBasicMaterial).opacity=dailyMissions.activeId===resident.id?.9:.5+.18*Math.sin(phase);
 });
}
function handleDailyMissionInteraction(){
 if(!started)return false;
 if(dailyMissions.activeId==='cleanup'){
  const litter=plazaTrash.filter(item=>item.active).sort((a,b)=>player.position.distanceTo(a.position)-player.position.distanceTo(b.position))[0];
  if(litter&&player.position.distanceTo(litter.position)<1.55){collectPlazaTrash(litter);return true;}
 }
 if(dailyMissions.activeId==='parcel'&&!dailyMissions.parcelPicked&&player.position.distanceTo(parcelPickupPosition)<2.4){pickUpDailyParcel();return true;}
 const resident=plazaResidents.slice().sort((a,b)=>player.position.distanceTo(a.position)-player.position.distanceTo(b.position)).find(item=>player.position.distanceTo(item.position)<3.0);
 if(resident){startDailyMission(resident.id,resident);return true;}
 return false;
}
function getDailyMissionPrompt(){
 if(!started)return '';
 if(dailyMissions.activeId==='cleanup'){
  const litter=plazaTrash.filter(item=>item.active).sort((a,b)=>player.position.distanceTo(a.position)-player.position.distanceTo(b.position))[0];
  if(litter&&player.position.distanceTo(litter.position)<2.4)return 'اضغط E لجمع المخلفات · '+dailyMissions.litterCollected+'/3';
 }
 if(dailyMissions.activeId==='parcel'&&!dailyMissions.parcelPicked&&parcelPickup.visible&&player.position.distanceTo(parcelPickupPosition)<3.0)return 'اضغط E لالتقاط طرد سفيان';
 const resident=plazaResidents.slice().sort((a,b)=>player.position.distanceTo(a.position)-player.position.distanceTo(b.position)).find(item=>player.position.distanceTo(item.position)<3.7);
 if(resident)return dailyMissionPromptText(resident.id);
 return '';
}
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.1);
 if(started&&!gameOver){autosaveElapsed+=dt;if(autosaveElapsed>=12){autosaveElapsed=0;saveGameState();}}
 if(started){marketTimer-=dt;if(marketTimer<=0){marketTimer=90;updateMarketPrices();}}updateWorldEnvironment(dt);updateNeighborhoodEvent(dt);
 updatePlayer(dt);updateCamera(dt);updateStreetLife(dt);updatePlazaBusinesses(dt);updateCafeBusiness(dt);updatePlazaResidents(dt);updateTastingCampaign(dt);updateCustomers(dt);updateHiring(dt);updateStaffTasks(dt);updatePayroll(dt);updateDelivery(dt);updateCourierVisual(dt);updateBranchEconomy(dt);updateCompetition(dt);updateBrand(dt);updateStations();updateServingHandoff(dt);updateCookingSteam(dt);updateCookingOil(dt);updateSpeechBubbles();updateCashierTyping(dt);
 if(cookingTime>0){
  cookingElapsed+=dt;cookingTime-=dt;updateDoughAppearance(cookingElapsed/Math.max(.1,cookingElapsed+cookingTime));
  if(!cookingFlipDone&&cookingElapsed>=Math.max(1.2,(6.2-equipmentLevel*.3-staffMembers.length*.25)*.48)){cookingFlipDone=true;doughFlipActive=true;doughFlipProgress=0;chefSpatula.visible=true;updateDoughAppearance(cookingElapsed/Math.max(.1,cookingElapsed+cookingTime));arms[0].rotation.x=-1.55;arms[0].rotation.z=-.42;arms[1].rotation.x=-1.45;arms[1].rotation.z=.3;updateCookingHud('يرفع الطاهي المحجوبة بالملعقة ويقلبها في الهواء...');}
  if(doughFlipActive){doughFlipProgress=Math.min(1,doughFlipProgress+dt/.82);const p=doughFlipProgress,eased=p*p*(3-2*p);cookingDough.position.y=1.39+Math.sin(p*Math.PI)*.56;cookingDough.rotation.x=Math.PI*eased;cookingDough.rotation.z=Math.sin(p*Math.PI)*.11;arms[0].rotation.x=THREE.MathUtils.damp(arms[0].rotation.x,-1.75+Math.sin(p*Math.PI)*.22,13,dt);arms[0].rotation.z=THREE.MathUtils.damp(arms[0].rotation.z,-.5+Math.sin(p*Math.PI)*.12,13,dt);arms[1].rotation.x=THREE.MathUtils.damp(arms[1].rotation.x,-1.35,10,dt);if(p>=1){cookingDough.position.y=1.39;cookingDough.rotation.set(Math.PI,0,0);doughFlipActive=false;chefSpatula.visible=false;arms[0].rotation.z=0;arms[1].rotation.z=0;}}
  if(cookingTime<=0){isCooked=true;stopCookingSizzle();updateDoughAppearance(1);griddleGlow.intensity=0;playShopSound('cook');startServingHandoff();}
 }
 // Station markers gently float
 for(const s of stations)s.mesh.position.y=.2+Math.sin(clock.elapsedTime*2+s.position.x)*.08;
 renderer.render(scene,camera);
}
updateHud();
camera.fov=isMobileDevice?68:60;
camera.position.set(0,4.8,19.2);
orbit.target.set(0,1.2,10.5);
camera.updateProjectionMatrix();
orbit.update();
if(new URLSearchParams(location.search).get('e2e')==='1'){
 (window as Window&{__mahdjebE2E?:{getState:()=>unknown;startSimulation:()=>void;startTestOrder:()=>void;spawnTestDirt:()=>void;getCleaningDirtCount:()=>number;getCafeState:()=>unknown;spawnCafeTestCustomer:()=>void;serveCafeTestOrder:()=>void;upgradeCafeTest:()=>void;spawnTestQueueCustomer:()=>void;setStaffShiftElapsed:(role:string,seconds:number)=>void;runStaffShiftScheduler:()=>void;clearTestDirt:()=>void;setStaffRoutineStage:(role:string,stage:string)=>void;setStaffMorale:(role:string,morale:number)=>void;setStaffFatigue:(role:string,fatigue:number)=>void;awardStaffExperience:(role:string,amount:number)=>void;appointStaffSupervisor:(role:string)=>void;startStaffMeeting:(role:string)=>void;movePlayerTo:(x:number,z:number)=>void;canStandAt:(x:number,z:number)=>boolean;tryMovePlayerTo:(x:number,z:number)=>boolean;getPlayerPosition:()=>{x:number;z:number};interact:()=>void;getDailyMissions:()=>unknown;advanceWorldDay:()=>void;setWorldClock:(hour:number,minute?:number)=>void;setWorldWeather:(weather:WorldWeather)=>void;moveToTastingStand:()=>void;getWorldState:()=>unknown;getStaffPurchaseQuote:(role:string,ids:IngredientId[])=>{discount:number;cost:number}|null;finishStaffRest:(role:string)=>void;setIngredientStock:(id:IngredientId,amount:number)=>void}}).__mahdjebE2E={
  getState:()=>({money,reputation,completed,xp,playerCoffeeBoost,businesses:plazaBusinesses.map(business=>({id:business.id,doorOpen:business.doorOpen})),ingredients:{...ingredientStock},started,enteringShop,customers:customers.length,currentCustomer:!!currentCustomer,orderAccepted,gameStep,applicant:!!applicant,staffOrderPrepActive:!!staffOrderPrep?.active,staffOrderPrep:staffOrderPrep?{ingredientsReady:staffOrderPrep.ingredientsReady,doughReady:staffOrderPrep.doughReady,elapsed:clock.elapsedTime-staffOrderPrep.startedAt}:null,staffMeetingActive:!!staffMeeting?.active,staffMeetingPhase:staffMeeting?.phase??null,staffMeetingTimeLeft:staffMeeting?.timeLeft??0,staffMeetingGatherElapsed:staffMeeting?.gatherElapsed??0,world:{day:worldDay,time:getWorldTimeText(),phase:getWorldPhase(),phaseLabel:getWorldPhaseLabel(),weather:worldWeather,demandFactor:getWorldDemandFactor(),deliveryFactor:getDeliveryDemandFactor()},tasting:tastingCampaign?{active:true,served:tastingCampaign.served,spawned:tastingCampaign.spawned,remaining:tastingCampaign.timeLeft,visitors:tastingCampaign.visitors.length}: {active:false,lastScore:lastTastingScore},delivery:{pending:delivery.pending?{...delivery.pending}:null,active:delivery.active?{...delivery.active}:null,timeLeft:delivery.timeLeft,completed:delivery.completed,parcelOnShelf:deliveryPackingParcel.visible,cargoLoaded:courierCargo.visible},staff:staffMembers.map(worker=>({role:worker.role,taskStage:worker.taskStage,taskTimer:worker.taskTimer,taskLabel:worker.taskLabel,morale:worker.morale,fatigue:worker.fatigue,experience:worker.experience,level:worker.level,isSupervisor:worker.isSupervisor,fatigueWarningSent:!!worker.fatigueWarningSent,shiftElapsed:worker.shiftElapsed,shiftBreaks:worker.shiftBreaks,shiftBreakPending:worker.shiftBreakPending,shiftBreakActive:worker.shiftBreakActive,restReason:worker.restReason,restTimer:worker.restTimer,restTravelTimer:worker.restTravelTimer??0,restDistance:worker.group.position.distanceTo(staffRestSpot),workRate:staffWorkRate(worker),rushMultiplier:staffRushMultiplier(worker),leadershipBonus:staffLeadershipBonus(worker),purchaseDiscount:staffPurchaseDiscount(worker),resumeTaskStage:worker.resumeTaskStage,position:{x:worker.group.position.x,z:worker.group.position.z},target:{x:worker.target.x,z:worker.target.z}}))}),
  startSimulation:()=>{enteringShop=false;started=true;player.position.copy(shopEntryTarget);startScreen.classList.add('hidden');},
  setStaffShiftElapsed:(role,seconds)=>{const worker=staffMembers.find(item=>item.role===role);if(worker){worker.shiftElapsed=Math.max(0,Math.min(staffShiftDuration,seconds));worker.shiftBreakPending=worker.shiftElapsed>=staffShiftDuration;refreshManagement();}},
  runStaffShiftScheduler:()=>{updateStaffShiftSchedules(0);refreshManagement();},
  clearTestDirt:()=>{cleaningDirt.forEach(patch=>patch.visible=false);refreshManagement();},
  setStaffRoutineStage:(role,stage)=>{const worker=staffMembers.find(item=>item.role===role);if(worker){worker.taskStage=stage;worker.taskTimer=90;worker.taskLabel='مهمة اختبار قابلة للاستئناف';}},
  setStaffMorale:(role,morale)=>{const worker=staffMembers.find(item=>item.role===role);if(worker){worker.morale=Math.max(0,Math.min(100,morale));refreshManagement();const card=managementPanel.querySelector<HTMLElement>('[data-staff-id=\"'+worker.id+'\"]');const meta=card?.querySelector<HTMLElement>('.staff-task-meta');if(meta){const summary=staffTaskSummary(worker);meta.textContent=(summary.priority==='عالية'?'🔴 أولوية عالية':'🟢 أولوية عادية')+' · '+summary.state+' · '+summary.eta;meta.classList.toggle('is-urgent',summary.priority==='عالية');}saveGameState();}},
  setStaffFatigue:(roleOrName,fatigue)=>{const worker=staffMembers.find(item=>item.role===roleOrName||item.name===roleOrName);if(worker){worker.fatigue=Math.max(0,Math.min(100,fatigue));refreshManagement();}},
  awardStaffExperience:(role,amount)=>{const worker=staffMembers.find(item=>item.role===role||item.name===role);if(worker)grantStaffExperience(worker,amount);},
  appointStaffSupervisor:(role)=>{const worker=staffMembers.find(item=>item.role===role||item.name===role);if(worker)appointStaffSupervisor(worker.id);},
  startStaffMeeting:(role)=>{const worker=staffMembers.find(item=>item.role===role||item.name===role);if(worker)startStaffMeeting(worker.id);},
  setWorldClock:(hour,minute=0)=>{const clamped=Math.max(6,Math.min(22,Math.floor(hour)))+(Math.max(0,Math.min(59,Math.floor(minute)))/60);worldDayElapsed=Math.max(0,Math.min(359.9,(clamped-6)/17*360));updateWorldEnvironment(0);},
  setWorldWeather:(weather)=>{worldWeather=weather;worldWeatherTimer=999;updateWorldEnvironment(0);},
  moveToTastingStand:()=>{enteringShop=false;started=true;player.position.copy(tastingStandPosition);startScreen.classList.add('hidden');},
  getWorldState:()=>({day:worldDay,time:getWorldTimeText(),phase:getWorldPhase(),weather:worldWeather,demandFactor:getWorldDemandFactor(),deliveryFactor:getDeliveryDemandFactor(),trafficCars:neighborhoodTraffic.length,tastingActive:!!tastingCampaign?.active,tastingServed:tastingCampaign?.served??lastTastingServed,tastingSpawned:tastingCampaign?.spawned??0,tastingVisitors:tastingCampaign?.visitors.length??0,lastTastingScore}),
  getDailyMissions:()=>({...dailyMissions,completed:[...dailyMissions.completed],ready:dailyMissions.activeId?dailyMissionReady(dailyMissions.activeId):false}),
  movePlayerTo:(x,z)=>{player.position.set(THREE.MathUtils.clamp(x,-12.4,12.4),0,THREE.MathUtils.clamp(z,-8.4,109.5));},
  canStandAt:(x,z)=>!isPlayerPositionBlocked(new THREE.Vector3(x,0,z)),
  tryMovePlayerTo:(x,z)=>{const destination=new THREE.Vector3(THREE.MathUtils.clamp(x,-12.4,12.4),0,THREE.MathUtils.clamp(z,-8.4,109.5));if(!canMovePlayer(player.position,destination))return false;player.position.copy(destination);return true;},
  getPlayerPosition:()=>({x:player.position.x,z:player.position.z}),
  interact:()=>interact(),
  advanceWorldDay:()=>{worldDayElapsed=359.99;updateWorldEnvironment(.02);},
  getStaffPurchaseQuote:(role,ids)=>{const worker=staffMembers.find(item=>item.role===role||item.name===role);return worker?{discount:staffPurchaseDiscount(worker),cost:staffPurchaseCost(worker,ids)}:null;},
  finishStaffRest:(role)=>{const worker=staffMembers.find(item=>item.role===role);if(worker&&worker.restTimer>0){worker.group.position.copy(staffRestSpot);worker.fatigue=Math.max(0,worker.fatigue-worker.restTimer*5.5);completeStaffRest(worker);refreshManagement();}},
  
  setIngredientStock:(id,amount)=>{ingredientStock[id]=Math.max(0,amount);saveGameState();refreshManagement();},
  startTestOrder:()=>{enteringShop=false;started=true;player.position.copy(shopEntryTarget);startScreen.classList.add('hidden');if(!customers.length)spawnCustomer();const customer=customers[0];if(customer){customer.group.position.copy(customer.target);customer.state='waiting';openOrderDialogue(customer);}},
  spawnTestQueueCustomer:()=>{spawnCustomer();refreshManagement();},
  spawnTestDirt:()=>{enteringShop=false;started=true;player.position.copy(shopEntryTarget);startScreen.classList.add('hidden');cleaningDirt.forEach(patch=>patch.visible=false);cleaningDirt[0].visible=true;staffMembers.filter(worker=>worker.role==='عامل النظافة').forEach(worker=>{worker.group.position.copy(cleanerTargets[0]).add(new THREE.Vector3(0,0,.35));worker.taskTimer=1;worker.taskLabel='يتجه إلى بقعة على الأرض';});refreshManagement();},
  getCleaningDirtCount:()=>cleaningDirt.filter(patch=>patch.visible).length,
   getCafeState:()=>({revenue:cafe.revenue,costs:cafe.costs,profit:cafe.revenue-cafe.costs,served:cafe.served,visits:cafe.visits,level:cafe.level,waiting:cafeVisitor?.state==='waiting',customer:cafeVisitor?.name??null,order:cafeVisitor?.orderName??null}),
   spawnCafeTestCustomer:()=>{started=true;spawnCafeCustomer();if(cafeVisitor){cafeVisitor.group.position.copy(cafeVisitor.target);cafeVisitor.state='waiting';}},
   serveCafeTestOrder:()=>serveCafeCustomer(),upgradeCafeTest:()=>{activePlazaBusiness=plazaBusinesses.find(business=>business.id==='cafe')??null;upgradeCafe();}
 };
}
animate();

window.addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.fov=(innerWidth<=800||matchMedia('(pointer: coarse)').matches)?68:60;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,isMobileDevice?1.25:1.6));
});
