/* Run against the local static server. Requires the workspace Playwright install. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const base=process.env.ATLAS_BASE_URL||'http://127.0.0.1:4173/design/uiux/index.html';
const results={screens:0,responsiveChecks:0,stateChecks:0,scenarioChecks:0,functional:[],issues:[],consoleErrors:[]};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 page.on('pageerror',error=>results.consoleErrors.push(error.message));
 await page.goto(base+'?capture=1#today');await page.evaluate(()=>document.fonts.ready);
 const catalog=await page.evaluate(()=>Atlas.catalog);
 const special=await page.evaluate(()=>Atlas.special);
 const icons=await page.evaluate(()=>Atlas.icons);
 fs.writeFileSync(path.join(ROOT,'catalog.json'),JSON.stringify({source:'SDD v0.4',screens:catalog,commonStates:await page.evaluate(()=>Atlas.common),specialStates:special},null,2)+'\n');
 fs.mkdirSync(path.join(ROOT,'assets/icons'),{recursive:true});
 for(const [id,d] of Object.entries(icons))fs.writeFileSync(path.join(ROOT,`assets/icons/${id}.svg`),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>\n`);
 const route=async(id)=>{await page.evaluate(id=>{location.hash=id;},id);await page.waitForFunction(id=>document.querySelector('#screen-select').value===id,id);};
 const reset=async()=>page.evaluate(()=>Atlas.reset());
 const action=async(id)=>page.locator(`[data-action="${id}"]`).click();
 const check=async(name,fn)=>{await reset();await fn();results.functional.push(name);};
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});
  for(const item of catalog){
   await route(item.id);await page.evaluate(()=>Atlas.setScenario('default'));
   const overflow=await page.evaluate(()=>{const main=document.querySelector('#app');return{body:document.documentElement.scrollWidth>innerWidth+1,app:main.scrollWidth>main.clientWidth+1};});
   if(overflow.body||overflow.app)results.issues.push({id:item.id,width,overflow});
   assert.equal(await page.locator('#screen-content h1').count(),1,`${item.id} needs one title`);
   const badRoutes=await page.locator('#app a[href^="#"]').evaluateAll((links,ids)=>links.map(a=>a.getAttribute('href').slice(1)).filter(id=>!ids.includes(id)),catalog.map(c=>c.id));
   assert.deepEqual(badRoutes,[],`broken routes on ${item.id}`);
   results.responsiveChecks++;
   if(width===390){await page.screenshot({path:path.join(ROOT,`screenshots/${item.id}.png`),fullPage:true});results.screens++;}
  }
 }
 await page.setViewportSize({width:390,height:844});
 for(const item of catalog){await route(item.id);for(const state of ['loading','empty','error','offline','submitting']){await page.evaluate(s=>Atlas.setScenario(s),state);assert.ok(await page.locator('#screen-content').innerText());results.stateChecks++;}await page.evaluate(()=>Atlas.setScenario('default'));}
 for(const [id,states] of Object.entries(special)){await route(id);for(const [state] of states){await page.evaluate(s=>Atlas.setScenario(s),state);assert.ok(await page.locator('#screen-content h1').count());await page.screenshot({path:path.join(ROOT,`screenshots/${id}--${state}.png`),fullPage:true});results.scenarioChecks++;}}
 await check('旅程表單：空白驗證、成果與基線保存',async()=>{await route('goal');await page.locator('[name=goal]').fill('');await page.locator('button[type=submit]').click();assert.match(await page.locator('.form-error').innerText(),/還沒有/);await page.locator('[name=goal]').fill('讓 1 位使用者完成任務');await page.locator('button[type=submit]').click();await page.waitForURL('**#baseline');assert.equal(await page.evaluate(()=>Atlas.getDemo().goal),'讓 1 位使用者完成任務');});
 await check('七種卡設定欄位及合法建立',async()=>{await route('card-create');for(const type of ['duration','punctual','quota','quantity','delivery','substitution','checklist']){await page.locator('[name=cardType]').selectOption(type);assert.ok((await page.locator('#card-fields').innerText()).length>0);}await page.locator('button[type=submit]').click();await page.waitForURL('**#schedule');assert.equal(await page.evaluate(()=>Atlas.getDemo().created.length),1);});
 await check('主支援限制：最多二張、不可與主卡重複',async()=>{await route('loadout');await page.locator('[value=read]').check();await page.locator('button[type=submit]').click();assert.match(await page.locator('.form-error').innerText(),/最多選 2/);await page.locator('[value=read]').uncheck();await page.locator('[name=main]').selectOption('quota');await page.locator('button[type=submit]').click();assert.match(await page.locator('.form-error').innerText(),/不能同時/);});
 await check('計時：繼續、暫停、達標與重送防護',async()=>{await route('timer');await action('timer-toggle');assert.equal(await page.evaluate(()=>Atlas.getDemo().timerRunning),true);await action('timer-toggle');assert.equal(await page.evaluate(()=>Atlas.getDemo().timerRunning),false);await action('timer-target');await route('result');await page.locator('button[type=submit]').click();await page.waitForURL('**#battle');assert.equal(await page.evaluate(()=>Atlas.getDemo().mainDone),true);const count=await page.evaluate(()=>Atlas.getDemo().events.length);await route('result');await page.locator('button[type=submit]').click();await page.waitForURL('**#log');assert.equal(await page.evaluate(()=>Atlas.getDemo().events.length),count);});
 await check('部分完成、明確未執行與未知分開',async()=>{await route('result');await page.locator('[name=minutes]').fill('18');await page.locator('button[type=submit]').click();await page.waitForURL('**#battle');assert.match(await page.locator('#screen-content').innerText(),/−4/);await reset();await route('result');await page.locator('[value=notdone]').check();await page.locator('button[type=submit]').click();await page.waitForURL('**#battle');assert.match(await page.locator('#screen-content').innerText(),/−8/);await reset();await route('result');await page.getByRole('link',{name:'先保留為待確認'}).click();assert.equal(await page.evaluate(()=>Atlas.getDemo().events.length),0);});
 await check('五分鐘首尾、07:05:01、跨午夜與 24:59',async()=>{const r=await page.evaluate(()=>{const t=Date.parse('2026-12-07T07:00:00+08:00'),m=Date.parse('2026-12-07T23:58:00+08:00');return [Atlas.rules.punctual(t,t),Atlas.rules.punctual(t+300000,t),Atlas.rules.punctual(t+301000,t),Atlas.rules.punctual(t-1,t),Atlas.rules.punctual(Date.parse('2026-12-08T00:03:00+08:00'),m),Atlas.rules.durationSuccess(1499),Atlas.rules.durationSuccess(1500)];});assert.deepEqual(r,[true,true,false,false,true,false,true]);await route('checkin');await page.evaluate(()=>Atlas.setScenario('early'));assert.equal(await page.locator('[data-action=checkin]').isDisabled(),true);await page.evaluate(()=>Atlas.setScenario('backfill'));await page.locator('button[type=submit]').click();await page.waitForURL('**#log');assert.match(await page.locator('#screen-content').innerText(),/只記日誌，無攻防/);});
 await check('起床與跨午夜就寢依各自場次去重，重開仍保留',async()=>{
  for(const order of [['default','midnight'],['midnight','default']]){
   await reset();
   for(const scenario of order){
    await route('checkin');await page.evaluate(s=>Atlas.setScenario(s),scenario);
    assert.ok(await page.locator('[data-action=checkin]').isEnabled());
    await action('checkin');await page.waitForURL('**#today');
    await page.reload();
   }
   for(const scenario of order){
    await route('checkin');await page.evaluate(s=>Atlas.setScenario(s),scenario);
    assert.ok(await page.locator('[data-action=checkin]').isDisabled());
   }
   assert.equal(await page.evaluate(()=>Atlas.getDemo().events.filter(e=>['已起床','準備就寢'].includes(e.title)).length),2);
  }
 });
 await check('已越界例外接續記杯與期末確認不重複反擊',async()=>{
  for(const [scenario,count] of [['at-limit',2],['breached',3]]){
   await reset();await route('quota');await page.evaluate(s=>Atlas.setScenario(s),scenario);
   assert.equal(await page.locator('.giant').innerText(),'已超額');
   await action('quota-add');
   assert.match(await page.locator('#toast').innerText(),/不重複/);
   assert.match(await page.evaluate(()=>Atlas.getDemo().events.at(-1).detail),/不重複/);
   assert.equal(await page.evaluate(()=>Atlas.getDemo().quota),count+1);
   await page.reload();await route('quota-close');await page.locator('[name=confirm]').check();
   await page.locator('button[type=submit]').click();await page.waitForURL('**#log');
   assert.match(await page.evaluate(()=>Atlas.getDemo().events.at(-1).detail),/不重扣/);
  }
 });
 await check('撤銷後再次跨過門檻，本週最多一筆首次反擊',async()=>{
  await route('quota');await action('quota-add');await action('quota-undo');await action('quota-add');
  const hits=await page.evaluate(()=>Atlas.getDemo().events.filter(e=>e.detail.includes('首次越界')).length);
  assert.equal(hits,1);assert.match(await page.locator('#toast').innerText(),/不重複/);
 });
 await check('週額度：本週凍結、跨週生效、期末規則與重開保存',async()=>{
  await route('quota');
  await action('quota-add');
  assert.match(await page.locator('#toast').innerText(),/首次越界/);
  await page.locator('[name=nextQuotaMode]').selectOption('atMost');
  await page.reload();
  assert.equal(await page.locator('[name=nextQuotaMode]').inputValue(),'atMost');
  assert.equal(await page.locator('.giant').innerText(),'已超額');
  const modes=await page.evaluate(()=>['2026-12-07','2026-12-13','2026-12-14'].map(day=>Atlas.quotaModeForWeek(day)));
  assert.deepEqual(modes,['less','less','atMost']);
  assert.deepEqual(await page.evaluate(()=>[2,3].map(n=>Atlas.rules.withinQuota(n,2,Atlas.quotaModeForWeek('2026-12-14')))),[true,false]);
  await action('quota-add');assert.match(await page.locator('#toast').innerText(),/不重複/);
  await action('quota-undo');assert.equal(await page.evaluate(()=>Atlas.getDemo().quota),2);
  await route('quota-close');
  assert.match(await page.locator('#app .notice').innerText(),/期初規則.*少於 2 杯/);
  await page.locator('[name=confirm]').check();await page.locator('button[type=submit]').click();
  await page.waitForURL('**#log');
  assert.match(await page.locator('#app').innerText(),/未守約/);
 });
 await check('零杯確認與週日名額排除',async()=>{await route('quota-close');await page.locator('[name=total]').fill('0');await page.locator('button[type=submit]').click();assert.match(await page.locator('.form-error').innerText(),/勾選/);await page.locator('[name=confirm]').check();await page.locator('button[type=submit]').click();await page.waitForURL('**#weekly');assert.match(await page.locator('#screen-content').innerText(),/符合結算 4 日/);await action('weekly-report');assert.match(await page.locator('#weekly-results').innerText(),/週三學習已占名額/);});
 await check('累積份量：4+6=10，繼續只記錄',async()=>{await route('portion');await page.locator('button[type=submit]').click();assert.equal(await page.evaluate(()=>Atlas.getDemo().pages),10);await page.locator('[name=amount]').fill('1');await page.locator('button[type=submit]').click();assert.equal(await page.evaluate(()=>Atlas.getDemo().pages),11);assert.equal(await page.evaluate(()=>Atlas.getDemo().mainDone),false);});
 await check('交付成果：驗收與連結驗證、重複回報',async()=>{await route('delivery');await page.locator('[name=description]').fill('完成使用者驗收');await page.locator('[name=url]').fill('javascript:alert(1)');await page.locator('[name=verified]').check();await page.locator('button[type=submit]').click();assert.match(await page.locator('.form-error').innerText(),/http/);await page.locator('[name=url]').fill('https://example.com/demo');await page.locator('button[type=submit]').click();await page.waitForURL('**#log');assert.equal(await page.evaluate(()=>Atlas.getDemo().delivered),true);});
 await check('情境替代順序與清單部分／全部回報',async()=>{await route('substitute');assert.equal(await page.locator('[data-action=replace]').isDisabled(),true);await action('urge');await action('replace');assert.equal(await page.evaluate(()=>Atlas.getDemo().replaced),true);await route('checklist');await page.locator('[name=steps]').nth(0).check();await page.locator('button[type=submit]').click();await page.waitForURL('**#log');assert.match(await page.locator('#screen-content').innerText(),/1 \/ 3，部分完成/);await reset();await route('checklist');await page.locator('[name=steps]').nth(0).check();await page.locator('[name=steps]').nth(1).check();await page.locator('[name=steps]').nth(2).check();await page.locator('button[type=submit]').click();await page.waitForURL('**#log');assert.match(await page.locator('#screen-content').innerText(),/3 \/ 3 全部完成/);});
 await check('更正預覽後仍保留神器；卸下不刪除收藏',async()=>{await route('correction');await page.locator('button[type=submit]').click();await page.waitForURL('**#correction-review');assert.match(await page.locator('#app .detail-list').innerText(),/當場規則版本\s*v0\.4/);await action('apply-correction');await page.waitForURL('**#artifact');assert.match(await page.locator('#screen-content').innerText(),/當時紀錄後來有更新/);assert.match(await page.locator('#screen-content').innerText(),/2026\/12\/06/);await action('equip');assert.equal(await page.evaluate(()=>Atlas.getDemo().equipped),'');assert.match(await page.locator('#screen-content').innerText(),/永久攻擊 \+1/);});
 await check('成果卡輸入為純文字並保存；可重新開啟',async()=>{await route('outcome');await page.locator('[name=title]').fill('<img src=x onerror=alert(1)>');await page.locator('[name=feedback]').fill('使用者完成核心流程');await page.locator('button[type=submit]').click();assert.equal(await page.locator('#app img').count(),0);assert.equal(await page.evaluate(()=>Atlas.getDemo().outcomes.length),1);await page.reload();assert.equal(await page.evaluate(()=>Atlas.getDemo().outcomes.length),1);});
 await check('通知拒絕仍可從今天進入；測試站內通知直達同場',async()=>{await route('notifications');await page.evaluate(()=>Atlas.setScenario('denied'));await page.getByRole('link',{name:'直接回今天操作'}).click();await page.waitForURL('**#today');await route('notifications');await action('test-notification');await page.getByRole('link',{name:'開啟這次場次'}).click();await page.waitForURL('**#timer');});
 await check('核心暴露、封印已解、零生命回歸文字',async()=>{await route('battle');await page.evaluate(()=>Atlas.setScenario('exposed'));assert.match(await page.locator('#screen-content').innerText(),/還剩 2 次主約定/);await page.evaluate(()=>Atlas.setScenario('seal-open'));assert.match(await page.locator('#screen-content').innerText(),/還剩 6 HP/);await page.evaluate(()=>Atlas.setScenario('zero-hp'));assert.match(await page.locator('#screen-content').innerText(),/0 → 12/);});
 await check('提交中停用重複提交；離線維持回報入口',async()=>{await route('result');await page.evaluate(()=>Atlas.setScenario('submitting'));assert.equal(await page.locator('button[type=submit]').isDisabled(),true);await page.evaluate(()=>Atlas.setScenario('offline'));assert.equal(await page.locator('button[type=submit]').isDisabled(),false);});
 await check('鍵盤焦點、可讀名稱與減少動效',async()=>{await route('settings');await page.locator('#reduce-motion').check();assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('reduce-motion')),true);await route('today');await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement.tagName!=='BODY'));const unnamed=await page.locator('#app button,#app a').evaluateAll(els=>els.filter(el=>!el.textContent.trim()&&!el.getAttribute('aria-label')).length);assert.equal(unnamed,0);});
 await reset();await route('today');await page.setViewportSize({width:1440,height:1080});await page.goto(base+'#today');await page.screenshot({path:path.join(ROOT,'screenshots/desktop.png'),fullPage:true});
 assert.deepEqual(results.issues,[],'responsive overflow detected');assert.deepEqual(results.consoleErrors,[],'browser runtime errors');
 fs.writeFileSync(path.join(ROOT,'tests/results.json'),JSON.stringify({...results,status:'passed',scope:'Static design prototype only; not backend, Web Push, real-time clock, or IndexedDB E2E.'},null,2)+'\n');
 console.log(JSON.stringify({...results,functional:results.functional.length,status:'passed'}));await browser.close();
})().catch(error=>{fs.writeFileSync(path.join(ROOT,'tests/results.json'),JSON.stringify({...results,status:'failed',failure:error.stack},null,2)+'\n');console.error(error);process.exit(1);});
