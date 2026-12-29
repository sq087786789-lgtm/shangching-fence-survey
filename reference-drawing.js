/* Shared CAD reference renderer used by the studio and confirmation reports. */
(function(root){
'use strict';
function create({length,outputEnabled,spanCount,railLevels,customerReport,accessoryCount}){
// A→B 向右時，外開 (+1) 朝圖上方 (-Z)。換鉸鏈只改沿門寬的分量。
function swingGateLeaves(s,e,plan=false,opening=e.angle??0){
 const a=s.nodes[e.a],b=s.nodes[e.b],L=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L;
 const single=e.gateType==='single',hinges=single?(e.hingeSide==='right'?[[b,-1]]:[[a,1]]):[[a,1],[b,-1]];
 // 平面線稿沿用柱心起筆，3D 仍預留門柱與門片的間隙。
 const inset=plan?0:e.postDia/2000+.03;
 const leaf=plan?(L-e.postDia/1000-.08)/hinges.length:(L-2*inset-(single?0:.02))/hinges.length;
 const angle=-opening*(e.direction??1)*Math.PI/180,along=leaf*Math.cos(angle),across=leaf*Math.sin(angle);
 return hinges.map(([p,sign])=>{
  const hinge={x:p.x+ux*inset*sign,z:p.z+uz*inset*sign};
  const end={x:hinge.x+ux*sign*along-uz*across,z:hinge.z+uz*sign*along+ux*across};
  return {hinge,end};
 });
}
// indoorSide is the direction value that opens toward the marked side.
// When two A ends or two B ends meet, the next edge runs backwards.
function indoorGroups(s){
 const joints=new Map(),seen=new Set(),groups=[];
 for(const e of s.edges)for(const id of [e.a,e.b]){
  if(!joints.has(id))joints.set(id,[]);
  joints.get(id).push(e);
 }
 for(const seed of s.edges){
  if(seen.has(seed))continue;
  const group=new Map([[seed,1]]);
  for(const [edge,sign] of group){
   seen.add(edge);
   for(const id of [edge.a,edge.b])for(const next of joints.get(id)){
    if(!group.has(next))group.set(next,edge.a===next.a||edge.b===next.b?-sign:sign);
   }
  }
  groups.push(group);
 }
 return groups;
}
function setIndoor(group,edge,side){
 const orientation=side*group.get(edge);
 for(const [e,sign] of group){
  e.indoorSide=orientation*sign;
  if(e===edge)e.indoorAnchor=true;
  else delete e.indoorAnchor;
 }
}
function indoorAt(s,p){
 let nearest=null,best=Infinity;
 for(const e of s.edges){
  const a=s.nodes[e.a],b=s.nodes[e.b],dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
  const dist=Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
  if(dist>=best)continue;
  best=dist;
  const cross=dx*(p.z-a.z)-dz*(p.x-a.x);
  nearest=Math.abs(cross)<1e-7?null:{edge:e,side:-Math.sign(cross)};
 }
 return nearest;
}
// A closed gate still shows its quarter-turn clearance. Never change the leaf angle.
function swingArcs(s,e,plan=false){
 if(e.style!=='gate'||e.gateType==='sliding')return [];
 const paths=[];
 for(let i=0;i<=24;i++){
  const leaves=swingGateLeaves(s,e,plan,Math.max(90,e.angle||0)*i/24);
  leaves.forEach(({end},j)=>(paths[j]??=[]).push(end));
 }
 return paths;
}
// Find the nearest clear row when a dimension would cover an arrowhead.
function dimensionRow(box,occupied,top,bottom){
 const overlaps=(y,b)=>Math.abs(box.x-b.x)<(box.w+b.w)/2+2&&Math.abs(y-b.y)<(box.h+b.h)/2+2;
 if(!occupied.some(b=>b.arrow&&overlaps(box.y,b)))return box.y;
 for(let i=1;i<=12;i++)for(const sign of [1,-1]){
  const y=box.y+sign*i*8;
  if(y-box.h/2>=top&&y+box.h/2<=bottom&&!occupied.some(b=>overlaps(y,b)))return y;
 }
 return box.y;
}
function arrowHead(path){
 const p=path.at(-1),q=path.at(-3),angle=Math.atan2(p.y-q.y,p.x-q.x);
 return [p,...[-.48,.48].map(t=>({x:p.x-10*Math.cos(angle+t),y:p.y-10*Math.sin(angle+t)}))];
}
// Projected ground preserves containment. Weight each edge by its marked direction
// so reversed A/B ends and swapping a whole loop both work without reordering it.
function groundRegion(s,group,project,ground){
 const degree=new Map(),edges=[...group.keys()];
 let area=0;
 const boundary=edges.map(e=>{
  for(const id of [e.a,e.b])degree.set(id,(degree.get(id)||0)+1);
  const a=project(s.nodes[e.a]),b=project(s.nodes[e.b]);
  area-=e.indoorSide*(a.x*b.y-a.y*b.x);
  return {a,b};
 });
 const ends=[...degree].filter(([,n])=>n===1).map(([id])=>s.nodes[id]);
 // The survey can close a route with a separate final node at the start position.
 const closed=edges.length>=3&&[...degree.values()].every(n=>n<=2)&&
  (!ends.length||ends.length===2&&Math.hypot(ends[0].x-ends[1].x,ends[0].z-ends[1].z)<1e-7);
 if(closed&&area){
  const inside=Math.sign(area);
  function sideAt({x,y}){
   let odd=false;
   for(const {a,b} of boundary){
    if(x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y)&&
     Math.abs((x-a.x)*(b.y-a.y)-(y-a.y)*(b.x-a.x))<1e-7)return 0;
    if((a.y>y)!==(b.y>y)&&x<a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))odd=!odd;
   }
   return odd?inside:-inside;
  }
  return {inside,sideAt};
 }
 // Use the same nearest segment as a tap on the ground. CAD has uniform scale.
 const route={edges,nodes:ground?s.nodes:s.nodes.map(p=>{const {x,y}=project(p);return {x,z:y};})};
 return {sideAt({x,y}){
  const hit=indoorAt(route,ground?ground(x,y):{x,z:y});
  return hit?hit.edge.indoorSide*hit.side:0;
 }};
}
// Project first so the labels stay upright. Reserve dimension and control rectangles.
function groundLabels(s,indices,project,bounds,occupied,touch=false,cad=false,ground){
 const result=[];
 const segments=indices.map(i=>{
  const e=s.edges[i],a=project(s.nodes[e.a]),b=project(s.nodes[e.b]);
  const len=Math.hypot(b.x-a.x,b.y-a.y)||1;
  for(const p of [a,b])occupied.push({...p,w:32,h:32});
  return {e,a,b,len,ux:(b.x-a.x)/len,uy:(b.y-a.y)/len};
 });
 function free(r){
  return r.x-r.w/2>=bounds.left&&r.x+r.w/2<=bounds.right&&r.y-r.h/2>=bounds.top&&r.y+r.h/2<=bounds.bottom
   &&!occupied.some(b=>Math.abs(r.x-b.x)<(r.w+b.w)/2+2&&Math.abs(r.y-b.y)<(r.h+b.h)/2+2);
 }
 function keep(r){
  occupied.push(r);result.push(r);
  if(r.target&&!r.gate)occupied.push({...r.target,w:6,h:6});
  return true;
 }
 // Clip a fence to the painted badge's height. Its touch area can be taller.
 function fenceSpan({a,b},y,halfHeight){
  if(y+halfHeight<Math.min(a.y,b.y)||y-halfHeight>Math.max(a.y,b.y))return null;
  if(a.y===b.y)return [Math.min(a.x,b.x),Math.max(a.x,b.x)];
  const at=row=>a.x+(b.x-a.x)*Math.max(0,Math.min(1,(row-a.y)/(b.y-a.y)));
  const x1=at(y-halfHeight),x2=at(y+halfHeight);
  return [Math.min(x1,x2),Math.max(x1,x2)];
 }
 // Search whole clear intervals, starting in the middle, before using a leader.
 function insideSpace(region,w,h,halfHeight){
  const points=region.lines.flatMap(l=>[l.a,l.b]),ys=points.map(p=>p.y);
  const top=Math.max(bounds.top+h/2,Math.min(...ys)+halfHeight),bottom=Math.min(bounds.bottom-h/2,Math.max(...ys)-halfHeight);
  const middle=(top+bottom)/2;
  for(let i=0;i<=bottom-top;i++){
   const y=middle+(i%2?(i+1)/2:-i/2),blocked=[];
   for(const b of occupied)if(Math.abs(y-b.y)<(h+b.h)/2+2)blocked.push([b.x-b.w/2-2,b.x+b.w/2+2]);
   for(const line of region.lines){
    const span=fenceSpan(line,y,halfHeight);
    if(span)blocked.push(span);
   }
   blocked.sort((a,b)=>a[0]-b[0]);
   let start=bounds.left;
   for(const [left,right] of blocked.concat([[bounds.right,bounds.right]])){
    const end=Math.min(left,bounds.right);
    if(end-start>w){
     const p={x:(start+end)/2,y};
     if(region.sideAt(p)===region.inside)return p;
    }
    start=Math.max(start,right);
    if(start>=bounds.right)break;
   }
  }
 }

 function callout(line,text,side,target,gate=false){
  if(target.x<bounds.left||target.x>bounds.right||target.y<bounds.top||target.y>bounds.bottom)return false;
  const {e,ux,uy}=line,w=gate?92:56,h=touch&&!gate?44:26;
  for(let radius=gate?36:48;radius<320;radius+=12){
   for(let i=0;i<24;i++){
    const theta=Math.atan2(-side*ux,side*uy)+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
    const r={x:target.x+Math.cos(theta)*radius,y:target.y+Math.sin(theta)*radius,w,h,text,e,gate,side,target};
    if(free(r))return keep(r);
   }
  }
  return false;
 }
 function groundCallout(region,text,sign){
  let fallback;
  for(const line of region.lines){
   const {a,b,e,ux,uy}=line,side=sign*e.indoorSide;
   // A fixed offset can cross both walls of a narrow yard.
   for(const gap of [12,8,4,2,1,.5,.1,.01])for(const t of [.5,.3,.7,.15,.85]){
    const p={x:a.x+t*(b.x-a.x)+side*uy*gap,y:a.y+t*(b.y-a.y)-side*ux*gap};
    if(p.x<bounds.left||p.x>bounds.right||p.y<bounds.top||p.y>bounds.bottom||region.sideAt(p)!==sign)continue;
    fallback??={line,side,p};
    if(free({...p,w:6,h:6})&&callout(line,text,side,p))return;
   }
  }
  if(fallback){
   const {line,side,p}=fallback;
   const clear=sign===region.inside?insideSpace(region,6,6,3):null;
   callout(line,text,side,clear||p);
  }
 }
 function place(line,text,side,region){
  const gate=!region;
  const {e,a,b,ux,uy,len}=line,w=gate?92:56,h=touch&&!gate?44:26;
  const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  const tip=gate?project(swingGateLeaves(s,e,cad,Math.max(90,e.angle||0)*14/24)[0].end):mid;
  const origin=gate?{x:(mid.x+tip.x)/2,y:(mid.y+tip.y)/2}:mid;
  for(const gap of [6,18,34,52,76,104,140])for(const t of [0,-.23,.23,-.4,.4,-.65,.65]){
   const offset=side*(gap+(Math.abs(uy)*w+Math.abs(ux)*h)/2);
   const shift=t*Math.max(110,Math.min(300,len));
   const r={x:origin.x+uy*offset+ux*shift,y:origin.y-ux*offset+uy*shift,w,h,text,e,gate,side};
   if(!free(r))continue;
   if(!gate&&(region.sideAt(r)!==side*e.indoorSide||region.lines.some(l=>{
    const span=fenceSpan(l,r.y,cad?13:14);
    return span&&r.x+w/2>=span[0]&&r.x-w/2<=span[1];
   })))continue;
   return keep(r);
  }
  return gate&&callout(line,text,side,tip,true);
 }
 for(const group of indoorGroups(s)){
  const lines=segments.filter(l=>group.has(l.e)&&l.e.indoorSide)
   .sort((a,b)=>Number(!!b.e.indoorAnchor)-Number(!!a.e.indoorAnchor)||b.len-a.len);
  if(!lines.length)continue;
  const region=groundRegion(s,group,project,ground);
  region.lines=lines;
  for(const sign of [1,-1]){
   const text=sign===1?'室內':'室外';
   if(sign!==region.inside&&lines.some(l=>place(l,text,sign*l.e.indoorSide,region)))continue;
   if(sign===region.inside){
    const {e}=lines[0],w=56,h=touch?44:26;
    const p=insideSpace(region,w,h,cad?13:14);
    if(p){keep({...p,w,h,text,e,side:sign*e.indoorSide,gate:false});continue;}
   }
   if(sign===region.inside&&lines.some(l=>place(l,text,sign*l.e.indoorSide,region)))continue;
   groundCallout(region,text,sign);
  }
 }
 for(const line of segments){
  const {e}=line;
  if(e.indoorSide&&e.style==='gate'&&e.gateType!=='sliding'){
   const text=e.indoorSide===e.direction?'往室內開':'往室外開';
   place(line,text,e.direction);
  }
 }
 return result;
}
function cadEscape(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
// Swing gate pattern based on the supplied site photo; visual members, not a cutting list.
function gateFrameMembers(width,e){
 if(!e.brace||e.gateType==='sliding'||!(width>0))return [];
 const bottom=.08,top=e.height-.025;if(top<=bottom)return [];
 const bays=Math.min(40,Math.max(1,Math.ceil((width-1e-8)/.6))),members=[{kind:'middle',a:{x:0,y:(bottom+top)/2},b:{x:width,y:(bottom+top)/2},ratio:.8}];
 for(let i=1;i<bays;i++){const x=width*i/bays;members.push({kind:'vertical',a:{x,y:bottom},b:{x,y:top},ratio:.65});}
 return members;
}
function cadConnectionKind(s,e,end){const p=s.nodes[end==='a'?e.a:e.b],q=s.nodes[end==='a'?e.b:e.a],dx=q.x-p.x,dz=q.z-p.z;const neighbors=[];for(const other of s.edges){if((other.wallHeight||0)!==(e.wallHeight||0)||other===e||other.style==='gate'||other.meshOnly||other.existing)continue;for(const [i,j]of [[other.a,other.b],[other.b,other.a]]){const a=s.nodes[i],b=s.nodes[j];if(Math.hypot(a.x-p.x,a.z-p.z)<=.005+1e-9)neighbors.push({x:b.x-a.x,z:b.z-a.z});}}if(!neighbors.length)return 'tail';return neighbors.some(v=>Math.abs(dx*v.z-dz*v.x)>1e-6||dx*v.x+dz*v.z>0)?'corner':'through';}
const ringTop=e=>(e.postCap||e.topFix)==='ring';
function cadFittingSymbol(kind,x,y,scale=1){
 const path=d=>`<path d="${d}"/>`,rect=(x,y,w,h,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`,ellipse=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`,bolt=(x,y)=>ellipse(x,y,4,4)+ellipse(x,y,1.8,1.8);
 const post=()=>rect(62,12,25,108)+ellipse(74.5,12,12.5,4)+path('M67 21V111');
 const horizontal=(left,right,cy)=>rect(left,cy-9,right-left,18)+ellipse(right,cy,3,9)+path(`M${left+2} ${cy-5}H${right-4}`);
 let body='';
 if(kind==='tail'){body=post()+horizontal(94,155,65)+path('M60 48Q53 65 60 82H91L96 77H116V53H96L91 48Z')+rect(62,51,25,28,3)+path('M64 55H84M64 75H84')+bolt(106,65)+rect(54,56,7,6)+rect(54,69,7,6);}
 if(kind==='through'){body=post()+horizontal(10,155,65)+path('M36 51H60Q74 42 89 51H130V79H89Q74 88 60 79H36Z')+rect(62,49,25,32,4)+path('M66 54H83M66 76H83')+bolt(47,65)+bolt(119,65);}
 if(kind==='ring'){body=rect(62,43,25,77)+ellipse(74.5,43,12.5,4)+horizontal(10,155,31)+path('M60 44V19Q60 7 75 7Q91 7 91 19V44M66 43V20Q66 13 75 13Q85 13 85 20V43')+path('M63 48H87M66 57V110');}
 if(kind==='link'){body=horizontal(10,155,65)+rect(53,53,45,24,6)+path('M57 55V75M75 53V77M94 55V75')+bolt(64,65)+bolt(87,65);}
 if(kind==='corner'){body=post()+rect(58,52,33,26,6)+path('M64 53L26 31L15 50L60 75M88 54L131 30L144 49L88 75')+ellipse(75,65,10,10)+bolt(75,65)+path('M24 33L61 54M139 47L89 75');}
 if(['cap','rubberCap','galvanizedCap','stainlessCap'].includes(kind)){body=rect(53,66,43,54)+ellipse(74.5,66,21.5,6)+path('M52 48Q57 26 75 14Q93 26 97 48Q74 61 52 48ZM75 14L60 51M75 14L88 51')+rect(53,50,44,12,4)+path('M59 54V59M91 54V59M58 77V110');}
 if(kind==='band'){body=post()+path('M57 52Q75 46 91 53L120 69L114 83L89 74Q73 80 57 73Z')+path('M61 56Q74 52 86 57L114 72M61 69Q75 74 87 68L115 79')+bolt(111,75)+path('M121 66V83');}
 return `<g data-fitting="${kind}" transform="translate(${x} ${y}) scale(${scale})" fill="white" stroke="#111" stroke-width="1.2" stroke-linejoin="round">${body}</g>`;
}
function cadFittingCards(s,e,options,y){
 if(options.fittings===false||e.style==='gate')return {svg:'',height:0};
 const items=accessoryCount(s).items.filter(item=>item.total>0&&outputEnabled(s,'part-'+item.key));const names=Object.fromEntries(items.map(item=>[item.key,item.name]));
 const kinds=items.map(item=>item.key);if(!kinds.length)return {svg:'',height:0};let svg='<text class="label" x="45" y="'+y+'">C｜配件外觀參照與指引</text><text class="spec" x="45" y="'+(y+24)+'">外觀依提供的參考圖繪製，實際數量及位置依設計確認。</text>';
 for(let i=0;i<kinds.length;i++){const kind=kinds[i],x=45+(i%3)*335,top=y+43+Math.floor(i/3)*220;svg+=`<rect x="${x}" y="${top}" width="320" height="204" fill="none" stroke="#bbb" stroke-width=".6"/><text class="label" x="${x+14}" y="${top+25}">${names[kind]}</text>`+cadFittingSymbol(kind,x+55,top+38,.9);
 const pipe=[];if(kind!=='link'&&outputEnabled(s,'postDia'))pipe.push('立柱外徑 Ø'+e.postDia+' mm');if(!['rubberCap','galvanizedCap','stainlessCap','band'].includes(kind)&&outputEnabled(s,'railDia'))pipe.push('橫桿外徑 Ø'+e.railDia+' mm');
 svg+=`<path class="dim" d="M${x+138} ${top+96}L${x+220} ${top+64}H${x+300}"/><text class="dimension" x="${x+213}" y="${top+58}">${names[kind]}</text>`;
 for(let j=0;j<pipe.length;j++)svg+=`<text class="spec" x="${x+14}" y="${top+174+j*18}">${pipe[j]}</text>`;
 }
 return {svg,height:48+Math.ceil(kinds.length/3)*220};
}

function gateTopFillInfo(s,e){
 if(globalThis.sqFenceMaterials?.gateTopFillInfo)return globalThis.sqFenceMaterials.gateTopFillInfo(s,e);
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
function specGroups(s,e,entries){
 const groups=[{title:e.style==='gate'?'門片':e.panelType?'柵欄圍籬':'菱形網',keys:['panelType','panelColor','panelSize','panelGap','panelBottom','panelPieces','style','length','gateWidth','height','gateHeight','gateTopFill','mesh','wire','meshMat','meshColor']},{title:e.style==='gate'?'門柱':e.meshOnly?'既有立柱':'立柱',keys:['gatePostKind','postShape','postDia','gatePostDia','thickness','gatePostThickness','postLength','gatePostLength','spacing','postAbove','depth','postCap']},{title:e.style==='gate'?'門框':'橫桿',keys:['gateFrameKind','railMaterial','railShape','railDia','railThickness','gateFinish','gateFinishColor','railCount','railHeights','railLength','topFix']},{title:'工法',keys:['wallHeight','wallWidth','base','meshFix','gateFoundationNote','baseSize','material']}],items=entries.filter(item=>item.key!=='railPieces').map(item=>({...item}));
 const pipeLength=items.find(item=>['postLength','gatePostLength'].includes(item.key));if(pipeLength&&outputEnabled(s,'depth')){const depth=e.base==='plate'?0:e.depth;items.push({key:'postAbove',label:e.wallHeight?'牆頂上':'土面上',value:Number((e.postLength-depth).toFixed(3))+' m'});const buried=items.find(item=>item.key==='depth');if(buried){buried.label=e.wallHeight?'埋入':'入土';buried.value=Number((depth*100).toFixed(1))+' cm';}else if(e.base==='plate')items.push({key:'depth',label:e.wallHeight?'埋入':'入土',value:'0 cm'});}
 const known=new Set(groups.flatMap(g=>g.keys));for(const item of items){item.label={postLength:'管長',gatePostLength:'管長',spacing:'間距'}[item.key]||item.label;if(!known.has(item.key))groups[3].keys.push(item.key);}
 for(const g of groups)g.items=g.keys.flatMap(key=>items.filter(item=>item.key===key));return groups.filter(g=>g.items.length);
}
function cadSpecCards(s,e,entries,start,showLegend=true){
 const visible=specGroups(s,e,entries),text=(x,y,t,cls)=>`<text class="${cls}" x="${x}" y="${y}">${cadEscape(t)}</text>`;
 const cols=Math.min(4,Math.max(1,visible.length)),gap=10,cardW=Math.floor((1010-gap*(cols-1))/cols),labelW=cols>=4?82:cols===3?96:145,maxChars=cols>=4?10:cols===3?13:18;
 const wrap=t=>String(t).match(new RegExp('.{1,'+maxChars+'}','gu'))||[''];
 let y=start,svg='';
 for(let i=0;i<visible.length;i+=cols){
  const row=visible.slice(i,i+cols),h=Math.max(...row.map(g=>44+g.items.reduce((n,item)=>n+Math.max(21,wrap(item.value).length*19+3),0)));
  for(const [col,g]of row.entries()){
   const x=45+col*(cardW+gap);
   svg+=`<g data-spec-group="${cadEscape(g.title)}"><rect x="${x}" y="${y}" width="${cardW}" height="${h}" rx="10" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5"/>`+text(x+12,y+22,g.title,'specCardTitle')+`<line x1="${x+10}" y1="${y+30}" x2="${x+cardW-10}" y2="${y+30}" stroke="#f59e0b"/>`;
   let top=y+47;
   for(const item of g.items){
    const label={wallHeight:'既有牆高',wallWidth:'既有牆寬',postLength:'管長',gatePostLength:'管長',spacing:'間距',railMaterial:'橫桿材',railShape:'形式',railDia:e.railShape==='flat'?'規格':'管徑',railThickness:'厚度',railCount:'排數',railHeights:'橫桿高度',panelColor:'顏色',panelBottom:'板底離地',topFix:'上橫桿',meshMat:'網材',meshColor:'顏色',meshFix:'網固定',postCap:'管帽',postShape:'管形',postDia:'柱徑',thickness:'柱厚',gatePostKind:'門柱材',gatePostDia:'柱徑',gatePostThickness:'柱厚',gateFrameKind:'門框材',gateWidth:'淨開口',gateTopFill:'門上補',gateFinish:'塗層',gateFinishColor:'色號',material:'管材處理',base:'固定方式',baseSize:'底板尺寸',gateFoundationNote:'基礎備註'}[item.key]||item.label;
    const lines=wrap(item.value),valueClass=['height','gateHeight','gateTopFill'].includes(item.key)?'specCardHeight':['postAbove','depth','postCap'].includes(item.key)?'specCardBurial':'specCardValue';
    svg+=`<g data-spec-field="${cadEscape(item.key)}">`+text(x+12,top,label,'specCardLabel');
    for(const [line,value]of lines.entries())svg+=text(x+labelW,top+line*19,value,valueClass);
    svg+='</g>';top+=Math.max(21,lines.length*19+3);
   }
   svg+='</g>';
  }
  y+=h+10;
 }
 if(showLegend&&visible.length){
  svg+=`<g data-spec-legend="true"><rect x="45" y="${y}" width="1010" height="36" rx="8" fill="#eff6ff" stroke="#38a3e8" stroke-width="1.4"/>`+text(60,y+24,'圖例','specLegendTitle')+`<rect x="145" y="${y+10}" width="12" height="16" fill="white" stroke="#333"/>`+text(166,y+24,e.style==='gate'?'門柱':e.meshOnly?'既有立柱':'立柱','specCardLabel')+`<rect x="305" y="${y+10}" width="26" height="16" fill="${e.panelType?'#b6c1cc':'url(#diamond)'}" stroke="#777"/>`+text(342,y+24,e.panelType?'柵欄板':'菱形網','specCardLabel')+`<line x1="510" y1="${y+18}" x2="555" y2="${y+18}" stroke="#333" ${!e.meshOnly&&e.base!=='plate'?'stroke-dasharray="6 4"':''}/>`+text(568,y+24,!e.meshOnly&&e.base!=='plate'?(e.wallHeight?'埋入段':'地下段'):(e.wallHeight?'牆頂':'地面'),'specCardLabel')+'</g>';
  y+=44;
 }
 return {svg,height:y-start};
}
function cadSVG(s,index,options={front:true,plan:false,mesh:true}){
 options={...options,fittings:false};const e=s.edges[index];if(!e)throw Error('請先選取一段圍籬或大門');if(!options.front&&!options.plan)throw Error('請至少勾選一個參照面');
 const wall=e.wallHeight||0;
 const materials=typeof module==='object'&&module.exports?require('./fence-materials.js'):root.sqFenceMaterials;
 const board=e.panelType?materials.panelInfo(e):null;
 const isWood=materials.isWoodPanel?materials.isWoodPanel(e):(e.panelType==='wood'||e.panelType==='wood14');
 const useClamps=!board&&(!e.railShape||e.railShape==='round');
 const meshOnly=e.meshOnly===true&&e.style!=='gate',panels=[],parts=[],width=1100;let y=80;
 const line=(x1,y1,x2,y2,cls='outline')=>`<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
 const rect=(x,y,w,h,cls='outline')=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
 let planBoxes=null,planTop,planBottom;
 const txt=(x,y,t,cls='label',anchor='start')=>{
  if(planBoxes&&anchor==='middle'){
   const box={x,y:y-5,w:String(t).length*12+6,h:18};
   box.y=dimensionRow(box,planBoxes,planTop,planBottom);y=box.y+5;
   planBoxes.push(box);
  }
  return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${cadEscape(t)}</text>`;
 };
 function dimension(x1,y1,x2,y2,label){parts.push(line(x1,y1,x2,y2,'dim'));const dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy);if(n<.001)return;const ux=dx/n,uy=dy/n;for(const [x,y,sign]of [[x1,y1,1],[x2,y2,-1]]){parts.push(line(x,y,x+sign*ux*8-uy*3,y+sign*uy*8+ux*3,'dim'),line(x,y,x+sign*ux*8+uy*3,y+sign*uy*8-ux*3,'dim'));}if(Math.abs(dx)<.001)parts.push(txt(x1,(y1+y2)/2+4,label,'dimension dimLabel','middle'));else parts.push(txt((x1+x2)/2-uy*12,(y1+y2)/2-ux*10,label,'dimension','middle'));}
 const m=n=>Number(n.toFixed(3))+' m',dims=outputEnabled(s,'diagramDims');
 if(options.front){
  const burial=e.existing||meshOnly||e.base==='plate'?0:e.depth,postLength=e.existing||meshOnly?e.height:e.postLength??e.height+.04+burial,postTop=postLength-burial,topFill=e.style==='gate'?gateTopFillInfo(s,e):null,pBottom=board?materials.panelBottomOf(e):0,pTop=pBottom+e.height,rLevels=meshOnly||e.style==='gate'?[]:railLevels(e),visualTop=Math.max(pTop,topFill?topFill.top:0,postTop,...rLevels);
 const L=length(e,s),totalSpans=e.style==='gate'?1:spanCount(L,e.spacing),drawnSpans=e.style==='gate'||options.full?totalSpans:Math.min(2,totalSpans),isDetail=drawnSpans<totalSpans,layout=materials.bayPlan(e,L);
 const useLayout=e.style!=='gate'&&!meshOnly&&!e.existing&&!!e.spanMode;
 const frontL=useLayout?layout.at(drawnSpans):e.style==='gate'||options.full?L:board?L*drawnSpans/totalSpans:Math.min(L,drawnSpans*e.spacing);
 const pos=i=>useLayout?layout.at(i):frontL*i/drawnSpans;
 const widthAt=i=>pos(i+1)-pos(i);
 const top=y+45,scale=Math.min(135,870/(frontL+e.postDia/1000),540/(visualTop+wall+.08)),above=visualTop*scale+(board?60:28),x=115+(870-frontL*scale)/2,ground=top+above,h=e.height*scale,postH=postTop*scale,r=e.postDia/1000*scale,n=drawnSpans,below=e.existing||meshOnly?0:['buried','direct'].includes(e.base)?e.depth*scale:0,drop=Math.max(below,wall*scale);parts.push(txt(45,y,'A｜第 '+(index+1)+' 段'+(e.existing?'既有（不施工）':'')+(e.style==='gate'?(e.gateType==='sliding'?'推拉門正面（關閉參照）':e.gateType==='single'?'單開門正面（關閉參照）':'雙開門正面（關閉參照）'):(isDetail?'圍籬正面（局部 2 跨參照）':'圍籬正面'))));parts.push(line(x-30,ground,x+frontL*scale+30,ground,'ground'));
  if(wall){
   const bottom=ground+wall*scale;
   parts.push(`<rect data-retaining-wall="true" x="${x}" y="${ground}" width="${frontL*scale}" height="${wall*scale}" fill="#e3e7eb" stroke="#64748b"/>`,line(x-30,bottom,x+frontL*scale+30,bottom,'ground'));
   if(dims){
    const labels=[];
    if(outputEnabled(s,'wallHeight')){
     labels.push('既有擋土牆高 '+materials.toCm(wall)+' cm');
     if(outputEnabled(s,'height'))labels.push('圍籬頂端離地 '+materials.toCm(wall+pTop)+' cm');
    }
    if(outputEnabled(s,'wallWidth'))labels.push('牆寬 '+materials.wallWidthCm(e)+' cm');
    if(labels.length)parts.push(txt(x+frontL*scale/2,bottom+17,labels.join('｜'),'dimension','middle'));
   }
  }
  for(let i=0;i<=n;i++){const px=x+pos(i)*scale;if(meshOnly||e.existing){parts.push(`<line data-existing-post="true" class="existing" x1="${px}" y1="${ground}" x2="${px}" y2="${ground-pTop*scale}"/>`);continue;}parts.push(`<rect data-post="above" class="outline" x="${px-r/2}" y="${ground-postH}" width="${r}" height="${postH}"/>`);if(e.style!=='gate'&&e.postCap&&e.postCap!=='ring'&&outputEnabled(s,'postCap')&&(!useClamps||!ringTop(e)||e.railCount===0)){
    const y=ground-postH,w=Math.max(4,r*.62),t=Math.max(2,r*.55);
    parts.push('<path data-mounted="'+e.postCap+'-cap" class="outline" d="M'+(px-w)+' '+y+'q'+w+' '+(-2*t)+' '+(2*w)+' 0v'+t+'h'+(-2*w)+'Z"/>');
   }if(e.base==='plate'){const pw=(e.baseSize??15)/100*scale,ph=Math.max(4,.015*scale);parts.push(`<g data-mounted="plate">`+rect(px-pw/2,ground-ph,pw,ph)+line(px-pw*.34,ground-ph-3,px-pw*.34,ground+6,'hidden')+line(px+pw*.34,ground-ph-3,px+pw*.34,ground+6,'hidden')+'</g>');}else parts.push(rect(px-r/2,ground,r,below,'hidden'));}
  const addMesh=(left,right,low,high)=>{if(options.mesh)parts.push(`<rect data-mesh="true" class="mesh" x="${left}" y="${high}" width="${Math.max(0,right-left)}" height="${Math.max(0,low-high)}"/>`);};
  if(e.style==='gate'){const gap=.03*scale,mid=x+frontL*scale/2,rr=e.railDia/1000*scale,bottom=ground-.08*scale,upper=ground-(e.height-.025)*scale;for(const [left,right]of (['single','sliding'].includes(e.gateType)?[[x+r/2+gap,x+frontL*scale-r/2-gap]]:[[x+r/2+gap,mid-.01*scale],[mid+.01*scale,x+frontL*scale-r/2-gap]])){addMesh(left,right,bottom,upper);parts.push(rect(left,upper,right-left,bottom-upper),rect(left+rr,upper+rr,Math.max(0,right-left-2*rr),Math.max(0,bottom-upper-2*rr)));if(e.gateType==='sliding'){const middle=(left+right)/2,railY=ground-e.height*.46*scale;parts.push(`<g data-sliding-frame="true">`,rect(middle-rr/2,upper,rr,bottom-upper),rect(left,railY-rr/2,right-left,rr),rect(left,bottom-.055*scale,right-left,rr*.65));if(e.brace)parts.push(line(left,bottom,middle,upper),line(middle,bottom,right,upper));const wheelR=.043*scale;for(const t of [.15,.85]){const wx=left+(right-left)*t,wy=ground-.05*scale;parts.push(`<circle data-sliding-wheel="true" class="outline" cx="${wx}" cy="${wy}" r="${wheelR}"/><circle class="outline" cx="${wx}" cy="${wy}" r="${wheelR*.3}"/>`);}const hx=left+(right-left)*((e.direction??1)>0?.08:.92);parts.push(rect(hx,ground-e.height*.62*scale,Math.max(3,.045*scale),.15*scale),line(left-12,ground-.007*scale,right+12,ground-.007*scale),'</g>');}else{for(const member of gateFrameMembers((right-left)/scale,e)){const x1=left+member.a.x*scale,y1=ground-member.a.y*scale,x2=left+member.b.x*scale,y2=ground-member.b.y*scale,t=rr*member.ratio;parts.push(`<rect data-gate-member="${member.kind}" class="gateMember" x="${Math.min(x1,x2)-(x1===x2?t/2:0)}" y="${Math.min(y1,y2)-(y1===y2?t/2:0)}" width="${Math.max(t,Math.abs(x2-x1))}" height="${Math.max(t,Math.abs(y2-y1))}"/>`);}}}
   if(topFill){const fl=x+r/2,fr=x+frontL*scale-r/2,fb=ground-topFill.bottom*scale,ft=ground-topFill.top*scale,frr=(topFill.ref?topFill.ref.railDia:e.railDia)/1000*scale,lowRail=Math.min(topFill.top-.025,topFill.bottom+.025),highRail=topFill.top-.025,levels=materials.gateTopFillRails?materials.gateTopFillRails(topFill):(topFill.fillHeight>=1.2?[lowRail,(lowRail+highRail)/2,highRail]:highRail-lowRail>.03?[lowRail,highRail]:[highRail]);if(options.mesh)parts.push(`<rect data-gate-top-fill="mesh" class="mesh" x="${fl}" y="${ft}" width="${Math.max(0,fr-fl)}" height="${Math.max(0,fb-ft)}"/>`);for(const lv of levels)parts.push(`<rect data-gate-top-fill="rail" class="outline" x="${fl}" y="${ground-lv*scale-frr/2}" width="${Math.max(0,fr-fl)}" height="${frr}"/>`);if(!e.existing&&postTop<topFill.top-.001)for(const px of [x,x+frontL*scale])parts.push(`<rect data-gate-top-fill="post-ext" class="hidden" x="${px-r/2}" y="${ft}" width="${r}" height="${Math.max(0,(ground-postH)-ft)}"/>`);}
  }
  else {
   if(board){
    const boardTopY=ground-pTop*scale,boardBottomCm=materials.toCm(pBottom);
    const colorMode=isWood?(materials.woodColorMode?.(e)||'brown'):'';
    if(options.mesh){
     const {width,pitch}=materials.boardLayout(e,widthAt(0));
     const rib=e.panelType==='wave'?`<path d="M${width*scale/3} 0v${h} M${width*scale*2/3} 0v${h}" stroke="#8994a1" stroke-width=".45"/>`:'';
     if(isWood&&colorMode==='alternate'){
      const pat=materials.woodPattern?.(e)||'1:1',[bCount,gCount]=pat.split(':').map(Number),cycle=bCount+gCount;
      let slats='';
      for(let k=0;k<cycle;k++){
       const fill=k<bCount?'#efe2d4':'#c7d0da';
       slats+=`<rect x="${k*pitch*scale}" width="${width*scale}" height="${h}" fill="${fill}" stroke="#334155" stroke-width=".7"/>`;
      }
      parts.push(`<defs><pattern id="slat${index}" width="${cycle*pitch*scale}" height="${h}" patternUnits="userSpaceOnUse">${slats}</pattern></defs>`);
     }else{
      const fill=isWood&&colorMode==='gray'?'#cfd6de':'#edf0f3';
      parts.push(`<defs><pattern id="slat${index}" width="${pitch*scale}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${width*scale}" height="${h}" fill="${fill}" stroke="#334155" stroke-width=".7"/>${rib}</pattern></defs>`);
     }
     const colorAttr=colorMode?` data-board-color="${colorMode}"`:'';
     for(let i=0;i<n;i++){const {start,count}=materials.boardLayout(e,widthAt(i));if(count)parts.push(`<g transform="translate(${x+(pos(i)+start)*scale} ${boardTopY})"><rect data-board="${e.panelType}" data-board-bottom="${boardBottomCm}"${colorAttr} width="${((count-1)*pitch+width)*scale}" height="${h}" fill="url(#slat${index})"/></g>`);}
    }
    const rSummary=materials.railHeightSummary(e);
    const caption=[outputEnabled(s,'panelType')?board.name:'',board.colorLabel&&outputEnabled(s,'panelColor')?board.colorLabel:'',dims&&outputEnabled(s,'panelSize')?board.size:'',dims&&outputEnabled(s,'panelGap')?'間隙 '+board.gap+' cm':'',dims&&pBottom>0&&outputEnabled(s,'panelBottom')?'離地 '+boardBottomCm+' cm':'',dims&&rSummary&&outputEnabled(s,'railHeights')?'橫桿 '+rSummary:''].filter(Boolean);
    parts.push(txt(115,top+27,caption.join('｜'),'dimension'));
   }else addMesh(x+r/2,x+frontL*scale-r/2,ground,ground-e.height*scale);for(const level of rLevels){const ry=ground-level*scale,rr=(e.railShape==='flat'?(e.railHeight??50):e.railDia)/1000*scale,rShape=materials.railShapeOf?materials.railShapeOf(e):(e.railShape||'round');parts.push(`<rect class="outline" data-rail-level="${materials.toCm(level)}" data-rail-shape="${rShape}" x="${x+r/2}" y="${ry-rr/2}" width="${frontL*scale-r}" height="${rr}"/>`);}}
  if(e.style!=='gate'&&!meshOnly&&!e.existing){
   const shown=new Map();const levels=railLevels(e).filter(level=>level<=postTop+.001),endKind=cadConnectionKind(s,e,'a');
   function remember(kind,px,py){if(!shown.has(kind))shown.set(kind,{x:px,y:py});}
   if(useClamps)for(let i=0;i<=n;i++){const px=x+pos(i)*scale,kind=i===0?endKind:i===n&&!isDetail?cadConnectionKind(s,e,'b'):'through';
    if(levels.length&&ringTop(e)){const ry=ground-levels[levels.length-1]*scale,seat=Math.max(r*.65,5),rr=Math.max(e.railDia/1000*scale/2,3),strap=Math.max(r*.25,2.4);parts.push(`<g data-mounted="ring" fill="white" stroke="#111" stroke-width=".9"><path d="M${px-seat} ${ry+rr+1}V${ry+rr+7}Q${px} ${ry+rr+10} ${px+seat} ${ry+rr+7}V${ry+rr+1}Z"/><path d="M${px-strap} ${ry+rr+3}V${ry-rr-1}Q${px} ${ry-rr-5} ${px+strap} ${ry-rr-1}V${ry+rr+3}Z"/><path d="M${px-strap+1} ${ry+rr+2}V${ry-rr}Q${px} ${ry-rr-3} ${px+strap-1} ${ry-rr}V${ry+rr+2}"/></g>`);remember('ring',px,ry);}


    for(let j=0;j<levels.length;j++){if(j===levels.length-1&&ringTop(e))continue;const ry=ground-levels[j]*scale;
     if(kind==='tail'||kind==='through'){const collar=Math.max(5,r*.65),arm=Math.max(11,r*1.8),hh=Math.max(4,e.railDia/1000*scale*.6),mirror=kind==='tail'&&i===n&&!isDetail?-1:1;
      const bolt=(bx)=>`<circle cx="${bx}" cy="0" r="1.7"/><circle cx="${bx}" cy="0" r=".65"/>`;
      const body=kind==='through'?`<path d="M${-arm} ${-hh}H${-collar}Q0 ${-hh-3} ${collar} ${-hh}H${arm}V${hh}H${collar}Q0 ${hh+3} ${-collar} ${hh}H${-arm}Z"/>`+bolt(-arm+3.5)+bolt(arm-3.5):`<path d="M${-collar} ${-hh-2}Q${-collar-3} 0 ${-collar} ${hh+2}H${collar}L${collar+3} ${hh}H${arm}V${-hh}H${collar+3}L${collar} ${-hh-2}Z"/>`+bolt(arm-3.5);
      parts.push(`<g data-mounted="${kind}" transform="translate(${px} ${ry}) scale(${mirror} 1)" fill="white" stroke="#111" stroke-width=".8" stroke-linejoin="round">${body}<rect x="${-collar}" y="${-hh-1}" width="${collar*2}" height="${hh*2+2}" rx="1"/><path d="M${-collar+1} ${-hh+1}H${collar-1}M${-collar+1} ${hh-1}H${collar-1}"/></g>`);remember(kind,px,ry);
     }else parts.push(rect(px-r*.65,ry-3,r*1.3,6));
    }

   }
   if(!board&&e.meshFix==='band'){
    const postBands=Math.max(2,Math.min(8,Math.ceil(e.height*2-1e-8)));
    const bw=Math.max(5,r*.78),bh=Math.max(3.2,r*.45);
    for(let i=0;i<=n;i++){
     const px=x+pos(i)*scale;
     for(let k=1;k<=postBands;k++){
      const by=ground-e.height*scale*(k/(postBands+1));
      if(levels.some(lv=>Math.abs((ground-lv*scale)-by)<bh*2.2))continue;
      parts.push(`<g data-mounted="band" fill="white" stroke="#111" stroke-width=".85"><rect x="${px-bw}" y="${by-bh/2}" width="${bw*2}" height="${bh}" rx="1.2"/><circle cx="${px+(i===n?-bw-1.5:bw+1.5)}" cy="${by}" r="1.4"/></g>`);
      if(i===0&&k===Math.ceil(postBands/2))remember('band',px-bw,by);
     }
    }
    for(const lv of levels){
     const ry=ground-lv*scale,rr=Math.max(3,e.railDia/1000*scale*.55);
     for(let i=0;i<n;i++){
      const sx=x+pos(i)*scale,railBands=Math.max(1,Math.min(6,Math.ceil(widthAt(i)-1e-8)));
      for(let k=1;k<=railBands;k++){
       const bx=sx+widthAt(i)*scale*(k/(railBands+1));
       parts.push(`<g data-mounted="band" fill="white" stroke="#111" stroke-width=".85"><rect x="${bx-2.2}" y="${ry-rr-1.5}" width="4.4" height="${(rr+1.5)*2}" rx="1"/><circle cx="${bx}" cy="${ry+rr+2.4}" r="1.3"/></g>`);
       if(!shown.has('band'))remember('band',bx,ry);
      }
     }
    }
   }
   const leftCalloutX=x>=195?x-98:Math.max(92,x-54),leftUsedY=[];
   const placeLeftY=(preferred,minY,maxY)=>{let ty=Math.max(minY,Math.min(maxY,preferred));if(leftUsedY.every(v=>Math.abs(v-ty)>=22)){leftUsedY.push(ty);return ty;}for(let step=1;step<=20;step++){for(const cand of [ty-step*22,ty+step*22]){if(cand>=minY&&cand<=maxY&&leftUsedY.every(v=>Math.abs(v-cand)>=22)){leftUsedY.push(cand);return cand;}}}leftUsedY.push(ty);return ty;};
   if(x<195&&dims&&outputEnabled(s,'height')){if(board&&pBottom>0){leftUsedY.push(ground-(pBottom+e.height/2)*scale+4,ground-pBottom*scale/2+4);}else leftUsedY.push(ground-h/2+4);}
   const clampNames={ring:'環帽',through:'橫通管夾',tail:'尾管夾',band:'束夾'};for(const [kind,p]of shown){if(!clampNames[kind]||!outputEnabled(s,'part-'+kind))continue;const left=kind==='tail'||kind==='band',tx=kind==='ring'?p.x+85:left?leftCalloutX:Math.min(960,x+frontL*scale+95),prefY=kind==='ring'?ground-pTop*scale-(board?20:30):kind==='band'?ground-(pBottom+e.height*.35)*scale:kind==='tail'?p.y:ground-(pBottom+e.height*.25)*scale,ty=left?placeLeftY(prefY,top+40,ground-8):prefY,midX=left?tx+10:tx-10;parts.push(`<path class="dim" d="M${p.x} ${p.y}L${midX} ${ty+4}H${tx}"/>`,txt(tx,ty,clampNames[kind],'dimension',left?'end':'start'));}
    if(dims&&outputEnabled(s,'postDia'))parts.push(txt(leftCalloutX,placeLeftY(ground-(pBottom+e.height*.55)*scale,top+40,ground-8),'立柱 '+(e.postShape==='square'?'□':'Ø')+e.postDia+' mm','dimension','end'));
    if(dims&&levels.length&&outputEnabled(s,'railDia'))parts.push(txt(Math.min(960,x+frontL*scale+95),ground-(pBottom+e.height*.78)*scale,'橫桿 '+(e.railShape==='flat'?'扁方管 '+(e.railWidth??25)+'×'+(e.railHeight??50)+' mm':(e.railShape==='square'?'□':'Ø')+e.railDia+' mm'),'dimension'));
    if(dims&&e.base==='plate'&&outputEnabled(s,'baseSize'))parts.push(txt(leftCalloutX,ground+18,'底板 '+(e.baseSize??15)+' × '+(e.baseSize??15)+' cm','dimension','end'));
   if(dims&&outputEnabled(s,'spacing')&&n<=4)for(let i=0;i<n;i++)dimension(x+pos(i)*scale,ground+drop+63,x+pos(i+1)*scale,ground+drop+63,'柱距 '+m(useLayout?widthAt(i):board?frontL/n:e.spacing));
   // 超過 4 跨時改在地面線下方逐跨標柱心距（cm），放不下就只留抬頭文字。
   if(dims&&outputEnabled(s,'spacing')&&n>4&&useLayout&&e.spanMode)for(let i=0;i<n;i++)if(widthAt(i)*scale>=30)parts.push(txt(x+(pos(i)+pos(i+1))/2*scale,ground+17,String(Number((widthAt(i)*100).toFixed(1))),'dimension'));
  }

  if(dims&&e.style==='gate'&&outputEnabled(s,'gateWidth')){if(e.gateWidthMode==='center'){parts.push(line(x,ground+8,x,ground+drop+42,'dim'),line(x+frontL*scale,ground+8,x+frontL*scale,ground+drop+42,'dim'));dimension(x,ground+drop+34,x+frontL*scale,ground+drop+34,'大門柱心距 '+m(frontL)+'（淨開口 '+m(frontL-e.postDia/1000)+'）');}else{const left=x+r/2,right=x+frontL*scale-r/2;parts.push(line(left,ground+8,left,ground+drop+42,'dim'),line(right,ground+8,right,ground+drop+42,'dim'));dimension(left,ground+drop+34,right,ground+drop+34,'大門淨開口 '+m(frontL-e.postDia/1000));}}else if(dims&&e.style!=='gate'&&options.full&&outputEnabled(s,'length')){parts.push(line(x,ground+8,x,ground+drop+42,'dim'),line(x+frontL*scale,ground+8,x+frontL*scale,ground+drop+42,'dim'));dimension(x,ground+drop+34,x+frontL*scale,ground+drop+34,'圍籬長度 '+m(frontL));}
  if(dims&&!e.existing&&!meshOnly&&['buried','direct'].includes(e.base)&&outputEnabled(s,'depth')){dimension(x-48,ground,x-48,ground+below,Number((e.depth*100).toFixed(2))+' cm 埋深');parts.push(txt(Math.min(930,x+frontL*scale+90),ground+(options.full&&useLayout&&n>4?below:below/2),'埋入固定','dimension'));}
  if(dims&&e.style==='gate'&&outputEnabled(s,'gatePostDia'))parts.push(txt(Math.max(150,x-90),ground-h*.55,'門柱 '+(e.postShape==='square'?'□':'Ø')+e.postDia+' mm','dimension','end'));
  if(dims&&outputEnabled(s,e.style==='gate'?'gateHeight':'height')){if(board&&pBottom>0){dimension(x-48,ground-pBottom*scale,x-48,ground-pTop*scale,'柵欄高 '+m(e.height));dimension(x-48,ground,x-48,ground-pBottom*scale,'離地 '+materials.toCm(pBottom)+' cm');}else dimension(x-48,ground,x-48,ground-h,(e.style==='gate'?'門高 ':board?'柵欄高 ':'網高 ')+m(e.height));if(topFill){dimension(x-48,ground-h,x-48,ground-topFill.top*scale,'門上補網 '+m(topFill.fillHeight));parts.push(txt(115,top+5,'門高 '+m(e.height)+'｜門上補圍籬 '+m(topFill.fillHeight)+'（平高 '+m(topFill.top)+'）','dimension'));}}if(dims&&!meshOnly&&outputEnabled(s,e.style==='gate'?'gatePostLength':'postLength'))dimension(x+frontL*scale+55,ground+below,x+frontL*scale+55,ground-postH,(e.style==='gate'?'門柱總長 ':'立柱總長 ')+m(postLength));
  if(dims&&!meshOnly&&e.style!=='gate'&&outputEnabled(s,'spacing')){
   const extra=useLayout&&Math.abs(layout.last-e.spacing)>1e-7?(e.spanMode==='tail'?'｜尾跨 ':'｜均分 ')+m(layout.last):'';
   const pitchLabel=layout.label?'全段柱距｜'+layout.label:n+' 跨參照｜設定柱距 '+m(e.spacing)+extra;
   parts.push(txt(115,top+5,pitchLabel+(wall?'｜牆頂上立柱 ':'｜地上立柱 ')+m(postTop),'dimension'));
  }
  if(meshOnly){parts.push(txt(115,top+5,'只裝圍網｜既有立柱以虛線示意，非本次供料','dimension'));if(dims&&outputEnabled(s,'spacing'))for(let i=0;i<n;i++)dimension(x+pos(i)*scale,ground+drop+63,x+pos(i+1)*scale,ground+drop+63,'既有柱距 '+m(e.spacing));}
  if(isDetail){const right=x+frontL*scale;parts.push(txt(right+25,ground-h/2,'⋯','label'));parts.push(txt(115,ground+drop+85,'局部 '+drawnSpans+' 跨｜其餘 '+(totalSpans-drawnSpans)+' 跨續接'+(outputEnabled(s,'length')?'｜圍籬長度 '+m(L):''),'dimension'));}
  if(e.style==='gate'&&e.gateType==='sliding')parts.push(txt(115,ground+drop+85,'推拉門｜滑輪、軌道為樣式參照，實際依現場確認','dimension'));
  y+=150+above+drop;panels.push('A');
 }
 if(options.plan){parts.push(txt(45,y,'B｜全案平面配置'));const planIndices=options.planIndices??s.edges.map((_,i)=>i);if(!planIndices.length||planIndices.some(i=>!Number.isInteger(i)||!s.edges[i]))throw Error('平面圖路段不正確');const endpoints=[...new Set(planIndices.flatMap(i=>[s.edges[i].a,s.edges[i].b]))].map(i=>s.nodes[i]),used=endpoints.concat(planIndices.flatMap(i=>{
   const e=s.edges[i];
   if(e.style==='gate'&&e.gateType!=='sliding')return swingArcs(s,e,true).flat().concat(swingGateLeaves(s,e,true).map(leaf=>leaf.end));
   if(e.wallHeight)return materials.wallFootprint(e,s.nodes[e.a],s.nodes[e.b]);if(e.gateType!=='sliding')return [];const a=s.nodes[e.a],b=s.nodes[e.b],t=(e.slideOpen??0)/100*(e.direction??1);return [a,b].map(p=>({x:p.x+(b.x-a.x)*t,z:p.z+(b.z-a.z)*t}));})),xs=used.map(p=>p.x),zs=used.map(p=>p.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),marked=planIndices.some(i=>s.edges[i].indoorSide),planH=marked?440:320,scale=Math.min(870/Math.max(1,maxX-minX),(marked?260:200)/Math.max(1,maxZ-minZ)),cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,point=p=>({x:550+(p.x-cx)*scale,y:y+(marked?220:145)+(p.z-cz)*scale});
  planTop=y+14;planBottom=y+planH-8;
  const arcs=new Map(planIndices.map(i=>[i,swingArcs(s,s.edges[i],true).map(path=>path.map(point))]));
  planBoxes=[...arcs.values()].flat().map(path=>({...path.at(-1),w:16,h:16,arrow:true}));
  for(const i of planIndices){
   const edge=s.edges[i];if(!edge.wallHeight)continue;
   const footprint=materials.wallFootprint(edge,s.nodes[edge.a],s.nodes[edge.b]).map(point);
   parts.push(`<polygon data-wall-plan="true" points="${footprint.map(p=>p.x+','+p.y).join(' ')}" fill="#e3e7eb" stroke="#94a3b8" stroke-width=".65"/>`);
  }
  for(const i of planIndices){const edge=s.edges[i],a=point(s.nodes[edge.a]),b=point(s.nodes[edge.b]);parts.push(line(a.x,a.y,b.x,b.y,edge.existing?'existing':edge.style==='gate'?'hidden':'outline'));parts.push(txt((a.x+b.x)/2,(a.y+b.y)/2-9,'第 '+(i+1)+' 段'+(edge.existing?' 既有'+(edge.style==='gate'?'門':'圍籬')+'（不施工）':'')+(edge.style==='gate'?(edge.gateType==='sliding'?' 推拉門':' 門'):edge.meshOnly?' 只裝網':edge.panelType?' 柵欄':'')+(dims&&edge.wallHeight&&outputEnabled(s,'wallHeight')?' 牆高 '+materials.toCm(edge.wallHeight)+' cm':'')+(dims&&edge.wallHeight&&outputEnabled(s,'wallWidth')?' 牆寬 '+materials.wallWidthCm(edge)+' cm':''),'dimension','middle'));if(edge.existing&&edge.note)parts.push(txt((a.x+b.x)/2,(a.y+b.y)/2+42,edge.note.length>50?edge.note.slice(0,50)+'…':edge.note,'dimension','middle'));if(dims&&outputEnabled(s,edge.style==='gate'?'gateWidth':'length'))parts.push(txt((a.x+b.x)/2,(a.y+b.y)/2+21,(edge.style==='gate'?(edge.gateWidthMode==='center'?'大門柱心距 '+m(length(edge,s)):'大門淨開口 '+m(length(edge,s)-edge.postDia/1000)):'圍籬長度 '+m(length(edge,s))),'dimension','middle'));if(edge.style==='gate'&&edge.gateType==='sliding'){const start=s.nodes[edge.a],end=s.nodes[edge.b],t=(edge.slideOpen??0)/100*(edge.direction??1),p=point({x:start.x+(end.x-start.x)*t,z:start.z+(end.z-start.z)*t}),q=point({x:end.x+(end.x-start.x)*t,z:end.z+(end.z-start.z)*t});parts.push(line(p.x,p.y,q.x,q.y),txt((p.x+q.x)/2,(p.y+q.y)/2-25,'推拉門 '+(edge.slideOpen??0)+'%','dimension','middle'));}else if(edge.style==='gate'){
   for(const pixels of arcs.get(i)){
    const coords=ps=>ps.map(p=>p.x+','+p.y).join(' ');
    parts.push(`<polyline data-swing-arc="true" points="${coords(pixels)}" fill="none" stroke="#a3440d" stroke-width="2" stroke-dasharray="6 3"/><polygon data-swing-arrow="true" points="${coords(arrowHead(pixels))}" fill="#a3440d"/>`);
   }
   for(const {hinge,end} of swingGateLeaves(s,edge,true)){
    const p=point(hinge),q=point(end);
    parts.push(line(p.x,p.y,q.x,q.y));
   }
  }else if(options.postMarkers===true){const {count:n,ratio}=materials.bayPlan(edge,length(edge,s));for(let k=1;k<n;k++){const p=point({x:s.nodes[edge.a].x+(s.nodes[edge.b].x-s.nodes[edge.a].x)*ratio(k),z:s.nodes[edge.a].z+(s.nodes[edge.b].z-s.nodes[edge.a].z)*ratio(k)});parts.push(`<circle class="outline" cx="${p.x}" cy="${p.y}" r="3"/>`);}}}
  if(options.postMarkers===true)for(const p of endpoints){const q=point(p);parts.push(`<circle class="post" cx="${q.x}" cy="${q.y}" r="4"/>`);}
  const labels=groundLabels(s,planIndices,point,{left:32,right:1068,top:planTop,bottom:planBottom},planBoxes,false,true);
  planBoxes=null;
  for(const {x,y,w,h,text,gate,target} of labels){
   const color=gate?'#903806':text==='室內'?'#087443':'#374151';
   if(target)parts.push(`<path d="M${x} ${y}L${target.x} ${target.y}" stroke="${color}"/><circle cx="${target.x}" cy="${target.y}" r="3" fill="${color}"/>`);
   parts.push(`<g data-ground-label="true"><rect x="${x-w/2}" y="${y-h/2}" rx="7" width="${w}" height="${h}" fill="${gate?"white":color}" stroke="${color}"/><text x="${x}" y="${y+(gate?5:6)}" text-anchor="middle" style="font-size:${gate?15:18}px;font-weight:bold;fill:${gate?color:"white"}">${text}</text></g>`);
  }
  y+=planH;panels.push('B');
 }
 if(options.baseDetail===true){
  const bs=e.baseSize??15,dia=e.postDia??48.6,isSq=e.style==='gate'&&e.postShape==='square',boxH=172,bx=45,by=y;
  parts.push(`<g data-base-plate-detail="true"><rect x="${bx}" y="${by}" width="1010" height="${boxH}" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>`);
  parts.push(txt(bx+14,by+22,'底座固定詳圖（底板 '+bs+' × '+bs+' cm｜膨脹螺絲固定）','label'));
  // Left: Elevation view of post + steel base plate + anchor bolts on concrete
  const ex=bx+195,eg=by+126,epw=146,eph=12,epr=30;
  parts.push(txt(bx+14,by+44,'① 正面／側視詳圖','specCardLabel'));
  parts.push(line(ex-120,eg,ex+120,eg,'ground'));
  for(let hx=ex-108;hx<=ex+108;hx+=16)parts.push(line(hx,eg,hx-8,eg+12,'dim'));
  parts.push(rect(ex-epr/2,eg-eph-68,epr,68,'outline'));
  parts.push(`<path class="outline" d="M${ex-epr/2-6} ${eg-eph}L${ex-epr/2} ${eg-eph-7}V${eg-eph}ZM${ex+epr/2+6} ${eg-eph}L${ex+epr/2} ${eg-eph-7}V${eg-eph}Z" fill="#cbd5e1"/>`);
  parts.push(rect(ex-epw/2,eg-eph,epw,eph,'outline'));
  for(const sx of [-1,1]){
   const ax=ex+sx*(epw*.36);
   parts.push(rect(ax-5,eg-eph-6,10,6,'outline'));
   parts.push(line(ax,eg-eph-6,ax,eg+28,'hidden'));
   parts.push(rect(ax-3,eg+20,6,8,'hidden'));
  }
  parts.push(line(ex-epw/2,eg+34,ex+epw/2,eg+34,'dim'),txt(ex,eg+45,'底板寬 '+bs+' cm','dimension','middle'));
  parts.push(txt(ex+epr/2+10,eg-eph-42,(isSq?'門柱 □':'立柱 Ø')+dia+' mm','dimension'));
  parts.push(txt(ex+epw/2+10,eg-4,'底板焊接','dimension'),txt(ex+epw/2+10,eg+18,'膨脹螺絲固定','dimension'));
  // Divider
  parts.push(line(bx+465,by+30,bx+465,by+boxH-14,'dim'));
  // Right: Top plan view of square base plate with 4 bolt holes
  const tx=bx+590,ty=by+104,ts=82;
  parts.push(txt(bx+482,by+44,'② 俯視詳圖（四孔底板）','specCardLabel'));
  parts.push(rect(tx-ts/2,ty-ts/2,ts,ts,'outline'));
  if(isSq)parts.push(rect(tx-16,ty-16,32,32,'outline'));
  else parts.push(`<circle class="outline" cx="${tx}" cy="${ty}" r="17"/>`);
  for(const [dx,dy]of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   const hx=tx+dx*(ts*.34),hy=ty+dy*(ts*.34);
   parts.push(`<circle class="outline" cx="${hx}" cy="${hy}" r="5"/>`,line(hx-7,hy,hx+7,hy,'dim'),line(hx,hy-7,hx,hy+7,'dim'));
  }
  parts.push(line(tx-ts/2,ty+ts/2+10,tx+ts/2,ty+ts/2+10,'dim'),txt(tx,ty+ts/2+23,bs+' cm','dimension','middle'));
  parts.push(line(tx+ts/2+10,ty-ts/2,tx+ts/2+10,ty+ts/2,'dim'),txt(tx+ts/2+16,ty+4,bs+' cm','dimension'));
  // Notes column
  const nx=bx+728;
  parts.push(txt(nx,by+58,'底板尺寸：'+bs+' × '+bs+' cm','specCardValue'));
  parts.push(txt(nx,by+84,'柱材規格：'+(isSq?'□':'Ø')+dia+' mm 焊接於中心','spec'));
  parts.push(txt(nx,by+106,'固定方式：四孔膨脹螺絲（壁虎）鎖固','spec'));
  parts.push(txt(nx,by+128,'適用地面：混凝土／水泥地坪（免挖土）','spec'));
  parts.push(txt(nx,by+150,'實際底板厚度與螺絲規格依現場確認','specCardLabel'));
  parts.push('</g>');
  y+=boxH+12;
 }
 if(e.existing){parts.push(txt(45,y+5,'既有部分，僅供位置參照；不列本次施工材料與數量','spec'));y+=27;if(e.note){const text=e.note;for(let i=0;i<text.length;i+=65){parts.push(txt(45,y+5,text.slice(i,i+65),'spec'));y+=22;}}}
 const fittingCards=cadFittingCards(s,e,options,y);parts.push(fittingCards.svg);y+=fittingCards.height;
 if(options.fittingSlotHeight>0){
  const slotH=options.fittingSlotHeight,slotItems=Array.isArray(options.fittingItems)?options.fittingItems:[];
  let slotInner='';
  if(slotItems.length){
   const pad=10,titleH=24,gap=8,cellW=(1010-pad*2-gap*(slotItems.length-1))/slotItems.length,imgH=Math.max(40,slotH-titleH-34);
   slotInner+=`<rect x="45" y="${y}" width="1010" height="${slotH}" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>`+txt(55,y+19,'配件參照（共 '+slotItems.length+' 項）','specCardValue');
   slotItems.forEach((item,idx)=>{
    const cx=55+idx*(cellW+gap),cy=y+titleH+4;
    slotInner+=`<rect x="${cx}" y="${cy}" width="${cellW}" height="${slotH-titleH-10}" rx="6" fill="#fff" stroke="#e2e8f0"/><image href="${cadEscape(item.src)}" x="${cx+6}" y="${cy+4}" width="${Math.max(20,cellW-12)}" height="${imgH}" preserveAspectRatio="xMidYMid meet"/>`+txt(cx+cellW/2,y+slotH-9,item.name,'specCardLabel','middle');
   });
  }
  parts.push(`<g data-fitting-slot="true" data-x="45" data-y="${y}" data-width="1010" data-height="${slotH}">${slotInner}</g>`);
  y+=slotH+12;
 }
 if(options.specifications!==false){
  const report=customerReport(s);
  if(options.allSpecs===true){
   const rowIndices=report.rowIndices||s.edges.map((_,i)=>i);
   // Group identical specs together and display specs only (no quantity totals banner).
   const grouped=new Map();
   for(const [ri,edgeIdx]of rowIndices.entries()){
    const segEdge=s.edges[edgeIdx];if(!segEdge)continue;
    const row=report.rows[ri]||[],specs=(report.displayRows?.[ri]||row.flatMap((value,i)=>value===''?[]:[{key:'column'+i,label:report.columns[i],value}])).filter(item=>item.key!=='railPieces');
    const sig=segEdge.style+'|'+specs.filter(item=>item.key!=='length'&&item.key!=='panelPieces').map(item=>item.key+':'+item.value).join('|');
    const segLen=length(segEdge,s),pieces=parseInt(specs.find(item=>item.key==='panelPieces')?.value,10)||0;
    if(!grouped.has(sig))grouped.set(sig,{edge:segEdge,specs:specs.map(item=>({...item})),indices:[edgeIdx],totalLength:segLen,pieces});
    else{const g=grouped.get(sig);g.indices.push(edgeIdx);g.totalLength+=segLen;g.pieces+=pieces;}
   }
   const groupsList=[...grouped.values()];
   for(const [gi,g]of groupsList.entries()){
    const mergedSpecs=g.specs.map(item=>item.key==='length'?{...item,value:Number(g.totalLength.toFixed(2))+' m'}:item.key==='panelPieces'?{...item,value:g.pieces+' 片'}:item);
    const segLabel=g.indices.map(idx=>'第'+(idx+1)+'段').join('、');
    const groupTitle=(g.edge.style==='gate'?'大門規格':'圍籬規格')+'（'+segLabel+'）';
    parts.push(`<g data-all-specs-segment="${g.indices.join(',')}">`+txt(45,y+16,groupTitle,'label')+'</g>');y+=24;
    const cards=cadSpecCards(s,g.edge,mergedSpecs,y,gi===groupsList.length-1);parts.push(cards.svg);y+=cards.height;
   }
   for(const [edgeIdx,segEdge]of s.edges.entries()){
    if(segEdge.existing){parts.push(txt(45,y+12,'第 '+(edgeIdx+1)+' 段 既有'+(segEdge.style==='gate'?'大門':'圍籬')+'（不列本次施工）'+(segEdge.note?'｜'+segEdge.note.slice(0,55):''),'spec'));y+=20;}
    else if(segEdge.note){parts.push(txt(45,y+12,'第 '+(edgeIdx+1)+' 段現場事項：'+segEdge.note.slice(0,60),'spec'));y+=20;}
   }
  }else if(!e.existing){
   const ri=report.rowIndices?report.rowIndices.indexOf(index):index,row=report.rows[ri]||[],specs=report.displayRows?.[ri]||row.flatMap((value,i)=>value===''?[]:[{key:'column'+i,label:report.columns[i],value}]);parts.push(txt(45,y+10,e.style==='gate'?'大門規格':'圍籬規格'));y+=20;const cards=cadSpecCards(s,e,specs,y,true);parts.push(cards.svg);y+=cards.height;
  }
 }

 const height=y+32;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${cadEscape(s.name)} 參照線稿</title><defs><pattern id="diamond" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M-8 0L8 16M0 -8L16 8M8 0L24 16M0 8L8 0M8 16L16 8" fill="none" stroke="#777" stroke-width=".4"/></pattern></defs><style>text{font-family:Microsoft JhengHei,Arial,sans-serif;fill:#111}.label{font-size:17px;font-weight:bold}.dimension{font-size:12px}.dimLabel{paint-order:stroke;stroke:white;stroke-width:4px;stroke-linejoin:round}.spec{font-size:12px}.specField{font-size:18px}.specCardTitle{font-size:17px;font-weight:bold;fill:#d97706}.specCardLabel{font-size:13px;fill:#64748b}.specCardValue{font-size:15px;font-weight:bold;fill:#17344d}.specCardHeight{font-size:16px;font-weight:bold;fill:#ef4444}.specCardBurial{font-size:15px;font-weight:bold;fill:#ea8a00}.specLegendTitle{font-size:15px;font-weight:bold;fill:#268bd2}.outline{fill:none;stroke:#111;stroke-width:1.2}.gateMember{fill:#fff;stroke:#111;stroke-width:.9}.existing{fill:none;stroke:#888;stroke-width:1.2;stroke-dasharray:6 4}.ground{stroke:#555;stroke-width:.7}.dim{fill:none;stroke:#333;stroke-width:.6}.hidden{fill:none;stroke:#333;stroke-width:1;stroke-dasharray:6 4}.post{fill:white;stroke:#111;stroke-width:1.2}.mesh{fill:url(#diamond);stroke:none}</style><rect width="100%" height="100%" fill="white"/><rect x="20" y="20" width="1060" height="${height-40}" fill="none" stroke="#111"/>${txt(45,53,'上慶企業社｜'+(s.name||'圍籬提案').slice(0,40)+'｜參照線稿')}${parts.join('')}</svg>`;
}

return {cadSVG,cadConnectionKind,cadFittingSymbol,gateFrameMembers,swingGateLeaves,swingArcs,arrowHead,dimensionRow,indoorGroups,indoorAt,setIndoor,groundRegion,groundLabels,gateTopFillInfo,specGroups};
}
if(typeof module==='object'&&module.exports)module.exports=create;
root.createFenceReference=create;
})(typeof window==='undefined'?globalThis:window);
