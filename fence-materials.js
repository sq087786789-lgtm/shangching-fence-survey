/* Shared physical quantities for the survey, studio and customer reports. */
(function(root){
'use strict';
// Width, thickness and clear gap are in cm. Wall height and width are stored in metres.
const boards={wave:{name:'烤漆浪板',width:11.5},wood:{name:'塑木板',width:7.2,thickness:1.1,stockCm:364},wood14:{name:'塑木板',width:14,thickness:2.5,stockCm:364}};
const woodPatterns={'1:1':[1,1],'2:1':[2,1],'1:2':[1,2],'2:2':[2,2]};
const flatRailPresets=[[20,40],[25,50],[30,60],[40,80]];
function isWoodPanel(e){return e?.panelType==='wood'||e?.panelType==='wood14';}
function postShapeOf(e){return e?.postShape==='square'?'square':'round';}
function railShapeOf(e){return e?.railShape==='flat'?'flat':e?.railShape==='square'?'square':'round';}
function railShapeName(e){const s=railShapeOf(e);return s==='flat'?'扁方管':s==='square'?'方管':'圓管';}
function railSizeLabel(e){const s=railShapeOf(e);if(s==='flat')return (e.railWidth??25)+'×'+(e.railHeight??50)+' mm';if(s==='square')return '□'+(e.railDia??'待確認')+' mm';return 'Ø'+(e.railDia??'待確認')+' mm';}
function postSizeLabel(e){return (postShapeOf(e)==='square'?'□':'Ø')+(e.postDia??'待確認')+' mm';}
function woodColorMode(e){return isWoodPanel(e)?(e.panelColor||'brown'):'';}
function woodPattern(e){return isWoodPanel(e)&&e.panelColor==='alternate'?(e.panelPattern||'1:1'):'1:1';}
function woodSlatColor(e,i){
 const mode=woodColorMode(e);
 if(mode==='gray')return 'gray';
 if(mode==='alternate'){const [b,g]=woodPatterns[woodPattern(e)];return (i%(b+g))<b?'brown':'gray';}
 return 'brown';
}
function woodColorLabel(e){
 const mode=woodColorMode(e);
 if(mode==='gray')return '類灰色';
 if(mode==='alternate'){const [b,g]=woodPatterns[woodPattern(e)];return '雙色穿插（'+b+' 棕 '+g+' 灰）';}
 return '';
}
function woodBayColorCounts(e,count){
 let brown=0,gray=0;
 for(let i=0;i<count;i++){if(woodSlatColor(e,i)==='gray')gray++;else brown++;}
 return {brown,gray};
}
function validateSection(e){
 if((e.spanMode===undefined)!==(e.cutProfile===undefined))throw Error('缺少柱距模式或管夾規格');
 if(e.spanMode!==undefined&&!['tail','equal','ends','stock'].includes(e.spanMode))throw Error('柱距排列設定不正確');
 if(e.spanMode==='stock')syncStockPitch(e);
 if(e.cutProfile!==undefined&&(typeof e.cutProfile!=='string'||!Object.hasOwn(cutProfiles,e.cutProfile)))throw Error('未知的管夾規格');
 if(e.panelType!==undefined&&e.panelType!==''&&(typeof e.panelType!=='string'||!Object.hasOwn(boards,e.panelType)))throw Error('柵欄板材不正確');
 if(e.panelColor!==undefined&&e.panelColor!==''&&(typeof e.panelColor!=='string'||!['brown','gray','alternate'].includes(e.panelColor)))throw Error('塑木板顏色選項不正確');
 if(e.panelPattern!==undefined&&e.panelPattern!==''&&(typeof e.panelPattern!=='string'||!Object.hasOwn(woodPatterns,e.panelPattern)))throw Error('塑木板穿插方式不正確');
 if(e.postShape!=null&&e.postShape!==''&&!['round','square'].includes(e.postShape))throw Error('立柱管形不正確');
 if(e.railShape!=null&&e.railShape!==''&&!['round','square','flat'].includes(e.railShape))throw Error('橫桿管形不正確');
 if(e.railWidth!=null&&(!Number.isFinite(e.railWidth)||e.railWidth<10||e.railWidth>200))throw Error('扁方管寬度請填 10 至 200 mm');
 if(e.railHeight!=null&&(!Number.isFinite(e.railHeight)||e.railHeight<10||e.railHeight>300))throw Error('扁方管高度請填 10 至 300 mm');
 const gate=e.style?e.style==='gate':e.type==='gate';
 if(gate&&e.wallHeight)throw Error('既有牆高只適用於圍籬');
 if(e.panelType&&(e.meshOnly||gate))throw Error('柵欄只適用於圍籬');
 if(e.panelGap!==undefined&&(!Number.isFinite(e.panelGap)||e.panelGap<0||e.panelGap>100))throw Error('板間淨距請填 0 至 100 cm');
 if(e.panelBottom!=null&&(!Number.isFinite(e.panelBottom)||e.panelBottom<0||e.panelBottom>6))throw Error('板底離地高度請填 0 至 600 cm');
 if(e.railBottom!=null&&(!Number.isFinite(e.railBottom)||e.railBottom<0||e.railBottom>10))throw Error('最下排橫桿高度請填 0 至 1000 cm');
 if(e.railTop!=null&&(!Number.isFinite(e.railTop)||e.railTop<0||e.railTop>10))throw Error('最上排橫桿高度請填 0 至 1000 cm');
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
function panelBottomOf(e){
 return e?.panelType&&Number.isFinite(e.panelBottom)&&e.panelBottom>0?e.panelBottom:0;
}
function panelTopOf(e){
 return panelBottomOf(e)+(e?.height??0);
}
function railLevels(e){
 if(!e||(e.meshOnly===true&&e.style!=='gate'&&e.type!=='gate'))return [];
 const n=e.railCount??2;if(n<=0)return [];
 const pBottom=panelBottomOf(e),custom=Boolean(e.panelType);
 const top=custom&&Number.isFinite(e.railTop)?e.railTop:pBottom+e.height-.025;
 if(n===1)return [top];
 const low=custom&&Number.isFinite(e.railBottom)?e.railBottom:pBottom+.18;
 const lo=Math.min(low,top),hi=Math.max(low,top);
 return Array.from({length:n},(_,i)=>lo+(hi-lo)*i/(n-1));
}
function railHeightSummary(e){
 if(!e?.panelType||e.meshOnly||e.existing||(e.railCount??2)===0)return '';
 if(e.railBottom==null&&e.railTop==null)return '';
 const ys=railLevels(e);if(!ys.length)return '';
 if(ys.length===1)return '離地 '+toCm(ys[0])+' cm';
 return '下 '+toCm(ys[0])+' cm～上 '+toCm(ys[ys.length-1])+' cm'+(ys.length>2?'（中間等分）':'');
}
function panelInfo(e){
 if(!e.panelType)return null;
 const board=boards[e.panelType],gap=e.panelGap??3,bottomCm=toCm(panelBottomOf(e));
 const color=woodColorMode(e),pattern=color==='alternate'?woodPattern(e):'',colorLabel=woodColorLabel(e);
 const size='寬 '+board.width+' cm'+(board.thickness?'、厚 '+board.thickness+' cm':'');
 return {...board,gap,bottomCm,color,pattern,colorLabel,size,label:board.name+'（'+size+'）'+(colorLabel?'／'+colorLabel:'')+'／間隙 '+gap+' cm'+(bottomCm>0?'／離地 '+bottomCm+' cm':'')};
}
// Centre whole boards in each clear span. No end cuts or wastage inferred.
function boardLayout(e,span){
 const spec=panelInfo(e),width=spec.width/100,pitch=(spec.width+spec.gap)/100;
 const clear=Math.max(0,span-e.postDia/1000),count=Math.max(0,Math.floor((clear-width+1e-9)/pitch)+1);
 return {count,width,pitch,start:(span-width-(count-1)*pitch)/2};
}
// Installed pieces use exactly the same spans and post clearance as the drawing.
const defaultKerfMm=3;
function validateKerf(mm=defaultKerfMm){
 if(!Number.isFinite(mm)||mm<0||mm>100||!Number.isInteger(mm*10))throw Error('鋸縫請填 0 到 100 mm，最多一位小數');
 return mm;
}
function boardRun(e,L=e.length,kerfMm=defaultKerfMm){
 if(!e.panelType||e.existing||e.meshOnly||(e.style||e.type)==='gate')return null;
 const {count:bays,groups}=bayPlan(e,L);
 const counts=groups.map(g=>boardLayout(e,g.span).count);
 const perBay=counts[0],endCount=groups[1]?.part==='tail'?counts[1]:perBay;
 const {name,stockCm,width:bWidth,thickness:bThick}=panelInfo(e),height=toCm(e.height),pieces=groups.reduce((n,g,i)=>n+counts[i]*g.qty,0);
 let colorCounts=null,colorMode='';
 if(isWoodPanel(e)){
  colorMode=woodColorMode(e);
  colorCounts={brown:0,gray:0};
  groups.forEach((g,i)=>{
   const c=woodBayColorCounts(e,counts[i]);
   colorCounts.brown+=c.brown*g.qty;
   colorCounts.gray+=c.gray*g.qty;
  });
 }
 const profileSize=isWoodPanel(e)?bWidth+'×'+bThick+' cm':'';
 const colorNote=colorMode==='alternate'?'（原木棕 '+colorCounts.brown+' 片、類灰色 '+colorCounts.gray+' 片）':colorMode==='gray'?'（類灰色）':'';
 const feet=stockCm?null:Math.ceil((height-1e-8)/30.3);
 const perStock=stockCm?Math.floor((stockCm+kerfMm/10+1e-8)/(height+kerfMm/10)):null;
 const detail=feet?feet+' 台尺／片，合計 '+feet*pieces+' 台尺':perStock?'364 cm 原板同高可裁 '+perStock+' 片':'超過 364 cm，需另訂長料';
 const bySpan=groups[0].part==='ends'?'兩端各 '+perBay+' 片，中間 '+groups[1].qty+' 跨 × '+counts[1]:null;
 const breakdown=bySpan??(perBay===endCount?bays+' 跨 × '+perBay:(bays-1)+' 跨 × '+perBay+' 片 ＋ 尾跨 '+endCount);
 const text=height+' cm 高，'+breakdown+' 片 ＝ '+pieces+' 片'+colorNote+'。'+(pieces?detail:'柱間淨寬不足，請確認');
 return {type:e.panelType,name,profileSize,height,bays,perBay,endCount,bySpan,pieces,perStock,feet,colorCounts,colorMode,text};
}
// Group equal cutting patterns instead of allocating one object per board.
// A full-length final piece needs no last cut. Integer units = 0.001 cm.
function planWood(groups,kerfMm){
 const stock=boards.wood.stockCm*1000,kerf=Math.round(kerfMm*100),bins=[];
 for(const {height,pieces} of groups){
  const size=Math.round(height*1000);
  if(!(size>0))throw Error('塑木板高度必須大於 0');
  if(size>stock)continue;
  let needed=pieces;
  // Longest cuts first. Pack the smallest suitable remainder first.
  bins.sort((a,b)=>a.left-b.left);
  function fill(bin){
   const n=Math.min(needed,Math.floor((bin.left+kerf)/(size+kerf)));
   if(!n)return;
   const qty=Math.min(bin.qty,Math.floor(needed/n));
   const cuts=[...bin.cuts,{height,n}],left=Math.max(0,bin.left-n*(size+kerf));
   if(qty===bin.qty)Object.assign(bin,{cuts,left});
   else{bin.qty-=qty;bins.push({qty,cuts,left});}
   needed-=qty*n;
  }
  for(const bin of bins.slice()){
   if(!needed)break;
   // A partial batch leaves identical uncut boards available for the remaining pieces.
   while(needed&&bin.left>=size)fill(bin);
  }
  while(needed){
   const capacity=Math.floor((stock+kerf)/(size+kerf));
   const bin={qty:Math.max(1,Math.floor(needed/capacity)),cuts:[],left:stock};
   bins.push(bin);fill(bin);
  }
 }
 return bins.map(({qty,cuts,left})=>({qty,cuts,offcutCm:left/1000}));
}
function boardOrder(s){
 const kerfMm=validateKerf(s.boardKerfMm),groups=new Map(),runs=[];
 for(const [i,e] of s.edges.entries()){
  if(!e.panelType||e.existing)continue;
  const run=boardRun(e,length(e,s),kerfMm);if(!run)continue;
  runs.push({...run,index:i+1});
  const key=run.type+'-'+run.height;
  if(!groups.has(key))groups.set(key,{type:run.type,height:run.height,pieces:0,feet:run.feet});
  groups.get(key).pieces+=run.pieces;
 }
 const sorted=Array.from(groups.values()).sort((a,b)=>b.height-a.height);
 const wave=sorted.filter(g=>g.type==='wave');
 const woodRuns=runs.filter(r=>r.type==='wood'||r.type==='wood14');
 const hasWood14=woodRuns.some(r=>r.type==='wood14');
 const woodMap=new Map();
 for(const r of woodRuns){if(!woodMap.has(r.height))woodMap.set(r.height,{type:'wood',height:r.height,pieces:0,feet:null});woodMap.get(r.height).pieces+=r.pieces;}
 const wood=Array.from(woodMap.values()).sort((a,b)=>b.height-a.height);
 const hasGray=!hasWood14&&woodRuns.some(r=>r.colorCounts?.gray>0);
 const wavePieces=wave.reduce((n,g)=>n+g.pieces,0),waveFeet=wave.reduce((n,g)=>n+g.feet*g.pieces,0);
 const woodPieces=wood.reduce((n,g)=>n+g.pieces,0),over=wood.filter(g=>g.height>boards.wood.stockCm&&g.pieces);
 let plan,stock,woodByColor=null,woodByProfile=null;
 const totals=[],details=[],warnings=[];
 if(wave.length){
  totals.push('烤漆浪板 '+wavePieces+' 片，共 '+waveFeet+' 台尺');
  details.push('烤漆浪板｜寬 11.5 cm，每片按 30.3 cm 進位至整台尺');
  for(const g of wave)details.push('高 '+g.height+' cm × '+g.pieces+' 片，'+g.feet+' 台尺／片，共 '+g.feet*g.pieces+' 台尺');
 }
 if(hasWood14){
  const colorNames={brown:'原木棕',gray:'類灰色'};
  woodByProfile={};plan=[];stock=0;
  const activeProfiles=['wood','wood14'].filter(pk=>woodRuns.some(r=>r.type===pk));
  for(const pk of activeProfiles){
   const pRuns=woodRuns.filter(r=>r.type===pk),bSpec=boards[pk],pTag=bSpec.width+'×'+bSpec.thickness+' cm';
   const pHasGray=pRuns.some(r=>r.colorCounts?.gray>0);
   const pColorMaps={brown:new Map(),gray:new Map()};
   for(const r of pRuns){
    if(!r.colorCounts)continue;
    for(const ck of ['brown','gray']){
     const qty=r.colorCounts[ck];if(!(qty>0))continue;
     if(!pColorMaps[ck].has(r.height))pColorMaps[ck].set(r.height,{type:pk,height:r.height,pieces:0,feet:null});
     pColorMaps[ck].get(r.height).pieces+=qty;
    }
   }
   let pPlan=[],pStock=0,pPieces=0,pOver=[],pByColor=null;
   if(!pHasGray){
    const pGroups=Array.from(pColorMaps.brown.values()).sort((a,b)=>b.height-a.height);
    pPlan=planWood(pGroups,kerfMm);pStock=pPlan.reduce((n,b)=>n+b.qty,0);
    pPieces=pGroups.reduce((n,g)=>n+g.pieces,0);pOver=pGroups.filter(g=>g.height>bSpec.stockCm&&g.pieces);
    totals.push('塑木板（'+pTag+'）成品 '+pPieces+' 片，364 cm 原板'+(pOver.length?'可裁部分':'')+'預計訂 '+pStock+' 片'+(pOver.length?'（另有超長料）':''));
    details.push('塑木板（'+pTag+'）｜寬 '+bSpec.width+' cm、厚 '+bSpec.thickness+' cm，鋸縫 '+kerfMm+' mm，跨段共用餘料');
    for(const g of pGroups)details.push('成品高 '+g.height+' cm × '+g.pieces+' 片');
    for(const b of pPlan)details.push('原板 '+b.qty+' 片，每片裁 '+b.cuts.map(ct=>ct.height+' cm × '+ct.n).join(' ＋ ')+'，餘 '+b.offcutCm+' cm');
    for(const g of pOver)warnings.push('塑木板（'+pTag+'）高 '+g.height+' cm × '+g.pieces+' 片超過 364 cm，須另訂長料，未計入原板數。');
   }else{
    pByColor={};
    for(const ck of ['brown','gray']){
     const cGroups=Array.from(pColorMaps[ck].values()).sort((a,b)=>b.height-a.height);
     const cPlan=planWood(cGroups,kerfMm),cStock=cPlan.reduce((n,b)=>n+b.qty,0);
     const cPieces=cGroups.reduce((n,g)=>n+g.pieces,0),cOver=cGroups.filter(g=>g.height>bSpec.stockCm&&g.pieces);
     pByColor[ck]={name:colorNames[ck],groups:cGroups,pieces:cPieces,stock:cStock,plan:cPlan,over:cOver};
     pPlan.push(...cPlan);pStock+=cStock;pPieces+=cPieces;pOver.push(...cOver);
    }
    const activeColors=['brown','gray'].map(k=>pByColor[k]).filter(c=>c.pieces>0);
    const pieceParts=activeColors.map(c=>c.name+' '+c.pieces+' 片').join('、');
    const stockParts=activeColors.filter(c=>c.stock>0).map(c=>c.name+' '+c.stock+' 片').join('、')||'0 片';
    totals.push('塑木板（'+pTag+'）成品 '+pPieces+' 片（'+pieceParts+'），364 cm 原板'+(pOver.length?'可裁部分':'')+'預計訂 '+pStock+' 片（'+stockParts+'）'+(pOver.length?'（另有超長料）':''));
    details.push('塑木板（'+pTag+'）｜寬 '+bSpec.width+' cm、厚 '+bSpec.thickness+' cm，鋸縫 '+kerfMm+' mm，各色分開排裁共用餘料（不混色裁切）');
    for(const c of activeColors){
     details.push('【'+pTag+' '+c.name+'】成品 '+c.pieces+' 片，364 cm 原板'+(c.over.length?'可裁部分':'')+' '+c.stock+' 片');
     for(const g of c.groups)details.push(c.name+' 成品高 '+g.height+' cm × '+g.pieces+' 片');
     for(const b of c.plan)details.push(c.name+' 原板 '+b.qty+' 片，每片裁 '+b.cuts.map(ct=>ct.height+' cm × '+ct.n).join(' ＋ ')+'，餘 '+b.offcutCm+' cm');
     for(const g of c.over)warnings.push('塑木板（'+pTag+'）'+c.name+' 高 '+g.height+' cm × '+g.pieces+' 片超過 364 cm，須另訂長料，未計入原板數。');
    }
   }
   woodByProfile[pk]={type:pk,tag:pTag,width:bSpec.width,thickness:bSpec.thickness,pieces:pPieces,stock:pStock,plan:pPlan,over:pOver,byColor:pByColor};
   plan.push(...pPlan);stock+=pStock;
  }
  if(activeProfiles.length===1&&woodByProfile.wood14?.byColor)woodByColor=woodByProfile.wood14.byColor;
 }else if(!hasGray){
  plan=planWood(wood,kerfMm);stock=plan.reduce((n,b)=>n+b.qty,0);
  if(wood.length){
   totals.push('塑木板成品 '+woodPieces+' 片，364 cm 原板'+(over.length?'可裁部分':'')+'預計訂 '+stock+' 片'+(over.length?'（另有超長料）':''));
   details.push('塑木板｜寬 7.2 cm、厚 1.1 cm，鋸縫 '+kerfMm+' mm，跨段共用餘料');
   for(const g of wood)details.push('成品高 '+g.height+' cm × '+g.pieces+' 片');
   for(const b of plan)details.push('原板 '+b.qty+' 片，每片裁 '+b.cuts.map(c=>c.height+' cm × '+c.n).join(' ＋ ')+'，餘 '+b.offcutCm+' cm');
   for(const g of over)warnings.push('高 '+g.height+' cm × '+g.pieces+' 片超過 364 cm，須另訂長料，未計入原板數。');
  }
 }else{
  const colorMaps={brown:new Map(),gray:new Map()};
  for(const r of woodRuns){
   if(!r.colorCounts)continue;
   for(const colorKey of ['brown','gray']){
    const qty=r.colorCounts[colorKey];
    if(!(qty>0))continue;
    if(!colorMaps[colorKey].has(r.height))colorMaps[colorKey].set(r.height,{type:'wood',height:r.height,pieces:0,feet:null});
    colorMaps[colorKey].get(r.height).pieces+=qty;
   }
  }
  const colorNames={brown:'原木棕',gray:'類灰色'};
  woodByColor={};plan=[];stock=0;
  for(const colorKey of ['brown','gray']){
   const cGroups=Array.from(colorMaps[colorKey].values()).sort((a,b)=>b.height-a.height);
   const cPlan=planWood(cGroups,kerfMm);
   const cStock=cPlan.reduce((n,b)=>n+b.qty,0);
   const cPieces=cGroups.reduce((n,g)=>n+g.pieces,0);
   const cOver=cGroups.filter(g=>g.height>boards.wood.stockCm&&g.pieces);
   woodByColor[colorKey]={name:colorNames[colorKey],groups:cGroups,pieces:cPieces,stock:cStock,plan:cPlan,over:cOver};
   plan.push(...cPlan);stock+=cStock;
  }
  const activeColors=['brown','gray'].map(k=>woodByColor[k]).filter(c=>c.pieces>0);
  const pieceParts=activeColors.map(c=>c.name+' '+c.pieces+' 片').join('、');
  const stockParts=activeColors.filter(c=>c.stock>0).map(c=>c.name+' '+c.stock+' 片').join('、')||'0 片';
  totals.push('塑木板成品 '+woodPieces+' 片（'+pieceParts+'），364 cm 原板'+(over.length?'可裁部分':'')+'預計訂 '+stock+' 片（'+stockParts+'）'+(over.length?'（另有超長料）':''));
  details.push('塑木板｜寬 7.2 cm、厚 1.1 cm，鋸縫 '+kerfMm+' mm，各色分開排裁共用餘料（不混色裁切）');
  for(const c of activeColors){
   details.push('【'+c.name+'】成品 '+c.pieces+' 片，364 cm 原板'+(c.over.length?'可裁部分':'')+' '+c.stock+' 片');
   for(const g of c.groups)details.push(c.name+' 成品高 '+g.height+' cm × '+g.pieces+' 片');
   for(const b of c.plan)details.push(c.name+' 原板 '+b.qty+' 片，每片裁 '+b.cuts.map(ct=>ct.height+' cm × '+ct.n).join(' ＋ ')+'，餘 '+b.offcutCm+' cm');
   for(const g of c.over)warnings.push(c.name+' 高 '+g.height+' cm × '+g.pieces+' 片超過 364 cm，須另訂長料，未計入原板數。');
  }
 }
 for(const r of runs)if(!r.pieces)warnings.push('第 '+r.index+' 段柱間淨寬不足，請確認排板。');
 if(runs.length)details.push('按每跨扣柱徑後的淨寬排整片，未加備料或修邊損耗。');
 return {kerfMm,runs,wave,wood,wavePieces,waveFeet,woodPieces,stock,plan,woodByColor,woodByProfile,totals,details,warnings};
}
function boardOrderRows(order){
 if(!order.runs.length)return [];
 const woodRows=order.woodByProfile
  ?Object.values(order.woodByProfile).map(p=>['塑木板 '+p.tag+'（364 cm，鋸縫 '+order.kerfMm+' mm）',p.pieces,p.stock,''])
  :(order.wood.length?[['塑木板（364 cm，鋸縫 '+order.kerfMm+' mm）',order.woodPieces,order.stock,'']]:[]);
 const runLabel=r=>r.type==='wood14'?'塑木板（14×2.5）':r.type==='wood'&&order.woodByProfile?.wood14?'塑木板（7.2×1.1）':r.name;
 return [[],['柵欄訂料試算','成品片數','原板片數','合計台尺'],
  ...(order.wave.length?[['烤漆浪板（寬 11.5 cm）',order.wavePieces,'',order.waveFeet]]:[]),
  ...woodRows,
  ...order.warnings.map(t=>[t]),['段落','板材','成品高 cm','跨數','每跨片數','成品片數','每片台尺','合計台尺'],
  ...order.runs.map(r=>[r.index,runLabel(r),r.height,r.bays,r.bySpan??(r.perBay===r.endCount?r.perBay:r.perBay+"，尾跨 "+r.endCount),r.pieces,r.feet??'',r.feet?r.feet*r.pieces:'']),
  ...order.details.map(t=>[t])];
}
function boardOrderText(order){
 return [...order.warnings,...order.details,'逐段用量',...order.runs.map(r=>'第 '+r.index+' 段 '+r.name+'｜'+r.text)].join('\n');
}
const names={through:'橫通管夾',tail:'尾管夾',ring:'環帽',link:'結合片',corner:'轉角配件',band:'束夾',rubberCap:'橡膠管帽',galvanizedCap:'鍍鋅管帽',stainlessCap:'不鏽鋼管帽'};
const meshFixNames={wire:'白鐵線固定',band:'束夾固定',plate:'白鐵片固定'};
const capKeys={rubber:'rubberCap',galvanized:'galvanizedCap',stainless:'stainlessCap',ring:'ring'};
const capNames=Object.fromEntries(Object.entries(capKeys).map(([type,key])=>[type,names[key]]));
const bandKeyPattern=/^band_(?:(?:post|rail)_)?(u|\d+(?:p\d+)?)(?:_sq)?$/;
// 其他配件分尺寸的增減鍵，例如 through_p60p5r48p6（立柱 60.5、橫桿 48.6）；只有同一種配件用到兩種以上尺寸才需要。
const fitKeyPattern=/^(through|tail|ring|link|corner|rubberCap|galvanizedCap|stainlessCap)_(?:p(u|\d+(?:p\d+)?)(sq)?)?(?:r(u|\d+(?:p\d+)?))?$/;
const fitSize=v=>Number.isFinite(v)&&v>0?Number(Number(v).toFixed(2)):null;
function fitSpec(type,post,rail){
 const token=v=>v===null?'u':String(v).replace('.','p'),text=v=>v===null?'待確認':v+' mm';
 const p=post&&{dia:fitSize(post.dia),sq:post.shape==='square'},r=rail&&{dia:fitSize(rail.dia)};
 return {type,key:type+'_'+(p?'p'+token(p.dia)+(p.sq?'sq':''):'')+(r?'r'+token(r.dia):''),
  post:p?(p.dia===null?'':p.sq?'□':'Ø')+text(p.dia):'',rail:r?(r.dia===null?'':'Ø')+text(r.dia):'',sort:[p?.dia??0,r?.dia??0]};
}
function parseFitKey(key){
 const m=fitKeyPattern.exec(key);if(!m||!m[2]&&!m[4])return null;
 const dia=v=>v==='u'?null:Number(v.replace('p','.'));
 return fitSpec(m[1],m[2]&&{dia:dia(m[2]),shape:m[3]?'square':'round'},m[4]&&{dia:dia(m[4])});
}
function isAdjustmentKey(key){return Object.hasOwn(names,key)||bandKeyPattern.test(key)||parseFitKey(key)!==null;}
function bandSpec(diaOrRole,dia,shape='round'){
 const hasRole=diaOrRole==='post'||diaOrRole==='rail';
 const rawDia=hasRole?dia:diaOrRole,rawShape=hasRole?shape:(dia??'round');
 const validDia=Number.isFinite(rawDia)&&rawDia>0?Number(Number(rawDia).toFixed(2)):null;
 const sq=rawShape==='square';
 const diaKey=validDia==null?'u':String(validDia).replaceAll('.','p');
 const key='band_'+diaKey+(sq?'_sq':'');
 const spec=validDia==null?'待確認':(sq?'□':'Ø')+validDia+' mm';
 return {key,parentKey:'band',dia:validDia,shape:sq?'square':'round',spec,name:'束夾（'+spec+'）'};
}
function parseBandKey(key){
 const m=bandKeyPattern.exec(key);if(!m)return null;
 const dia=m[1]==='u'?null:Number(m[1].replace('p','.')),shape=key.endsWith('_sq')?'square':'round';
 return bandSpec(dia,shape);
}
function sortBandItems(list){
 return list.slice().sort((a,b)=>{
  if(a.dia!==b.dia){if(a.dia==null)return 1;if(b.dia==null)return -1;return a.dia-b.dia;}
  if(a.shape!==b.shape)return a.shape==='round'?-1:1;
  return 0;
 });
}
// Store geometry in metres and convert only at the display boundary.
const toCm=metres=>Number((metres*100).toFixed(3));
const ringTop=e=>(e.postCap||e.topFix)==='ring';
const length=(e,s)=>Math.hypot(s.nodes[e.b].x-s.nodes[e.a].x,s.nodes[e.b].z-s.nodes[e.a].z);
const spans=(L,p)=>Math.max(1,Math.ceil((L-1e-8)/p));
// Missing spanMode means a pre-existing equal-spacing case. Never derive post count from cut stock.
const cutProfiles=Object.freeze({
 'through170':Object.freeze({name:'橫通管夾 170 mm',plate:170,stop:92,gap:4,drawing:'through170.html'})
});
// 橫桿頂到夾具螺絲為止，離柱心多遠看立柱粗細。實際量過的寫在這裡（立柱外徑 mm：柱心到管端 mm）。
// 60.5 立柱的橫通管夾：兩側螺絲外緣 92 mm，每端 46＋留縫 4。
const clampMeasured=Object.freeze({'60.5':50});
function clampSpec(e){
 const dia=Number(e.postDia),measured=Object.hasOwn(clampMeasured,String(dia));
 // 沒量過的：較細的立柱沿用 50（只會多留一點縫）；較粗的用同樣的螺絲位置往外推，否則管子放不進去。
 const mm=measured?clampMeasured[String(dia)]:dia>60.5?Math.ceil(dia/2+19.75):50;
 return {end:mm/1000,measured};
}
const clampEndOf=e=>e.spanMode==='stock'&&e.clampEnd!==undefined?e.clampEnd:clampSpec(e).end;
// 管子不裁切：柱心距＝管長＋兩端夾具各多出的長度。spacing 只由這裡算，跨數、支數和柱位都照舊用它。
function syncStockPitch(e){
 if(e.clampEnd!==undefined&&(!Number.isFinite(e.clampEnd)||e.clampEnd<0||e.clampEnd>.3))throw Error('夾具每端加長請填 0 至 30 cm');
 const pitch=stock(e)+2*clampEndOf(e);
 if(!(stock(e)>=.5&&pitch<=6))throw Error('管長最少 0.5 m，加上夾具不能超過 6 m');
 e.spacing=Number(pitch.toFixed(6));
}
function clearBayOption(e){
 if(e.spanMode==='stock')e.spacing=stock(e);
 delete e.spanMode;delete e.cutProfile;delete e.clampEnd;
}
function bayPlan(e,L=e.length){
 const gate=(e.style||e.type)==='gate',count=gate?1:spans(L,e.spacing);
 const mode=gate||e.meshOnly||e.existing?null:e.spanMode;
 // Keep the same number of bays. Share one full pitch plus the remainder between the two ends.
 const ends=mode==='ends'&&count>=2,full=mode==='stock',tail=(mode==='tail'||full)&&count>=2;
 const first=ends?(L-(count-2)*e.spacing)/2:tail?e.spacing:L/count;
 const last=tail?L-first*(count-1):first;
 const at=i=>i===count?L:ends&&i>0?first+(i-1)*e.spacing:first*i;
 const ratio=i=>ends||tail?at(i)/L:i/count;
 const split=ends?count>2&&Math.abs(first-e.spacing)>1e-8:Math.abs(first-last)>1e-8;
 const groups=!split?[{span:first,qty:count}]:ends?
  [{span:first,qty:2,part:'ends'},{span:e.spacing,qty:count-2,part:'middle'}]:
  [{span:first,qty:count-1},{span:last,qty:1,part:'tail'}];
 const bayCm=metres=>Number((metres*100).toFixed(2));
 // 最後一跨比別跨短時，管子要裁成多長。沒有橫桿就不提管子。
 const tailPipe=full&&active(e)&&last<e.spacing-1e-6?last-2*clampEndOf(e):null;
 const pipeText=tailPipe>0?'（管子剩 '+bayCm(tailPipe)+' cm）':'';
 const label=full?split?'每跨 '+bayCm(first)+' cm × '+(count-1)+' 跨，最後一跨 '+bayCm(last)+' cm'+pipeText:
  '每跨 '+bayCm(first)+' cm × '+count+' 跨'+pipeText:mode!=='ends'?'':split?'兩端各 '+bayCm(first)+' cm，中間 '+bayCm(e.spacing)+' cm × '+(count-2)+' 跨':bayCm(first)+' cm × '+count+' 跨';
 return {count,first,last,at,ratio,groups,label,tailPipe};
}
function cutSizes(e,L=e.length){
 if(!e.cutProfile||!clampActive(e)||(e.style||e.type)==='gate'||(ringTop(e)&&e.railCount===1))return [];
 const {groups}=bayPlan(e,L),take=2000*clampEndOf(e);
 return groups.map(({span,qty,part})=>{
  const pitch=Math.round(span*10000)/10,cut=Math.round((pitch-take)*10)/10;
  return {pitch,qty,tail:part==='tail',cut,part};
 });
}
function bayControls(e,L=e.length){
 if((e.style||e.type)==='gate'||e.meshOnly||e.existing)return '';
 const check=(key,label,mode)=>'<label><input type="checkbox" data-key="'+key+'" '+(e.spanMode===mode?'checked':'')+'>'+label+'</label>';
 const options='<div class="baySettings"><div class="modeLine">'+
  check('tailMode','只調尾跨','tail')+check('equalMode','每跨均分','equal')+check('endsMode','兩端均分','ends')+check('stockMode','管子不裁切','stock')+'</div>';
 const {count,first,last,label,tailPipe}=bayPlan(e,L);
 if(!e.spanMode)return options+'<div class="bayInfo">目前平均排：每跨 '+toCm(Number(first.toFixed(4)))+' cm × '+count+' 跨</div></div>';
 if(e.spanMode==='stock'){
  const input=(key,text,value,min,max,step)=>'<label>'+text+'<input type="number" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
  const short=tailPipe!==null&&(tailPipe<=0||last<.17),clamp=clampSpec(e);
  return options+'<div class="stockLine">'+input('stockPipe','管長 m',stock(e),.5,6,'any')+input('clampEnd','夾具每端加 cm',toCm(clampEndOf(e)),0,30,.1)+'</div>'+
  '<small>'+(e.clampEnd!==undefined?'自己填的尺寸，清空會恢復 '+toCm(clamp.end)+' cm':clamp.measured?postSizeLabel(e)+' 立柱：橫通管夾實際量過':postSizeLabel(e)+' 立柱的夾具還沒量，先用 '+toCm(clamp.end)+' cm，量到可直接改')+'</small>'+
  '<div class="bayInfo"><b>'+label+'</b><br>共 '+count+' 跨，含首尾共 '+(count+1)+' 柱</div>'+
  (short?'<strong class="cutWarning">最後一跨太短，放不下夾具和管子，請改這段長度或管長</strong>':
   active(e)&&tailPipe===null?'<div class="bayInfo">每支管子都不用裁</div>':'')+'</div>';
 }
 const mm=v=>Number((v*1000).toFixed(1)).toLocaleString('en-US')+' mm';
 const split=Math.abs(last-first)>1e-8;
 const info=label|| (split?mm(first)+' × '+(count-1)+' 跨 ＋ 尾跨 '+mm(last):mm(first)+' × '+count+' 跨');
 const spec=cutProfiles[e.cutProfile],end=Math.round(clampEndOf(e)*1000),drawn=end===spec.stop/2+spec.gap;
 const choices=[2,3].map(v=>'<button type="button" data-pitch="'+v+'" aria-pressed="'+(e.spacing===v)+'">'+v+' m</button>').join('');
 const cuts=cutSizes(e,L).map(({pitch,cut,tail,part})=>{
  const name=tail?'尾跨':part==='ends'?'兩端':part==='middle'?'中間':'橫管';
  if(cut<=0||pitch<spec.plate)return '<strong class="cutWarning">'+name+'太短，請改柱距或勾選均分</strong>';
  const warn=cut>stock(e)*1000+1e-6?'<small class="cutWarning">原管長度不足</small>':'';
  const text=name+'試切 '+cut.toLocaleString('en-US')+' mm';
  return (drawn?'<a href="'+spec.drawing+'?mm='+pitch+'" target="_blank" rel="noopener">'+text+' <span>看圖 ↗</span></a>':'<span>'+text+'</span>')+warn;
 }).join('');
 return options+'<div class="pitchLine">柱心距 '+choices+'</div>'+
 (label?'<div class="bayInfo"><b>'+info+'</b><br>共 '+count+' 跨，含首尾共 '+(count+1)+' 柱</div><small>從本段兩端的柱心起算。遇到門，從門柱中心往圍籬量，不含門寬。</small>':
 '<div class="bayInfo">'+info+' · 含兩端 '+(count+1)+' 柱</div>')+
 (cuts?'<div class="cutSizes"><b>'+(drawn?spec.name:'橫通管夾（'+postSizeLabel(e)+' 立柱，尚未實量）')+'</b>'+cuts+'<small>兩端各扣 '+end+' mm。尾夾、轉角另量。</small></div>':'')+'</div>';
}
function setBayOption(e,key,on){
 if(key==='stockPipe'||key==='clampEnd'){
  if(e.spanMode!=='stock')return;
  if(key==='stockPipe')e.railLength=on===''?NaN:Number(on);
  else{
   const value=Number((Number(on)/100).toFixed(5));
   if(on===''||value===clampSpec(e).end)delete e.clampEnd;else e.clampEnd=value;
  }
  syncStockPitch(e);return;
 }
 if(!['tailMode','equalMode','endsMode','stockMode'].includes(key))return;
 clearBayOption(e);
 if(!on)return;
 if(key==='stockMode'){
  // 原本填的柱距就當管長；已經自己加過夾具的（例如 2.1）還原成 2。
  const whole=Math.round(e.spacing*2)/2;
  e.railLength=Math.abs(e.spacing-whole)<=.15?whole:e.spacing;
  e.spanMode='stock';e.cutProfile='through170';
  syncStockPitch(e);return;
 }
 e.spanMode=key==='tailMode'?'tail':key==='endsMode'?'ends':'equal';
 e.cutProfile='through170';
}
const stock=e=>e.railLength??3;
const active=e=>e.style!=='gate'&&!e.meshOnly&&!e.existing&&(e.railCount??2)>0;
const clampActive=e=>active(e)&&!e.panelType&&railShapeOf(e)==='round';
const levels=railLevels;
const postBandCount=height=>Math.ceil((height??1.8)*2-1e-8);
function railGroups(s,specs=s.edges){
 const groups=new Map();
 const addRail=(spec,qty,installedLength)=>{
  const pipe=stock(spec),dia=spec.railDia??null,wall=spec.railThickness??null,shape=railShapeOf(spec);
  const material=spec.railMaterial,materialLabel=({zinc:'亞管',galv:'鍍鋅管',steel:'不鏽鋼'})[material];
  const wallText=(wall==null?'厚度待確認':'厚'+wall+'mm')+(materialLabel?' '+materialLabel:wall===1.4?' 亞管':wall===1.8?' 鍍鋅管':'');
  let rateKey,name;
  if(shape==='flat'){
   const w=spec.railWidth??25,h=spec.railHeight??50;
   rateKey='railPiece_flat_'+[pipe,w,h,wall??'u'].map(v=>String(v).replaceAll('.','p')).join('_')+(materialLabel?'_'+material:'');
   name='橫桿（管長 '+pipe+'m）／扁方管 '+w+'×'+h+'mm／'+wallText;
  }else if(shape==='square'){
   rateKey='railPiece_sq_'+[pipe,dia??'u',wall??'u'].map(v=>String(v).replaceAll('.','p')).join('_')+(materialLabel?'_'+material:'');
   name='橫桿（管長 '+pipe+'m）／方管 □'+(dia??'待確認')+'mm／'+wallText;
  }else{
   rateKey='railPiece_'+[pipe,dia??'u',wall??'u'].map(v=>String(v).replaceAll('.','p')).join('_')+(materialLabel?'_'+material:'');
   name='橫桿（管長 '+pipe+'m）／Ø'+(dia??'待確認')+'mm／'+wallText;
  }
  if(!groups.has(rateKey))groups.set(rateKey,{rateKey,length:pipe,dia,thickness:wall,shape,name,qty:0,installedLength:0});
  const group=groups.get(rateKey);group.qty+=qty;group.installedLength+=installedLength;
 };
 s.edges.forEach((e,i)=>{
  if(active(e)){
   const spec=specs[i]||e,L=length(e,s),rows=e.railCount??2;
   addRail(spec,spans(L,e.spacing)*rows,L*rows);
   return;
  }
  if(!e.existing&&(e.style||e.type)==='gate'){
   const fill=gateTopFillInfo(s,e),topRails=gateTopFillRails(fill);
   if(!topRails.length)return;
   const refIdx=fill.ref?s.edges.indexOf(fill.ref):-1;
   const spec=(refIdx>=0?specs[refIdx]:null)||fill.ref||specs[i]||e;
   const netSpan=Math.max(.05,length(e,s)-(e.postDia??89.1)/1000);
   addRail(spec,topRails.length,netSpan*topRails.length);
  }
 });
 return [...groups.values()];
}
// 每支柱子的外徑：門柱優先，其他共柱取較粗的。
function postSpecsOf(s,key){
 const postSpecs=new Map();
 for(const e of s.edges){
  if(e.existing||e.meshOnly&&e.style!=='gate')continue;
  const a=s.nodes[e.a],b=s.nodes[e.b],L=length(e,s),{count:n,ratio}=bayPlan(e,L);
  const isGate=(e.style||e.type)==='gate',shape=isGate?(e.postShape??'round'):'round',dia=Number.isFinite(e.postDia)&&e.postDia>0?e.postDia:null;
  for(let j=0;j<=n;j++){
   const k=key({x:a.x+(b.x-a.x)*ratio(j),z:a.z+(b.z-a.z)*ratio(j)},e);
   const prev=postSpecs.get(k);
   if(!prev){postSpecs.set(k,{dia,shape,isGate});}
   else{
    const nextShape=isGate?shape:prev.isGate?prev.shape:shape;
    const nextDia=dia!=null&&prev.dia!=null?Math.max(prev.dia,dia):(dia??prev.dia);
    postSpecs.set(k,{dia:nextDia,shape:nextShape,isGate:prev.isGate||isGate});
   }
  }
 }
 return postSpecs;
}
function meshFittings(s,key,auto,postSpecs,addFit){
 const bandBuckets=new Map(),previewSpecs=new Map();
 const addBucket=(map,info,qty,role)=>{const cur=map.get(info.key);if(cur){cur.automatic+=qty;if(role==='post')cur.postAuto+=qty;else if(role==='rail')cur.railAuto+=qty;}else map.set(info.key,{...info,automatic:qty,postAuto:role==='post'?qty:0,railAuto:role==='rail'?qty:0});};
 for(const e of s.edges){
  if(e.existing||e.meshOnly)continue;
  if((e.style||e.type)==='gate'){
   const fill=gateTopFillInfo(s,e);
   if(fill?.ref&&!fill.ref.panelType){
    for(const p of [s.nodes[e.a],s.nodes[e.b]]){
     const k=key(p,e),ps=postSpecs.get(k)||{dia:e.postDia,shape:e.postShape??'round'};
     const info=bandSpec('post',ps.dia,ps.shape);
     if(!previewSpecs.has(info.key))previewSpecs.set(info.key,info);
    }
    const info=bandSpec('rail',fill.ref.railDia??null,fill.ref.railShape??'round');
    if(!previewSpecs.has(info.key))previewSpecs.set(info.key,info);
   }
   continue;
  }
  if(e.panelType)continue;
  const a=s.nodes[e.a],b=s.nodes[e.b],L=length(e,s),{count:n,ratio}=bayPlan(e,L);
  for(let j=0;j<=n;j++){
   const k=key({x:a.x+(b.x-a.x)*ratio(j),z:a.z+(b.z-a.z)*ratio(j)},e);
   const ps=postSpecs.get(k)||{dia:e.postDia,shape:'round'};
   const info=bandSpec('post',ps.dia,ps.shape);
   if(!previewSpecs.has(info.key))previewSpecs.set(info.key,info);
  }
  if((e.railCount??2)>0){
   const info=bandSpec('rail',e.railDia??null,e.railShape??'round');
   if(!previewSpecs.has(info.key))previewSpecs.set(info.key,info);
  }
 }
 const hasGateFillBand=s.edges.some(e=>!e.existing&&(e.style||e.type)==='gate'&&(()=>{const fill=gateTopFillInfo(s,e);return Boolean(fill?.ref&&!fill.ref.panelType&&fill.ref.meshFix==='band');})());
 if(!hasGateFillBand&&!s.edges.some(e=>!e.existing&&!e.meshOnly&&e.style!=='gate'&&((e.postCap&&(!e.panelType||e.postCap!=='ring'))||(!e.panelType&&e.meshFix==='band')||(clampActive(e)&&ringTop(e)))))return {bandBuckets,previewSpecs};
 const capPosts=new Map(),bandPosts=new Map(),existingPosts=new Set();
 for(const e of s.edges){
  const a=s.nodes[e.a],b=s.nodes[e.b],L=length(e,s),{count:n,ratio,groups}=bayPlan(e,L);
  if(!e.existing&&!e.meshOnly&&(e.style||e.type)==='gate'){
   const fill=gateTopFillInfo(s,e);
   if(fill?.ref&&!fill.ref.panelType&&fill.ref.meshFix==='band'){
    const fillBands=postBandCount(fill.fillHeight);
    for(const p of [a,b]){
     const k=key(p,e),ps=postSpecs.get(k)||{dia:e.postDia,shape:e.postShape??'round'};
     const prev=bandPosts.get(k);
     bandPosts.set(k,{count:Math.max(prev?.count||0,fillBands),dia:ps.dia,shape:ps.shape});
    }
    const topRails=gateTopFillRails(fill),netSpan=Math.max(.05,L-(e.postDia??89.1)/1000);
    const railBands=topRails.length*Math.ceil(netSpan-1e-8);
    if(railBands>0){
     auto.band+=railBands;
     addBucket(bandBuckets,bandSpec(fill.ref.railDia??null,fill.ref.railShape??'round'),railBands,'rail');
    }
   }
   continue;
  }
  if(!e.existing&&!e.meshOnly&&!((e.postCap&&(!e.panelType||e.postCap!=='ring'))||(!e.panelType&&e.meshFix==='band')||(clampActive(e)&&ringTop(e))))continue;
  for(let j=0;j<=n;j++){
   const k=key({x:a.x+(b.x-a.x)*ratio(j),z:a.z+(b.z-a.z)*ratio(j)},e);
   if(e.existing||e.meshOnly){existingPosts.add(k);continue;}
   const cap=e.panelType?(e.postCap&&e.postCap!=='ring'?e.postCap:''):(e.postCap||(clampActive(e)&&ringTop(e)?'ring':''));
   if(cap&&(cap==='ring'||!capPosts.has(k)))capPosts.set(k,{cap,rail:cap==='ring'&&active(e)?{dia:e.railDia}:null});
   if(!e.panelType&&e.meshFix==='band'){
    const ps=postSpecs.get(k)||{dia:e.postDia,shape:'round'};
    const prev=bandPosts.get(k);
    const count=Math.max(prev?.count||0,postBandCount(e.height));
    bandPosts.set(k,{count,dia:ps.dia,shape:ps.shape});
   }
  }
  if(!e.panelType&&e.meshFix==='band'){
   const railBands=(e.railCount??2)*groups.reduce((sum,g)=>sum+g.qty*Math.ceil(g.span-1e-8),0);
   if(railBands>0){
    auto.band+=railBands;
    addBucket(bandBuckets,bandSpec(e.railDia??null,e.railShape??'round'),railBands,'rail');
   }
  }
 }
 auto.ring=0;
 for(const [k,{cap,rail}] of capPosts){
  if(existingPosts.has(k))continue;
  auto[capKeys[cap]]++;addFit(capKeys[cap],postSpecs.get(k),rail);
 }
 for(const p of bandPosts.values()){
  auto.band+=p.count;
  addBucket(bandBuckets,bandSpec(p.dia,p.shape),p.count,'post');
 }
 return {bandBuckets,previewSpecs};
}
function accessoryCount(s){
 const edges=s.edges.filter(clampActive),topFillEdges=[],points=new Map(),endpoints=[],adj=new Map();
 for(const e of s.edges){
  if(e.existing||(e.style||e.type)!=='gate')continue;
  const fill=gateTopFillInfo(s,e),ys=gateTopFillRails(fill);
  if(ys.length)topFillEdges.push({e,fill,ys});
 }
 for(const e of s.edges)if(!e.existing&&!e.meshOnly)for(const i of [e.a,e.b]){const p=s.nodes[i];if(!endpoints.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9))endpoints.push(p)}
 const key=(p,e)=>{const q=endpoints.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9)||p;return q.x.toFixed(4)+','+q.z.toFixed(4)+'@'+(e.wallHeight||0)};
 function add(p,q,e,j,extra={}){const k=key(p,e);if(!points.has(k))points.set(k,{p,arms:[]});const L=Math.hypot(q.x-p.x,q.z-p.z);if(L<1e-9)return;points.get(k).arms.push({x:(q.x-p.x)/L,z:(q.z-p.z)/L,e,j,...extra})}
 edges.forEach((e,j)=>{const a=s.nodes[e.a],b=s.nodes[e.b],{count:n,ratio}=bayPlan(e,length(e,s));add(a,b,e,j);add(b,a,e,j);for(let i=1;i<n;i++){const p={x:a.x+(b.x-a.x)*ratio(i),z:a.z+(b.z-a.z)*ratio(i)};add(p,a,e,j);add(p,b,e,j)}for(const p of [a,b]){const k=key(p,e);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(j)}});
 for(const {e,ys,fill} of topFillEdges){const a=s.nodes[e.a],b=s.nodes[e.b];const rail={dia:fill.ref?.railDia};add(a,b,e,-1,{heights:ys,isGateTopFill:true,rail});add(b,a,e,-1,{heights:ys,isGateTopFill:true,rail});}
 const opposite=(a,b)=>Math.abs(a.x*b.x+a.z*b.z+1)<1e-6;
 const kind=arms=>arms.length===1?'end':arms.length===2?(opposite(arms[0],arms[1])?'middle':'corner'):'junction';
 const auto=Object.fromEntries(Object.keys(names).map(k=>[k,0]));let middle=0,ends=0,corners=0,junctionArms=0;
 const postSpecs=postSpecsOf(s,key),fits=new Map();
 const addFit=(type,post,rail,qty=1)=>{if(!qty)return;const spec=fitSpec(type,post,rail);if(!fits.has(spec.key))fits.set(spec.key,{...spec,automatic:0});fits.get(spec.key).automatic+=qty;};
 const armRail=a=>a.rail||{dia:a.e.railDia},thickest=arms=>arms.map(armRail).reduce((m,r)=>(r.dia||0)>(m.dia||0)?r:m);
 for(const [k0,p] of points){
  const post=postSpecs.get(k0)||{dia:null};
  const k=kind(p.arms);if(k==='middle')middle++;else if(k==='end')ends++;else if(k==='corner')corners++;else junctionArms+=p.arms.length;
  if(p.arms.some(a=>!a.isGateTopFill&&ringTop(a.e)))auto.ring++;
  const rows=new Map();for(const arm of p.arms){const heights=arm.heights||levels(arm.e);heights.forEach((y,i)=>{const id=y.toFixed(5);if(!rows.has(id))rows.set(id,[]);rows.get(id).push({...arm,ring:!arm.isGateTopFill&&ringTop(arm.e)&&i===heights.length-1})})}
  for(const arms of rows.values()){const type=kind(arms);if(type==='middle'){if(!arms.some(a=>a.ring)){auto.through++;addFit('through',post,thickest(arms));}}else if(type==='corner'){auto.corner++;addFit('corner',post,thickest(arms));}else for(const arm of arms){auto.tail++;addFit('tail',post,armRail(arm));}}
 }
 // Each span is one installed rail. A straight shared top joint needs a link too.
 const visited=new Set(),runs=[];edges.forEach((edge,j)=>{
  if(!ringTop(edge)||visited.has(j))return;const queue=[j];let meters=0,pieces=0;
  while(queue.length){const i=queue.pop();if(visited.has(i))continue;visited.add(i);const e=edges[i];meters+=length(e,s);pieces+=spans(length(e,s),e.spacing);for(const p of [s.nodes[e.a],s.nodes[e.b]]){const k=key(p,e),node=points.get(k);if(kind(node.arms)!=='middle')continue;for(const next of adj.get(k)||[])if(!visited.has(next)&&ringTop(edges[next])&&Boolean(edges[next].postCap)===Boolean(edge.postCap)&&Math.abs(edges[next].height-e.height)<1e-5)queue.push(next)}}
  const links=edge.postCap==='ring'?Math.ceil((meters-1e-8)/6):Math.max(0,pieces-1);runs.push(meters);auto.link+=links;addFit('link',null,{dia:edge.railDia},links);
 });
 const {bandBuckets,previewSpecs}=meshFittings(s,key,auto,postSpecs,addFit);
 const adjustment=s.accessoryAdjustments||{};
 const mergedBands=new Map(bandBuckets),specAdjust=new Map(),specLegacyKeys=new Map();
 for(const [k,v] of Object.entries(adjustment)){
  if(!bandKeyPattern.test(k)||!v)continue;
  const parsed=parseBandKey(k);if(!parsed)continue;
  specAdjust.set(parsed.key,(specAdjust.get(parsed.key)||0)+v);
  if(k!==parsed.key){if(!specLegacyKeys.has(parsed.key))specLegacyKeys.set(parsed.key,[]);specLegacyKeys.get(parsed.key).push(k);}
  if(!mergedBands.has(parsed.key))mergedBands.set(parsed.key,{...parsed,automatic:0,postAuto:0,railAuto:0});
 }
 const bandItems=sortBandItems([...mergedBands.values()]).map(info=>{
  const adj=specAdjust.get(info.key)||0;
  return {...info,unit:'個',adjustment:adj,legacyKeys:specLegacyKeys.get(info.key)||[],total:Math.max(0,info.automatic+adj)};
 });
 const legacyBandAdj=adjustment.band||0;
 const specBandAdj=bandItems.reduce((n,i)=>n+i.adjustment,0);
 const specBandTotal=bandItems.reduce((n,i)=>n+i.total,0);
 // 增減表的每一列＝一種配件的一種尺寸。只有一種尺寸時沿用原本不分尺寸的增減鍵，舊案不用轉換。
 for(const [k,v] of Object.entries(adjustment)){const spec=v?parseFitKey(k):null;if(spec&&!fits.has(k))fits.set(k,{...spec,automatic:0});}
 const fittingRows=Object.entries(names).filter(([key])=>key!=='band').flatMap(([key,name])=>{
  const unit=key==='corner'?'組':key==='link'?'片':'個',base=adjustment[key]||0;
  const row=(spec,automatic,adj,adjustKey,clearKeys=[])=>({key,name,unit,post:spec?.post||'',rail:spec?.rail||'',automatic,adjustment:adj,adjustKey,clearKeys,total:Math.max(0,automatic+adj)});
  const specs=[...fits.values()].filter(f=>f.type===key).sort((a,b)=>a.sort[0]-b.sort[0]||a.sort[1]-b.sort[1]);
  if(specs.length<2)return [row(specs[0],auto[key],base+(adjustment[specs[0]?.key]||0),key,specs.map(f=>f.key))];
  const rows=specs.map(f=>row(f,f.automatic,adjustment[f.key]||0,f.key));
  if(base)rows.push({...row(null,0,base,key),total:base,unsized:true});
  return rows;
 });
 const items=Object.entries(names).map(([key,name])=>{
  if(key==='band')return {key,name,unit:'個',automatic:auto.band,adjustment:specBandAdj+legacyBandAdj,total:Math.max(0,specBandTotal+legacyBandAdj)};
  const rows=fittingRows.filter(r=>r.key===key);
  return {key,name,unit:rows[0].unit,automatic:auto[key],adjustment:rows.reduce((n,r)=>n+r.adjustment,0),total:Math.max(0,rows.reduce((n,r)=>n+r.total,0))};
 });
 const bandTableItems=bandItems.length
  ?bandItems
  :previewSpecs.size
   ?sortBandItems([...previewSpecs.values()]).map(info=>({...info,unit:'個',automatic:0,postAuto:0,railAuto:0,adjustment:0,legacyKeys:[],total:0}))
   :[bandSpec(null)].map(info=>({...info,unit:'個',automatic:0,postAuto:0,railAuto:0,adjustment:0,legacyKeys:[],total:0}));
 const displayItems=items.flatMap(item=>{
  if(item.key!=='band')return [item];
  if(!bandItems.length)return [item];
  return [...bandItems,...(legacyBandAdj!==0?[{key:'band',parentKey:'band',name:'束夾（未分規格增減）',unit:'個',automatic:0,adjustment:legacyBandAdj,total:legacyBandAdj,legacyBand:true}]:[])];
 });
 const bandSummary={
  postAuto:bandItems.reduce((n,i)=>n+(i.postAuto||0),0),
  railAuto:bandItems.reduce((n,i)=>n+(i.railAuto||0),0),
  legacyAdjustment:legacyBandAdj,
  automatic:auto.band,
  total:items.find(i=>i.key==='band').total
 };
 return{railCount:edges[0]?.railCount??0,topFix:edges.length?(edges.every(ringTop)?'環帽':edges.every(e=>!ringTop(e))?'橫通管夾':'逐段設定'):'不適用',stockLength:edges.length&&edges.every(e=>stock(e)===stock(edges[0]))?stock(edges[0]):null,geometry:{posts:points.size,middle,ends,corners,junctionArms,straightRuns:runs},rules:'橫桿依各段跨數×排數計支（含門上方補圍籬），管長只供採購參考；中間柱每排1個橫通，起迄每排1個尾管夾，轉角每排1組取代管夾。環帽每柱1個，選環帽的直線頂排每6米估1片結合片，舊環帽設定仍按接頭。束夾依管徑與管形規格統計（相同規格之立柱與橫桿束夾合併）：立柱依菱形網高每米2個（1.5 m 為 3 個、3 m 為 6 個）、橫桿每2米2個，逐件進位，含門上方補圍籬；門柱僅於連接束夾圍籬或門上補網時估算，門本體配件另計；只裝網及既有段不自動帶入新配件。柵欄圍籬／扁方管橫桿不適用圓管管夾配件（僅保留立柱管帽）。',items,displayItems,fittingRows,bandItems,bandTableItems,bandSummary};
}
function gateTopFillRails(fill){
 if(!fill)return [];
 const lowRail=Math.min(fill.top-.025,fill.bottom+.025),highRail=fill.top-.025;
 return fill.fillHeight>=1.2?[lowRail,(lowRail+highRail)/2,highRail]:highRail-lowRail>.03?[lowRail,highRail]:[highRail];
}
function gateTopFillInfo(s,e){
 if(!e||e.style!=='gate'||e.existing)return null;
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
 if(!ref||ref.height<=e.height+.005)return null;
 return {mode:'auto',bottom:e.height,top:ref.height,fillHeight:Number((ref.height-e.height).toFixed(3)),ref};
}
// 沒填管長的案子曾用「網高＋4 公分＋埋深」回推，2 m 的管子會變成 2.04 m。
// 扣掉 4 公分剛好是整支管（0.5 m 一級）才還原，其他管長照原樣保留。
function tidyPostLength(e){
 const bare=Math.round((e.height+(e.base==='plate'?0:e.depth))*1000);
 if(bare%500===0&&Math.round(e.postLength*1000)===bare+40)e.postLength=bare/1000;
 return e;
}
const api={tidyPostLength,bayPlan,cutProfiles,cutSizes,bayControls,setBayOption,clearBayOption,clampSpec,clampEndOf,toCm,defaultWallWidth,wallWidthCm,wallFootprint,panelBottomOf,panelTopOf,railLevels,railHeightSummary,isWoodPanel,flatRailPresets,postShapeOf,railShapeOf,railShapeName,railSizeLabel,postSizeLabel,woodColorMode,woodPattern,woodSlatColor,woodColorLabel,woodBayColorCounts,panelInfo,boardLayout,boardRun,boardOrder,boardOrderRows,boardOrderText,validateKerf,defaultKerfMm,validateSection,railGroups,accessoryCount,isAdjustmentKey,bandSpec,parseBandKey,postBandCount,names,capNames,meshFixNames,gateTopFillInfo,gateTopFillRails};if(typeof module==='object'&&module.exports)module.exports=api;else root.sqFenceMaterials=api;
})(globalThis);
