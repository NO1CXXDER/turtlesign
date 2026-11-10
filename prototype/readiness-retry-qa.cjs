const{chromium}=require('playwright'),assert=require('assert/strict'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{for(const pass of [false,true]){
 const p=await b.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('www/index.html')).href);
 await p.evaluate(pass=>{const s=SignKorean.getState();s.onboardingDone=true;s.coachVersion=2;s.coachProgress={home:3,learn:3,reward:2,review:1,dismissed:true};s.pass=pass;localStorage.setItem('sign-korean-design-v02',JSON.stringify(s))},pass);await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});
 const act=a=>p.locator(`[data-action="${a}"]:not(:disabled)`).first().click();await act('start-suggested');const count=await p.evaluate(()=>SignKorean.getState().session.queue.length);
 for(let i=0;i<count;i++){await p.waitForFunction(()=>document.querySelector('.image-frame img')?.naturalWidth>0);await act('know');}
 await p.waitForFunction(()=>SignKorean.getScreen()==='quiz');let s=await p.evaluate(()=>SignKorean.getState());assert.equal(s.session.quiz.questions.length,count);assert(!s.session.studyCompletedDate);assert.equal(s.turtle.food,0);assert(!Object.values(s.daily).some(d=>d.studyCompleted));
 const wrong=s.session.quiz.questions[0].options.find(id=>id!==s.session.quiz.questions[0].id),first=s.session.quiz.questions[0].id;
 await p.locator(`[data-choice="${wrong}"]`).click();assert.equal(await p.locator('.quiz-feedback').isVisible(),true);await p.screenshot({path:`/tmp/session-quiz-${pass}.png`});
 await act('home');assert(await p.locator('[data-action="quiz-resume"]').isVisible());await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});await act('quiz-resume');assert.equal(await p.locator('[data-action="quiz-answer"]:disabled').count(),3);await act('quiz-next');
 for(let i=1;i<count;i++){s=await p.evaluate(()=>SignKorean.getState());const q=s.session.quiz.questions[s.session.quiz.index];await p.locator(`[data-choice="${q.id}"]`).click();await act('quiz-next');}
 await p.waitForFunction(()=>SignKorean.getScreen()==='result');s=await p.evaluate(()=>SignKorean.getState());assert(s.session.quiz.completed);assert(s.session.studyCompletedDate);assert.equal(s.turtle.food,pass?1:0);assert.equal(s.learning[first].lastRating,'learn');assert.equal(s.learning[first].knownStreak,0);assert.match(await p.locator('.quiz-score').innerText(),new RegExp(`${count-1} / ${count}`));assert.equal(s.learning[first].quizCorrect,false);
 const quota=JSON.stringify(s.studyQuota),food=s.turtle.food,completed=s.session.studyCompletedDate;
 
 await act('quiz-retry');
 if(!pass){await p.waitForFunction(()=>SignKorean.getScreen()==='pass');assert.equal(await p.evaluate(()=>SignKorean.getState().session.quiz.completed),true);}
 else{
  s=await p.evaluate(()=>SignKorean.getState());assert.equal(s.session.quiz.questions.length,1);assert.equal(s.session.quiz.questions[0].id,first);
  await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});await act('quiz-resume');
  s=await p.evaluate(()=>SignKorean.getState());await p.locator(`[data-choice="${s.session.quiz.questions[0].id}"]`).click();await act('quiz-next');
  s=await p.evaluate(()=>SignKorean.getState());assert.equal(s.learning[first].quizCorrect,true);assert.equal(s.turtle.food,food);assert.equal(JSON.stringify(s.studyQuota),quota);assert.equal(s.session.studyCompletedDate,completed);assert.equal(s.session.quiz.originalScore.correct,count-1);assert.equal(await p.locator('[data-action="quiz-retry"]').count(),0);
  await p.screenshot({path:'/tmp/nubigo-retry-result.png',fullPage:true});
  await act('result-home');
  assert.equal(await p.locator('.readiness-row progress').first().getAttribute('value'),String(count));
  for(const lang of ['en','ja','zh-CN','zh-TW','zh-HK']){
   await p.evaluate(lang=>localStorage.setItem('nubigo-ui-language',lang),lang);await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});
   assert.equal(await p.locator('.readiness-row progress').first().getAttribute('value'),String(count));
   assert(await p.locator('.travel-readiness').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await p.locator('[data-home-panel="1"]').click();await p.setViewportSize({width:320,height:800});await p.locator('.travel-readiness').evaluate(el=>{el.closest('.scroll').scrollTop+=el.getBoundingClientRect().top-el.closest('.scroll').getBoundingClientRect().top;});await p.locator('.travel-readiness').screenshot({path:`/tmp/nubigo-readiness-${lang}.png`});
  }
 }
 assert.deepEqual(errors,[]);await p.close();
}console.log('PASS readiness, free gate, missed-only retry, reload/resume, unchanged quota/rewards, original score, five-language layout');}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
