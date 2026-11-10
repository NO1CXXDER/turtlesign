'use strict';
(() => {
const pack=JSON.parse(document.getElementById('content-data').textContent), cards=pack.cards;
cards.forEach(c=>c.photo=pack.photos[c.photoIndex].data);
const knownExpressionIds=new Set(cards.map(c=>c.id));
const expressionImages=new Map(cards.map(c=>[c.id,new Set([c.imageId,...(c.variants||[]).map(v=>v.imageId)])]));
const KEY='sign-korean-design-v02', app=document.getElementById('app'), overlays=document.getElementById('overlay-root');
const icons={plane:'<path d="m12 2 2 8 7 5v2l-7-2v5l2 2H8l2-2v-5l-7 2v-2l7-5 2-8Z"/>',arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',left:'<path d="M19 12H5m5-5-5 5 5 5"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',undo:'<path d="M8 7H3V2m0 5a9 9 0 1 1-1 10"/>',settings:'<path d="M18.65 9.24 L18.99 10.26 L21.16 10.39 L21.16 13.61 L18.99 13.74 L18.65 14.76 L18.17 15.71 L19.62 17.33 L17.33 19.62 L15.71 18.17 L14.76 18.65 L13.74 18.99 L13.61 21.16 L10.39 21.16 L10.26 18.99 L9.24 18.65 L8.29 18.17 L6.67 19.62 L4.38 17.33 L5.83 15.71 L5.35 14.76 L5.01 13.74 L2.84 13.61 L2.84 10.39 L5.01 10.26 L5.35 9.24 L5.83 8.29 L4.38 6.67 L6.67 4.38 L8.29 5.83 L9.24 5.35 L10.26 5.01 L10.39 2.84 L13.61 2.84 L13.74 5.01 L14.76 5.35 L15.71 5.83 L17.33 4.38 L19.62 6.67 L18.17 8.29 Z"/><circle cx="12" cy="12" r="3"/>',home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3Z"/>',review:'<path d="M4 5h11a5 5 0 0 1 0 10h-1M4 5l3-3M4 5l3 3M20 19H9a5 5 0 0 1 0-10h1m10 10-3-3m3 3-3 3"/>',zoom:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',play:'<path d="m9 5 10 7-10 7Z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',leaf:'<path d="M19 3C8 3 3 8 5 15s14 6 14-12ZM5 20l9-10"/>',shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6Z"/><path d="m8 12 3 3 5-6"/>',chevron:'<path d="m9 6 6 6-6 6"/>',book:'<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2ZM12 7v15"/>',flag:'<path d="M5 21V3c5-3 9 3 14 0v10c-5 3-9-3-14 0"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',city:'<path d="M3 21V9h7v12m0-16h10v16M1 21h22M5 12h3m-3 4h3m5-8h4m-4 4h4m-4 4h4"/>'};
const icon=(name)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.leaf}</svg>`;

const MASCOT='__TURTLE_MASCOT__';
const buddy=()=>`<img class="sign-buddy turtle-mascot" src="${MASCOT}" alt="" aria-hidden="true" draggable="false">`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=id=>cards.find(c=>c.id===id);
const retryable=q=>q.status==='skipped'&&(!q.skipReason||q.skipReason==='photo_error');
const unavailableCount=()=>state.session?.queue.filter(retryable).length||0;
const bundles=pack.bundles||[],bundleById=id=>bundles.find(b=>b.id===id);
let packCategory='all';
let packSearch='',selectedBundle='airport',packListScroll=0,bundleFromPacks=false,bundleFromPractice=false,bundleFromHome=false,practiceOrigin='home';
const tabScroll={home:0,review:0,turtle:0};
let recall=null;
const isLearningScreen=()=>screen==='study'||screen==='recall';
const emptyState=()=>({schema:1,onboardingDone:false,autoAudio:true,learning:{},session:null,events:[],pass:false,daily:{},turtle:{food:0,fed:0}});
let state=emptyState(), screen='welcome', revealed=false, practiced=false, busy=false, audioId=null, audioError=false, modal=null, returnFocus=null, selectedIssue='', photoError=false, autoPlayed=false;
let audioRequest=0,audioLoading=false,voiceWaitCancel=null;
let recordedAudio=null;
let nativeAudioRequest=null,nativeAudioListener=null,audioNeedsSetup=false,audioErrorMessage='';
const nativeAudio=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins?.KoreanAudio:null;
let zoom={scale:1,x:0,y:0}, toastTimer, readFailure=false;
let photoOverview=false,photoKey=null;
let storageSnapshot=null,writerReady=!navigator.locks,writeEpoch=0,releaseWriter=null,syncNeedsReload=false,writerPending=false;
const lockName=KEY;
let syncChannel=null;
try{if('BroadcastChannel' in window)syncChannel=new BroadcastChannel(lockName);}catch{}
function updateSyncNotice(){queueMicrotask(tryAutoCoach);const n=document.getElementById('sync-notice');if(!n)return;n.hidden=writerReady&&!syncNeedsReload;n.querySelector('span').textContent=syncNeedsReload?'Your progress changed in another tab. Load the latest version to continue.':'Another nubigo tab is in control. You can browse here.';}
function markExternalChange(){syncNeedsReload=true;lastActivity=0;updateSyncNotice();}
function syncBlocked(){showDialog({kind:'sync'});updateSyncNotice();return false;}
function refreshAfterControl(){syncNeedsReload=false;busy=false;lastActivity=0;lastTick=performance.now();lastWall=Date.now();closeDialog();if(load()){screen='home';revealed=false;render();toast('Latest progress loaded. Please choose your action again.');}else showDialog({kind:'read'});updateSyncNotice();}
function requestWriter(refresh=false){if(writerPending)return;if(writerReady){if(refresh)refreshAfterControl();return;}if(!navigator.locks){writerReady=true;writeEpoch++;refreshAfterControl();return;}writerPending=true;if(refresh)syncChannel?.postMessage({type:'request-control'});navigator.locks.request(lockName,{ifAvailable:!refresh},async lock=>{writerPending=false;if(!lock){updateSyncNotice();return;}writerReady=true;writeEpoch++;if(refresh)refreshAfterControl();else updateSyncNotice();await new Promise(resolve=>releaseWriter=resolve);writerReady=false;writeEpoch++;releaseWriter=null;lastActivity=0;updateSyncNotice();}).catch(()=>{writerPending=false;writerReady=false;updateSyncNotice();});}
if(syncChannel)syncChannel.onmessage=e=>{if(e.data?.type==='request-control'&&writerReady){writerReady=false;writeEpoch++;releaseWriter?.();lastActivity=0;updateSyncNotice();}else if(e.data?.type==='saved')markExternalChange();};
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==storageSnapshot)markExternalChange();});
window.addEventListener('pagehide',()=>releaseWriter?.());

function dateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function plusDays(date,n){const [y,m,d]=date.split('-').map(Number);return dateKey(new Date(y,m-1,d+n,12));}
function dateLabel(date){if(!date)return '';if(date<=dateKey())return 'Today';if(date===plusDays(dateKey(),1))return 'Tomorrow';const [y,m,d]=date.split('-').map(Number);return new Date(y,m-1,d,12).toLocaleDateString(NubigoI18n.getLocale(),{month:'short',day:'numeric'});}
const nSigns=n=>`${n} sign${n===1?'':'s'}`;
function load(){try{const raw=localStorage.getItem(KEY);storageSnapshot=raw;if(raw){const d=NubigoMissions.hydrate(JSON.parse(raw));validateSavedState(d,knownExpressionIds,expressionImages);d.pass=d.pass??false;d.autoAudio=d.autoAudio??true;d.daily=d.daily??{};d.turtle=d.turtle??{food:0,fed:0};if(d.session){d.session.origin=d.session.origin??'home';d.session.undo=d.session.undo??null;if(!d.session.access){d.session.access=d.session.mode==='normal'?'free':'pass';if(d.session.access==='free'){const day=d.session.referenceDate;d.daily[day]={...d.daily[day],freeSessionId:d.session.id};}}}d.studyQuota=NubigoTravel.quota(d);d.leafLedger=NubigoMissions.rewards(d);for(const q of d.session?.quiz?.questions||[]){if(q.answer!==null&&d.learning[q.id]&&d.learning[q.id].quizCorrect===undefined)d.learning[q.id].quizCorrect=q.answer===q.id;}state=d;}else state=emptyState();readFailure=false;return true;}catch{state=emptyState();readFailure=true;return false;}}

function save(next,retry,{allowReadReset=false}={}){if(readFailure&&!allowReadReset){showDialog({kind:'read'});return false;}if(!writerReady||syncNeedsReload)return syncBlocked();try{if(localStorage.getItem(KEY)!==storageSnapshot){markExternalChange();return syncBlocked();}validateSavedState(next,knownExpressionIds,expressionImages);const raw=JSON.stringify(NubigoMissions.storageRecord(next));localStorage.setItem(KEY,raw);storageSnapshot=raw;state=next;readFailure=false;syncChannel?.postMessage({type:'saved'});return true;}catch{showDialog({kind:'write',title:"Your choice wasn't saved.",text:'Try again to continue.',retry});return false;}}
function transact(fn,retry){const next=structuredClone(state);fn(next);return save(next,retry);}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2600);}
function candidates(mode='normal',bundleId=null){if(mode==='normal'&&bundleId){const b=bundleById(bundleId);if(!b)return [];const list=b.expressions.map(byId).filter(Boolean);return (state.pass?[...list.filter(c=>!hasLearned(c.id)),...list.filter(c=>hasLearned(c.id))]:list.filter(c=>!hasLearned(c.id))).slice(0,10);}const today=dateKey();const due=cards.filter(c=>state.learning[c.id]?.dueDate<=today).sort((a,b)=>state.learning[a.id].dueDate.localeCompare(state.learning[b.id].dueDate)||a.id.localeCompare(b.id));if(mode==='review_due')return due.slice(0,10);if(mode==='review_difficult')return cards.filter(c=>state.learning[c.id]?.lastRating==='learn').sort((a,b)=>state.learning[a.id].lastRatedAt.localeCompare(state.learning[b.id].lastRatedAt)).slice(0,10);const unseen=cards.filter(c=>!hasLearned(c.id)&&(state.pass||bundles.some(b=>NubigoTravel.basicPack(b.id)&&b.expressions.includes(c.id))));if(!state.pass)return unseen.slice(0,10);const first=[...due,...unseen];return [...first,...cards.filter(c=>!first.some(f=>f.id===c.id)).sort((a,b)=>(state.learning[a.id]?.lastRatedAt||'').localeCompare(state.learning[b.id]?.lastRatedAt||''))].slice(0,10);}
const dayInfo=()=>({...state.daily[dateKey()],foodGranted:!!NubigoMissions.rewards(state)[NubigoTravel.koreaDay()]});
const freeUsed=()=>!!NubigoTravel.quota(state).used[NubigoTravel.koreaDay()];
let settingsOrigin='home';
let passOrigin='home',feeding=false,feedingFrom=null,growthAnimationFrame=null,feedingTimer=null,feedingStarted=0,lastActivity=0,lastTick=performance.now(),lastWall=Date.now();
function openPass(origin=screen){passOrigin=origin;goto('pass');}
function changePass(active){const managing=screen==='pass';if(transact(s=>s.pass=active,()=>changePass(active))){lastActivity=0;goto(managing?'pass':active?passOrigin:'settings');toast(active?'Turtle Pass preview active. No payment.':'Preview ended. Your turtle is saved.');}}
function grantFood(s,date){const session=s.session;if(session?.status!=='completed'||session.leafRewardSettled||!session.queue.length||(session.quizRequired?!session.quiz?.completed||!session.quiz.questions.length:!session.queue.every(q=>q.status==='rated')))return false;session.leafRewardSettled=true;return NubigoMissions.awardLeaf(s,session.id);}
function recordActivity(){if(writerReady&&!syncNeedsReload&&isLearningScreen()&&state.pass&&!modal&&!photoError&&!document.hidden&&!busy){lastActivity=performance.now();updateDailyProgress();}}
function persistTime(next,earned){if(save(next,()=>persistTime(next,earned))){updateDailyProgress();if(earned)toast('Your daily long leaf is saved. Feed whenever you like.');}}
function refreshBrowseScreen(){if(modal||busy||!['home','review','turtle','packs','bundle','result','daily-practice','travel-plan'].includes(screen))return;if(screen==='packs'){const allowance=app.querySelector('.pack-allowance'),all=app.querySelector('.all-signs-option');if(allowance)allowance.textContent=packAllowanceText();if(all)all.outerHTML=allSignsOption();return;}const top=app.querySelector('.scroll')?.scrollTop||0;render();app.querySelector('.scroll')?.scrollTo(0,top);}
function tickLearning(){const now=Date.now();if(NubigoTravel.koreaDay(new Date(lastWall))!==NubigoTravel.koreaDay(new Date(now)))refreshBrowseScreen();lastWall=now;lastTick=performance.now();}
function clockText(ms){const sec=Math.floor(Math.max(0,ms)/1000);return `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;}
function durationText(ms){const seconds=Math.ceil(ms/1000),minutes=Math.floor(seconds/60),rest=seconds%60;return [minutes?`${minutes} min`:'',rest?`${rest} sec`:''].filter(Boolean).join(' ')||'0 sec';}
function dueReminder(count){return count===1?'Bring this sign back to mind.':'Bring these signs back to mind.';}
function dailyProgress(compact=false){if(!state.pass||compact)return '';return `<section class="daily-leaf" aria-label="Today’s leaf"><span>${icon('leaf')} ${dayInfo().foodGranted?'Today’s leaf earned':'Today’s leaf'}</span><strong>${dayInfo().foodGranted?'✓':'Complete a session'}</strong></section>`;}
function updateDailyProgress(){}

const storyMilestones=[{at:1,title:'Our first long leaf',text:'One small leaf. One tiny stretch. Thanks for helping me reach a little higher.'},{at:5,title:'A little closer',text:'I can peek a little higher now. Maybe I will see the world like a giraffe one day.'},{at:10,title:'A taller dream',text:'Ten leaves, and my dream feels a little closer. Let’s discover more signs together.'}];
function storiesCrossed(from,to){const items=storyMilestones.filter(m=>from<m.at&&to>=m.at);for(let level=Math.floor(from/30)+2;level<=Math.floor(to/30)+1;level++)items.push({at:(level-1)*30,title:`Level ${level}!`,text:'A longer neck, the same little turtle. Our next adventure is waiting.'});return items;}
const packCategories=[['all','All'],['travel','Travel'],['food','Food'],['daily','Daily life'],['shopping','Shopping'],['sightseeing','Sightseeing']];
const packGroups=Object.fromEntries(bundles.map(b=>[b.id,b.category]));
function categoryChips(){return `<div class="pack-categories" role="group" aria-label="Pack categories">${packCategories.map(([id,label])=>`<button data-action="pack-category" data-category="${id}" aria-pressed="${packCategory===id}">${label}</button>`).join('')}</div>`;}
function searchPacks(){
 const terms=packSearch.normalize('NFC').toLocaleLowerCase('en-US').trim().split(/\s+/).filter(Boolean);
 return bundles.filter(b=>{if(packCategory!=='all'&&(packGroups[b.id]||'daily')!==packCategory)return false;const text=[NubigoI18n.t(b.title),b.title,b.subtitle,NubigoI18n.t(b.subtitle),b.goal,NubigoI18n.t(b.goal),...b.expressions.flatMap(id=>{const c=byId(id);return [c.korean,c.english,NubigoI18n.t(c.english)];})].join(' ').normalize('NFC').toLocaleLowerCase('en-US');return terms.every(term=>text.includes(term));});
}
function bundleTiles(){
 if(screen==='home')return `<section class="learning-packs home-suggestions" aria-label="Suggested learning packs"><div class="pack-list-heading"><h3 class="section-title">Suggested packs</h3><button class="text-button" data-action="packs" data-reset-search="true" aria-label="View all ${bundles.length} learning packs">View all ${bundles.length} ${icon('chevron')}</button></div></section>`;
 const searching=screen==='packs',list=searching?searchPacks():bundles;
 return `<section class="learning-packs"><div class="pack-list-heading"><div class="section-title">Learning packs<small>REAL SIGNS · REAL SITUATIONS</small></div>${searching?'':`<button class="text-button" data-action="packs" data-reset-search="true" aria-label="View all ${bundles.length} learning packs">View all ${bundles.length} ${icon('chevron')}</button>`}</div>${searching?'':'<p class="packs-intro">Pick a situation you want to feel ready for.</p>'}${list.map(b=>{const seen=b.expressions.filter(id=>hasLearned(id)).length;return `<button class="bundle-tile ${b.color}" data-action="open-bundle" data-bundle="${b.id}"><img src="${pack.photos[b.cover].data}" alt=""><span><strong>${esc(b.title)}</strong><em>${b.expressions.length} signs</em><small>${NubigoTravel.basicPack(b.id)?'Basic pack':'Turtle Pass'}</small>${seen===b.expressions.length?'<small class="pack-complete" aria-label="All signs explored">✓</small>':''}</span>${icon('chevron')}</button>`;}).join('')}${list.length?'':`<div class="empty pack-search-empty"><h3>No matching packs.</h3><p>Try another search or category.</p>${btn('Show all packs','reset-pack-filters','secondary')}</div>`}</section>`;
}
function packSearchSummary(){const n=searchPacks().length;return `${n} ${n===1?'pack':'packs'}${packSearch.trim()?' found':' to explore'}`;}
function packSearchField(){return `<div class="pack-search"><div class="pack-search-label"><label for="pack-search">Search packs</label><button class="text-button pack-search-done" data-action="finish-pack-search">Done</button></div><div class="pack-search-input"><input id="pack-search" type="search" enterkeyhint="search" value="${esc(packSearch)}" placeholder="Try airport, coffee or 커피" autocomplete="off" spellcheck="false" aria-controls="pack-results"><button class="icon-button" data-action="clear-pack-search" aria-label="Clear search" ${packSearch?'':'hidden'}>${icon('close')}</button></div><p id="pack-search-status" class="pack-search-status" role="status" aria-live="polite" aria-atomic="true">${packSearchSummary()}</p></div>`;}
function updatePackSearch(value){
 packSearch=value;
 const results=app.querySelector('#pack-results');if(!results)return;
 results.innerHTML=bundleTiles();
 app.querySelector('#pack-search-status').textContent=packSearchSummary();
 const input=app.querySelector('#pack-search');if(input.value!==value)input.value=value;
 app.querySelector('.pack-search [data-action="clear-pack-search"]').hidden=!value;
 const allSigns=app.querySelector('.all-signs-option');if(allSigns)allSigns.hidden=!!value.trim();
 syncPackSearchMode();app.querySelector('.packs-page .scroll')?.scrollTo(0,0);
}
function setPackCategory(id){if(!packCategories.some(([key])=>key===id))return;packCategory=id;app.querySelectorAll('[data-action="pack-category"]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.category===id)));updatePackSearch(packSearch);}
function clearPackSearch(){updatePackSearch('');app.querySelector('#pack-search')?.focus({preventScroll:true});}

function syncPackSearchMode(){
 const page=app.querySelector('.packs-page');if(!page)return;
 const editing=!!document.activeElement?.closest('.pack-search');
 page.classList.toggle('searching',editing||!!packSearch.trim());page.classList.toggle('search-editing',editing);
}
function finishPackSearch(){const input=app.querySelector('#pack-search');input?.blur();if(document.activeElement?.closest('.pack-search'))document.activeElement.blur();syncPackSearchMode();}
function packAllowanceText(){return state.pass?'Turtle Pass preview: all packs and review. No payment.':freeUsed()?'Today’s free session is used. Your next session opens at midnight in Korea.':'Free: one basic-pack session per Korean calendar day. Browsing is always free.';}
function allSignsOption(){return `<div class="all-signs-option" ${packSearch.trim()?'hidden':''}><strong>Looking for something else?</strong><p>Browse the wider collection, including everyday services.</p>${!state.pass&&freeUsed()?'':candidates().length?btn('Explore all signs','start','secondary'):'<p>No new signs are available in this sample.</p>'}</div>`;}

function choosePacks(){if(!state.onboardingDone){if(!transact(s=>s.onboardingDone=true,choosePacks))return;}goto('packs');}
function sessionWords(session=state.session){return (session?.queue||[]).filter(q=>q.status==='rated'&&byId(q.id)).map(q=>({...byId(q.id),rating:q.rating,dueDate:q.dueDate||state.learning[q.id]?.dueDate}));}
function sessionRecap(session=state.session,compact=false){const words=sessionWords(session);if(!words.length)return '';return `<section class="session-recap ${compact?'compact-recap':''}"><div class="section-title">${compact?'Today’s signs':'Signs you explored'}<small>${words.length} SELF-RATED</small></div>${compact?`<div class="word-chips">${words.map(c=>`<span lang="ko">${esc(c.korean)}</span>`).join('')}</div>`:`<div class="recap-list">${words.map(c=>`<div class="recap-row"><strong lang="ko">${esc(c.korean)}</strong><div class="recap-status"><span class="recap-rating ${c.rating==='learn'?'revisit':'familiar'}">${c.rating==='learn'?'Learn again':'Marked familiar'}</span>${c.dueDate?`<small class="review-date">Next review: <time datetime="${esc(c.dueDate)}">${esc(dateLabel(c.dueDate))}</time></small>`:''}</div></div>`).join('')}</div><p class="recap-note">Your choices, not a test score.</p>`}</section>`;}
function homeFocus(){const s=state.session,st=stats(),unseen=bundles.find(b=>b.expressions.some(id=>!state.learning[id])),available=candidates().length>0,todayCompleted=s?.status==='completed'&&s.referenceDate===dateKey();if(s?.status==='active'){const title=bundleById(s.bundleId)?.title||'Your saved session',locked=false;return `<section class="feature resume home-focus" data-home-focus="resume"><h3>${esc(title)}</h3>${btn(locked?'Continue with Turtle Pass':'Continue session '+icon('arrow'),'resume')}</section>`;}if(s?.status==='completed'&&unavailableCount())return `<section class="feature home-focus" data-home-focus="retry-photos"><p class="eyebrow">YOUR SESSION IS STILL HERE</p><h3>Try those photos again.</h3><p>${nSigns(unavailableCount())} could not be loaded. Retry only those signs; your saved choices stay.</p>${btn('Retry unavailable photos','retry-unavailable')}<small>Same session. No extra daily session used.</small></section>`;if(!state.pass&&freeUsed()){return `<section class="free-limit home-focus" data-home-focus="free-done"><span class="pill">FREE · TODAY’S SESSION USED</span><h3>${todayCompleted&&st.rated?'A little more familiar.':'Today’s session is saved.'}</h3><p>${unseen||available?'Your next free session is available tomorrow. You can look at the packs now.':'You’ve seen the available sample signs. More new content is needed for another free session.'}</p>${todayCompleted?sessionRecap(s,true):''}${btn(unseen?'Preview your next pack':'Browse learning packs','packs','secondary')}<button class="text-button" data-action="pass">Explore Turtle Pass ${icon('chevron')}</button></section>`;}if(state.pass&&state.turtle.food>0){return `<section class="feature home-focus feed-focus" data-home-focus="feed"><div class="feature-decoration">${buddy()}</div><p class="eyebrow">A LITTLE GROWTH IS WAITING</p><h3>${state.turtle.food} long ${state.turtle.food===1?'leaf':'leaves'} saved.</h3><p>Give your turtle a little stretch, or keep your leaves for later.</p>${btn('Visit & feed your turtle','turtle')}<button class="text-button" data-action="packs">Choose your next pack ${icon('chevron')}</button></section>`;}return `<section class="feature home-focus" data-home-focus="${state.pass?'next-pack':unseen||available?'choose-pack':'content-done'}"><div class="feature-decoration">${buddy()}</div><p class="eyebrow">${Object.keys(state.learning).length?'YOUR NEXT LITTLE DISCOVERY':'START WITH YOUR SITUATION'}</p><h3>${unseen||available||state.pass?'What would you like to read?':'You’ve seen the sample signs.'}</h3><p>${state.pass?'Choose a situation to explore or practice.':unseen||available?'Pick the signs you need for your free daily session.':'Browse what you’ve explored. Review is available with Turtle Pass.'}</p>${btn(state.pass?'Choose your next pack':unseen?'Choose a learning pack':'Browse learning packs','packs')}</section>`;}

function suggestedBundle(){return bundleById(planRecommendations()[0]?.id)||null;}
function mainFeedReady(){return false;}
function studyEntry(){if(missionActive())return missionContinue();const session=state.session;if(quizPending())return `<section class="feature resume home-focus"><h3>Finish your quiz</h3>${btn('Continue quiz '+icon('arrow'),'quiz-resume')}</section>`;
 if(session?.status==='active')return `<section class="feature resume home-focus"><h3>${esc(bundleById(session.bundleId)?.title||'Your saved session')}</h3>${btn('Continue session '+icon('arrow'),'resume')}</section>`;
 if(session?.status==='completed'&&unavailableCount())return `<section class="feature resume home-focus"><h3>Finish your session</h3>${btn('Retry photos '+icon('arrow'),'retry-unavailable')}</section>`;
 if(mainFeedReady())return `<section class="feature home-focus"><h3>A little growth awaits</h3>${btn('Feed your turtle '+icon('leaf'),'feed','primary',feeding?'disabled':'')}</section>`;
 const recommendation=planRecommendations()[0],bundle=bundleById(recommendation?.id);if(!bundle)return `<section class="study-ready">${!state.pass&&freeUsed()?'<strong>See you tomorrow</strong>':''}${btn('Learned signs','reference','secondary')}${btn('View plan','travel-plan','secondary')}</section>`;
 const usedFree=!state.pass&&freeUsed();return `<section class="feature resume home-focus home-recommendation" data-home-focus="recommendation"><p class="recommendation-label">${state.travel?'Recommended for your trip':'Recommended next'}</p><div class="home-study-heading"><h3>${esc(bundle.title)}</h3><button class="text-button" data-action="packs" data-reset-search="true" aria-label="Change learning pack">Change</button></div><p class="recommendation-reason">${recommendation.reason}</p><p class="recommendation-description">${esc(bundle.subtitle)}</p>${usedFree?`<p class="recommendation-limit">Your next free session is available tomorrow.</p>${btn('Preview your next pack','open-bundle','secondary',`data-bundle="${bundle.id}"`)}`:btn('Start session '+icon('arrow'),'start-suggested','primary',`data-bundle="${bundle.id}"`)}</section>`;
}
let calendarMonth=NubigoTravel.koreaDay().slice(0,7),stampAnimationDate=null;
function completedSessionDate(s){
 const session=s.session;if(session?.quizRequired)return session.studyCompletedDate||null;if(!session||!session.queue.length||!session.queue.every(q=>q.status==='rated'))return null;
 if(session.studyCompletedDate)return session.studyCompletedDate;
 const events=session.queue.map((q,i)=>s.events.filter(e=>e.sessionId===session.id&&e.position===i&&!e.reverted&&e.expressionId===q.id&&e.ratingDate).at(-1));
 return events.every(Boolean)?events.map(e=>e.ratingDate).sort().at(-1):null;
}
function preserveStudyDay(s){const date=completedSessionDate(s);if(date){(s.daily[date]||(s.daily[date]={})).studyCompleted=true;s.session.studyCompletedDate=date;}}
function shellStamp(){return `<svg class="shell-stamp" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8 3 4 10 4 20c0 6 5 9 12 9s12-3 12-9C28 10 24 3 16 3Z" fill="currentColor"/><path d="m16 9 6 5-2 8h-8l-2-8 6-5Zm0-6v6M4 15l6-1m12 0 6 1M7 26l5-4m8 0 5 4" fill="none" stroke="var(--brand-soft)" stroke-width="1.6" stroke-linejoin="round"/></svg>`;}
function plannedArrival(){return state.travel?.status==='planned'&&NubigoTravel.validDate(state.travel.arrivalDate)?state.travel.arrivalDate:null;}
function calendarLastMonth(){return [NubigoTravel.koreaDay().slice(0,7),plannedArrival()?.slice(0,7)||''].sort().at(-1);}
function tripCountdown(){
 const days=NubigoTravel.preparation(state.travel).days,label=days===0?'D-Day':`D${days>0?'-':'+'}${Math.abs(days)}`;
 return `<span class="trip-countdown" aria-hidden="true"><svg class="trip-countdown-shell" viewBox="0 0 88 66"><path d="M44 4C24 4 9 21 7 44c-1 13 13 18 37 18s38-5 37-18C79 21 64 4 44 4Z" fill="#c8e9a4" stroke="#4d7037" stroke-width="2.5"/><path d="m44 4 0 10m-23-2 9 10m37-10-9 10M8 38l13 2m59-2-13 2M19 58l9-10m41 10-9-10M44 51v11" fill="none" stroke="#79a451" stroke-width="2" stroke-linecap="round"/></svg><span class="trip-countdown-value ${label.length>6?'long-countdown':''}" translate="no">${label}</span></span>`;
}
function studyCalendar(){
 const today=NubigoTravel.koreaDay(),arrival=plannedArrival(),month=calendarMonth,[y,m]=month.split('-').map(Number),first=new Date(Date.UTC(y,m-1,1)),count=new Date(Date.UTC(y,m,0)).getUTCDate(),days=new Set(Object.keys(state.daily).filter(d=>state.daily[d].studyCompleted));
 const legacy=completedSessionDate(state);if(legacy)days.add(legacy);
 const locale=NubigoI18n.getLocale(),title=first.toLocaleDateString(locale,{month:'long',year:'numeric',timeZone:'UTC'}),dates=Array.from({length:count},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
 const arrivalLabel=arrival?new Date(arrival+'T12:00:00Z').toLocaleDateString(locale,{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}):'',tripDays=arrival?NubigoTravel.preparation(state.travel).days:null;
 return `<div class="study-calendar" aria-label="Study calendar"><div class="calendar-heading"><strong class="calendar-month-title" tabindex="-1" translate="no">${title}</strong><div>${month!==today.slice(0,7)?'<button class="text-button calendar-return" data-action="calendar-today">Today</button>':''}<button class="icon-button" data-action="calendar-prev" aria-label="Previous month" ${calendarMonth<='1000-01'?'disabled':''}>${icon('left')}</button><button class="icon-button" data-action="calendar-next" aria-label="Next month" ${calendarMonth>=calendarLastMonth()?'disabled':''}>${icon('arrow')}</button></div></div>${arrival?`<button class="calendar-arrival-summary" data-action="calendar-arrival" aria-label="${esc(NubigoI18n.t(travelStatusCopy())+' · '+NubigoI18n.t('Show arrival month')+' · '+arrivalLabel)}">${tripCountdown()}<span class="calendar-arrival-copy"><strong>Arrival in Korea</strong><time datetime="${arrival}" translate="no">${esc(arrivalLabel)}</time>${tripDays<0?`<small>${travelStatusCopy()}</small>`:''}</span>${icon('chevron')}</button>`:''}<div id="study-calendar-grid" class="calendar-grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span class="calendar-weekday">${d}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(first.getUTCDay())}${dates.map(date=>{const done=days.has(date),trip=date===arrival,label=[date,trip?NubigoI18n.t('Arrival in Korea'):'',done?NubigoI18n.t('Session completed'):''].filter(Boolean).join(' · ');return `<div class="calendar-day ${date===today?'is-today':''} ${done?'is-complete':''} ${trip?'is-arrival':''} ${done&&date===stampAnimationDate?'stamp-new':''}" data-date="${date}" ${trip?'tabindex="-1"':''} aria-label="${esc(label)}" ${date===today?'aria-current="date"':''}><span>${Number(date.slice(8))}</span><span class="calendar-day-marks">${done?shellStamp():''}${trip?`<span class="arrival-marker" aria-hidden="true">${icon('plane')}</span>`:''}</span></div>`;}).join('')}</div></div>`;
}
function showCalendarMonth(month,focusAction){const scroll=app.querySelector('.home-overview')?.scrollTop||0;calendarMonth=month;stampAnimationDate=null;render();app.querySelector('.home-overview')?.scrollTo(0,scroll);const target=focusAction==='calendar-arrival'?app.querySelector('.calendar-day.is-arrival'):focusAction==='calendar-today'?app.querySelector('.calendar-month-title'):app.querySelector(`[data-action="${focusAction}"]`);target?.scrollIntoView({block:'nearest',behavior:'auto'});target?.focus({preventScroll:true});}
function moveCalendar(delta){const [y,m]=calendarMonth.split('-').map(Number),index=y*12+m-1+delta;if(index<12000||index>119999)return;const next=Math.floor(index/12)+'-'+String(index%12+1).padStart(2,'0');if(next>calendarLastMonth())return;showCalendarMonth(next,`calendar-${delta<0?'prev':'next'}`);}
function turtleEgg(animated=false){return `<svg class="turtle-egg ${animated?'hatch-egg':''}" viewBox="0 0 160 190" aria-hidden="true"><ellipse class="egg-shadow" cx="80" cy="178" rx="47" ry="8" fill="#192e16" opacity=".1"/><g class="egg-shell"><path class="egg-bottom" d="M25 110 42 101 59 116 77 103 96 117 115 101 136 111C143 149 121 174 80 174S18 149 25 110Z" fill="#fff8e6" stroke="#33432a" stroke-width="5" stroke-linejoin="round"/><g class="egg-top"><path d="M25 110C28 57 51 16 80 16s53 41 56 95l-21-10-19 16-19-14-18 13-17-15-17 9Z" fill="#fff8e6"/><path d="M25 110C28 57 51 16 80 16s53 41 56 95" fill="none" stroke="#33432a" stroke-width="5"/><ellipse cx="57" cy="67" rx="9" ry="13" fill="#d7e9b5" transform="rotate(20 57 67)"/><ellipse cx="99" cy="89" rx="12" ry="8" fill="#d7e9b5"/><ellipse cx="91" cy="44" rx="6" ry="8" fill="#d7e9b5"/></g><path class="egg-crack" d="m25 110 17-9 17 15 18-13 19 14 19-16 21 10m-59-8 4-18-9-11 7-17" fill="none" stroke="#33432a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;}
function hatchScene(){return `<div class="hatch-scene" role="img" aria-label="A speckled egg cracks open and a baby turtle emerges"><span class="hatch-glow"></span><div class="hatch-baby">${buddy()}</div>${turtleEgg(true)}<span class="hatch-spark spark-one">✦</span><span class="hatch-spark spark-two">✦</span></div>`;}
let homePanel=0,homeDeckCleanup=()=>{};
function homeDeck(){
 const labels=['Calendar','Travel readiness','Connected journey'];
 const panels=[turtleHome(),readinessSection(),journeyEntry()];
 return `<section class="home-deck"><div class="home-deck-tabs" role="tablist" aria-label="Home overview">${labels.map((label,i)=>`<button type="button" role="tab" id="home-tab-${i}" aria-controls="home-panel-${i}" aria-selected="${i===homePanel}" tabindex="${i===homePanel?0:-1}" data-home-panel="${i}" aria-label="${label}"><span aria-hidden="true" class="home-deck-dot"></span></button>`).join('')}</div><div class="home-deck-track">${panels.map((html,i)=>`<div class="home-deck-panel" id="home-panel-${i}" role="tabpanel" aria-labelledby="home-tab-${i}">${html}</div>`).join('')}</div></section>`;
}
function wireHomeDeck(){
 homeDeckCleanup();homeDeckCleanup=()=>{};
 const track=app.querySelector('.home-deck-track');if(!track)return;
 const overview=track.closest('.home-overview'),panels=[...track.children],tabs=[...app.querySelectorAll('[data-home-panel]')];let frame=0,resizeTimer=0,resizing=false;
 // Fractional layout widths must not accumulate into a visible neighboring-card sliver.
 const panelLeft=i=>panels[i].getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
 const update=()=>{
  tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===homePanel));tab.tabIndex=i===homePanel?0:-1;panels[i].inert=i!==homePanel;});
  const offset=track.getBoundingClientRect().top-overview.getBoundingClientRect().top+overview.scrollTop;
  const available=overview.clientHeight-offset-parseFloat(getComputedStyle(overview).paddingBottom||0);
  track.style.height=Math.ceil(Math.max(panels[homePanel].getBoundingClientRect().height,available))+'px';
 };
 const settleResize=()=>{resizing=true;clearTimeout(resizeTimer);track.scrollLeft=panelLeft(homePanel);resizeTimer=setTimeout(()=>{track.scrollLeft=panelLeft(homePanel);resizing=false;update();},180);};
 const select=i=>{homePanel=i;track.scrollTo({left:panelLeft(i),behavior:'instant'});update();};
 tabs.forEach((tab,i)=>{tab.onclick=()=>select(i);tab.onkeydown=e=>{let next;if(e.key==='ArrowRight')next=(i+1)%3;else if(e.key==='ArrowLeft')next=(i+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;else return;e.preventDefault();select(next);tabs[next].focus({preventScroll:true});};});
 track.addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const newWidth=track.getBoundingClientRect().width;if(newWidth!==width){width=newWidth;settleResize();update();return;}if(resizing)return;homePanel=panels.reduce((best,p,i)=>Math.abs(panelLeft(i)-track.scrollLeft)<Math.abs(panelLeft(best)-track.scrollLeft)?i:best,0);update();});},{passive:true});
 let width=track.getBoundingClientRect().width;
 const observer=new ResizeObserver(()=>{const nextWidth=track.getBoundingClientRect().width;if(nextWidth!==width){width=nextWidth;settleResize();}update();});
 panels.forEach(p=>observer.observe(p));observer.observe(track);observer.observe(overview);select(homePanel);
 homeDeckCleanup=()=>{observer.disconnect();cancelAnimationFrame(frame);clearTimeout(resizeTimer);};
}
function turtleHome(){const fed=state.turtle.fed,food=state.turtle.food;
 return `<section class="turtle-home-card">${studyCalendar()}${state.pass?`<div class="calendar-turtle-row"><button class="calendar-turtle" data-action="turtle-zoom" aria-label="Open turtle growth details">${fed?buddy():turtleEgg()}<span><strong>${fed?`Level ${1+Math.floor(fed/30)}`:"Ready to hatch"}</strong><small>${fed?`${fed%30} / 30 ${icon('leaf')}`:"First leaf → hatch"}</small></span>${icon('zoom')}</button><div class="calendar-feed"><span>${icon('leaf')} ${food}</span>${food&&!mainFeedReady()?btn('Feed','feed','secondary',feeding?'disabled':''):''}</div></div>`:`<button class="turtle-pass-entry" data-action="pass">${buddy()}<span><strong>Grow your turtle</strong><small>Turtle Pass</small></span>${icon('chevron')}</button>`}</section>`;
}
function homeReviewEntry(){const n=cards.filter(c=>state.learning[c.id]&&(state.learning[c.id].dueDate<=dateKey()||state.learning[c.id].lastRating==='learn')).length+missionMistakes(latestMissionResult()).length;if(!n)return '';return `<button class="home-review-entry" data-action="review">${icon('review')}<strong>Review · ${n}</strong>${state.pass?'':'<small>Turtle Pass</small>'}${icon('chevron')}</button>`;}
function packEntry(){if(state.session?.status!=='active'&&!unavailableCount()&&!mainFeedReady()&&(state.pass||!freeUsed()))return '';return `<button class="pack-entry" data-action="packs" data-reset-search="true"><span class="tile-icon">${icon('book')}</span><strong>Learning packs</strong>${icon('chevron')}</button>`;}

function passExamples(){return `<section class="pass-examples"><h3>Practice for real situations</h3>${bundles.map(b=>`<button data-action="open-bundle" data-bundle="${b.id}" class="pass-example"><img src="${pack.photos[b.cover].data}" alt=""><span>${esc(b.title)}<small>${b.expressions.map(id=>byId(id).korean).join(' · ')}</small></span>${icon('chevron')}</button>`).join('')}</section>`;}
// Persist once, then play a purely visual close-up. Closing it never rolls back food.
const growthMotion={lead:90,duration:520,settle:110};
function finishFeeding(){
 clearTimeout(feedingTimer);feedingTimer=null;
 if(growthAnimationFrame!==null){cancelAnimationFrame(growthAnimationFrame);growthAnimationFrame=null;}
 document.querySelectorAll('#app .growth-art,#overlay-root .reward-art .growth-art').forEach(art=>{
  if(art.closest('.turtle-page,.reward-art')){applyGrowthFrame(art,state.turtle.fed);delete art.closest('.growing-turtle').dataset.growing;}
 });
 feeding=false;feedingFrom=null;
 app.querySelectorAll('[data-action="feed"],[data-action="feed-all"]').forEach(n=>n.disabled=!state.turtle.food);
 const status=overlays.querySelector('[data-growth-status]');if(status)status.textContent=modal?.kind==='hatch'?'Your turtle has hatched.':'Your turtle has grown.';
 const reward=overlays.querySelector('.reward-art');if(reward)reward.dataset.feeding='false';
}
function feed(all=false){
 if(!state.pass){openPass('turtle');return;}
 if(feeding||state.turtle.food<=0)return;
 const amount=all?state.turtle.food:1,from=state.turtle.fed;
 if(!transact(s=>{s.turtle.food-=amount;s.turtle.fed+=amount;if(coachActive&&s.coachProgress&&s.coachProgress.reward===1)s.coachProgress.reward=2;},()=>feed(all)))return;
 const to=state.turtle.fed,rewards=storiesCrossed(from,to),scrollTop=app.querySelector('.scroll')?.scrollTop||0;
 feeding=true;feedingFrom=from;feedingStarted=performance.now();
 render();app.querySelector('.scroll')?.scrollTo(0,scrollTop);
 showDialog({kind:from===0?'hatch':'growth-reward',from,to,rewards,origin:screen});
 returnFocus=app.querySelector(`[data-action="${all?'feed-all':'feed'}"]`)||app.querySelector('[data-action="feed"]')||app.querySelector('[data-feed-status]');
 feedingTimer=setTimeout(finishFeeding,matchMedia('(prefers-reduced-motion: reduce)').matches?550:from===0?2600:growthMotion.lead+growthMotion.duration+growthMotion.settle);
}

function foodDemo(){closeDialog();if(!state.pass){openPass();return;}if(transact(s=>{NubigoMissions.awardLeaf(s,'demo:'+NubigoTravel.koreaDay());},foodDemo)){goto('home');toast('Demo: today’s leaf collected.');}}
function lockCard(title,text,origin){return `<div class="pass-lock">${buddy()}<span class="pill">Turtle Pass · 거북패스</span><h2>${title}</h2><p>${text}</p>${btn('Explore Turtle Pass','pass')}<p class="footer-note">Free: one daily session. Pass: more practice & growth.</p></div>`;}
let growthDrawingId=0;
// Split around the neck only: the arm and shell above the join stay with the body.
// Match the first 60 leaves, then ease visual length so the face remains readable.
const growthExtension=fed=>fed<=60?fed*20:1200+600*Math.log1p((fed-60)/30);
// Keep the original face and collar. Rebuild the whole neck between their natural contours.
const turtleHeadClip='M0 0H1246V596H686L686 600L486 620L473 610L452 600L430 596H0Z';
const turtleBodyCut='M0 0H1246V596H686L687 600L695 620L707 640L722 660L742 680L767 700L755 720H525L508 700L514 680L509 660L501 640L486 620L473 610L452 600L430 596H0Z';
function neckGeometry(extension){
 // Short independent handles at the chin and collar prevent the middle from developing an S-shaped kink.
 const leftSpan=100+extension,rightSpan=120+extension;
 const lh=Math.min(leftSpan*.28,150),rh=Math.min(rightSpan*.28,150);
 const left=[[508,616],[509.5+lh*.5,620+lh],[545-lh*.25,720+extension-lh],[545,722+extension]];
 const right=[[666.5,596],[667+rh*.38,600+rh],[743-rh*.13,720+extension-rh],[743,722+extension]];
 const n=v=>Number(v.toFixed(3)),xy=p=>`${n(p[0])} ${n(p[1])}`;
 const forward=p=>`M${xy(p[0])} C${xy(p[1])} ${xy(p[2])} ${xy(p[3])}`;
 const reverse=p=>`C${xy(p[2])} ${xy(p[1])} ${xy(p[0])}`;
 const ribbon=(curve,topWidth,bottomWidth,side)=>{
  const offset=sign=>curve.map(([x,y],i)=>[x+sign*(topWidth+(bottomWidth-topWidth)*i/3)/2,y]);
  const outer=offset(side),inner=offset(-side);
  return `${forward(outer)} L${xy(inner[3])} ${reverse(inner)}Z`;
 };
 return {leftCurve:ribbon(left,40,25,-1),rightCurve:ribbon(right,35,23,1),fill:`${forward(left)} L${xy(right[3])} ${reverse(right)}Z`};
}

function growthTurtle(fed=state.turtle.fed,preview=false){
 const steps=Math.min(fed,30),size=(1+steps*29/30)/30*100,width=1246,height=1262,extension=growthExtension(fed),viewMax=Math.max(30,fed),id=`growth-${++growthDrawingId}`,neck=neckGeometry(extension);
 const drawing=`<svg class="growth-art" viewBox="0 0 ${width} ${height+extension}" data-extension="${extension}" aria-hidden="true"><defs><clipPath id="${id}-head"><path d="${turtleHeadClip}"/></clipPath><mask id="${id}-body" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}" style="mask-type:luminance"><rect width="${width}" height="${height}" fill="white"/><path d="${turtleBodyCut}" fill="black"/><g data-body-neck-mask transform="translate(0 ${-extension})" fill="black"><path data-mask-neck-fill d="${neck.fill}"/><path data-mask-neck-left d="${neck.leftCurve}"/><path data-mask-neck-right d="${neck.rightCurve}"/></g></mask><linearGradient id="${id}-skin" gradientUnits="userSpaceOnUse" x1="535" y1="0" x2="685" y2="0"><stop stop-color="#fcf5e4"/><stop offset="1" stop-color="#fdf5e4"/></linearGradient></defs><g data-turtle-neck><path data-neck-fill d="${neck.fill}" fill="url(#${id}-skin)"/><path data-neck-left d="${neck.leftCurve}" fill="#2d3422"/><path data-neck-right d="${neck.rightCurve}" fill="#2d3422"/></g><g data-turtle-body transform="translate(0 ${extension})"><image href="${MASCOT}" width="${width}" height="${height}" mask="url(#${id}-body)"/></g><g data-turtle-head><image href="${MASCOT}" width="${width}" height="${height}" clip-path="url(#${id}-head)"/></g></svg>`;
 return `<div class="growth-stage" data-view-max="${viewMax}"><div class="growing-turtle ${feeding?'fed':''}" style="--size:${size}%;--preview-size:${80+steps*2.5}px;aspect-ratio:${width}/${height+extension}" aria-label="Turtle growth: ${fed} centimetres">${drawing}</div><span class="stage-caption">${fed} cm grown · 0–${viewMax} cm view</span></div>`;
}

function applyGrowthFrame(art,fed){
 const extension=growthExtension(fed),neck=neckGeometry(extension),turtle=art.closest('.growing-turtle');
 art.setAttribute('viewBox',`0 0 1246 ${1262+extension}`);
 art.dataset.extension=String(extension);
 art.querySelector('[data-turtle-body]').setAttribute('transform',`translate(0 ${extension})`);
 art.querySelector('[data-turtle-neck]').removeAttribute('visibility');
 art.querySelector('[data-body-neck-mask]').setAttribute('transform',`translate(0 ${-extension})`);
 for(const [part,value] of [['fill',neck.fill],['left',neck.leftCurve],['right',neck.rightCurve]]){
  art.querySelector(`[data-neck-${part}]`).setAttribute('d',value);
  art.querySelector(`[data-mask-neck-${part}]`).setAttribute('d',value);
 }
 turtle.style.aspectRatio=`1246 / ${1262+extension}`;
 turtle.style.setProperty('--size',`${(1+Math.min(fed,30)*29/30)/30*100}%`);
}
function animateTurtleGrowth(){
 if(growthAnimationFrame!==null){cancelAnimationFrame(growthAnimationFrame);growthAnimationFrame=null;}
 if(!feeding||feedingFrom===null)return;
 const arts=[...document.querySelectorAll('#app .turtle-page .growth-art,#overlay-root .reward-art .growth-art')];
 if(!arts.length)return;
 const from=feedingFrom,to=state.turtle.fed;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){arts.forEach(art=>applyGrowthFrame(art,to));return;}
 arts.forEach(art=>art.closest('.growing-turtle').dataset.growing='true');
 const frame=()=>{
  const t=Math.max(0,Math.min(1,(performance.now()-feedingStarted-growthMotion.lead)/growthMotion.duration));
  const ease=t*t*(3-2*t);
  arts.filter(art=>art.isConnected).forEach(art=>applyGrowthFrame(art,from+(to-from)*ease));
  if(t<1&&feeding)growthAnimationFrame=requestAnimationFrame(frame);
  else{arts.forEach(art=>delete art.closest('.growing-turtle').dataset.growing);growthAnimationFrame=null;}
 };
 frame();
}

function counts(){return {due:cards.filter(c=>state.learning[c.id]?.dueDate<=dateKey()).length,difficult:cards.filter(c=>state.learning[c.id]?.lastRating==='learn').length};}
function nextDue(){return cards.map(c=>state.learning[c.id]?.dueDate).filter(Boolean).sort()[0];}
function stats(s=state.session){if(!s)return {rated:0,learn:0,know:0,skipped:0,pending:0};return {rated:s.queue.filter(q=>q.status==='rated').length,learn:s.queue.filter(q=>q.status==='rated'&&q.rating==='learn').length,know:s.queue.filter(q=>q.status==='rated'&&q.rating==='know').length,skipped:s.queue.filter(q=>q.status==='skipped').length,pending:s.queue.filter(q=>q.status==='pending').length};}
function cardImage(card,imageId){
 if(!card)return null;const variant=card.variants?.find(v=>v.imageId===imageId);
 return variant?{...card,...variant,photo:pack.photos[variant.photoIndex].data}:card;
}
function pendingCard(id,imageId){return {id,status:'pending',...(imageId?{imageId}:{})};}
function newQueueCard(card){
 if(!state.pass||!state.learning[card.id]||!card.variants?.length)return pendingCard(card.id);
 const images=[card.imageId,...card.variants.map(v=>v.imageId)],last=state.learning[card.id].lastImageId||card.imageId,index=images.indexOf(last);
 return pendingCard(card.id,images[(Math.max(0,index)+1)%images.length]);
}
function current(){
 if(screen==='practice')return cards[0];
 const item=screen==='recall'?state.session?.queue.find(q=>q.id===recall?.ids[recall.index]):state.session?.queue[state.session.cursor];
 return cardImage(byId(item?.id),item?.imageId);
}
function stopAudio(){
 // Invalidate callbacks before cancel(), which may synchronously emit an error.
 audioRequest++;voiceWaitCancel?.();audioLoading=false;audioId=null;
 if(recordedAudio){recordedAudio.onplaying=recordedAudio.onended=recordedAudio.onerror=null;recordedAudio.pause();recordedAudio.removeAttribute('src');recordedAudio.load();recordedAudio=null;}
 const native=nativeAudioRequest;nativeAudioRequest=null;
 if(native)native.plugin.stop({requestId:native.id}).catch(()=>{});
 try{window.speechSynthesis?.cancel();}catch{}
 updateAudio();
}
function updateAudio(){
 const b=app.querySelector('[data-action="audio"]');
 if(b){b.innerHTML=icon(audioId||audioLoading?'stop':'play');b.classList.toggle('playing',!!audioId);b.setAttribute('aria-label',audioLoading?'Cancel audio preparation':audioId?'Stop pronunciation':'Play pronunciation');b.setAttribute('aria-busy',String(audioLoading));}
 const status=app.querySelector('[data-audio-status]');
 if(status){status.hidden=!audioLoading&&!audioError;status.classList.toggle('error-inline',!!audioError);status.textContent=audioLoading?'Preparing Korean audio…':audioError?(audioErrorMessage||'Korean audio is unavailable. Try again, or keep learning with the written meaning.'):'';}
 const setup=app.querySelector('[data-audio-setup]');if(setup)setup.hidden=!audioError||!audioNeedsSetup;
}
function koreanVoice(synth){try{return synth.getVoices().find(v=>/^ko(?:[-_]|$)/i.test(v.lang))||null;}catch{return null;}}
function waitForKoreanVoice(synth){
 const voice=koreanVoice(synth);if(voice)return Promise.resolve(voice);
 return new Promise(resolve=>{
  let timer;
  const finish=voice=>{clearTimeout(timer);synth.removeEventListener?.('voiceschanged',check);voiceWaitCancel=null;resolve(voice);};
  const check=()=>{const voice=koreanVoice(synth);if(voice)finish(voice);};
  voiceWaitCancel=()=>finish(null);
  synth.addEventListener?.('voiceschanged',check);timer=setTimeout(()=>finish(koreanVoice(synth)),1800);check();
 });
}
async function speakNative(plugin,card,request){
 const id=crypto.randomUUID?.()||`${Date.now()}-${request}`;
 nativeAudioRequest={id,sequence:request,cardId:card.id,plugin};
 try{
  if(!nativeAudioListener)nativeAudioListener=Promise.resolve(plugin.addListener('started',event=>{
   const active=nativeAudioRequest;
   if(!active||event.requestId!==active.id||active.sequence!==audioRequest)return;
   audioLoading=false;audioId=active.cardId;updateAudio();
  })).catch(error=>{nativeAudioListener=null;throw error;});
  await nativeAudioListener;
  if(request!==audioRequest)return;
  await plugin.speak({text:card.korean,requestId:id});
  if(request!==audioRequest)return;
  nativeAudioRequest=null;audioLoading=false;audioId=null;updateAudio();
 }catch(error){
  if(request!==audioRequest)return;
  nativeAudioRequest=null;audioLoading=false;audioId=null;audioError=true;
  audioNeedsSetup=error?.code==='AUDIO_SETUP_REQUIRED';
  audioErrorMessage=audioNeedsSetup?'Install or enable a Korean voice in your phone’s text-to-speech settings.':'Korean audio could not play. Try again, or keep learning with the written meaning.';
  updateAudio();
 }
}
async function openAudioSettings(){
 stopAudio();
 try{await nativeAudio()?.openSettings();}
 catch{audioError=true;audioErrorMessage='Open your phone settings and look for Text-to-speech to set up Korean audio.';updateAudio();}
}

async function speakRecorded(card,request){
 const player=new Audio(card.audio.data);recordedAudio=player;
 const active=()=>request===audioRequest&&recordedAudio===player;
 const finish=(failed=false)=>{if(!active())return;player.onplaying=player.onended=player.onerror=null;player.pause();recordedAudio=null;audioLoading=false;audioId=null;audioError=failed;if(failed)audioErrorMessage='Recorded pronunciation could not play. Try again.';updateAudio();};
 player.onplaying=()=>{if(!active())return;audioLoading=false;audioId=card.id;updateAudio();};
 player.onended=()=>finish();player.onerror=()=>finish(true);
 try{await player.play();}catch{finish(true);}
}
async function speak(){
 const card=current();if(!card||!revealed||modal||!['study','practice','recall'].includes(screen))return;
 if(audioId||audioLoading){stopAudio();return;}
 const request=++audioRequest,synth=window.speechSynthesis;
 audioError=false;audioNeedsSetup=false;audioErrorMessage='';audioLoading=true;updateAudio();
 if(card.audio?.provider==='typecast'&&card.audio.data){await speakRecorded(card,request);return;}
 const native=nativeAudio();if(native){await speakNative(native,card,request);return;}
 const fail=()=>{if(request!==audioRequest)return;audioLoading=false;audioId=null;audioError=true;updateAudio();};
 if(!synth||!window.SpeechSynthesisUtterance){audioErrorMessage='Korean audio is not supported in this browser. Keep learning with the written meaning, or use the Android app.';fail();return;}
 const voice=await waitForKoreanVoice(synth);if(request!==audioRequest)return;
 audioLoading=false;if(!voice){fail();return;}
 try{
  const u=new SpeechSynthesisUtterance(card.korean);u.lang='ko-KR';u.voice=voice;u.rate=.8;audioId=card.id;updateAudio();
  u.onend=()=>{if(request!==audioRequest)return;audioId=null;updateAudio();};
  u.onerror=e=>{if(request!==audioRequest)return;if(e.error!=='interrupted'&&e.error!=='canceled')fail();else{audioId=null;updateAudio();}};
  synth.speak(u);
 }catch{fail();}
}
function goto(next,{historyEntry=true,restoreScroll=false}={}){if(next==='result'&&quizPending())next='quiz';if(next==='quiz'&&!quizPending())next='home';if(next==='turtle')next='home';if(busy)return;if(next==='settings'&&['home','review','turtle'].includes(screen))settingsOrigin=screen;if(feeding&&next!==screen){finishFeeding();if(['growth-reward','hatch'].includes(modal?.kind))closeDialog();}if(readFailure&&!['settings','credits'].includes(next)){showDialog({kind:'read'});return;}stopAudio();if(screen==='packs'&&next!=='packs')finishPackSearch();const restorePackList=screen==='bundle'&&next==='packs'&&bundleFromPacks,restoreHomePacks=screen==='bundle'&&next==='home'&&bundleFromHome;if(screen!==next&&Object.hasOwn(tabScroll,screen))tabScroll[screen]=app.querySelector('.scroll')?.scrollTop||0;if(screen==='packs')packListScroll=app.querySelector('.scroll')?.scrollTop||0;if(screen==='result'&&next!=='study'&&state.session?.status==='completed'&&state.session.undo){if(!transact(s=>s.session.undo=null,()=>goto(next,{historyEntry,restoreScroll})))return;}screen=next;revealed=false;autoPlayed=false;audioError=false;photoError=false;selectedIssue='';if(historyEntry)history.pushState({screen},'',location.href);render();app.querySelector('.scroll')?.scrollTo(0,restorePackList?packListScroll:restoreHomePacks?(tabScroll.home||0):restoreScroll?(tabScroll[next]||0):0);if(restorePackList||restoreHomePacks)app.querySelector(`[data-bundle="${selectedBundle}"]`)?.focus({preventScroll:true});}
function openTab(next,el){
 const isTab=el?.classList.contains('tab');if(isTab&&screen===next)return;
 goto(next,{restoreScroll:isTab});
 if(isTab)app.querySelector(`.tab[data-action="${next}"]`)?.focus({preventScroll:true});
}
function toggleAutoAudio(){
 if(transact(s=>s.autoAudio=!s.autoAudio,toggleAutoAudio)){
  const control=app.querySelector('[data-action="toggle-audio"]');
  control?.classList.toggle('on',state.autoAudio);control?.setAttribute('aria-checked',String(state.autoAudio));
 }
}
function selectIssue(value){
 const options=[...app.querySelectorAll('[data-action="select-issue"]')];
 if(!options.some(n=>n.dataset.value===value))return;
 selectedIssue=value;
 options.forEach(n=>{const selected=n.dataset.value===value;n.classList.toggle('selected',selected);n.setAttribute('aria-checked',String(selected));n.tabIndex=selected?0:-1;});
 const copy=app.querySelector('[data-action="copy"]');if(copy)copy.disabled=false;
}
function start(mode='normal',origin='home',replace=false,bundleId=null){if(busy)return;if(missionActive()){goto('mission');return;}if(quizPending()){openQuiz();return;}if(!(mode==='normal'?canStartPack(bundleId||'airport'):NubigoTravel.access({operation:'review',entitlement:previewEntitlement()}))){if(state.session?.status==='active'&&!replace){resume();return;}openPass(origin);return;}if(state.session?.status==='active'&&!replace){showDialog({kind:'replace',mode,origin,bundleId});return;}const list=candidates(mode,bundleId);if(!list.length){closeDialog();toast('No signs are available for this session.');render();return;}const next=structuredClone(state);preserveStudyDay(next);next.onboardingDone=true;next.session={quizRequired:true,id:crypto.randomUUID?.()||String(Date.now()),contentVersion:pack.version,mode,origin,bundleId,referenceDate:dateKey(),access:state.pass?'pass':'free',queue:list.map(newQueueCard),cursor:0,status:'active',undo:null};if(!state.pass){next.studyQuota=NubigoTravel.quota(next);next.studyQuota.used[NubigoTravel.koreaDay()]=next.session.id;const d=next.daily[dateKey()]||(next.daily[dateKey()]={});d.freeSessionId=next.session.id;}if(!save(next,()=>start(mode,origin,replace,bundleId))){modal.title="Couldn't start a session.";renderDialog();return;}closeDialog();photoOverview=false;photoKey=null;goto('study');}
function retryUnavailable(){if(busy||state.session?.status!=='completed'||!unavailableCount())return;if(transact(s=>{s.session.queue=s.session.queue.map(q=>retryable(q)?pendingCard(q.id,q.imageId):q);s.session.undo=null;finishPosition(s);},retryUnavailable)){photoError=false;photoOverview=false;photoKey=null;goto('study');toast('Retrying unavailable photos in the same session.');}}
function resume(){if(quizPending()){openQuiz();return;}if(state.session?.status==='active'){goto('study');}}
function finishPosition(s){const next=s.session.queue.findIndex(q=>q.status==='pending');if(next<0){s.session.status='completed';s.session.cursor=s.session.queue.length;if(s.session.quizRequired){prepareQuiz(s);s.session.undo=null;return;}if(s.session.queue.length&&s.session.queue.every(q=>q.status==='rated')){const date=s.session.studyCompletedDate||dateKey();s.session.studyCompletedDate=date;(s.daily[date]||(s.daily[date]={})).studyCompleted=true;}grantFood(s,dateKey());}else{s.session.cursor=next;s.session.status='active';}}
function knownAdvanceDate(previous){if(previous?.lastKnownAdvanceDate)return previous.lastKnownAdvanceDate;if(previous?.lastRating==='know'&&previous.lastRatedAt){const d=new Date(previous.lastRatedAt);if(!Number.isNaN(d.getTime()))return dateKey(d);}return null;}

function quizPending(s=state){return !!(s.session?.quizRequired&&s.session.status==='completed'&&s.session.quiz?.questions.length&&!s.session.quiz.completed);}
function prepareQuiz(s){
 const old=s.session.quiz?.questions||[];
 const questions=s.session.queue.filter(q=>q.status==='rated').map(q=>{
  const saved=old.find(v=>v.id===q.id);if(saved)return saved;
  const correct=byId(q.id),seen=new Set([correct.english]);
  const distractors=cards.filter(c=>{if(c.id===q.id||seen.has(c.english))return false;seen.add(c.english);return true;}).sort(()=>0.5-Math.random()).slice(0,2);
  const options=[correct.id,...distractors.map(c=>c.id)];for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
  return {id:q.id,options,answer:null};
 });
 s.session.quiz={questions,index:Math.max(0,questions.findIndex(q=>q.answer===null)),completed:false};
}
let quizPhotoFull=false;
function openQuiz(){if(!quizPending())return;quizPhotoFull=false;goto('quiz');}
function quizMistakes(){return state.session?.quiz?.completed?state.session.quiz.questions.filter(q=>q.answer!==q.id):[];}
function retryQuiz(){
 if(!quizMistakes().length)return;
 if(!state.pass){openPass('result');return;}
 if(transact(s=>{const q=s.session.quiz;
  s.session.quiz={questions:q.questions.filter(v=>v.answer!==v.id).map(v=>({...v,options:[...v.options].sort(()=>Math.random()-.5),answer:null})),index:0,completed:false,retry:true,originalScore:q.originalScore||{correct:quizCorrectCount(q),total:q.questions.length}};
 },retryQuiz)){quizPhotoFull=false;goto('quiz');}
}
function retryQuizEntry(){
 const q=state.session?.quiz;if(!q?.completed)return '';
 return `<section class="quiz-retry-summary">${q.retry?`<p>First attempt: ${q.originalScore.correct} / ${q.originalScore.total}</p><p>Retry: ${quizCorrectCount(q)} / ${q.questions.length}</p>`:''}${quizMistakes().length?`<button class="btn secondary" data-action="quiz-retry">Retry missed signs (${quizMistakes().length})</button>${state.pass?'':'<small>Turtle Pass</small>'}`:q.retry?'<p>All missed signs corrected.</p>':''}</section>`;
}
function quizCorrectCount(quiz){
 return quiz.questions.filter(question=>question.answer===question.id).length;
}
function answerQuiz(choice){
 if(screen!=='quiz'||!quizPending()||modal)return;

 const q=state.session.quiz.questions[state.session.quiz.index];if(q.answer!==null||!q.options.includes(choice))return;
 if(transact(s=>{
  const item=s.session.quiz.questions[s.session.quiz.index];item.answer=choice;
  if(s.learning[item.id])s.learning[item.id].quizCorrect=choice===item.id;
  if(choice!==item.id){const entry=s.learning[item.id];if(entry){entry.lastRating='learn';entry.knownStreak=0;entry.dueDate=plusDays(dateKey(),1);}const queued=s.session.queue.find(v=>v.id===item.id);queued.rating='learn';queued.dueDate=entry?.dueDate||plusDays(dateKey(),1);}
 },()=>answerQuiz(choice))){
  render();
  if(choice===q.id){
   const quiz=state.session.quiz;
   const correct=quizCorrectCount(quiz);
   animateTurtleStep(correct-1,correct,quiz.questions.length);
  }
  app.querySelector('[data-action="quiz-next"]')?.focus({preventScroll:true});}
}
function nextQuiz(){
 if(screen!=='quiz'||!quizPending()||modal)return;

 const quiz=state.session.quiz;if(quiz.questions[quiz.index].answer===null)return;
 if(!transact(s=>{const q=s.session.quiz;
  if(q.index<q.questions.length-1){q.index++;return;}
  q.completed=true;if(q.retry)return;const day=s.session.studyCompletedDate||dateKey();s.session.studyCompletedDate=day;(s.daily[day]||(s.daily[day]={})).studyCompleted=true;grantFood(s,dateKey());
 },nextQuiz))return;
 quizPhotoFull=false;
 if(state.session.quiz.completed){stampAnimationDate=state.session.studyCompletedDate;calendarMonth=stampAnimationDate.slice(0,7);goto('result');}else{render();app.querySelector('.quiz-question')?.focus({preventScroll:true});}
}
function quizPhoto(card){
 const photo=pack.photos[card.photoIndex];
 const focusBox=signPhotoBox(card.target,photo),fullBox=signPhotoBox(card.target,photo,true);
 return `<svg class="quiz-photo" id="quiz-picture" role="img" aria-label="Sign photo" data-focus-box="${focusBox}" data-full-box="${fullBox}" viewBox="${quizPhotoFull?fullBox:focusBox}"><image href="${card.photo}" width="${photo.width}" height="${photo.height}"/></svg>
 <button class="text-button quiz-photo-control" data-action="quiz-photo" aria-controls="quiz-picture">${icon('zoom')}<span>${quizPhotoFull?'Focus on sign':'Full photo'}</span></button>`;
}
function toggleQuizPhoto(button){
 const photo=app.querySelector('#quiz-picture');
 if(!photo)return;
 quizPhotoFull=!quizPhotoFull;
 photo.setAttribute('viewBox',quizPhotoFull?photo.dataset.fullBox:photo.dataset.focusBox);
 button.querySelector('span').textContent=NubigoI18n.t(quizPhotoFull?'Focus on sign':'Full photo');
}
function quizPage(){
 const quiz=state.session?.quiz;if(!quizPending())return '';const q=quiz.questions[quiz.index],c=cardImage(byId(q.id),state.session.queue.find(v=>v.id===q.id)?.imageId),answered=q.answer!==null;
 return `<section class="page quiz-page">${top(quiz.retry?'Retry missed signs':'Quick check','home','', 'Save and return home')}${turtlePath(quizCorrectCount(quiz),quiz.questions.length,quiz.index+1)}<div class="scroll">${quizPhoto(c)}<h2 class="quiz-question" tabindex="-1" lang="ko">${esc(c.korean)}</h2><p class="muted">What does this sign mean?</p><div class="quiz-options">${q.options.map(id=>`<button class="btn secondary ${answered&&id===q.id?'quiz-correct':''} ${answered&&id===q.answer&&id!==q.id?'quiz-wrong':''}" data-action="quiz-answer" data-choice="${id}" ${answered?'disabled':''}>${esc(byId(id).english)}${answered&&id===q.id?' ✓':''}</button>`).join('')}</div>${answered?`<div class="quiz-feedback" role="status"><strong>${q.answer===q.id?'Correct':'Answer: '+esc(c.english)}</strong><p>${esc(c.context)}</p></div>`:''}</div><div class="bottom-cta">${answered?btn(quiz.index===quiz.questions.length-1?(quiz.retry?'Finish retry':'Complete session'):'Next '+icon('arrow'),'quiz-next'):'<p class="footer-note">Choose one answer.</p>'}</div></section>`;
}

function ratingSchedule(previous,rating,ratingDate){const advanced=knownAdvanceDate(previous),repeat=advanced===ratingDate,streak=rating==='learn'?0:(previous?.knownStreak||0)+(repeat?0:1),interval=rating==='learn'||streak===0?1:streak===1?3:streak===2?7:14;return {knownStreak:streak,dueDate:rating==='know'&&repeat&&previous?.dueDate?previous.dueDate:plusDays(ratingDate,interval),lastKnownAdvanceDate:rating==='know'&&!repeat?ratingDate:advanced};}
function focusLearningStep(){const target=screen==='practice'&&practiced?app.querySelector('[data-action="choose-packs"]'):app.querySelector('.meaning-handle, .session-result h2');if(target){if(target.tagName==='H2')target.tabIndex=-1;target.focus({preventScroll:true});}}
async function rate(rating){if(busy||photoError)return;const keepFocus=app.contains(document.activeElement),epoch=writeEpoch;if(screen==='practice'){if(practiced)return;stopAudio();practiced=true;revealed=false;render();if(keepFocus)focusLearningStep();return;}if(screen!=='study'||state.session?.status!=='active')return;if(!writerReady||syncNeedsReload){syncBlocked();return;}busy=true;stopAudio();const card=current(), i=state.session.cursor, node=app.querySelector('.sign-card');app.querySelectorAll('button').forEach(b=>b.disabled=true);if(node){node.style.transition='transform .2s ease, opacity .2s ease';node.style.transform=`translateX(${rating==='learn'?'-':'+'}420px) rotate(${rating==='learn'?'-':'+'}12deg)`;node.style.opacity='0';}await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?0:200));if(epoch!==writeEpoch||!writerReady){busy=false;render();return;}const firstStudy=!Object.values(state.daily).some(d=>d.studyCompleted);const next=structuredClone(state), previous=next.learning[card.id]||null,ratedAt=new Date(),ratingDate=dateKey(ratedAt),schedule=ratingSchedule(previous,rating,ratingDate),dueDate=schedule.dueDate;const eventId=crypto.randomUUID?.()||`${Date.now()}-${i}`;next.learning[card.id]={...(previous?.quizCorrect!==undefined?{quizCorrect:previous.quizCorrect}:{}),lastRating:rating,...schedule,lastRatedAt:ratedAt.toISOString(),lastImageId:card.imageId};next.events.push({id:eventId,sessionId:next.session.id,position:i,expressionId:card.id,rating,ratedAt:ratedAt.toISOString(),ratingDate,reverted:false});next.session.undo={id:card.id,previous,index:i,eventId};next.session.queue[i]={id:card.id,status:'rated',rating,dueDate,...(next.session.queue[i].imageId?{imageId:next.session.queue[i].imageId}:{})};if(coachActive&&next.coachProgress)next.coachProgress.learn=3;finishPosition(next);busy=false;if(save(next,()=>rate(rating))){if(next.session.studyCompletedDate===ratingDate){if(firstStudy)toast(state.pass?'Session complete. Shell stamped — your first leaf is ready.':'Session complete. Your calendar has its first shell.');stampAnimationDate=ratingDate;calendarMonth=ratingDate.slice(0,7);}revealed=false;autoPlayed=false;audioError=false;screen=state.session.status==='completed'?(quizPending()?'quiz':'result'):'study';render();if(keepFocus)focusLearningStep();}else render();}
function undo(){if(busy||!state.session?.undo)return;stopAudio();const retry=()=>undo();const ok=transact(s=>{const u=s.session.undo;if(u.previous)s.learning[u.id]=u.previous;else delete s.learning[u.id];s.events.find(e=>e.id===u.eventId).reverted=true;s.session.queue[u.index]=pendingCard(u.id,s.session.queue[u.index].imageId);s.session.cursor=u.index;s.session.status='active';s.session.undo=null;},retry);if(ok){revealed=false;autoPlayed=false;screen='study';render();toast('Last choice undone.');}}
function skip(){if(busy||screen!=='study'||!photoError||state.session?.status!=='active')return;stopAudio();if(transact(s=>{s.session.queue[s.session.cursor].status='skipped';s.session.queue[s.session.cursor].skipReason='photo_error';finishPosition(s);},skip)){photoError=false;revealed=false;autoPlayed=false;screen=state.session.status==='completed'?(quizPending()?'quiz':'result'):'study';render();toast('Sign skipped. Your learning progress is unchanged.');}}
function reveal(open){if(busy||open===revealed)return;const toggleFocused=document.activeElement?.matches('[data-action="toggle-meaning"]'),keepFocus=!!document.activeElement?.closest('#learning-deck');const previous=app.querySelector('.meaning-sheet');const from=previous?getComputedStyle(previous).transform:null;if(!open)stopAudio();revealed=open;if(open&&screen==='recall'&&recall&&!photoError)recall.checked=true;render();const sheet=app.querySelector('.meaning-sheet');if(sheet&&from){sheet.style.transition='none';sheet.style.transform=from;sheet.getBoundingClientRect();sheet.style.transition='';sheet.style.transform='';}if(open&&state.autoAudio&&!autoPlayed){autoPlayed=true;speak();}if(toggleFocused)app.querySelector('[data-action="toggle-meaning"]')?.focus({preventScroll:true});else if(keepFocus)app.querySelector('.meaning-handle')?.focus({preventScroll:true});}
function btn(label,action,cls='primary',extra=''){return `<button class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;}
function ib(name,action,label,extra=''){return `<button class="icon-button" data-action="${action}" aria-label="${label}" ${extra}>${icon(name)}</button>`;}
function top(title,back='home',right='',backLabel='Back'){return `<header class="topbar">${ib('left',back,backLabel)}<strong>${title}</strong>${right||'<span style="width:48px"></span>'}</header>`;}
function tabHeader(title){return `<header class="topbar tab-topbar"><div class="tab-heading"><img class="tab-app-logo" src="__APP_LOGO__" alt="nubigo"><strong class="home-title">${title}</strong></div><div class="home-header-actions"><button type="button" class="pill plan-badge" data-action="pass" aria-label="View Turtle Pass plans">${state.pass?'Turtle Pass':'Free'}</button>${ib('settings','settings','Settings')}</div></header>`;}
function tabs(active){return `<nav class="tabbar" aria-label="Main navigation">${[['home','leaf','Turtle'],['review','review','Review']].map(([id,ic,label])=>`<button class="tab ${active===id?'active':''}" data-action="${id}" aria-current="${active===id?'page':'false'}">${icon(ic)}${label}</button>`).join('')}</nav>`;}
function photoCard(c){if(photoError)return `<div class="sign-card"><div class="photo-error">${icon('city')}<p>Photo unavailable.</p>${btn('Retry','retry-photo','white')}${screen==='recall'||screen==='practice'?'':btn('Skip sign','skip','secondary')}</div></div>`;return `<div class="sign-card" id="swipe-card" role="group" aria-label="${screen==='recall'?'Recall this sign. Think of the meaning, then swipe up to check.':'Sign photo. Swipe up for meaning, left to learn again, or right if you know it.'}"><div class="image-frame"><div class="photo-scene"><img src="${c.photo}" alt="${esc(c.alt)}" draggable="false"></div><div class="target-box" style="display:none" data-target="${c.target.join(',')}"></div></div><button class="photo-view-toggle" data-action="photo-view" aria-label="Show full photo" aria-pressed="false">${icon('zoom')}<span>Full photo</span></button>${screen==='recall'?'':'<div class="swipe-tag left">← Learn again</div><div class="swipe-tag right">Know it →</div>'}</div>`;}
function meaning(c){return `<section class="meaning" aria-label="Sign meaning"><div class="meaning-top"><span class="korean" lang="ko">${esc(c.korean)}</span><button class="icon-button audio ${audioId?'playing':''}" data-action="audio" aria-label="${audioId?'Stop pronunciation':'Play pronunciation'}">${icon(audioId?'stop':'play')}</button></div><p class="audio-status" data-audio-status role="status" aria-live="polite" hidden></p><button class="text-button audio-setup" data-audio-setup data-action="audio-settings" hidden>Set up Korean audio ${icon('chevron')}</button><div class="english">${esc(c.english)}</div><p>${esc(c.context)}</p></section>`;}
function learningCard(c){if(photoError)return photoCard(c);return `<div class="learning-deck" id="learning-deck">${photoCard(c)}<div class="meaning-sheet ${revealed?'open':''}"><div class="meaning-handle" tabindex="0" role="slider" aria-orientation="vertical" aria-label="Meaning panel. Swipe up to open, down to close, or use arrow keys." aria-valuemin="0" aria-valuemax="1" aria-valuenow="${revealed?1:0}" aria-valuetext="${revealed?'Expanded':'Collapsed'}" aria-controls="meaning-content"><span class="grabber" aria-hidden="true"></span></div><div id="meaning-content" tabindex="${revealed?0:-1}" ${revealed?'':'inert aria-hidden="true"'}>${meaning(c)}</div></div></div>`;}
function meaningControls(report=false){return `<div class="learning-tools">${photoError?'':`<button class="btn secondary meaning-toggle" data-action="toggle-meaning" aria-expanded="${revealed}" aria-controls="meaning-content">${icon('chevron')}<span>${revealed?'Hide meaning':'Show meaning'}</span></button>`}${report?ib('flag','issue','Report content issue'):''}</div>`;}
function ratings(disabled=false){return `<div class="rating-buttons">${btn(icon('left')+'Learn again','learn','learn',disabled?'disabled':'')}${btn('Know it'+icon('arrow'),'know','know',disabled?'disabled':'')}</div>`;}
function savedSessionStrip(){
 const s=state.session;if(s?.status!=='active')return '';
 const title=bundleById(s.bundleId)?.title||'Your saved session';
 return `<button class="continue-strip saved-session-strip" data-action="resume">${icon('undo')}<span><strong>${esc(title)}</strong><small>${stats(s).pending} remaining · Continue your saved session</small></span>${icon('chevron')}</button>`;
}
let reviewChoice='review_due';
function compactReview(){const c=counts();if(!c.due&&!c.difficult)return `<section class="page compact-review">${top('Review','home')}<div class="scroll">${missionReviewEntry()}${reviewEmpty()}</div><div class="bottom-cta review-back">${btn('Back','home','secondary')}</div></section>`;
 if(reviewChoice==='review_due'&&!c.due)reviewChoice='review_difficult';if(reviewChoice==='review_difficult'&&!c.difficult)reviewChoice='review_due';
 const list=candidates(reviewChoice),total=reviewChoice==='review_due'?c.due:c.difficult;
 return `<section class="page compact-review">${top('Review','home')}<div class="scroll"><button class="text-button" data-action="reference">Learned signs ${icon('chevron')}</button>${missionReviewEntry()}<div class="review-summary"><h2>${nSigns(total)} to revisit</h2>${c.due&&c.difficult?`<div class="review-options" role="group" aria-label="Review type"><button data-action="review-mode" data-mode="review_due" aria-pressed="${reviewChoice==='review_due'}">Due now · ${c.due}</button><button data-action="review-mode" data-mode="review_difficult" aria-pressed="${reviewChoice==='review_difficult'}">Learn again · ${c.difficult}</button></div>`:`<p>${c.due?'Due now':'Marked “Learn again”'}</p>`}</div><div class="review-preview">${list.map(card=>`<div class="review-preview-row"><img src="${pack.photos[card.photoIndex].data}" alt="" loading="lazy"><strong lang="ko">${esc(card.korean)}</strong></div>`).join('')}</div>${total>list.length?`<p class="footer-note">${list.length} signs in this session</p>`:''}</div><div class="bottom-cta review-actions">${btn('Review '+nSigns(list.length)+' '+icon('arrow'),reviewChoice==='review_due'?'due':'difficult')}<button class="text-button" data-action="home">Back</button></div></section>`;
}
function reviewEmpty(){
 const due=nextDue();
 return `<section class="empty review-empty"><span class="review-empty-icon" aria-hidden="true">${icon('review')}</span><h3>${due?'All caught up for now.':'Your review starts here.'}</h3><p>${due?'The signs you’ve explored will return when it’s time for another look.':'Start learning to build your review list.'}</p>${due?`<div class="next-review-date"><span>Next scheduled review</span><strong>${esc(dateLabel(due))}</strong></div>`:''}${savedSessionStrip()}${btn('Explore learning packs '+icon('arrow'),'packs',state.session?.status==='active'?'secondary':'primary')}<small>Browsing does not start or replace a session.</small></section>`;
}
function resultNextAction(){
 if(unavailableCount())return {action:'retry-unavailable',label:'Retry unavailable photos',title:'Your session is still here',text:'Retry only photos that did not load. Your saved choices and daily allowance stay.'};
 if(!state.pass)return null;
 if(state.turtle.food>0)return {action:'turtle',label:'Visit & feed your turtle',title:'A little growth is waiting',text:`You have ${state.turtle.food} long ${state.turtle.food===1?'leaf':'leaves'} saved. Feed your turtle whenever you like.`};
 return {action:'packs',label:'Choose your next pack',title:'Keep exploring',text:dayInfo().foodGranted?'You’ve earned today’s leaf. Keep practicing at your own pace.':'Complete a session to earn today’s leaf.'};
}

function suggestedPracticePack(){
 const unseen=b=>b.expressions.filter(id=>!state.learning[id]).length;
 const available=bundles.filter(b=>candidates('normal',b.id).length);
 const other=available.filter(b=>b.id!==state.session?.bundleId);
 return [...(other.length?other:available)].sort((a,b)=>unseen(b)-unseen(a))[0]||null;
}
function dailyPracticeAction(){
 const s=state.session;
 if(s?.status==='active')return {action:'resume',title:bundleById(s.bundleId)?.title||'Your saved session',text:`${stats().pending} signs remaining. Continue from the same place.`,label:'Continue saved session'};
 if(unavailableCount())return {action:'retry-unavailable',title:'Finish those unavailable photos',text:'Retry only the photos that did not load. Your saved choices stay.',label:'Retry unavailable photos'};
 if(dayInfo().foodGranted&&state.turtle.food>0)return {action:'turtle',title:'A little growth is waiting',text:`You have ${state.turtle.food} long ${state.turtle.food===1?'leaf':'leaves'} saved. Feed now, or keep them for later.`,label:'Visit your turtle'};
 const due=counts().due;
 if(due)return {action:'due',title:'Bring a few signs back to mind',text:`${nSigns(Math.min(due,10))} ready for scheduled review.`,label:'Review '+nSigns(Math.min(due,10))};
 const b=suggestedPracticePack();
 if(b){const fresh=b.expressions.filter(id=>!state.learning[id]).length;return {action:'practice-bundle',bundleId:b.id,title:b.title,text:`${nSigns(candidates('normal',b.id).length)} · ${fresh} new. ${b.goal}`,label:'Preview this pack'};}
 return {action:'packs',title:'Choose what you want to read',text:'Explore the packs at your own pace.',label:'Browse learning packs'};
}
function practiceBackTarget(){return practiceOrigin==='result'&&state.session?.status!=='completed'?'home':practiceOrigin;}
function openDailyPractice(){
 if(!state.pass){openPass(screen);return;}
 practiceOrigin=['home','result','turtle','review'].includes(screen)?screen:'home';goto('daily-practice');
}
function recallChoices(){return state.session?.status==='completed'?sessionWords().sort((a,b)=>(a.rating==='learn'?0:1)-(b.rating==='learn'?0:1)).slice(0,2).map(c=>c.id):[];}
function beginRecall(){
 if(busy)return;if(!state.pass){openPass('result');return;}
 const ids=recallChoices();if(!ids.length){toast('No explored signs are available to recall.');return;}
 recall={sessionId:state.session.id,ids,index:0,checked:false,checkedCount:0,skipped:0,done:false};lastActivity=0;photoOverview=false;photoKey=null;goto('recall');
}
function nextRecall(){
 if(busy||screen!=='recall'||!state.pass||!recall||(!recall.checked&&!photoError))return;
 stopAudio();if(photoError)recall.skipped++;else recall.checkedCount++;
 if(recall.index+1===recall.ids.length){recall.done=true;goto('result');return;}
 recall.index++;recall.checked=false;revealed=false;photoError=false;audioError=false;autoPlayed=false;photoKey=null;render();
 app.querySelector('.meaning-handle')?.focus({preventScroll:true});
}
function recallOffer(){if(state.session?.quizRequired)return '';
 const ids=recallChoices();if(!state.pass||!ids.length)return '';
 const done=recall?.sessionId===state.session.id&&recall.done;
 return `<section class="recall-offer"><span class="pill">OPTIONAL · TURTLE PASS</span><h3>${done?'A moment to remember.':'What do you remember?'}</h3><p>${done?`${recall.checkedCount} of ${recall.ids.length} meanings checked${recall.skipped?` · ${recall.skipped} ${recall.skipped===1?'photo':'photos'} unavailable`:''}. This is a self-check, not a test score.`:'Try recalling the meaning of up to two signs before looking. Your choices and review dates stay the same.'}</p>${btn(done?'Try recall again':'Recall '+nSigns(ids.length),'begin-recall','secondary')}</section>`;
}
// Travel-plan browsing never starts a session or consumes the daily allowance.
let missionPhotoFull=false,missionPhotoFailed=false,missionPhotoReady=false,selectedMissionId=null,missionCategory='all',missionOutlineOrigin='travel-plan';
const missionActive=()=>state.missionSession?.status==='active';
const missionDefinition=()=>pack.missionCatalog.missions.find(m=>m.published&&m.id===selectedMissionId)||pack.missionCatalog.missions.find(m=>m.published);
const missionLearned=id=>Object.values(state.missionResults||{}).some(r=>r.snapshot.steps.some(s=>s.expressionId===id));
function missionContinue(){return missionActive()?`<section class="feature resume home-focus"><h3 translate="no">${missionText(state.missionSession.snapshot.title)}</h3>${btn('Continue mission '+icon('arrow'),'mission-resume')}</section>`:'';}
function latestMissionResult(){return Object.values(state.missionResults||{}).sort((a,b)=>b.completedAt.localeCompare(a.completedAt))[0];}
function missionMistakes(r){return r?r.snapshot.steps.filter((s,i)=>r.answers[i].attempts[0]!==s.correctOptionId||r.answers[i].hintUsed):[];}
function missionReviewEntry(){const r=latestMissionResult();return missionMistakes(r).length?`<section class="info-box"><h3>Scenario practice</h3><p>Revisit questions you missed or used a hint for.</p>${btn('Practice missed questions','mission-review','secondary')}${!state.pass?'<small>Turtle Pass</small>':''}</section>`:'';}
function startMission(review=false){
 if(missionActive()){goto('mission');return;}
 if(state.session?.status==='active'||quizPending()){if(quizPending())openQuiz();else resume();return;}
 let m=missionDefinition();if(!m)return;
 if(review){if(!state.pass){openPass();return;}const r=latestMissionResult(),steps=missionMistakes(r);if(!steps.length)return;m=structuredClone(r.snapshot);m.steps=steps;}
 if(!NubigoTravel.access({operation:review?'review':'start',entitlement:previewEntitlement(),freeUsed:freeUsed(),basic:m.access==='basic'})){openPass();return;}
 const next=structuredClone(state),now=new Date();next.missionSession=NubigoMissions.create(m,state.pass?'pass':'free',review?'review':'normal',now);next.onboardingDone=true;
 if(!state.pass){next.studyQuota=NubigoTravel.quota(next,now);next.studyQuota.used[NubigoTravel.koreaDay(now)]=next.missionSession.id;}
 if(save(next,()=>startMission(review))){missionPhotoFull=false;missionPhotoFailed=false;goto('mission');}
}
function missionAnswer(id){
 if(screen!=='mission'||!missionActive()||!missionPhotoReady||modal)return;
 const before=NubigoMissions.progress(state.missionSession),next=structuredClone(state);if(!NubigoMissions.answer(next.missionSession,id))return;
 if(save(next,()=>missionAnswer(id))){render();animateTurtleStep(before,NubigoMissions.progress(state.missionSession),next.missionSession.answers.length);const feedback=app.querySelector('.mission-feedback');feedback?.focus({preventScroll:true});feedback?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
}
function missionHint(){if(!missionActive()||screen!=='mission')return;const next=structuredClone(state);if(NubigoMissions.hint(next.missionSession)&&save(next,missionHint))render();}
function missionNext(){if(!missionActive()||screen!=='mission')return;const next=structuredClone(state);if(!NubigoMissions.next(next.missionSession))return;if(save(next,missionNext)){missionPhotoFull=false;missionPhotoFailed=false;render();app.querySelector('.scroll')?.scrollTo(0,0);app.querySelector('h2')?.focus();}}
function finishMission(){if(!missionActive()||screen!=='mission')return;const next=structuredClone(state);if(!NubigoMissions.complete(next))return;if(save(next,finishMission)){calendarMonth=next.missionSession.completedDay.slice(0,7);stampAnimationDate=next.missionSession.completedDay;goto('mission-result');}}
function animateTurtleStep(before,after,total){
 const mover=app.querySelector('.mission-mover');
 if(after<=before||!mover||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const timing={duration:650,easing:'ease-in-out'};
 mover.animate([{left:`${before/total*100}%`},{left:`${after/total*100}%`}],timing);
 mover.querySelector('img').animate([{transform:'rotate(-4deg)'},{transform:'rotate(3deg)'},{transform:'rotate(0deg)'}],timing);
}
function turtlePath(progress,total,position=progress){
 const stops=Array.from({length:total+1},(_,i)=>`<span class="${i<=progress?'passed':''}" style="left:${i/total*100}%"></span>`).join('');
 return `<div class="mission-route" aria-label="${progress} / ${total}"><div class="mission-route-line">${stops}<div class="mission-mover" style="left:${progress/total*100}%"><img src="${MASCOT}" alt=""></div></div><p>${position} / ${total}</p></div>`;
}
function journeyChapters(m,s=null){
 if(!m.chapters)return '';
 const current=s?.snapshot.steps[s.cursor]?.chapterId;
 return `<ol class="journey-chapters">${m.chapters.filter(c=>m.steps.some(step=>step.chapterId===c.id)).map(c=>{const indices=m.steps.map((step,i)=>step.chapterId===c.id?i:-1).filter(i=>i>=0),done=s&&indices.every(i=>NubigoMissions.solved(s,i));return `<li class="${done?'done':current===c.id?'current':''}" ${current===c.id?'aria-current="step"':''}><span aria-hidden="true">${done?'✓':m.chapters.indexOf(c)+1}</span><strong translate="no">${missionText(c.title)}</strong></li>`;}).join('')}</ol>`;
}
function missionPath(s){return journeyChapters(s.snapshot,s)+turtlePath(NubigoMissions.progress(s),s.answers.length);}
function journeyTransition(s){
 const current=s.snapshot.steps[s.cursor],next=s.snapshot.steps[s.cursor+1];
 if(!s.snapshot.chapters||!NubigoMissions.solved(s)||!next||current.chapterId===next.chapterId)return '';
 const chapter=s.snapshot.chapters.find(c=>c.id===next.chapterId);
 return `<section class="journey-transition" role="status"><strong>Stage complete</strong><p><span>Next stop</span>: <span translate="no">${missionText(chapter.title)}</span></p></section>`;
}
function journeyEntry(){
 const m=pack.missionCatalog.missions.find(m=>m.id==='arrival-to-neighborhood'&&m.published);if(!m)return '';
 return `<section class="journey-entry"><h3>Connected journey</h3><p translate="no">${missionText(m.title)}</p>${journeyChapters(m)}${btn('Explore journey','mission-outline','secondary',`data-mission="${m.id}"`)}</section>`;
}
function signPhotoBox(target,photo,full=false){
 if(full)return `0 0 ${photo.width} ${photo.height}`;
 const [x,y,width,height]=target;
 const padding=Math.min(.04,Math.max(width,height)*.15);
 const left=Math.max(0,x-padding),top=Math.max(0,y-padding);
 const right=Math.min(1,x+width+padding),bottom=Math.min(1,y+height+padding);
 return [left*photo.width,top*photo.height,(right-left)*photo.width,(bottom-top)*photo.height].join(' ');
}
function missionPage(){
 const s=state.missionSession;if(!s)return `<section class="page">${top('Scenario practice','travel-plan')}</section>`;if(s.status==='completed')return missionResultPage();
 const step=s.snapshot.steps[s.cursor],a=s.answers[s.cursor],done=NubigoMissions.solved(s),last=a.attempts.at(-1),photo=pack.photos.find(p=>p.file===step.imageId);
 return `<section class="page mission-page">${top('Scenario practice','mission-exit')}${s.snapshot.chapters?`<div class="journey-map">${missionPath(s)}</div>`:''}<div class="scroll">${s.snapshot.chapters?'':missionPath(s)}<p class="mission-situation" translate="no">${missionText(step.situation)}</p>${missionPhotoFailed?`<div class="info-box"><p>Photo unavailable.</p>${btn('Retry','mission-photo-retry','secondary')}</div>`:`<svg class="mission-photo" role="img" aria-label="${esc(byId(step.expressionId).korean)}" viewBox="${signPhotoBox(step.target,photo,missionPhotoFull)}"><image width="${photo.width}" height="${photo.height}" href="${photo.data}"/></svg><button class="text-button" data-action="mission-photo">${missionPhotoFull?'Focus on sign':'Full photo'} ${icon('zoom')}</button>`}<p class="mission-caption" translate="no">${missionText(step.photoContext)}</p><h2 tabindex="-1" translate="no">${missionText(step.question)}</h2><div class="mission-options">${a.order.map(id=>{const o=step.options.find(o=>o.id===id);return `<button class="btn secondary mission-option ${a.attempts.includes(id)?id===step.correctOptionId?'correct':'incorrect':''}" data-action="mission-answer" data-choice="${id}" disabled translate="no">${missionText(o.text)}</button>`;}).join('')}</div>${last?`<div class="mission-feedback ${done?'correct':'incorrect'}" tabindex="-1" role="status"><strong>${done?'Correct. One step forward!':'Not yet. Try another answer.'}</strong>${done?`<p translate="no">${missionText(step.explanation)}</p>`:''}</div>`:''}${journeyTransition(s)}${!done?`${a.hintUsed?`<div class="info-box" translate="no">${missionText(step.hint)}</div>`:btn('Show hint','mission-hint','secondary')}`:btn(s.cursor===s.answers.length-1?'Complete mission':'Next situation',s.cursor===s.answers.length-1?'mission-finish':'mission-next')}<div class="credit-item"><a href="${esc(photo.source)}" target="_blank" rel="noopener">${esc(photo.author)} · ${esc(photo.license)}</a></div></div></section>`;
}
function wireMissionPhoto(){missionPhotoReady=false;const svg=app.querySelector('.mission-photo');if(!svg)return;const s=state.missionSession,step=s.snapshot.steps[s.cursor],img=new Image();const ready=()=>{if(!svg.isConnected)return;missionPhotoReady=true;svg.setAttribute('viewBox',signPhotoBox(step.target,{width:img.naturalWidth,height:img.naturalHeight},missionPhotoFull));const image=svg.querySelector('image');image.setAttribute('width',img.naturalWidth);image.setAttribute('height',img.naturalHeight);app.querySelectorAll('.mission-option').forEach(b=>b.disabled=NubigoMissions.solved(s)||s.answers[s.cursor].attempts.includes(b.dataset.choice));};img.onload=ready;img.onerror=()=>{if(svg.isConnected){missionPhotoFailed=true;render();}};img.src=svg.querySelector('image').getAttribute('href');}
function missionResultPage(){const s=state.missionSession;if(!s||s.status!=='completed')return `<section class="page">${top('Scenario practice','travel-plan')}</section>`;const v=NubigoMissions.summary(s);return `<section class="page mission-result-page">${top('Mission complete','home')}<div class="scroll">${missionPath(s)}<h2>Mission complete</h2>${s.mode==='review'?'<p>You have finished practising these questions.</p>':`<p translate="no">${missionText(s.snapshot.completion)}</p>`}<section class="info-box"><p>First answers correct: ${v.firstCorrect} / ${v.total}</p><p>Hints used: ${v.hints}</p><p>${s.rewardGranted?'Your daily leaf is saved.':'Calendar stamped. No additional leaf earned.'}</p></section>${s.snapshot.steps.map((step,i)=>`<details class="mission-result-step"><summary><span lang="ko">${esc(byId(step.expressionId).korean)}</span><span>${s.answers[i].attempts[0]===step.correctOptionId?'Correct first try':'Corrected after retry'}${s.answers[i].hintUsed?' · Hint used':''}</span></summary><p translate="no">${missionText(step.explanation)}</p></details>`).join('')}${missionReviewEntry()}${btn('Back to your plan','travel-plan','secondary')}${btn('Visit your turtle','home')}</div></section>`;}

let bundleFromPlan=false,referenceOrigin='home',referenceBundle=null;
const learningIndex=()=>{const learned={...state.learning};for(const r of Object.values(state.missionResults||{}))for(const step of r.snapshot.steps)learned[step.expressionId]||={};return learned;};
const hasLearned=id=>!!state.learning[id]||missionLearned(id);
const planRecommendations=()=>NubigoTravel.recommendations({trip:state.travel,bundles,learning:learningIndex(),pass:state.pass});
const previewEntitlement=()=>state.pass?{status:'active',expiresAt:'9999-12-31T00:00:00Z'}:null;
const canStartPack=id=>NubigoTravel.access({operation:'start',entitlement:previewEntitlement(),freeUsed:freeUsed(),basic:NubigoTravel.basicPack(id)});
const missionText=value=>esc(value[NubigoI18n.getLocale()]||value.en);
function travelStatusCopy(){const p=NubigoTravel.preparation(state.travel);return p.mode==='not-set'?'Set your arrival date to tailor your preparation.':p.mode==='undecided'?'No date yet? Start with everyday travel essentials.':p.mode==='in-korea'?'In Korea now · find useful signs for your stay.':p.mode==='confirm-arrival'?'Your arrival date has passed. Please update your trip.':p.days===0?'Arriving today · focus on the essentials.':p.days===1?'1 day until Korea':`${p.days} days until Korea`;}
function readinessSection(all=false){
 const list=all?bundles:[...bundles.filter(b=>['airport','getting-around','everyday-essentials'].includes(b.id))];
 return `<section class="travel-readiness"><h3>Travel readiness</h3><p class="muted">Signs answered correctly in your latest quiz attempts.</p>${list.map(b=>{const total=b.expressions.length,correct=b.expressions.filter(id=>state.learning[id]?.quizCorrect===true).length;return `<button class="readiness-row" data-action="open-bundle" data-bundle="${esc(b.id)}"><span><strong>${esc(b.title)}</strong><small>${correct} / ${total} signs correct</small><progress max="${total}" value="${correct}" aria-label="${esc(b.title)}"></progress></span>${icon('chevron')}</button>`;}).join('')}${all?'':`<button class="text-button" data-action="travel-plan">View all preparation ${icon('chevron')}</button>`}</section>`;
}
function travelHome(){return `<section class="travel-home ${plannedArrival()?'has-arrival':''}"><div><strong>Your travel preparation</strong>${plannedArrival()?'':`<p>${travelStatusCopy()}</p>`}</div><button class="text-button" data-action="travel-plan">View plan ${icon('chevron')}</button></section>`;}
function planPackTile(item){const b=bundleById(item.id);return `<button class="bundle-tile ${b.color}" data-action="open-bundle" data-bundle="${b.id}"><img src="${pack.photos[b.cover].data}" alt=""><span><strong>${esc(b.title)}</strong><em>${item.reason}</em><small>${item.basic?'Basic pack':'Turtle Pass'}</small></span>${icon('chevron')}</button>`;}
function missionCatalogSection(){
 const available=pack.missionCatalog.missions.filter(m=>m.published),categories=packCategories.filter(([id])=>id==='all'||available.some(m=>m.category===id));
 return `<section class="mission-catalog"><h3>Scenario practice</h3><div class="pack-categories" role="group" aria-label="Scenario categories">${categories.map(([id,label])=>`<button data-action="mission-category" data-category="${id}" aria-pressed="${missionCategory===id}">${label}</button>`).join('')}</div>${available.filter(m=>missionCategory==='all'||m.category===missionCategory).map(m=>`<section class="mission-outline-link" data-mission-card="${esc(m.id)}"><span class="pill">${m.access==='pass'?'Turtle Pass':'Basic pack'}</span><h3 translate="no">${missionText(m.title)}</h3><p translate="no">${missionText(m.goal)}</p>${btn('Preview scenario','mission-outline','secondary',`data-mission="${esc(m.id)}"`)}</section>`).join('')}</section>`;
}
function setMissionCategory(id){if(!packCategories.some(([key])=>key===id))return;const y=app.querySelector('.scroll')?.scrollTop||0;missionCategory=id;render();app.querySelector('.scroll')?.scrollTo(0,y);app.querySelector(`[data-action="mission-category"][data-category="${id}"]`)?.focus({preventScroll:true});}
function travelPlanPage(){const p=NubigoTravel.preparation(state.travel),recommended=planRecommendations().slice(0,3);return `<section class="page travel-plan-page">${top('Your travel preparation')}<div class="scroll"><section class="plan-summary"><h2>${travelStatusCopy()}</h2>${state.travel?.status==='planned'?`<p>${esc(state.travel.arrivalDate)}</p>`:''}<p>${['essentials','short'].includes(p.mode)?'Prioritize arrival, transport and everyday essentials.':p.mode==='extended'?'Build familiarity at your own pace, starting with your interests.':'Prepare a little at a time with the available packs.'}</p><button class="text-button" data-action="travel-open">${state.travel?'Edit travel details':'Set up your trip'}</button></section>${journeyEntry()}${readinessSection(true)}${missionContinue()}${savedSessionStrip()}${quizPending()?btn('Continue quiz','quiz-resume','secondary'):''}<h3>Recommended next</h3>${recommended.length?recommended.map(planPackTile).join(''):'<p>You have explored the new signs in your available packs.</p>'}<div class="plan-links">${btn('All learning packs','packs','secondary')}${btn('Learned signs','reference','secondary')}</div>${missionCatalogSection()}${state.missionSession?.status==='completed'?btn('Last mission result','mission-results','secondary'):''}<p class="footer-note">Recommendations use your trip details and learning history.</p><p class="footer-note">${packAllowanceText()}</p></div></section>`;}
function missionOutlinePage(){const m=missionDefinition();return `<section class="page mission-outline-page">${top('Scenario preview',missionOutlineOrigin)}<div class="scroll"><h2 translate="no">${missionText(m.title)}</h2><p translate="no">${missionText(m.scopeNote)}</p>${journeyChapters(m)}<p class="info-box">${packAllowanceText()}</p>${btn(missionActive()?'Continue mission':state.session?.status==='active'||quizPending()?'Continue session':'Start mission','mission-start')}${m.steps.map((s,i)=>{const photo=pack.photos.find(p=>p.file===s.imageId);return `<details class="mission-outline-step"><summary><span>${i+1}</span><span translate="no">${missionText(s.question)}</span></summary><img src="${photo.data}" alt="" loading="lazy"><p translate="no">${missionText(s.photoContext)}</p><p translate="no">${missionText(s.situation)}</p><div class="credit-item"><a href="${esc(photo.source)}" target="_blank" rel="noopener">${esc(photo.author)} · ${esc(photo.license)}</a></div></details>`;}).join('')}</div></section>`;}
function learnedSignsPage(){const list=cards.filter(c=>(state.learning[c.id]||missionLearned(c.id))&&(!referenceBundle||bundleById(referenceBundle)?.expressions.includes(c.id)));return `<section class="page learned-signs-page">${top('Learned signs','reference-back')}<div class="scroll"><p>Look up signs you have learned. This does not count as study or review.</p>${list.length?list.map(c=>`<details class="learned-sign"><summary><strong lang="ko">${esc(c.korean)}</strong><span>${esc(c.english)}</span></summary><img src="${c.photo}" alt="${esc(c.alt)}" loading="lazy"><p>${esc(c.context)}</p></details>`).join(''):`<div class="empty"><h3>No learned signs yet.</h3><p>Your learned signs will appear here after a session.</p>${btn('Learning packs','packs','secondary')}</div>`}</div></section>`;}
function travelBundlePage(){const b=bundleById(selectedBundle)||bundles[0],saved=state.session?.status==='active'&&state.session.bundleId===b.id,seen=b.expressions.filter(id=>hasLearned(id)).length,available=candidates('normal',b.id).length,basic=NubigoTravel.basicPack(b.id);let cta;
 if(saved)cta=btn('Continue session '+icon('arrow'),'resume');
 else if(quizPending())cta=btn('Continue quiz','quiz-resume');
 else if(!state.pass&&!basic)cta=btn('Explore Turtle Pass','pass');
 else if(!state.pass&&freeUsed())cta=btn('View plan','travel-plan','secondary');
 else if(!available)cta=btn('Learned signs','reference','secondary',`data-bundle="${b.id}"`);
 else cta=btn(`${state.pass&&seen===b.expressions.length?'Practice':'Study'} ${nSigns(available)}`,'start-bundle');
 return `<section class="page bundle-page">${top('Learning pack',bundleFromPlan?'travel-plan':bundleFromPractice?'practice-return':bundleFromHome?'home':'packs')}<div class="scroll"><div class="bundle-cover"><img src="${pack.photos[b.cover].data}" alt=""><span class="pill">${basic?'Basic pack':'Turtle Pass'}</span></div><h2>${esc(b.title)}</h2><p>${esc(b.goal)}</p><div class="bundle-preview">${b.expressions.map(id=>`<div><strong lang="ko">${esc(byId(id).korean)}</strong><span>${hasLearned(id)?'Seen':'New sign'}</span></div>`).join('')}</div>${pack.missionCatalog.missions.filter(m=>m.published&&m.sourceBundleIds?.includes(b.id)).map(m=>`<div class="bundle-scenario"><span>Scenario practice</span><strong translate="no">${missionText(m.title)}</strong>${btn('Preview scenario','mission-outline','secondary',`data-mission="${esc(m.id)}"`)}</div>`).join('')}${saved?savedSessionStrip():''}${seen&&(saved||quizPending()||!basic||freeUsed()||available)?btn('Learned signs','reference','secondary',`data-bundle="${b.id}"`):''}<p class="info-box">${saved?'Continuing uses no extra daily session.':!state.pass&&!basic?'This pack is included with Turtle Pass. You can preview it for free.':!state.pass&&freeUsed()?'Today’s free session is used. Your next session opens at midnight in Korea.':!state.pass&&!available?'You have explored the new signs in this pack. Look them up for free, or review with Turtle Pass.':packAllowanceText()}</p></div><div class="bottom-cta">${cta}</div></section>`;
}

let travelDraft=null,travelStep=0,travelOrigin='home',travelError='',travelFirst=false;
const travelLabels={transport:'Airport & transport',food:'Food & cafés',shopping:'Shopping',stay:'Stays & daily life',help:'Finding help'};
function openTravel(origin=screen,first=false){travelFirst=first;travelOrigin=first?'home':origin;travelStep=first?0:1;travelError='';travelDraft=state.travel?structuredClone(state.travel):{status:'undecided',arrivalDate:null,interests:[]};goto('travel');}
function travelInput(){const input=document.getElementById('arrival-date');if(input&&travelDraft)travelDraft.arrivalDate=input.value;}
function travelNext(){travelInput();travelError='';if(travelStep===1){try{NubigoTravel.profile(travelDraft);}catch(e){travelError=e.message;render();app.querySelector('[role="alert"]')?.focus();return;}}travelStep=Math.min(3,travelStep+1);render();app.querySelector('h2')?.focus();}
function saveTravel(){travelInput();let profile;try{profile=NubigoTravel.profile(travelDraft);}catch(e){travelStep=1;travelError=e.message;render();return;}if(transact(s=>{s.travel=profile;s.onboardingDone=true;},saveTravel)){travelDraft=null;calendarMonth=NubigoTravel.koreaDay().slice(0,7);goto('home');queueMicrotask(tryAutoCoach);toast('Trip saved.');}}
function travelBack(){travelInput();if(travelStep>(travelFirst?0:1)){travelStep--;travelError='';render();}else{travelDraft=null;goto(travelOrigin);}}
function travelSummary(t){if(t.status==='planned')return `<p>${esc(t.arrivalDate)}</p>`;return `<p>${t.status==='in-korea'?'Already in Korea':'Dates not decided yet'}</p>`;}
function travelPage(){const d=travelDraft||{status:'undecided',arrivalDate:null,interests:[]};let body='',button='';
 if(travelStep===0){body=`<h2 tabindex="-1">Let’s get ready for Korea</h2><p>Choose your language first. You can change it later.</p>${NubigoI18n.selector()}`;button=btn('Continue','travel-next');}
 if(travelStep===1){body=`<h2 tabindex="-1">When will you arrive in Korea?</h2><p>You can change your plans anytime.</p><fieldset class="travel-options"><legend>Travel status</legend>${[['planned','Choose an arrival date'],['undecided','Dates not decided yet'],['in-korea','Already in Korea']].map(([id,label])=>`<label class="travel-choice"><input type="radio" name="travel-status" value="${id}" ${d.status===id?'checked':''}><span>${label}</span></label>`).join('')}</fieldset>${d.status==='planned'?`<label class="travel-date">Arrival date<input type="date" id="arrival-date" min="${NubigoTravel.koreaDay()}" value="${esc(d.arrivalDate||'')}"></label>`:''}${travelError?`<p class="travel-error" role="alert" tabindex="-1">${esc(travelError)}</p>`:''}`;button=btn('Continue','travel-next');}
 if(travelStep===2){body=`<h2 tabindex="-1">What would you like to prepare for?</h2><p>Choose any that interest you, or continue without choosing.</p><fieldset class="travel-options"><legend>Travel interests</legend>${Object.entries(travelLabels).map(([id,label])=>`<label class="travel-choice"><input type="checkbox" name="travel-interest" value="${id}" ${d.interests.includes(id)?'checked':''}><span>${label}</span></label>`).join('')}</fieldset>`;button=btn('Continue','travel-next');}
 if(travelStep===3){body=`<h2 tabindex="-1">Your Korea trip</h2><section class="info-box"><strong>Arrival</strong>${travelSummary(d)}<strong>Interests</strong><p>${d.interests.length?d.interests.map(id=>`<span class="travel-interest-label">${travelLabels[id]}</span>`).join(''):'Essential travel situations'}</p></section><p>Airport travel and finding help will be part of your basic preparation.</p><p class="muted">Your plan will recommend available packs using your arrival date and interests.</p>`;button=btn('Save travel details','travel-save');}
 return `<section class="page travel-page">${top('Your trip','travel-back')}<div class="scroll">${body}</div><div class="bottom-cta">${button}${travelStep<3?'<button class="text-button" data-action="travel-later">Set up later</button>':''}</div></section>`;
}
app.addEventListener('input',e=>{if(e.target.id==='arrival-date')travelInput();});
app.addEventListener('change',e=>{if(!travelDraft)return;if(e.target.name==='travel-status'){travelInput();travelDraft.status=e.target.value;travelError='';render();app.querySelector(`[name="travel-status"][value="${travelDraft.status}"]`)?.focus();}if(e.target.name==='travel-interest'){travelDraft.interests=[...app.querySelectorAll('[name="travel-interest"]:checked')].map(n=>n.value);}});

function render(){let html='';const c=counts(), count=candidates().length;switch(screen){
case'travel':html=travelPage();break;
case'mission':html=missionPage();break;
case'mission-result':html=missionResultPage();break;
case'travel-plan':html=travelPlanPage();break;
case'mission-outline':html=missionOutlinePage();break;
case'reference':html=learnedSignsPage();break;
case'welcome':html=`<section class="page welcome"><header class="topbar"><div class="wordmark"><span class="brand-mark turtle-mark"><img src="__APP_LOGO__" alt=""></span>nubigo</div><span class="pill">A city of words</span></header><div class="scroll"><div class="welcome-visual"><img src="${pack.photos[2].data}" alt="An alley in Korea with signs on traditional buildings"><span class="photo-sticker" lang="ko">안녕, 한국!</span><span class="photo-sticker second">Look. Learn. Explore.</span>${buddy()}</div><div class="welcome-copy"><p class="eyebrow">KOREAN, IN THE WILD</p><h2 class="serif">Read the signs<br>around you.</h2><p class="muted">Learn Korean through real signs. Already know some Hangul? Start exploring, one photo at a time.</p><p class="privacy-line">${icon('shield')}No account needed. Your progress stays here.</p></div></div><div class="bottom-cta">${btn('Get started '+icon('arrow'),'practice')}<button class="text-button welcome-skip" data-action="coach-skip-start">Skip guide</button><p class="footer-note" style="margin:10px 0">A little practice goes a long way.</p></div></section>`;break;
case'practice':html='';queueMicrotask(()=>beginCoach());break;

case'home':case'turtle':html=`<section class="page home-page turtle-page unified-page">${tabHeader('nubigo')}<div class="scroll home-overview">${travelHome()}${homeDeck()}</div><div class="home-action-dock">${homeReviewEntry()}${studyEntry()}${packEntry()}</div></section>`;break;
case'packs':html=`<section class="page packs-page ${packSearch.trim()?'searching':''}">${top('Learning packs')}<div class="pack-controls"><p class="footer-note">${packAllowanceText()}</p>${packSearchField()}${categoryChips()}</div><div class="scroll"><div id="pack-results">${bundleTiles()}</div></div></section>`;break;
case'bundle':html=travelBundlePage();break;
case'review':if(!state.pass){html=`<section class="page">${top('Review','home')}<div class="scroll">${btn('Learned signs','reference','secondary')}${missionReviewEntry()}${lockCard('Review with Turtle Pass','Revisit signs and practice the ones you want to learn again.','review')}</div><div class="bottom-cta review-back">${btn('Back','home','secondary')}</div></section>`;break;}html=compactReview();break;
case'study':{const card=current(), s=state.session, st=stats();if(!card||s.status!=='active'){screen='home';render();return;}html=`<section class="page study"><header class="topbar study-top">${ib('close','close-session','Close session')}<div class="center">${s.cursor+1} / ${s.queue.length}<small>${st.rated} reviewed</small></div>${ib('undo','undo','Undo last choice',s.undo?'':'disabled')}</header><div class="progress-track"><div style="width:${(st.rated+st.skipped)/s.queue.length*100}%"></div></div>${dailyProgress(true)}<div class="study-body">${s.bundleId?`<p class="study-pack-label">${esc(bundleById(s.bundleId)?.title||'Learning pack')}</p>`:''}<div class="card-meta"><span class="pill">${esc(card.category)}</span>${ib('zoom','zoom','Zoom photo',photoError?'disabled':'')}</div>${learningCard(card)}</div><div class="study-actions">${meaningControls(true)}${ratings(photoError)}</div></section>`;break;}
case'daily-practice':{
 if(!state.pass){screen='home';render();return;}
 const next=dailyPracticeAction(),earned=!!dayInfo().foodGranted,canRecall=state.session?.status==='completed'&&recallChoices().length>0;
 html=`<section class="page daily-practice-page">${top('Your daily practice','practice-origin')}<div class="scroll"><div class="practice-goal"><span class="practice-goal-icon" aria-hidden="true">${icon('leaf')}</span><p class="eyebrow">${earned?'TODAY’S GOAL IS COMPLETE':'ONE LEAF. A FEW SMALL STEPS.'}</p><h2>${earned?'Today’s leaf is saved.':'Keep your learning connected.'}</h2><p>${earned?'You have earned today’s one leaf. Extra practice is optional and will not earn another today.':'Complete a session to earn today’s leaf.'}</p></div>${dailyProgress(false,false)}<section class="practice-recommendation"><p class="eyebrow">${state.session?.status==='active'?'PICK UP WHERE YOU LEFT OFF':'SUGGESTED NEXT STEP'}</p><h3>${esc(next.title)}</h3><p>${esc(next.text)}</p>${btn(next.label+' '+icon('arrow'),next.action,'primary',next.bundleId?`data-bundle="${next.bundleId}"`:'')}</section>${canRecall?`<section class="practice-recall"><strong>Prefer a quick recall?</strong><p>Think of the meaning before checking up to two signs from your last session.</p>${btn('Recall recent signs','begin-recall','secondary')}</section>`:''}<section class="practice-rhythm"><h3>Go at your own pace.</h3><ol><li>Read the sign before opening its meaning.</li><li>Use Learn again when you want another look.</li><li>Try optional recall, then choose another pack if you want.</li></ol><p>Complete a session at your own pace.</p></section><button class="text-button practice-browse" data-action="packs">Browse all learning packs ${icon('chevron')}</button></div></section>`;break;}
case'recall':{
 if(!state.pass||!recall||recall.done||recall.sessionId!==state.session?.id||state.session?.status!=='completed'){screen=state.session?.status==='completed'?'result':'home';render();return;}
 const card=current();if(!card){screen='result';render();return;}
 html=`<section class="page study recall-page">${top('A moment to remember','exit-recall',`<span class="pill">${recall.index+1} / ${recall.ids.length}</span>`)}${dailyProgress(true,false)}<div class="study-body"><div class="recall-prompt"><h3>What does this sign mean?</h3><p>Think first. Tap Show meaning or swipe up to check.</p></div><div class="card-meta"><span class="pill">${esc(card.category)}</span>${ib('zoom','zoom','Zoom photo',photoError?'disabled':'')}</div>${learningCard(card)}</div><div class="study-actions">${meaningControls()}${btn(photoError?'Skip unavailable photo':recall.index+1===recall.ids.length?'Finish recall':'Next sign','next-recall','primary',recall.checked||photoError?'':'disabled')}<p class="footer-note">Optional self-check · Your review schedule stays the same.</p></div></section>`;break;}
case'quiz':html=quizPage();break;
case'result':{const st=stats(),b=bundleById(state.session?.bundleId),words=sessionWords(),revisit=words.filter(c=>c.rating==='learn'),next=resultNextAction();html=`<section class="page session-result">${top('Your session','result-home','', 'Back to Turtle')}<div class="scroll result-content"><div class="result-icon">${buddy()}</div><p class="eyebrow">ONE SMALL STEP FORWARD</p><h2>${st.rated?(b?`${esc(b.title)}, explored.`:'A few more signs explored.'):'No signs reviewed.'}</h2>${state.session?.quiz?.completed?`<p class="quiz-score">${state.session.quiz.questions.filter(q=>q.answer===q.id).length} / ${state.session.quiz.questions.length} correct</p>`:''}${retryQuizEntry()}${st.rated?`<p class="result-overview">${nSigns(st.rated)} explored · ${revisit.length} marked Learn again</p>${sessionRecap()}${revisit.length?`<div class="revisit-note"><strong>You wanted another look at</strong><p lang="ko">${revisit.map(c=>esc(c.korean)).join(' · ')}</p><small>${state.pass?'Find these signs in Review.':'Review is included with Turtle Pass.'}</small></div>`:'<p class="recap-note">You didn’t mark any signs Learn again this time.</p>'}`:'<p class="muted">The photos couldn’t be loaded. Your learning progress hasn’t changed.</p>'}${st.rated?`<p class="review-explainer">Familiar signs return at spaced intervals to help you remember.${state.pass?'':' Schedules are shown for reference. Review requires Turtle Pass.'}</p>`:''}${unavailableCount()?`<section class="retry-photos"><strong>Give these photos another try.</strong><p>Retry only unavailable signs in this session. Saved ratings and your daily allowance stay unchanged.</p></section>`:''}${st.skipped?`<p class="muted" style="font-size:11px">${nSigns(st.skipped)} skipped because content was unavailable.</p>`:''}${state.pass?dailyProgress(false,false):`<div class="tomorrow-note"><strong>${freeUsed()?'Your next free session is tomorrow.':'Choose a pack when you are ready.'}</strong><p>Browse more packs in Turtle.</p></div>`}${next&&next.action!=='retry-unavailable'?`<section class="result-next-step"><strong>${next.title}</strong><p>${next.text}</p></section>`:''}${recallOffer()}${state.session?.undo?'<button class="text-button" data-action="undo">'+icon('undo')+'Undo last choice</button>':''}</div><div class="bottom-cta">${next?btn(next.label+' '+icon('arrow'),next.action):btn('Back to Turtle '+icon('arrow'),'result-home')}</div></section>`;break;}
case'pass':html=`<section class="page pass-management">${top('Turtle Pass',passOrigin)}<div class="scroll pass-page"><section class="pass-status" aria-live="polite"><span class="pill">${state.pass?'Turtle Pass preview':'Free'}</span><h2>${state.pass?'Your pass is active':'More practice, more growth'}</h2><p>Preview only. No payment or subscription.</p></section><h3 id="pass-comparison-title" class="pass-comparison-title">Compare plans</h3><table class="pass-comparison" aria-labelledby="pass-comparison-title"><thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col">Turtle Pass</th></tr></thead><tbody>${[
 ['Daily sessions','1 per day','Unlimited'],['Packs & missions','Basic only','All content'],['Review & retry','Not included','Included'],['Daily leaf','Not included','1 after a session'],['Turtle growth','Not included','Included']
 ].map(row=>`<tr>${row.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table><p class="pass-policy">Free: 1 session or mission daily. Resets at midnight (KST).</p><p class="pass-policy">Turtle Pass: up to 1 leaf daily.</p>${state.pass?'<section class="info-box pass-end-note"><p>Ending returns you to Free. Progress and leaves stay saved.</p></section>':''}</div><div class="bottom-cta">${btn(state.pass?'End preview':'Try Turtle Pass',state.pass?'end-pass':'activate-pass',state.pass?'secondary':'primary')}<p class="footer-note">${state.pass?'You can start the preview again anytime.':'No charge. No automatic renewal.'}</p></div></section>`;break;
case'settings':html=`<section class="page">${top('Settings','settings-origin')}<div class="scroll">${NubigoI18n.selector()}${!readFailure?`<div class="setting-section"><h3>Your trip</h3>${state.travel?travelSummary(state.travel):'<p>Tell us about your trip to Korea.</p>'}<button class="btn secondary" data-action="travel-open">${state.travel?'Edit travel details':'Set up your trip'}</button></div>`:''}${readFailure?`<div class="setting-section"><div class="info-box">Your saved progress could not be read. Try loading it again, or choose Reset learning progress below.</div>${btn('Try loading progress','retry-read','secondary')}</div>`:`<div class="setting-section"><p class="eyebrow">YOUR PLAN</p><strong>${state.pass?'Turtle Pass preview':'Free'}</strong><p class="muted">${state.pass?'Preview only. No payment or subscription.':'One basic-pack session per Korean calendar day.'}</p>${btn(state.pass?'Manage Turtle Pass':'Explore Turtle Pass','pass','secondary')}</div>`}<div class="setting-section"><p class="eyebrow">YOUR LEARNING</p><button class="guide-setting" data-action="guide-replay" ${readFailure?'disabled':''}><span>Show hints again</span>${icon('chevron')}</button><div class="setting-row"><div><strong>Play audio when meaning opens</strong><p>Plays once per card after you reveal the meaning.</p></div><button class="toggle ${state.autoAudio?'on':''}" role="switch" aria-checked="${state.autoAudio}" aria-label="Play audio when meaning opens" data-action="toggle-audio" ${readFailure?'disabled':''}></button></div></div><div class="setting-section"><p class="eyebrow">YOUR PROGRESS</p><div class="info-box">${icon('shield')} Your progress is stored on this device. It may be lost if you uninstall the app or change devices.</div><button class="text-button danger-link" data-action="reset">Reset learning progress</button></div><div class="setting-section"><p class="eyebrow">ABOUT</p><div class="version-row"><span>App version</span><span>${esc(pack.appVersion)} · Design preview</span></div><div class="version-row"><span>Content pack</span><span>${nSigns(cards.length)} · ${esc(pack.version)}</span></div><button class="text-button" data-action="credits" style="padding-left:0">Photo credits & licenses ${icon('arrow')}</button></div></div></section>`;break;
case'issue':{const card=current()||cards[0];html=`<section class="page">${top('Content issue','issue-back')}<div class="scroll"><p class="muted" style="font-size:12px">Copy these details if you want to report a content issue. Nothing is sent automatically.</p><p class="eyebrow" style="margin-top:25px">WHAT NEEDS A SECOND LOOK?</p><div class="issue-options" role="radiogroup" aria-label="Content issue type">${['Photo','Korean text','English meaning','Audio','Other'].map((v,i)=>`<button class="issue-option ${selectedIssue===v?'selected':''}" role="radio" aria-checked="${selectedIssue===v}" tabindex="${selectedIssue===v||(!selectedIssue&&i===0)?0:-1}" data-action="select-issue" data-value="${v}"><span class="radio"></span>${v}</button>`).join('')}</div><div class="details-box"><strong lang="ko">${esc(card.korean)}</strong><br>Expression: ${card.id}<br>Image: ${card.imageId}<br>App: ${esc(pack.appVersion)} · Content: ${esc(pack.version)}</div></div><div class="bottom-cta">${btn('Copy issue details','copy','primary',selectedIssue?'':'disabled')}</div></section>`;break;}
case'credits':html=`<section class="page">${top('Photo credits','settings')}<div class="scroll"><p class="muted" style="font-size:12px">Real sign photographs and original menu sheets from Wikimedia Commons. Images resized for this preview; no lettering has been changed.</p>${pack.photos.map(p=>`<div class="credit-item"><a href="${esc(p.source)}" target="_blank" rel="noopener">${esc(p.title.replace('File:',''))}</a><span>${esc(p.author)}</span><br><a href="${esc(p.licenseUrl||p.source)}" target="_blank" rel="noopener">${esc(p.license)}</a><small>Resize only · image under its original license</small></div>`).join('')}</div></section>`;break;
}app.innerHTML=html;wireHomeDeck();wireMissionPhoto();attachGesture();positionTarget();updateAudio();animateTurtleGrowth();document.getElementById('screen-picker').value=['credits'].includes(screen)?'settings':screen;}
function positionTarget(){const img=app.querySelector('.image-frame img'),box=app.querySelector('.target-box'),scene=app.querySelector('.photo-scene'),toggle=app.querySelector('.photo-view-toggle');if(!img||!box||!scene)return;const key=current()?.id;if(key!==photoKey){photoOverview=false;photoKey=key;}const place=()=>{if(!img.naturalWidth||!img.isConnected)return;const rw=scene.clientWidth,rh=scene.clientHeight;if(!rw||!rh)return;const f=Math.min(rw/img.naturalWidth,rh/img.naturalHeight),w=img.naturalWidth*f,h=img.naturalHeight*f,ox=(rw-w)/2,oy=(rh-h)/2;const [x,y,bw,bh]=box.dataset.target.split(',').map(Number),bx=ox+x*w,by=oy+y*h,tw=bw*w,th=bh*h;const focusScale=Math.max(1,Math.min(16,Math.max(Math.min(96,rw*.5)/tw,Math.min(36,rh*.25)/th),rw*.8/tw,rh*.75/th)),scale=photoOverview?1:focusScale;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));const tx=scale===1?0:w*scale>=rw?clamp(rw/2-(bx+tw/2)*scale,rw-(ox+w)*scale,-ox*scale):(rw-rw*scale)/2,ty=scale===1?0:h*scale>=rh?clamp(rh/2-(by+th/2)*scale,rh-(oy+h)*scale,-oy*scale):(rh-rh*scale)/2;
 Object.assign(box.style,{display:'block',left:(bx*scale+tx)+'px',top:(by*scale+ty)+'px',width:tw*scale+'px',height:th*scale+'px',borderWidth:'2px',borderRadius:'4px',boxShadow:'0 0 0 1px #2b522e66'});scene.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;scene.dataset.scale=String(scale);scene.dataset.mode=photoOverview?'overview':'focus';if(toggle){toggle.hidden=focusScale<=1.01;toggle.setAttribute('aria-pressed',String(photoOverview));toggle.setAttribute('aria-label',photoOverview?'Focus on sign':'Show full photo');toggle.querySelector('span').textContent=photoOverview?'Focus on sign':'Full photo';}
 };if(img.complete)place();else img.addEventListener('load',place,{once:true});img.addEventListener('error',()=>{stopAudio();photoError=true;render();},{once:true});}
function togglePhotoView(){if(photoError||busy)return;photoOverview=!photoOverview;positionTarget();}
function attachGesture(){
 const deck=app.querySelector('#learning-deck'),node=app.querySelector('#swipe-card');if(!deck||!node)return;
 const sheet=deck.querySelector('.meaning-sheet'),handle=deck.querySelector('.meaning-handle');let drag=null,wheel=0,wheelTimer;
 const travel=()=>sheet.offsetHeight-handle.offsetHeight;
 const settle=()=>{sheet.style.transition='';sheet.style.transform='';node.style.transition='transform .18s ease';node.style.transform='';node.querySelectorAll('.swipe-tag').forEach(e=>e.style.opacity=0);setTimeout(()=>{if(node.isConnected)node.style.transition='';},180);};
 deck.addEventListener('pointerdown',e=>{if(busy||e.button!==0||e.target.closest('button,a')||(revealed&&e.target.closest('#meaning-content')))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,axis:null,verticalOnly:!!e.target.closest('.meaning-sheet')};});
 deck.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;if(!drag.axis&&Math.max(Math.abs(drag.dx),Math.abs(drag.dy))>10){drag.axis=Math.abs(drag.dy)>Math.abs(drag.dx)?'y':drag.verticalOnly||screen==='recall'?'ignore':'x';deck.setPointerCapture(e.pointerId);}
  if(drag.axis==='y'){sheet.style.transition='none';sheet.style.transform=`translateY(${Math.max(0,Math.min(travel(),(revealed?0:travel())+drag.dy))}px)`;}
  else if(drag.axis==='x'&&!(practiced&&screen==='practice')){node.style.transform=`translateX(${drag.dx}px) rotate(${drag.dx/25}deg)`;const opacity=Math.min(Math.abs(drag.dx)/(node.clientWidth*.25),1);node.querySelector('.left').style.opacity=drag.dx<0?opacity:0;node.querySelector('.right').style.opacity=drag.dx>0?opacity:0;}
 });
 deck.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.axis==='y'&&Math.abs(d.dy)>=48&&((!revealed&&d.dy<0)||(revealed&&d.dy>0))){sheet.style.transition='';reveal(!revealed);}else if(d.axis==='x'&&!(practiced&&screen==='practice')&&Math.abs(d.dx)>=node.clientWidth*.25){rate(d.dx<0?'learn':'know');}else settle();});
 deck.addEventListener('pointercancel',()=>{drag=null;settle();});deck.addEventListener('lostpointercapture',e=>{if(e.target===deck&&drag&&!deck.hasPointerCapture(e.pointerId)){drag=null;settle();}});
 deck.addEventListener('wheel',e=>{if(busy||Math.abs(e.deltaX)>Math.abs(e.deltaY)||(revealed&&e.target.closest('#meaning-content')))return;e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?deck.clientHeight:1);if(wheel&&Math.sign(wheel)!==Math.sign(delta))wheel=0;wheel+=delta;clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>wheel=0,180);if(Math.abs(wheel)>=48){if(wheel>0&&!revealed)reveal(true);else if(wheel<0&&revealed)reveal(false);wheel=0;}},{passive:false});
 handle.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='Home'||e.key==='End'){e.preventDefault();reveal(e.key==='ArrowUp'||e.key==='End');app.querySelector('.meaning-handle')?.focus({preventScroll:true});}});
}
function showDialog(value){stopAudio();returnFocus=document.activeElement;modal=value;renderDialog();}
function setDialogBackground(inert){document.querySelectorAll('#app,#sync-notice,.editorial,.inspector,#mobile-tools').forEach(n=>n.inert=inert);}
function closeDialog(){if(['growth-reward','hatch'].includes(modal?.kind)&&feeding)finishFeeding();modal=null;overlays.innerHTML='';setDialogBackground(false);if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;}
function renderDialog(){if(!modal){closeDialog();return;}setDialogBackground(true);let body='';switch(modal.kind){
case'sync':body=`<h2>Keep your latest progress.</h2><p>Another tab may have newer learning or turtle progress. This action has not been saved.</p>${btn('Continue in this tab','sync-control')}<button class="text-button" data-action="cancel">Keep browsing</button>`;break;case'replace':body=`<h2>You have a session in progress.</h2><p>Continue it, or start a new session. Your saved choices will stay.</p>${btn('Continue session','modal-resume')}${btn('Start new session','modal-new','secondary')}<button class="text-button" data-action="cancel">Cancel</button>`;break;
case'hatch-preview':body=`<h2>알 부화 체험</h2><div class="egg-preview">${turtleEgg()}</div><p>기록 변경 없이 부화를 체험합니다.</p>${btn('첫 먹이 주기','hatch-demo-play')}${btn('닫기','cancel','secondary')}`;break;
case'hatch':body=`${hatchScene()}<h2>A little hello.</h2><p class="hatch-level">Level ${1+Math.floor(modal.to/30)}</p><p class="growth-status" data-growth-status role="status">${matchMedia('(prefers-reduced-motion: reduce)').matches?'Your turtle has hatched.':'Your first leaf brings a new friend.'}</p>${btn('Done','cancel')}`;break;
case'growth-reward':{const milestones=modal.rewards||[];body=`<div class="reward-art" data-feeding="${feeding}"><span class="reward-leaf" aria-hidden="true">${icon('leaf')}</span>${growthTurtle(modal.to)}</div><p class="eyebrow">${milestones.length?'A NEW LITTLE CHAPTER':'A LITTLE TALLER'}</p><h2>${esc(milestones.at(-1)?.title||'One leaf, one little stretch.')}</h2><p>${modal.from} → ${modal.to} cm grown</p><p class="growth-status" data-growth-status role="status">${feeding&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'A little stretch…':'Your turtle has grown.'}</p>${milestones.length?milestones.map(m=>`<p class="reward-story">${esc(m.text)}</p>`).join(''):'<p>Keep discovering Korean signs. Your turtle is growing with you.</p>'}${btn('Done','cancel')}${modal.origin!=='turtle'?'<button class="text-button" data-action="reward-turtle">Visit my turtle</button>':''}`;break;}
case'turtle-zoom':if(!state.turtle.fed){body=`<h2>Ready to hatch</h2><div class="egg-preview">${turtleEgg()}</div><p>Give your first leaf to meet your turtle.</p>${btn('Close','cancel','secondary')}`;break;}body=`<h2 tabindex="-1">Your growing turtle</h2><div class="growth-detail-body" tabindex="0" role="region" aria-label="Turtle growth details"><div class="turtle-closeup">${growthTurtle()}</div><p class="growth-detail-meta">Level ${1+Math.floor(state.turtle.fed/30)} · ${state.turtle.fed} cm grown</p>${state.turtle.fed>0?`<details class="growth-history"><summary>Compare with first day</summary><div class="growth-compare"><figure>${growthTurtle(0,true)}<figcaption>First day</figcaption></figure><figure>${growthTurtle(state.turtle.fed,true)}<figcaption>Today · ${state.turtle.fed} cm</figcaption></figure></div></details>`:''}</div><button class="btn secondary" data-action="cancel">Close</button>`;break;case'reset':body=`<h2>Reset learning progress?</h2><p>${readFailure?'Your saved progress could not be read. Reset deletes that unreadable record, including learning and turtle progress. The pass preview returns to Free. Sign photos stay. This can’t be undone.':'This deletes your saved choices, review schedule, current session, daily limits, food, turtle growth, and settings on this device. Your pass status will stay. Sign photos will stay. This can’t be undone.'}</p>${btn('Cancel','cancel','secondary')}${btn('Reset progress','confirm-reset','danger')}`;break;
case'write':body=`<h2>${esc(modal.title)}</h2><p>${esc(modal.text||'Try again to continue.')}</p>${btn('Retry','retry-write')}${btn('Cancel','cancel','secondary')}`;break;
case'read':body=`<h2>Couldn’t load your progress.</h2><p>Your progress hasn’t been reset.</p>${btn('Try again','retry-read')}${btn('Open settings','read-settings','secondary')}`;break;
case'tools':body=`<h2>프로토타입 도구</h2><p>앱 화면에는 포함되지 않는 시연용 도구입니다.</p><select id="modal-picker" aria-label="화면 바로가기" style="width:100%;padding:12px;border-radius:10px">${['welcome','home','review','study','result','settings','issue','turtle','pass','bundle','packs'].map(s=>`<option value="${s}" ${screen===s?'selected':''}>${s}</option>`).join('')}</select>${btn('선택한 화면 보기','tool-open','secondary')}<button class="tool-button" data-action="hatch-demo">알 부화 체험</button><button class="tool-button" data-action="food-demo">오늘의 먹이 지급 시연</button><button class="tool-button" data-action="seed">복습 상태 체험</button><button class="tool-button" data-action="photo-demo">사진 오류 체험</button><button class="tool-button" data-action="demo-reset">처음부터 체험</button><p style="font-size:10px;margin-top:15px">학습 표현 ${cards.length}개 · 실제 사진 ${pack.photos.length}장 내장.<br>발음은 타입캐스트 은경 음성 파일을 사용합니다.</p><button class="text-button" data-action="cancel">닫기</button>`;break;
case'zoom':{const c=current(), p=pack.photos.find(p=>p.file===c.imageId);overlays.innerHTML=`<section class="zoom-overlay" role="dialog" aria-modal="true" aria-label="Photo zoom"><header class="topbar">${ib('close','cancel','Close photo zoom')}<span>Take a closer look</span><span style="width:48px"></span></header><div class="zoom-stage" id="zoom-stage"><img src="${c.photo}" alt="${esc(c.alt)}" id="zoom-image"></div><div class="zoom-buttons">${ib('minus','zoom-out','Zoom out')}<span id="zoom-scale" style="align-self:center;font-size:12px">100%</span>${ib('plus','zoom-in','Zoom in')}</div><div class="zoom-credit">${esc(p.author)} · <a href="${esc(p.source)}" target="_blank" rel="noopener">${esc(p.license)} / source</a></div></section>`;attachZoom();overlays.querySelector('button').focus();return;}
}overlays.innerHTML=`<div class="overlay-backdrop"><section class="dialog ${modal.kind==='tools'?'tool-modal':modal.kind==='turtle-zoom'?'growth-detail-dialog':''}" role="dialog" aria-modal="true" aria-label="${esc(modal.kind==='tools'?'프로토타입 도구':modal.title||modal.kind)}">${body}</section></div>`;if(modal.kind==='turtle-zoom')overlays.querySelector('h2')?.focus({preventScroll:true});else overlays.querySelector('button')?.focus();if(modal.kind==='growth-reward')animateTurtleGrowth();if(modal.kind==='hatch'&&modal.preview)overlays.querySelector('.hatch-baby')?.addEventListener('animationend',()=>{const status=overlays.querySelector('[data-growth-status]');if(status)status.textContent='Your turtle has hatched.';},{once:true});}
function updateZoom(){zoom.scale=Math.max(1,Math.min(4,zoom.scale));const stage=document.getElementById('zoom-stage');if(!stage)return;const maxX=stage.clientWidth*(zoom.scale-1)/2,maxY=stage.clientHeight*(zoom.scale-1)/2;zoom.x=Math.max(-maxX,Math.min(maxX,zoom.x));zoom.y=Math.max(-maxY,Math.min(maxY,zoom.y));document.getElementById('zoom-image').style.transform=`translate(${zoom.x}px,${zoom.y}px) scale(${zoom.scale})`;document.getElementById('zoom-scale').textContent=Math.round(zoom.scale*100)+'%';const out=overlays.querySelector('[data-action="zoom-out"]'),inside=overlays.querySelector('[data-action="zoom-in"]'),focused=document.activeElement;out.disabled=zoom.scale<=1;inside.disabled=zoom.scale>=4;if(focused===out&&out.disabled)inside.focus({preventScroll:true});else if(focused===inside&&inside.disabled)out.focus({preventScroll:true});}
function attachZoom(){const stage=document.getElementById('zoom-stage'),pts=new Map();let baseline=null;const distance=()=>{const a=[...pts.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);};stage.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);baseline={...zoom,points:[...pts.values()],distance:pts.size===2?distance():0};});stage.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!baseline)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2&&baseline.distance){zoom.scale=baseline.scale*distance()/baseline.distance;}else if(pts.size===1&&zoom.scale>1){zoom.x=baseline.x+e.clientX-baseline.points[0].x;zoom.y=baseline.y+e.clientY-baseline.points[0].y;}updateZoom();});const end=e=>{pts.delete(e.pointerId);baseline=pts.size?{...zoom,points:[...pts.values()],distance:0}:null;};stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('wheel',e=>{e.preventDefault();zoom.scale+=e.deltaY<0?.15:-.15;updateZoom();},{passive:false});updateZoom();}
function seedDemo(){if(busy)return;closeDialog();const next=emptyState();next.pass=true;next.onboardingDone=true;cards.slice(0,5).forEach((c,i)=>next.learning[c.id]={lastRating:i<3?'learn':'know',knownStreak:i<3?0:1,dueDate:plusDays(dateKey(),i<4?-1:3),lastRatedAt:new Date(Date.now()-i*1000).toISOString()});if(save(next,seedDemo)){goto('review');toast('샘플 복습 상태로 전환했습니다.');}}
function confirmReset(){if(modal?.kind!=='reset')return;const next={...emptyState(),pass:state.pass};const commit=()=>{if(save(next,commit,{allowReadReset:true})){closeDialog();practiced=false;goto('welcome');}};commit();}
function resetDemo(){if(busy)return;if(readFailure){showDialog({kind:'reset'});return;}closeDialog();if(save(emptyState(),resetDemo)){practiced=false;goto('welcome');toast('처음부터 체험할 수 있습니다.');}}
function preview(target){if(busy)return;closeDialog();if(target==='practice')practiced=false;if(target==='study'||target==='issue'){if(state.session?.status!=='active'){start('normal','home');if(state.session?.status!=='active'){seedDemo();start('normal','home');}}if(target==='issue'){goto('issue');return;}goto('study');return;}if(target==='result'){if(state.session?.status!=='completed'){const next=structuredClone(state);const list=cards.slice(0,10);next.session={id:'preview-result',contentVersion:pack.version,mode:'normal',origin:'home',referenceDate:dateKey(),queue:list.map((c,i)=>({id:c.id,status:'rated',rating:i<4?'learn':'know'})),cursor:list.length,status:'completed',undo:null};if(!save(next,()=>preview(target)))return;}goto('result');return;}goto(target);}
function photoDemo(){if(busy)return;closeDialog();preview('study');photoError=true;render();toast('사진 오류 상태를 체험합니다.');}
function back(){if(busy)return;if(screen==='travel'&&!modal){travelBack();return;}if(coachActive&&!coachRoot.hidden){stopCoach();return;}if(modal){if(modal.kind==='read')return;closeDialog();return;}if(['study','practice','recall'].includes(screen)&&revealed){reveal(false);return;}if(screen==='home'||screen==='welcome')return;if(screen==='study'){goto(state.session?.origin||'home');toast('Progress saved');}else if(screen==='recall')goto('result');else if(screen==='issue')issueBack();else if(screen==='practice')goto('home');else if(screen==='credits')goto('settings');else if(screen==='settings')goto(settingsOrigin,{restoreScroll:true});else if(screen==='mission')goto('travel-plan');else if(screen==='mission-result')goto('home');else if(screen==='reference')goto(referenceOrigin);else if(screen==='mission-outline')goto(missionOutlineOrigin);else if(screen==='bundle')goto(bundleFromPlan?'travel-plan':bundleFromPractice?'daily-practice':bundleFromHome?'home':'packs');else if(screen==='daily-practice')goto(practiceBackTarget());else if(screen==='pass')goto(passOrigin==='pass'?'home':passOrigin);else goto('home');}
let issueWasRevealed=false;
function issueBack(){screen='study';revealed=issueWasRevealed;selectedIssue='';history.pushState({screen},'',location.href);render();}
async function copyIssue(){const c=current()||cards[0];const text=`Issue: ${selectedIssue} / Korean: ${c.korean} / Expression: ${c.id} / Image: ${c.imageId} / App: ${pack.appVersion} / Content: ${pack.version}`;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const input=document.createElement('textarea');input.value=text;input.style.cssText='position:fixed;opacity:0';document.body.append(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok)throw Error('Clipboard unavailable');}toast('Copied. Nothing has been sent.');}catch{toast('Couldn’t copy. Try again.');}}
function action(name,el){if(busy)return;switch(name){case'mission-results':goto('mission-result');break;case'mission-start':startMission();break;case'mission-review':startMission(true);break;case'mission-resume':goto('mission');break;case'mission-exit':goto('travel-plan');break;case'mission-answer':missionAnswer(el.dataset.choice);break;case'mission-hint':missionHint();break;case'mission-next':missionNext();break;case'mission-finish':finishMission();break;case'mission-photo':missionPhotoFull=!missionPhotoFull;render();break;case'mission-photo-retry':missionPhotoFailed=false;render();break;case'travel-plan':goto('travel-plan');break;case'mission-outline':missionOutlineOrigin=screen==='bundle'?'bundle':screen==='home'?'home':'travel-plan';if(el?.dataset.mission)selectedMissionId=el.dataset.mission;goto('mission-outline');break;case'mission-category':setMissionCategory(el.dataset.category);break;case'reference':referenceOrigin=screen;referenceBundle=el?.dataset.bundle||null;goto('reference');break;case'reference-back':goto(referenceOrigin);break;case'travel-open':openTravel();break;case'travel-next':travelNext();break;case'travel-save':saveTravel();break;case'travel-back':travelBack();break;case'travel-later':if(!state.onboardingDone&&!transact(s=>s.onboardingDone=true,()=>action('travel-later')))break;travelDraft=null;goto(travelOrigin);queueMicrotask(tryAutoCoach);break;case'quiz-retry':retryQuiz();break;case'quiz-photo':toggleQuizPhoto(el);break;case'quiz-resume':openQuiz();break;case'quiz-answer':answerQuiz(el.dataset.choice);break;case'quiz-next':nextQuiz();break;case'coach-skip-start':if(!state.onboardingDone&&!transact(s=>s.onboardingDone=true,()=>action('coach-skip-start')))break;goto('home');break;case'review-mode':if(['review_due','review_difficult'].includes(el.dataset.mode)){reviewChoice=el.dataset.mode;render();app.querySelector(`[data-mode="${reviewChoice}"]`)?.focus({preventScroll:true});}break;case'hatch-demo':closeDialog();showDialog({kind:'hatch-preview'});break;case'hatch-demo-play':closeDialog();showDialog({kind:'hatch',from:0,to:1,preview:true});break;case'start-suggested':start('normal','home',false,el.dataset.bundle);break;case'calendar-arrival':if(plannedArrival())showCalendarMonth(plannedArrival().slice(0,7),'calendar-arrival');break;case'calendar-today':showCalendarMonth(NubigoTravel.koreaDay().slice(0,7),'calendar-today');break;case'calendar-prev':moveCalendar(-1);break;case'calendar-next':moveCalendar(1);break;case'pack-category':setPackCategory(el.dataset.category);break;case'reset-pack-filters':packCategory='all';setPackCategory('all');clearPackSearch();break;case'finish-pack-search':finishPackSearch();break;case'clear-pack-search':clearPackSearch();break;case'toggle-meaning':reveal(!revealed);break;case'daily-practice':openDailyPractice();break;case'practice-origin':goto(practiceBackTarget());break;case'practice-return':goto('daily-practice');break;case'practice-bundle':if(!state.pass){openPass('home');break;}if(bundleById(el?.dataset.bundle)){selectedBundle=el.dataset.bundle;bundleFromPacks=false;bundleFromPractice=true;bundleFromHome=false;goto('bundle');}break;case'begin-recall':beginRecall();break;case'next-recall':nextRecall();break;case'exit-recall':goto('result');break;case'sync-control':requestWriter(true);break;case'choose-packs':choosePacks();break;case'packs':if(el?.dataset.resetSearch==='true')packSearch='';goto('packs');break;case'practice':beginCoach();break;case'guide-replay':beginCoach();break;case'welcome':goto('welcome');break;case'home':openTab('home',el);break;case'result-home':goto('home');break;case'open-bundle':bundleFromPlan=screen==='travel-plan';bundleFromPractice=false;bundleFromPacks=screen==='packs';bundleFromHome=screen==='home';selectedBundle=el.dataset.bundle;goto('bundle');break;case'bundle':goto('bundle');break;case'start-bundle':start('normal','home',false,selectedBundle);break;case'photo-view':togglePhotoView();break;case'reward-turtle':closeDialog();goto('turtle');break;case'turtle':openTab('turtle',el);break;case'pass':openPass();break;case'activate-pass':changePass(true);break;case'end-pass':changePass(false);break;case'feed':feed();break;case'feed-all':feed(true);break;case'food-demo':foodDemo();break;case'turtle-zoom':showDialog({kind:'turtle-zoom'});break;case'review':openTab('review',el);break;case'settings':goto('settings');break;case'settings-origin':goto(settingsOrigin,{restoreScroll:true});break;case'start':start('normal','home');break;case'due':start('review_due','review');break;case'difficult':start('review_difficult','review');break;case'resume':resume();break;case'retry-unavailable':retryUnavailable();break;case'close-session':goto(state.session?.origin||'home');toast('Progress saved');break;case'learn':rate('learn');break;case'know':rate('know');break;case'show':reveal(true);break;case'hide':reveal(false);break;case'audio':speak();break;case'audio-settings':openAudioSettings();break;case'undo':undo();break;case'zoom':zoom={scale:1,x:0,y:0};showDialog({kind:'zoom'});break;case'zoom-in':zoom.scale+=.5;updateZoom();break;case'zoom-out':zoom.scale-=.5;updateZoom();break;case'cancel':closeDialog();break;case'modal-resume':closeDialog();resume();break;case'modal-new':{const {mode,origin,bundleId}=modal;closeDialog();start(mode,origin,true,bundleId);break;}case'reset':showDialog({kind:'reset'});break;case'confirm-reset':confirmReset();break;case'toggle-audio':toggleAutoAudio();break;case'credits':goto('credits');break;case'issue':issueWasRevealed=revealed;goto('issue');break;case'issue-back':issueBack();break;case'select-issue':selectIssue(el.dataset.value);break;case'copy':copyIssue();break;case'retry-photo':photoError=false;render();break;case'skip':skip();break;case'retry-write':{const fn=modal.retry;closeDialog();fn?.();break;}case'retry-read':closeDialog();if(load())goto(state.onboardingDone?'home':'welcome');else showDialog({kind:'read'});break;case'read-settings':closeDialog();goto('settings');break;case'seed':seedDemo();break;case'photo-demo':photoDemo();break;case'demo-reset':resetDemo();break;case'tool-open':preview(document.getElementById('modal-picker').value);break;}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled){e.preventDefault();action(b.dataset.action,b);}else if(e.target.classList.contains('overlay-backdrop')&&modal?.kind!=='read')closeDialog();});
app.addEventListener('focusin',e=>{if(e.target.closest('.pack-search')){syncPackSearchMode();if(e.target.id==='pack-search')app.querySelector('.packs-page .scroll')?.scrollTo(0,0);}});
app.addEventListener('focusout',e=>{if(e.target.closest('.pack-search'))queueMicrotask(syncPackSearchMode);});
app.addEventListener('pointerdown',e=>{if(e.target.closest('.pack-search [data-action="clear-pack-search"]'))e.preventDefault();});
app.addEventListener('input',e=>{if(e.target.id==='pack-search')updatePackSearch(e.target.value);});
app.addEventListener('keydown',e=>{
 if(!modal&&e.target.id==='pack-search'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.stopPropagation();finishPackSearch();return;}
 if(!modal&&e.target.id==='pack-search'&&e.key==='Escape'&&packSearch){e.preventDefault();e.stopPropagation();clearPackSearch();return;}
 if(modal||screen!=='issue'||!e.target.matches('[data-action="select-issue"]'))return;
 const options=[...app.querySelectorAll('[data-action="select-issue"]')],index=options.indexOf(e.target);
 let next;if(e.key==='ArrowDown'||e.key==='ArrowRight')next=(index+1)%options.length;
 else if(e.key==='ArrowUp'||e.key==='ArrowLeft')next=(index+options.length-1)%options.length;
 else if(e.key==='Home')next=0;else if(e.key==='End')next=options.length-1;else return;
 e.preventDefault();selectIssue(options[next].dataset.value);options[next].focus();
});
document.getElementById('screen-picker').addEventListener('change',e=>{if(e.target.value)preview(e.target.value);});document.getElementById('seed-review').onclick=seedDemo;document.getElementById('simulate-photo').onclick=photoDemo;document.getElementById('prototype-reset').onclick=resetDemo;document.getElementById('food-demo').onclick=foodDemo;document.getElementById('hatch-demo').onclick=()=>action('hatch-demo');document.getElementById('mobile-tools').onclick=()=>showDialog({kind:'tools'});document.querySelector('.studio-brand').onclick=e=>{e.preventDefault();preview('home');};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back();}if(modal&&e.key==='Tab'){const items=[...overlays.querySelectorAll('button:not(:disabled),a[href],select:not(:disabled),[tabindex]')].filter(n=>n.tabIndex>=0&&n.getClientRects().length&&!n.closest('[hidden],[inert]'));if(!items.length){e.preventDefault();return;}const first=items[0],last=items.at(-1);if(!items.includes(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
window.addEventListener('resize',positionTarget);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio();else refreshBrowseScreen();lastTick=performance.now();lastWall=Date.now();lastActivity=0;});
window.addEventListener('popstate',e=>{if(busy)return;if(screen==='travel'&&!modal){travelBack();return;}if(coachActive&&!coachRoot.hidden){stopCoach();history.pushState({screen},'',location.href);return;}if(modal){back();history.pushState({screen},'',location.href);return;}if(['study','recall','practice'].includes(screen)&&revealed){reveal(false);history.pushState({screen},'',location.href);return;}let target=e.state?.screen||'home';if(target==='quiz'&&!quizPending())target='home';if(target==='recall'&&(!state.pass||!recall||recall.done||recall.sessionId!==state.session?.id))target=state.session?.status==='completed'?'result':'home';if(target==='study'&&state.session?.status!=='active')target='home';if(target==='result'&&state.session?.status!=='completed')target='home';goto(target,{historyEntry:false});});
document.getElementById('editorial-buddy')?.insertAdjacentHTML('afterbegin',buddy());
// Show once per document launch, never on tab changes or resume.
const launchSplash=document.getElementById('launch-splash');
if(launchSplash){
 const launchContent=[document.getElementById('app'),document.getElementById('overlay-root'),document.getElementById('sync-notice')];
 launchContent.forEach(node=>{if(node)node.inert=true;});
 setTimeout(()=>{
  launchSplash.classList.add('is-leaving');
  setTimeout(()=>{launchSplash.remove();launchContent.forEach(node=>{if(node)node.inert=false;});tryAutoCoach();},matchMedia('(prefers-reduced-motion: reduce)').matches?0:240);
 },1200);
}
requestWriter();
// Contextual coach marks use real controls and never synthesize a learning action.
let coachActive=false,coachInformational=false,coachTarget=null,coachFrame=0;
const coachRoot=document.createElement('div');coachRoot.id='coach-root';coachRoot.hidden=true;document.body.append(coachRoot);
const freshCoach=()=>({home:0,learn:0,reward:0,review:0,dismissed:false});
function tryAutoCoach(){if(screen==='travel')return;if(document.getElementById('launch-splash')||!writerReady||syncNeedsReload||readFailure||modal||coachActive)return;if(state.coachVersion!==2||!state.coachProgress){if(!transact(s=>{s.onboardingDone=true;s.coachVersion=2;s.coachProgress=freshCoach();},tryAutoCoach))return;}if(!state.coachProgress?.dismissed){coachActive=true;queueCoach();}}
function beginCoach(){if(!transact(s=>{s.onboardingDone=true;s.coachVersion=2;s.coachProgress=freshCoach();},beginCoach))return;coachActive=true;goto('home');queueCoach();}
function setCoach(section,value){if(!coachActive||!state.coachProgress)return false;const saved=transact(s=>s.coachProgress[section]=value,()=>setCoach(section,value));if(saved)queueCoach();return saved;}
function stopCoach(){if(!setCoach('dismissed',true))return;coachActive=false;document.body.classList.remove('coach-calendar-compact');coachRoot.hidden=true;coachRoot.innerHTML='';coachTarget?.focus?.({preventScroll:true});}
function queueCoach(){cancelAnimationFrame(coachFrame);coachFrame=requestAnimationFrame(drawCoach);}
// CSS transforms do not trigger ResizeObserver. Follow the actual target while
// the meaning sheet animates, and redraw only when its geometry changes.
let coachTrackingFrame=0,coachGeometry='';
function trackCoachGeometry(){
 cancelAnimationFrame(coachTrackingFrame);
 const measure=()=>{if(!coachActive||coachRoot.hidden||!coachTarget?.isConnected)return;
  const nodes=[coachTarget,document.querySelector('.device')];
  const geometry=nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10).join(',');}).join('|');
  if(geometry!==coachGeometry){coachGeometry=geometry;queueCoach();}
  coachTrackingFrame=requestAnimationFrame(measure);
 };
 coachTrackingFrame=requestAnimationFrame(measure);
}

function drawCoach(){
 const focusedControl=coachRoot.contains(document.activeElement)?document.activeElement.dataset.coach:null;
 coachRoot.hidden=true;if(document.getElementById('launch-splash')||!coachActive||modal||busy||photoError||readFailure||syncNeedsReload||!writerReady){document.body.classList.remove('coach-calendar-compact');return;}
 let target,text,ack=false,section='',index=0,total=0;
 const progress=state.coachProgress||freshCoach(),pick=q=>app.querySelector(q),startTarget=()=>pick('[data-action="mission-resume"]')||pick('[data-action="resume"]')||pick('[data-action="start-suggested"]')||pick('[data-action="packs"]');
 if(screen==='home'&&progress.home<3){section='home';index=progress.home;total=3;ack=true;
  target=index===0?startTarget():index===1?(pick('.home-study-heading')||pick('[data-action="packs"]')):pick('.turtle-home-card');
  text=index===0?'Learn Korean by reading real signs.':index===1?'Choose a pack for places like airports or cafes.':state.pass?(state.turtle.fed?'Finish a session for a shell stamp and a leaf to grow your turtle.':'Finish a session for a shell stamp and a leaf. Your first leaf hatches the egg.'):'Finish a session to stamp your calendar.';
 }else if(screen==='study'&&progress.learn<3){section='learn';index=progress.learn;total=3;
  if(index===0&&revealed){setCoach('learn',1);return;}
  if(index===1&&!revealed){target=pick('[data-action="toggle-meaning"]');text='Open the meaning to try the pronunciation.';}
  else{target=index===0?pick('[data-action="toggle-meaning"]'):index===1?pick('[data-action="audio"]'):pick('.rating-buttons');text=index===0?'Reveal the meaning here.':index===1?'Tap to hear the Korean pronunciation.':'Choose “Learn again” or “Know it”.';}
 }else if(screen==='result'&&progress.learn===3&&progress.reward<2&&state.session?.studyCompletedDate){target=pick('[data-action="result-home"]');text='Return home to see what you earned.';}
 else if(screen==='home'&&progress.learn===3&&progress.reward<2&&Object.values(state.daily).some(d=>d.studyCompleted)){
  section='reward';index=progress.reward;total=state.pass?2:1;
  if(index===0){target=pick('.study-calendar');text='Your completed session earned a shell stamp.';ack=true;}
  else if(state.pass&&state.turtle.food>0){target=pick('[data-action="feed"]');text=state.turtle.fed?'Give your leaf to help your turtle grow.':'Give your first leaf to hatch your turtle.';}
  else{setCoach('reward',2);return;}
 }else if(screen==='home'&&progress.home===3&&progress.learn===3&&progress.review===0&&pick('.home-review-entry')){section='review';index=0;total=1;target=pick('.home-review-entry');text='Signs to revisit appear here.';ack=true;}
 else if(screen==='home'&&progress.home===3&&progress.learn<3&&state.session?.status==='active'){target=startTarget();text='Continue your session to pick up the guide.';}
 const compactCalendar=innerHeight<480&&((section==='home'&&index===2)||(section==='reward'&&index===0));
 document.body.classList.toggle('coach-calendar-compact',compactCalendar);
 if(!target)return;
 if(compactCalendar)target=pick(section==='reward'?'.calendar-day.is-complete':'.calendar-day.is-today')||pick('.calendar-heading')||target;
 const r=target.getBoundingClientRect();if(!r.width||!r.height)return;
 if(r.height<innerHeight-16&&(r.top < -1 || r.bottom > innerHeight+1)){target.scrollIntoView({block:'center',behavior:'instant'});queueCoach();return;}
 coachTarget=target;coachInformational=ack;
 const dr=document.querySelector('.device').getBoundingClientRect(),bounds={left:Math.max(0,dr.left),top:Math.max(0,dr.top),right:Math.min(innerWidth,dr.right),bottom:Math.min(innerHeight,dr.bottom)};
 const rectPath=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);return `M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;};
 const targets=target.matches('.rating-buttons')?[...target.querySelectorAll('button')]:[target];
 const holes=targets.map(t=>{const a=t.getBoundingClientRect(),radius=parseFloat(getComputedStyle(t).borderTopLeftRadius)||0;return {x:a.left-2,y:a.top-2,w:a.width+4,h:a.height+4,r:radius+2};});
 const outer=rectPath(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,parseFloat(getComputedStyle(document.querySelector('.device')).borderTopLeftRadius)||0),cutouts=holes.map(a=>rectPath(a.x,a.y,a.w,a.h,a.r)).join(' ');
 const alignment=section==='home'&&index===1?(target.closest('.home-focus')||target):null;
 const ar=alignment?.getBoundingClientRect(),left=Math.max(bounds.left+12,ar?.left??bounds.left+12),right=Math.min(bounds.right-12,ar?.right??bounds.right-12);
 const tw=alignment?right-left:Math.min(280,bounds.right-bounds.left-24),tx=alignment?left:Math.max(bounds.left+12,Math.min(bounds.right-tw-12,r.left+r.width/2-tw/2));
 coachRoot.innerHTML=`<svg class="coach-mask" width="100%" height="100%" aria-hidden="true"><path d="${outer} ${cutouts}" fill="rgba(15,27,16,.65)" fill-rule="evenodd" pointer-events="fill"/>${holes.map(a=>`<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="${a.r}" fill="${ack?'transparent':'none'}" stroke="#c4f38d" stroke-width="2" pointer-events="${ack?'all':'none'}"/>`).join('')}</svg><section class="coach-note" role="dialog" aria-label="App hint" style="left:${tx}px;width:${tw}px"><small class="coach-progress">${section?`${({home:'Home',learn:'Learning',reward:'Reward',review:'Review'})[section]} · ${index+1} / ${total}`:'Your guide'}</small><p>${text}</p><div>${section&&index>0?'<button data-coach="prev">Back</button>':''}${ack?`<button data-coach="next">${index+1===total?'Got it':'Next'}</button>`:''}<button data-coach="skip">Skip guide</button></div></section>`;
 coachRoot.hidden=false;const note=coachRoot.querySelector('.coach-note'),nh=note.offsetHeight;
 const nt=r.top-bounds.top>=nh+16?r.top-nh-14:r.bottom+14;note.style.top=`${Math.max(bounds.top+8,Math.min(bounds.bottom-nh-8,nt))}px`;
 if(focusedControl)coachRoot.querySelector(`[data-coach="${focusedControl}"]`)?.focus({preventScroll:true});
 trackCoachGeometry();
 coachRoot.querySelector('[data-coach="skip"]').onclick=stopCoach;
 coachRoot.querySelector('[data-coach="prev"]')?.addEventListener('click',()=>{if(setCoach(section,index-1)&&section==='learn'&&index===1)reveal(false);});
 coachRoot.querySelector('[data-coach="next"]')?.addEventListener('click',()=>{setCoach(section,section==='reward'&&!state.pass?2:index+1);});
}
new MutationObserver(queueCoach).observe(app,{childList:true,subtree:true});
new MutationObserver(queueCoach).observe(overlays,{childList:true,subtree:true});
new ResizeObserver(queueCoach).observe(app);window.visualViewport?.addEventListener('resize',queueCoach);window.visualViewport?.addEventListener('scroll',queueCoach);window.addEventListener('resize',queueCoach);document.addEventListener('scroll',queueCoach,true);
app.addEventListener('click',e=>{if(coachActive&&!coachRoot.hidden&&(coachInformational||!coachTarget?.contains(e.target))){e.preventDefault();e.stopImmediatePropagation();}},true);
app.addEventListener('click',e=>{if(coachActive&&screen==='study'&&state.coachProgress?.learn===1&&e.target.closest('[data-action="audio"]'))setCoach('learn',2);});
document.addEventListener('keydown',e=>{if(!coachActive||coachRoot.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stopCoach();}if(e.key==='Tab'){const targets=[...(coachInformational?[]:coachTarget?.matches('button')?[coachTarget]:coachTarget?.querySelectorAll('button:not(:disabled)')||[]),...coachRoot.querySelectorAll('button')];if(!targets.length)return;e.preventDefault();const i=targets.indexOf(document.activeElement);targets[(i+(e.shiftKey?-1:1)+targets.length)%targets.length].focus({preventScroll:true});}},true);

const loaded=load();const firstTravelSetup=loaded&&storageSnapshot===null;screen=firstTravelSetup?'travel':'home';if(firstTravelSetup){travelFirst=true;travelStep=0;travelDraft={status:'undecided',arrivalDate:null,interests:[]};}history.replaceState({screen},'',location.href);render();if(!loaded)showDialog({kind:'read'});
document.addEventListener('pointerdown',recordActivity);document.addEventListener('pointermove',e=>{if(e.buttons)recordActivity();});document.addEventListener('wheel',recordActivity,{passive:true});document.addEventListener('keydown',recordActivity);setInterval(tickLearning,1000);
document.addEventListener('nubigo-language-change',()=>{if(screen==='travel')travelInput();const y=app.querySelector('.scroll')?.scrollTop||0;render();const sc=app.querySelector('.scroll');if(sc)sc.scrollTop=y;document.getElementById('app-language')?.focus({preventScroll:true});});
window.SignKorean={handleBack:()=>{if(coachActive&&!coachRoot.hidden){stopCoach();return true;}if(screen==='home'&&!modal&&!busy)return false;back();return true;},getState:()=>structuredClone(state),getScreen:()=>screen,dateKey,plusDays,candidates:()=>candidates().map(c=>c.id)};
})();
