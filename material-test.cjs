'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),materials=require('./fence-materials.js'),report=require('./confirmation.js');
const source=fs.readFileSync(__dirname+'/app.js','utf8'),ctx={sqFenceMaterials:materials,document:{getElementById:()=>({})},localStorage:{getItem:()=>null},structuredClone};vm.createContext(ctx);
vm.runInContext(source.slice(0,source.indexOf("document.addEventListener('change'"))+';globalThis.api={fresh,blankDesign,insertSegment,design,lines,quote,estimate,migrate,validate,segmentSpecs,set:x=>data=x};',ctx);const api=ctx.api;
function single(L=12,n=2){const s=api.blankDesign();Object.assign(s.segments[0],{length:L,height:1.5,postLength:2,spacing:3,railCount:n,railLength:3});api.set(s);return s}
const part=(d,k)=>materials.accessoryCount(d).items.find(p=>p.key===k).total;
let s=single(),d=api.design(),groups=materials.railGroups(d,s.segments);assert.equal(groups[0].qty,8);assert.equal(api.estimate().rail,24);assert.equal(part(d,'through'),6);assert.equal(part(d,'tail'),4);assert.equal(part(d,'corner'),0);
const base=api.lines().filter(l=>l.key!=='rail'&&!l.key.startsWith('part_')).reduce((n,l)=>n+l.qty*l.rate,0);s.rates[groups[0].rateKey]=450;s.rates.part_through=50;s.rates.part_tail=25;
assert.equal(api.lines().find(l=>l.key==='rail').unit,'支');assert.equal(api.quote().subtotal,base+8*450+6*50+4*25);assert.equal(api.quote().tax,Math.round(api.quote().net*.05));assert.equal(s.rates.rail,100);
let snap={...s,design:api.design(),quoteLines:api.lines(),quoteSummary:api.quote()};const model=report.model(snap);assert.equal(model.materials.find(r=>r.name.startsWith('橫桿')).qty,8);assert.equal(model.materials.find(r=>r.name==='橫通管夾').qty,6);assert.ok(!report.build(snap).includes('NT$'));
s.segments[0].length=12.00000000001;assert.equal(materials.railGroups(api.design())[0].qty,8);s.segments[0].length=12.1;assert.equal(materials.railGroups(api.design())[0].qty,10);
s=single(1);api.insertSegment();s.segments[1].length=1;assert.equal(materials.railGroups(api.design())[0].qty,4,'round each segment and row, no leftover pooling');s.segments[1].railLength=6;assert.equal(materials.railGroups(api.design()).length,2);s.segments[1].railLength=3;s.segments[1].railDia=60.5;assert.equal(materials.railGroups(api.design()).length,2);
s=single();s.segments[0].topFix='ring';d=api.design();assert.equal(part(d,'through'),3);assert.equal(part(d,'tail'),4);assert.equal(part(d,'ring'),5);assert.equal(part(d,'link'),3);
s.segments[0].railCount=1;d=api.design();assert.equal(part(d,'through'),0);assert.equal(part(d,'tail'),2);assert.equal(part(d,'link'),3);
s=single(6);api.insertSegment();s.segments[1].length=6;d=api.design();assert.equal(materials.railGroups(d)[0].qty,8);assert.equal(part(d,'through'),6);assert.equal(part(d,'tail'),4,'shared straight support is not an extra end');s.segments.forEach(e=>e.topFix='ring');d=api.design();assert.equal(part(d,'ring'),5);assert.equal(part(d,'link'),3,'a joint between separately bought top pipes needs a connector');
s.segments.forEach(e=>e.topFix='through');s.segments[1].turn=90;d=api.design();assert.equal(part(d,'through'),4);assert.equal(part(d,'tail'),4);assert.equal(part(d,'corner'),2);s.segments[1].railCount=3;d=api.design();assert.equal(part(d,'through'),5);assert.equal(part(d,'tail'),6);assert.equal(part(d,'corner'),2);assert.equal(materials.railGroups(d)[0].qty,10);
for(const flag of ['existing','meshOnly']){s=single();s.segments[0][flag]=true;d=api.design();assert.equal(materials.railGroups(d).length,0);assert.ok(materials.accessoryCount(d).items.every(p=>p.total===0));assert.ok(!api.lines().some(l=>l.key.startsWith('part_')))}
s=single(12,0);d=api.design();assert.equal(materials.railGroups(d).length,0);assert.ok(materials.accessoryCount(d).items.every(p=>p.total===0));s.segments[0].type='gate';assert.equal(materials.railGroups(api.design()).length,0);
assert.equal(materials.accessoryCount({edges:[],nodes:[],accessoryAdjustments:{tail:2}}).items.find(p=>p.key==='tail').total,2,'retain explicit studio adjustments');
s=single();s.railPricing='length';const oldTotal=api.quote().total;const raw=JSON.parse(JSON.stringify(s));delete raw.railPricing;delete raw.segments[0].railLength;delete raw.segments[0].topFix;for(const k of Object.keys(raw.rates))if(k.startsWith('part_')||k==='railPiece')delete raw.rates[k];api.set(api.validate(api.migrate(raw)));assert.equal(raw.railPricing,'piece');assert.equal(raw.previousRailPricing,'length');assert.equal(api.quote().total,oldTotal);assert.equal(api.lines().find(l=>l.key==='rail').qty,8);raw.railPricing='piece';assert.equal(api.lines().find(l=>l.key==='rail').rate,0,'old 100/m is never silently reused as 100/piece');assert.equal(raw.rates.rail,100);
raw.segments[0].railLength=6;raw.segments[0].topFix='ring';const index=api.insertSegment();assert.equal(raw.segments[index].railLength,6);assert.equal(raw.segments[index].topFix,'ring');const restored=api.validate(api.migrate(JSON.parse(JSON.stringify(raw))));assert.equal(restored.segments[index].railLength,6);assert.equal(restored.railPricing,'piece');
for(const bad of [0,13,NaN]){const badCase=structuredClone(restored);badCase.segments[0].railLength=bad;assert.throws(()=>api.validate(badCase))}const badRows=structuredClone(restored);badRows.segments[0].railCount=1.5;assert.throws(()=>api.validate(badRows));
console.log('PASS span quantity 12/3×2=8, per-segment rounding and spec groups, fitting topology and mixed rows, ring/link counts, exclusions, explicit adjustments, unit prices/tax, legacy rates retained without meter-price reuse, JSON/first-segment inheritance and invalid lengths');

// Grouped customer information must preserve quantities and isolate gate/fence/accessory rows.
{const mixed=api.fresh();api.set(mixed);const snap={...mixed,design:api.design(),quoteLines:api.lines(),quoteSummary:api.quote()},before=JSON.stringify(snap),m=report.model(snap);assert.equal(JSON.stringify(snap),before);assert.deepEqual(m.materialSections.map(g=>g.key),['fence','gate','parts']);const all=m.materialSections.flatMap(g=>g.rows).map(r=>[r.name,r.qty,r.unit]).sort();assert.deepEqual(all,m.materials.map(r=>[r.name,r.qty,r.unit]).sort());const fence=m.materialSections.find(g=>g.key==='fence'),gate=m.materialSections.find(g=>g.key==='gate'),parts=m.materialSections.find(g=>g.key==='parts');assert.ok(gate.rows.some(r=>r.name.startsWith('門柱')));assert.ok(gate.rows.some(r=>r.name.includes('大門')));assert.ok(!fence.rows.some(r=>/門柱|門框|大門/.test(r.name)));assert.ok(parts.rows.some(r=>r.name==='橫通管夾'));assert.ok(gate.methods.every(v=>v.includes('／門柱')));assert.ok(fence.methods.every(v=>!v.includes('／門柱')));const html=report.build(snap);for(const title of ['圍籬資訊','大門資訊','配件資訊'])assert.ok(html.includes(title));assert.ok(html.includes('reportInfo'));console.log('PASS grouped fence/gate/accessory sections preserve quantities, method ownership and unchanged source');}


// Explicit cap and fixing selections drive estimated and adjusted quantities across the app.
{
 const job=single(12),segment=job.segments[0];
 Object.assign(segment,{spacing:2,meshFix:'band',postCap:'ring'});
 let d=api.design();
 assert.equal(part(d,'band'),45,'7 two-metre posts × 3 plus 12 two-metre rails × 2');
 assert.equal(part(d,'ring'),7);
 assert.equal(part(d,'link'),2);
 assert.equal(part(d,'through'),5,'only lower rails need middle through-clamps');
 for(const [metres,links] of [[2,1],[6,1],[6.01,2],[12,2]]){segment.length=metres;assert.equal(part(api.design(),'link'),links);}
 segment.length=12;
 job.accessoryAdjustments={band:-5,link:1};job.rates.part_band=8;
 d=api.design();
 assert.equal(part(d,'band'),40);assert.equal(part(d,'link'),3);
 assert.equal(api.lines().find(l=>l.key==='part_band').qty*8,320);
 const model=report.model({...job,design:d});
 assert.ok(model.methods.some(m=>m.includes('束夾固定')&&m.includes('環帽')));
 assert.equal(model.materials.find(m=>m.name==='結合片').qty,3);
 assert.match(report.build({...job,design:d}),/data-mounted="ring"/);
 assert.ok(api.segmentSpecs(segment).includes('菱形網固定工法'));
 const restored=api.validate(api.migrate(JSON.parse(JSON.stringify(job))));
 assert.equal(restored.accessoryAdjustments.band,-5);
 assert.equal(restored.segments[0].postCap,'ring');
 assert.throws(()=>api.validate({...job,accessoryAdjustments:{band:1.5}}));
 delete job.accessoryAdjustments;
 segment.postCap='stainless';job.accessoryAdjustments={stainlessCap:1};
 assert.match(api.segmentSpecs(segment),/不鏽鋼管帽/);
 assert.equal(api.validate(api.migrate(JSON.parse(JSON.stringify(job)))).segments[0].postCap,'stainless');
 const capLine=api.lines().find(l=>l.key==='part_stainlessCap');
 assert.equal(capLine.name,'不鏽鋼管帽');assert.equal(capLine.qty,8);assert.equal(capLine.rate,0);
 assert.equal(part(api.design(),'galvanizedCap'),0);
 assert.equal(report.model({...job,design:api.design()}).materials.find(r=>r.name==='不鏽鋼管帽').qty,8);
 for(const flag of ['existing','meshOnly']){segment[flag]=true;assert.equal(part(api.design(),'stainlessCap'),1);segment[flag]=false;}
 delete job.accessoryAdjustments;
 for(const [postCap,key] of [['rubber','rubberCap'],['stainless','stainlessCap'],['galvanized','galvanizedCap']]){
  segment.postCap=postCap;d=api.design();
  assert.equal(part(d,key),7);assert.equal(part(d,'ring'),0);assert.equal(part(d,'link'),0);
  assert.match(report.build({...job,design:d}),new RegExp('data-mounted="'+postCap+'-cap"'));
 }
 segment.railCount=0;assert.equal(part(api.design(),'band'),21);assert.equal(part(api.design(),'galvanizedCap'),7);
 for(const meshFix of ['wire','plate']){segment.meshFix=meshFix;assert.equal(part(api.design(),'band'),0);}
 segment.meshFix='band';
 segment.existing=true;assert.equal(part(api.design(),'band'),0);assert.equal(part(api.design(),'galvanizedCap'),0);
 segment.existing=false;segment.meshOnly=true;assert.equal(part(api.design(),'band'),0);assert.equal(part(api.design(),'galvanizedCap'),0);
 console.log('PASS cap and mesh fixing presets, band and ring/link counts, manual adjustment, quote, JSON and CAD');
}
{
 const job=single(4);Object.assign(job.segments[0],{spacing:2,meshFix:'band',postCap:'ring'});api.insertSegment();
 const second=job.segments[1];second.length=4;
 assert.equal(second.postCap,'ring');assert.equal(second.meshFix,'band');
 assert.equal(part(api.design(),'ring'),5,'shared posts count once');
 assert.equal(part(api.design(),'band'),31,'shared post bands count once plus four spans with two rails');
 assert.equal(part(api.design(),'link'),2,'contiguous equal-height runs pool before rounding');
 second.length=2;assert.equal(part(api.design(),'link'),1);
 second.turn=90;assert.equal(part(api.design(),'link'),2,'corner splits the run');
 second.postCap='rubber';assert.equal(part(api.design(),'ring'),3);assert.equal(part(api.design(),'rubberCap'),1,'a shared post uses one cap, with ring taking priority');
}
// Merged-spec band clamps (same diameter+shape combined across posts & rails), studio rail card & outputs, fitting mapping and confirmation classification.
{
 // 1. Single fence segment with distinct post/rail diameters.
 const job=single(12,2);Object.assign(job.segments[0],{spacing:2,postDia:48.6,railDia:30,postLength:2,meshFix:'band'});
 let d=api.design(),acc=materials.accessoryCount(d);
 assert.equal(acc.bandItems.length,2);
 assert.deepEqual(acc.bandItems.map(i=>[i.key,i.name,i.automatic,i.total,i.postAuto,i.railAuto]),[
  ['band_30','束夾（Ø30 mm）',24,24,0,24],
  ['band_48p6','束夾（Ø48.6 mm）',21,21,21,0]
 ]);
 assert.equal(acc.bandItems.reduce((n,i)=>n+i.automatic,0),acc.items.find(i=>i.key==='band').automatic);
 assert.equal(acc.bandSummary.postAuto,21);assert.equal(acc.bandSummary.railAuto,24);assert.equal(acc.bandSummary.total,45);

 // 2. Same diameter and shape for post and rail MUST merge into one row.
 job.segments[0].railDia=48.6;
 d=api.design();acc=materials.accessoryCount(d);
 assert.deepEqual(acc.bandItems.map(i=>[i.key,i.name,i.automatic,i.postAuto,i.railAuto]),[
  ['band_48p6','束夾（Ø48.6 mm）',45,21,24]
 ]);

 // 2b. User scenario: Ø48.6 post(44)+rail(20)=64, Ø60.5 post(4)+rail(20)=24.
 const uJob=single(10,2);
 Object.assign(uJob.segments[0],{spacing:2,height:1.8,postLength:2.3,postDia:48.6,railDia:48.6,meshFix:'band'});
 api.insertSegment('fence',0);
 Object.assign(uJob.segments[1],{length:10,spacing:2,height:1.8,postLength:2.3,postDia:48.6,railDia:60.5,meshFix:'band'});
 api.insertSegment('fence',1);
 Object.assign(uJob.segments[2],{length:2,spacing:2,height:1.8,postLength:2.3,postDia:60.5,railDia:48.6,railCount:0,meshFix:'band'});
 d=api.design();acc=materials.accessoryCount(d);
 assert.deepEqual(acc.bandItems.map(i=>[i.key,i.name,i.automatic,i.postAuto,i.railAuto]),[
  ['band_48p6','束夾（Ø48.6 mm）',60,40,20],
  ['band_60p5','束夾（Ø60.5 mm）',28,8,20]
 ]);
 assert.equal(acc.bandSummary.total,88);

 // 3. Mixed fence segments: 4 distinct diameters sorted ascending; shared post takes larger diameter (60.5).
 api.set(job);
 job.segments[0].length=4;job.segments[0].railDia=30;
 api.insertSegment('fence',0);
 Object.assign(job.segments[1],{length:4,spacing:2,postDia:60.5,railDia:38,postLength:2,meshFix:'band'});
 d=api.design();acc=materials.accessoryCount(d);
 assert.deepEqual(acc.bandItems.map(i=>[i.key,i.automatic]),[
  ['band_30',8],
  ['band_38',8],
  ['band_48p6',6],
  ['band_60p5',9]
 ]);
 assert.equal(acc.bandSummary.total,31);

 // 4. Fence touching a gate (round and square gate post).
 for(const shape of ['round','square']){
  const gJob=single(4,2);Object.assign(gJob.segments[0],{spacing:2,postDia:48.6,railDia:30,postLength:2,meshFix:'band'});
  const gi=api.insertSegment('gate',0);
  Object.assign(gJob.segments[gi],{gatePostDia:89.1,gatePostShape:shape});
  const gd=api.design(),ga=materials.accessoryCount(gd);
  const expectedPostKey=shape==='square'?'band_89p1_sq':'band_89p1';
  const expectedPostName=shape==='square'?'束夾（□89.1 mm）':'束夾（Ø89.1 mm）';
  assert.deepEqual(ga.bandItems.map(i=>[i.key,i.name,i.automatic]),[
   ['band_30','束夾（Ø30 mm）',8],
   ['band_48p6','束夾（Ø48.6 mm）',6],
   [expectedPostKey,expectedPostName,3]
  ]);
  assert.equal(ga.bandSummary.postAuto,9,'shared gate junction post still counts once');
 }

 // 5. Simple fence (railCount: 0, meshFix: 'band') -> only post bands.
 const simpleJob=single(4,0);Object.assign(simpleJob.segments[0],{spacing:2,postDia:48.6,postLength:2,meshFix:'band'});
 const sd=api.design(),sa=materials.accessoryCount(sd);
 assert.deepEqual(sa.bandItems.map(i=>[i.key,i.automatic]),[['band_48p6',9]]);
 assert.equal(sa.bandSummary.railAuto,0);

 // 6. Per-spec adjustments, legacy post/rail key merging, clamping, and legacy aggregate adjustment compatibility.
 const adjJob=single(4,2);Object.assign(adjJob.segments[0],{spacing:2,postDia:48.6,railDia:30,postLength:2,meshFix:'band'});
 adjJob.accessoryAdjustments={band_48p6:3,band_30:-2};
 api.validate(adjJob);
 let ad=api.design(),aa=materials.accessoryCount(ad);
 assert.equal(aa.bandItems.find(i=>i.key==='band_48p6').total,12);
 assert.equal(aa.bandItems.find(i=>i.key==='band_30').total,6);
 assert.equal(aa.bandSummary.total,18);
 assert.equal(aa.items.find(i=>i.key==='band').total,18);
 // Legacy role-split keys merge into the matching diameter key.
 adjJob.accessoryAdjustments={band_post_48p6:2,band_rail_48p6:3,band_48p6:1};
 api.validate(adjJob);
 aa=materials.accessoryCount(api.design());
 assert.equal(aa.bandItems.find(i=>i.key==='band_48p6').adjustment,6);
 assert.equal(aa.bandItems.find(i=>i.key==='band_48p6').total,15);
 assert.deepEqual(aa.bandItems.find(i=>i.key==='band_48p6').legacyKeys,['band_post_48p6','band_rail_48p6']);
 // Negative clamping on one spec must not eat into another spec total.
 adjJob.accessoryAdjustments={band_48p6:-100,band_30:0};
 aa=materials.accessoryCount(api.design());
 assert.equal(aa.bandItems.find(i=>i.key==='band_48p6').total,0);
 assert.equal(aa.bandItems.find(i=>i.key==='band_30').total,8);
 assert.equal(aa.bandSummary.total,8);
 // Legacy aggregate adjustment remains supported.
 adjJob.accessoryAdjustments={band:-5};
 aa=materials.accessoryCount(api.design());
 assert.equal(aa.bandSummary.legacyAdjustment,-5);
 assert.equal(aa.items.find(i=>i.key==='band').total,12);
 assert.ok(aa.displayItems.some(i=>i.legacyBand&&i.total===-5));
 // Confirmation classifies legacy negative safely via aggregate band row.
 const legacyModel=report.model({...adjJob,design:api.design()});
 assert.equal(legacyModel.materialSections.find(s=>s.key==='parts').rows.find(r=>r.name==='束夾').qty,12);
 // Normal merged-spec confirmation classifies under 配件資訊 only.
 adjJob.accessoryAdjustments={band_48p6:1};
 const splitModel=report.model({...adjJob,design:api.design()});
 const partsSec=splitModel.materialSections.find(s=>s.key==='parts'),fenceSec=splitModel.materialSections.find(s=>s.key==='fence');
 assert.ok(partsSec.rows.some(r=>r.name==='束夾（Ø48.6 mm）'&&r.qty===10));
 assert.ok(partsSec.rows.some(r=>r.name==='束夾（Ø30 mm）'&&r.qty===8));
 assert.ok(!fenceSec.rows.some(r=>r.name.includes('束夾')));

 // 6b. Adjustment table rows: one row per accessory size, posts and rails labelled apart.
 const sizeJob=(second,adj)=>({accessoryAdjustments:adj,nodes:[{x:0,z:0},{x:6,z:0},{x:6,z:4}],edges:[
  {a:0,b:1,style:'clamp',height:1.8,spacing:2,railCount:2,postDia:60.5,railDia:48.6,topFix:'through',postCap:'rubber'},
  {a:1,b:2,style:'clamp',height:1.8,spacing:2,railCount:2,postDia:60.5,railDia:48.6,topFix:'through',postCap:'rubber',...second}]});
 const rowsOf=(second,adj)=>{const r=materials.accessoryCount(sizeJob(second,adj));for(const i of r.items)if(i.key!=='band')assert.equal(r.fittingRows.filter(x=>x.key===i.key).reduce((n,x)=>n+x.automatic,0),i.automatic,i.key);return {r,rows:key=>r.fittingRows.filter(x=>x.key===key).map(x=>[x.post,x.rail,x.automatic,x.adjustment,x.total,x.adjustKey])};};
 let sz=rowsOf({},{through:2});
 assert.deepEqual(sz.rows('through'),[['Ø60.5 mm','Ø48.6 mm',6,2,8,'through']],'one size keeps the original key');
 sz=rowsOf({postDia:48.6,railDia:42.7},{through:2,through_p60p5r48p6:1});
 assert.deepEqual(sz.rows('through'),[['Ø48.6 mm','Ø42.7 mm',2,0,2,'through_p48p6r42p7'],['Ø60.5 mm','Ø48.6 mm',4,1,5,'through_p60p5r48p6'],['','',0,2,2,'through']]);
 assert.equal(sz.r.items.find(i=>i.key==='through').total,9);
 assert.deepEqual(sz.rows('corner'),[['Ø60.5 mm','Ø48.6 mm',2,0,2,'corner']]);
 assert.deepEqual(sz.rows('rubberCap').map(r=>r.slice(0,3)),[['Ø48.6 mm','',2],['Ø60.5 mm','',4]]);
 sz=rowsOf({topFix:'ring',postCap:'ring',railDia:34},{});
 assert.deepEqual(sz.rows('ring').map(r=>r.slice(0,3)),[['Ø60.5 mm','Ø34 mm',3]]);
 assert.deepEqual(sz.rows('link').map(r=>r.slice(0,3)),[['','Ø34 mm',1]]);
 for(const good of ['through','through_p60p5r48p6','link_r34','rubberCap_p50sq','tail_pur42p7'])assert.equal(materials.isAdjustmentKey(good),true,good);
 for(const bad of ['through_','through_x','door_p60p5','link_r','__proto__'])assert.equal(materials.isAdjustmentKey(bad),false,bad);

 // 7. Validation & adjustment key guards (accepts new merged and legacy role keys).
 assert.equal(materials.isAdjustmentKey('band_48p6'),true);
 assert.equal(materials.isAdjustmentKey('band_post_48p6'),true);
 assert.equal(materials.isAdjustmentKey('band_rail_38_sq'),true);
 assert.equal(materials.isAdjustmentKey('band_89p1_sq'),true);
 assert.equal(materials.isAdjustmentKey('band_u'),true);
 assert.equal(materials.isAdjustmentKey('band_bad_key'),false);
 assert.throws(()=>api.validate({...adjJob,accessoryAdjustments:{band_bad_key:1}}));
 assert.throws(()=>api.validate({...adjJob,accessoryAdjustments:{band_48p6:1.5}}));

 // 8. studio.html integration: #rails card, imageTotalLines, customerReport/csv/imageExtraLines, part-band toggle.
 const studioHtml=fs.readFileSync(__dirname+'/studio.html','utf8');
 assert.ok(studioHtml.includes('id="rails"')&&studioHtml.includes('橫桿數量'));
 assert.ok(studioHtml.includes('id="bandAccessoryRows"'));
 const studioInline=studioHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
 const sc={window:{},document:{getElementById:()=>({getContext:()=>({})})},sqFenceMaterials:materials};
 vm.createContext(sc);
 vm.runInContext(
  studioInline.slice(0,studioInline.indexOf('try{const s=localStorage'))+
  studioInline.match(/function length\([^\n]+/)[0]+
  studioInline.slice(studioInline.indexOf('const meshNames='),studioInline.indexOf('const {cadSVG'))+
  ';globalThis.st={sample,customerReport,csv,imageTotalLines,imageExtraLines,validate};',
  sc
 );
 const stSample=sc.st.sample();
 stSample.edges[0].meshFix='band';stSample.edges[0].postDia=48.6;stSample.edges[0].railDia=30;
 stSample.outputFields={};
 assert.deepEqual(Array.from(sc.st.imageTotalLines(stSample,{total:'16 m',posts:'8 支',rails:'12 支',area:'12 m',gates:'1 組'})),[
  '本次施工長度 16 m','新增立柱／門柱 8 支','橫桿數量 12 支','菱形網長度 12 m','大門 1 組'
 ]);
 assert.ok(!sc.st.imageTotalLines(stSample,{total:'16 m',posts:'8 支',area:'12 m',gates:'1 組'}).some(t=>t.includes('橫桿數量')));
 const stRep=sc.st.customerReport(stSample);
 assert.ok(stRep.accessories.some(i=>i.name==='束夾（Ø48.6 mm）'&&i.total>0));
 assert.ok(stRep.accessories.some(i=>i.name==='束夾（Ø30 mm）'&&i.total>0));
 const stCsv=sc.st.csv(stSample),stExtra=sc.st.imageExtraLines(stSample,true).join('\n');
 assert.ok(stCsv.includes('束夾（Ø48.6 mm）')&&stCsv.includes('束夾（Ø30 mm）'));
 assert.ok(stExtra.includes('束夾（Ø48.6 mm）')&&stExtra.includes('束夾（Ø30 mm）'));
 stSample.outputFields={'part-band':false,rails:false};
 assert.ok(!sc.st.customerReport(stSample).accessories.some(i=>i.name.includes('束夾')));
 assert.ok(!sc.st.imageTotalLines(stSample,{total:'16 m',posts:'8 支',rails:'12 支',area:'12 m',gates:'1 組'}).some(t=>t.includes('橫桿數量')));

 // 9. fitting-library maps merged & legacy band keys to the 'band' drawing.
 const flScope={module:{exports:{}},Event,dispatchEvent(){},document:{querySelectorAll:()=>[],getElementById:()=>null,createElement:()=>({style:{},append(){},setAttribute(){}})},Image:class{constructor(){this.naturalWidth=100;this.naturalHeight=100}set src(v){setImmediate(()=>this.onload())}}};
 vm.createContext(flScope);
 vm.runInContext(fs.readFileSync(__dirname+'/fitting-library.js','utf8'),flScope);
 flScope.module.exports.setUsed([{key:'band_48p6',total:6},{key:'band_30',total:8}]);
 assert.deepEqual(Array.from(flScope.module.exports.selectedItems().map(i=>i.id)),['band']);
 console.log('PASS merged-spec band clamps, mixed/gate/simple cases, legacy key merge & adjustments, validation, studio rail card/outputs, confirmation parts grouping and fitting-library mapping');
}
// Post band clamp count uses mesh height x 2 (1.5m -> 3, 1.8m -> 4, 2.0m -> 4, 3.0m -> 6).
{
 for(const [height,postLength,base,expected] of [[1.5,2,'direct',3],[1.5,2.5,'direct',3],[1.8,2.3,'direct',4],[2,2.5,'direct',4],[3,3,'plate',6],[3,3.5,'direct',6]]){
  const j=single(4,0);Object.assign(j.segments[0],{spacing:2,height,postLength,base,depth:base==='plate'?0:.5,meshFix:'band'});
  const acc=materials.accessoryCount(api.design());
  assert.equal(acc.bandSummary.postAuto,3*expected,'height '+height+'m (postLength '+postLength+'m) should give '+expected+' bands per post');
 }
 console.log('PASS post band clamp count follows mesh height x 2 (1.5m=3, 1.8m=4, 2.0m=4, 3.0m=6)');
}
