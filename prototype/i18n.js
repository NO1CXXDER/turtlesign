'use strict';
window.NubigoI18n=(()=>{
 const dictionaries=__LOCALES__,key='nubigo-ui-language';
 const languages={'en':'🇺🇸 English','ja':'🇯🇵 日本語','zh-CN':'🇨🇳 简体中文','zh-TW':'🇹🇼 繁體中文（台灣）','zh-HK':'🇭🇰 繁體中文（香港）'};
 const detect=()=>{const l=navigator.language||'en';return /^ja/i.test(l)?'ja':/^zh/i.test(l)?(/HK|MO/i.test(l)?'zh-HK':/TW|Hant/i.test(l)?'zh-TW':'zh-CN'):'en';};
 let locale=detect();try{const saved=localStorage.getItem(key);if(languages[saved])locale=saved;}catch{}
 const original=new WeakMap(),attributes=new WeakMap();
 const missing=new Set();
 const escapeRegex=s=>Array.from(s,c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('');
 const patterns=Object.fromEntries(Object.entries(dictionaries).map(([lang,dict])=>[lang,Object.entries(dict).filter(([key])=>/\{\d+\}/.test(key)).map(([key,value])=>{const ids=[];const parts=key.split(/(\{\d+\})/);const source=parts.map(part=>/^\{\d+\}$/.test(part)?(ids.push(part),'(.*?)'):escapeRegex(part)).join('');return {key,value,ids,re:new RegExp('^'+source+'$'),weight:key.replace(/\{\d+\}/g,'').length};}).sort((a,b)=>b.weight-a.weight)]));
 function t(s,depth=0){
  if(locale==='en'||!s||s==='nubigo'||/^exp_\d+$/.test(s)||/^photo-[\w.-]+$/.test(s))return s;const dict=dictionaries[locale];if(dict[s])return dict[s];
  if(depth<4)for(const entry of patterns[locale]){const m=s.match(entry.re);if(m){if(['{0} sign{1}','{4} signs'].includes(entry.key)&&!/^\d+ signs?$/.test(s))continue;let out=entry.value;entry.ids.forEach((id,i)=>out=out.split(id).join(t(m[i+1],depth+1)));return out;}}
  // Composite text nodes may include separately rendered labels separated by punctuation.
  if(depth<4&&/ · | → | — /.test(s))return s.split(/( · | → | — )/).map(part=>/^( · | → | — )$/.test(part)?part:t(part,depth+1)).join('');
  if(/[A-Za-z]{2}/.test(s))missing.add(s);return s;
 }
 function apply(root=document.querySelector('.device')){
  if(!root)return;document.documentElement.lang=locale;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while(node=walker.nextNode()){
   if(node.parentElement.closest('script,style,option,[lang="ko"],[translate="no"],.credit-item>a,.credit-item>span'))continue;
   const prev=original.get(node);const source=prev&&node.nodeValue===prev.output?prev.source:node.nodeValue;
   const clean=source.trim(),out=source.replace(clean,t(clean));
   original.set(node,{source,output:out});if(node.nodeValue!==out)node.nodeValue=out;
  }
  root.querySelectorAll('[placeholder],[aria-label],[alt],[title]').forEach(el=>{
   const saved=attributes.get(el)||{};
   for(const attr of ['placeholder','aria-label','alt','title']){
    if(!el.hasAttribute(attr))continue;
    const current=el.getAttribute(attr),prev=saved[attr];
    const source=prev&&current===prev.output?prev.source:current,out=t(source);
    saved[attr]={source,output:out};if(current!==out)el.setAttribute(attr,out);
   }
   attributes.set(el,saved);
  });
 }
 function selector(){return `<div class="setting-section"><label for="app-language">Language</label><select id="app-language" style="display:block;width:100%;min-height:48px;margin-top:12px;font:inherit;background:white;color:inherit;border:1px solid #dbe5d1;border-radius:12px;padding:10px">${Object.entries(languages).map(([id,label])=>`<option value="${id}" ${id===locale?'selected':''}>${label}</option>`).join('')}</select></div>`;}
 document.addEventListener('change',e=>{if(e.target.id!=='app-language')return;locale=e.target.value;try{localStorage.setItem(key,locale);}catch{}document.dispatchEvent(new Event('nubigo-language-change'));apply();apply(document.getElementById('coach-root')); });
 const observer=new MutationObserver(()=>{apply();apply(document.getElementById('coach-root'));});
 document.addEventListener('DOMContentLoaded',()=>{apply();for(const root of [document.querySelector('.device'),document.getElementById('coach-root')])if(root)observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','alt','title','placeholder']});});
 return {t,apply,selector,getLocale:()=>locale,missing:()=>[...missing],clearMissing:()=>missing.clear()};
})();
