'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createStore,caseFolderName,isCaseOrRevisionFolder}=require('./drive.js');
function createDriveMock(){
 let counter=0;const files=new Map(),requests=[],uploads=[];const mock={files,requests,uploads,fail:'',beforePatch:null};
 function add(file){const f={id:'mock'+(++counter),name:'',mimeType:'application/json',parents:[],appProperties:{},trashed:false,capabilities:{canEdit:true,canAddChildren:true},version:1,modifiedTime:new Date().toISOString(),...file};files.set(f.id,f);return f;}
 add({id:'root-test',name:'合成雲端根目錄',mimeType:'application/vnd.google-apps.folder'});mock.add=add;
 const clean=f=>{const {body,...metadata}=f;return {...metadata,size:body?String(body.size):'0'};},reply=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...headers}});
 const find=(bytes,needle,start=0)=>{for(let i=start;i<=bytes.length-needle.length;i++){let same=true;for(let j=0;j<needle.length;j++)if(bytes[i+j]!==needle[j]){same=false;break;}if(same)return i;}return -1;};
 mock.fetch=async(url,options={})=>{
  requests.push({url,options});if(mock.fail&&url.includes(mock.fail))return reply({},503);const u=new URL(url),method=options.method||'GET',match=u.pathname.match(/\/drive\/v3\/files\/([^/]+)$/),fileId=match?.[1];
  if(u.searchParams.get('uploadType')==='multipart'){
   const boundary=options.headers['Content-Type'].split('boundary=')[1],bytes=new Uint8Array(await options.body.arrayBuffer()),enc=new TextEncoder(),sep=enc.encode('\r\n\r\n'),first=find(bytes,sep)+4,divider=find(bytes,enc.encode('\r\n--'+boundary),first),info=JSON.parse(new TextDecoder().decode(bytes.slice(first,divider))),begin=find(bytes,sep,divider)+4,end=bytes.length-enc.encode('\r\n--'+boundary+'--').length,body=new Blob([bytes.slice(begin,end)]),file=add({...info,body});uploads.push(file);return reply(clean(file));
  }
  if(method==='POST'&&!fileId)return reply(clean(add(JSON.parse(options.body))));
  if(fileId){const file=files.get(fileId);if(!file)return reply({},404);if(method==='PATCH'){if(mock.beforePatch)await mock.beforePatch(file,options);const tag=options.headers?.['If-Match'];if(tag&&tag!==('"mock-'+file.version+'"'))return reply({},412);const body=JSON.parse(options.body);if(body.appProperties){for(const [key,value]of Object.entries(body.appProperties)){if(value===null)delete file.appProperties[key];else file.appProperties[key]=value;}delete body.appProperties;}Object.assign(file,body);file.version++;return reply(clean(file));}
   if(u.searchParams.get('alt')==='media')return new Response(file.body||'{}');return reply(clean(file),200,{ETag:'"mock-'+file.version+'"'});
  }
  const q=u.searchParams.get('q')||'',parent=q.match(/'([^']+)' in parents/)?.[1],name=q.match(/name = '([^']+)'/)?.[1],mime=q.match(/mimeType = '([^']+)'/)?.[1],props=[...q.matchAll(/key\s*=\s*'([^']+)'\s+and\s+value\s*=\s*'([^']+)'/g)];
  let found=[...files.values()].filter(f=>!f.trashed&&(!parent||f.parents.includes(parent))&&(!name||f.name===name)&&(!mime||f.mimeType===mime)&&props.every(p=>f.appProperties[p[1]]===p[2])).sort((a,b)=>b.modifiedTime.localeCompare(a.modifiedTime));const offset=Number(u.searchParams.get('pageToken')||0),size=Number(u.searchParams.get('pageSize')||100),next=offset+size<found.length?String(offset+size):undefined;return reply({files:found.slice(offset,offset+size).map(clean),...(next?{nextPageToken:next}:{})});
 };return mock;
}
async function run(){
 assert.equal(caseFolderName({client:'王先生',address:'內埔鄉／農地',name:'東側圍籬'},new Date('2026-10-24T03:04:05Z')),'2026-10-24｜內埔鄉／農地｜王先生 東側圍籬');
 assert.equal(caseFolderName({name:'合成測試案件'},new Date('2026-10-24T03:04:05Z')),'2026-10-24｜合成測試案件');
 const mock=createDriveMock();let token='test-token';const store=createStore({fetch:mock.fetch,getToken:()=>token}),snapshot={caseId:'case-test',format:'sq-field-survey',project:{name:'合成測試案件'},design:{edges:[{length:150,note:'內部備註',excavator:'需要怪手'}]},photos:[{id:'test-photo',caption:'測試照片',dataUrl:'data:image/jpeg;base64,/9j/'}]};
 const first=await store.save(snapshot,'root-test');assert.ok(first.id);assert.match(first.name,/^\d{4}-\d{2}-\d{2}｜合成測試案件$/);assert.match(mock.files.get(first.currentFolderId).name,/^資料版本_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/);assert.equal(first.updated,false);assert.equal(first.pruned,0);assert.equal((await store.list('root-test')).files.length,1);assert.deepEqual(mock.uploads.map(f=>f.name),['完整勘查資料.json','3D設計參數.json','01-test-photo.jpg','照片說明.json']);const design=JSON.parse(await mock.uploads[1].body.text());assert.equal(design.edges[0].note,undefined);assert.equal(snapshot.design.edges[0].note,'內部備註');assert.deepEqual([...new Uint8Array(await mock.uploads[2].body.arrayBuffer())],[255,216,255]);
 const loaded=await store.load(first.id);assert.equal(loaded.photos[0].dataUrl,snapshot.photos[0].dataUrl);assert.equal(loaded.cloudCase.revisionId,first.currentFolderId);
 loaded.project.name='修改多次';loaded.design.edges[0].length=168;const second=await store.save(loaded,'root-test');assert.equal(second.id,first.id);assert.notEqual(second.currentFolderId,first.currentFolderId);assert.equal(second.updated,true);assert.equal(second.pruned,0);assert.equal((await store.list('root-test')).files.length,1);assert.equal([...mock.files.values()].filter(f=>!f.trashed&&f.appProperties?.sqKind==='survey-revision'&&f.appProperties?.sqOwner===first.id).length,2);assert.equal((await store.load(first.id)).design.edges[0].length,168);assert.equal((await store.loadPrevious(first.id)).design.edges[0].length,150);assert.equal((await store.loadPrevious(first.id)).cloudCase.revisionId,second.currentFolderId);
 const writes=mock.requests.filter(r=>r.options.method==='POST').length;await assert.rejects(store.save(loaded,'root-test'),/較新/);assert.equal(mock.requests.filter(r=>r.options.method==='POST').length,writes);
 const current=await store.load(first.id);current.photos=[];const third=await store.save(current,'root-test');assert.equal(third.pruned,1,'3rd save must trash 1st revision');assert.equal(mock.files.get(first.currentFolderId).trashed,true);assert.equal(mock.files.get(second.currentFolderId).trashed,false);assert.equal(mock.files.get(third.currentFolderId).trashed,false);assert.equal([...mock.files.values()].filter(f=>!f.trashed&&f.appProperties?.sqKind==='survey-revision'&&f.appProperties?.sqOwner===first.id).length,2,'keep latest + previous only');assert.equal((await store.load(first.id)).photos.length,0);assert.equal((await store.loadPrevious(first.id)).photos.length,1);assert.equal((await store.list('root-test')).files.length,1);assert.ok(mock.files.get(third.id).appProperties.sqPrevious);
 const stable=await store.load(first.id),oldPointer=stable.cloudCase.revisionId;mock.fail='uploadType';await assert.rejects(store.save(stable,'root-test'),/尚未確認/);mock.fail='';assert.equal(mock.files.get(first.id).appProperties.sqCurrent,oldPointer);assert.equal(mock.files.get(second.currentFolderId).trashed,false);assert.equal(mock.files.get(third.currentFolderId).trashed,false);assert.equal((await store.load(first.id)).cloudCase.revisionId,oldPointer);
 const fourth=await store.save(stable,'root-test');assert.equal(fourth.pruned,2,'4th save trashes abandoned failed revision and 2nd revision');assert.equal([...mock.files.values()].filter(f=>!f.trashed&&f.appProperties?.sqKind==='survey-revision'&&f.appProperties?.sqOwner===first.id).length,2);assert.equal(mock.files.get(second.currentFolderId).trashed,true);assert.equal(mock.files.get(third.currentFolderId).trashed,false);assert.equal(mock.files.get(fourth.currentFolderId).trashed,false);
 const driveSource=fs.readFileSync(path.join(__dirname,'drive.js'),'utf8');
 assert.ok(driveSource.includes("prompt:''")&&!driveSource.includes("prompt:'consent'"),'must not force consent on reconnect');
 assert.ok(driveSource.includes('sq-survey-drive-folder-v1'),'must remember selected folder');
 assert.ok(driveSource.includes("DEFAULT_FOLDER_NAME='上慶圍籬勘查案件'"),'must define default case folder name');
 assert.ok(driveSource.includes('findFolderByName'),'must expose findFolderByName for auto-targeting');
 assert.ok(!/localStorage\.setItem\([^)]*token/i.test(driveSource),'must never persist OAuth tokens');
 assert.equal(isCaseOrRevisionFolder({name:'上慶圍籬勘查案件',appProperties:{}}),false);
 assert.equal(isCaseOrRevisionFolder({name:'某舊案',appProperties:{sqKind:'survey-case'}}),true);
 assert.equal(isCaseOrRevisionFolder({name:'某版本',appProperties:{sqKind:'survey-revision'}}),true);
 assert.equal(isCaseOrRevisionFolder({name:'資料版本_2026-12-21_12-00-00',appProperties:{}}),true);
 assert.equal(isCaseOrRevisionFolder({name:'勘場照片',appProperties:{}}),true);
 assert.deepEqual(await store.findFolderByName('上慶圍籬勘查案件'),[],'no matching folder returns empty array');
 const writableFolder1=mock.add({name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder',capabilities:{canEdit:true,canAddChildren:true}});
 mock.add({name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder',trashed:true,capabilities:{canEdit:true,canAddChildren:true}});
 mock.add({name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder',capabilities:{canEdit:false,canAddChildren:false}});
 mock.add({name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder',appProperties:{sqKind:'survey-case'},capabilities:{canEdit:true,canAddChildren:true}});
 assert.deepEqual((await store.findFolderByName('上慶圍籬勘查案件')).map(f=>f.id),[writableFolder1.id],'returns only writable non-trashed non-case folder');
 mock.add({name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder',capabilities:{canEdit:true,canAddChildren:true}});
 assert.equal((await store.findFolderByName('上慶圍籬勘查案件')).length,2,'returns both writable folders when duplicated');
 await assert.rejects(store.save({...snapshot,caseId:'nested-new-case'},first.id),/單一案件或版本資料夾/);
 await assert.rejects(store.save(stable,first.id,()=>{},{asNew:true}),/單一案件或版本資料夾/);
 await assert.rejects(store.save({...snapshot,caseId:'nested-rev-case'},third.currentFolderId),/單一案件或版本資料夾/);
 const another=await store.save(stable,'root-test',()=>{},{asNew:true});assert.notEqual(another.id,first.id);assert.notEqual(another.caseId,stable.caseId);assert.equal((await store.list('root-test')).files.length,2);
 await assert.rejects(store.save(snapshot,'root-test'),/已有這個案件/);await assert.rejects(store.save(stable,'another-root'),/另一個/);
 const legacy=mock.add({name:'舊版案件',mimeType:'application/vnd.google-apps.folder',parents:['root-test'],appProperties:{sqKind:'survey-case',sqComplete:'yes'}});mock.add({name:'完整勘查資料.json',parents:[legacy.id],body:new Blob([JSON.stringify({...snapshot,caseId:undefined})])});const old=await store.load(legacy.id);assert.equal(old.cloudCase.revisionId,'legacy');old.project.name='舊案繼續修改';const migrated=await store.save(old,'root-test');assert.equal(migrated.id,legacy.id);assert.equal((await store.loadPrevious(legacy.id)).project.name,'合成測試案件');
 const conflict=await store.load(first.id);mock.beforePatch=file=>{if(file.id===first.id){file.version++;mock.beforePatch=null;}};await assert.rejects(store.save(conflict,'root-test'),/較新/);assert.equal(mock.files.get(first.id).appProperties.sqCurrent,conflict.cloudCase.revisionId);mock.beforePatch=null;
 const invalid={...snapshot,photos:[{id:'bad',dataUrl:'bad'}]},start=mock.requests.length;await assert.rejects(store.save(invalid,'root-test'),/照片/);assert.equal(mock.requests.length,start);token='';await assert.rejects(store.list('root-test'),/登入/);await assert.rejects(store.list("bad' injection"),/識別碼/);
 const list=await (await mock.fetch('https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q:"'root-test' in parents",pageSize:'1'}))).json();assert.ok(list.nextPageToken);const next=await (await mock.fetch('https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q:"'root-test' in parents",pageSize:'1',pageToken:list.nextPageToken}))).json();assert.notEqual(next.files[0].id,list.files[0].id);
 const studioHtml=fs.readFileSync(path.join(__dirname,'studio.html'),'utf8');
 assert.equal((studioHtml.match(/id="project"/g)||[]).length,1,'studio.html should have exactly one #project input');
 for(const removed of ['id="example"','載入示範配置','快速開始','接點／方向進階','id="studioClient"','id="studioAddress"','客戶姓名（選填）','地點（選填）','只有按下儲存才上傳','拖到空地延伸','板間淨距可調']){
  assert.ok(!studioHtml.includes(removed),'studio.html should no longer include '+removed);
 }
 assert.ok(studioHtml.includes('id="driveCaseStatus" class="studioCloudHelp" hidden'),'driveCaseStatus should be hidden in studio.html');
 assert.ok(!driveSource.includes('雲端需連網並登入 Google。本機案件不會自動上傳。'),'drive.js should clear initial idle message');
 assert.match(studioHtml,/<header>[\s\S]*?<label for="project">案件名稱<\/label><input id="project"/);
 assert.match(studioHtml,/drive-config\.js/);assert.match(studioHtml,/drive\.js/);
 for(const controlId of ['studioCloudCard','driveConnect','driveFolder','driveSave','driveSaveAs','driveLoad','driveImport','driveDisconnect','driveCases','driveMore','drivePrevious','driveRestore','driveCaseStatus','driveFolderName','driveResult','driveSearch','driveSearchCount','driveDialog','driveClose','driveMessage']){
  assert.ok(studioHtml.includes('id="'+controlId+'"'),'studio.html missing #'+controlId);
 }
 const cloudScriptMatch=studioHtml.match(/<script>\s*\(function\(\)\{\s*if\(new URLSearchParams\(location\.search\)\.has\('embed'\)\)return;\s*const cloudKey='sq-survey-studio-cloud-v1';[\s\S]*?\}\)\(\);\s*<\/script>/);
 assert.ok(cloudScriptMatch,'studio cloud bridge script not found');
 const cloudScript=cloudScriptMatch[0].replace(/^<script>|<\/script>$/g,'');
 const storage=new Map(),els={studioCloudSummary:{textContent:''},studioCloudCard:{open:false,scrollIntoView(){}},cloudToggle:{},driveConnect:{focus(){}}};
 let studioState={format:'sq-fence-design',version:1,name:'北側圍籬',nodes:[{x:0,z:0},{x:4,z:0}],edges:[{a:0,b:1,style:'clamp',height:1.8,spacing:2,postDia:48.6,postLength:2,thickness:1.8,railShape:'round',railDia:30,depth:.5,wire:3.4,mesh:50,meshMat:'galv',material:'galv',base:'direct',angle:0,direction:1,brace:true}]};
 let driveStartConfig=null,caseChangedCalls=0,resetFolderCalls=0;
 const ctx={
  URLSearchParams,location:{search:''},
  localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v))},
  $:id=>els[id]||null,
  window:{
   fenceStudio:{
    commitEditor:()=>true,
    getState:()=>JSON.parse(JSON.stringify(studioState)),
    exportDesign:s=>JSON.parse(JSON.stringify(s)),
    unifyFenceSpecs:s=>s,
    validate:s=>s,
    applyExternalState:next=>{studioState=JSON.parse(JSON.stringify(next));}
   },
   surveyDrive:{
    start:cfg=>{driveStartConfig=cfg;},
    caseChanged:()=>{caseChangedCalls++;},
    resetToDefaultFolder:()=>{resetFolderCalls++;}
   }
  }
 };
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'studio-bridge.js'),'utf8'),ctx);
 vm.runInNewContext(cloudScript,ctx);
 assert.ok(driveStartConfig,'surveyDrive.start should be invoked on studio.html');
 const studioMock=createDriveMock(),studioStore=createStore({fetch:studioMock.fetch,getToken:()=>'studio-token'});
 const studioSnap1=await driveStartConfig.snapshot();
 assert.equal(studioSnap1.format,'sq-studio-case');assert.equal(studioSnap1.project.name,'北側圍籬');assert.equal(studioSnap1.project.client,'');assert.equal(studioSnap1.project.address,'');
 const studioSaved1=await studioStore.save(studioSnap1,'root-test');
 assert.match(studioSaved1.name,/^\d{4}-\d{2}-\d{2}｜北側圍籬$/);
 assert.equal(driveStartConfig.saved(studioSaved1,studioSnap1.caseId),true);
 assert.equal(driveStartConfig.getIdentity().cloudCase.folderId,studioSaved1.id);
 studioState.name='北側圍籬二修';
 const studioSnap2=await driveStartConfig.snapshot();
 const studioSaved2=await studioStore.save(studioSnap2,'root-test');
 assert.equal(studioSaved2.id,studioSaved1.id);assert.equal(studioSaved2.updated,true);
 assert.equal(driveStartConfig.saved(studioSaved2,studioSnap2.caseId),true);
 const surveyCase={caseId:'case-from-survey',format:'sq-field-survey',version:1,project:{name:'勘場原案',client:'陳小姐',address:'潮州鎮'},segments:[{id:'s1',length:10}],pricing:{tax:5},design:JSON.parse(JSON.stringify(studioState)),photos:[{id:'p1',caption:'現場',dataUrl:'data:image/jpeg;base64,/9j/'}]};
 const surveySaved=await studioStore.save(surveyCase,'root-test');
 const surveyLoaded=await studioStore.load(surveySaved.id);
 await driveStartConfig.restore(surveyLoaded);
 assert.equal(studioState.name,'勘場原案');
 studioState.name='勘場改3D版';
 Object.assign(studioState.edges[0],{id:'s1',indoorSide:-1,indoorAnchor:true});
 const mergedSnap=await driveStartConfig.snapshot();
 assert.equal(mergedSnap.format,'sq-field-survey');assert.equal(mergedSnap.segments.length,1);assert.equal(mergedSnap.photos.length,1);assert.equal(mergedSnap.project.name,'勘場改3D版');assert.equal(mergedSnap.project.client,'陳小姐');assert.equal(mergedSnap.project.address,'潮州鎮');
 const surveyUpdated=await studioStore.save(mergedSnap,'root-test');
 assert.equal(surveyUpdated.id,surveySaved.id);assert.equal(surveyUpdated.updated,true);
 const marked=await studioStore.load(surveyUpdated.id);
 assert.equal(marked.design.edges[0].indoorSide,-1);
 assert.equal(marked.segments[0].indoorSide,-1);
 assert.equal(marked.segments[0].indoorAnchor,true);
 assert.equal(marked.segments[0].length,surveyCase.segments[0].length);
 ctx.window.studioCloudBridge.reset();
 assert.equal(driveStartConfig.getIdentity().cloudCase,null);assert.ok(caseChangedCalls>=2);assert.equal(resetFolderCalls,1,'studioCloudBridge.reset must invoke resetToDefaultFolder');
 // UI integration test: drive.js connect / picker climb / resetToDefaultFolder / Save As
 const uiMock=createDriveMock();
 const defaultFolder=uiMock.add({id:'default-root',name:'上慶圍籬勘查案件',mimeType:'application/vnd.google-apps.folder'});
 const otherFolder=uiMock.add({id:'other-root',name:'其他專案資料夾',mimeType:'application/vnd.google-apps.folder'});
 const existingCaseFolder=uiMock.add({id:'old-case-folder',name:'2026-12-01_10-00-00｜內埔｜舊案',mimeType:'application/vnd.google-apps.folder',parents:[defaultFolder.id],appProperties:{sqKind:'survey-case',sqComplete:'yes',sqCaseId:'case-old'}});
 const uiStorage=new Map([['sq-survey-drive-folder-v1',JSON.stringify({id:otherFolder.id,name:otherFolder.name})]]);
 const makeEl=(extra={})=>({textContent:'',value:'',disabled:false,hidden:false,href:'',options:[],selectedIndex:0,addEventListener(){},replaceChildren(){this.options=[];},append(o){this.options.push(o);},showModal(){},close(){},...extra});
 const uiEls=Object.fromEntries(['driveConnect','driveFolder','driveSave','driveSaveAs','driveLoad','driveImport','driveDisconnect','driveCases','driveMore','drivePrevious','driveRestore','driveCaseStatus','driveFolderName','driveResult','driveSearch','driveSearchCount','driveDialog','driveClose','driveMessage'].map(k=>[k,makeEl()]));
 let pickedDoc=null,uiIdentity={caseId:'case-ui-1',cloudCase:null};
 const uiWin={
  SQ_DRIVE_CONFIG:{clientId:'cid',apiKey:'akey',appId:'aid'},
  google:{
   accounts:{oauth2:{initTokenClient:cfg=>({requestAccessToken:()=>cfg.callback({access_token:'ui-tok',expires_in:3600})}),hasGrantedAllScopes:()=>true,revoke:(_t,cb)=>cb()}},
   picker:{
    Action:{PICKED:'picked',CANCEL:'cancel'},
    ViewId:{FOLDERS:'folders',DOCS:'docs'},
    DocsView:class{setIncludeFolders(){return this;}setSelectFolderEnabled(){return this;}setMimeTypes(){return this;}},
    PickerBuilder:class{
     addView(){return this;}setOAuthToken(){return this;}setDeveloperKey(){return this;}setAppId(){return this;}setOrigin(){return this;}setTitle(){return this;}setLocale(){return this;}
     setCallback(cb){this.cb=cb;return this;}
     build(){return {setVisible:()=>this.cb(pickedDoc?{action:'picked',docs:[pickedDoc]}:{action:'cancel'})};}
    }
   }
  },
  gapi:{load:(_n,o)=>o.callback()}
 };
 const uiCtx={
  window:uiWin,
  document:{getElementById:k=>uiEls[k]||null,querySelector:()=>null,createElement:()=>({}),head:{append(){}}},
  location:{origin:'https://example.test'},
  localStorage:{getItem:k=>uiStorage.has(k)?uiStorage.get(k):null,setItem:(k,v)=>uiStorage.set(k,String(v)),removeItem:k=>uiStorage.delete(k)},
  fetch:uiMock.fetch,
  Blob,Uint8Array,atob,btoa,URLSearchParams,Date,Math,JSON,Set,Object,Array,String,Number,Boolean,RegExp,Error,Promise,Intl,structuredClone
 };
 vm.runInNewContext(driveSource,uiCtx);
 uiWin.surveyDrive.start({
  snapshot:async()=>({caseId:uiIdentity.caseId,cloudCase:uiIdentity.cloudCase,format:'sq-studio-case',version:1,project:{name:'測試案',client:'測試',address:'屏東'},design:{edges:[]},photos:[]}),
  restore:async()=>{},
  getIdentity:()=>uiIdentity,
  saved:(res)=>{uiIdentity={caseId:res.caseId,cloudCase:res.reference};return true;}
 });
 // 1. Connect prefers default folder over previously remembered otherFolder
 await uiEls.driveConnect.onclick();
 assert.equal(uiEls.driveFolderName.textContent,'上慶圍籬勘查案件','connect must prefer default folder over remembered non-default folder');
 assert.equal(JSON.parse(uiStorage.get('sq-survey-drive-default-folder-v1')).id,defaultFolder.id);
 // 2. Picking a survey-case folder climbs back up to its parent default folder
 pickedDoc={id:existingCaseFolder.id};
 await uiEls.driveFolder.onclick();
 assert.equal(uiEls.driveFolderName.textContent,'上慶圍籬勘查案件','picking a case folder climbs back up to parent');
 assert.match(uiEls.driveMessage.textContent,/已自動切回上層/);
 // 3. Picking otherFolder then calling resetToDefaultFolder jumps back and hides #driveResult
 pickedDoc={id:otherFolder.id};
 await uiEls.driveFolder.onclick();
 assert.equal(uiEls.driveFolderName.textContent,'其他專案資料夾');
 uiEls.driveResult.hidden=false;
 await uiWin.surveyDrive.resetToDefaultFolder();
 assert.equal(uiEls.driveFolderName.textContent,'上慶圍籬勘查案件','resetToDefaultFolder jumps back to default folder');
 assert.equal(uiEls.driveResult.hidden,true,'resetToDefaultFolder hides previous driveResult link');
 // 4. Clicking Save As while pointing at otherFolder switches back to default folder before saving
 pickedDoc={id:otherFolder.id};
 await uiEls.driveFolder.onclick();
 assert.equal(uiEls.driveFolderName.textContent,'其他專案資料夾');
 await uiEls.driveSaveAs.onclick();
 assert.equal(uiEls.driveFolderName.textContent,'上慶圍籬勘查案件','Save As switches back to default folder');
 assert.equal(uiIdentity.cloudCase.parentId,defaultFolder.id,'new case saved under default folder');
 console.log('PASS Drive: one stable case folder, staged complete revisions, snapshot/photos/3D, repeated update/load/previous, removed-photo isolation, stale/ETag conflict guards, interrupted upload preservation, Save As, legacy migration, pagination, studio Drive save/update/survey-merge and invalid/expired login');
}
module.exports={createDriveMock,run};if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
