/* Shared physical quantities for the survey, studio and customer reports. */
(function(root){
'use strict';
// Width, thickness and clear gap are in cm. Wall height and width are stored in metres.
const boards={wave:{name:'烤漆浪板',width:11.5},wood:{name:'塑木板',width:7.2,thickness:1.1}};
function validateSection(e){
 if(e.panelType!==undefined&&e.panelType!==''&&(typeof e.panelType!=='string'||!Object.hasOwn(boards,e.panelType)))throw Error('柵欄板材不正確');
 const gate=e.style?e.style==='gate':e.type==='gate';
 if(gate&&e.wallHeight)throw Error('既有牆高只適用於圍籬');
 if(e.panelType&&(e.meshOnly||gate))throw Error('柵欄只適用於圍籬');
 if(e.panelGap!==undefined&&(!Number.isFinite(e.panelGap)||e.panelGap<0||e.panelGap>100))throw Error('板間淨距請填 0 至 100 cm');
 if(e.wallHeight!==undefined&&(!Number.isFinite(e.wallHeight)||e.wallHeight<0||e.wallHeight>100))throw Error('既有擋土牆高度請填 0 至 10000 cm');
 if(e.wallWidth!==undefined&&(!Number.isFinite(e.wallWidth)||e.wallWidth<.001||e.wallWidth>100))throw Error('擋土牆寬度請填 0.1 至 10000 cm');
}
const defaultWallWidth=.15;
const wallWidthCm=e=>toCm(e.wallWidth??defaultWallWidth);
// The fence line follows the centre of the wall top.
function wallFootprint(e,a,b){
 if(!e.wallHeight)return [];
 const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
 if(!L)return [];
 const half=(e.wallWidth??defaultWallWidth)/2;
 const offset=(p,sign)=>({x:p.x-sign*dz*half/L,z:p.z+sign*dx*half/L});
 return [offset(a,1),offset(b,1),offset(b,-1),offset(a,-1)];
}
function panelInfo(e){
 if(!e.panelType)return null;
 const board=boards[e.panelType],gap=e.panelGap??3;
 const size='寬 '+board.width+' cm'+(board.thickness?'、厚 '+board.thickness+' cm':'');
 return {...board,gap,size,label:board.name+'（'+size+'）／間隙 '+gap+' cm'};
}
// Centre whole boards in each clear span. No end cuts or wastage inferred.
function boardLayout(e,span){
 const spec=panelInfo(e),width=spec.width/100,pitch=(spec.width+spec.gap)/100;
 const clear=Math.max(0,span-e.postDia/1000),count=Math.max(0,Math.floor((clear-width+1e-9)/pitch)+1);
 return {count,width,pitch,start:(span-width-(count-1)*pitch)/2};
}
const names={through:'橫通管夾',tail:'尾管夾',ring:'環帽',link:'結合片',corner:'轉角配件',band:'束夾',rubberCap:'橡膠管帽',galvanizedCap:'鍍鋅管帽',stainlessCap:'不鏽鋼管帽'};
const meshFixNames={wire:'白鐵線固定',band:'束夾固定',plate:'白鐵片固定'};
const capKeys={rubber:'rubberCap',galvanized:'galvanizedCap',stainless:'stainlessCap',ring:'ring'};
const capNames=Object.fromEntries(Object.entries(capKeys).map(([type,key])=>[type,names[key]]));
// Store geometry in metres and convert only at the display boundary.
const toCm=metres=>Number((metres*100).toFixed(3));
const ringTop=e=>(e.postCap||e.topFix)==='ring';
const length=(e,s)=>Math.hypot(s.nodes[e.b].x-s.nodes[e.a].x,s.nodes[e.b].z-s.nodes[e.a].z);
const spans=(L,p)=>Math.max(1,Math.ceil((L-1e-8)/p));
const stock=e=>e.railLength??3;
const active=e=>e.style!=='gate'&&!e.meshOnly&&!e.existing&&(e.railCount??2)>0;
const levels=e=>{const n=e.railCount??2;return n===1?[e.height-.025]:Array.from({length:n},(_,i)=>.05+(e.height-.075)*i/(n-1))};
function railGroups(s,specs=s.edges){
 const groups=new Map();
 s.edges.forEach((e,i)=>{
  if(!active(e))return;const spec=specs[i]||e,L=length(e,s),pipe=stock(e),dia=spec.railDia??null,wall=spec.railThickness??null;
  const material=spec.railMaterial,materialLabel=({zinc:'亞管',galv:'鍍鋅管',steel:'不鏽鋼'})[material];
  const rateKey='railPiece_'+[pipe,dia??'u',wall??'u'].map(v=>String(v).replaceAll('.','p')).join('_')+(materialLabel?'_'+material:'');
  if(!groups.has(rateKey))groups.set(rateKey,{rateKey,length:pipe,dia,thickness:wall,name:'橫桿（管長 '+pipe+'m）／Ø'+(dia??'待確認')+'mm／'+(wall==null?'厚度待確認':'厚'+wall+'mm')+(materialLabel?' '+materialLabel:wall===1.4?' 亞管':wall===1.8?' 鍍鋅管':''),qty:0,installedLength:0});
  const group=groups.get(rateKey);group.qty+=spans(L,e.spacing)*(e.railCount??2);group.installedLength+=L*(e.railCount??2);
 });
 return [...groups.values()];
}
function meshFittings(s,key,auto){
 if(!s.edges.some(e=>!e.existing&&!e.meshOnly&&e.style!=='gate'&&(e.postCap||e.meshFix==='band')))return;
 const capPosts=new Map(),bandPosts=new Map(),existingPosts=new Set();
 for(const e of s.edges){
  const a=s.nodes[e.a],b=s.nodes[e.b],L=length(e,s),n=e.style==='gate'?1:spans(L,e.spacing);
  if(!e.existing&&!e.meshOnly&&e.style==='gate')continue;
  if(!e.existing&&!e.meshOnly&&!(e.postCap||e.meshFix==='band'||active(e)&&ringTop(e)))continue;
  for(let j=0;j<=n;j++){
   const k=key({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n},e);
   if(e.existing||e.meshOnly){existingPosts.add(k);continue;}
   const cap=e.postCap||(active(e)&&ringTop(e)?'ring':'');
   if(cap&&(cap==='ring'||!capPosts.has(k)))capPosts.set(k,cap);
   if(!e.panelType&&e.meshFix==='band')bandPosts.set(k,Math.max(bandPosts.get(k)||0,Math.ceil((e.postLength??2)*1.5-1e-8)));
  }
  if(!e.panelType&&e.meshFix==='band')auto.band+=n*(e.railCount??2)*Math.ceil(L/n-1e-8);
 }
 auto.ring=0;
 for(const [k,cap] of capPosts){
  if(existingPosts.has(k))continue;
  auto[capKeys[cap]]++;
 }
 for(const count of bandPosts.values())auto.band+=count;
}
function accessoryCount(s){
 const edges=s.edges.filter(active),points=new Map(),endpoints=[],adj=new Map();
 for(const e of edges)for(const i of [e.a,e.b]){const p=s.nodes[i];if(!endpoints.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9))endpoints.push(p)}
 const key=(p,e)=>{const q=endpoints.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9)||p;return q.x.toFixed(4)+','+q.z.toFixed(4)+'@'+(e.wallHeight||0)};
 function add(p,q,e,j){const k=key(p,e);if(!points.has(k))points.set(k,{p,arms:[]});const L=Math.hypot(q.x-p.x,q.z-p.z);points.get(k).arms.push({x:(q.x-p.x)/L,z:(q.z-p.z)/L,e,j})}
 edges.forEach((e,j)=>{const a=s.nodes[e.a],b=s.nodes[e.b],n=spans(length(e,s),e.spacing);add(a,b,e,j);add(b,a,e,j);for(let i=1;i<n;i++){const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};add(p,a,e,j);add(p,b,e,j)}for(const p of [a,b]){const k=key(p,e);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(j)}});
 const opposite=(a,b)=>Math.abs(a.x*b.x+a.z*b.z+1)<1e-6;
 const kind=arms=>arms.length===1?'end':arms.length===2?(opposite(arms[0],arms[1])?'middle':'corner'):'junction';
 const auto=Object.fromEntries(Object.keys(names).map(k=>[k,0]));let middle=0,ends=0,corners=0,junctionArms=0;
 for(const p of points.values()){
  const k=kind(p.arms);if(k==='middle')middle++;else if(k==='end')ends++;else if(k==='corner')corners++;else junctionArms+=p.arms.length;
  if(p.arms.some(a=>ringTop(a.e)))auto.ring++;
  const rows=new Map();for(const arm of p.arms){const heights=levels(arm.e);heights.forEach((y,i)=>{const id=y.toFixed(5);if(!rows.has(id))rows.set(id,[]);rows.get(id).push({...arm,ring:ringTop(arm.e)&&i===heights.length-1})})}
  for(const arms of rows.values()){const type=kind(arms);if(type==='middle'){if(!arms.some(a=>a.ring))auto.through++}else if(type==='end')auto.tail++;else if(type==='corner')auto.corner++;else auto.tail+=arms.length}
 }
 // Each span is one installed rail. A straight shared top joint needs a link too.
 const visited=new Set(),runs=[];edges.forEach((edge,j)=>{
  if(!ringTop(edge)||visited.has(j))return;const queue=[j];let meters=0,pieces=0;
  while(queue.length){const i=queue.pop();if(visited.has(i))continue;visited.add(i);const e=edges[i];meters+=length(e,s);pieces+=spans(length(e,s),e.spacing);for(const p of [s.nodes[e.a],s.nodes[e.b]]){const k=key(p,e),node=points.get(k);if(kind(node.arms)!=='middle')continue;for(const next of adj.get(k)||[])if(!visited.has(next)&&ringTop(edges[next])&&Boolean(edges[next].postCap)===Boolean(edge.postCap)&&Math.abs(edges[next].height-e.height)<1e-5)queue.push(next)}}
  runs.push(meters);auto.link+=edge.postCap==='ring'?Math.ceil((meters-1e-8)/6):Math.max(0,pieces-1);
 });
 meshFittings(s,key,auto);
 const adjustment=s.accessoryAdjustments||{};
 const items=Object.entries(names).map(([key,name])=>({key,name,unit:key==='corner'?'組':key==='link'?'片':'個',automatic:auto[key],adjustment:adjustment[key]||0,total:Math.max(0,auto[key]+(adjustment[key]||0))}));
 return{railCount:edges[0]?.railCount??0,topFix:edges.length?(edges.every(ringTop)?'環帽':edges.every(e=>!ringTop(e))?'橫通管夾':'逐段設定'):'不適用',stockLength:edges.length&&edges.every(e=>stock(e)===stock(edges[0]))?stock(edges[0]):null,geometry:{posts:points.size,middle,ends,corners,junctionArms,straightRuns:runs},rules:'橫桿依各段跨數×排數計支，管長只供採購參考；中間柱每排1個橫通，起迄每排1個尾管夾，轉角每排1組取代管夾。環帽每柱1個，選環帽的直線頂排每6米估1片結合片，舊環帽設定仍按接頭。束夾依每2米立柱3個、每2米橫桿2個估算，逐件進位。門本體配件另計；只裝網及既有段不自動帶入新配件。',items};
}
function gateTopFillInfo(s,e){
 if(!e||e.style!=='gate')return null;
 const mode=e.gateTopFill??'auto';
 if(mode==='none')return null;
 const a=s?.nodes?.[e.a],b=s?.nodes?.[e.b],near=(p,q)=>p&&q&&Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9;
 const fences=Array.isArray(s?.edges)?s.edges.filter(other=>other&&other!==e&&other.style!=='gate'):[];
 const connected=a&&b?fences.filter(other=>{const oa=s.nodes?.[other.a],ob=s.nodes?.[other.b];return near(a,oa)||near(a,ob)||near(b,oa)||near(b,ob);}):[];
 const pool=connected.length?connected:fences;
 const ref=pool.reduce((best,cur)=>!best||cur.height>best.height?cur:best,null);
 if(mode==='custom'){
  const top=e.gateTopHeight;
  if(!Number.isFinite(top)||top<=e.height+.005)return null;
  return {mode:'custom',bottom:e.height,top,fillHeight:Number((top-e.height).toFixed(3)),ref};
 }
 if(e.existing||!ref||ref.height<=e.height+.005)return null;
 return {mode:'auto',bottom:e.height,top:ref.height,fillHeight:Number((ref.height-e.height).toFixed(3)),ref};
}
const api={toCm,defaultWallWidth,wallWidthCm,wallFootprint,panelInfo,boardLayout,validateSection,railGroups,accessoryCount,names,capNames,meshFixNames,gateTopFillInfo};if(typeof module==='object'&&module.exports)module.exports=api;else root.sqFenceMaterials=api;
})(globalThis);
