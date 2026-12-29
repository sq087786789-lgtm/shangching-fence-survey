const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=__dirname;
const materials=require('./fence-materials.js');
const confirmation=require('./confirmation.js');
const createRef=require('./reference-drawing.js');

// Load survey app.js helpers
let appSrc=fs.readFileSync(path.join(root,'app.js'),'utf8');
appSrc=appSrc.slice(0,appSrc.indexOf("document.addEventListener('change'"));
appSrc+='\n globalThis.api={fresh,design,estimate,lines,quote,validate,migrate,gateTopFillFields,segmentSummaryText,set:x=>data=x};';
const appCtx={sqFenceMaterials:materials,document:{getElementById:()=>({})},localStorage:{getItem:()=>null},structuredClone};
vm.createContext(appCtx);
vm.runInContext(appSrc,appCtx);
const app=appCtx.api;

// 1. 3m fence + 2m gate => auto overhead fill 1m (flush to 3m), rails/clamps/quote include overhead fill while mesh/posts/gates stay unchanged
const survey=app.fresh();
survey.rates.railPiece=400;
survey.rates.part_through=50;
survey.rates.part_tail=25;
survey.segments[0].height=3;
survey.segments[0].postLength=3.5;
survey.segments[1].height=3;
survey.segments[1].postLength=3.5;
survey.segments[2].height=2;
survey.segments[2].postLength=2.5; // above ground 2m < 3m
app.validate(survey);
app.set(survey);
const baseEstimate=app.estimate();
const baseQuote=app.quote().total;
const design=app.design();
const gateIndex=design.edges.findIndex(e=>e.style==='gate');
assert.ok(gateIndex>=0);

const autoFill=materials.gateTopFillInfo(design,design.edges[gateIndex]);
assert.ok(autoFill);
assert.equal(autoFill.mode,'auto');
assert.equal(autoFill.bottom,2);
assert.equal(autoFill.top,3);
assert.equal(autoFill.fillHeight,1);

// Summary & form UI in survey
const gateSeg=survey.segments[gateIndex];
assert.ok(app.gateTopFillFields(gateSeg,autoFill).includes('平高 3 m'));
assert.ok(app.segmentSummaryText(gateSeg,autoFill).includes('門上補網 1 m（平高 3 m）'));

const getPart=(d,k)=>materials.accessoryCount(d).items.find(p=>p.key===k).total;
const railQty=d=>materials.railGroups(d).reduce((n,g)=>n+g.qty,0);

// Switching gateTopFill to 'none' removes overhead fill rails, clamps and rail/clamp cost while keeping mesh/posts/gates identical
survey.segments[gateIndex].gateTopFill='none';
app.validate(survey);
app.set(survey);
const noneEstimate=app.estimate();
const noneQuote=app.quote().total;
const noneDesign=app.design();
assert.equal(noneEstimate.mesh,baseEstimate.mesh);
assert.equal(noneEstimate.posts,baseEstimate.posts);
assert.equal(noneEstimate.gates,baseEstimate.gates);
assert.equal(railQty(design)-railQty(noneDesign),2,'1m auto fill adds 2 overhead rails');
assert.equal(getPart(design,'through')-getPart(noneDesign,'through'),1,'straight gate top rail joins with 1 through clamp');
assert.equal(getPart(design,'tail')-getPart(noneDesign,'tail'),2,'auto fill adds 2 net tail clamps (lower rail x2 + outer top - replaced fence tail)');
assert.equal(getPart(design,'corner')-getPart(noneDesign,'corner'),0);
assert.ok(baseQuote>noneQuote,'overhead fill rails and clamps are included in quote total');
assert.equal(materials.gateTopFillInfo(noneDesign,noneDesign.edges[gateIndex]),null);

// Custom 3.2m (1.2m fill => 3 rails at 2.025, 2.6, 3.175; none match 2.975) adds 3 rails and 6 tail clamps
survey.segments[gateIndex].gateTopFill='custom';
survey.segments[gateIndex].gateTopHeight=3.2;
app.validate(survey);
app.set(survey);
const customEstimate=app.estimate();
const customDesign=app.design();
assert.equal(customEstimate.mesh,baseEstimate.mesh);
assert.equal(customEstimate.posts,baseEstimate.posts);
assert.equal(customEstimate.gates,baseEstimate.gates);
assert.equal(railQty(customDesign)-railQty(noneDesign),3,'1.2m custom fill adds 3 overhead rails');
assert.equal(getPart(customDesign,'through')-getPart(noneDesign,'through'),0);
assert.equal(getPart(customDesign,'tail')-getPart(noneDesign,'tail'),6);
const customFill=materials.gateTopFillInfo(customDesign,customDesign.edges[gateIndex]);
assert.deepEqual({mode:customFill.mode,bottom:customFill.bottom,top:customFill.top,fillHeight:customFill.fillHeight},{mode:'custom',bottom:2,top:3.2,fillHeight:1.2});

// Existing gate => no auto or custom fill rails/clamps
const existingGateDesign=structuredClone(customDesign);
existingGateDesign.edges[gateIndex].existing=true;
assert.equal(materials.gateTopFillInfo(existingGateDesign,existingGateDesign.edges[gateIndex]),null);
assert.equal(railQty(existingGateDesign),railQty(noneDesign));
assert.equal(getPart(existingGateDesign,'tail'),getPart(noneDesign,'tail'));

// Exact screenshot scenario: 3m 3-rail fence -> straight 2m single gate (1.50m opening, auto fill) -> 90deg corner 3m 3-rail fence, meshFix='band'
{
 const sCase=app.fresh();
 sCase.segments=[
  {...sCase.segments[0],type:'fence',length:4,spacing:2,height:3,postLength:3.5,railCount:3,turn:0,postDia:48.6,railDia:30,meshFix:'band',topFix:'through',postCap:''},
  {...sCase.segments[2],type:'gate',gate:'single',length:1.5891,gateOpening:1.5,gatePostDia:89.1,height:2,postLength:2.5,turn:0,gateTopFill:'auto'},
  {...sCase.segments[0],id:sCase.segments[0].id+'-b',type:'fence',length:4,spacing:2,height:3,postLength:3.5,railCount:3,turn:90,postDia:48.6,railDia:30,meshFix:'band',topFix:'through',postCap:''}
 ];
 app.validate(sCase);
 app.set(sCase);
 const scDesign=app.design();
 const scAcc=materials.accessoryCount(scDesign);
 const scPart=k=>scAcc.items.find(p=>p.key===k).automatic;
 assert.equal(railQty(scDesign),14,'6 + 2 overhead + 6 = 14 rails');
 assert.equal(scPart('corner'),1,'90deg corner at gate top rail = 1 corner');
 assert.equal(scPart('through'),7,'3 mid (seg0) + 1 straight gate top + 3 mid (seg2) = 7 through');
 assert.equal(scPart('tail'),12,'3 end (seg0) + (2 fence + 1 gate lower) left + (2 fence + 1 gate lower) right + 3 end (seg2) = 12 tail');
 assert.equal(scAcc.bandItems.find(i=>i.key==='band_48p6').automatic,24,'4 fence posts x 6 bands (3m mesh height)');
 assert.equal(scAcc.bandItems.find(i=>i.key==='band_89p1').automatic,12,'2 shared gate posts x 6 bands (3m mesh height)');
 assert.equal(scAcc.bandItems.find(i=>i.key==='band_30').automatic,28,'12 fence + 4 gate overhead (2 x ceil(1.5)) + 12 fence = 28 rail bands');
 assert.equal(scAcc.bandSummary.total,64);
}
app.set(survey);

// Validation guards
assert.throws(()=>app.validate({...survey,segments:survey.segments.map((s,i)=>i===gateIndex?{...s,gateTopFill:'bad'}:s)}));
assert.throws(()=>app.validate({...survey,segments:survey.segments.map((s,i)=>i===gateIndex?{...s,gateTopHeight:0.2}:s)}));
assert.throws(()=>app.validate({...survey,segments:survey.segments.map((s,i)=>i===gateIndex?{...s,gateTopHeight:7}:s)}));

// JSON round-trip preserves gateTopFill & gateTopHeight
const roundTrip=app.validate(app.migrate(JSON.parse(JSON.stringify(survey))));
assert.equal(roundTrip.segments[gateIndex].gateTopFill,'custom');
assert.equal(roundTrip.segments[gateIndex].gateTopHeight,3.2);

// Equal height (1.8m fence + 1.8m gate) => no fill
const equalSurvey=app.fresh();
app.set(equalSurvey);
const equalDesign=app.design();
assert.equal(materials.gateTopFillInfo(equalDesign,equalDesign.edges.find(e=>e.style==='gate')),null);

// Existing gate => no auto fill (already verified above for custom too)
const existingAutoDesign=structuredClone(design);
existingAutoDesign.edges[gateIndex].existing=true;
assert.equal(materials.gateTopFillInfo(existingAutoDesign,existingAutoDesign.edges[gateIndex]),null);

// 2. Confirmation report & CAD SVG verification
delete survey.segments[gateIndex].gateTopFill;
delete survey.segments[gateIndex].gateTopHeight;
app.set(survey);
const autoDesign=app.design();
const snapshot={...survey,design:autoDesign,quoteLines:app.lines(),quoteSummary:app.quote()};
const reportModel=confirmation.model(snapshot);
assert.ok(reportModel.materials.some(r=>r.name.includes('門上補圍籬 1m，平高 3m')));
assert.ok(reportModel.notices.some(t=>t.includes('第 '+(gateIndex+1)+' 段：立柱地上長度低於圍籬／門高')));
const reportDrawings=confirmation.drawings(autoDesign);
const gateDrawing=reportDrawings.find(d=>d.svg.includes('雙開門正面'));
assert.ok(gateDrawing);
assert.ok(gateDrawing.svg.includes('data-gate-top-fill="mesh"'));
assert.ok(gateDrawing.svg.includes('data-gate-top-fill="rail"'));
assert.ok(gateDrawing.svg.includes('data-gate-top-fill="post-ext"'));
assert.ok(gateDrawing.svg.includes('門上補網 1 m'));
assert.ok(gateDrawing.svg.includes('門高 2 m｜門上補圍籬 1 m（平高 3 m）'));

// CAD SVG with gateTopFill = 'none' has no overhead fill
const noneCadDesign=structuredClone(autoDesign);
noneCadDesign.edges[gateIndex].gateTopFill='none';
const noneGateDrawing=confirmation.drawings(noneCadDesign).find(d=>d.svg.includes('雙開門正面'));
assert.ok(noneGateDrawing);
assert.ok(!noneGateDrawing.svg.includes('data-gate-top-fill='));

// 3. Studio 3D drawGateTopFill, spec output & top blank-design button
const studioHtml=fs.readFileSync(path.join(root,'studio.html'),'utf8');
const studioScript=studioHtml.match(/<script>([\s\S]*?)<\/script>/)[1];

// Verify #new is in <header> and NOT in <aside class="left">, and #mobileNewDesign is in .mobileStudioBar
const headerHtml=studioHtml.match(/<header>[\s\S]*?<\/header>/)[0];
const leftAsideHtml=studioHtml.match(/<aside class="left">[\s\S]*?<\/aside>/)[0];
const mobileBarHtml=studioHtml.match(/<nav class="mobileStudioBar"[^>]*>[\s\S]*?<\/nav>/)[0];
assert.ok(headerHtml.includes('id="new"'),'desktop header should contain #new button');
assert.ok(!leftAsideHtml.includes('id="new"'),'left sidebar should no longer contain #new button');
assert.ok(mobileBarHtml.includes('id="mobileNewDesign"'),'mobile top bar should contain #mobileNewDesign button');

// Verify createBlankDesign works from both #new and #mobileNewDesign and is undoable
const btnElements={};
let blankToasts=[],blankFitCalls=0,allowConfirm=true;
const blankCtx={
 document:{getElementById:id=>btnElements[id]??=(id==='scene'?{getContext:()=>({})}:{})},
 console,
 confirm:()=>allowConfirm,
 persist(){},sync(){},draw(){},
 fit(){blankFitCalls++;},
 toast(msg){blankToasts.push(msg);},
 sqFenceMaterials:materials
};
vm.createContext(blankCtx);
const blankSlice=studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))
 +'\nconst clone=o=>JSON.parse(JSON.stringify(o));'
 +'\n'+studioScript.match(/^function length\([^\n]+/m)[0]
 +'\n'+studioScript.match(/^function change\([^\n]+/m)[0]
 +'\n'+studioScript.match(/^function undo\([^\n]+/m)[0]
 +'\n'+studioScript.match(/^function createBlankDesign\([^\n]+/m)[0]
 +'\n'+studioScript.match(/\$\('new'\)\.onclick=[^\n]+/)[0];
vm.runInContext(blankSlice,blankCtx);
const initialCount=vm.runInContext('state.edges.length',blankCtx);
assert.ok(initialCount>0);
allowConfirm=false;
btnElements.new.onclick();
assert.equal(vm.runInContext('state.edges.length',blankCtx),initialCount,'cancel confirm should keep existing design');
allowConfirm=true;
btnElements.new.onclick();
assert.equal(vm.runInContext('state.edges.length',blankCtx),0);
assert.equal(vm.runInContext('state.nodes.length',blankCtx),0);
assert.equal(vm.runInContext('selected',blankCtx),-1);
assert.ok(blankToasts.at(-1).includes('已建立空白設計圖'));
assert.equal(blankFitCalls,1);
vm.runInContext('undo()',blankCtx);
assert.equal(vm.runInContext('state.edges.length',blankCtx),initialCount);
btnElements.mobileNewDesign.onclick();
assert.equal(vm.runInContext('state.edges.length',blankCtx),0);
assert.equal(blankFitCalls,2);

// Verify 3D drawGateTopFill draws mesh/rails between y=2 and y=3 independent of gate opening angle
const drawnMesh=[],drawnTubes=[];
const drawCtx={
 sqFenceMaterials:materials,
 document:{getElementById:()=>({getContext:()=>({})})},
 console,
 mesh:(a,b,bottom,top,e)=>drawnMesh.push({a,b,bottom,top,e}),
 tube:(a,b,r,mat,sq)=>drawnTubes.push({a,b,r,mat,sq})
};
vm.createContext(drawCtx);
vm.runInContext(
 studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))
 +'\n'+studioScript.match(/^function length\([^\n]+/m)[0]
 +'\n'+studioScript.match(/^const lift=[^\n]+/m)[0]
 +'\n'+studioScript.match(/^function drawGateTopFill\([^\n]+/m)[0]
 +'\nstate='+JSON.stringify(autoDesign)+';view="three";state.edges['+gateIndex+'].angle=60;drawGateTopFill(state.edges['+gateIndex+']);',
 drawCtx
);
assert.equal(drawnMesh.length,1);
assert.equal(drawnMesh[0].bottom,2);
assert.equal(drawnMesh[0].top,3);
assert.ok(drawnTubes.some(t=>t.a.y>=2&&t.a.y<=3&&Math.abs(t.a.y-t.b.y)<1e-6),'overhead rails should be drawn horizontally between 2m and 3m');
assert.ok(drawnTubes.some(t=>Math.abs(t.a.y-2)<0.01&&Math.abs(t.b.y-3)<0.01),'gate post visual extension should reach 3m when postAbove < 3m');

// 4. Verify swing gate opening mode uses 外開 (1) / 內開 (-1) (not 左側開 / 右側開) while preserving sliding labels & direction values
assert.ok(studioHtml.includes('<span id="directionLabel">開啟方式</span>'));
assert.ok(studioHtml.includes('<option value="-1">內開</option><option value="1">外開</option>'));
assert.ok(!studioHtml.includes('朝配置左側開')&&!studioHtml.includes('朝配置右側開'));
assert.ok(studioHtml.includes("sliding?[[1,'往 B 端推開'],[-1,'往 A 端推開']]:[[-1,'內開'],[1,'外開']]"));
assert.ok(studioHtml.includes('syncGateDirection(e);'));
{
 const select={options:[{},{}]},ctx={document:{getElementById:id=>id==='direction'?select:{getContext:()=>({})}}};
 vm.createContext(ctx);
 vm.runInContext(studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))+
  '\n'+studioScript.slice(studioScript.indexOf('function syncGateDirection('),studioScript.indexOf('function sync()')),ctx);
 for(const gateType of ['double','sliding','single']){
  const e={style:'gate',gateType,direction:-1,angle:0},model={edges:[e]};
  ctx.syncGateDirection(e);
  assert.deepStrictEqual(select.options.map(o=>[o.value,o.textContent]),gateType==='sliding'?
   [['1','往 B 端推開'],['-1','往 A 端推開']]:[['-1','內開'],['1','外開']]);
  assert.strictEqual(select.value,'-1');
  assert.strictEqual(e.angle,0);
  ctx.setSegmentSpec(model,0,'direction',1);
  ctx.syncGateDirection(e);
  assert.strictEqual(select.value,'1');
  assert.strictEqual(e.angle,gateType==='sliding'?0:45);
  e.angle=73;
  ctx.setSegmentSpec(model,0,'direction',-1);
  assert.strictEqual(e.angle,73);
 }
}
const fullAppSrc=fs.readFileSync(path.join(root,'app.js'),'utf8');
assert.ok(fullAppSrc.includes("field('開啟方式','direction',s.direction??1,[[-1,'內開'],[1,'外開']])"));
const cadDialogHtml=studioHtml.match(/<dialog id="cadDialog">[\s\S]*?<\/dialog>/)[0];
assert.ok(cadDialogHtml.includes('id="cadFittings"'),'CAD dialog should include compact #cadFittings toggle');
assert.ok(!cadDialogHtml.includes('id="cadRailDia"'),'CAD dialog should replace #cadRailDia with #cadFittings');
assert.ok(!cadDialogHtml.includes('data-fitting-picker'),'CAD dialog should not render oversized standalone picker block');

// 5. Single gate left/right opening (hingeSide) in studio, CAD plan and survey
assert.ok(studioHtml.includes('id="hingeSideField"')&&studioHtml.includes('<option value="left">左開</option><option value="right">右開</option>'));
assert.ok(fullAppSrc.includes("s.gate==='single'?field('單開方向','hingeSide',s.hingeSide??'left',[['left','左開'],['right','右開']]):''"));
const singleSurvey=app.fresh();
singleSurvey.segments[gateIndex].gate='single';
singleSurvey.segments[gateIndex].hingeSide='right';
app.validate(singleSurvey);
assert.throws(()=>app.validate({...singleSurvey,segments:singleSurvey.segments.map((s,i)=>i===gateIndex?{...s,hingeSide:'middle'}:s)}));
app.set(singleSurvey);
const singleDesign=app.design();
assert.equal(singleDesign.edges[gateIndex].hingeSide,'right');
const panelsDrawn=[];
const swingCtx={
 swingGateLeaves:createRef({}).swingGateLeaves,
 sqFenceMaterials:materials,
 document:{getElementById:()=>({getContext:()=>({})})},
 console,
 panel:(a,b)=>panelsDrawn.push({a,b}),
 tube(){}
};
vm.createContext(swingCtx);
vm.runInContext(
 studioScript.slice(0,studioScript.indexOf('try{const s=localStorage'))
 +'\n'+studioScript.match(/^function length\([^\n]+/m)[0]
 +'\n'+studioScript.match(/^const lift=[^\n]+/m)[0]
 +'\n'+studioScript.match(/^function drawGate\([^\n]+/m)[0]
 +'\nstate='+JSON.stringify(singleDesign)+';state.edges['+gateIndex+'].angle=90;state.edges['+gateIndex+'].hingeSide="left";drawGate(state.edges['+gateIndex+']);state.edges['+gateIndex+'].hingeSide="right";drawGate(state.edges['+gateIndex+']);',
 swingCtx
);
assert.equal(panelsDrawn.length,2);
const ga=singleDesign.nodes[singleDesign.edges[gateIndex].a],gb=singleDesign.nodes[singleDesign.edges[gateIndex].b];
assert.ok(Math.hypot(panelsDrawn[0].a.x-ga.x,panelsDrawn[0].a.z-ga.z)<0.2,'left-hinged single gate pivots near node a');
assert.ok(Math.hypot(panelsDrawn[1].a.x-gb.x,panelsDrawn[1].a.z-gb.z)<0.2,'right-hinged single gate pivots near node b');
const v0={x:panelsDrawn[0].b.x-panelsDrawn[0].a.x,z:panelsDrawn[0].b.z-panelsDrawn[0].a.z};
const v1={x:panelsDrawn[1].b.x-panelsDrawn[1].a.x,z:panelsDrawn[1].b.z-panelsDrawn[1].a.z};
assert.ok(v0.x*v1.x+v0.z*v1.z>0,'both left and right hinges swing to same outward/inward side');

console.log('PASS gate overhead flush fill, top blank-design button, inward/outward & single-gate left/right opening, and compact CAD fitting toggle');
