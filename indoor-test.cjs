'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const materials=require('./fence-materials.js'),create=require('./reference-drawing.js');
const ref=create({length:(e,s)=>Math.hypot(s.nodes[e.a].x-s.nodes[e.b].x,s.nodes[e.a].z-s.nodes[e.b].z),outputEnabled:()=>true});
const studio=read('studio.html').match(/<script>([\s\S]*?)<\/script>/)[1];
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const nodes={},events={},labels=[],noop=()=>{};
const ctx=new Proxy({measureText:t=>({width:t.length*10}),fillText:(text,x,y)=>labels.push({text,x,y}),
 createLinearGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]??noop});
function element(id){
 return nodes[id]??={id,options:[{},{}],classList:{toggle:noop,contains:()=>false,add:noop,remove:noop},
  dataset:{},style:{},value:'',setAttribute(k,v){this[k]=v;},getContext:()=>ctx,focus:noop,
  addEventListener(type,handler){events[id+'-'+type]=handler;},setPointerCapture:noop,
  getBoundingClientRect:()=>({left:0,top:0,width:id==='scene'?390:0,height:id==='scene'?300:0}),
  closest:()=>null,querySelectorAll:()=>[],append:noop,replaceChildren:noop};
}
const c={sqFenceMaterials:materials,localStorage:storage,sessionStorage:storage,structuredClone,
 window:{createFenceReference:create,studioOutput:{start:noop},surveyConfirmation:{},addEventListener:noop},
 document:{getElementById:element,querySelectorAll:()=>[],addEventListener:noop,body:element('body')},
 clearTimeout:noop,setTimeout:noop};
vm.createContext(c);
const run=code=>vm.runInContext(code,c),json=expr=>JSON.parse(run('JSON.stringify('+expr+')'));
run(read('studio-bridge.js'));
run(studio.slice(0,studio.indexOf('new ResizeObserver(resizeCanvas)')));
run('W=390;H=300;sync=()=>{syncIndoorHint();if(state.edges[selected])syncGateDirection(state.edges[selected]);};');
const bridge=c.window.surveyStudioBridge;
const input=json('sample()');
const gate={...input.edges[1],a:0,b:1,gateType:'single',angle:0,direction:-1};
const design={...input,nodes:[{x:0,z:0},{x:4,z:0},{x:4,z:4},{x:0,z:4},{x:8,z:0},{x:11,z:0}],
 edges:[[0,1],[2,1],[2,3],[0,3],[4,5]].map(([a,b],i)=>({...((i===1||i===4)?gate:input.edges[0]),a,b}))};
const original=structuredClone(design);
const group=ref.indoorGroups(design);
assert.equal(group.length,2);
for(const [index,side] of [[0,-1],[1,1],[2,-1],[3,1]]){
 ref.setIndoor(group[0],design.edges[index],side);
 assert.deepEqual(design.edges.map(e=>e.indoorSide),[-1,1,-1,1,undefined]);
}
assert.equal(ref.indoorAt(design,{x:3.7,z:2}).side,1);
assert.equal(ref.indoorAt(design,{x:4,z:2}),null);
assert.equal(JSON.stringify(materials.accessoryCount(design)),JSON.stringify(materials.accessoryCount(original)));
const plan=d=>ref.cadSVG(d,0,{front:false,plan:true,specifications:false});
const svg=plan(design);
assert.match(svg,/>室內</);assert.match(svg,/>室外</);assert.match(svg,/>往室外開</);
assert.equal((svg.match(/data-swing-arc/g)||[]).length,2);
assert.equal((svg.match(/data-swing-arrow/g)||[]).length,2);
assert.doesNotMatch(plan(original),/室內|室外/);
for(const gateType of ['single','double','sliding'])for(const hingeSide of ['left','right'])for(const direction of [-1,1]){
 const e={...gate,gateType,hingeSide,direction};
 const paths=ref.swingArcs(design,e);
 assert.equal(paths.length,gateType==='sliding'?0:gateType==='double'?2:1);
 for(const path of paths){
  assert.equal(path[0].z,0);
  assert.equal(Math.sign(path.at(-1).z),-direction);
  assert.ok(path.at(-1).z!==path[0].z);
 }
 assert.equal(e.angle,0);
}
console.log('PASS connected loop, reversed joints, independent gate, unchanged accessories, closed single/double arcs and sliding exclusion');
function reset(d,mode){
 c.fixture=structuredClone(d);
 labels.length=0;
 run('state=fixture;selected=0;history=[];future=[];view="'+mode+'";sync();fit()');
}
function tap(p){
 const event={button:0,pointerId:1,clientX:p.x,clientY:p.y,preventDefault:noop};
 events['scene-pointerdown'](event);events['scene-pointerup']({...event,type:'pointerup'});
}
const single={...input,nodes:design.nodes.slice(0,2),edges:[gate]};
for(const view of ['plan','three']){
 reset(single,view);
 assert.match(nodes.hint.textContent,/標室內/);
 assert.ok(!labels.some(l=>/室內|室外/.test(l.text)));
 const initial=json('state');
 const leaf=json('swingGateLeaves(state,state.edges[0])');
 nodes.markIndoor.onclick();labels.length=0;
 tap(json('project({x:2,z:-1})'));
 assert.equal(run('history.length'),1);
 assert.equal(run('state.edges[0].indoorSide'),1);
 assert.deepEqual(json('state.nodes'),initial.nodes);
 assert.equal(nodes.direction.options[0].value,'1');
 assert.equal(nodes.direction.options[0].textContent,'往室內開');
 assert.equal(nodes.direction.value,'-1');
 assert.ok(labels.some(l=>l.text==='往室外開'));
 for(const yaw of [0,.9,1.56,2.4,3.14,4.71,5.5]){
  labels.length=0;run('yaw='+yaw+';fit()');
  const hits=json('indoorHits');
  assert.equal(hits.length,2,view+' '+yaw+' labels');
  assert.ok(labels.some(l=>l.text==='往室外開'),view+' '+yaw+' gate label');
  const dimension=labels.find(l=>l.text.includes(' m')&&l.text.includes('門'));
  for(const hit of hits){
   assert.ok(hit.h>=44&&hit.w>=44&&hit.x>=22&&hit.x<=368&&hit.y>=22&&hit.y<=278);
   const ground=json('ground('+hit.x+','+hit.y+')');
   assert.equal(Math.sign(ground.z),hit.text==='室內'?-1:1);
   assert.ok(Math.abs(dimension.y-5-hit.y)>22||Math.abs(dimension.x-hit.x)>50);
  }
 }
 const marked=json('state');
 for(const text of ['室內','室外']){
  tap(json('indoorHits').find(r=>r.text===text));
  assert.deepEqual(json('swingGateLeaves(state,state.edges[0])'),leaf);
  assert.equal(run('state.edges[0].indoorSide'),-1);
  assert.equal(run('state.edges[0].angle'),0);
  assert.equal(nodes.direction.options[0].value,'-1');
  run('undo()');assert.deepEqual(json('state'),marked);
 }
 const saved=json('exportDesign(state)');
 assert.equal(run('validate('+JSON.stringify(saved)+').edges[0].indoorSide'),1);
 run('undo()');assert.deepEqual(json('state'),initial);
 run('redo()');assert.deepEqual(json('state'),marked);
 for(const end of ['a','b']){
  run('activeEnd="'+end+'";add("gate")');
  assert.equal(run('state.edges.at(-1).direction'),end==='a'?-1:1);
  run('undo()');
 }
 nodes.independent.onclick();
 assert.equal(run('state.edges.at(-1).indoorSide'),undefined);
}
console.log('PASS 390 px actual ground projection, mark and swap taps, 3D rotation, labels, menu, single undo, export, new and separate gates');
const app=read('app.js'),survey={sqFenceMaterials:materials,window:{},document:{getElementById:element},localStorage:storage,structuredClone};
vm.createContext(survey);
vm.runInContext(app.slice(0,app.indexOf("document.addEventListener('change'"))+
 '\nupdate=()=>{};globalThis.api={get:()=>data,set:s=>data=s,design,render,estimate,quote,insertSegment,validate,migrate};',survey);
const api=survey.api,job=api.get(),oldDesign=api.design(),totals=JSON.stringify([api.estimate(),api.quote()]);
bridge.beginIndoor(storage,job);
const token=bridge.save(storage,oldDesign),transferred=bridge.load(storage,token,c.validate);
bridge.consume(storage,token);
reset(transferred,'plan');
nodes.markIndoor.onclick();tap(json('project({x:10,z:-2})'));
assert.equal(bridge.receiveIndoor(storage,{...job,caseId:'other-case'}),false);
assert.ok(bridge.receiveIndoor(storage,job));
assert.equal(bridge.receiveIndoor(storage,job),false);
api.render();
assert.match(nodes.segments.innerHTML,/value="1" >往室內開/);
assert.match(nodes.segments.innerHTML,/value="-1" selected>往室外開/);
assert.equal(JSON.stringify([api.estimate(),api.quote()]),totals);
assert.deepEqual(api.design().nodes,oldDesign.nodes);
const restored=api.validate(api.migrate(JSON.parse(JSON.stringify(job))));
api.set(restored);
assert.equal(api.design().edges.at(-1).indoorSide,1);
assert.equal(api.design().edges.at(-1).direction,oldDesign.edges.at(-1).direction);
assert.equal(api.design().edges.at(-1).angle,oldDesign.edges.at(-1).angle);
const confirmation=require('./confirmation.js');
const compact=confirmation.drawings(api.design(),true)[0].svg;
assert.match(compact,/>室內</);assert.match(compact,/>室外</);
assert.match(compact,/往室外開/);assert.match(compact,/data-swing-arrow/);
const markedSurvey=api.design();
const added=api.insertSegment('gate');
assert.equal(api.design().edges[added].direction,1);
assert.equal(api.design().edges[added].indoorAnchor,undefined);
console.log('PASS survey transfer and return by case/segment ID, legacy values, quote and quantity invariance, marked confirmation plan and new gate');
for(const model of [design,markedSurvey]){
 for(const view of ['plan','three']){
  for(let k=0;k<(view==='plan'?1:16);k++){
   run('yaw='+k*Math.PI/8);
   reset(model,view);
   assert.equal(labels.filter(l=>/室內|室外/.test(l.text)).length,3,'tight angle '+k);
   if(model===markedSurvey){
    const tips=json('swingArcs(state,state.edges.at(-1)).map(path=>project(path.at(-1)))');
    for(const tip of tips)for(const dim of labels.filter(l=>l.text.includes('段'))){
     assert.ok(Math.abs(dim.x-tip.x)>dim.text.length*5+7||Math.abs(dim.y-5-tip.y)>13,'arrow clears dimensions');
    }
   }
  }
 }
}
reset(design,'plan');
const unchanged=json('state.edges[4]');
tap(json('indoorHits')[0]);
assert.deepEqual(json('state.edges[4]'),unchanged);
assert.deepEqual(json('state.edges.slice(0,4).map(e=>e.indoorSide)'),[1,-1,1,-1]);
nodes.markIndoor.onclick();
tap(json('project({x:9,z:1})'));
assert.deepEqual(json('state.edges.map(e=>e.indoorSide)'),[1,-1,1,-1,-1]);
assert.equal(run('indoorHits.length'),4);
run('undo()');
assert.deepEqual(json('state.edges[4]'),unchanged);
reset(single,'plan');
nodes.markIndoor.onclick();
tap(json('project({x:2,z:-1})'));
nodes.direction.value='1';events['direction-change']();
assert.equal(run('state.edges[0].angle'),45);
assert.equal(run('state.edges[0].direction'),1);
const opened=json('swingGateLeaves(state,state.edges[0])');
tap(json('indoorHits')[1]);
assert.deepEqual(json('swingGateLeaves(state,state.edges[0])'),opened);
assert.equal(nodes.direction.options[1].value,'1');
assert.equal(nodes.direction.options[1].textContent,'往室外開');
const drawings=[];
c.document.createElement=()=>({getContext:()=>new Proxy({drawImage:()=>drawings.push([...labels]),measureText:ctx.measureText},{get:(o,k)=>o[k]||noop})});
run('commitEditor=()=>true');
for(const view of ['plan','three']){
 reset(design,view);
 const before=json('state');
 for(const capture of ['captureStudioProposal','captureCurrentViewPage']){
  labels.length=0;
  run(capture+'()');
  const texts=drawings.at(-1).map(l=>l.text);
  for(const text of ['室內','室外','往室外開'])assert.ok(texts.includes(text));
  assert.deepEqual(json('state'),before);
  assert.equal(run('indoorHits.length'),2);
 }
}
console.log('PASS crowded rotations, separate annotations, open leaf and direction edits, proposal and PDF canvas labels and state restoration');

// Ground truth is in metres, independent of the projected label placement code.
function yard(width,depth,shape){
 const points=[[0,0],[width,0],[width,depth],[0,depth]];
 const pairs=[[0,1],[2,1],[2,3],[0,3]].slice(0,shape==='line'?1:shape==='L'?2:4);
 const d={...input,nodes:points.map(([x,z])=>({x,z})),
  edges:pairs.map(([a,b])=>({...input.edges[0],a,b}))};
 ref.setIndoor(ref.indoorGroups(d)[0],d.edges[0],-1);
 return d;
}
function checkSides(hits,unproject,width,depth,shape,where,swapped=false){
 assert.deepEqual(hits.map(h=>h.text).sort(),['室內','室外'].sort(),where);
 for(const h of hits){
  const {x,z}=unproject(h.target||h);
  const distances=shape==='line'?[z]:shape==='L'?[width-x,z]:[x,width-x,z,depth-z];
  const inside=(h.text==='室內')!==swapped;
  assert.ok(inside?Math.min(...distances)>1e-6:Math.min(...distances)<-1e-6,
   where+' '+h.text+(h.target?' leader':' centre')+' at '+x+','+z);
 }
}
for(const [width,depth,shape] of [[7,6,'loop'],[30,20,'loop'],[30,3,'loop'],[7,0,'line'],[7,6,'L']]){
 const d=yard(width,depth,shape),name=shape+' '+width+'x'+depth;
 // 393×852 viewport, its inset mobile canvas, and desktop.
 for(const [w,h] of [[393,852],[377,686],[1280,800]]){
  run('W='+w+';H='+h);
  for(let angle=0;angle<=360;angle+=15){
   const mode=angle===360?'plan':'three';
   run('yaw='+angle*Math.PI/180);
   reset(d,mode);
   const hits=json('indoorHits'),where=[name,w,h,mode,angle].join(' ');
   checkSides(hits,p=>json('ground('+p.x+','+p.y+')'),width,depth,shape,where);
   if(w===1280&&shape==='loop'&&depth>3)assert.ok(!hits[0].target,where+' room inside');
  }
 }
 // Survey routes may end at a distinct node with the same ground coordinates.
 if(shape==='loop'){
  d.nodes.push({x:0,z:1e-12});
  d.edges[3].a=4;
 }
 for(const swapped of [false,true]){
  if(swapped)ref.setIndoor(ref.indoorGroups(d)[0],d.edges[0],1);
  const svg=plan(d);
  const [,x0,y0,x1]=svg.match(/<line class="outline" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)"/);
  const unit=(x1-x0)/width;
  const hits=[...svg.matchAll(/(?:<circle cx="([^"]+)" cy="([^"]+)" r="3" fill="[^"]+"\/>)?<g data-ground-label="true"><rect x="([^"]+)" y="([^"]+)" rx="7" width="([^"]+)" height="([^"]+)"[^>]*\/><text [^>]*>(室內|室外)<\/text>/g)]
   .map(([,tx,ty,x,y,w,h,text])=>({text,x:+x+w/2,y:+y+h/2,target:tx&&{x:+tx,y:+ty}}));
  checkSides(hits,p=>({x:(p.x-x0)/unit,z:(p.y-y0)/unit}),width,depth,shape,name+' CAD',swapped);
 }
}
// Force the two fallback paths. Only a central pocket is free in the first
// yard. In the second, a fixed 12 px leader offset lands on the opposite wall.
for(const depth of [30,3]){
 const d=yard(30,depth,'loop'),project=p=>({x:100+4*p.x,y:100+4*p.z});
 const occupied=depth===30?[{x:160,y:115,w:160,h:18},{x:160,y:205,w:160,h:18}]:[];
 const hits=ref.groundLabels(d,[0,1,2,3],project,{left:0,right:320,top:0,bottom:320},occupied,true);
 checkSides(hits,p=>({x:(p.x-100)/4,z:(p.y-100)/4}),30,depth,'loop','tight ground');
 assert.equal(!!hits.find(h=>h.text==='室內').target,depth===3);
}
console.log('PASS ground sides at 24 angles and plan on phone and desktop, three yards, straight and L fences, CAD and reversed labels');
