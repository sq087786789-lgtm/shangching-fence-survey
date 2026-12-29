'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const ref=require('./reference-drawing.js')({length:(e,s)=>Math.hypot(s.nodes[e.b].x-s.nodes[e.a].x,s.nodes[e.b].z-s.nodes[e.a].z),outputEnabled:()=>true,spanCount:(l,p)=>Math.ceil(l/p),railLevels:()=>[],customerReport:()=>({columns:[],rows:[]}),accessoryCount:()=>({items:[]})});
const edge={a:0,b:1,style:'gate',gateType:'single',brace:true,height:1.65,postLength:2.5,depth:.5,base:'direct',postDia:89.1,railDia:30,railShape:'square',material:'galv',spacing:2,angle:0,direction:1};
const members=ref.gateFrameMembers(1.6,edge);assert.equal(members.filter(m=>m.kind==='middle').length,1);assert.equal(members.filter(m=>m.kind==='vertical').length,2);assert.ok(members.every(m=>(m.a.x===m.b.x)!==(m.a.y===m.b.y)));assert.ok(members.every(m=>m.a.y>=.08&&m.b.y<=edge.height-.025));assert.equal(ref.gateFrameMembers(.4,edge).length,1);assert.equal(ref.gateFrameMembers(2.40000000001,edge).length,4);assert.ok(ref.gateFrameMembers(5000,edge).length<=40);assert.equal(ref.gateFrameMembers(2,{...edge,brace:false}).length,0);assert.equal(ref.gateFrameMembers(2,{...edge,gateType:'sliding'}).length,0);
const design={name:'合成格柵門測試',nodes:[{x:0,z:0},{x:4.0891,z:0}],edges:[edge]},svg=()=>ref.cadSVG(design,0,{front:true,plan:false,specifications:false,mesh:true});
for(const type of ['single','double']){edge.gateType=type;const before=JSON.stringify(design),drawing=svg();assert.equal((drawing.match(/data-gate-member="middle"/g)||[]).length,type==='single'?1:2);assert.equal((drawing.match(/data-gate-member="vertical"/g)||[]).length,6);assert.ok(!drawing.includes('<line class="outline"'),'swing front has no diagonal frame brace');assert.equal(JSON.stringify(design),before);assert.ok(drawing.includes('門高 1.65 m'));}
edge.gateType='sliding';let drawing=svg();assert.ok(drawing.includes('data-sliding-frame="true"'));assert.equal((drawing.match(/data-sliding-wheel="true"/g)||[]).length,2);assert.ok(!drawing.includes('data-gate-member='));
// Capture actual 3D geometry, including rotated single/double leaves and frame profile.
const studio=fs.readFileSync(__dirname+'/studio.html','utf8'),calls=[],meshes=[],scope={swingArcs:ref.swingArcs,swingGateLeaves:ref.swingGateLeaves,gateFrameMembers:ref.gateFrameMembers,state:design,Math,mix:(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}),lift:(p,y)=>({...p,y}),mesh:(a,b,low,top)=>meshes.push({a,b,low,top}),tube:(a,b,r,material,square)=>calls.push({a,b,r,square}),length:e=>Math.hypot(design.nodes[e.b].x-design.nodes[e.a].x,design.nodes[e.b].z-design.nodes[e.a].z)};vm.createContext(scope);
vm.runInContext(studio.split(/\r?\n/).find(l=>l.startsWith('function railLevels(')),scope);vm.runInContext(studio.split(/\r?\n/).find(l=>l.startsWith('function panel(')),scope);vm.runInContext(studio.split(/\r?\n/).find(l=>l.startsWith('function drawGate(')),scope);
for(const type of ['single','double'])for(const angle of [0,60]){edge.gateType=type;edge.angle=angle;calls.length=0;meshes.length=0;const before=JSON.stringify(design);vm.runInContext('drawGate(state.edges[0])',scope);assert.equal(meshes.length,type==='single'?1:2);const expected=(4.0891-.0891-.06-(type==='double'?.02:0))/(type==='single'?1:2);for(const p of meshes)assert.ok(Math.abs(Math.hypot(p.b.x-p.a.x,p.b.z-p.a.z)-expected)<1e-8);assert.ok(calls.every(p=>p.a.y===p.b.y||(p.a.x===p.b.x&&p.a.z===p.b.z)),'no diagonal internal tube');assert.ok(calls.filter(p=>p.square).length>=6);assert.equal(JSON.stringify(design),before);}
// With A to B pointing right, 外開 (+1) goes up the plan and 內開 (-1) goes down.
Object.assign(scope,{W:390,H:300,selected:0,showControls:true,yaw:.4,pitch:.6,draw(){}});
for(const name of ['fit','fitPointsForEdge','project','basis','postAbove','gateTopFillInfo']){
 vm.runInContext(studio.split(/\r?\n/).find(line=>line.startsWith('function '+name+'(')),scope);
}
vm.runInContext(studio.slice(studio.indexOf('function keepSwingGateVisible('),studio.indexOf('function drawGate(e)')),scope);
for(const [gateType,hingeSide] of [['single','left'],['single','right'],['double','left']]){
 for(const direction of [1,-1]){
  Object.assign(edge,{gateType,hingeSide,direction,angle:90});
  meshes.length=0;
  vm.runInContext('drawGate(state.edges[0])',scope);
  assert.equal(meshes.length,gateType==='single'?1:2);
  for(const {a,b} of meshes)assert.equal(Math.sign(b.z-a.z),-direction,'3D gate swing');
  for(const view of ['plan','three']){
   scope.view=view;
   scope.fit();
   for(const {a,b} of meshes)for(const p of [a,b])for(const y of [0,edge.height]){
    const pixel=scope.project({...p,y});
    assert.ok(pixel.x>=0&&pixel.x<=scope.W&&pixel.y>=0&&pixel.y<=scope.H,'open gate fits 390 px preview');
   }
  }
  for(const view of ['plan','three']){
   scope.view=view;
   for(const [before,after] of [[0,45],[45,45],[90,90]]){
    Object.assign(edge,{angle:before,direction:-direction});
    scope.fit();
    Object.assign(edge,{angle:after,direction});
    scope.keepSwingGateVisible(edge);
    for(const {end} of ref.swingGateLeaves(design,edge))for(const y of [0,edge.height]){
     const p=scope.project({...end,y});
     assert.ok(p.x>=0&&p.x<=scope.W&&p.y>=0&&p.y<=scope.H,'switching direction keeps leaves on screen at 390 px');
    }
   }
  }
  const plan=ref.cadSVG(design,0,{front:false,plan:true,specifications:false});
  const leaves=[...plan.matchAll(/<line class="outline" x1="[^"]+" y1="([^"]+)" x2="[^"]+" y2="([^"]+)"/g)];
  assert.equal(leaves.length,meshes.length);
  const height=Number(plan.match(/<svg[^>]+ height="([\d.]+)"/)[1]);
  for(const [,y1,y2] of leaves){
   assert.equal(Math.sign(y2-y1),-direction,'CAD gate swing');
   assert.ok(y2>0&&y2<height,'open gate fits CAD plan');
  }
 }
}
edge.brace=false;calls.length=0;vm.runInContext('panel({x:0,z:0},{x:1.6,z:0},state.edges[0],true)',scope);assert.equal(calls.length,4,'disabled reinforcement retains just the outer leaf frame');
console.log('PASS photo-style middle rail and vertical gate grid, shared CAD/3D members, variable widths/heights, no swing diagonals, single/double opening geometry, bounded detail, disabled reinforcement and unchanged sliding design');
