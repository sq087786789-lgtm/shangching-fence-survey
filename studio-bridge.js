(function () {
  'use strict';
  const prefix = 'sq-survey-transfer-';
  function key(token) {
    if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(token)) throw Error('帶入識別資料不正確');
    return prefix + token;
  }
  function save(storage, design) {
    const token = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    storage.setItem(key(token), JSON.stringify({format: 'sq-survey-transfer', version: 1, createdAt: Date.now(), design}));
    return token;
  }
  function load(storage, token, validate) {
    const raw = storage.getItem(key(token));
    if (!raw) throw Error('找不到帶入資料，請回勘查表重新按「帶入圍籬 3D 工具」');
    if (raw.length > 1000000) throw Error('帶入資料過大');
    const packet = JSON.parse(raw);
    if (packet?.format !== 'sq-survey-transfer' || packet.version !== 1 || !Number.isFinite(packet.createdAt) || Date.now() - packet.createdAt > 86400000 || packet.createdAt > Date.now() + 300000) throw Error('帶入資料已過期或格式不正確，請回勘查表重新帶入');
    return validate(packet.design);
  }
  // Return annotations only, scoped to the originating tab, case and stable segment ids.
  const indoorKey = 'sq-survey-indoor-return';
  function beginIndoor(storage, survey) {
    storage.setItem(indoorKey, JSON.stringify({caseId:survey.caseId, ids:survey.segments.map(e=>e.id)}));
  }
  function stageIndoor(storage, design) {
    const packet = JSON.parse(storage.getItem(indoorKey));
    if (!packet?.ids) return;
    const edges = design.edges.filter(e=>e.id && packet.ids.includes(e.id));
    if (!edges.length || (!packet.marks && !edges.some(e=>e.indoorSide))) return;
    packet.marks = edges.map(({id,indoorSide,indoorAnchor})=>({id,indoorSide,indoorAnchor}));
    storage.setItem(indoorKey, JSON.stringify(packet));
  }
  function copyIndoor(segments, edges) {
    const marks = new Map(edges.filter(e=>e.id).map(e=>[e.id,e]));
    let changed = false;
    for (const s of segments) {
      const e = marks.get(s.id);
      if (!e || (e.indoorSide!=null && ![1,-1].includes(e.indoorSide))) continue;
      const anchor = e.indoorSide && e.indoorAnchor===true;
      if (s.indoorSide===e.indoorSide && !!s.indoorAnchor===!!anchor) continue;
      if (e.indoorSide) s.indoorSide=e.indoorSide;
      else delete s.indoorSide;
      if (anchor) s.indoorAnchor=true;
      else delete s.indoorAnchor;
      changed = true;
    }
    return changed;
  }
  function receiveIndoor(storage, survey) {
    const packet = JSON.parse(storage.getItem(indoorKey));
    if (!packet || !Array.isArray(packet.marks) || packet.caseId!==survey.caseId) return false;
    storage.removeItem(indoorKey);
    return copyIndoor(survey.segments,packet.marks);
  }
  window.surveyStudioBridge = {beginIndoor,stageIndoor,receiveIndoor,copyIndoor,save, load, consume: (storage, token) => storage.removeItem(key(token))};
})();
