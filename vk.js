const launch = new URLSearchParams(location.search);
const inVK = launch.has('vk_platform') || launch.has('vk_app_id') || window.parent !== window.self || !!window.AndroidBridge || !!window.webkit?.messageHandlers?.VKWebAppInit;
const uid = launch.get('vk_user_id');
const slot = 'iskra_epoch_save' + (inVK ? '_vk_' + (/^\d+$/.test(uid) ? uid : 'guest') : '');
let background = false, paused = document.hidden;
function syncPause() {
  paused = background || document.hidden;
  keys.clear();
  document.querySelectorAll('#touch .on').forEach(el => el.classList.remove('on'));
  if (SFX.ctx) (paused ? SFX.ctx.suspend() : SFX.ctx.resume()).catch(()=>{});
}
document.addEventListener('visibilitychange',syncPause);
if (inVK && window.vkBridge) {
  vkBridge.subscribe(({detail})=>{
    if (['VKWebAppViewHide','VKWebAppViewRestore'].includes(detail.type)) {
      background = detail.type === 'VKWebAppViewHide';
      syncPause();
    }
  });
}
const timed = promise => Promise.race([promise,new Promise(resolve=>setTimeout(resolve,2200))]).catch(()=>null);
let vkStorageEnabled = false, snapshot = null, pending = null, writing = false;
function parseSave(raw) {
  try {
    const s = JSON.parse(raw);
    if (!s || !Number.isInteger(s.li) || !LEVELS[s.li] || !Number.isInteger(s.maxLi) || !LEVELS[s.maxLi] ||
        !Array.isArray(s.inv) || !s.inv.every(i=>typeof i?.name==='string' && !/[<>]/.test(i.name) && typeof i.icon==='string') ||
        ![s.scores,s.quiz].every(m=>m && typeof m==='object' && Object.values(m).every(Number.isFinite))) return null;
    return {li:s.li,maxLi:s.maxLi,inv:s.inv,scores:s.scores,quiz:s.quiz,updated:Number(s.updated)||0};
  } catch {return null}
}
function cacheSave() {try {localStorage.setItem(slot,JSON.stringify(snapshot))} catch {}}
async function connectVK() {
  try {snapshot=parseSave(localStorage.getItem(slot))} catch {}
  if (!inVK || !window.vkBridge) return;
  try {
    if (!await timed(vkBridge.send('VKWebAppInit'))) return;
    const result=await timed(vkBridge.send('VKWebAppStorageGet',{keys:['iskra_epoch_save']}));
    if (!Array.isArray(result?.keys)) return;
    vkStorageEnabled=true;
    const remote=parseSave(result.keys[0]?.value);
    if(remote && (!snapshot || remote.updated>snapshot.updated)) {snapshot=remote; cacheSave()}
    else if(snapshot && (!remote || snapshot.updated>remote.updated)) uploadSave();
  } catch {}
}
async function uploadSave() {
  if(!vkStorageEnabled) return;
  pending=JSON.stringify(snapshot);
  if(writing) return;
  writing=true;
  try {
    while(pending) {
      const value=pending;
      pending=null;
      await timed(vkBridge.send('VKWebAppStorageSet',{key:'iskra_epoch_save',value}));
    }
  } catch {} finally {writing=false}
}
function saveGame() {
  snapshot=parseSave(JSON.stringify({...G,updated:Date.now()}));
  if(snapshot) {cacheSave(); uploadSave()}
}
function loadGame() {
  if(!snapshot) return null;
  const {updated,...state}=JSON.parse(JSON.stringify(snapshot));
  return state;
}

