// Knowhow AdShield Chrome 2.2 — Manifest V3 service worker
const TYPES = ["main_frame","sub_frame","script","image","xmlhttprequest","media","ping","stylesheet","font","other"];
const YT_INIT = ["youtube.com","youtube-nocookie.com","youtu.be","googlevideo.com","ytimg.com"];
const MAX_CUSTOM = 3500, MAX_ALLOW = 500, MAX_PAUSED = 500;
function domain(value) {
  const raw=String(value||"").trim().toLowerCase(); if(!raw||raw.startsWith("#")) return null;
  try { const h=new URL(raw.includes("://")?raw:`https://${raw}`).hostname.replace(/^www\./,"").replace(/\.$/,"");
    return h.length<=253 && /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(h)?h:null;
  } catch { return null; }
}
const uniqueDomains = xs => [...new Set((Array.isArray(xs)?xs:[]).map(domain).filter(Boolean))];
async function sync() {
  const st=await chrome.storage.local.get({enabled:true,paused:[],customDomains:[],allowlist:[]});
  try {
    const active=await chrome.declarativeNetRequest.getEnabledRulesets();
    if(st.enabled&&!active.includes('ads')) await chrome.declarativeNetRequest.updateEnabledRulesets({enableRulesetIds:['ads']});
    if(!st.enabled&&active.includes('ads')) await chrome.declarativeNetRequest.updateEnabledRulesets({disableRulesetIds:['ads']});
    const old=await chrome.declarativeNetRequest.getDynamicRules();
    const rules=[];
    if(st.enabled){
      uniqueDomains(st.paused).slice(0,MAX_PAUSED).forEach((h,i)=>rules.push({id:1+i,priority:100,action:{type:'allow'},condition:{initiatorDomains:[h],resourceTypes:TYPES}}));
      uniqueDomains(st.allowlist).slice(0,MAX_ALLOW).forEach((h,i)=>rules.push({id:600+i,priority:3,action:{type:'allow'},condition:{urlFilter:`||${h}^`,resourceTypes:TYPES}}));
      uniqueDomains(st.customDomains).slice(0,MAX_CUSTOM).forEach((h,i)=>rules.push({id:1200+i,priority:2,action:{type:'block'},condition:{urlFilter:`||${h}^`,excludedInitiatorDomains:YT_INIT,resourceTypes:TYPES}}));
    }
    await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:old.map(r=>r.id),addRules:rules});
  } catch(e) { console.warn('AdShield rules sync failed:',e); }
  try { await chrome.action.setBadgeBackgroundColor({color:st.enabled?'#7664ff':'#626779'}); await chrome.action.setBadgeText({text:st.enabled?'ON':''}); } catch {}
}
chrome.runtime.onInstalled.addListener(async()=>{
  const defaults={enabled:true,paused:[],hidden:0,customDomains:[],allowlist:[],hideInstagramFeed:false,cosmeticEnabled:true,socialEnabled:true,youtubeAssist:true,focusMode:false};
  const cur=await chrome.storage.local.get(defaults); await chrome.storage.local.set(cur); await sync();
});
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&['enabled','paused','customDomains','allowlist'].some(k=>c[k])) sync();});
let pending=0,timer;
chrome.runtime.onMessage.addListener(msg=>{if(msg?.type!=='bump')return;pending+=Math.max(0,Number(msg.n)||1);clearTimeout(timer);timer=setTimeout(async()=>{const {hidden=0}=await chrome.storage.local.get('hidden');await chrome.storage.local.set({hidden:hidden+pending});pending=0;},1200);});

// Cosmetic CSS is applied by the browser (user-origin stylesheet) instead of a <style> node in the page,
// so pages (YouTube included) can't find an extension-made element.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type !== 'css' || !sender?.tab || typeof msg.css !== 'string') return;
  chrome.scripting.insertCSS({ target: { tabId: sender.tab.id, frameIds: [sender.frameId || 0] }, css: msg.css, origin: 'USER' }).catch(() => {});
});
