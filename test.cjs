const fs=require('fs'),vm=require('vm'),assert=require('assert');let src=fs.readFileSync(require('path').join(__dirname,'app.js'),'utf8');src=src.slice(0,src.indexOf("document.addEventListener('change'"));src+='\n globalThis.api={fresh,design,estimate,lines,quote,validate,migrate,validatePhotos,blankDesign,insertSegment,removeSegment,restoreSegment,set:x=>data=x};';const context={sqFenceMaterials:require('./fence-materials.js'),document:{getElementById:()=>({})},localStorage:{getItem:()=>null},structuredClone};vm.createContext(context);vm.runInContext(src,context);const a=context.api;let x=a.fresh();x.segments[1].base='buried';x.segments[2].base='buried';x.segments[0].length=150;x.segments[0].base='direct';x.segments[0].meshChoice='正2英吋';x.segments[0].mesh=50.8;x.segments[0].excavator='需要怪手';a.validate(x);a.set(x);assert.equal(a.estimate().total,166);assert.equal(a.estimate().posts,83);assert.equal(a.estimate().direct,76);const d=a.design();assert.equal(d.nodes[1].x,150);assert.equal(d.edges[0].meshChoice,'正2英吋');assert.equal(d.edges[0].base,'direct');assert.equal(d.edges[0].depth,.5);assert.equal(d.edges[0].excavator,'需要怪手');x.segments=Array.from({length:100},(_,i)=>({...a.fresh().segments[0],length:5,turn:i%2?37:-22}));a.validate(x);a.set(x);assert.equal(a.design().edges.length,100);assert.equal(a.estimate().total,500);const old=a.fresh();delete old.segments[0].meshChoice;old.segments[0].depth=.45;delete old.rates.direct;const restored=a.migrate(old);assert.equal(restored.segments[0].depth,.45);assert.equal(restored.rates.direct,0);console.log('PASS long route, 100 bends, direct burial, mesh names, excavator export, preservation of old drafts');
require('./quote-photo-test.cjs');require('./material-test.cjs');require('./quote-units-test.cjs');require('./mesh-presets-test.cjs');require('./height-scale-test.cjs');require('./gate-frame-test.cjs');require('./gate-arc-test.cjs');require('./studio-output-test.cjs');require('./confirmation-share-test.cjs');require('./fitting-library-test.cjs');require('./output-compression-test.cjs');require('./gate-parameters-test.cjs');require('./gate-top-fill-test.cjs');
let byLength=a.fresh();byLength.segments[0].length=150;byLength.segments[1].length=20;a.set(byLength);assert.equal(a.estimate().mesh,170);byLength.segments[0].height=3;byLength.segments[1].height=1.2;assert.equal(a.estimate().mesh,170);console.log('PASS: mesh counts 170m, excludes gate, unchanged when heights differ');

const machine=a.fresh();a.set(machine);const initial=a.quote().total;assert.ok(!a.lines().some(line=>line.key==='excavatorTransport'));machine.pricing.excavatorShifts=1.5;machine.pricing.excavatorRate=8000;machine.pricing.excavatorTransport=3000;machine.segments[0].excavator='需要怪手';machine.segments[1].excavator='需要怪手';assert.equal(a.quote().excavatorSubtotal,15000);assert.equal(a.lines().find(line=>line.key==='excavatorTransport').rate,3000);assert.equal(a.quote().total-initial,15750);assert.equal(a.lines().filter(l=>l.key==='excavatorWork')[0].qty,1.5);const legacy=a.fresh();delete legacy.pricing.excavatorShifts;delete legacy.pricing.excavatorRate;delete legacy.pricing.excavatorTransport;legacy.pricing.extra=900;assert.equal(a.migrate(legacy).pricing.extra,900);assert.equal(legacy.pricing.excavatorShifts,0);const loaded=JSON.parse(JSON.stringify(machine));a.set(a.validate(a.migrate(loaded)));assert.equal(a.quote().excavatorSubtotal,15000);machine.pricing.excavatorRate=-1;assert.throws(()=>a.validate(machine));console.log('PASS excavator half shift, transport, tax, no duplicate segment charging, old file migration and round trip');

const route=a.blankDesign();a.set(route);assert.equal(route.segments.length,1);assert.equal(a.estimate().gates,0);const gateIndex=a.insertSegment('gate',0);assert.equal(gateIndex,1);assert.equal(a.estimate().gates,1);route.segments[1].turn=-135;route.segments[1].note='保留此門';a.removeSegment(1);route.project.client='刪除後的修改';assert.equal(a.estimate().gates,0);assert.equal(a.restoreSegment(),true);assert.equal(a.estimate().gates,1);assert.equal(route.segments[1].turn,-135);assert.equal(route.segments[1].note,'保留此門');assert.equal(route.project.client,'刪除後的修改');assert.equal(a.restoreSegment(),false);for(const angle of [15,30,45,60,90,120,135,150,180,-15,-30,-45,-60,-90,-120,-135,-150,22.5]){route.segments[1].turn=angle;a.validate(route)}assert.equal(a.design().edges.length,2);console.log('PASS: new design, insert gate, undo deletion without losing edits, preset and custom angles');

const photographed=a.fresh();const firstSegment=photographed.segments[0].id;photographed.photos=[{id:'test-photo',name:'test.jpg',caption:'排水溝位置',segmentId:firstSegment,dataUrl:'data:image/jpeg;base64,/9j/'}];a.validate(photographed);a.set(photographed);a.insertSegment('gate',0);assert.equal(photographed.photos[0].segmentId,firstSegment);assert.notEqual(photographed.segments[1].id,firstSegment);a.removeSegment(0);assert.equal(photographed.photos.length,1);a.restoreSegment();assert.equal(photographed.segments[0].id,firstSegment);const photoRoundTrip=a.validate(a.migrate(JSON.parse(JSON.stringify(photographed))));assert.equal(photoRoundTrip.photos[0].caption,'排水溝位置');assert.equal(photoRoundTrip.photos[0].dataUrl,'data:image/jpeg;base64,/9j/');assert.throws(()=>a.validatePhotos([{...photographed.photos[0],dataUrl:'data:image/svg+xml;base64,PHN2Zz4='}]));assert.throws(()=>a.validatePhotos(Array.from({length:21},(_,i)=>({...photographed.photos[0],id:'p'+i}))));const oldPhotoCase=a.fresh();delete oldPhotoCase.photos;for(const s of oldPhotoCase.segments)delete s.id;a.migrate(oldPhotoCase);assert.equal(oldPhotoCase.photos.length,0);assert.ok(oldPhotoCase.segments.every(s=>s.id));console.log('PASS photo validation, old files, stable segment links, deletion restoration and JSON round trip');

const root=require('path').join(__dirname),studio=fs.readFileSync(root+'/studio.html','utf8');
for(const script of studio.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
const studioScript=studio.match(/<script>([\s\S]*?)<\/script>/)[1];
const postSource=studioScript.match(/^const mix=[^\n]+/m)[0]+'\n'+studioScript.match(/^function allPosts\([^\n]+/m)[0]+'\n';
const joinSource=studioScript.slice(studioScript.indexOf('function findNearUnjoinedEndpoints('),studioScript.indexOf('function syncNearJoinBanner('));
const slidingSource=studioScript.slice(studioScript.indexOf('// Sliding gate drawing and direct manipulation.'),studioScript.indexOf('function drawGate('));
{const kbFixture=a.design(),kbDoc={open:false,querySelector(){return this.open?{}:null}},kb={document:kbDoc,console,validate:s=>s,persist(){},sync(){},draw(){},toast(){}};vm.createContext(kb);vm.runInContext('let state='+JSON.stringify(kbFixture)+';let selected=0,history=[],future=[],drag=null,snapEnabled=true;const clone=o=>JSON.parse(JSON.stringify(o));function endDrag(){drag=null;}'+joinSource+studioScript.match(/function change\([^\n]+/)[0]+studioScript.match(/function undo\([^\n]+/)[0]+studioScript.match(/function deleteSelectedSegment\([^\n]+/)[0]+studioScript.match(/function handleStudioShortcut\([^\n]+/)[0],kb);
const kbSnapshot=()=>JSON.parse(vm.runInContext('JSON.stringify({state,selected,history:history.length,future:future.length})',kb));
const kbKey=(key,extra={})=>{let prevented=false;const event={key,target:{tagName:'CANVAS',closest:()=>null},preventDefault(){prevented=true},...extra};kb.event=event;vm.runInContext('handleStudioShortcut(event)',kb);return prevented;};const kbInitial=kbSnapshot();assert.ok(kbInitial.state.edges.length>0);
assert.equal(kbKey('Delete'),true);assert.deepEqual(kbSnapshot().state.edges,kbInitial.state.edges.slice(1));assert.equal(kbSnapshot().history,1);assert.equal(kbKey('z',{ctrlKey:true}),true);assert.deepEqual(kbSnapshot().state,kbInitial.state);assert.equal(kbKey('y',{ctrlKey:true}),true);assert.equal(kbSnapshot().state.edges.length,kbInitial.state.edges.length-1);kbKey('z',{ctrlKey:true});kbKey('Z',{ctrlKey:true,shiftKey:true});assert.equal(kbSnapshot().state.edges.length,kbInitial.state.edges.length-1);kbKey('z',{metaKey:true});assert.deepEqual(kbSnapshot().state,kbInitial.state);kbKey('Z',{metaKey:true,shiftKey:true});kbKey('z',{ctrlKey:true});
const kbBeforeGuards=kbSnapshot();for(const extra of [{repeat:true},{isComposing:true},{keyCode:229},{altKey:true},{ctrlKey:true},{metaKey:true},{shiftKey:true},{defaultPrevented:true},{target:{tagName:'INPUT'}},{target:{tagName:'SELECT'}},{target:{tagName:'TEXTAREA'}},{target:{isContentEditable:true}},{target:{tagName:'SPAN',closest:()=>({})}}]){kbKey('Delete',extra);assert.deepEqual(kbSnapshot(),kbBeforeGuards);}for(const key of ['z','y']){assert.equal(kbKey(key,{ctrlKey:true,target:{tagName:'INPUT'}}),false);assert.deepEqual(kbSnapshot(),kbBeforeGuards);}kbDoc.open=true;assert.equal(kbKey('Delete'),false);assert.equal(kbKey('z',{ctrlKey:true}),false);assert.deepEqual(kbSnapshot(),kbBeforeGuards);kbDoc.open=false;assert.equal(kbKey('Backspace'),false);while(kbSnapshot().state.edges.length)kbKey('Delete');assert.equal(kbSnapshot().selected,-1);const noEdges=kbSnapshot();kbKey('Delete');assert.deepEqual(kbSnapshot(),noEdges);kbKey('z',{ctrlKey:true});assert.equal(kbSnapshot().state.edges.length,1);assert.ok(studio.includes("$('delete').onclick=deleteSelectedSegment;$('deleteTop').onclick=deleteSelectedSegment;"));assert.ok(studio.includes("$('deleteTop').disabled=!e"));console.log('PASS toolbar delete and keyboard share one action; Delete undo/redo/Cmd/Shift-Z, input/IME/dialog/repeat guards, empty design and restoration');}
// Exercise the studio's actual edit, load, pointer and history handlers with a 390 px plan.
async function checkStudioAutoJoin(design){
 const events={},fields={},messages=[],writes=[];
 for(const id of ['scene','project','length','wallHeight','endpointHelp','nearJoinBanner','nearJoinText','autoJoinNearBtn','autoSnap','detachA','detachB','detachBoth','undo','redo','extend','independent','fit','save','import','file']){
  fields[id]={dataset:{},style:{},closest:()=>null,addEventListener(type,fn){events[id+'.'+type]=fn;}};
 }
 Object.assign(fields.scene,{getContext:()=>({}),getBoundingClientRect:()=>({left:0,top:0}),focus(){},setPointerCapture(){}});
 const old=structuredClone(design);
 old.nodes[4].z=-.003; // Even <= 5 mm must remain detached when opening an old design.
 const c={document:{getElementById:id=>fields[id]},window:{matchMedia:()=>({matches:false})},sqFenceMaterials:require('./fence-materials.js'),
  localStorage:{getItem:()=>JSON.stringify(old),setItem:(key,value)=>writes.push(JSON.parse(value))},
  toast:t=>messages.push(t),draw(){},fit(){},syncEndpointTools(){},setInteraction(){},slidingGateAt:()=>-1};
 c.window.createFenceReference=require('./reference-drawing.js');
 vm.createContext(c);
 const run=code=>vm.runInContext(code,c),line=start=>studioScript.split(/\r?\n/).find(l=>l.startsWith(start))+'\n';
 const section=(start,end)=>studioScript.slice(studioScript.indexOf(start),studioScript.indexOf(end));
 run(studioScript.slice(0,studioScript.indexOf('function toast('))+
  section('const clone=o=>','function fit(')+line('function allPosts(')+
  section('function endpointShared(','function syncEndpointTools(')+
  section('function editorValue(','function applyStyle(')+
  section('function finishSlidingDrag(','function setSlidingOpening(')+
  ['function distance(','function edgeAt(','function nodeAt(','canvas.addEventListener(\'pointerdown\'','canvas.addEventListener(\'pointermove\'','function endDrag(',
   "for(const k of Object.keys(defaults)){const el=$(k);if(!el)continue;el.addEventListener", "$('length').addEventListener","$('project').addEventListener","$('detachA').onclick",
   "function addTopComponent(","function splitSelected(","function deleteSelectedSegment(","if($('autoJoinNearBtn'))","$('save').onclick"].map(line).join('')+
  'const external=('+studioScript.match(/applyExternalState:(next=>\{.*?\}),validate/)[1]+');'+
  `function sync(){
    const e=state.edges[selected];$('project').value=state.name;
    if(e){$('length').value=$('length').dataset.syncedValue=String(e.style==='gate'?gateDisplayedWidth(e):length(e).toFixed(2));$('wallHeight').value=String((e.wallHeight||0)*100);}
    syncNearJoinBanner();
   }
   W=390;H=300;center={x:4,z:0};view='plan';scale=100;interactionMode='edit';sync();`);
 const snapshot=()=>JSON.parse(run('JSON.stringify(state)'));
 const reset=(d=design,index=0)=>{
  c.fixture=structuredClone(d);
  run('state=validate(fixture);history=[];future=[];activeEnd="b";selected='+index+';sync();');
  messages.length=writes.length=0;
 };
 const resize=value=>{fields.length.value=String(value);events['length.change']();};
 const pointer=(type,x)=>events['scene.pointer'+type]({button:0,pointerId:1,clientX:195+(x-4)*run('scale'),clientY:150,preventDefault(){}});
 const joined=()=>run('state.edges[0].b===state.edges[1].a');
 function checkUndo(before){
  const after=snapshot();
  assert.equal(run('history.length'),1);
  assert.deepStrictEqual(writes,[after]);
  fields.undo.onclick();run('sync();draw()');
  assert.deepStrictEqual(snapshot(),before);
  assert.deepStrictEqual(writes.at(-1),before);
  fields.redo.onclick();assert.deepStrictEqual(snapshot(),after);
  fields.undo.onclick();assert.deepStrictEqual(snapshot(),before);
 }
 assert.deepStrictEqual(snapshot().nodes,old.nodes);
 assert.equal(run('state.edges[1].b===state.edges[2].a'),false);
 assert.equal(fields.nearJoinBanner.hidden,false);assert.equal(writes.length,0);
 fields.file.files=[{text:async()=>JSON.stringify(old)}];
 run('state=sample()');
 await fields.file.onchange();
 assert.equal(messages.at(-1),'設計已載入');assert.equal(run('state.edges[2].a'),4);
 assert.equal(joined(),false);assert.equal(fields.nearJoinBanner.hidden,false);
 c.incoming=structuredClone(old);run('state=sample();external(incoming)');
 assert.deepStrictEqual(snapshot(),old);assert.deepStrictEqual(c.incoming,old);
 assert.equal(run('commitEditor()'),true);assert.equal(joined(),false);
 fields.project.value='renamed';events['project.change']();assert.equal(joined(),false);
 assert.equal(run('state.edges[2].a'),4);
 reset();assert.equal(run('allPosts().length'),8);
 resize(3.8); // Exactly 20 cm, including floating point rounding.
 assert.ok(joined());assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.5);
 assert.equal(run('allPosts().length'),6);assert.equal(fields.nearJoinBanner.hidden,true);
 assert.deepStrictEqual(messages,['已自動接合，立柱少了 2 支。']);
 checkUndo(design);assert.equal(fields.nearJoinBanner.hidden,false);
 reset();fields.length.value='3.85';assert.ok(run('commitEditor()'));assert.ok(joined());checkUndo(design);
 reset(design,1);resize(1.6);assert.ok(joined());
 assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.6);checkUndo(design);
 reset();pointer('down',design.nodes[1].x);pointer('up',design.nodes[1].x);
 assert.deepStrictEqual(snapshot(),design);assert.equal(writes.length,0);
 reset();fields.autoJoinNearBtn.onclick();assert.ok(joined());checkUndo(design);
 reset();fields.autoSnap.checked=false;fields.autoSnap.onchange();resize(3.8);assert.equal(joined(),false);
 fields.autoSnap.checked=true;fields.autoSnap.onchange();assert.equal(joined(),false);
 reset(design,2);fields.extend.onclick();assert.equal(snapshot().edges.length,4);
 assert.ok(joined());assert.match(messages.at(-1),/少了 2 支/);checkUndo(design);
 reset(design,2);run('deleteSelectedSegment()');assert.equal(snapshot().edges.length,2);
 assert.ok(joined());assert.deepStrictEqual(messages,['已自動接合，立柱少了 1 支。']);checkUndo(design);
 const pair=structuredClone(design);pair.edges.pop();pair.nodes.length=4;pair.nodes[1].x=3.4;
 const route=structuredClone(pair);route.nodes[1].x=4;route.nodes[2].x=8.2;route.nodes[3]={x:8.2,z:4};
 route.edges[1]={...route.edges[0],a:2,b:3};
 // Moving the end of a 4 m fence sideways makes one extra bay, offsetting the shared post.
 reset(route);run('addTopComponent("double")');
 assert.equal(run('state.edges[2].b===state.edges[1].a'),true);
 assert.deepStrictEqual(messages,['已自動接合，立柱數量不變。']);checkUndo(route);
 route.nodes[3].z=3.9;
 reset(route);run('addTopComponent("double")');
 assert.equal(run('state.edges[2].b===state.edges[1].a'),true);
 assert.equal(run('gateDisplayedWidth(state.edges[2])'),4);
 assert.deepStrictEqual(messages,['已自動接合，立柱少了 1 支。']);checkUndo(route);
 const short=structuredClone(pair);short.nodes[0].x=3.6;short.nodes[1].x=4.3;
 reset(short);resize(.55);assert.equal(joined(),false,'joining would shorten a segment below 0.5 m');
 assert.ok(Math.abs(run('length(state.edges[0])')-.55)<1e-8);checkUndo(short);
 reset(pair);pointer('down',3.4);pointer('move',3.8);
 assert.equal(joined(),false);assert.equal(run('snapCandidate'),2);
 assert.equal(messages.length,0);assert.equal(writes.length,0);
 pointer('up',3.8);assert.ok(joined());assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.5);
 assert.deepStrictEqual(messages,['已自動接合，立柱少了 1 支。']);checkUndo(pair);
 // Older cases may still carry hidden side marks. Joining never uses or rewrites them.
 const marked=structuredClone(pair);
 Object.assign(marked.edges[0],{indoorSide:1,indoorAnchor:true});
 Object.assign(marked.edges[1],{a:3,b:2,direction:1});
 reset(marked);pointer('down',3.4);pointer('move',3.9);
 pointer('up',3.9);
 const [fence,gate]=snapshot().edges;
 assert.equal(fence.b,gate.b);assert.equal(fence.indoorAnchor,true);
 assert.equal(fence.indoorSide,1);assert.equal(gate.indoorSide,undefined);assert.equal(gate.direction,1);
 assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.5);
 assert.deepStrictEqual(messages,['已自動接合，立柱少了 1 支。']);checkUndo(marked);
 const extension=structuredClone(design);
 Object.assign(extension.edges[2],{indoorSide:-1,indoorAnchor:true});
 reset(extension,2);fields.extend.onclick();
 assert.deepStrictEqual(snapshot().edges.map(e=>e.indoorSide),[undefined,undefined,-1,undefined]);
 assert.equal(snapshot().edges[1].direction,1);
 assert.deepStrictEqual(messages,['已自動接合，立柱少了 2 支。']);checkUndo(extension);
 console.log('PASS studio automatic joins preserve gate swing and leave older side marks alone on release and extension with one undo');
 reset(pair);pointer('down',3.4);pointer('move',3.9);pointer('cancel',3.9);
 assert.deepStrictEqual(snapshot(),pair);assert.equal(run('history.length'),0);
 reset(pair);run('scale=40');pointer('down',3.4);pointer('move',3.7);pointer('up',3.7);
 assert.equal(joined(),false);assert.equal(messages.length,0);
 reset(pair);resize(3.7999);assert.equal(joined(),false);
 const wall=structuredClone(pair);wall.edges[0].wallHeight=.5;
 reset(wall);resize(4);assert.equal(joined(),false);assert.equal(messages.length,0);
 fields.wallHeight.value='0';events['wallHeight.change']();assert.ok(joined());
 assert.match(messages.at(-1),/數量不變/);
 fields.detachB.onclick();assert.equal(joined(),false);
 reset(wall);pointer('down',3.4);pointer('move',3.9);pointer('up',3.9);assert.equal(joined(),false);
 const gates=structuredClone(pair);gates.edges[0]={...gates.edges[1],a:0,b:1};
 reset(gates);resize(3.8);assert.equal(joined(),false);
 assert.equal(run('gateDisplayedWidth(state.edges[0])'),3.8);
 assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.5);
 const sample=JSON.parse(run('JSON.stringify(validate(sample()))'));
 const withHole=structuredClone(sample);
 withHole.nodes.unshift({x:100,z:100});
 for(const edge of withHole.edges){edge.a++;edge.b++;}
 for(const layout of [sample,withHole])for(const index of [0,2])for(const target of [4.1,3.9,3.8,4.2]){
  reset(layout,index);
  assert.equal(run('allPosts().length'),8);
  const opening=run('gateDisplayedWidth(state.edges[1])');
  if(target===3.9){fields.length.value='3.90';assert.ok(run('commitEditor()'));}
  else resize(target);
  assert.equal(Number(fields.length.value),target,'微調第 '+(index+1)+' 段後須保留輸入值');
  assert.equal(run('gateDisplayedWidth(state.edges[1])'),opening);
  assert.ok(run('state.edges.every((e,i)=>!i||e.a===state.edges[i-1].b)'));
  assert.ok(run('state.edges.every((e,i)=>Math.abs(length(e)-(i===selected?'+target+':4))<1e-8)'));
  assert.equal(run('allPosts().length'),target>4?9:8);
  assert.ok(!messages.some(t=>t.includes('少了')),'原本共用的柱子不能重算為節省');
  assert.equal(fields.nearJoinBanner.hidden,true);
  checkUndo(layout);
 }
 reset(sample,2);resize(4.21);
 assert.equal(Number(fields.length.value),4.21);
 assert.notEqual(snapshot().edges[2].b,snapshot().edges[3].a);
 assert.deepStrictEqual(snapshot().nodes.slice(0,5),sample.nodes);checkUndo(sample);
 reset(sample,2);fields.autoSnap.checked=false;fields.autoSnap.onchange();resize(3.9);
 assert.notEqual(snapshot().edges[2].b,snapshot().edges[3].a);
 assert.deepStrictEqual(snapshot().nodes.slice(0,5),sample.nodes);checkUndo(sample);
 fields.autoSnap.checked=true;fields.autoSnap.onchange();
 const connected=structuredClone(pair);connected.edges[0].b=connected.edges[1].a;
 reset(connected);run('scale=100');
 pointer('down',4);pointer('move',4.1);
 assert.equal(joined(),false);assert.equal(messages.length,0);
 pointer('up',4.1);
 assert.ok(joined());assert.equal(run('gateDisplayedWidth(state.edges[1])'),1.5);
 assert.deepStrictEqual(messages,['已自動接合，立柱數量不變。']);checkUndo(connected);
 // One real gap closes while the longer first fence needs a new intermediate post.
 const gap=structuredClone(sample);
 gap.edges[3].a=gap.nodes.push({x:6.1,z:0})-1;gap.nodes[4].x=6.1;
 reset(gap);assert.equal(run('allPosts().length'),9);resize(4.1);
 assert.equal(Number(fields.length.value),4.1);
 assert.equal(snapshot().edges[2].b,snapshot().edges[3].a);
 assert.equal(run('allPosts().length'),9);
 assert.deepStrictEqual(messages,['已自動接合，立柱數量不變。']);checkUndo(gap);
 const differentWall=structuredClone(sample);differentWall.edges[3].wallHeight=.5;
 reset(differentWall,2);resize(3.9);
 assert.notEqual(snapshot().edges[2].b,snapshot().edges[3].a);
 assert.deepStrictEqual(snapshot().nodes.slice(0,5),sample.nodes);checkUndo(differentWall);
 for(const layout of [sample,withHole]){
  const loop=structuredClone(layout);
  loop.edges.push({...loop.edges[3],a:loop.edges[3].b,b:loop.edges[0].a});
  reset(loop,2);resize(3.9);
  assert.equal(Number(fields.length.value),3.9);
  assert.equal(snapshot().edges[2].b,snapshot().edges[3].a);
  assert.deepStrictEqual(snapshot().nodes[loop.edges[2].a],loop.nodes[loop.edges[2].a]);
  assert.equal(run('length(state.edges[1])'),4);checkUndo(loop);
  reset(loop);resize(4.1);
  assert.equal(Number(fields.length.value),4.1);assert.ok(joined());
  assert.equal(run('gateDisplayedWidth(state.edges[1])'),3.9109);
  assert.deepStrictEqual(snapshot().nodes[loop.edges[0].a],loop.nodes[loop.edges[0].a]);
  assert.equal(snapshot().edges[1].b,snapshot().edges[2].a);checkUndo(loop);
 }
 console.log('PASS studio connected length edits preserve the input, gate and adjoining lengths regardless of unused node IDs, without false savings');
 console.log('PASS studio auto-join on release, resize, add and delete, actual post savings, one undo/redo, load guards, wall, range and gate protections');
}
// Top-level gate creation adds a selected component, preserves the route and remains undoable.
{
const uiElements={},uiBody=new Set(),uiCalls={scroll:0,fit:0};
const uiDocument={body:{classList:{contains:name=>uiBody.has(name),toggle(name,on){on?uiBody.add(name):uiBody.delete(name)}}},getElementById:id=>uiElements[id]??=(id==='scene'?{getContext:()=>({})}:{scrollIntoView(){uiCalls.scroll++}})};
const ui={sqFenceMaterials:require('./fence-materials.js'),document:uiDocument,window:{matchMedia:()=>({matches:ui.mobile})},mobile:false,allowCommit:true,lastToast:'',persist(){},draw(){},toast(t){ui.lastToast=t;},fit(){uiCalls.fit++}};
vm.createContext(ui);
const uiFunctions=['length','round','change','undo','add','applyStyle','segmentDisplayName','syncEditingState','addTopComponent'].map(name=>studioScript.match(new RegExp('^function '+name+'\\([^\\n]+','m'))[0]).join('\n');
vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+';const clone=o=>JSON.parse(JSON.stringify(o));function sync(){syncEditingState();}function commitEditor(){return globalThis.allowCommit;}function setInteraction(mode){interactionMode=mode;syncEditingState();}'+postSource+joinSource+uiFunctions+'\n'+studioScript.match(/\$\('addMeshTop'\)\.onclick=[^\n]+/)[0],ui);
const uiSnapshot=()=>JSON.parse(vm.runInContext('JSON.stringify({state,selected,mode:interactionMode,history:history.length})',ui));
const before=uiSnapshot();uiElements.addGateTop.onclick();let current=uiSnapshot();
assert.equal(current.state.edges.length,before.state.edges.length+1);assert.deepEqual(current.state.edges.slice(0,-1),before.state.edges);assert.deepEqual(current.state.nodes.slice(0,before.state.nodes.length),before.state.nodes);
assert.equal(current.selected,current.state.edges.length-1);assert.equal(current.state.edges.at(-1).gateType,'double');assert.equal(current.mode,'edit');assert.ok(uiBody.has('editing-mode'));assert.ok(uiElements.editingStatus.textContent.includes('雙開大門'));assert.equal(uiCalls.scroll,0);
vm.runInContext('undo()',ui);assert.deepEqual(uiSnapshot().state,before.state);
ui.mobile=true;uiElements.addSlidingTop.onclick();current=uiSnapshot();assert.equal(current.state.edges.at(-1).gateType,'sliding');assert.equal(current.state.edges.at(-1).slideOpen,0);assert.equal(current.state.edges.at(-1).style,'gate');assert.deepEqual(current.state.edges.slice(0,-1),before.state.edges);assert.equal(uiCalls.scroll,1);assert.ok(uiElements.editingStatus.textContent.includes('推拉門'));
const beforeInvalid=uiSnapshot();ui.allowCommit=false;uiElements.addGateTop.onclick();assert.deepEqual(uiSnapshot(),beforeInvalid);
vm.runInContext("state={format:'sq-fence-design',version:1,name:'空白',nodes:[],edges:[]};selected=-1;syncEditingState();",ui);assert.equal(uiElements.editMode.disabled,true);assert.ok(uiElements.editingStatus.textContent.includes('尚未有構件'));
ui.allowCommit=true;uiElements.addSlidingTop.onclick();assert.equal(uiSnapshot().state.edges.length,1);assert.equal(uiElements.editMode.disabled,false);
const beforeMesh=uiSnapshot();uiElements.addMeshTop.onclick();assert.equal(uiSnapshot().state.edges.at(-1).meshOnly,true);assert.deepEqual(uiSnapshot().state.edges.slice(0,-1),beforeMesh.state.edges);vm.runInContext('undo()',ui);assert.deepEqual(uiSnapshot().state,beforeMesh.state);
vm.runInContext("applyStyle('meshOnly',0)",ui);assert.equal(uiSnapshot().state.edges[0].meshOnly,true);vm.runInContext("applyStyle('clamp',0)",ui);assert.equal(uiSnapshot().state.edges[0].meshOnly,false);vm.runInContext("applyStyle('meshOnly',0);applyStyle('gate',0)",ui);assert.equal(uiSnapshot().state.edges[0].meshOnly,false);assert.equal(uiSnapshot().state.edges[0].style,'gate');
// Extend from currently selected segment and A/B endpoint outward along that segment's direction.
vm.runInContext('state=sample();selected=0;activeEnd="a";history=[];future=[];syncEditingState();',ui);
const beforeA=uiSnapshot();
assert.ok(uiElements.editingStatus.textContent.includes('A 端延續'));
uiElements.addGateTop.onclick();
const afterA=uiSnapshot(),newGateA=afterA.state.edges.at(-1);
assert.equal(newGateA.a,beforeA.state.edges[0].a,'new gate attaches to selected segment A end');
assert.ok(afterA.state.nodes[newGateA.b].x<afterA.state.nodes[newGateA.a].x,'extends outward away from B end');
assert.equal(vm.runInContext('activeEnd',ui),'b','activeEnd moves to new segment outer B end');
assert.ok(ui.lastToast.includes('第 1 段 A 端'),'toast confirms extension source');
vm.runInContext('undo()',ui);assert.deepEqual(uiSnapshot().state,beforeA.state);
vm.runInContext('selected=1;activeEnd="b";',ui);
const beforeB=uiSnapshot();
vm.runInContext("add('clamp')",ui);
const afterB=uiSnapshot(),newFenceB=afterB.state.edges.at(-1);
assert.equal(newFenceB.a,beforeB.state.edges[1].b,'new fence attaches to selected segment B end');
assert.ok(afterB.state.nodes[newFenceB.b].x>afterB.state.nodes[newFenceB.a].x,'extends outward along segment 2');
vm.runInContext('undo()',ui);assert.deepEqual(uiSnapshot().state,beforeB.state);
console.log('PASS top gate/sliding actions append without replacing existing segments, select editing mode, undo, mobile editor navigation, invalid edit guard and empty design');
}
{const previousSurvey=JSON.parse(vm.runInContext("JSON.stringify(data)",context));
// Studio endpoint operations and sliding gates must preserve independent geometry/specs.
const geometryContext={document:{getElementById:()=>({getContext:()=>({})})},console};vm.createContext(geometryContext);
const geometrySource=studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+studioScript.match(/function length\([^\n]+/)[0]+studioScript.slice(studioScript.indexOf('function endpointShared('),studioScript.indexOf('function editorValue('));
vm.runInContext(geometrySource+';globalThis.geometry={moveSegmentEndpoint,resizeSegment,detachEndpoint,nearestEndpoint,joinEndpoint,turnEndpoint,findNearUnjoinedEndpoints,autoJoinNearEndpoints,validate};',geometryContext);
{
 const geometry=geometryContext.geometry;
 // Near-miss unjoined endpoints: fence detached by 8.91 cm from gate A, fence detached by 2 cm from gate B.
 const mats=require('./fence-materials.js'),postCount=d=>{const xy=[];for(const e of d.edges)for(const i of [e.a,e.b]){const p=d.nodes[i];if(!xy.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9))xy.push(p);}const k=p=>{const q=xy.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=.005+1e-9)||p;return q.x.toFixed(4)+','+q.z.toFixed(4)+'@'+(p.w||0);};const s=new Set();for(const e of d.edges){const a=d.nodes[e.a],b=d.nodes[e.b],n=e.style==='gate'?1:Math.max(1,Math.ceil((Math.hypot(b.x-a.x,b.z-a.z)-1e-8)/e.spacing));for(let j=0;j<=n;j++)s.add(k({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,w:e.wallHeight||0}));}return s.size;};
 const baseFence={style:'clamp',panelType:'',panelGap:3,wallHeight:0,meshOnly:false,existing:false,railCount:3,railLength:3,topFix:'through',postCap:'',meshFix:'band',height:3,spacing:2,postDia:48.6,postLength:3.5,thickness:1.8,railShape:'round',railDia:30,railThickness:1.4,material:'galv',base:'direct',basePreset:'15',baseSize:15,depth:.5,wire:3.4,mesh:57,meshMat:'galv',meshColor:'green',angle:0,direction:1,brace:true,gateType:'single',slideOpen:0};
 const gSpan=1.5891;
 const nearDesign={format:'sq-fence-design',version:1,name:'near-test',nodes:[
  {x:0,z:0},{x:4-0.0891,z:0},       // edge 0 (fence 1): B detached 8.91 cm from gate A
  {x:4,z:0},{x:4+gSpan,z:0},        // edge 1 (gate, net opening 1.50 m)
  {x:4+gSpan,z:-0.02},{x:4+gSpan,z:-4} // edge 2 (fence 2): A detached 2 cm from gate B
 ],edges:[
  {...baseFence,a:0,b:1},
  {...baseFence,a:2,b:3,style:'gate',height:2,postLength:2.5,postDia:89.1,gateTopFill:'auto'},
  {...baseFence,a:4,b:5}
 ]};
 geometry.validate(nearDesign);
 checkStudioAutoJoin(structuredClone(nearDesign)).catch(error=>{console.error(error);process.exitCode=1;});
 assert.equal(postCount(nearDesign),8,'unjoined gaps > 5 mm count as 2 extra posts');
 const found=geometry.findNearUnjoinedEndpoints(nearDesign);
 assert.equal(found.length,2);
 assert.ok(found.every(p=>p.duplicatesPost));
 const joinedRes=geometry.autoJoinNearEndpoints(nearDesign);
 assert.equal(joinedRes.merged,2);
 assert.equal(geometry.findNearUnjoinedEndpoints(nearDesign).length,0);
 assert.equal(postCount(nearDesign),6,'auto-join merges both gate junctions back to 6 posts');
 // Gate net opening must stay exact (1.50 m) because fence endpoints snap to gate posts.
 const gEdge=nearDesign.edges[1],ga=nearDesign.nodes[gEdge.a],gb=nearDesign.nodes[gEdge.b];
 assert.ok(Math.abs(Math.hypot(gb.x-ga.x,gb.z-ga.z)-gEdge.postDia/1000-1.5)<1e-6,'gate net opening preserved');
 const nearAcc=mats.accessoryCount(nearDesign);
 assert.equal(nearAcc.items.find(i=>i.key==='corner').automatic,1);
 assert.equal(nearAcc.items.find(i=>i.key==='through').automatic,7);
 // Far gap (35 cm > 20 cm) must NOT be auto-joined; single 0.5 m edge must never collapse.
 const farDesign={format:'sq-fence-design',version:1,name:'far',nodes:[{x:0,z:0},{x:0.5,z:0},{x:0.85,z:0},{x:2,z:0}],edges:[{...baseFence,a:0,b:1},{...baseFence,a:2,b:3}]};
 assert.equal(geometry.findNearUnjoinedEndpoints(farDesign).length,0);
 assert.equal(geometry.autoJoinNearEndpoints(farDesign).merged,0);
 console.log('PASS near-endpoint detection, one-click auto-join preserving gate net openings, far-gap guard and corner/through repair');
}
const geometry=geometryContext.geometry;const route=a.design();
for(let i=0;i<route.edges.length;i++)for(const end of ['a','b']){const copy=structuredClone(route),before=structuredClone(copy);geometry.turnEndpoint(copy,i,end,33);for(let j=0;j<copy.edges.length;j++)if(j!==i)for(const side of ['a','b'])assert.deepEqual(copy.nodes[copy.edges[j][side]],before.nodes[before.edges[j][side]]);geometry.validate(copy);}
const joined=structuredClone(route);geometry.detachEndpoint(joined,0,'b');const target=joined.edges[1].a,p=joined.nodes[target];geometry.moveSegmentEndpoint(joined,0,'b',{x:p.x-.2,z:p.z+.1});assert.equal(geometry.nearestEndpoint(joined,0,'b',joined.nodes[joined.edges[0].b],.4),target);assert.equal(geometry.joinEndpoint(joined,0,'b',target),true);assert.equal(joined.edges[0].b,joined.edges[1].a);geometry.resizeSegment(joined,0,10);assert.notEqual(joined.edges[0].b,joined.edges[1].a);assert.deepEqual(joined.nodes[joined.edges[1].a],route.nodes[route.edges[1].a]);
const slidingCase=a.fresh();slidingCase.segments.at(-1).gate='sliding';slidingCase.segments.at(-1).slideOpen=50;slidingCase.segments.at(-1).direction=-1;a.validate(slidingCase);a.set(slidingCase);const slidingDesign=a.design();geometry.validate(slidingDesign);assert.equal(slidingDesign.edges.at(-1).gateType,'sliding');assert.equal(slidingDesign.edges.at(-1).slideOpen,50);assert.equal(a.estimate().mesh,32);assert.throws(()=>a.validate({...slidingCase,segments:slidingCase.segments.map(s=>({...s,slideOpen:101}))}));
let movingPanel;geometryContext.panel=(p,q)=>movingPanel={p,q};geometryContext.tube=()=>{};geometryContext.polygon=()=>{};vm.runInContext('const clone=o=>JSON.parse(JSON.stringify(o));state='+JSON.stringify(slidingDesign)+';'+slidingSource+studioScript.match(/^const mix=[^\n]+/m)[0]+studioScript.match(/^const lift=[^\n]+/m)[0]+studioScript.match(/function drawGate\([^\n]+/)[0]+';drawGate(state.edges.at(-1));',geometryContext);const gate=slidingDesign.edges.at(-1),ga=slidingDesign.nodes[gate.a],gb=slidingDesign.nodes[gate.b];assert.ok(Math.abs(movingPanel.p.x-(ga.x-(gb.x-ga.x)*.5))<1e-8);assert.ok(Math.abs(movingPanel.q.z-(gb.z-(gb.z-ga.z)*.5))<1e-8);
console.log('PASS studio A/B endpoints isolated, resize detaches shared points, snap joins without moving neighbors, sliding gate validation/transfer/mesh exclusion and translated geometry');a.set(previousSurvey); }
const studioContext={sqFenceMaterials:require('./fence-materials.js'),window:{},document:{getElementById:()=>({getContext:()=>({})})}};
vm.createContext(studioContext);
studioContext.window.createFenceReference=require('./reference-drawing.js');vm.runInContext(slidingSource,studioContext);
vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+studioScript.match(/function length\([^\n]+/)[0]+studioScript.slice(studioScript.indexOf('const meshNames='),studioScript.indexOf('const {cadSVG'))+';window.report={validate,customerReport,csv,imageTotalLines};',studioContext);
vm.runInContext(fs.readFileSync(root+'/studio-bridge.js','utf8'),studioContext);
const bridge=studioContext.window.surveyStudioBridge,report=studioContext.window.report;
const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const transferCase=a.fresh();transferCase.segments[0].length=150;transferCase.segments[0].meshChoice='正2英吋';transferCase.segments[0].mesh=50.8;transferCase.segments[0].base='direct';transferCase.segments[0].depth=.8;transferCase.segments[1].turn=-135;transferCase.segments[1].height=2.4;transferCase.segments[2].gate='single';a.set(transferCase);
const token=bridge.save(storage,a.design()),loadedDesign=bridge.load(storage,token,report.validate);
assert.equal(loadedDesign.nodes[1].x,150);assert.equal(loadedDesign.edges[1].height,2.4);assert.equal(loadedDesign.edges[2].gateType,'single');
const customerCSV=report.csv(loadedDesign);assert.ok(customerCSV.includes('正2英吋'));assert.ok(customerCSV.includes('單獨埋入'));assert.ok(customerCSV.includes('單開大門'));assert.ok(report.imageTotalLines(loadedDesign,{total:'166 m',posts:'83 支',area:'162 m',gates:'1 組'}).includes('菱形網長度 162 m'));
const packetKey='sq-survey-transfer-'+token,packet=JSON.parse(storage.getItem(packetKey));packet.createdAt=0;storage.setItem(packetKey,JSON.stringify(packet));assert.throws(()=>bridge.load(storage,token,report.validate));packet.createdAt=Date.now();packet.design.edges[0].height=99;storage.setItem(packetKey,JSON.stringify(packet));assert.throws(()=>bridge.load(storage,token,report.validate));bridge.consume(storage,token);assert.throws(()=>bridge.load(storage,token,report.validate));assert.throws(()=>bridge.load(storage,'../other-key',report.validate));assert.throws(()=>bridge.save({setItem:()=>{throw Error('QuotaExceeded')}},a.design()));
console.log('PASS 3D bridge, studio validation, long bent routes, independent specs, named mesh, direct burial, single gate, length output, stale/missing/invalid packets and storage failure');


const confirmation=require('./confirmation.js');const confirmCase=a.fresh();confirmCase.notes='現場注意事項';confirmCase.segments[0].note='轉角避開樹木';a.set(confirmCase);const confirmSnapshot={...confirmCase,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote(),photos:[{id:'sample',segmentId:confirmCase.segments[0].id,caption:'參照排水溝',dataUrl:'data:image/jpeg;base64,/9j/'}]};const customerDoc=confirmation.build(confirmSnapshot,false);for(const privateText of ['NT$','單價','怪手施工費'])assert.equal(customerDoc.includes(privateText),false);for(const publicText of ['現場注意事項','轉角避開樹木','待確認','材料規格與數量加總'])assert.ok(customerDoc.includes(publicText));for(const omitted of ['參照排水溝','data:image/jpeg','勘場參照照片'])assert.ok(!customerDoc.includes(omitted));const internalDoc=confirmation.build(confirmSnapshot,true);assert.ok(internalDoc.includes('NT$'));const reportModel=confirmation.model(confirmSnapshot);assert.equal(reportModel.materials.filter(x=>x.unit==='支'&&!x.name.startsWith('橫桿')).reduce((n,r)=>n+r.qty,0),a.estimate().posts);assert.equal(reportModel.materials.filter(x=>x.name.includes('菱形網')).reduce((n,r)=>n+r.qty,0),32);assert.equal(reportModel.materials.filter(x=>x.name.includes('菱形網')).length,1);assert.equal(reportModel.materials.filter(x=>x.unit==='處').length,0);confirmSnapshot.segments[1].height=2.4;assert.equal(confirmation.model(confirmSnapshot).materials.filter(x=>x.name.includes('菱形網')).length,2);confirmSnapshot.project.name='<script>BAD</script>';assert.ok(!confirmation.build(confirmSnapshot).includes('<script>BAD'));const pdfTest=confirmation.pdfFromJpegs([new Uint8Array([255,216,255,217]),new Uint8Array([255,216,255,217])]);pdfTest.text().then(t=>{assert.ok(t.startsWith('%PDF-1.4'));assert.ok(t.includes('/Count 2'));assert.ok(t.endsWith('%%EOF'))});console.log('PASS report aggregation: shared posts, gate exclusion, different specs, automatic notices and excluded photos, customer price exclusion, HTML escaping, multipage PDF structure');

// The studio's actual binding must use the shared CAD renderer successfully.
vm.runInContext(studioScript.slice(studioScript.indexOf('const {cadSVG'),studioScript.indexOf('function openCAD'))+';window.cadTest=cadSVG;',studioContext);
{const previous=JSON.parse(vm.runInContext('JSON.stringify(data)',context));const sliding=a.fresh();sliding.segments.at(-1).gate='sliding';sliding.segments.at(-1).slideOpen=100;sliding.segments.at(-1).direction=-1;a.set(sliding);const design=a.design();assert.ok(report.csv(design).includes('推拉門'));const drawing=studioContext.window.cadTest(design,design.edges.length-1,{front:true,plan:true});assert.ok(drawing.includes('推拉門正面（關閉參照）'));assert.ok(drawing.includes('推拉門 100%'));assert.ok(confirmation.model({...sliding,design}).materials.some(row=>row.name.includes('推拉門')));a.set(previous);console.log('PASS sliding gate customer CSV, closed single-panel front reference, translated plan and confirmation material name');}
const cad=studioContext.window.cadTest(loadedDesign,0,{front:true,plan:true,mesh:true});
for(const label of ['局部 2 跨','全案平面配置','150 m','網目規格'])assert.ok(cad.includes(label));assert.ok(!cad.includes('NaN'));
const caseModel=confirmation.model(confirmSnapshot),drafts=confirmation.drawings(caseModel.design);assert.ok(drafts.some(d=>d.svg.includes('雙開門正面')));assert.ok(!drafts.some(d=>d.svg.includes('橫桿 Ø30')));
confirmSnapshot.photos=[{id:'not-loaded'}];assert.doesNotThrow(()=>confirmation.build(confirmSnapshot));
console.log('PASS shared studio CAD rendering: long bends, front detail, plan, gate, omitted unconfirmed rail diameter and no dependency on photo loading');

const compactDrawings=confirmation.drawings(caseModel.design,true);
assert.equal(compactDrawings.length,1);
assert.ok(compactDrawings[0].svg.includes('局部 2 跨'));
assert.ok(!compactDrawings[0].svg.includes('全案平面配置'));
assert.ok(customerDoc.includes('局部線稿參照'));
assert.ok(customerDoc.indexOf('局部線稿參照')<customerDoc.indexOf('材料規格與數量加總'));
assert.ok(!customerDoc.includes('全案平面配置'));
const gateOnly={...caseModel.design,edges:[caseModel.design.edges.find(e=>e.style==='gate')]};
assert.ok(confirmation.drawings(gateOnly,true)[0].svg.includes('雙開門正面'));
const planOnly=studioContext.window.cadTest(loadedDesign,0,{front:false,plan:true,mesh:false,specifications:false});
assert.ok(!planOnly.includes('<circle'));
const singlePlan=studioContext.window.cadTest(loadedDesign,1,{front:false,plan:true,planIndices:[1],specifications:false});
assert.ok(singlePlan.includes('第 2 段'));
assert.ok(!singlePlan.includes('第 1 段'));
assert.ok(!singlePlan.includes('150 m'));
assert.ok(!singlePlan.includes('NaN'));
assert.throws(()=>studioContext.window.cadTest(loadedDesign,0,{front:false,plan:true,planIndices:[]}));
console.log('PASS compact front-only reference, gate-only report, circle-free plan and isolated selected segment');

const pipes=a.blankDesign();pipes.segments[0].postDia=60.5;pipes.segments[0].postThickness=1.8;pipes.segments[0].postMaterial='galv';pipes.segments[0].railDia=42.7;pipes.segments[0].railThickness=1.4;a.set(pipes);a.insertSegment();assert.equal(pipes.segments[1].railDia,42.7);assert.equal(pipes.segments[1].postThickness,1.8);pipes.segments[1].railThickness=2.3;const pipeDesign=report.validate(a.design());assert.equal(pipeDesign.edges[0].thickness,1.8);assert.equal(pipeDesign.edges[0].railThickness,1.4);assert.equal(pipeDesign.edges[1].railThickness,2.3);const pipeModel=confirmation.model({...pipes,design:pipeDesign});assert.equal(pipeModel.materials.filter(r=>r.name.startsWith('橫桿')).length,2);assert.ok(pipeModel.materials.some(r=>r.name.includes('1.8mm 鍍鋅管')));assert.ok(pipeModel.materials.some(r=>r.name.includes('1.4mm 亞管')));assert.ok(report.csv(pipeDesign).includes('橫桿／門框厚度(mm)'));pipes.segments[0].railThickness=-1;assert.throws(()=>a.validate(pipes));pipes.segments[0].railThickness=1.4;for(const e of pipes.segments){delete e.postThickness;delete e.railDia;delete e.railThickness;}a.migrate(pipes);a.validate(pipes);assert.equal(pipes.segments[0].railDia,null);assert.ok(confirmation.model({...pipes,design:a.design()}).materials.some(r=>r.name.includes('厚度待確認')));console.log('PASS independent pipe diameters/thickness, inheritance, 3D/CSV transfer, report grouping, invalid input and legacy unknown specs');

vm.runInContext('globalThis.mobileFields={setFoundation,depthField,pipeField}',context);const mobile=context.mobileFields,shallow=a.blankDesign();shallow.segments[0].depth=.3;a.set(shallow);a.validate(shallow);report.validate(a.design());mobile.setFoundation(shallow.segments[0],'plate');assert.equal(shallow.segments[0].depth,0);a.validate(shallow);assert.equal(a.design().edges[0].depth,0);report.validate(a.design());assert.ok(mobile.depthField(shallow.segments[0]).includes('不需埋入'));assert.equal(a.estimate().plate,a.estimate().posts);assert.ok(!confirmation.model({...shallow,design:a.design()}).materials.some(r=>r.name.includes('埋深')));mobile.setFoundation(shallow.segments[0],'direct');assert.equal(shallow.segments[0].depth,.3);shallow.segments[0].depth=0;assert.throws(()=>a.validate(shallow));assert.match(mobile.pipeField('厚度','postThickness',1.4,true),/data-custom-field="postThickness" hidden/);assert.ok(!mobile.pipeField('厚度','postThickness',1.7,true).includes('data-custom-field="postThickness" hidden'));console.log('PASS conditional custom fields, shallow burial, plate zero depth, foundation switching and report/3D transfer');

const postCase=a.blankDesign();assert.equal(postCase.segments[0].postLength,2);postCase.segments[0].length=19.754;postCase.segments[0].height=1.5;postCase.segments[0].postLength=2;postCase.segments[0].depth=.5;a.set(postCase);a.validate(postCase);const postDesign=report.validate(a.design());assert.equal(postDesign.edges[0].postLength,2);const postPacket=bridge.save(storage,postDesign);assert.equal(bridge.load(storage,postPacket,report.validate).edges[0].postLength,2);a.insertSegment();assert.equal(postCase.segments[1].postLength,2);postCase.segments[1].postLength=2.5;const pm=confirmation.model({...postCase,design:a.design()});assert.ok(pm.materials.some(r=>r.name.includes('管長 2m')));assert.ok(pm.materials.some(r=>r.name.includes('管長 2.5m')));assert.ok(report.csv(a.design()).includes('立柱管長(m)'));
const postSvg=studioContext.window.cadTest(postDesign,0,{front:true,plan:false,specifications:false});for(const label of ['柱距 2 m','立柱總長 2 m','地上立柱 1.5 m'])assert.ok(postSvg.includes(label));assert.ok(!postSvg.includes('3954'));assert.ok(!postSvg.includes('局部柱心'));assert.ok(!postSvg.includes('1975'));const aboveRect=svg=>{const m=svg.match(/data-post="above"[^>]*height="([\d.]+)"/);assert.ok(m);return Number(m[1])};const firstHeight=aboveRect(postSvg);postDesign.edges[0].postLength=2.5;const longer=studioContext.window.cadTest(postDesign,0,{front:true,plan:false,specifications:false});assert.ok(aboveRect(longer)>firstHeight);postDesign.edges[0].base='plate';postDesign.edges[0].depth=0;assert.ok(studioContext.window.cadTest(postDesign,0,{front:true,plan:false,specifications:false}).includes('地上立柱 2.5 m'));postCase.segments[0].postLength=.5;assert.throws(()=>a.validate(postCase));postDesign.edges[0].postLength=-1;assert.throws(()=>report.validate(postDesign));const legacyPost=a.blankDesign();delete legacyPost.segments[0].postLength;legacyPost.segments[0].height=1.8;legacyPost.segments[0].depth=.5;a.migrate(legacyPost);assert.equal(legacyPost.segments[0].postLength,2.34);a.validate(legacyPost);assert.equal(JSON.parse(JSON.stringify(legacyPost)).segments[0].postLength,2.34);console.log('PASS total pipe length default/inheritance, old geometry preservation, bridge/CSV/material grouping, actual front proportions, nominal 2m labels, plate and invalid lengths');

// 2.04 m 這種「整支管多 4 公分」是回推公式留下的，載入時還原；其他管長不動。
{
 const load=spec=>{const c=a.blankDesign();Object.assign(c.segments[0],{length:37.67,height:1.5,depth:.5,base:'direct',railCount:0},spec);if(spec.postLength===undefined)delete c.segments[0].postLength;const s=a.validate(a.migrate(JSON.parse(JSON.stringify(c))));a.set(s);return s;};
 for(const spec of [{postLength:2.04},{}]){
  const s=load(spec);assert.equal(s.segments[0].postLength,2);const d=report.validate(a.design()),svg=studioContext.window.cadTest(d,0,{front:true,plan:true,full:true});
  assert.ok(svg.includes('立柱總長 2 m'));assert.ok(svg.includes('地上立柱 1.5 m'));assert.ok(svg.includes('50 cm 埋深'));assert.ok(!/2\.04|1\.54/.test(svg));
  assert.ok(confirmation.model({...s,design:d}).materials.some(r=>r.name.endsWith('／管長 2m')));
 }
 assert.equal(load({height:2,postLength:2.54}).segments[0].postLength,2.5);
 assert.equal(load({height:2,depth:0,base:'plate',postLength:2.04}).segments[0].postLength,2);
 for(const [spec,keep] of [[{postLength:2.4},2.4],[{height:1.8,postLength:2.34},2.34],[{height:1.2,postLength:2.04},2.04],[{postLength:2.05},2.05],[{postLength:2.5},2.5]])assert.equal(load(spec).segments[0].postLength,keep);
 const unify=vm.runInNewContext(studioScript.match(/function unifyFenceSpecs\(.*?return s;\}/)[0]+';unifyFenceSpecs',{sqFenceMaterials:require(root+'/fence-materials.js')}),edge=()=>({edges:[{style:'clamp',height:1.5,depth:.5,base:'direct',postLength:2.04}]});
 assert.equal(unify(edge()).edges[0].postLength,2);assert.equal(unify(edge(),true).edges[0].postLength,2.04);assert.ok(studioScript.includes("unifyFenceSpecs(state,true)"));
 console.log('PASS whole-pipe post length restored from the +4 cm fallback, other lengths kept');
}

const methodCase=a.blankDesign();methodCase.segments[0].length=4;methodCase.segments[0].height=1.5;a.set(methodCase);a.insertSegment();methodCase.segments[1].base='buried';const methodSnapshot=()=>({...methodCase,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()});const methodBefore=JSON.stringify(methodCase),methodTotal=a.quote().total,methodModel=confirmation.model(methodSnapshot());assert.equal(methodModel.materials.filter(r=>r.unit==='支'&&!r.name.startsWith('橫桿')).length,1);assert.equal(methodModel.materials.find(r=>r.unit==='支'&&!r.name.startsWith('橫桿')).qty,a.estimate().posts);assert.ok(methodModel.materials.every(r=>!/(含埋入|埋深|單獨埋入|混凝土|底板固定)/.test(r.name)));assert.ok(methodModel.methods.some(t=>t.includes('單獨埋入，埋入 50 公分，土面上 150 公分')));assert.ok(methodModel.methods.some(t=>t.includes('埋入／混凝土，埋入 50 公分，土面上 150 公分')));for(const internal of [false,true])assert.ok(!confirmation.build(methodSnapshot(),internal).includes('含埋入'));assert.equal(JSON.stringify(methodCase),methodBefore);assert.equal(a.quote().total,methodTotal);methodCase.segments[1].depth=.3;assert.ok(confirmation.model(methodSnapshot()).methods.some(t=>t.includes('埋入 30 公分，土面上 170 公分')));mobile.setFoundation(methodCase.segments[1],'plate');const plateMethod=confirmation.model(methodSnapshot());assert.ok(plateMethod.methods.some(t=>t.includes('底板固定，不需埋入，土面上 200 公分')));assert.ok(!plateMethod.materials.some(r=>r.unit==='處'));const oldMethod=methodSnapshot();delete oldMethod.segments[0].postLength;assert.ok(confirmation.model(oldMethod).methods.some(t=>t.includes('土面上 154 公分')));console.log('PASS concise material groups, method-only burial and above-ground heights, mixed foundations, plate and legacy cases, unchanged source and quote');

vm.runInContext('function draw(){};'+studioScript.match(/function basis\([^\n]+/)[0]+studioScript.match(/function project\([^\n]+/)[0]+studioScript.match(/function fit\([^\n]+/)[0]+`;window.checkFit=(s,w,h,mode)=>{state=JSON.parse(JSON.stringify(s));const before=JSON.stringify(state);W=w;H=h;view=mode;fit();const points=state.edges.flatMap(e=>[state.nodes[e.a],state.nodes[e.b]].flatMap(p=>[e.base==='plate'?0:-e.depth,Math.max(e.height,postAbove(e))].map(y=>project({...p,y}))));return {same:before===JSON.stringify(state),points,scale};};`,studioContext);
const framing=a.fresh();framing.segments[0].length=150;framing.segments[1].turn=135;a.set(framing);const framingDesign=a.design();framingDesign.nodes.push({x:999999,z:999999});for(const[w,h]of [[740,260],[350,300],[1120,650]])for(const mode of ['three','plan']){const result=studioContext.window.checkFit(framingDesign,w,h,mode);assert.ok(result.same);assert.ok(result.scale>0);for(const p of result.points){assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h,JSON.stringify({w,h,mode,p}));}}console.log('PASS fit long bent routes into desktop/mobile viewport including buried/post heights, ignore unused nodes and preserve design');

const browserImageCount={loads:0,draws:0};const browserCanvas=()=>({width:0,height:0,toDataURL:type=>'data:'+type+';base64,AA==',getContext:()=>({measureText:t=>({width:t.length*12}),fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){browserImageCount.draws++}})});class BrowserImage{set src(value){assert.ok(value.startsWith('data:image/svg+xml'));browserImageCount.loads++;this.width=1100;this.height=600;this.onload();}}const browserReportContext={module:{exports:{}},require,window:{},Image:BrowserImage,document:{createElement:tag=>{assert.equal(tag,'canvas');return browserCanvas()}}};vm.createContext(browserReportContext);vm.runInContext(fs.readFileSync(root+'/confirmation.js','utf8'),browserReportContext);const browserPathCase=a.fresh();a.set(browserPathCase);browserReportContext.module.exports.renderPages(confirmation.model({...browserPathCase,design:a.design()})).then(pages=>{assert.ok(pages.length>=1);assert.equal(browserImageCount.loads,1);assert.equal(browserImageCount.draws,1);console.log('PASS actual default browser Image loader and Canvas render path')}).catch(error=>{console.error(error);process.exitCode=1});

const pdfFlowSource=fs.readFileSync(root+'/confirmation.js','utf8'),pdfFlowButtons={},pdfFlowDownloads=[],pdfFlowShares=[],pdfFlowStatuses=[],pdfFlowFile={name:'客戶確認單.pdf',type:'application/pdf'},imageFlowFiles=[{name:'客戶確認單.png',type:'image/png'}];const pdfFlowContext={pdf:pdfFlowFile,files:imageFlowFiles,$:id=>pdfFlowButtons[id]??=( {} ),download:file=>pdfFlowDownloads.push(file),status:text=>pdfFlowStatuses.push(text),share:files=>pdfFlowShares.push(files)};vm.createContext(pdfFlowContext);const pdfOpenCode=pdfFlowSource.match(/function openPdf\(\)\{[^\n]+\}/)[0],pdfButtonCode=pdfFlowSource.match(/\$\('confirm(?:Pdf|SharePdf|ShareImages)'\)\.onclick=[^;]+;/g).join('\n');vm.runInContext(pdfOpenCode+'\n'+pdfButtonCode,pdfFlowContext);pdfFlowButtons.confirmSharePdf.onclick();pdfFlowButtons.confirmPdf.onclick();assert.equal(pdfFlowDownloads.length,2);assert.ok(pdfFlowDownloads.every(file=>file===pdfFlowFile));assert.equal(pdfFlowShares.length,0);assert.ok(pdfFlowStatuses.every(text=>text.includes('下方的分享圖示')&&text.includes('LINE')));pdfFlowContext.pdf=null;pdfFlowButtons.confirmSharePdf.onclick();assert.equal(pdfFlowDownloads.length,2);pdfFlowButtons.confirmShareImages.onclick();assert.equal(pdfFlowShares.length,1);assert.equal(pdfFlowShares[0],imageFlowFiles);console.log('PASS PDF option buttons keep native open/download without Web Share; image share passes PNG files, iPhone guidance and unloaded guard retained');

// Mesh-only jobs reuse existing supports, including supports at mixed-job junctions.
{
 const saved=JSON.parse(vm.runInContext('JSON.stringify(data)',context)),meshCase=a.blankDesign();
 meshCase.segments[0].meshOnly=true;meshCase.segments[0].length=10;meshCase.segments[0].railCount=4;
 a.set(meshCase);a.validate(meshCase);const meshDesign=a.design();report.validate(meshDesign);
 assert.equal(meshDesign.edges[0].meshOnly,true);assert.equal(a.estimate().mesh,10);assert.equal(a.estimate().posts,0);assert.equal(a.estimate().rail,0);for(const k of ['plate','buried','direct'])assert.equal(a.estimate()[k],0);for(const k of ['post','rail','plate','buried','direct'])assert.equal(a.lines().find(l=>l.key===k).qty,0);assert.equal(a.lines().find(l=>l.key==='labor').qty,10);
 const snapshot=()=>({...meshCase,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()});
 const model=confirmation.model(snapshot());assert.equal(model.materials.length,1);assert.equal(model.materials[0].unit,'m');assert.equal(model.materials[0].qty,10);assert.ok(model.methods[0].includes('沿用既有立柱'));assert.ok(!model.notices.some(t=>t.includes('低於圍籬')));
 const csv=report.csv(meshDesign);assert.ok(csv.includes('只裝圍網（既有立柱）'));const table=report.customerReport(meshDesign),row=table.rows[0];for(const label of ['立柱外徑(mm)','立柱管長(m)','立柱厚度(mm)','橫桿／門框尺寸(mm)','底板尺寸(cm)','埋入深度(m)'])assert.equal(row[table.columns.indexOf(label)],'');
 vm.runInContext(studioScript.match(/^const mix=[^\n]+/m)[0]+studioScript.match(/^function allPosts\([^\n]+/m)[0]+';globalThis.meshChecks={posts:s=>{state=s;return allPosts()},parts:accessoryCount,levels:railLevels};',studioContext);
 assert.equal(studioContext.meshChecks.posts(meshDesign).length,0);assert.equal(studioContext.meshChecks.levels(meshDesign.edges[0]).length,0);assert.ok(studioContext.meshChecks.parts(meshDesign).items.every(item=>item.automatic===0));
 const cad=studioContext.window.cadTest(meshDesign,0,{front:true,plan:true,mesh:true,specifications:false});assert.ok(cad.includes('data-existing-post="true"'));assert.ok(cad.includes('只裝圍網'));assert.ok(!cad.includes('data-post="above"'));assert.ok(!cad.includes('data-mounted='));assert.ok(!cad.includes('立柱總長'));assert.ok(!cad.includes('cm 埋深'));
 assert.ok(confirmation.build(snapshot(),false).includes('data-existing-post="true"'));assert.ok(confirmation.build(snapshot(),true).includes('只裝圍網'));
 const packet=bridge.save(storage,meshDesign);assert.equal(bridge.load(storage,packet,report.validate).edges[0].meshOnly,true);const roundTrip=a.validate(a.migrate(JSON.parse(JSON.stringify(meshCase))));assert.equal(roundTrip.segments[0].meshOnly,true);
 // The original full-fence settings remain available when switching back.
 meshCase.segments[0].meshOnly=false;assert.equal(a.estimate().posts,6);assert.equal(a.estimate().rail,40);assert.equal(studioContext.meshChecks.posts(a.design()).length,6);assert.ok(studioContext.window.cadTest(a.design(),0,{front:true,plan:false}).includes('data-post="above"'));
 meshCase.segments[0].meshOnly=true;const next=a.insertSegment('fence');meshCase.segments[next].meshOnly=false;meshCase.segments[next].length=4;assert.equal(a.estimate().posts,2);assert.equal(a.estimate().rail,16);assert.equal(a.estimate().mesh,14);assert.equal(studioContext.meshChecks.posts(a.design()).length,2);const mixed=confirmation.model(snapshot());assert.equal(mixed.materials.filter(r=>r.unit==='支'&&!r.name.startsWith('橫桿')).reduce((n,r)=>n+r.qty,0),2);assert.equal(mixed.materials.find(r=>r.name.startsWith('橫桿')).qty,8);
 const gateIndex=a.insertSegment('gate');assert.equal(meshCase.segments[gateIndex].meshOnly,false);a.validate(meshCase);const bad=structuredClone(meshCase);bad.segments[0].meshOnly='true';assert.throws(()=>a.validate(bad));const badDesign=structuredClone(a.design());badDesign.edges.at(-1).meshOnly=true;assert.throws(()=>report.validate(badDesign));
 const legacy=a.blankDesign();delete legacy.segments[0].meshOnly;a.migrate(legacy);assert.equal(legacy.segments[0].meshOnly,false);
 // Execute the real form renderer to verify the mesh-only form omits new-pipe inputs.
 const formNodes={};context.document.getElementById=id=>formNodes[id]??={};context.window={};a.set(roundTrip);vm.runInContext('globalThis.savedUpdate=update;update=()=>{};render();update=globalThis.savedUpdate;',context);assert.ok(formNodes.segments.innerHTML.includes('構件樣式'));assert.ok(!formNodes.segments.innerHTML.includes('data-pipe="postDia"'));assert.ok(!formNodes.segments.innerHTML.includes('data-key="base"'));assert.ok(formNodes.segments.innerHTML.includes('data-key="meshMat"'));a.set(saved);
 console.log('PASS mesh-only quantity/price exclusions, mixed shared supports, retained settings, CSV/JSON/bridge, customer/internal CAD, legacy migration, validation and form controls');
}

// Exercise the actual Canvas pointer handlers for sliding gates in both views/directions.
{
 const handlers={},fields={},calls={saved:0,painted:0},handleContext={save(){},restore(){},beginPath(){},roundRect(){},fill(){},stroke(){},moveTo(){},lineTo(){},fillText(){calls.painted++}},fakeCanvas={style:{},getContext:()=>handleContext,focus(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0}),addEventListener:(name,fn)=>handlers[name]=fn};
 const scene={console,document:{getElementById:id=>id==='scene'?fakeCanvas:fields[id]??={}},persist(){calls.saved++},sync(){},draw(){},updateInteraction(){},syncEndpointTools(){},commitEditor:()=>true,toast(){},schedulePanDraw(){},cancelAnimationFrame(){}};vm.createContext(scene);
 const actual=names=>names.map(name=>studioScript.match(new RegExp('^function '+name+'\\([^\\n]+','m'))[0]).join('\n');
 vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+';const clone=o=>JSON.parse(JSON.stringify(o));'+joinSource+actual(['length','basis','project','coords','distance','edgeAt','nodeAt','undo','change'])+studioScript.match(/^const mix=[^\n]+/m)[0]+studioScript.match(/^const lift=[^\n]+/m)[0]+slidingSource+'\n'+studioScript.match(/^canvas.addEventListener\('pointerdown'[^\n]+/m)[0]+'\n'+studioScript.match(/^canvas.addEventListener\('pointermove'[^\n]+/m)[0]+'\n'+studioScript.match(/^function endDrag\([^\n]+/m)[0],scene);
 const fixture=a.fresh();fixture.segments.at(-1).gate='sliding';a.set(fixture);const input=a.design(),index=input.edges.length-1;
 const snapshot=()=>JSON.parse(vm.runInContext('JSON.stringify({state,history:history.length,future:future.length,mode:interactionMode,dragType:drag?.type})',scene));
 const event=p=>({button:0,pointerId:1,clientX:p.x,clientY:p.y,preventDefault(){}});
 const reset=(mode,direction)=>vm.runInContext('state='+JSON.stringify(input)+';selected='+index+';state.edges[selected].slideOpen=50;state.edges[selected].direction='+direction+';view='+JSON.stringify(mode)+';interactionMode="pan";drag=null;history=[];future=[];showControls=true;',scene);
 const target=()=>JSON.parse(vm.runInContext('JSON.stringify({p:slidingHandlePoint(state.edges[selected]),a:project(state.nodes[state.edges[selected].a]),b:project(state.nodes[state.edges[selected].b])})',scene));
 for(const mode of ['three','plan'])for(const direction of [1,-1]){
  reset(mode,direction);const original=snapshot(),t=target(),axis={x:t.b.x-t.a.x,y:t.b.y-t.a.y},destination={x:t.p.x+axis.x*.25*direction,y:t.p.y+axis.y*.25*direction};
  handlers.pointerdown(event(t.p));assert.equal(snapshot().dragType,'sliding');assert.equal(snapshot().mode,'edit');handlers.pointermove(event(destination));assert.equal(snapshot().state.edges[index].slideOpen,75);assert.equal(fields.slideOpen.value,75);assert.equal(fields.slideValue.textContent,'75%');assert.equal(snapshot().history,0);
  assert.deepEqual(snapshot().state.nodes,original.state.nodes);assert.deepEqual(snapshot().state.edges.slice(0,index),original.state.edges.slice(0,index));const expected=structuredClone(original.state);expected.edges[index].slideOpen=75;assert.deepEqual(snapshot().state,expected);handlers.pointerup();assert.equal(snapshot().history,1);vm.runInContext('undo()',scene);assert.deepEqual(snapshot().state,original.state);vm.runInContext('redo()',scene);assert.deepEqual(snapshot().state,expected);
  reset(mode,direction);const start=target();handlers.pointerdown(event(start.p));handlers.pointermove(event({x:start.p.x+axis.x*10*direction,y:start.p.y+axis.y*10*direction}));assert.equal(snapshot().state.edges[index].slideOpen,100);handlers.pointermove(event({x:start.p.x-axis.x*10*direction,y:start.p.y-axis.y*10*direction}));assert.equal(snapshot().state.edges[index].slideOpen,0);handlers.pointercancel();assert.deepEqual(snapshot().state,original.state);assert.equal(snapshot().history,0);
  reset(mode,direction);const still=target();handlers.pointerdown(event(still.p));handlers.pointermove(event({x:still.p.x+1,y:still.p.y+1}));handlers.pointerup();assert.equal(snapshot().history,0);assert.equal(snapshot().state.edges[index].slideOpen,50);
 }
 reset('three',1);vm.runInContext('setSlidingOpening(100)',scene);assert.equal(snapshot().state.edges[index].slideOpen,100);vm.runInContext('setSlidingOpening(0)',scene);assert.equal(snapshot().state.edges[index].slideOpen,0);vm.runInContext('undo()',scene);assert.equal(snapshot().state.edges[index].slideOpen,100);
 reset('plan',1);const end=target();for(const point of [end.a,end.b]){handlers.pointerdown(event(point));assert.equal(snapshot().dragType,'camera');handlers.pointerup();}vm.runInContext('interactionMode="edit"',scene);for(const point of [end.a,end.b]){handlers.pointerdown(event(point));assert.equal(snapshot().dragType,'node');handlers.pointercancel();assert.equal(snapshot().history,0);}
 // A short tap selects a segment in either camera mode, while a drag or cancel leaves selection alone.
 for(const mode of ['pan','orbit']){
  reset('three',1);
  vm.runInContext("interactionMode="+JSON.stringify(mode)+";hits=[{j:0,a:{x:5,y:5},b:{x:35,y:5},topa:{x:5,y:5},topb:{x:35,y:5}}]",scene);
  handlers.pointerdown(event({x:20,y:5}));handlers.pointermove(event({x:22,y:5}));handlers.pointerup();
  assert.equal(vm.runInContext('selected',scene),0);assert.equal(snapshot().history,0);
  vm.runInContext('selected='+index,scene);
  handlers.pointerdown(event({x:20,y:5}));handlers.pointermove(event({x:40,y:12}));handlers.pointerup();
  assert.equal(vm.runInContext('selected',scene),index);
  handlers.pointerdown(event({x:20,y:5}));handlers.pointercancel();assert.equal(vm.runInContext('selected',scene),index);
 }
 scene.fit=()=>{};fields.three={classList:{toggle(){}}};fields.plan={classList:{toggle(){}}};
 vm.runInContext(actual(['setView']).split("}$('sceneZoomIn')")[0]+'}\n'+actual(['setInteraction'])+'\n'+studioScript.match(/^\$\('editMode'\)\.onclick[^\n]+/m)[0],scene);
 reset('plan',1);fields.orbitMode.onclick();
 assert.equal(vm.runInContext('view',scene),'three');assert.equal(snapshot().mode,'orbit');
 // No pan button: a left drag orbits in 3D and pans in plan, and editing can be left in either view.
 assert.doesNotMatch(studio,/id="panMode"/);
 fields.segmentEditor={classList:{add(){},remove(){}}};scene.setTimeout=()=>0;scene.window={matchMedia:()=>({matches:false})};scene.document.body={classList:{contains:()=>false}};
 for(const [view,browse]of [['plan','pan'],['three','orbit']]){
  vm.runInContext('setView('+JSON.stringify(view)+')',scene);assert.equal(snapshot().mode,browse);
  fields.editMode.onclick();assert.equal(snapshot().mode,'edit');
  fields.editMode.onclick();assert.equal(snapshot().mode,browse);
  fields.editMode.onclick();vm.runInContext('setView('+JSON.stringify(view)+')',scene);assert.equal(snapshot().mode,'edit','changing the view keeps editing');
  fields.editMode.onclick();
 }
 // The right button is the only pan in 3D. It must never select, edit or add history.
 for(const view of ['three','plan'])for(const mode of ['pan','orbit','edit','turn']){
  reset(view,1);
  vm.runInContext('interactionMode='+JSON.stringify(mode)+';selected=0;pan={x:0,y:0};yaw=.3;pitch=.5',scene);
  const before=snapshot(),t=target();
  for(const start of [t.a,t.b,t.p,{x:3,y:3}]){
   vm.runInContext('pan={x:0,y:0}',scene);
   handlers.pointerdown({...event(start),button:2});assert.equal(snapshot().dragType,'camera');
   handlers.pointermove({...event({x:start.x+40,y:start.y+25}),button:-1});handlers.pointerup({...event(start),button:2});
   assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify([pan,yaw,pitch,selected])',scene)),[{x:40,y:25},.3,.5,0]);
   assert.deepEqual(snapshot(),before,view+' '+mode);
  }
 }
 reset('three',1);
 console.log('PASS camera tap selection, drag and cancel separation, explicit rotation from plan view, leaving edit mode, and right-button pan in every mode');
 vm.runInContext('drawSlidingHandle()',scene);assert.equal(calls.painted,1);vm.runInContext('showControls=false;drawSlidingHandle()',scene);assert.equal(calls.painted,1);assert.equal(vm.runInContext('slidingGateAt(slidingHandlePoint(state.edges[selected]),true)',scene),-1);assert.equal(vm.runInContext('slidePercentageFromDrag({axis:{x:0,y:0},initial:30}, {x:0,y:0})',scene),30);
 vm.runInContext(studioScript.match(/^const lift=[^\n]+/m)[0],studioContext);
 const standalone={...input,nodes:[{x:-2,z:0},{x:2,z:0}],edges:[{...input.edges[index],a:0,b:1}]};for(const direction of [1,-1])for(const mode of ['three','plan']){
  standalone.edges[0].direction=direction;studioContext.fullOpen=standalone;
  const points=JSON.parse(vm.runInContext('state=fullOpen;W=350;H=300;view='+JSON.stringify(mode)+';fit();JSON.stringify(fitPointsForEdge(state.edges[0]).flatMap(p=>[0,Math.max(state.edges[0].height,postAbove(state.edges[0]))].map(y=>project({...p,y}))))',studioContext));for(const p of points){assert.ok(p.x>=0&&p.x<=350);assert.ok(p.y>=0&&p.y<=300);}
  for(const opening of [0,50,100]){const placement=JSON.parse(vm.runInContext('state.edges[0].slideOpen='+opening+';JSON.stringify({control:slidingHandlePoint(state.edges[0]),door:[slidingGateSpan(state.edges[0]).a,slidingGateSpan(state.edges[0]).b].flatMap(p=>[0,state.edges[0].height].map(y=>project({...p,y})))})',studioContext));assert.ok(placement.control.y-22>Math.max(...placement.door.map(p=>p.y))+20);assert.ok(placement.control.y+22<=300);assert.ok(placement.control.x-62>=0&&placement.control.x+62<=350);}
 }
 const drawing=studioContext.window.cadTest(standalone,0,{front:true,plan:true});assert.ok(drawing.includes('data-sliding-frame="true"'));assert.equal((drawing.match(/data-sliding-wheel="true"/g)||[]).length,2);assert.ok(drawing.includes('滑輪、軌道為樣式參照'));
 console.log('PASS actual sliding pointer drag in 3D/plan and both directions, opening limits, stationary posts/specs, single undo/redo, cancellation, presets, endpoint/pan priority, export controls and full-open framing');
}

// Existing completed fences are customer context, not a new construction/material scope.
{
 const saved=JSON.parse(vm.runInContext('JSON.stringify(data)',context)),job=a.fresh();job.segments[0].existing=true;job.segments[0].note='客戶已完成這一面，保留 & <不施工>';job.segments[0].meshMat='pvc';job.segments[0].postDia=76.3;job.segments[1].postDia=60.5;
 a.set(job);a.validate(job);const drawing=a.design();report.validate(drawing);const q=a.estimate();assert.equal(q.total,16);assert.equal(q.mesh,12);assert.equal(q.rail,24);assert.equal(q.posts,7);assert.equal(q.gates,1);assert.equal(a.lines().find(l=>l.key==='labor').qty,16);assert.equal(a.lines().find(l=>l.key==='mesh').qty,12);
 const snapshot=()=>({...job,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()});const model=confirmation.model(snapshot());assert.ok(!model.materials.some(r=>r.name.includes('PVC')));assert.equal(model.materials.filter(r=>r.unit==='支'&&!r.name.startsWith('橫桿')).reduce((n,r)=>n+r.qty,0),7);assert.ok(model.notices.some(t=>t.includes('既有圍籬 20 m')&&t.includes(job.segments[0].note)));assert.ok(model.summary.includes('本次施工（含門）16 m'));
 const material=report.customerReport(drawing);assert.equal(material.rows.length,2);assert.deepEqual(Array.from(material.rowIndices),[1,2]);assert.equal(material.rows[0][0],2);assert.ok(!report.csv(drawing).includes('PVC'));assert.equal(studioContext.meshChecks.posts(drawing).length,7);assert.equal(studioContext.meshChecks.parts(drawing).geometry.posts,7);
 const customer=confirmation.build(snapshot(),false),internal=confirmation.build(snapshot(),true);assert.ok(customer.includes('B｜全案平面配置'));assert.ok(customer.includes('既有圍籬'));assert.ok(customer.includes('客戶已完成這一面'));assert.ok(customer.includes('&lt;不施工&gt;'));assert.ok(!customer.includes('<不施工>'));assert.ok(internal.includes('既有圍籬'));assert.ok(customer.includes('class="existing"'));
 const fullNotes=vm.runInContext('imageSpecLines('+JSON.stringify(drawing)+')',studioContext);assert.ok(fullNotes.some(t=>t.includes(job.segments[0].note)));const newFront=studioContext.window.cadTest(drawing,1,{front:true,plan:false});assert.ok(newFront.includes('data-spec-field=\"postDia\"'));assert.ok(newFront.includes('60.5 mm'));assert.ok(!newFront.includes('89.1 mm'));const referenceFront=studioContext.window.cadTest(drawing,0,{front:true,plan:true});assert.ok(referenceFront.includes('既有部分，僅供位置參照'));assert.ok(referenceFront.includes('&lt;不施工&gt;'));assert.ok(!referenceFront.includes('選取段參照規格'));
 const packet=bridge.save(storage,drawing),roundTrip=bridge.load(storage,packet,report.validate);assert.equal(roundTrip.edges[0].existing,true);assert.equal(roundTrip.edges[0].note,job.segments[0].note);a.validate(a.migrate(JSON.parse(JSON.stringify(job))));
 const beforeInsert=structuredClone(job);const inserted=a.insertSegment('fence');assert.equal(job.segments[inserted].existing,false);assert.equal(job.segments[inserted].note,'');job.segments=beforeInsert.segments;
 job.segments[2].existing=true;assert.equal(a.estimate().gates,0);assert.equal(a.estimate().posts,5);assert.equal(a.estimate().total,12);for(const e of job.segments)e.existing=true;assert.equal(a.estimate().total,0);assert.equal(a.estimate().posts,0);assert.equal(a.estimate().rail,0);assert.equal(a.estimate().mesh,0);assert.equal(a.quote().total,0);assert.equal(confirmation.model(snapshot()).materials.length,0);assert.equal(report.customerReport(a.design()).rows.length,0);assert.ok(confirmation.build(snapshot(),false).includes('既有圍籬'));
 const bad=structuredClone(job);bad.segments[0].existing='true';assert.throws(()=>a.validate(bad));const badDesign=structuredClone(a.design());badDesign.edges[0].note={};assert.throws(()=>report.validate(badDesign));const legacy=a.blankDesign();delete legacy.segments[0].existing;a.migrate(legacy);assert.equal(legacy.segments[0].existing,false);
 const creation={sqFenceMaterials:require('./fence-materials.js'),document:{getElementById:()=>({getContext:()=>({})})},persist(){},sync(){},draw(){},toast(){}};vm.createContext(creation);vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+';const clone=o=>JSON.parse(JSON.stringify(o));'+postSource+joinSource+['length','round','change','add'].map(n=>studioScript.match(new RegExp('^function '+n+'\\([^\\n]+','m'))[0]).join('\n')+';state='+JSON.stringify(drawing)+';add("box");',creation);const created=JSON.parse(vm.runInContext('JSON.stringify(state.edges.at(-1))',creation));assert.equal(created.existing,false);assert.equal(created.note,'');
 vm.runInContext(studioScript.match(/^function undo\([^\n]+/m)[0]+';change(()=>state.edges.at(-1).existing=true);undo();',creation);assert.equal(vm.runInContext('state.edges.at(-1).existing',creation),false);
 const formNodes={};context.document.getElementById=id=>formNodes[id]??={};context.window={};vm.runInContext('globalThis.beforeExistingRender=update;update=()=>{};render();update=globalThis.beforeExistingRender;',context);assert.ok(formNodes.segments.innerHTML.includes('施工範圍'));assert.ok(formNodes.segments.innerHTML.includes('value="true" selected'));assert.ok(formNodes.segments.innerHTML.includes('&lt;不施工&gt;'));
 a.set(saved);console.log('PASS existing reference fences excluded from material/quote totals and new posts at shared boundaries, customer plan/notes retained and escaped, correct row mapping, all-existing case, JSON/bridge, fresh additions, undo, form controls and old drafts');
}

// Simple fences have posts/mesh only; post controls are scoped to the selected fence or gate.
{
 const nodes={},widgets=['fencePostFields','gatePostFields','gatePostDia','gatePostThickness','postDiaPreset','gatePostDiaPreset','materialLabel','postLengthLabel','postBaseLabel','railfields','railPipeFields','railThickness','postDia','thickness','length','project','ax','az','bx','bz'];for(const id of widgets)nodes[id]={value:'',hidden:false,focus(){this.focused=true},checkValidity:()=>true,closest:()=>null};nodes.scene={getContext:()=>({})};
 const c={sqFenceMaterials:require("./fence-materials.js"),document:{getElementById:id=>nodes[id]},persist(){},sync(){},draw(){},toast(){}};vm.createContext(c);
 const controls=studioScript.slice(studioScript.indexOf('function syncPostControls('),studioScript.indexOf('function editorValue('));
 const methods=['length','round','change','undo','add','applyStyle','editorValue'].map(n=>studioScript.match(new RegExp('^function '+n+'\\([^\\n]+','m'))[0]).join('\n');
 vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+';const clone=o=>JSON.parse(JSON.stringify(o));'+postSource+methods+controls+studioScript.slice(studioScript.indexOf('function endpointShared('),studioScript.indexOf('function syncPostControls(')),c);
 const snap=()=>JSON.parse(vm.runInContext('JSON.stringify(state)',c));const original=snap();
 vm.runInContext("selected=0;applyStyle('simple',0);syncPostControls(state.edges[0]);",c);assert.equal(snap().edges[0].railCount,0);assert.equal(snap().edges[0].style,'clamp');assert.equal(nodes.railfields.hidden,true);assert.equal(nodes.railPipeFields.hidden,true);assert.equal(nodes.fencePostFields.hidden,false);assert.equal(nodes.gatePostFields.hidden,true);assert.deepEqual(snap().edges.slice(1),original.edges.slice(1));
 vm.runInContext("setPostMaterial(state,0,'galv')",c);assert.equal(snap().edges[0].thickness,1.8);vm.runInContext("setPostMaterial(state,0,'zinc')",c);assert.equal(snap().edges[0].thickness,1.4);vm.runInContext("setSegmentSpec(state,0,'thickness',2.3);syncPostControls(state.edges[0]);",c);assert.equal(snap().edges[0].thickness,2.3);
 for(const diameter of [42.7,48.6,60.5,76.3,89.1]){vm.runInContext("choosePostDiameter('fence','"+diameter+"')",c);assert.equal(snap().edges[0].postDia,diameter);}vm.runInContext("setSegmentSpec(state,0,'postDia',61.5);syncPostControls(state.edges[0]);choosePostDiameter('fence','custom');",c);assert.equal(nodes.postDiaPreset.value,'custom');assert.ok(nodes.postDia.focused);assert.equal(snap().edges[0].postDia,61.5);
 const fence=snap().edges[0];vm.runInContext("selected=1;syncPostControls(state.edges[1]);choosePostDiameter('gate','76.3');setPostMaterial(state,1,'galv');syncPostControls(state.edges[1]);",c);assert.equal(nodes.fencePostFields.hidden,true);assert.equal(nodes.gatePostFields.hidden,false);assert.equal(nodes.railfields.hidden,true);assert.equal(nodes.railPipeFields.hidden,false);assert.equal(nodes.gatePostDia.value,76.3);assert.equal(nodes.gatePostThickness.value,1.8);assert.deepEqual(snap().edges[0],fence);vm.runInContext("choosePostDiameter('fence','42.7')",c);assert.equal(snap().edges[1].postDia,76.3);
 vm.runInContext("selected=0;applyStyle('clamp',0);syncPostControls(state.edges[0]);",c);assert.equal(snap().edges[0].railCount,2);assert.equal(nodes.railPipeFields.hidden,false);vm.runInContext("add('simple')",c);assert.equal(snap().edges.at(-1).railCount,0);
 // Commit the separate gate numeric inputs, including pending manual edits and rejection of invalid values.
 const chosen=snap();vm.runInContext('selected=1;syncPostControls(state.edges[1]);',c);for(const [id,end,key]of [['ax','a','x'],['az','a','z'],['bx','b','x'],['bz','b','z']])nodes[id].value=chosen.nodes[chosen.edges[1][end]][key].toFixed(2);nodes.project.value=chosen.name;nodes.length.value=(Math.hypot(chosen.nodes[chosen.edges[1].b].x-chosen.nodes[chosen.edges[1].a].x,chosen.nodes[chosen.edges[1].b].z-chosen.nodes[chosen.edges[1].a].z)-chosen.edges[1].postDia/1000).toFixed(8);nodes.postDia.closest=nodes.thickness.closest=()=>({});nodes.railThickness.value=chosen.edges[1].railThickness;nodes.gatePostDia.value=77.7;nodes.gatePostThickness.value=2.1;
 vm.runInContext(studioScript.slice(studioScript.indexOf('function commitEditor('),studioScript.indexOf('function add(',studioScript.indexOf('function commitEditor('))),c);assert.equal(vm.runInContext('commitEditor()',c),true);assert.equal(snap().edges[1].postDia,77.7);assert.equal(snap().edges[1].thickness,2.1);assert.ok(Math.abs((Math.hypot(snap().nodes[snap().edges[1].b].x-snap().nodes[snap().edges[1].a].x,snap().nodes[snap().edges[1].b].z-snap().nodes[snap().edges[1].a].z)-snap().edges[1].postDia/1000)-(Math.hypot(chosen.nodes[chosen.edges[1].b].x-chosen.nodes[chosen.edges[1].a].x,chosen.nodes[chosen.edges[1].b].z-chosen.nodes[chosen.edges[1].a].z)-chosen.edges[1].postDia/1000))<1e-7);assert.deepEqual(snap().edges[0],chosen.edges[0]);const valid=snap();nodes.gatePostDia.value=19;nodes.gatePostDia.checkValidity=()=>false;assert.equal(vm.runInContext('commitEditor()',c),false);assert.deepEqual(snap(),valid);
 const saved=JSON.parse(vm.runInContext('JSON.stringify(data)',context)),job=a.blankDesign();job.segments[0].length=4;job.segments[0].railCount=0;a.set(job);const simple=a.design();assert.equal(a.estimate().posts,3);assert.equal(a.estimate().mesh,4);assert.equal(a.estimate().rail,0);assert.ok(studioContext.meshChecks.parts(simple).items.every(p=>p.automatic===0));const next=a.insertSegment('fence');job.segments[next].railCount=2;job.segments[next].length=4;const mixed=a.design();assert.equal(a.estimate().posts,5);assert.equal(a.estimate().rail,8);assert.ok(studioContext.meshChecks.parts(mixed).items.some(p=>p.automatic>0));
 a.insertSegment('gate');const design=a.design(),r=report.customerReport(design),col=name=>r.columns.indexOf(name);assert.ok(col('圍籬長度(m)')>=0&&col('大門淨開口(m)')>=0);assert.equal(r.rows[0][col('圍籬長度(m)')],'4.00');assert.equal(r.rows[0][col('大門淨開口(m)')],'');assert.equal(r.rows[2][col('圍籬長度(m)')],'');assert.equal(r.rows[2][col('大門淨開口(m)')],'4.00');assert.equal(r.rows[2][col('立柱外徑(mm)')],'');assert.equal(r.rows[2][col('門柱外徑(mm)')],89.1);assert.equal(r.rows[0][col('門柱外徑(mm)')],'');assert.equal(r.rows[0][col('樣式')],'簡易圍籬');
 const oldHidden=structuredClone(design);oldHidden.outputFields={length:false,postDia:false,thickness:false,postLength:false};const hidden=report.customerReport(oldHidden);for(const name of ['大門淨開口(m)','門柱外徑(mm)','門柱厚度(mm)','門柱管長(m)'])assert.ok(!hidden.columns.includes(name));oldHidden.outputFields.gateWidth=true;assert.ok(report.customerReport(oldHidden).columns.includes('大門淨開口(m)'));
 const fenceSvg=studioContext.window.cadTest(design,0,{front:true,plan:false,full:true});assert.ok(fenceSvg.includes('圍籬長度 4 m'));assert.ok(!fenceSvg.includes('data-mounted='));assert.ok(!fenceSvg.includes('柱心長度／大門淨開口'));const gateSvg=studioContext.window.cadTest(design,2,{front:true,plan:true});assert.ok(gateSvg.includes('大門淨開口 4 m'));assert.ok(gateSvg.includes('門柱 Ø89.1 mm'));assert.ok(!gateSvg.includes('門柱心'));assert.ok(!gateSvg.includes('圍籬長度(m)：4'));assert.ok(report.csv(design).includes('門柱厚度(mm)'));a.set(saved);
 console.log('PASS simple fence UI/quantities and mixed rails, material thickness presets/custom overrides, independent fence/gate numeric controls, diameter presets, pending commits and validation, separate length/post output fields and legacy output toggles');
}

// The survey form keeps fence/gate post values separate and transfers net openings correctly.
{
 const saved=JSON.parse(vm.runInContext('JSON.stringify(data)',context)),job=a.fresh(),formNodes={};a.set(job);const before=JSON.parse(JSON.stringify(a.design()));const legacy=a.migrate(JSON.parse(JSON.stringify(job)));a.set(legacy);assert.equal(JSON.stringify(a.design()),JSON.stringify(before));a.set(job);
 let changed;context.document.getElementById=id=>formNodes[id]??={};context.document.addEventListener=(name,fn)=>{if(name==='change')changed=fn};vm.runInContext('globalThis.oldPostRender=render;globalThis.oldPostUpdate=update;render=()=>{};update=()=>{};',context);vm.runInContext(fs.readFileSync(root+'/app.js','utf8').split(/\r?\n/).find(l=>l.startsWith("document.addEventListener('change'")),context);
 const edit=(index,key,value)=>changed({target:{dataset:{key},value:String(value),validity:{valid:true},closest:selector=>selector==='.segment'?{dataset:{index:String(index)}}:null}});
 const fence=JSON.parse(JSON.stringify(job.segments[0]));edit(2,'postMaterialPreset','galv');assert.equal(job.segments[2].gatePostThickness,1.8);assert.equal(job.segments[2].postThickness,1.4);edit(2,'gatePostDia',60.5);edit(2,'gateOpening',4);assert.equal(a.design().edges[2].postDia,60.5);assert.equal(a.design().edges[2].thickness,1.8);assert.ok(Math.abs(job.segments[2].length-4.0605)<1e-9);assert.deepEqual(JSON.parse(JSON.stringify(job.segments[0])),fence);assert.equal(report.customerReport(a.design()).rows[2][report.customerReport(a.design()).columns.indexOf('大門淨開口(m)')],'4.00');
 edit(0,'postMaterialPreset','galv');assert.equal(job.segments[0].postThickness,1.8);edit(0,'postMaterialPreset','zinc');assert.equal(job.segments[0].postThickness,1.4);edit(0,'postThickness',2.3);assert.equal(job.segments[0].postThickness,2.3);assert.equal(a.design().edges[0].material,'zinc');edit(0,'postDia',61.5);assert.equal(a.design().edges[0].postDia,61.5);assert.equal(a.design().edges[2].postDia,60.5);assert.equal(a.design().edges[2].thickness,1.8);
 const model=confirmation.model({...job,design:a.design()});assert.ok(model.materials.some(r=>r.name.startsWith('門柱')&&r.name.includes('60.5')&&r.name.includes('1.8mm')));assert.ok(model.materials.some(r=>r.name.includes('淨開口 4m')));const restored=a.validate(a.migrate(JSON.parse(JSON.stringify(job))));assert.equal(restored.segments[2].gatePostDia,60.5);assert.equal(restored.segments[2].gatePostThickness,1.8);assert.ok(!Object.hasOwn(a.design().edges[2],'gatePostDia'));
 const bad=structuredClone(job);bad.segments[2].gatePostDia=20;assert.throws(()=>a.validate(bad));bad.segments[2].gatePostDia=60.5;bad.segments[2].gatePostThickness=0;assert.throws(()=>a.validate(bad));job.segments[2].gatePostThickness=null;job.segments[2].postThickness=null;assert.ok(confirmation.model({...job,design:a.design()}).materials.some(r=>r.name.startsWith('門柱')&&r.name.includes('厚度待確認')));
 const only=a.blankDesign();a.set(only);edit(0,'componentStyle','simple');vm.runInContext('oldPostRender()',context);assert.ok(formNodes.segments.innerHTML.includes('簡易圍籬'));assert.ok(!formNodes.segments.innerHTML.includes('data-key="railCount"'));assert.ok(!formNodes.segments.innerHTML.includes('data-pipe="railDia"'));assert.ok(formNodes.segments.innerHTML.indexOf('data-key="postMaterialPreset"')<formNodes.segments.innerHTML.indexOf('data-pipe="postDia"'));assert.ok(formNodes.segments.innerHTML.includes('data-custom-field="postDia" hidden>'));edit(0,'componentStyle','fence');assert.equal(only.segments[0].railCount,2);
 vm.runInContext('render=oldPostRender;update=oldPostUpdate;',context);a.set(saved);console.log('PASS actual survey style/material/diameter controls, independent gate post fields, net-opening input, legacy geometry and unknown-thickness preservation, JSON and simple-field visibility');
}

// Large-canvas mode and selected-only framing affect the camera, never the saved design.
{
 const classes=new Set(),button={setAttribute(k,v){this[k]=v}},call={focus:0,scroll:null},canvas={getContext:()=>({setTransform(){}}),getBoundingClientRect:()=>classes.has('canvas-expanded')?{width:1000,height:700}:{width:360,height:300},focus(){call.focus++}};
 const {swingGateLeaves,swingArcs}=require('./reference-drawing.js')({});
  const c={swingGateLeaves,swingArcs,document:{getElementById:id=>id==='scene'?canvas:button,body:{classList:{contains:n=>classes.has(n),toggle(n,on){on?classes.add(n):classes.delete(n)}}},querySelector:()=>null},window:{didFit:true,devicePixelRatio:2,scrollY:150,scrollTo:(x,y)=>call.scroll=y},requestAnimationFrame:fn=>fn(),draw(){},endDrag(){}};vm.createContext(c);
 vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+slidingSource+['length','basis','project','fit','resizeCanvas','toggleCanvasFocus','handleStudioShortcut'].map(n=>studioScript.match(new RegExp('^function '+n+'\\([^\\n]+','m'))[0]).join('\n'),c);
 const before=vm.runInContext('JSON.stringify(state)',c);vm.runInContext('toggleCanvasFocus()',c);assert.ok(classes.has('canvas-expanded'));assert.equal(button['aria-pressed'],'true');assert.ok(button.textContent.includes('返回一般畫面'));assert.equal(canvas.width,2000);assert.equal(canvas.height,1400);assert.equal(vm.runInContext('JSON.stringify(state)',c),before);assert.equal(vm.runInContext('history.length',c),0);
 vm.runInContext('handleStudioShortcut({key:"Escape",target:{tagName:"CANVAS",closest:()=>null}})',c);assert.ok(!classes.has('canvas-expanded'));assert.equal(button['aria-pressed'],'false');assert.equal(canvas.width,720);assert.equal(canvas.height,600);assert.equal(call.scroll,150);assert.equal(vm.runInContext('JSON.stringify(state)',c),before);
 const framing=vm.runInContext('state={...state,nodes:[{x:0,z:0},{x:100,z:0},{x:104,z:0}],edges:[{...defaults,a:0,b:1},{...defaults,a:1,b:2}]};selected=1;fit();const allScale=scale;fit("selected");JSON.stringify({allScale,selectedScale:scale,points:[state.nodes[1],state.nodes[2]].flatMap(p=>[0,state.edges[1].height].map(y=>project({...p,y})))})',c);const result=JSON.parse(framing);assert.ok(result.selectedScale>result.allScale*3);for(const p of result.points){assert.ok(p.x>=0&&p.x<=360);assert.ok(p.y>=0&&p.y<=300);}assert.equal(vm.runInContext('state.nodes[1].x',c),100);assert.equal(vm.runInContext('history.length',c),0);
 console.log('PASS expanded canvas enter/return/Escape, resized high-DPI drawing, selected-only framing and unchanged design/history');
}

// Fold and viewer controls are UI state only; construction data and totals stay intact.
{
 const events={},nodes={},panels=[],calls={scroll:0};
 const doc={getElementById:id=>nodes[id]??={addEventListener(type,fn){events[type]=fn},querySelectorAll:()=>panels},querySelector:selector=>panels.find(p=>selector.includes('"'+p.dataset.index+'"'))};
 const c={sqFenceMaterials:require('./fence-materials.js'),document:doc,window:{},localStorage:{getItem:()=>null},structuredClone,clearTimeout(){}};vm.createContext(c);
 const full=fs.readFileSync(__dirname+'/app.js','utf8');vm.runInContext(full.slice(0,full.indexOf("document.addEventListener('change'"))+';update=()=>{};globalThis.job=fresh();data=job;render();',c);
 let headings=nodes.segments.innerHTML.match(/<details class="segment"[^>]*>/g);assert.equal(headings.length,3);assert.ok(headings[0].includes('open'));assert.ok(!headings[1].includes('open'));assert.ok(nodes.segments.innerHTML.includes('柱距 2 m'));
 const job=JSON.parse(vm.runInContext('JSON.stringify(job)',c));for(const [i,s]of job.segments.entries())panels.push({dataset:{index:String(i),segmentId:s.id},open:i===0,scrollIntoView(){calls.scroll++}});
 vm.runInContext(['setSegmentsOpen','showSegment'].map(name=>full.match(new RegExp('^function '+name+'\\([^\\n]+','m'))[0]).join('\n')+'\n'+full.match(/^\$\('segments'\)\.addEventListener\('toggle'[^\n]+/m)[0],c);
 const bridgeMessages=[];
 nodes.studio={contentWindow:{postMessage(message){bridgeMessages.push(message)}}};
 c.location={origin:'https://example.test'};
 c.window.addEventListener=(name,fn)=>events[name]=fn;
 vm.runInContext('studioLoaded=true;refreshSurveySegmentChoices();selectSurveySegment(2)',c);
 assert.equal(nodes.surveySegment.value,job.segments[2].id);
 assert.equal(bridgeMessages.at(-1).id,job.segments[2].id);
 vm.runInContext(full.slice(full.indexOf("window.addEventListener('message',event=>"),full.indexOf('function download(')),c);
 events.message({origin:c.location.origin,source:{},data:{type:'sq-studio-selected',id:job.segments[0].id}});
 assert.equal(nodes.surveySegment.value,job.segments[2].id);
 events.message({origin:c.location.origin,source:nodes.studio.contentWindow,data:{type:'sq-studio-selected',id:job.segments[1].id}});
 assert.equal(nodes.surveySegment.value,job.segments[1].id);
 assert.equal(bridgeMessages.length,1,'studio selections must not echo back');
 vm.runInContext("insertSegment('fence',0);refreshSurveySegmentChoices();removeSegment(1);refreshSurveySegmentChoices()",c);
 assert.equal(nodes.surveySegment.value,job.segments[1].id);
 vm.runInContext('studioLoaded=false',c);
 console.log('PASS survey selection follows segment IDs across reordering and iframe messages');
 const unchanged=vm.runInContext('JSON.stringify({data,quote:quote()})',c);vm.runInContext('setSegmentsOpen(false);render()',c);assert.ok(panels.every(p=>!p.open));assert.ok(!(nodes.segments.innerHTML.match(/<details class="segment"[^>]*>/g)).some(x=>x.includes('open')));
 vm.runInContext('showSegment(1);render()',c);assert.equal(panels[1].open,true);headings=nodes.segments.innerHTML.match(/<details class="segment"[^>]*>/g);assert.ok(headings[1].includes('open'));assert.equal(calls.scroll,1);
 panels[1].open=false;events.toggle({target:{...panels[1],matches:()=>true}});vm.runInContext('render()',c);assert.ok(!nodes.segments.innerHTML.match(/<details class="segment"[^>]*>/g)[1].includes('open'));
 vm.runInContext('setSegmentsOpen(true)',c);assert.ok(panels.every(p=>p.open));assert.equal(vm.runInContext('JSON.stringify({data,quote:quote()})',c),unchanged);
 c.window.addEventListener=(name,fn)=>events[name]=fn;vm.runInContext(full.match(/^let printSegmentState=[^\n]+/m)[0],c);panels[0].open=false;panels[1].open=true;panels[2].open=false;events.beforeprint();assert.ok(panels.every(p=>p.open));events.afterprint();assert.deepEqual(panels.map(p=>p.open),[false,true,false]);assert.equal(vm.runInContext('JSON.stringify({data,quote:quote()})',c),unchanged);
 vm.runInContext('segmentOpen.set(job.segments[1].id,false);data.segments.reverse();render()',c);assert.ok(!nodes.segments.innerHTML.match(/<details class="segment"[^>]*>/g)[1].includes('open'));assert.ok(nodes.segments.innerHTML.includes('data-insert-fence'));
 const classes=new Set(),btn={setAttribute(k,v){this[k]=v}},camera={fit:0,resize:0,scroll:0},state=JSON.stringify(job);
 const tools={$:()=>btn,document:{body:{classList:{toggle(k,on){on?classes.add(k):classes.delete(k)}}},getElementById:()=>btn},requestAnimationFrame:fn=>fn(),resizeCanvas(){camera.resize++},fit(){camera.fit++},canvas:{scrollIntoView(){camera.scroll++}},state:JSON.parse(state)};vm.createContext(tools);
 vm.runInContext(studioScript.match(/^function setMobileTools\([^\n]+/m)[0]+';setMobileTools(true);',tools);assert.ok(classes.has('mobile-tools-open'));assert.equal(btn['aria-expanded'],'true');assert.equal(btn.textContent,'返回大圖');vm.runInContext('setMobileTools(false)',tools);assert.ok(!classes.has('mobile-tools-open'));assert.equal(btn['aria-expanded'],'false');assert.equal(camera.scroll,1);assert.equal(camera.fit,2);assert.equal(JSON.stringify(tools.state),state);
 const bridgeCode=fs.readFileSync(__dirname+'/studio.html','utf8').match(/\(function\(\)\{\r?\n if\(new URLSearchParams\(location.search\).has\('embed'\)\)[\s\S]*?\}\)\(\);/)[0],bridgeNodes={},memory=new Map(),nav={search:'?survey=test-token&overview=1',pathname:'/studio.html'},bridgeCalls={focus:0,cad:0};
 const bridgeUI={URLSearchParams,location:nav,key:'qa-studio',state:{name:'before',edges:[]},selected:-1,history:[],future:[],clone:structuredClone,validate:x=>x,unifyFenceSpecs:x=>x,$:id=>bridgeNodes[id]??={},localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},window:{history:{replaceState(){nav.search=''}},surveyStudioBridge:{load:()=>({name:'transferred',edges:[{}]}),consume(){}}},sync(){},fit(){},draw(){},toggleCanvasFocus(){bridgeCalls.focus++},openCAD(){bridgeCalls.cad++}};vm.createContext(bridgeUI);vm.runInContext(bridgeCode,bridgeUI);assert.equal(nav.search,'');assert.equal(bridgeCalls.focus,1);assert.equal(bridgeCalls.cad,0);assert.equal(bridgeUI.state.name,'transferred');assert.equal(bridgeUI.history.length,1);
 console.log('PASS fold first/default, collapse/expand all, auto-open target, native toggle retention, stable IDs on rerender, print restore, unchanged survey/quote, mobile settings return and overview request retained after transfer URL cleanup');
}

{
 const m=require('./fence-materials.js'),report=require('./confirmation.js');
 const survey=a.fresh();survey.segments.pop();a.set(survey);
 const [raised,ground]=survey.segments;
 for(const e of survey.segments)Object.assign(e,{length:4,height:1.5,railCount:2,turn:0,spacing:2,postDia:48.6,meshFix:'band'});
 vm.runInContext("setComponentStyle(data.segments[0],'picket')",context);
 assert.equal(raised.panelType,'wave');assert.equal(raised.panelGap,3);
 assert.equal(m.panelInfo(raised).width,11.5);
 assert.equal(m.boardLayout(raised,2).count,13);
 raised.wallHeight=.8;
 assert.equal(a.estimate().posts,6);assert.equal(a.estimate().mesh,4);
 assert.equal(a.lines().find(l=>l.key==='mesh').qty,4);
 Object.assign(ground,{panelType:'wood',panelGap:0,wallHeight:0});
 assert.equal(m.panelInfo(ground).width,7.2);assert.equal(m.panelInfo(ground).thickness,1.1);
 assert.equal(m.boardLayout(ground,2).count,27);
 assert.equal(m.boardLayout({...ground,panelGap:3},2).count,19);
 assert.equal(a.estimate().mesh,0);
 const parts=a.estimate().accessories.items;
 for(const k of ['band','tail','through','corner','ring','link'])assert.equal(parts.find(x=>x.key===k).total,0,'picket excludes '+k);
 const snapshot={...survey,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()};
 const model=report.model(snapshot,'quote');
 assert.match(model.summary,/菱形網 0 m.*柵欄 8 m/);
 assert.ok(model.notices.some(t=>t.includes('板材費未計入')));
 assert.ok(!model.materials.some(r=>r.name.includes('菱形網')));
 assert.equal(model.materials.filter(r=>r.name.startsWith('立柱 ')).reduce((n,r)=>n+r.qty,0),6);
 const drawings=report.drawings(model.design,true);
 assert.equal(drawings.length,2);
 assert.match(drawings[0].svg,/data-retaining-wall/);assert.match(drawings[0].svg,/既有擋土牆高 80 cm｜圍籬頂端離地 230 cm/);
 assert.match(drawings[0].svg,/牆高 80 cm/);
 assert.ok(model.notices.some(t=>t.includes('既有擋土牆高 80 cm，圍籬頂端離地 230 cm')));
 assert.equal(model.design.edges[0].wallHeight,.8);
 assert.equal(m.toCm(.29),29);
 assert.equal(m.wallWidthCm(raised),15);
 assert.match(drawings[0].svg,/牆寬 15 cm/);
 assert.match(drawings[0].svg,/data-wall-plan="true"/);
 assert.doesNotMatch(drawings[1].svg,/牆寬/);
 const cost=a.quote().total,qty=JSON.stringify(a.estimate());
 raised.wallWidth=.255;
 assert.equal(m.wallWidthCm(raised),25.5);
 assert.equal(a.quote().total,cost);assert.equal(JSON.stringify(a.estimate()),qty);
 assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(survey)))).segments[0].wallWidth,.255);
 const customDesign=a.design();
 const customReport=report.model({...snapshot,design:customDesign});
 assert.ok(customReport.notices.some(t=>t.includes('牆寬 25.5 cm')));
 assert.match(report.drawings(customDesign,true)[0].svg,/牆寬 25.5 cm/);
 customDesign.outputFields={wallWidth:false};
 assert.doesNotMatch(report.drawings(customDesign,true)[0].svg,/牆寬/);
 const fp=m.wallFootprint(raised,{x:0,z:0},{x:3,z:4});
 assert.ok(Math.abs(Math.hypot(fp[0].x-fp[3].x,fp[0].z-fp[3].z)-.255)<1e-10);
 assert.deepEqual(m.wallFootprint(ground,{x:0,z:0},{x:3,z:4}),[]);
 const group=structuredClone(customDesign);
 group.edges[1]={...group.edges[0],a:1,b:2,wallWidth:.2};
 assert.equal(report.drawings(group,true).length,2);
 group.edges[1].wallWidth=.255;
 assert.equal(report.drawings(group,true).length,1);
 for(const wallWidth of [0,-1,NaN,'20',null,Infinity])assert.throws(()=>m.validateSection({...raised,wallWidth}));
 console.log('PASS retaining wall width presets, diagonal footprint, independent grouping, dimensions and unchanged quote');
 assert.match(vm.runInContext('segmentSpecs(data.segments[0])',context),/擋土牆離地高度 cm[^<]*<input data-key="wallHeight" value="80"/);
 assert.match(drawings[0].svg,/data-board="wave"/);assert.match(drawings[1].svg,/data-board="wood"/);
 assert.match(drawings[1].svg,/間隙 0 cm/);
 assert.doesNotMatch(drawings[1].svg,/data-retaining-wall|data-mesh="true"|data-mounted="band"/);
 assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(survey)))).segments[1].panelGap,0);
 ground.wallHeight=.8;assert.equal(a.estimate().posts,5);
 ground.existing=true;assert.equal(a.estimate().posts,2);
 ground.wallHeight=0;assert.equal(a.estimate().posts,3);
 for(const invalid of [{panelType:'bad'},{panelGap:-1},{wallHeight:-.1},{panelGap:NaN},{wallHeight:'1'}])
  assert.throws(()=>a.validate({...survey,segments:[{...raised,...invalid}]}));
 console.log('PASS picket widths, gaps including zero, mixed wall heights, shared posts, mesh exclusions, reports and JSON');
}

{
 const m=require('./fence-materials.js'),confirmation=require('./confirmation.js');
 const survey=a.fresh();survey.segments.pop();a.set(survey);
 const [wave,wood]=survey.segments;
 for(const e of survey.segments)Object.assign(e,{length:4,height:1.5,turn:0,spacing:2,postDia:48.6,panelGap:3});
 Object.assign(wave,{panelType:'wave',wallHeight:.8});wood.panelType='wood';
 const initial=a.estimate().boardOrder;
 assert.equal(initial.kerfMm,3);
 assert.deepEqual([initial.runs[0].bays,initial.runs[0].perBay,initial.wavePieces,initial.runs[0].feet,initial.waveFeet],[2,13,26,5,130]);
 assert.deepEqual([initial.woodPieces,initial.stock,initial.plan[0].offcutCm],[38,19,63.4]);
 assert.equal(m.boardRun({...wave,height:1.515}).feet,5);
 assert.equal(m.boardRun({...wave,height:1.516}).feet,6);
 assert.match(m.boardOrderRows(initial).flat().join(' '),/原板 19 片，每片裁 150 cm × 2/);
 const snapshot={...survey,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()};
 const customer=confirmation.model(snapshot);
 assert.ok(customer.materials.some(x=>x.unit==='片'&&x.qty===26));
 assert.ok(!customer.notices.join('').includes('鋸縫'));
 assert.match(confirmation.model(snapshot,true).notices.join(' '),/鋸縫 3 mm/);
 assert.match(report.csv(a.design()),/柵欄訂料試算/);
 assert.doesNotMatch(report.csv({...a.design(),outputFields:{boardOrder:false,panelPieces:false}}),/柵欄訂料試算|柵欄成品/);
 wood.height=1.82;
 assert.equal(a.estimate().boardOrder.stock,38);
 const quoteBefore=a.quote();survey.boardKerfMm=0;
 assert.equal(a.estimate().boardOrder.stock,19);
 assert.deepEqual(a.quote(),quoteBefore);
 assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(survey)))).boardKerfMm,0);
 for(const invalid of [-1,NaN,'3',null,101,0.03])assert.throws(()=>m.validateKerf(invalid));
 survey.boardKerfMm=3;wave.panelType='wood';wave.height=2;wood.height=1.6;
 const mixed=a.estimate().boardOrder;
 assert.equal(mixed.stock,38);
 assert.deepEqual(mixed.plan,[{qty:38,cuts:[{height:200,n:1},{height:160,n:1}],offcutCm:3.4}]);
 wood.height=1.64;assert.equal(a.estimate().boardOrder.stock,38+19); // 200 and 164 cannot share, but two 164s still fit.
 wood.height=1.637;assert.equal(a.estimate().boardOrder.stock,38);
 wave.existing=true;wood.height=3.64;
 assert.equal(a.estimate().boardOrder.woodPieces,38);
 assert.equal(a.estimate().boardOrder.stock,38);
 wood.height=3.65;const over=a.estimate().boardOrder;
 assert.equal(over.stock,0);assert.match(over.warnings[0],/另訂長料/);
 assert.equal(m.boardRun({...wood,meshOnly:true}),null);
 assert.equal(m.boardRun({...wood,type:'gate'}),null);
 console.log('PASS board ordering by span, per-piece Taiwan feet, shared stock, kerf, overlength, exports and exclusions');
}
{
 const above=vm.runInContext('postAbove',studioContext);
 const plate={base:'plate',depth:0,postLength:1.8},direct={base:'direct',depth:.5,postLength:2.3};
 const buried={base:'buried',depth:.3,postLength:2.1};
 for(const [first,second] of [[plate,direct],[direct,plate],[plate,buried],[buried,direct],[direct,buried]]){
  const edges=[first,second].map((f,i)=>({...f,a:i,b:i+1,style:'clamp',panelType:'wood',height:1.8,spacing:2,postDia:48.6}));
  const drawing={nodes:[{x:0,z:0},{x:4,z:0},{x:4,z:4}],edges};
  const before=JSON.stringify(drawing),posts=studioContext.meshChecks.posts(drawing);
  assert.equal(posts.length,5);
  assert.ok(posts.every(({e})=>Math.abs(above(e)-1.8)<1e-8));
  assert.equal(JSON.stringify(drawing),before);
  edges[1].postLength+=.1;
  const joint=studioContext.meshChecks.posts(drawing).find(({p})=>p.x===4&&p.z===0);
  assert.ok(Math.abs(above(joint.e)-1.9)<1e-8);
 }
 console.log('PASS shared post above-ground length at mixed plate and buried corners, in either order');
}

{
 const job=a.blankDesign();a.set(job);
 const e=job.segments[0];Object.assign(e,{length:156,spacing:2,railCount:2});
 assert.equal(e.mesh,57);assert.equal(e.meshChoice,'2英吋／57mm');
 assert.equal(vm.runInContext('sample().edges[0].mesh',studioContext),57);
 const before=(html,x,y)=>assert.ok(html.indexOf(x)>=0&&html.indexOf(x)<html.indexOf(y),x+' before '+y);
 before(studio,'id="base"','id="basePreset"');
 for(const id of ['basePreset','baseSize','depth'])before(studio,'id="'+id+'"','id="postLength"');
 mobile.setFoundation(e,'plate');
 const fields=vm.runInContext('segmentSpecs(data.segments[0])',context);
 before(fields,'data-key="base"','data-pipe="baseSize"');before(fields,'data-pipe="baseSize"','data-key="postLength"');
 for(const size of [12,15,17.5]){
  e.baseSize=size;
  const d=a.design();report.validate(d);
  assert.equal(d.edges[0].basePreset,size===17.5?'custom':String(size));
  assert.equal(d.edges[0].baseSize,size);
  assert.ok(confirmation.model({...job,design:d}).methods.some(t=>t.includes('底板 '+size+' × '+size+' cm')));
  const table=report.customerReport(d);
  assert.equal(table.rows[0][table.columns.indexOf('橫桿合計(支)')],156);
  for(const allSpecs of [false,true]){
   const svg=studioContext.window.cadTest(d,0,{front:true,plan:false,allSpecs});
   assert.doesNotMatch(svg,/data-spec-field="railPieces"|橫桿合計|156 支/);
   assert.match(svg,/data-spec-field="railCount"/);assert.match(svg,/2英吋／57mm/);
  }
 }
 e.baseSize=101;assert.throws(()=>a.validate(job),/底板/);
 console.log('PASS foundation before post length, plate presets and custom size, 57mm default and CAD-only rail total omission');
}

{
 const m=require('./fence-materials.js'),job=a.blankDesign(),e=job.segments[0];a.set(job);
 Object.assign(e,{length:10,spacing:3,railLength:3,railCount:2});
 const positions=()=>{const plan=m.bayPlan(e);return Array.from({length:plan.count+1},(_,i)=>plan.at(i))};
 assert.deepEqual(positions(),[0,2.5,5,7.5,10]);
 assert.doesNotMatch(m.bayControls(e),/checked|看圖/);
 const rates=JSON.stringify(a.estimate().railPieces);
 m.setBayOption(e,'tailMode',true);
 assert.deepEqual(positions(),[0,3,6,9,10]);
 assert.deepEqual(m.cutSizes(e).map(x=>[x.pitch,x.cut,x.qty]),[[3000,2900,3],[1000,900,1]]);
 assert.equal(a.estimate().posts,5);
 assert.equal(JSON.stringify(a.estimate().railPieces),rates);
 assert.equal(a.design().edges[0].spanMode,'tail');
 assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(job)))).segments[0].cutProfile,'through170');
 const drawing=()=>studioContext.window.cadTest(a.design(),0,{front:true,full:true,plan:true,postMarkers:true});
 assert.match(drawing(),/柱距 1 m/);
 assert.equal((drawing().match(/data-post="above"/g)||[]).length,5);
 for(const panelType of ['wave','wood']){
  const panel={...e,panelType,panelGap:3};
  assert.equal(m.boardRun(panel).pieces,3*m.boardLayout(panel,3).count+m.boardLayout(panel,1).count);
 }
 m.setBayOption(e,'equalMode',true);
 assert.deepEqual(positions(),[0,2.5,5,7.5,10]);
 assert.match(drawing(),/柱距 2.5 m/);
 assert.deepEqual(m.cutSizes(e).map(x=>x.cut),[2400]);
 for(const [spacing,posts] of [[2,16],[3,11]]){
  Object.assign(e,{length:30,spacing});
  assert.equal(a.estimate().posts,posts);
  assert.equal(m.cutSizes(e)[0].cut,spacing*1000-100);
 }
 m.setBayOption(e,'tailMode',true);
 e.length=6.05;
 assert.match(m.bayControls(e),/尾跨太短/);
 assert.doesNotMatch(m.bayControls(e),/試切 -/);
 for(const props of [{type:'gate'},{existing:true},{meshOnly:true},{railCount:0},{railCount:1,postCap:'ring'}]){
  assert.deepEqual(m.cutSizes({...e,...props}),[]);
 }
 assert.throws(()=>m.validateSection({...e,cutProfile:'__proto__'}));
 assert.throws(()=>m.validateSection({...e,spanMode:'bad'}));
 const i=a.insertSegment('fence');assert.equal(job.segments[i].spanMode,undefined);
 m.setBayOption(e,'tailMode',false);
 assert.equal(e.spanMode,undefined);assert.equal(e.cutProfile,undefined);
 console.log('PASS opt-in last bay, equal spacing, cuts, ordinary cases, boards, CAD, saved options and stock pricing');
}

{
 // 管子不裁切：柱心距＝管長＋兩端夾具；夾具長度依立柱粗細帶入，可自行改。
 const m=require('./fence-materials.js'),job=a.blankDesign(),e=job.segments[0];a.set(job);
 Object.assign(e,{length:9.6,spacing:2.1,railLength:3,railCount:2,postDia:60.5});
 const cm=()=>{const p=m.bayPlan(e);return Array.from({length:p.count},(_,i)=>Math.round((p.at(i+1)-p.at(i))*1e4)/100)};
 m.setBayOption(e,'stockMode',true);a.validate(job);
 assert.equal(e.railLength,2,'2.1 m typed by hand goes back to the 2 m pipe');
 assert.deepEqual(cm(),[210,210,210,210,120]);
 assert.equal(m.bayPlan(e).label,'每跨 210 cm × 4 跨，最後一跨 120 cm（管子剩 110 cm）');
 assert.deepEqual(m.cutSizes(e).map(x=>[x.pitch,x.cut,x.qty]),[[2100,2000,4],[1200,1100,1]]);
 assert.equal(a.estimate().posts,6);
 assert.deepEqual(a.estimate().railPieces.map(p=>p.qty),[10]);
 assert.match(m.bayControls(e),/實際量過/);
 for(const [dia,end,pitch] of [[42.7,5,2.1],[48.6,5,2.1],[60.5,5,2.1],[76.3,5.8,2.116],[89.1,6.5,2.13],[114,7.7,2.154]]){
  e.postDia=dia;a.validate(job);
  assert.equal(Math.round(m.clampEndOf(e)*1e4)/100,end);assert.equal(e.spacing,pitch);
  assert.ok(m.clampEndOf(e)*1000>=dia/2+15.75,'pipe end clears the bolt beside the post');
  assert.equal(/還沒量/.test(m.bayControls(e)),dia!==60.5);
 }
 e.postDia=60.5;m.setBayOption(e,'clampEnd','4.6');assert.equal(e.spacing,2.092);
 e.postDia=89.1;a.validate(job);assert.equal(e.spacing,2.092,'a typed size stays when the post changes');
 const saved=a.validate(a.migrate(JSON.parse(JSON.stringify(job)))).segments[0];
 assert.deepEqual([saved.spanMode,saved.clampEnd,saved.spacing],['stock',.046,2.092]);
 m.setBayOption(e,'clampEnd','');assert.equal(e.clampEnd,undefined);assert.equal(e.spacing,2.13);
 assert.throws(()=>m.setBayOption(e,'clampEnd','40'));m.setBayOption(e,'clampEnd','');
 assert.throws(()=>m.setBayOption(structuredClone(e),'stockPipe',''));
 e.postDia=60.5;m.setBayOption(e,'stockPipe','3');assert.equal(e.spacing,3.1);m.setBayOption(e,'stockPipe','2');
 e.length=21;assert.deepEqual(cm(),Array(10).fill(210));assert.match(m.bayControls(e),/每支管子都不用裁/);
 e.length=4.25;assert.match(m.bayControls(e),/最後一跨太短/);
 e.length=9.6;
 const drawing=studioContext.window.cadTest(a.design(),0,{front:true,full:true});
 assert.equal((drawing.match(/>210</g)||[]).length,4);assert.match(drawing,/>120</);
 const n=a.insertSegment('fence');assert.deepEqual([job.segments[n].spanMode,job.segments[n].spacing],[undefined,2],'a new section starts from the pipe length');
 m.setBayOption(e,'equalMode',true);assert.deepEqual([e.spanMode,e.spacing],['equal',2]);
 // 其他模式的試切也依立柱粗細；沒有實量圖的尺寸不連到 170 mm 圖。
 assert.match(m.bayControls(e),/看圖/);assert.equal(m.cutSizes(e)[0].cut,1820);
 e.postDia=76.3;assert.equal(m.cutSizes(e)[0].cut,1804);assert.doesNotMatch(m.bayControls(e),/看圖/);assert.match(m.bayControls(e),/尚未實量/);
 console.log('PASS uncut pipe bays, clamp length by post size, typed override, tail pipe, drawing labels and restore');
}

{
 const m=require('./fence-materials.js'),job=a.blankDesign(),e=job.segments[0];a.set(job);
 Object.assign(e,{spacing:3,length:36.5,railCount:2,postLength:2,meshFix:'band'});
 m.setBayOption(e,'endsMode',true);
 for(const [L,mid] of [[36.5,11],[33.5,10]]){
  e.length=L;
  const plan=m.bayPlan(e);
  assert.equal(plan.count,mid+2);
  assert.equal(plan.at(0),0);
  for(let j=0;j<=mid;j++)assert.equal(plan.at(j+1),1.75+3*j);
  assert.equal(plan.at(plan.count),L);
  assert.equal(plan.label,'兩端各 175 cm，中間 300 cm × '+mid+' 跨');
  assert.deepEqual(m.cutSizes(e).map(g=>[g.pitch,g.qty,g.cut]),[[1750,2,1650],[3000,mid,2900]]);
  assert.equal(a.estimate().posts,mid+3);
  assert.equal(m.railGroups(a.design())[0].qty,(mid+2)*2);
  assert.equal(m.accessoryCount(a.design()).items.find(i=>i.key==='band').automatic,4*(mid+3)+2*(4+mid*3));
  for(const panelType of ['wood','wave']){
   const b={...e,panelType};
   assert.equal(m.boardRun(b).pieces,2*m.boardLayout(b,1.75).count+mid*m.boardLayout(b,3).count);
  }
  const d=a.design(),cad=()=>studioContext.window.cadTest(d,0,{front:true,full:true,plan:true,postMarkers:true});
  assert(cad().includes(plan.label));assert.equal((cad().match(/data-post="above"/g)||[]).length,mid+3);
  d.outputFields={spacing:false};assert(!cad().includes(plan.label));
  assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(job)))).segments[0].spanMode,'ends');
 }
 for(const [L,n,p] of [[2,1,2],[3.5,2,1.75],[9,3,3],[9.000000001,3,3]]){
  const b=m.bayPlan(e,L);
  assert.equal(b.count,n);assert(Math.abs(b.first-p)<1e-8);assert.equal(b.groups.length,1);
 }
 for(const flags of [{existing:true},{meshOnly:true},{type:'gate'}])assert.equal(m.bayPlan({...e,...flags}).label,'');
 const gate={...job.segments[a.insertSegment('gate',0)],length:1.5891,gatePostDia:89.1,turn:0};
 assert.equal(gate.spanMode,undefined);
 job.segments=[gate,e,{...gate,id:gate.id+'b'}];
 assert.equal(a.estimate().posts,15);
 assert.equal(a.estimate().gates,2);
 const report=require('./confirmation.js').model({...job,design:a.design()});
 assert(report.methods.some(line=>line.includes('兩端各 175 cm，中間 300 cm × 10 跨')));
 assert.equal(report.materials.find(r=>r.name.startsWith('門柱 ')).qty,4);
 assert.equal(report.materials.find(r=>r.name.startsWith('立柱 ')).qty,11);
 console.log('PASS symmetric ends, two gate boundaries, cuts, rail and board quantities, bands, reports and CAD');
}
{
 // Opt-in gateWidthMode='center' preserves exact 1.50 m gate center-to-center width and 36.50 m rectangle closure (175 cm ends).
 const mats=require('./fence-materials.js'),ref=require('./reference-drawing.js'),conf=require('./confirmation.js');
 const stHtml=fs.readFileSync(require('path').join(__dirname,'studio.html'),'utf8');
 const stScript=stHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
 const gCtx={sqFenceMaterials:mats,window:{},document:{getElementById:()=>({getContext:()=>({})})},console};
 vm.createContext(gCtx);
 gCtx.window.createFenceReference=ref;
 vm.runInContext(stScript.slice(0,stScript.indexOf('try{const s=localStorage'))+stScript.match(/function length\([^\n]+/)[0]+stScript.slice(stScript.indexOf('function endpointShared('),stScript.indexOf('function editorValue('))+stScript.slice(stScript.indexOf('const meshNames='),stScript.indexOf('const {cadSVG'))+';const {cadSVG}=window.createFenceReference({length,outputEnabled,spanCount,railLevels,customerReport,accessoryCount});globalThis.gw={validate,setSegmentSpec,findNearUnjoinedEndpoints,specRows,customerReport,gateDisplayedWidth,gateTargetLength,cadSVG};',gCtx);
 const gw=gCtx.gw;
 const baseF={style:'clamp',panelType:'',panelGap:3,wallHeight:0,meshOnly:false,existing:false,railCount:3,railLength:3,topFix:'through',postCap:'',meshFix:'band',height:3,spacing:3,postDia:76.3,postLength:3.5,thickness:1.8,railShape:'round',railDia:30,railThickness:1.4,material:'galv',base:'direct',basePreset:'15',baseSize:15,depth:.5,wire:3.4,mesh:57,meshMat:'galv',meshColor:'green',angle:0,direction:1,brace:true,gateType:'single',slideOpen:0};
 const rect={format:'sq-fence-design',version:1,name:'center-gate-rect',nodes:[
  {x:0,z:0},{x:36.7,z:0},{x:36.7,z:1.5},{x:36.7,z:35},{x:36.7,z:36.5},{x:0,z:36.5}
 ],edges:[
  {...baseF,a:0,b:1},
  {...baseF,a:1,b:2,style:'gate',height:2,postLength:2.5,postDia:89.1,gateWidthMode:'center',gateTopFill:'auto'},
  {...baseF,a:2,b:3,spanMode:'ends',cutProfile:'through170'},
  {...baseF,a:3,b:4,style:'gate',height:2,postLength:2.5,postDia:76.3,gateWidthMode:'center',gateTopFill:'auto'},
  {...baseF,a:4,b:5},
  {...baseF,a:5,b:0}
 ]};
 gw.validate(rect);
 assert.equal(gw.findNearUnjoinedEndpoints(rect).length,0,'closed rectangle with center-mode gates has 0 gaps');
 assert.equal(mats.bayPlan(rect.edges[2],33.5).label,'兩端各 175 cm，中間 300 cm × 10 跨');
 gw.setSegmentSpec(rect,1,'postDia',76.3);
 assert.equal(rect.nodes[2].z,1.5,'changing gate postDia in center mode preserves center-to-center length');
 assert.equal(gw.gateDisplayedWidth(rect.edges[1],rect),1.5);
 assert.equal(gw.gateTargetLength(rect.edges[1],1.5),1.5);
 const rep=gw.customerReport(rect);
 const gateRow=rep.displayRows[1].find(item=>item.key==='gateWidth');
 assert.equal(gateRow.label,'大門柱心距');
 assert.equal(gateRow.value,'1.5 m');
 const svg=gw.cadSVG(rect,1,{front:true,plan:true});
 assert.ok(svg.includes('大門柱心距 1.5 m'),'CAD SVG front & plan show 大門柱心距 1.5 m');
 assert.throws(()=>gw.validate({...rect,edges:rect.edges.map((e,i)=>i===1?{...e,gateWidthMode:'bad'}:e)}));
 // Survey app.js round-trip with gateWidthMode='center'
 const sv=a.blankDesign();sv.segments[0].length=33.5;sv.segments[0].spacing=3;sv.segments[0].spanMode='ends';sv.segments[0].cutProfile='through170';
 a.set(sv);const gi=a.insertSegment('gate',0);sv.segments[gi].gateWidthMode='center';delete sv.segments[gi].gateOpening;sv.segments[gi].length=1.5;sv.segments[gi].gatePostDia=89.1;
 a.validate(sv);assert.equal(a.design().edges[gi].gateWidthMode,'center');
 const cf=conf.model({...sv,design:a.design()});
 assert.ok(cf.materials.some(r=>r.name.includes('柱心距 1.5m')),'confirmation report prints 柱心距 1.5m');
 // bayCm removes sub-0.01 cm floating-point noise without hiding real 0.01 cm differences.
 assert.equal(mats.bayPlan(rect.edges[2],36.70004).label,'兩端各 185 cm，中間 300 cm × 11 跨');
 assert.equal(mats.bayPlan(rect.edges[2],33.4842).label,'兩端各 174.21 cm，中間 300 cm × 10 跨');
 // Clicking a node must never auto-detach, and commitEditor must skip resize when #length is unchanged from syncedValue.
 assert.ok(!stScript.includes('if(!drag.moved&&!drag.cancelled){detachEndpoint('),'clicking node must not detach endpoint');
 assert.ok(stScript.includes("lengthEl.dataset.syncedValue")||stScript.includes("dataset.syncedValue"),'commitEditor guards resize using syncedValue');
 // autoJoinNearEndpoints(s, 0.005) merges overlapping <= 5 mm endpoints while preserving > 5 mm gaps.
 const overlap={format:'sq-fence-design',version:1,name:'overlap',nodes:[
  {x:0,z:0},{x:36.7,z:0},{x:36.70004,z:0},{x:36.70004,z:1.5},{x:36.72004,z:1.5},{x:36.72004,z:5}
 ],edges:[
  {...baseF,a:0,b:1},{...baseF,a:2,b:3,style:'gate',gateWidthMode:'center'},{...baseF,a:4,b:5}
 ]};
 assert.equal(gw.findNearUnjoinedEndpoints(overlap).length,2);
 const mergedTight=stHtml.match(/function autoJoinNearEndpoints\([\s\S]*?\n\}/);
 assert.ok(mergedTight);
 const ajCtx={validate:gw.validate,findNearUnjoinedEndpoints:gw.findNearUnjoinedEndpoints,Math,Set,Map};
 vm.createContext(ajCtx);
 vm.runInContext(mergedTight[0]+';globalThis.autoJoinNearEndpoints=autoJoinNearEndpoints;',ajCtx);
 assert.equal(ajCtx.autoJoinNearEndpoints(overlap,.005).merged,1,'<= 5 mm overlap auto-joins');
 assert.equal(overlap.edges[0].b,overlap.edges[1].a,'edge 0 and gate now share node');
 assert.notEqual(overlap.edges[1].b,overlap.edges[2].a,'2 cm gap untouched at 5 mm threshold');
 assert.equal(ajCtx.autoJoinNearEndpoints(overlap,.2).merged,1,'2 cm gap still joins via 20 cm repair');
 console.log('PASS gateWidthMode center-to-center option (studio, CAD, validation, survey transfer & confirmation)');
}

// Picket board bottom clearance (panelBottom) and rail height adjustment (railBottom / railTop).
{
 const mats=require('./fence-materials.js'),conf=require('./confirmation.js');
 const basePicket={style:'clamp',panelType:'wood',panelGap:3,wallHeight:0,height:1.5,postLength:2.2,depth:.5,base:'direct',postDia:48.6,railDia:30,spacing:2,railCount:3,railLength:2};
 assert.equal(mats.panelBottomOf(basePicket),0);
 assert.equal(mats.panelTopOf(basePicket),1.5);
 assert.equal(mats.railHeightSummary(basePicket),'');
 assert.equal(mats.panelInfo(basePicket).label,'塑木板（寬 7.2 cm、厚 1.1 cm）／間隙 3 cm');
 assert.deepEqual(mats.railLevels(basePicket).map(v=>Number(v.toFixed(4))),[0.18,0.8275,1.475]);

 // Panel bottom lifts default rails and updates panelTopOf/panelInfo without altering boardRun or quote.
 const raised={...basePicket,panelBottom:.2};
 assert.equal(mats.panelBottomOf(raised),.2);
 assert.equal(mats.panelTopOf(raised),1.7);
 assert.match(mats.panelInfo(raised).label,/／離地 20 cm$/);
 assert.deepEqual(mats.railLevels(raised).map(v=>Number(v.toFixed(4))),[0.38,1.0275,1.675]);

 // Custom railBottom/railTop across 1..4 rows, single-bound, and reversed-order tolerance.
 const custom3={...raised,railBottom:.35,railTop:1.55};
 assert.deepEqual(mats.railLevels(custom3).map(v=>mats.toCm(v)),[35,95,155]);
 assert.equal(mats.railHeightSummary(custom3),'下 35 cm～上 155 cm（中間等分）');
 assert.deepEqual(mats.railLevels({...custom3,railCount:4}).map(v=>mats.toCm(v)),[35,75,115,155]);
 assert.deepEqual(mats.railLevels({...custom3,railCount:2}).map(v=>mats.toCm(v)),[35,155]);
 assert.equal(mats.railHeightSummary({...custom3,railCount:2}),'下 35 cm～上 155 cm');
 assert.deepEqual(mats.railLevels({...raised,railCount:1,railTop:1.2}).map(v=>mats.toCm(v)),[120]);
 assert.equal(mats.railHeightSummary({...raised,railCount:1,railTop:1.2}),'離地 120 cm');
 assert.deepEqual(mats.railLevels({...raised,railBottom:.3}).map(v=>Number(v.toFixed(4))),[0.3,0.9875,1.675]);
 assert.deepEqual(mats.railLevels({...raised,railTop:1.4}).map(v=>Number(v.toFixed(4))),[0.38,0.89,1.4]);
 assert.deepEqual(mats.railLevels({...raised,railBottom:1.5,railTop:.4}).map(v=>mats.toCm(v)),[40,95,150]);
 assert.deepEqual(mats.railLevels({...custom3,railCount:0}),[]);
 assert.equal(mats.railHeightSummary({...custom3,railCount:0}),'');
 // Ordinary diamond mesh ignores panelBottom/railBottom/railTop.
 const plain={...basePicket,panelType:'',panelBottom:.3,railBottom:.5,railTop:1.2};
 assert.equal(mats.panelBottomOf(plain),0);
 assert.deepEqual(mats.railLevels(plain).map(v=>Number(v.toFixed(4))),[0.18,0.8275,1.475]);

 // Validation bounds and invalid values.
 for(const ok of [{panelBottom:0},{panelBottom:6},{railBottom:0},{railBottom:10},{railTop:0},{railTop:10},{panelBottom:undefined,railBottom:null,railTop:null}])mats.validateSection({...basePicket,...ok});
 for(const bad of [{panelBottom:-.01},{panelBottom:6.01},{panelBottom:NaN},{panelBottom:'0.2'},{railBottom:-.1},{railBottom:10.1},{railBottom:Infinity},{railTop:-.1},{railTop:10.1},{railTop:'1.5'}])assert.throws(()=>mats.validateSection({...basePicket,...bad}));

 // boardRun / boardOrder / quote invariance.
 const sv=a.blankDesign();Object.assign(sv.segments[0],{length:4,height:1.5,spacing:2,postDia:48.6,panelType:'wood',panelGap:3,railCount:3,railLength:2,postLength:2.2});
 a.set(sv);
 const beforeQuote=a.quote().total,beforeOrder=JSON.stringify(a.estimate().boardOrder);
 Object.assign(sv.segments[0],{panelBottom:.2,railBottom:.35,railTop:1.55});
 assert.equal(a.quote().total,beforeQuote,'panelBottom and rail heights do not alter quote');
 assert.equal(JSON.stringify(a.estimate().boardOrder),beforeOrder,'board ordering uses board height, not clearance');
 const roundTrip=a.validate(a.migrate(JSON.parse(JSON.stringify(sv))));
 assert.equal(roundTrip.segments[0].panelBottom,.2);
 assert.equal(roundTrip.segments[0].railBottom,.35);
 assert.equal(roundTrip.segments[0].railTop,1.55);

 // Legacy survey without new fields remains compatible.
 const legacy=a.blankDesign();Object.assign(legacy.segments[0],{panelType:'wave',panelGap:3,height:1.5});
 a.set(legacy);assert.equal(a.validate(a.migrate(JSON.parse(JSON.stringify(legacy)))).segments[0].panelBottom,undefined);

 // Survey segmentSpecs displays new fields & summary text.
 a.set(sv);
 const specsHtml=vm.runInContext('segmentSpecs(data.segments[0])',context);
 assert.match(specsHtml,/data-key="panelBottom" value="20"/);
 assert.match(specsHtml,/data-key="railBottom" value="35"/);
 assert.match(specsHtml,/data-key="railTop" value="155"/);
 assert.match(specsHtml,/目前橫桿：35、95、155 cm（中間自動等分）/);
 const segSum=vm.runInContext('segmentSummaryText(data.segments[0])',context);
 assert.match(segSum,/離地 20 cm/);
 assert.match(segSum,/下 35 cm～上 155 cm（中間等分）/);

 // accessoryCount: picket fences never emit pipe clamps (even with round rail), while mesh fences share/split by height.
 const accPicket=mats.accessoryCount({name:'picket',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...custom3,a:0,b:1,railCount:2,postCap:'stainless'},{...custom3,a:1,b:2,railCount:2,postCap:'stainless'}
 ]});
 for(const k of ['through','tail','corner','ring','link','band'])assert.equal(accPicket.items.find(i=>i.key===k).total,0);
 assert.equal(accPicket.items.find(i=>i.key==='stainlessCap').total,5);
 const meshCustom={...custom3,panelType:''};
 const dSame={name:'same',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...meshCustom,a:0,b:1,railCount:2},{...meshCustom,a:1,b:2,railCount:2}
 ]};
 const accSame=mats.accessoryCount(dSame);
 assert.equal(accSame.items.find(i=>i.key==='through').total,6);
 assert.equal(accSame.items.find(i=>i.key==='tail').total,4);
 const dDiff={name:'diff',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...meshCustom,a:0,b:1,railCount:2,railBottom:.35,railTop:1.55},{...meshCustom,a:1,b:2,railCount:2,railBottom:.45,railTop:1.55}
 ]};
 const accDiff=mats.accessoryCount(dDiff);
 assert.equal(accDiff.items.find(i=>i.key==='through').total,6,'two inner mid posts (4) plus two shared rails at mesh fence');
 assert.equal(accDiff.items.find(i=>i.key==='tail').total,4,'four ends');

 // Studio drawBoards, specRows/customerReport/csv, validate & CAD SVG.
 const stHtml=fs.readFileSync(require('path').join(__dirname,'studio.html'),'utf8');
 const stScript=stHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
 const drawPolys=[],drawLines=[];
 const sCtx={window:{},globalThis:null,sqFenceMaterials:mats,URLSearchParams,location:{search:''},Math,Set,Map,Number,String,Object,Array,JSON,RegExp,Error,Infinity,NaN,isFinite,console,
  view:'three',scale:60,colors:{galv:'#98a6b8',zinc:'#acb6c4',steel:'#c0cbd7',green:'#26734d',black:'#35414f',existing:'#cbd5e1'},
  mix:(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t,z:a.z+(b.z-a.z)*t}),lift:(p,y)=>({...p,y}),
  shadeColor:c=>c,polygon:(ps,fill)=>drawPolys.push({ps,fill}),line:(a,b,color)=>drawLines.push({a,b,color})};
 sCtx.globalThis=sCtx;sCtx.window.createFenceReference=require('./reference-drawing.js');
 vm.createContext(sCtx);
 vm.runInContext(
  stScript.slice(stScript.indexOf('const accessoryNames='),stScript.indexOf('function renderBandAccessoryRows('))+
  stScript.slice(stScript.indexOf('const defaults='),stScript.indexOf('const key='))+
  stScript.slice(stScript.indexOf('function validate('),stScript.indexOf('try{const s=localStorage'))+
  stScript.match(/function length\([^\n]+/)[0]+'\n'+
  stScript.slice(stScript.indexOf('function drawBoards('),stScript.indexOf('function panel('))+
  stScript.slice(stScript.indexOf('const meshNames='),stScript.indexOf('const {cadSVG'))+
  ';const {cadSVG}=window.createFenceReference({length,outputEnabled,spanCount,railLevels,customerReport,accessoryCount});globalThis.ph={defaults,validate,railLevels,drawBoards,specRows,customerReport,csv,cadSVG};',
  sCtx
 );
 const pDesign={format:'sq-fence-design',version:1,name:'柵欄測試',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...sCtx.ph.defaults,...custom3,a:0,b:1,meshColor:'green',angle:0,direction:1,brace:true},
  {...sCtx.ph.defaults,...basePicket,a:1,b:2,panelType:'wave',panelBottom:.15,railCount:2,meshColor:'green',angle:0,direction:1,brace:true}
 ]};
 sCtx.ph.validate(pDesign);
 vm.runInContext('scale=80;',sCtx);
 // Wood board drawBoards bottom=0.2, top=1.7, includes underside polygon.
 sCtx.ph.drawBoards({x:0,z:0},{x:2,z:0},pDesign.edges[0],0);
 const boardYs=drawPolys.flatMap(p=>p.ps.map(q=>q.y));
 assert.ok(Math.abs(Math.min(...boardYs)-.2)<1e-9,'wood board bottom starts at 0.2 m');
 assert.ok(Math.abs(Math.max(...boardYs)-1.7)<1e-9,'wood board top reaches 1.7 m');
 assert.ok(drawPolys.some(p=>p.ps.every(q=>Math.abs(q.y-.2)<1e-9)),'underside polygon drawn when lifted');
 // Wave board on wallHeight=0.8 with panelBottom=0.15 -> bottom=0.95, top=2.45.
 drawPolys.length=0;drawLines.length=0;
 sCtx.ph.drawBoards({x:0,z:0},{x:2,z:0},{...pDesign.edges[1],wallHeight:.8},.8);
 const waveYs=drawPolys.flatMap(p=>p.ps.map(q=>q.y));
 assert.ok(Math.abs(Math.min(...waveYs)-.95)<1e-9,'wave board sits 0.15 m above wall top');
 assert.ok(Math.abs(Math.max(...waveYs)-2.45)<1e-9,'wave board top is wall+bottom+height');

 // Spec report & CSV include panelBottom and railHeights only where applicable.
 const rep=sCtx.ph.customerReport(pDesign);
 assert.ok(rep.displayRows[0].some(r=>r.key==='panelBottom'&&r.value==='20 cm'));
 assert.ok(rep.displayRows[0].some(r=>r.key==='railHeights'&&r.value==='下 35 cm～上 155 cm（中間等分）'));
 assert.ok(rep.displayRows[1].some(r=>r.key==='panelBottom'&&r.value==='15 cm'));
 assert.ok(!rep.displayRows[1].some(r=>r.key==='railHeights'),'default rail heights omitted from spec card');
 const csvText=sCtx.ph.csv(pDesign);
 assert.match(csvText,/板底離地\(cm\)/);assert.match(csvText,/橫桿高度/);

 // CAD SVG attributes, dimension lines and spec cards.
 const svg=sCtx.ph.cadSVG(pDesign,0,{front:true,plan:false,mesh:true});
 assert.match(svg,/data-board="wood" data-board-bottom="20"/);
 assert.match(svg,/data-rail-level="35"/);
 assert.match(svg,/data-rail-level="95"/);
 assert.match(svg,/data-rail-level="155"/);
 assert.match(svg,/離地 20 cm/);
 assert.match(svg,/柵欄高 1.5 m/);
 assert.match(svg,/data-spec-field="panelBottom"/);
 assert.match(svg,/data-spec-field="railHeights"/);

 // Confirmation model & drawing grouping separate differing clearances/rail heights.
 const confSnap={...sv,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()};
 const cfModel=conf.model(confSnap);
 assert.ok(cfModel.methods.some(m=>m.includes('下 35 cm～上 155 cm（中間等分）')));
 assert.ok(cfModel.notices.some(t=>t.includes('離地 20 cm')&&t.includes('下 35 cm～上 155 cm')));
 const twoDesign=a.design();
 twoDesign.nodes.push({x:8,z:0});
 twoDesign.edges.push({...twoDesign.edges[0],a:1,b:2,panelBottom:0});
 assert.equal(conf.drawings(twoDesign,true).length,2,'different panelBottom produces separate CAD drawings');
 twoDesign.edges[1].panelBottom=.2;twoDesign.edges[1].railBottom=.4;
 assert.equal(conf.drawings(twoDesign,true).length,2,'different railBottom produces separate CAD drawings');
 twoDesign.edges[1].railBottom=.35;
 assert.equal(conf.drawings(twoDesign,true).length,1,'matching panelBottom & rail heights merge');

 // Short post warning accounts for panelBottom + height.
 const shortSv=a.blankDesign();Object.assign(shortSv.segments[0],{panelType:'wood',height:1.5,panelBottom:.4,postLength:2.2,depth:.5,base:'direct'});
 const shortModel=conf.model({...shortSv,design:(()=>{a.set(shortSv);return a.design();})()});
 assert.ok(shortModel.notices.some(t=>t.includes('立柱地上長度低於圍籬')));

 // User-reported overlap scenario: picket excludes pipe-clamp labels; mesh keeps 尾管夾 without overlap.
 const ovDesign={format:'sq-fence-design',version:1,name:'防重疊測試',nodes:[{x:0,z:0},{x:4,z:0}],edges:[
  {...sCtx.ph.defaults,a:0,b:1,panelType:'wood',panelGap:3,height:1.2,panelBottom:.45,depth:.3,postLength:2,base:'direct',postDia:48.6,railDia:30,spacing:2,railCount:2,railLength:2}
 ]};
 const ovSvg=sCtx.ph.cadSVG(ovDesign,0,{front:true,plan:false,mesh:true,specifications:false});
 const findTextIn=(svg,label)=>{const m=svg.match(new RegExp('<text class="([^"]+)" x="([\\d.e+-]+)" y="([\\d.e+-]+)" text-anchor="([^"]+)">'+label+'</text>'));assert.ok(m,'missing text: '+label);return {cls:m[1],x:Number(m[2]),y:Number(m[3]),anchor:m[4]};};
 assert.doesNotMatch(ovSvg,/尾管夾|橫通管夾|環帽/);
 const tClear=findTextIn(ovSvg,'離地 45 cm'),tPost=findTextIn(ovSvg,'立柱 Ø48.6 mm'),tHeight=findTextIn(ovSvg,'柵欄高 1.2 m');
 assert.match(tClear.cls,/dimLabel/,'vertical dimension label has white halo stroke');
 assert.match(tHeight.cls,/dimLabel/,'vertical dimension label has white halo stroke');
 assert.ok(tPost.x<=tHeight.x-40,'立柱 Ø48.6 mm sits well left of 柵欄高 1.2 m dimension line');
 const ovMesh={...ovDesign,edges:[{...ovDesign.edges[0],panelType:'',panelBottom:0}]};
 const ovMeshSvg=sCtx.ph.cadSVG(ovMesh,0,{front:true,plan:false,mesh:true,specifications:false});
 const mTail=findTextIn(ovMeshSvg,'尾管夾'),mPost=findTextIn(ovMeshSvg,'立柱 Ø48.6 mm'),mHeight=findTextIn(ovMeshSvg,'網高 1.2 m');
 assert.ok(mTail.x<=mHeight.x-40,'尾管夾 sits well left of 網高 1.2 m dimension line');
 assert.ok(Math.abs(mTail.y-mPost.y)>=22,'left callout labels do not overlap vertically');

 console.log('PASS picket board bottom clearance (panelBottom) and rail height adjustment (railBottom/railTop) across materials, studio, CAD, survey & confirmation');
}

// Wood-plastic board colors (brown, gray, alternate) and per-color stock ordering.
{
 const mats=require('./fence-materials.js'),conf=require('./confirmation.js');
 const baseWood={style:'clamp',panelType:'wood',panelGap:3,wallHeight:0,height:1.5,postLength:2.2,depth:.5,base:'direct',postDia:48.6,railDia:30,spacing:2,railCount:2,railLength:2};

 // Helper behavior & labels.
 assert.equal(mats.woodColorMode(baseWood),'brown');
 assert.equal(mats.woodColorLabel(baseWood),'');
 assert.equal(mats.panelInfo(baseWood).label,'塑木板（寬 7.2 cm、厚 1.1 cm）／間隙 3 cm');
 assert.equal(mats.woodColorMode({...baseWood,panelType:'wave',panelColor:'gray'}),'');
 assert.deepEqual([0,1,2,3].map(i=>mats.woodSlatColor({...baseWood,panelColor:'brown'},i)),['brown','brown','brown','brown']);
 assert.deepEqual([0,1,2,3].map(i=>mats.woodSlatColor({...baseWood,panelColor:'gray'},i)),['gray','gray','gray','gray']);
 assert.deepEqual([0,1,2,3,4,5].map(i=>mats.woodSlatColor({...baseWood,panelColor:'alternate',panelPattern:'1:1'},i)),['brown','gray','brown','gray','brown','gray']);
 assert.deepEqual([0,1,2,3,4,5].map(i=>mats.woodSlatColor({...baseWood,panelColor:'alternate',panelPattern:'2:1'},i)),['brown','brown','gray','brown','brown','gray']);
 assert.deepEqual([0,1,2,3,4,5].map(i=>mats.woodSlatColor({...baseWood,panelColor:'alternate',panelPattern:'1:2'},i)),['brown','gray','gray','brown','gray','gray']);
 assert.deepEqual([0,1,2,3,4,5].map(i=>mats.woodSlatColor({...baseWood,panelColor:'alternate',panelPattern:'2:2'},i)),['brown','brown','gray','gray','brown','brown']);
 assert.deepEqual(mats.woodBayColorCounts({...baseWood,panelColor:'alternate',panelPattern:'1:1'},19),{brown:10,gray:9});
 assert.deepEqual(mats.woodBayColorCounts({...baseWood,panelColor:'alternate',panelPattern:'2:1'},19),{brown:13,gray:6});
 assert.deepEqual(mats.woodBayColorCounts({...baseWood,panelColor:'alternate',panelPattern:'1:2'},19),{brown:7,gray:12});
 assert.deepEqual(mats.woodBayColorCounts({...baseWood,panelColor:'alternate',panelPattern:'2:2'},19),{brown:10,gray:9});
 assert.equal(mats.woodColorLabel({...baseWood,panelColor:'gray'}),'類灰色');
 assert.equal(mats.woodColorLabel({...baseWood,panelColor:'alternate',panelPattern:'2:1'}),'雙色穿插（2 棕 1 灰）');
 assert.match(mats.panelInfo({...baseWood,panelColor:'gray'}).label,/／類灰色／/);
 assert.match(mats.panelInfo({...baseWood,panelColor:'alternate',panelPattern:'1:1'}).label,/／雙色穿插（1 棕 1 灰）／/);

 // Validation rejects invalid color or pattern.
 for(const ok of [{panelColor:'brown'},{panelColor:'gray'},{panelColor:'alternate',panelPattern:'1:1'},{panelColor:'alternate',panelPattern:'2:2'},{panelColor:'',panelPattern:''}])mats.validateSection({...baseWood,...ok});
 for(const bad of [{panelColor:'blue'},{panelColor:123},{panelPattern:'3:1'},{panelPattern:'__proto__'}])assert.throws(()=>mats.validateSection({...baseWood,...bad}));

 // Default brown boardOrder keeps exact legacy structure (woodByColor: null, no color prefix).
 const sv=a.blankDesign();Object.assign(sv.segments[0],{length:4,height:1.5,spacing:2,postDia:48.6,panelType:'wood',panelGap:3});
 a.set(sv);
 const ordBrown=a.estimate().boardOrder;
 assert.equal(ordBrown.woodByColor,null);
 assert.equal(ordBrown.totals[0],'塑木板成品 38 片，364 cm 原板預計訂 19 片');

 // Alternate 1:1 across 2 bays x 19 slats -> brown 20 (10 stock), gray 18 (9 stock).
 sv.segments[0].panelColor='alternate';sv.segments[0].panelPattern='1:1';
 const ordAlt=a.estimate().boardOrder;
 assert.equal(ordAlt.woodPieces,38);
 assert.equal(ordAlt.woodByColor.brown.pieces,20);
 assert.equal(ordAlt.woodByColor.gray.pieces,18);
 assert.equal(ordAlt.woodByColor.brown.stock,10);
 assert.equal(ordAlt.woodByColor.gray.stock,9);
 assert.equal(ordAlt.stock,19);
 assert.match(ordAlt.runs[0].text,/原木棕 20 片、類灰色 18 片/);
 assert.match(ordAlt.totals[0],/原木棕 20 片、類灰色 18 片.*原木棕 10 片、類灰色 9 片/);
 assert.match(ordAlt.details.join('\n'),/不混色裁切/);

 // Crucial non-mixing check: 1 brown + 1 gray at height 1.5 m require 2 separate 364 cm stock boards (never 1 shared board).
 const svSplit=a.blankDesign();
 svSplit.segments=[
  {...svSplit.segments[0],id:'b1',length:2,height:1.5,spacing:2,postDia:48.6,panelType:'wood',panelGap:3,panelColor:'brown'},
  {...svSplit.segments[0],id:'g1',length:2,height:1.5,spacing:2,postDia:48.6,panelType:'wood',panelGap:3,panelColor:'gray'}
 ];
 // Make each bay 19 slats -> odd counts: brown 19 (10 stock), gray 19 (10 stock) => 20 stock total, NOT 19!
 a.set(svSplit);
 const ordSplit=a.estimate().boardOrder;
 assert.equal(ordSplit.woodByColor.brown.pieces,19);
 assert.equal(ordSplit.woodByColor.gray.pieces,19);
 assert.equal(ordSplit.woodByColor.brown.stock,10);
 assert.equal(ordSplit.woodByColor.gray.stock,10);
 assert.equal(ordSplit.stock,20,'separate colors must never share the same 364 cm stock board');

 // Pure gray mode and overlength warning.
 sv.segments[0].panelColor='gray';delete sv.segments[0].panelPattern;
 a.set(sv);
 const ordGray=a.estimate().boardOrder;
 assert.equal(ordGray.woodByColor.brown.pieces,0);
 assert.equal(ordGray.woodByColor.gray.pieces,38);
 assert.equal(ordGray.stock,19);
 assert.match(ordGray.totals[0],/類灰色 38 片.*類灰色 19 片/);
 assert.match(ordGray.runs[0].text,/（類灰色）/);
 sv.segments[0].height=3.65;
 const ordGrayOver=a.estimate().boardOrder;
 assert.equal(ordGrayOver.stock,0);
 assert.match(ordGrayOver.warnings[0],/類灰色 高 365 cm/);

 // Survey UI controls & JSON round-trip.
 sv.segments[0].height=1.5;sv.segments[0].panelColor='alternate';sv.segments[0].panelPattern='2:1';
 a.set(sv);
 const specHtml=vm.runInContext('segmentSpecs(data.segments[0])',context);
 assert.match(specHtml,/data-key="panelColor"/);
 assert.match(specHtml,/data-key="panelPattern"/);
 const rt=a.validate(a.migrate(JSON.parse(JSON.stringify(sv))));
 assert.equal(rt.segments[0].panelColor,'alternate');
 assert.equal(rt.segments[0].panelPattern,'2:1');

 // Studio drawBoards alternating fills, spec/CSV column, CAD SVG data-board-color & pattern.
 const stHtml=fs.readFileSync(require('path').join(__dirname,'studio.html'),'utf8');
 const stScript=stHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
 const drawPolys=[],drawLines=[];
 const sCtx={window:{},globalThis:null,sqFenceMaterials:mats,URLSearchParams,location:{search:''},Math,Set,Map,Number,String,Object,Array,JSON,RegExp,Error,Infinity,NaN,isFinite,console,
  view:'three',scale:80,colors:{galv:'#98a6b8',zinc:'#acb6c4',steel:'#c0cbd7',green:'#26734d',black:'#35414f',existing:'#cbd5e1'},
  mix:(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t,z:a.z+(b.z-a.z)*t}),lift:(p,y)=>({...p,y}),
  shadeColor:c=>c,polygon:(ps,fill)=>drawPolys.push({ps,fill}),line:(a,b,color)=>drawLines.push({a,b,color})};
 sCtx.globalThis=sCtx;sCtx.window.createFenceReference=require('./reference-drawing.js');
 vm.createContext(sCtx);
 vm.runInContext(
  stScript.slice(stScript.indexOf('const accessoryNames='),stScript.indexOf('function renderBandAccessoryRows('))+
  stScript.slice(stScript.indexOf('const defaults='),stScript.indexOf('const key='))+
  stScript.slice(stScript.indexOf('function validate('),stScript.indexOf('try{const s=localStorage'))+
  stScript.match(/function length\([^\n]+/)[0]+'\n'+
  stScript.slice(stScript.indexOf('function drawBoards('),stScript.indexOf('function panel('))+
  stScript.slice(stScript.indexOf('const meshNames='),stScript.indexOf('const {cadSVG'))+
  ';const {cadSVG}=window.createFenceReference({length,outputEnabled,spanCount,railLevels,customerReport,accessoryCount});globalThis.wc={defaults,validate,drawBoards,customerReport,csv,cadSVG};',
  sCtx
 );
 const wDesign={format:'sq-fence-design',version:1,name:'雙色塑木',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...sCtx.wc.defaults,...baseWood,a:0,b:1,panelColor:'alternate',panelPattern:'1:1'},
  {...sCtx.wc.defaults,...baseWood,a:1,b:2,panelColor:'gray'}
 ]};
 sCtx.wc.validate(wDesign);
 sCtx.wc.drawBoards({x:0,z:0},{x:2,z:0},wDesign.edges[0],0);
 const fills=new Set(drawPolys.map(p=>p.fill));
 assert.ok(fills.has('#ae744c')&&fills.has('#7c8691'),'alternate 3D drawBoards uses both brown and gray');
 const wRep=sCtx.wc.customerReport(wDesign);
 assert.ok(wRep.displayRows[0].some(r=>r.key==='panelColor'&&r.value==='雙色穿插（1 棕 1 灰）'));
 assert.ok(wRep.displayRows[1].some(r=>r.key==='panelColor'&&r.value==='類灰色'));
 assert.match(sCtx.wc.csv(wDesign),/柵欄顏色/);
 const altSvg=sCtx.wc.cadSVG(wDesign,0,{front:true,plan:false,mesh:true});
 assert.match(altSvg,/data-board="wood" data-board-bottom="0" data-board-color="alternate"/);
 assert.match(altSvg,/#efe2d4/);assert.match(altSvg,/#c7d0da/);
 assert.match(altSvg,/雙色穿插（1 棕 1 灰）/);
 const graySvg=sCtx.wc.cadSVG(wDesign,1,{front:true,plan:false,mesh:true});
 assert.match(graySvg,/data-board="wood" data-board-bottom="0" data-board-color="gray"/);
 assert.match(graySvg,/#cfd6de/);

 // Confirmation drawing grouping separates different wood colors and patterns.
 const dGroup={...wDesign,edges:[{...wDesign.edges[0]},{...wDesign.edges[0],a:1,b:2,panelColor:'gray'}]};
 assert.equal(conf.drawings(dGroup,true).length,2,'different wood colors produce separate CAD drawings');
 dGroup.edges[1].panelColor='alternate';dGroup.edges[1].panelPattern='2:1';
 assert.equal(conf.drawings(dGroup,true).length,2,'different wood patterns produce separate CAD drawings');
 dGroup.edges[1].panelPattern='1:1';
 assert.equal(conf.drawings(dGroup,true).length,1,'matching wood color & pattern merge');

 console.log('PASS wood-plastic board colors (brown, gray, alternate) & per-color stock ordering');
}

// Picket flat rectangular rail, square fence post, zero pipe clamps, and wood14 (14 x 2.5 cm) profile.
{
 const mats=require('./fence-materials.js'),conf=require('./confirmation.js');
 const baseP={style:'clamp',panelType:'wood14',panelGap:3,wallHeight:0,height:1.5,postLength:2.2,depth:.5,base:'direct',postDia:48.6,railDia:50,railShape:'flat',railWidth:25,railHeight:50,spacing:2,railCount:2,railLength:2};

 // Survey switching to picket defaults to flat 25x50 rail and clears ring cap.
 const sv=a.blankDesign();
 sv.segments[0].postCap='ring';
 a.set(sv);
 vm.runInContext("setComponentStyle(data.segments[0],'picket')",context);
 assert.equal(sv.segments[0].railShape,'flat');
 assert.equal(sv.segments[0].railWidth,25);
 assert.equal(sv.segments[0].railHeight,50);
 assert.equal(sv.segments[0].railDia,50);
 assert.equal(sv.segments[0].postCap,'');

 // Validation bounds for postShape, railShape, railWidth, railHeight.
 for(const ok of [{postShape:'round'},{postShape:'square'},{railShape:'flat',railWidth:20,railHeight:40},{railShape:'flat',railWidth:40,railHeight:80},{railShape:'flat',railWidth:35,railHeight:70},{panelType:'wood14'}])mats.validateSection({...baseP,...ok});
 for(const bad of [{postShape:'hex'},{railShape:'oval'},{railWidth:9},{railWidth:201},{railHeight:9},{railHeight:301},{railWidth:NaN},{railHeight:'50'}])assert.throws(()=>mats.validateSection({...baseP,...bad}));

 // Picket excludes ALL pipe clamps even with round rail, topFix=ring, postCap=ring, meshFix=band; retains non-ring caps.
 const picketClampTest={name:'no-clamp',nodes:[{x:0,z:0},{x:6,z:0}],edges:[
  {...baseP,a:0,b:1,railShape:'round',topFix:'ring',postCap:'ring',meshFix:'band'}
 ]};
 const pAcc=mats.accessoryCount(picketClampTest);
 for(const k of ['through','tail','corner','ring','link','band'])assert.equal(pAcc.items.find(i=>i.key===k).total,0,'picket must exclude '+k);
 picketClampTest.edges[0].postCap='stainless';
 assert.equal(mats.accessoryCount(picketClampTest).items.find(i=>i.key==='stainlessCap').total,4);
 // cutSizes returns [] for picket / flat rail while bayPlan still computes post count.
 assert.deepEqual(mats.cutSizes({...baseP,cutProfile:'through170',spanMode:'equal'},6),[]);
 assert.equal(mats.bayPlan({...baseP,spanMode:'equal'},6).count,3);

 // Mixed junction: round-rail mesh + flat-rail picket sharing a post -> mesh gets tail at junction, picket gets 0.
 const mixed={name:'mix',nodes:[{x:0,z:0},{x:4,z:0},{x:8,z:0}],edges:[
  {...baseP,a:0,b:1,panelType:'',railShape:'round',railDia:30,postCap:'',meshFix:''},
  {...baseP,a:1,b:2,panelType:'wood14',railShape:'flat'}
 ]};
 const mixAcc=mats.accessoryCount(mixed);
 assert.equal(mixAcc.items.find(i=>i.key==='through').total,2,'only mesh middle post');
 assert.equal(mixAcc.items.find(i=>i.key==='tail').total,4,'mesh start & junction ends (2+2), picket adds 0');

 // railGroups formatting for flat, square, and unchanged round.
 const rgFlat=mats.railGroups({nodes:[{x:0,z:0},{x:4,z:0}],edges:[{...baseP,a:0,b:1}]});
 assert.match(rgFlat[0].rateKey,/^railPiece_flat_2_25_50_/);
 assert.match(rgFlat[0].name,/扁方管 25×50mm/);
 const rgSq=mats.railGroups({nodes:[{x:0,z:0},{x:4,z:0}],edges:[{...baseP,a:0,b:1,railShape:'square',railDia:38}]});
 assert.match(rgSq[0].rateKey,/^railPiece_sq_2_38_/);
 assert.match(rgSq[0].name,/方管 □38mm/);
 const rgRd=mats.railGroups({nodes:[{x:0,z:0},{x:4,z:0}],edges:[{...baseP,a:0,b:1,panelType:'',railShape:'round',railDia:30}]});
 assert.match(rgRd[0].rateKey,/^railPiece_2_30_/);

 // wood14 layout, colors, and strictly separated per-profile + per-color stock ordering.
 assert.equal(mats.isWoodPanel({panelType:'wood14'}),true);
 assert.equal(mats.boardLayout(baseP,2).count,11,'clear=1.9514m, width=0.14m, pitch=0.17m => 11 slats');
 assert.match(mats.panelInfo(baseP).label,/寬 14 cm、厚 2.5 cm/);
 const sv14=a.blankDesign();
 sv14.segments=[
  {...sv14.segments[0],id:'w14',length:4,height:1.5,spacing:2,postDia:50,postShape:'square',panelType:'wood14',panelGap:3,panelColor:'alternate',panelPattern:'1:1',railShape:'flat',railWidth:25,railHeight:50,railDia:50},
  {...sv14.segments[0],id:'w7',length:4,height:1.5,spacing:2,postDia:48.6,panelType:'wood',panelGap:3,panelColor:'brown',railShape:'flat',railWidth:25,railHeight:50,railDia:50}
 ];
 a.set(sv14);
 const ordMix=a.estimate().boardOrder;
 assert.ok(ordMix.woodByProfile,'mixed wood and wood14 expose woodByProfile');
 assert.equal(ordMix.woodByProfile.wood14.pieces,22);
 assert.equal(ordMix.woodByProfile.wood14.byColor.brown.pieces,12);
 assert.equal(ordMix.woodByProfile.wood14.byColor.gray.pieces,10);
 assert.equal(ordMix.woodByProfile.wood14.byColor.brown.stock,6);
 assert.equal(ordMix.woodByProfile.wood14.byColor.gray.stock,5);
 assert.equal(ordMix.woodByProfile.wood14.stock,11);
 assert.equal(ordMix.woodByProfile.wood.pieces,38);
 assert.equal(ordMix.woodByProfile.wood.stock,19);
 assert.equal(ordMix.stock,30,'never shares 364cm stock across wood and wood14');
 assert.match(ordMix.totals.join('\n'),/14×2.5 cm.*原木棕 12 片、類灰色 10 片/);
 assert.match(ordMix.totals.join('\n'),/7.2×1.1 cm/);
 assert.match(mats.boardOrderRows(ordMix).flat().join(' '),/塑木板（14×2.5）/);

 // Confirmation report shows square picket post □50mm and separates wood14 vs wood drawings.
 const snap14={...sv14,design:a.design(),quoteLines:a.lines(),quoteSummary:a.quote()};
 const cf14=conf.model(snap14);
 assert.ok(cf14.materials.some(r=>r.name.includes('立柱 □50mm')),'square picket post prints □50mm');
 assert.equal(conf.drawings(a.design(),true).length,2);

 // Survey segmentSpecs exposes wood14, flat preset, and square post controls.
 const spHtml=vm.runInContext('segmentSpecs(data.segments[0])',context);
 assert.match(spHtml,/value="wood14"/);
 assert.match(spHtml,/data-key="panelColor"/);
 assert.match(spHtml,/data-key="postShape"/);
 assert.match(spHtml,/data-key="railShape"/);
 assert.match(spHtml,/data-key="railFlatPreset"/);

 // Studio drawBoards thickness (0.025m), tube('flat'), unifyFenceSpecs, spec/CSV & CAD SVG.
 const stHtml=fs.readFileSync(require('path').join(__dirname,'studio.html'),'utf8');
 const stScript=stHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
 const drawPolys=[],drawLines=[];
 const sCtx={window:{},globalThis:null,sqFenceMaterials:mats,URLSearchParams,location:{search:''},Math,Set,Map,Number,String,Object,Array,JSON,RegExp,Error,Infinity,NaN,isFinite,console,
  view:'three',scale:80,colors:{galv:'#98a6b8',zinc:'#acb6c4',steel:'#c0cbd7',green:'#26734d',black:'#35414f',existing:'#cbd5e1'},
  mix:(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t,z:a.z+(b.z-a.z)*t}),lift:(p,y)=>({...p,y}),
  shadeColor:c=>c,polygon:(ps,fill)=>drawPolys.push({ps,fill}),line:(a,b,color)=>drawLines.push({a,b,color})};
 sCtx.globalThis=sCtx;sCtx.window.createFenceReference=require('./reference-drawing.js');
 vm.createContext(sCtx);
 vm.runInContext(
  stScript.slice(stScript.indexOf('const accessoryNames='),stScript.indexOf('function renderBandAccessoryRows('))+
  stScript.slice(stScript.indexOf('const defaults='),stScript.indexOf('const key='))+
  stScript.slice(stScript.indexOf('function validate('),stScript.indexOf('try{const s=localStorage'))+
  stScript.match(/function length\([^\n]+/)[0]+'\n'+
  stScript.slice(stScript.indexOf('function tube('),stScript.indexOf('function mesh('))+
  stScript.slice(stScript.indexOf('function drawBoards('),stScript.indexOf('function panel('))+
  stScript.slice(stScript.indexOf('const meshNames='),stScript.indexOf('const {cadSVG'))+
  ';const {cadSVG}=window.createFenceReference({length,outputEnabled,spanCount,railLevels,customerReport,accessoryCount});globalThis.pf={defaults,validate,unifyFenceSpecs,tube,drawBoards,customerReport,csv,cadSVG};',
  sCtx
 );
 const fDesign={format:'sq-fence-design',version:1,name:'扁方管與14cm塑木',nodes:[{x:0,z:0},{x:4,z:0}],edges:[
  {...sCtx.pf.defaults,...baseP,a:0,b:1,postShape:'square',postDia:50,panelColor:'alternate',panelPattern:'1:1'}
 ]};
 sCtx.pf.validate(fDesign);
 sCtx.pf.unifyFenceSpecs(fDesign);
 assert.equal(fDesign.edges[0].railShape,'flat','unifyFenceSpecs preserves flat rail on picket');
 // wood14 draws 0.025m thick side extrusion.
 sCtx.pf.drawBoards({x:0,z:0},{x:2,z:0},fDesign.edges[0],0);
 const zs=drawPolys.flatMap(p=>p.ps.map(q=>q.z));
 assert.ok(zs.some(z=>Math.abs(Math.abs(z)-.025)<1e-6),'wood14 thickness extrusion is 2.5 cm');
 // tube('flat') creates rectangular cross-section: depth=12.5mm half, height=25mm half.
 drawPolys.length=0;
 sCtx.pf.tube({x:0,y:1,z:0},{x:2,y:1,z:0},.025,'galv','flat',.0125);
 assert.equal(drawPolys.length,5,'4 sides + 1 end cap');
 const ty=drawPolys.flatMap(p=>p.ps.map(q=>q.y)),tz=drawPolys.flatMap(p=>p.ps.map(q=>q.z));
 assert.ok(Math.abs((Math.max(...ty)-Math.min(...ty))-.05)<1e-6,'flat tube height = 50 mm');
 assert.ok(Math.abs((Math.max(...tz)-Math.min(...tz))-.025)<1e-6,'flat tube depth = 25 mm');
 // Spec/CSV and CAD SVG output.
 const fRep=sCtx.pf.customerReport(fDesign);
 assert.ok(fRep.displayRows[0].some(r=>r.key==='postShape'&&r.value==='方管'));
 assert.ok(fRep.displayRows[0].some(r=>r.key==='postDia'&&r.label==='立柱邊長'&&r.value==='50 mm'));
 assert.ok(fRep.displayRows[0].some(r=>r.key==='railShape'&&r.value==='扁方管'));
 assert.ok(fRep.displayRows[0].some(r=>r.key==='railDia'&&r.label==='橫桿尺寸'&&r.value==='25×50 mm'));
 assert.ok(!fRep.displayRows[0].some(r=>r.key==='topFix'),'picket omits topFix');
 assert.match(sCtx.pf.csv(fDesign),/25×50/);
 const fSvg=sCtx.pf.cadSVG(fDesign,0,{front:true,plan:false,mesh:true});
 assert.match(fSvg,/data-board="wood14" data-board-bottom="0" data-board-color="alternate"/);
 assert.match(fSvg,/data-rail-shape="flat"/);
 assert.match(fSvg,/橫桿 扁方管 25×50 mm/);
 assert.match(fSvg,/立柱 □50 mm/);
 assert.match(fSvg,/寬 14 cm、厚 2.5 cm/);
 assert.doesNotMatch(fSvg,/data-mounted="(?:tail|through|ring)"/);

 // Legacy picket JSON without railShape/postShape validates & produces zero pipe clamps.
 const legacyP={format:'sq-fence-design',version:1,name:'舊柵欄',nodes:[{x:0,z:0},{x:4,z:0}],edges:[
  {...sCtx.pf.defaults,a:0,b:1,panelType:'wood',panelGap:3,railShape:'round',railDia:30}
 ]};
 sCtx.pf.validate(legacyP);
 for(const k of ['through','tail','corner','ring','link','band'])assert.equal(mats.accessoryCount(legacyP).items.find(i=>i.key===k).total,0);

 console.log('PASS picket flat rail, square post, excluded pipe clamps & wood14 (14x2.5 cm)');
}
