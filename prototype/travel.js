'use strict';
// Travel planning and access rules; independent of rendering and storage.
const NubigoTravel=(()=>{
 const interests=['transport','food','shopping','stay','help'];
 const koreaDay=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const validDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;};
 function profile(draft,now=new Date()){
  if(!['planned','undecided','in-korea'].includes(draft.status))throw Error('Choose your travel status.');
  if(draft.status==='planned'&&(!validDate(draft.arrivalDate)||draft.arrivalDate<koreaDay(now)))throw Error('Choose today or a future arrival date.');
  if(!Array.isArray(draft.interests)||draft.interests.some(x=>!interests.includes(x)))throw Error('Invalid interests');
  return {version:1,status:draft.status,arrivalDate:draft.status==='planned'?draft.arrivalDate:null,interests:[...new Set(draft.interests)],updatedAt:now.toISOString()};
 }
 function preparation(trip,now=new Date()){
  if(!trip)return {mode:'not-set',days:null};
  if(trip.status!=='planned')return {mode:trip.status,days:null};
  const days=Math.round((Date.parse(trip.arrivalDate+'T00:00:00Z')-Date.parse(koreaDay(now)+'T00:00:00Z'))/86400000);
  return {mode:days<0?'confirm-arrival':days<=3?'essentials':days<=7?'short':days<=30?'steady':'extended',days};
 }
 const packPolicy={
  'beauty-shopping':{interest:'shopping'},
  airport:{basic:true,essential:true,interest:'transport'},
  'getting-around':{basic:true,essential:true,interest:'transport'},
  'first-meal':{basic:true,essential:false,interest:'food'},
  'everyday-essentials':{basic:true,essential:true,interest:'help'},
  'eating-out':{interest:'food'},'cafe-break':{interest:'food'},'day-out':{interest:null},
  'buying-tickets':{interest:'transport'},'train-information':{interest:'transport'},
  'park-visit':{interest:null},'cafe-choices':{interest:'food'},'menu-ingredients':{interest:'food'},
  'rest-stop':{interest:'transport'},'laundry-services':{interest:'stay'}
 };
 const basicPack=id=>packPolicy[id]?.basic===true;
 function recommendations({trip,bundles,learning={},pass=false,now=new Date()}){
  const prep=preparation(trip,now),urgent=['essentials','short'].includes(prep.mode),inKorea=prep.mode==='in-korea';
  return bundles.map((b,i)=>{
   const policy=packPolicy[b.id]||{},fresh=b.expressions.filter(id=>!learning[id]).length;
   const directInterest=(trip?.interests||[]).includes(policy.interest);
   const interested=directInterest||b.id==='everyday-essentials'&&(trip?.interests||[]).some(x=>['shopping','stay'].includes(x));
   const reason=urgent&&policy.essential?'Essential before arrival':inKorea&&b.id==='everyday-essentials'?'Useful during your stay':interested?'Matches your interests':policy.essential?'Start with the essentials':'Keep exploring';
   const arrivalPriority=urgent?(b.id==='airport'?80:b.id==='getting-around'?60:0):0;
   const score=arrivalPriority+(fresh?1000:0)+(policy.essential?(urgent?200:40):0)+(interested?(urgent?30:directInterest?120:50):0)+(inKorea&&b.id==='everyday-essentials'?200:0)-(inKorea&&b.id==='airport'?100:0)-i;
   return {id:b.id,fresh,reason,score,basic:!!policy.basic};
  }).filter(b=>(pass||b.basic)&&b.fresh>0).sort((a,b)=>b.score-a.score);
 }
 // Preserve legacy local-date records, carrying today's used slot into Korea's day once.
 function quota(state,now=new Date()){
  if(state.studyQuota)return structuredClone(state.studyQuota);
  const used=Object.fromEntries(Object.entries(state.daily||{}).filter(([,v])=>v.freeSessionId).map(([k,v])=>[k,v.freeSessionId]));
  const local=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  if(used[local])used[koreaDay(now)]=used[local];
  return {version:1,timezone:'Asia/Seoul',used};
 }
 // Production entitlement must eventually come from verified purchases; preview uses an explicit adapter.
 function hasPass(entitlement,now=new Date()){
  return !!entitlement&&entitlement.status==='active'&&Number.isFinite(Date.parse(entitlement.expiresAt))&&Date.parse(entitlement.expiresAt)>now.getTime();
 }
 function access({operation,entitlement,startedAccess,freeUsed=false,basic=true,now=new Date()}){
  if(['browse','reference','travel-edit'].includes(operation))return true;
  if(operation==='resume')return ['free','pass'].includes(startedAccess);
  if(hasPass(entitlement,now))return true;
  return operation==='start'&&basic&&!freeUsed;
 }
 return {interests,koreaDay,validDate,profile,preparation,packPolicy,basicPack,recommendations,quota,hasPass,access};
})();
if(typeof module!=='undefined')module.exports=NubigoTravel;
