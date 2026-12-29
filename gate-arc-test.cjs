'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const materials=require('./fence-materials.js'),create=require('./reference-drawing.js');
const ref=create({length:(e,s)=>Math.hypot(s.nodes[e.a].x-s.nodes[e.b].x,s.nodes[e.a].z-s.nodes[e.b].z),outputEnabled:()=>true});
const studio=read('studio.html').match(/<script>([\s\S]*?)<\/script>/)[1];
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const nodes={},events={},labels=[],dashes=[],fills=[],noop=()=>{};
const ctx=new Proxy({measureText:t=>({width:t.length*10}),fillText:(text,x,y)=>labels.push({text,x,y}),
 setLineDash:d=>{if(d.length)dashes.push(d.join());},
 createLinearGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]??noop,
 set:(obj,k,v)=>{if(k==='fillStyle')fills.push(v);return true;}});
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
run('W=390;H=300;sync=()=>{if(state.edges[selected])syncGateDirection(state.edges[selected]);};');
const bridge=c.window.surveyStudioBridge;
const input=json('sample()');
const gate={...input.edges[1],a:0,b:1,gateType:'single',angle:0,direction:-1};
const design={...input,nodes:[{x:0,z:0},{x:4,z:0},{x:4,z:4},{x:0,z:4},{x:8,z:0},{x:11,z:0}],
 edges:[[0,1],[2,1],[2,3],[0,3],[4,5]].map(([a,b],i)=>({...((i===1||i===4)?gate:input.edges[0]),a,b}))};
// 2026-12-30 之前的案件可能存有室內外標記，圖上一律不再顯示。
const marked=structuredClone(design);
marked.edges.forEach((e,i)=>{e.indoorSide=[1,-1,1,-1,1][i];});
marked.edges[0].indoorAnchor=true;
const words=/室內|室外|內開|外開/;
const plan=d=>ref.cadSVG(d,0,{front:false,plan:true,specifications:false});
const svg=plan(design);
assert.equal((svg.match(/data-swing-arc="true"/g)||[]).length,2);
assert.match(svg,/data-swing-arc="true"[^>]*stroke-dasharray/);
assert.doesNotMatch(svg,/data-swing-arrow|data-ground-label/);
assert.doesNotMatch(svg,words);
assert.equal(plan(marked),svg,'old marks do not change the drawing');
assert.equal(JSON.stringify(materials.accessoryCount(marked)),JSON.stringify(materials.accessoryCount(design)));
for(const gateType of ['single','double','sliding'])for(const hingeSide of ['left','right'])for(const direction of [-1,1]){
 const e={...gate,gateType,hingeSide,direction};
 const paths=ref.swingArcs(design,e);
 assert.equal(paths.length,gateType==='sliding'?0:gateType==='double'?2:1);
 for(const path of paths){
  assert.equal(path[0].z,0);
  assert.equal(Math.sign(path.at(-1).z),-direction);
 }
 assert.equal(e.angle,0);
}
console.log('PASS dashed swing arcs only, single/double/sliding directions, old side marks ignored in drawings and accessories');
function reset(d,mode){
 c.fixture=structuredClone(d);
 labels.length=0;dashes.length=0;fills.length=0;
 run('state=fixture;selected=0;history=[];future=[];view="'+mode+'";sync();fit()');
}
const html=read('studio.html');
assert.doesNotMatch(html,/markIndoor|標室內|往室內開/);
for(const [w,h] of [[390,300],[1280,800]])for(const view of ['plan','three'])for(let k=0;k<(view==='plan'?1:16);k++){
 const where=[w,h,view,k].join(' ');
 run('W='+w+';H='+h+';yaw='+k*Math.PI/8);
 const shots=[design,marked].map(d=>{
  reset(d,view);
  return JSON.stringify([labels,dashes,fills]);
 });
 assert.equal(shots[0],shots[1],where+' old marks leave the picture alone');
 assert.ok(!labels.some(l=>words.test(l.text)),where);
 assert.equal(dashes.filter(d=>d==='6,3').length,2,where+' one dashed arc per leaf');
 assert.ok(!fills.includes('#cef0d7')&&!fills.includes('#a13e0b'),where+' no ground tint or arrowhead');
 const tips=json('state.edges.flatMap(e=>swingArcs(state,e)).map(path=>project(path.at(-1)))');
 if(w===1280)for(const tip of tips)for(const dim of labels.filter(l=>l.text.includes('段')))
  assert.ok(Math.abs(dim.x-tip.x)>dim.text.length*5+7||Math.abs(dim.y-5-tip.y)>13,where+' dimension clears the arc end');
}
run('W=390;H=300;yaw=.9');
reset({...marked,edges:[{...marked.edges[4],a:0,b:1}]},'plan');
assert.deepEqual(nodes.direction.options.map(o=>[o.value,o.textContent]),[['-1','內開'],['1','外開']]);
assert.equal(nodes.direction.value,'-1');
nodes.direction.value='1';events['direction-change']();
assert.equal(run('state.edges[0].direction'),1);assert.equal(run('state.edges[0].angle'),45);
assert.equal(json('exportDesign(state)').edges[0].indoorSide,1,'marks already in a case are kept');
for(const end of ['a','b']){
 run('activeEnd="'+end+'";add("gate")');
 assert.equal(run('state.edges.at(-1).direction'),-1);
 assert.equal(run('state.edges.at(-1).indoorSide'),undefined);
 run('undo()');
}
const drawings=[];
c.document.createElement=()=>({getContext:()=>new Proxy({drawImage:()=>drawings.push([...labels]),measureText:ctx.measureText},{get:(o,k)=>o[k]||noop})});
run('commitEditor=()=>true');
for(const view of ['plan','three']){
 reset(marked,view);
 const before=json('state');
 for(const capture of ['captureStudioProposal','captureCurrentViewPage']){
  labels.length=0;
  run(capture+'()');
  assert.ok(drawings.at(-1).length);
  assert.ok(!drawings.at(-1).some(l=>words.test(l.text)));
  assert.deepEqual(json('state'),before);
 }
}
console.log('PASS studio plan and 16 rotations show dashed arcs without side words, tint or arrowheads; direction menu, new gates, old marks, proposal and PDF pages');
const app=read('app.js'),survey={sqFenceMaterials:materials,window:{},document:{getElementById:element},localStorage:storage,structuredClone};
vm.createContext(survey);
vm.runInContext(app.slice(0,app.indexOf("document.addEventListener('change'"))+
 '\nupdate=()=>{};globalThis.api={get:()=>data,set:s=>data=s,design,render,estimate,quote,insertSegment,validate,migrate};',survey);
const api=survey.api,totals=JSON.stringify([api.estimate(),api.quote()]),before=api.design();
const old=structuredClone(api.get());
old.segments.forEach((s,i)=>{s.indoorSide=i%2?1:-1;});
old.segments[0].indoorAnchor=true;
api.set(api.validate(api.migrate(JSON.parse(JSON.stringify(old)))));
api.render();
assert.match(nodes.segments.innerHTML,/>內開/);assert.doesNotMatch(nodes.segments.innerHTML,/室內|室外/);
assert.equal(JSON.stringify([api.estimate(),api.quote()]),totals);
assert.deepEqual(api.design().nodes,before.nodes);
assert.deepEqual(api.design().edges.map(e=>[e.direction,e.angle]),before.edges.map(e=>[e.direction,e.angle]));
assert.deepEqual(api.get().segments.map(s=>s.indoorSide),old.segments.map(s=>s.indoorSide));
const confirmation=require('./confirmation.js');
assert.deepEqual(confirmation.drawings(api.design(),true),confirmation.drawings(before,true));
for(const internal of [false,true])assert.ok(confirmation.drawings(api.design(),!internal).every(d=>!words.test(d.svg)));
const added=api.insertSegment('gate');
assert.equal(api.design().edges[added].direction,-1);
assert.equal(api.get().segments[added].indoorSide,undefined);
const token=bridge.save(storage,api.design()),transferred=bridge.load(storage,token,c.validate);
bridge.consume(storage,token);
assert.equal(String(transferred.edges.map(e=>e.direction)),String(api.design().edges.map(e=>e.direction)));
console.log('PASS older survey cases open with the same geometry, directions, quote and customer drawings');
