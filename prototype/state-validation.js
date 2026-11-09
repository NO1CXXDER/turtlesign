'use strict';
// Validate saved records before rendering or writing. Never discard fields or repair raw storage here.
function validateSavedState(d,knownIds,expressionImages){
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const text=v=>typeof v==='string'&&v.trim().length>0;
 const integer=v=>Number.isSafeInteger(v)&&v>=0;
 const expression=v=>typeof v==='string'&&/^exp_\d{3,}$/.test(v);
 const rating=v=>v==='learn'||v==='know';
 const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const [y,m,day]=v.split('-').map(Number),x=new Date(Date.UTC(y,m-1,day));return y>=1000&&x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===day;};
 const timestamp=v=>text(v)&&Number.isFinite(new Date(v).getTime());
 const check=(ok,label)=>{if(!ok)throw Error(`Invalid saved ${label}`);};
 const learning=(value,label)=>{check(record(value),label);if(value.quizCorrect!==undefined)check(typeof value.quizCorrect==='boolean',`${label} quiz result`);check(rating(value.lastRating),`${label} rating`);check(integer(value.knownStreak),`${label} streak`);check(date(value.dueDate),`${label} due date`);check(timestamp(value.lastRatedAt),`${label} timestamp`);if(value.lastImageId!==undefined)check(typeof value.lastImageId==='string'&&/^photo-\d+\.jpg$/.test(value.lastImageId),`${label} image`);if(value.lastKnownAdvanceDate!==undefined&&value.lastKnownAdvanceDate!==null)check(date(value.lastKnownAdvanceDate),`${label} advance date`);};
 check(record(d)&&d.schema===1,'schema');
 if(d.travel!==undefined&&d.travel!==null){const t=d.travel;
  check(record(t)&&t.version===1&&['planned','undecided','in-korea'].includes(t.status),'travel profile');
  check(t.status==='planned'?date(t.arrivalDate):t.arrivalDate===null,'travel arrival date');
  check(Array.isArray(t.interests)&&new Set(t.interests).size===t.interests.length&&t.interests.every(x=>['transport','food','shopping','stay','help'].includes(x)),'travel interests');
  check(timestamp(t.updatedAt),'travel timestamp');
 }
 if(d.studyQuota!==undefined){const q=d.studyQuota;check(record(q)&&q.version===1&&q.timezone==='Asia/Seoul'&&record(q.used),'study quota');for(const [day,id] of Object.entries(q.used))check(date(day)&&text(id),'study quota entry');}
 if(d.missionSession!=null||d.missionResults!==undefined||d.leafLedger!==undefined)NubigoMissions.validate(d,knownIds,expressionImages);
 check(typeof d.onboardingDone==='boolean','onboarding');if(d.coachProgress!==undefined){check(record(d.coachProgress),'coach progress');for(const [k,max] of Object.entries({home:3,learn:3,reward:2,review:1}))check(integer(d.coachProgress[k])&&d.coachProgress[k]<=max,'coach step');check(typeof d.coachProgress.dismissed==='boolean','coach dismissed');}if(d.coachVersion!==undefined)check(Number.isSafeInteger(d.coachVersion)&&d.coachVersion>=0,'coach version');
 for(const key of ['pass','autoAudio'])if(d[key]!==undefined)check(typeof d[key]==='boolean',key);
 check(record(d.learning),'learning map');
 for(const [id,value] of Object.entries(d.learning)){check(expression(id),'learning ID');learning(value,'learning record');}
 if(d.daily!==undefined){check(record(d.daily),'daily map');for(const [day,value] of Object.entries(d.daily)){check(date(day)&&record(value),'daily record');if(value.activeMs!==undefined)check(typeof value.activeMs==='number'&&Number.isFinite(value.activeMs)&&value.activeMs>=0&&value.activeMs<=Number.MAX_SAFE_INTEGER,'study time');if(value.studyCompleted!==undefined)check(typeof value.studyCompleted==='boolean','daily study flag');if(value.foodGranted!==undefined)check(typeof value.foodGranted==='boolean','daily food flag');if(value.freeSessionId!==undefined)check(text(value.freeSessionId),'daily session');}}
 if(d.turtle!==undefined)check(record(d.turtle)&&integer(d.turtle.food)&&integer(d.turtle.fed),'turtle');
 check(Array.isArray(d.events),'events');const events=new Map();
 for(const e of d.events){check(record(e)&&text(e.id)&&!events.has(e.id),'event ID');check(text(e.sessionId)&&integer(e.position)&&expression(e.expressionId)&&rating(e.rating),'event');if(e.reverted!==undefined)check(typeof e.reverted==='boolean','event reversal');if(e.ratedAt!==undefined)check(timestamp(e.ratedAt),'event time');if(e.ratingDate!==undefined)check(date(e.ratingDate),'event date');events.set(e.id,e);}
 if(d.session===undefined||d.session===null)return;
 const s=d.session;
 if(s.studyCompletedDate!==undefined)check(date(s.studyCompletedDate),'session completion date');
 if(s.leafRewardSettled!==undefined)check(typeof s.leafRewardSettled==='boolean','session reward marker');
 check(record(s)&&text(s.id)&&['normal','review_due','review_difficult'].includes(s.mode)&&date(s.referenceDate),'session');
 if(s.origin!==undefined)check(['home','review'].includes(s.origin),'session origin');
 if(s.access!==undefined)check(['free','pass'].includes(s.access),'session access');
 if(s.bundleId!==undefined&&s.bundleId!==null)check(text(s.bundleId),'session bundle');
 if(s.contentVersion!==undefined)check(text(s.contentVersion),'session content version');
 check(Array.isArray(s.queue)&&s.queue.length<=10,'session queue');const queued=new Set();
 for(const q of s.queue){check(record(q)&&expression(q.id)&&knownIds.has(q.id)&&!queued.has(q.id),'queued ID');queued.add(q.id);if(q.imageId!==undefined)check(text(q.imageId)&&expressionImages?.get(q.id)?.has(q.imageId),'queued image');check(['pending','rated','skipped'].includes(q.status),'queued status');if(q.status==='rated'||q.rating!==undefined)check(rating(q.rating),'queued rating');if(q.dueDate!==undefined)check(date(q.dueDate),'queued review date');if(q.skipReason!==undefined)check(text(q.skipReason),'skip reason');}
 check(integer(s.cursor)&&s.cursor<=s.queue.length,'session cursor');const pending=s.queue.findIndex(q=>q.status==='pending');
 check(pending<0?s.status==='completed'&&s.cursor===s.queue.length:s.status==='active'&&s.cursor===pending,'session position');
 if(s.quizRequired!==undefined)check(typeof s.quizRequired==='boolean','quiz requirement');
 if(s.quiz!==undefined){
  const quiz=s.quiz;check(record(quiz)&&Array.isArray(quiz.questions)&&quiz.questions.length<=s.queue.length&&integer(quiz.index)&&typeof quiz.completed==='boolean','quiz');
  if(quiz.retry!==undefined)check(typeof quiz.retry==='boolean','quiz retry');if(quiz.retry)check(record(quiz.originalScore)&&integer(quiz.originalScore.correct)&&integer(quiz.originalScore.total)&&quiz.originalScore.correct<=quiz.originalScore.total&&quiz.originalScore.total<=s.queue.length&&!!s.studyCompletedDate&&s.leafRewardSettled===true,'original quiz result');
  const ids=new Set();for(const q of quiz.questions){check(record(q)&&queued.has(q.id)&&!ids.has(q.id)&&s.queue.some(v=>v.id===q.id&&v.status==='rated'),'quiz expression');ids.add(q.id);check(Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=3&&new Set(q.options).size===q.options.length&&q.options.includes(q.id)&&q.options.every(id=>knownIds.has(id)),'quiz options');check(q.answer===null||q.options.includes(q.answer),'quiz answer');}
  check(quiz.questions.length?quiz.index<quiz.questions.length:quiz.index===0,'quiz index');
  check(!quiz.completed||(quiz.questions.length>0&&quiz.questions.every(q=>q.answer!==null)),'quiz completion');
  check(quiz.questions.every((q,i)=>i>=quiz.index||q.answer!==null),'quiz progress');
 }
 if(s.undo===undefined||s.undo===null)return;
 const u=s.undo;check(record(u)&&expression(u.id)&&integer(u.index)&&u.index<s.queue.length&&text(u.eventId),'undo');
 const q=s.queue[u.index],e=events.get(u.eventId);
 check(q.id===u.id&&q.status==='rated'&&e&&e.sessionId===s.id&&e.position===u.index&&e.expressionId===u.id&&e.rating===q.rating&&!e.reverted,'undo link');
 check(record(d.learning[u.id])&&d.learning[u.id].lastRating===q.rating,'undo current rating');
 if(u.previous!==null)learning(u.previous,'undo previous learning');
}
