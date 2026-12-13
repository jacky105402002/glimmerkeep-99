/* 99 微光成塔 — SDD v0.4 design prototype. No network or production writes. */
'use strict';
// Both entry points use the same screen definitions, form rules and local interactions.
const client = window.GlimmerkeepClient;
const storageKey = client ? 'glimmerkeep-frontend-v1' : 'glimmerkeep-design-v1';
const routeScenario = () => client ? new URLSearchParams(location.hash.split('?')[1] || '').get('state') || 'default' : 'default';
const ICONS = {
  light:'M9 21h6M10 17v4m4-4v4M9 17h6l-1-9h-4l-1 9ZM8 8h8M9 5h6l-3-3-3 3ZM3 7l3 1m12 0 3-1M3 12l3-1m12 0 3 1',
  sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17m10-10 1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  tower:'M5 21h14M7 21 9 8h6l2 13M8 8h8V4H8v4Zm4 7v3M10 4V2m4 2V2',
  cards:'M7 5h12v15H7zM4 16V2h12M10 10l3-2 3 2-3 3-3-3Z',
  review:'M4 4h16v17H4zM8 2v4m8-4v4M7 11h3m4 0h3M7 15h3m4 0h3',
  clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Zm5 3h4M12 2v2',
  cup:'M6 5h11l-1 15H7L6 5Zm11 2h2a3 3 0 0 1-2 6M9 2v1m4-1v1M7 11h9',
  book:'M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15',
  flag:'M5 21V3m0 0h13l-3 4 3 4H5',
  leaf:'M5 19c-4-10 2-16 15-15 0 13-6 18-15 15Zm0 0 10-10M3 21l2-2',
  check:'m5 12 4 4L19 6',
  list:'m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2M10 6h11M10 12h11M10 18h11',
  arrow:'M5 12h14m-5-5 5 5-5 5',
  back:'M19 12H5m5-5-5 5 5 5',
  plus:'M12 4v16M4 12h16',
  heart:'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6l-8 8Z',
  sword:'m4 20 4-4m-3-3 6 6M8 14l9-11h4v4L10 16',
  shield:'m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z',
  moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  edit:'m4 16 12-12 4 4L8 20H4v-4Zm10-10 4 4',
  link:'m9 15 6-6m-6 1 4-4a4 4 0 0 1 6 6l-4 4m0-2-4 4a4 4 0 0 1-6-6l4-4',
  cloud:'M7 18a5 5 0 1 1 1-10 6 6 0 0 1 11 3 4 4 0 0 1-1 7M12 12v9m-3-3 3 3 3-3',
  offline:'m3 3 18 18M5 8a13 13 0 0 1 14 0M8 12a7 7 0 0 1 8 0m-6 4a3 3 0 0 1 4 0M12 20h.01',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-2-5h4l1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3 3-3Z',
  lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4M12 14v3',
  chart:'M4 3v18h17M8 17v-5m5 5V8m5 9V4',
  spark:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z',
  pause:'M8 5v14M16 5v14',
  play:'m8 4 12 8-12 8V4Z',
  undo:'M4 4v6h6M4 10a8 8 0 1 1 2 8',
  info:'M12 11v6m0-10h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ICONS.spark}"/></svg>`;
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const $ = (selector) => document.querySelector(selector);
// The prototype's sample week is fixed, independently of the device clock.
const quotaWeek = '2026-12-07';
const nextQuotaWeek = '2026-12-14';
function quotaModeForWeek(week) {
  const change = demo.scheduledQuotaRule;
  return change && week >= change.effectiveWeek ? change.mode : demo.quotaMode;
}
const quotaLabel = mode => mode === 'less' ? '少於 2 杯' : '最多 2 杯';
const correctionRecords = {
  study: { date: '2026/12/06', ruleVersion: 'v0.4' },
  wake: { date: '2026/12/07', ruleVersion: 'v0.4' }
};
const initial = {goal:'讓第一位使用者用上我的產品',direction:'產品與創作',baseline:'已有第一版原型，還沒有使用者回饋。',timerSeconds:1080,timerRunning:false,quota:1,quotaMode:'less',quotaHit:false,scheduledQuotaRule:null,pages:4,checked:[],equipped:'晨鐘碎片',mainDone:false,checkins:{},dayConfirmed:false,urged:false,replaced:false,outcomes:[],events:[],notifications:false,created:[],correction:false};
let demo;
try { demo = {...structuredClone(initial), ...JSON.parse(localStorage.getItem(storageKey) || '{}'),timerRunning:false}; } catch { demo=structuredClone(initial); }
// The midnight slot belongs to the original scheduled day in Asia/Taipei.
const checkinSlots = {
  wake: 'wake/2026-12-07T07:00+08:00',
  sleep: 'sleep/2026-12-07T23:58+08:00'
};
if (demo.checkinDone) {
  // Old snapshots used a shared flag. Recover the actual card when its log survives.
  const entries = demo.events.filter(e => ['已起床','準備就寢','起床補記'].includes(e.title));
  if (!entries.length) demo.checkins[checkinSlots.wake] = 'recorded';
  for (const entry of entries) {
    const slot = entry.title === '準備就寢' ? checkinSlots.sleep : checkinSlots.wake;
    demo.checkins[slot] = entry.title === '起床補記' ? 'journal' : 'punctual';
  }
  delete demo.checkinDone;
  persist();
}
function checkinSlot() {
  return scenario === 'midnight' ? checkinSlots.sleep : checkinSlots.wake;
}
function displayedQuotaCount() {
  if (scenario === 'at-limit') return 2;
  if (scenario === 'breached') return 3;
  return demo.quota;
}
function resumeQuotaScenario() {
  if (scenario !== 'at-limit' && scenario !== 'breached') return;
  demo.quota = displayedQuotaCount();
  demo.quotaHit ||= !RULES.withinQuota(demo.quota,2,quotaModeForWeek(quotaWeek));
  scenario = 'default';
  persist();
}
let current='today',scenario=routeScenario(),toastTimeout;
function persist(){ try { localStorage.setItem(storageKey,JSON.stringify(demo)); } catch { /* preview works without storage */ } }
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('visible'),4200);}
function go(id) {
  if (location.hash.slice(1) === id) render();
  else {
    location.hash = id;
    // The atlas exposes the destination synchronously to its review controls.
    if (!client) render();
  }
}
const btn=(label,route,kind='primary')=>`<a class="${kind}" href="#${route}">${label}${kind==='primary'?icon('arrow'):''}</a>`;
const action=(label,id,kind='primary',extra='')=>`<button type="button" class="${kind}" data-action="${id}" ${extra}>${label}</button>`;
const pill=(label,kind='')=>`<span class="pill ${kind}">${label}</span>`;
const heading=(eyebrow,title,copy='')=>`<p class="kicker">${eyebrow}</p><h1>${title}</h1>${copy?`<p class="lead">${copy}</p>`:''}`;
const back=(route='today',label='今天')=>`<a class="back" href="#${route}">${icon('back')}${label}</a>`;
const field=(label,name,value='',type='text',hint='')=>`<label class="form-field">${label}<input name="${name}" type="${type}" value="${escapeHTML(value)}" ${type==='number'?'min="0" step="1"':''}>${hint?`<small>${hint}</small>`:''}</label>`;
const area=(label,name,value='',hint='')=>`<label class="form-field">${label}<textarea name="${name}">${escapeHTML(value)}</textarea>${hint?`<small>${hint}</small>`:''}</label>`;
const select=(label,name,options,value)=>`<label class="form-field">${label}<select name="${name}">${options.map(([id,text])=>`<option value="${id}" ${id===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
const form=(name,content,label='儲存',extra='')=>`<form data-form="${name}" novalidate>${content}<p class="form-error" role="alert" hidden></p><button class="primary" type="submit">${label}${icon('arrow')}</button>${extra}</form>`;
const details=(items)=>`<dl class="detail-list">${items.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
const notice=(text,type='')=>`<div class="notice ${type}">${text}</div>`;
const step=(n)=>`<div class="stepper" aria-label="設定進度：第 ${n} 步，共 5 步">${[1,2,3,4,5].map(i=>`<span class="${i<=n?'on':''}"></span>`).join('')}</div>`;
const stats=(items)=>`<div class="stats">${items.map(([label,value,unit=''])=>`<div class="stat"><small>${label}</small><b>${value}<em> ${unit}</em></b></div>`).join('')}</div>`;
const card=(name,description,ico,route,label='前往')=>`<div class="card-action"><span class="icon-tile">${icon(ico)}</span><div><h3>${name}</h3><p>${description}</p></div><a class="small-button" href="#${route}" aria-label="${name}：${label}">${label}</a></div>`;
const harbor = () => `<svg class="harbor" viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" role="img" aria-label="夜色中的港城燈塔與金色燈光"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#173e4b"/><stop offset="1" stop-color="#0b202b"/></linearGradient><linearGradient id="light"><stop stop-color="#f9da9c" stop-opacity=".55"/><stop offset="1" stop-color="#f9da9c" stop-opacity="0"/></linearGradient><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#0b1c24" stop-opacity="0"/><stop offset="1" stop-color="#0b1c24" stop-opacity=".95"/></linearGradient></defs><rect width="390" height="220" fill="url(#sky)"/><circle cx="81" cy="43" r="17" fill="#b4c9c4" opacity=".65"/><g fill="#e5e7cd" opacity=".65"><circle cx="170" cy="25" r="1"/><circle cx="321" cy="46" r="1"/><circle cx="138" cy="60" r="1"/><circle cx="354" cy="18" r="1.2"/></g><path d="M0 151 37 110 70 139 103 99 148 147 194 111 227 148 278 114 342 146 390 118V220H0Z" fill="#22414a"/><path d="M0 164h390v56H0Z" fill="#142e3a"/><g stroke="#53717a" opacity=".45"><path d="M12 180h80m33 12h48m102-13h82M50 206h76m180 0h73"/></g><path d="m242 69 148-45v95L242 75Z" fill="url(#light)"/><path d="m245 69-155-23v52l155-23Z" fill="#e6c983" opacity=".07"/><path d="m235 80-10 93h42l-10-93Z" fill="#9caa9b"/><path d="m246 80 1 93h20l-10-93Z" fill="#556f70"/><path d="M228 80h36v-5h-36Zm4-7h28V53h-28Z" fill="#203b42" stroke="#a9b2a0"/><path d="M238 57h16v13h-16Z" fill="#f9d992"/><path d="m228 53 18-16 18 16Z" fill="#21383f" stroke="#8a9b90"/><path d="M246 37V25" stroke="#c7be97"/><path d="M242 109h8v13h-8Zm-2 44h13v20h-13Z" fill="#243e45"/><path d="M213 172h66l19 13H194Z" fill="#526466"/><g fill="#1b313b"><path d="M0 152h47v41H0zm56-16h42v55H56zm47 14h30v43h-30zm216-7h37v49h-37zm39 16h32v35h-32Z"/><path d="m-4 152 27-17 28 17m2-16 24-20 23 20m210 7 22-16 23 16"/></g><g fill="#cba86a" opacity=".8"><path d="M14 160h5v8h-5zm15 0h5v8h-5zm38-13h5v8h-5zm15 0h5v8h-5zm32 15h5v8h-5zm218-8h5v8h-5zm15 0h5v8h-5z"/></g><rect width="390" height="220" fill="url(#shade)"/></svg>`;

const CATALOG = [
 ['welcome','旅程入口','01 開始旅程','1、8、10','以一件在意的事開始；完整旅程與 14 天試玩範圍分開呈現。'],
 ['goal','主修與成果','01 開始旅程','1、7、8','先定義可驗證成果，再安排支持它的行動。'],
 ['baseline','記下起點','01 開始旅程','7、8','保存已有能力、目前數值與希望的改變，避免把塔層當成事業成果。'],
 ['cards','行動卡庫','02 行動與安排','1、2','七種判定使用獨立操作；日誌卡也能持續記錄。'],
 ['card-create','建立行動卡','02 行動與安排','1、2','選擇判定方式後顯示對應設定，不混用準點與實際行為時間。'],
 ['schedule','每週排程','02 行動與安排','1、2、9','時區、固定日、休息與提醒一起設定；修改只影響未來場次。'],
 ['loadout','主卡與支援','02 行動與安排','1、3','每天一主卡、最多二戰鬥支援，首個排程開始即凍結。'],
 ['today','今天','03 每日實踐','1、3、9','主約定優先，支援與日誌分層。未知不代判失敗。'],
 ['timer','專注計時','03 每日實踐','2、3','顯示有效累積時間；暫停、保留進度與達標結算是不同動作。'],
 ['result','回報這次行動','03 每日實踐','2、3','如實回報；部分完成／明確未做／待確認不可混同。'],
 ['checkin','準點打卡','03 每日實踐','2、9、10','目標至 +5 分鐘含首尾；手填時間只補日誌。'],
 ['quota','額度事件','03 每日實踐','2、10','每次事件出手；額度內 MISS 沒有攻擊或連擊獎勵。'],
 ['quota-close','額度期末確認','03 每日實踐','2、9、10','明確確認總數，包括零；未確認不自動成功。'],
 ['weekly','週主卡結算','03 每日實踐','2、3、9','逐日確認且預排的主卡日才可結算；依歸屬日排序且不重領。'],
 ['portion','累積份量','03 每日實踐','2','分次累加，第一次達標結算；後續只進紀錄。'],
 ['delivery','交付成果','03 每日實踐','2、8','以可驗收的具體結果回報，同場一次結算。'],
 ['substitute','情境替代','03 每日實踐','2、3','衝動 → 替代 → 回報；未遇觸發略過攻防及連擊。'],
 ['checklist','步驟清單','03 每日實踐','2','必做步驟全完成才達標，一份清單只算一場。'],
 ['log','生活紀錄','04 紀錄與修正','2、7、9','行為時間與操作時間分列，可查離線來源與當場規則。'],
 ['correction','更正紀錄','04 紀錄與修正','2、5、9','先預覽對戰報的影響，再確認更正；不抹去原始事件。'],
 ['correction-review','更正影響預覽','04 紀錄與修正','3、5、9、10','受影響進度重算，已取得的神器、日期與收藏屬性保留。'],
 ['battle','本次戰報','05 港城與收藏','3、4','主卡日、傷害、生命與攻擊來源逐項可理解。'],
 ['tower','港城燈塔','05 港城與收藏','3、6、10','首輪第 1–3 層可玩；長程旅程展示，不假稱已解鎖。'],
 ['floor','樓層詳情','05 港城與收藏','3、4、6','Boss 出招與所有主修可行路徑；封印和 HP 各自顯示。'],
 ['reward','取得神器','05 港城與收藏','5、10','收藏立即生效；整數門檻可見；同層首通只領一次。'],
 ['album','神器卡冊','05 港城與收藏','5','收藏屬性累積，裝備特效僅一張；未知卡不假造完整美術。'],
 ['artifact','神器卡背與裝備','05 港城與收藏','4、5','取得故事、固定收藏、配戴特效與下一次傷害預覽。'],
 ['review','每週回顧','06 真實成長','7、8、10','只問一次重要問題，可選行動或略過，不強迫反思。'],
 ['trends','習慣與成果趨勢','06 真實成長','4、7','並列預定、完成、未知與成果原始數據；不保證職涯成果。'],
 ['outcome','成果卡','06 真實成長','7、8','任何一天保存作品、外部回饋與下一個實驗。'],
 ['estimate','攻略估時','06 真實成長','4、6','預估受完成率影響；單次傷害維持固定配置公式。'],
 ['season','季度交接','06 真實成長','1、7、8','換方向仍沿用塔層與卡冊，成果留作回顧。'],
 ['settings','偏好設定','07 手機與可靠性','9','提醒、時區、離線紀錄與生活節奏可調整。'],
 ['notifications','通知設定','07 手機與可靠性','9、10','使用者主動授權；不支援或拒絕時仍可從今天回報。'],
 ['sync','離線與同步中心','07 手機與可靠性','2、5、9、10','操作時間、同步狀態和去重語意可見；衝突先查看再修正。'],
 ['trial','14 天試玩回顧','08 長程與交接','10','看如實回報、回歸、換裝與通知；提早通過第 3 層可繼續記錄。'],
 ['ending','通關與維持模式','08 長程與交接','5、6、8','835 次以上實踐與作品並列，允許維持或重新登塔。'],
 ['system','設計規範與 icon','08 長程與交接','1–10','色彩、字級、觸控、狀態與原創線條 icon 的共同規格。']
].map(([id,title,group,sdd,purpose])=>({id,title,group,sdd,purpose}));
const SPECIAL = {
 checkin:[['early','尚未到時'],['late','遲到回報'],['backfill','準時做／晚按'],['midnight','跨午夜窗口']],
 quota:[['at-limit','正好 2 杯'],['breached','已越界']],
 battle:[['exposed','核心已暴露'],['seal-open','封印已解'],['zero-hp','零生命後回歸'],['partial','部分完成']],
 loadout:[['locked','當日已凍結']],
 timer:[['returning','上次做到這裡']],
 estimate:[['no-schedule','零排程'],['initial','資料不足']],
 notifications:[['denied','權限拒絕'],['unsupported','裝置不支援']],
 sync:[['conflict','需要檢視的衝突']],
 floor:[['exposed','核心已暴露'],['seal-open','封印已解']],
 outcome:[['no-outcome','誠實留白']],
 tower:[['long-term','完整 99 層規劃']]
};
const COMMON = [['default','一般'],['loading','載入中'],['empty','空白'],['error','錯誤'],['offline','離線'],['submitting','提交中']];
const screens = {};
screens.welcome=()=>`<div class="welcome-hero">${harbor()}</div>${heading('從一個小小的約定開始','把在意的事，<br>慢慢做成。','不是每天都要做到很多。選一件值得的事，讓今天的實踐，點亮港城的一盞燈。')}<div class="panel muted-panel">${pill('14 天 · 初次旅程')}<p>從前 3 層、3 種行動卡開始。完整旅程共有 99 層，按自己的生活節奏前進。</p></div><div class="actions">${btn('建立我的旅程','goal')}${btn('先看看今天的樣子','today','secondary')}</div><p class="footnote center">${client ? '本機體驗 · 資料保存在這個瀏覽器' : '範例互動原型 · 無需登入'}</p>`;
screens.goal=()=>`${back('welcome','旅程入口')}${step(1)}${heading('01 / 先選方向','這一季，你在意什麼？','選一份看得見、能讓別人檢視的成果。塔層記下實踐，成果由你定義。')}${form('goal',select('主修方向','direction',[['產品與創作','產品與創作'],['學習與轉職','學習與轉職'],['生活與健康','生活與健康'],['自訂方向','自訂方向']],demo.direction)+field('這一季想做成的事','goal',demo.goal,'text','例如：讓 1 位使用者完成產品的核心任務。')+field('檢視日期','reviewDate','2027-03-07','date')+notice('目標可以在任何樓層先達成。完成遊戲不代表收入、轉職或創業一定成功。'),'記下我的起點')}`;
screens.baseline=()=>`${back('goal','主修與成果')}${step(2)}${heading('02 / 此刻的你','每個起點，都值得記下。','未來回望時，看見的不只是走了多遠，還有你真正做出了什麼。')}${form('baseline',area('我目前已具備什麼','baseline',demo.baseline)+field('目前的成果數值','baselineMetric','0 位完成核心任務的使用者')+area('我希望有哪些改變','change','從自己覺得可用，走向真的有人能用。'),'選擇一張行動卡')}`;
const TYPES=[['duration','持續時間','累積有效時間，例如學習 25 分鐘','clock','timer'],['punctual','準點打卡','以當下按鍵時間判定，例如 07:00 起床','bell','checkin'],['quota','額度控制','每日／每週的少於或最多次數','cup','quota'],['quantity','累積份量','分次累積，例如今天讀 10 頁','book','portion'],['delivery','交付成果','完成一份可驗收的具體結果','flag','delivery'],['substitution','情境替代','遇到衝動後，做預先約定的替代動作','leaf','substitute'],['checklist','步驟清單','事先約定的必做步驟全部完成','list','checklist']];
screens.cards=()=>`${back()}${heading('行動卡 / 七種實踐方式','用適合你的方式前進。','第一輪試玩先用計時、準點與額度。其餘卡型已規劃完整流程。')}${demo.created.length?`<div class="panel"><h3>我的新卡</h3>${demo.created.map(c=>`<p>${escapeHTML(c.cardName)} · 已儲存設定</p>`).join('')}</div>`:''}${TYPES.map(([id,name,copy,ico,route],i)=>`<div class="panel">${card(name,copy,ico,route,i<3?'試用':'預覽')}${i>2?'<p>完整旅程規劃 · 首輪試玩後開放</p>':''}</div>`).join('')}<div class="actions">${btn('建立我的行動卡','card-create')}${btn('安排每週節奏','schedule','secondary')}</div>`;
function cardFields(type){return ({duration:field('至少幾分鐘','target','25','number','計時區段累加；達標後延長只記錄，不重複攻擊。'),punctual:field('目標時刻','targetTime','07:00','time','準點窗口到 07:05:00，包含兩端；此卡不提供延後。'),quota:select('週期','period',[['week','每週'],['day','每日']],'week')+select('上限方式','limitMode',[['less','少於'],['atMost','最多']],'less')+field('次數上限','target','2','number','「少於 2」代表 0–1 次；「最多 2」包含 2 次。週中更改下週生效。'),quantity:field('累積目標','target','10','number')+field('單位','unit','頁'),delivery:area('怎樣算完成？','definition','一位使用者能自行完成核心流程。','預先寫清楚可驗收條件。'),substitution:field('遇到什麼情境？','trigger','想滑短影音時')+field('替代動作','replacement','手機放到客廳，回到原任務 5 分鐘'),checklist:area('必做步驟（每行一項）','steps','收拾桌面\n列出明天第一件事\n手機放到充電處','場次開始後不移除步驟以補成成功。')})[type];}
screens['card-create']=()=>`${back('cards','行動卡庫')}${step(3)}${heading('03 / 把約定縮小','一張卡，一件做得到的事。')}${form('card-create',field('行動卡名稱','cardName','學習 25 分鐘')+select('如何判定完成？','cardType',TYPES.map(t=>[t[0],t[1]]),'duration')+`<div id="card-fields">${cardFields('duration')}</div>`+notice('臨時新增的卡今天可以留紀錄；若今日配置已凍結，隔天才參戰。'),'儲存並排時間')}`;
screens.schedule=()=>`${back('cards','行動卡庫')}${step(4)}${heading('04 / 讓約定有位置','留一段，真的做得到的時間。','先排固定節奏，休息也能事先安排。未排定的日子不計失敗。')}${form('schedule',field('約定時間','scheduledTime','20:30','time')+select('卡片時區','timezone',[['Asia/Taipei','Asia/Taipei · 台北'],['Asia/Tokyo','Asia/Tokyo · 東京'],['America/Los_Angeles','America/Los_Angeles · 洛杉磯']],'Asia/Taipei')+`<p class="micro">預定日</p><div class="day-strip">${['一','二','三','四','五','六','日'].map((d,i)=>`<label><input type="checkbox" name="days" value="${i}" ${i<5?'checked':''}><span>${d}</span></label>`).join('')}</div><label class="settings-row"><span>開始時提醒<small>通知未送達，仍可直接從「今天」開始。</small></span><input class="toggle" name="remind" type="checkbox" checked></label>`+notice('變更排程與時區只套用未來場次。歷史紀錄保留原時區與歸屬日。'),'安排主卡與支援')}`;
screens.loadout=()=>`${back('schedule','每週排程')}${step(5)}${heading('05 / 每日出戰配置','今天，專心守住一件事。','1 張主卡＋最多 2 張戰鬥支援。其他行動仍可留下生活紀錄。')}${scenario==='locked'?notice('今日 07:00 首個排程已開始，配置已凍結。現在的修改將套用明天。'):pill('範例：首個排程開始前','green')}${form('loadout',select('今天的主卡','main',[['study','學習 25 分鐘'],['quota','含糖飲料 · 週額度']],'study')+`<p class="micro">選擇戰鬥支援，最多 2 張</p>${[['wake','07:00 起床','準點打卡'],['quota','含糖飲料','週期守約才結算支援'],['read','讀 10 頁','累積份量']].map(([v,t,s],i)=>`<label class="choice"><input name="support" type="checkbox" value="${v}" ${i<2?'checked':''}><span>${t}<small>${s}</small></span></label>`).join('')}<label class="choice"><input name="template" type="checkbox" checked><span>作為星期一模板<small>未另行指定時沿用星期模板。</small></span></label>`+notice('每個歸屬日全旅程共用 1 個主卡名額。週額度卡若作主修，也必須預排並逐日確認。'),scenario==='locked'?'儲存明天的配置':'開始我的今天')}`;
screens.today=()=>{const quotaMain=demo.loadout?.main==='quota';const supportIds=demo.loadout?.supports||['wake','quota'];const supportCard={wake:card('07:00 起床',demo.checkins[checkinSlots.wake]==='punctual'?'已記錄 · 準點':demo.checkins[checkinSlots.wake]?'已記錄':'窗口 07:00–07:05','bell','checkin',demo.checkins[checkinSlots.wake]?'查看':'打卡'),quota:card('含糖飲料',`本週 ${demo.quota} 杯 · 週期守約才結算`,'cup','quota','記一筆'),read:card('讀 10 頁','累積份量 · 今日支援','book','portion','累積')};return `${heading('12 月 7 日 · 星期一','今天，留下一點光。',escapeHTML(demo.goal))}<div class="hero">${harbor()}<div class="hero-content"><p class="kicker">第一章 · 霧港 / 第 02 層</p><h2 class="serif">霧港商人</h2><p>額度內可閃避；每一個主約定，都能讓你前進。</p></div></div>${stats([['Boss 生命',demo.mainDone?'10':'20','/ 20'],['主卡封印',demo.mainDone?'1':'0','/ 2'],['我的生命','24','/ 24']])}<div class="panel feature"><div class="row">${pill('今日主約定')}${pill(demo.mainDone?'已完成':demo.mainSettled?'已回報':'20:30','dim')}</div><h2 style="margin-top:16px">${quotaMain?'含糖飲料 · 週額度':'學習 25 分鐘'}</h2><p>${quotaMain?'先確認今天的數量，週末守約後結算有效日。':'把產品的核心流程，往前推進一點。'}</p><div class="progress"><span style="width:${demo.mainDone?100:72}%"></span></div><div class="row micro"><span>${quotaMain?`本週 ${demo.quota} 杯 · 少於 2 杯`:`${demo.mainDone?'25':'18'} / 25 分鐘`}</span><span>只需接著做到這裡</span></div><div class="actions">${btn(quotaMain?'確認今天的額度':demo.mainSettled?'查看這次戰報':'繼續專注',quotaMain?'quota':demo.mainSettled?'battle':'timer')}</div></div><div class="section-head"><h2>我的支援</h2><a class="inline-button" href="#loadout">查看配置</a></div>${supportIds.length?supportIds.map(id=>supportCard[id]).join(''):'<p class="micro">今天只用一張主卡，也能前進。</p>'}<div class="section-head"><h2>生活紀錄</h2><a class="inline-button" href="#log">查看全部</a></div>${card('今天讀 10 頁',`已讀 ${demo.pages} 頁 · 今天只記錄`,'book','portion','累積')}<div class="actions">${btn('新增一張行動卡','cards','secondary')}</div><p class="footnote">沒有回報的場次會留為「待確認」，不會自動替你判定失敗。</p>`;};
const clockText=(seconds)=>`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;
screens.timer=()=>`${back()}${heading('今日主卡 / 持續時間','學習 25 分鐘','先把眼前這一小段做完。有效區段會累積，暫停的時間不計入。')}${scenario==='returning'?notice('上次做了 18 分鐘。今天成功接回，會觸發一次回歸反制。回復數值仍待試玩定案。'):''}<div class="timer"><small id="timer-status">${demo.timerRunning?'正在累積':'已暫停 · 隨時接著做'}</small><div class="digits" id="timer-time">${clockText(demo.timerSeconds)}</div><small>目標 25:00</small></div><div class="center">${pill('同一場次 · 暫停不丟進度','dim')}</div><div class="actions">${action(demo.timerRunning?`${icon('pause')}暫停`:`${icon('play')}繼續計時`,'timer-toggle')}${btn('結束並回報','result','secondary')}${action('原型情境：模擬到達 25:00','timer-target','text-button')}</div>${details([['已累積的有效區段','10:00 ＋ 08:00'],['延長計時','保留分鐘，不增加攻擊次數']])}<p class="footnote">若需要中斷，先暫停並保留做到哪裡。延長仍屬於同一場次。</p>`;
screens.result=()=>`${back('timer','計時')}${heading('這次做到哪裡？','如實記下，就很好。','每次紀錄都會留下。今天的狀態，不會抹去已經走過的路。')}${form('result',field('本場有效時間（分鐘）','minutes',(demo.timerSeconds/60).toFixed(2),'number','25:00 達標；24:59 仍是部分完成。')+`<label class="choice"><input type="radio" name="result" value="record" checked><span>依實際時間回報<small>達標：主攻擊＋1 封印，回復 2 HP。部分完成：本場受 4 傷。</small></span></label><label class="choice"><input type="radio" name="result" value="notdone"><span>這次明確沒有執行<small>本場受 8 傷；不代替你推測。</small></span></label>`+area('想留一句原因嗎？（選填）','reason','','不用替失手辯解，只為下次更理解自己。'),'確認本次回報',btn('先保留為待確認','today','text-button'))}`;
screens.checkin=()=>{const modes={default:['07:03:00','在準點窗口內','晨','已起床'],early:['06:58:00','距離窗口開始還有 2 分鐘','晨','尚未開放準點打卡'],late:['07:08:00','準點窗口已結束','遲','如實回報'],backfill:['07:08:00','行為準時，按鍵較晚','記','保存生活紀錄'],midnight:['00:03:00','仍屬 12/07 的就寢場次','夜','我準備就寢']};const [time,status,glyph,label]=modes[scenario]||modes.default;const late=['late','backfill'].includes(scenario);return `${back()}${heading(scenario==='midnight'?'就寢卡 / 支援':'起床卡 / 支援',scenario==='midnight'?'替今天，輕輕收尾。':'晨鐘，為你的約定而響。')}<div class="center"><div class="medallion">${glyph}</div>${pill(status,late?'dim':'green')}<div class="giant">${time}</div><p class="micro">展示時鐘 · Asia/Taipei</p></div><div class="panel">${details([['排定時刻',scenario==='midnight'?'12/07 23:58:00':'12/07 07:00:00'],['準點窗口',scenario==='midnight'?'至 12/08 00:03:00（含）':'07:00:00–07:05:00（含）'],['歸屬日','2026/12/07']])}</div>${late&&!demo.checkins[checkinSlot()]?form('late-checkin',field('實際起床時間','actualTime',scenario==='backfill'?'06:55':'07:08','time')+notice('實際早起但晚按：僅記日誌，無攻防／封印。確實遲起：部分完成，本場受 4 傷。'),label):`<div class="actions">${action(demo.checkins[checkinSlot()]?'已記錄本場':label,'checkin','primary',scenario==='early'||demo.checkins[checkinSlot()]?'disabled':'')}${btn('手填補記生活紀錄','log','secondary')}</div>`}<p class="footnote">準點依即時按鍵時間判定，手填不能補成準點成功。就寢回報可將戰報與獎勵留到隔天。</p>`;};
screens.quota=()=>{const count=displayedQuotaCount();const hit=!RULES.withinQuota(count,2,quotaModeForWeek(quotaWeek));return `${back()}${heading('含糖飲料 / 每週額度','每一筆，都如實記下。','額度內的 MISS 只是一個閃避回饋，不會增加攻擊、經驗或連擊。')}<div class="panel">${details([['本週約定',quotaLabel(quotaModeForWeek(quotaWeek))]])}<div class="center"><div class="giant ${hit?'error':''}">${hit?'已超額':count?'MISS':'0 杯'}</div><p class="micro">${hit?'本週首次越界受 8 傷，後續不重扣。':count?'Boss 出手，這次沒有扣血。':'沒有事件，不需要為了回饋而喝一杯。'}</p></div>${stats([['本週已記',count,'杯'],['上限',quotaModeForWeek(quotaWeek)==='less'?'< 2':'≤ 2','杯'],['週期','12/07','— 12/13']])}</div><div class="actions">${action('記一杯','quota-add')}${action('撤銷上一筆','quota-undo','secondary',count===0?'disabled':'')}${action(demo.dayConfirmed?'今日已確認':`確認今天共 ${count} 杯`,'quota-day','secondary',demo.dayConfirmed?'disabled':'')}${btn('期末確認總量','quota-close','text-button')}</div>${notice('今天 0 杯也可以確認。只有預排為主卡且已日結的日期，才有資格在週末守約後推進主線。')}<div class="panel">${select('下週額度（12/14 生效）','nextQuotaMode',[['less','少於 2 杯'],['atMost','最多 2 杯']],quotaModeForWeek(nextQuotaWeek))}<p class="footnote">本週依 12/07 的約定結算。</p></div>`;};
screens['quota-close']=()=>`${back('quota','額度事件')}${heading('週期結束 / 12.07—12.13','確認這一週的真實總量。','包括沒喝的一週。未確認會保留未知，不會自動結算成功。')}${form('quota-close',field('本週最後共幾杯？','total',demo.quota,'number')+notice(`本週期初規則（12/07）：${quotaLabel(quotaModeForWeek(quotaWeek))}。若確認時才發現越界，只補結算本週尚未發生的那一次 8 傷。`)+`<label class="choice"><input name="confirm" type="checkbox"><span>這是本週確認後的總數<small>生活紀錄可更正；結算不會重複發獎。</small></span></label>`,'確認並查看結算')}`;
screens.weekly=()=>`${back('quota-close','週期確認')}${heading('週主修 / 結算預覽','守住一週，回望每一天。','獨立範例：週額度擔任 5 天主卡，4 天已日結，整週確認 0 杯且守約。')}${notice('符合結算 4 日 · 依日期順序處理','success')}<table class="table"><thead><tr><th>歸屬日</th><th>配置／日結</th><th>本次</th></tr></thead><tbody>${[['12/07','額度主卡 · 0 杯','+1 有效日'],['12/08','額度主卡 · 0 杯','+1 有效日'],['12/09','學習主卡 · 已完成','不重複'],['12/10','額度主卡 · 0 杯','+1 有效日'],['12/11','額度主卡 · 待確認','不結算'],['12/12','額度主卡 · 0 杯','+1 有效日'],['12/13','休息','略過']].map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="footnote">一個歸屬日最多結算一個主回合、通過一層。週末只填總數，不能補出未逐日確認的主卡日。</p><div class="actions">${action('逐日查看 4 筆戰報','weekly-report')}${btn('回到生活紀錄','log','secondary')}</div><div id="weekly-results"></div>`;
screens.portion=()=>`${back('cards','行動卡庫')}${heading('累積份量 / 日誌卡','讀幾頁，也是一段前進。','今日配置為日誌卡，不造成攻防。作為參戰卡時，只有第一次達標會結算。')}<div class="center"><div class="medallion">頁</div><div class="giant">${demo.pages}<small style="font-size:20px;color:var(--muted)"> / 10</small></div><p class="micro">今天已讀頁數</p></div><div class="progress"><span style="width:${Math.min(demo.pages*10,100)}%"></span></div>${form('portion',field('這次多讀了幾頁？','amount','6','number'),'加入今天的紀錄')}<p class="footnote">午休 4 頁＋晚上 6 頁＝10 頁。第 11 頁起仍保留紀錄，不再增加攻擊。</p>`;
screens.delivery=()=>`${back('cards','行動卡庫')}${heading('交付成果 / 場次範例','讓一個結果，真的可被看見。')}<div class="panel feature"><p class="kicker">事先約定的驗收條件</p><h3>一位使用者自行完成核心流程</h3><p>可附連結，或用一句話說明具體交付與驗收方式。</p></div>${form('delivery',area('這次交付了什麼？','description','','例如：完成可操作原型，邀請一位使用者完成新增任務。')+field('作品或驗收連結（選填）','url','','url')+`<label class="choice"><input type="checkbox" name="verified"><span>已符合本場事先約定的條件</span></label>`,'確認交付')}<p class="footnote">同一卡、同一場次只結算一次。作品也可以另存為季度成果卡。</p>`;
screens.substitute=()=>`${back('cards','行動卡庫')}${heading('情境替代 / 場次範例','把注意力，輕輕帶回來。','想滑短影音時，把手機放到客廳，回到原任務 5 分鐘。')}<div class="panel"><div class="timeline"><article><time>01 / 發現情境</time><h3>衝動出現了</h3><p>${demo.urged?'已記下觸發，開始做替代動作。':'先記下觸發，才能接續替代回報。'}</p></article><article><time>02 / 做一個替代</time><h3>離開手機，回到任務 5 分鐘</h3></article><article><time>03 / 確認完成</time><h3>成功接回，觸發反制</h3></article></div></div><div class="actions">${action(demo.urged?'已記錄衝動出現':'記下「衝動出現」','urge','primary',demo.urged?'disabled':'')}${action(demo.replaced?'本日替代已記錄':'我已完成替代動作','replace','secondary',!demo.urged||demo.replaced?'disabled':'')}${action('今天沒有遇到這個情境','no-trigger','text-button')}</div><p class="footnote">「未遇觸發」略過攻防與連擊判定。同日重複觸發可留紀錄，不重複領取戰鬥收益。</p>`;
screens.checklist=()=>`${back('cards','行動卡庫')}${heading('步驟清單 / 場次範例','為明天，留一張乾淨的桌。','三項事先選好的必做步驟，共同組成一個場次。')}${form('checklist',`<div class="panel">${['收拾桌面','列出明天第一件事','手機放到充電處'].map((t,i)=>`<label class="checklist-line"><input type="checkbox" name="steps" value="${i}" ${demo.checked.includes(String(i))?'checked':''}>${t}</label>`).join('')}</div><p class="micro" id="checklist-count">${demo.checked.length} / 3 項完成</p>`+notice('全部完成才出招；少一步可記部分完成。步驟不會分別領取同場攻擊。'),'回報這次清單')}`;
screens.log=()=>`${back()}${heading('生活紀錄 / 12 月 7 日','做過的，都在這裡。','戰鬥結果之外，也留下真實的分鐘、頁數與生活。')}<div class="row">${pill('全部紀錄','dim')}${btn('補記／更正','correction','text-button')}</div><div class="timeline">${demo.events.slice(-4).reverse().map(e=>`<article><time>本機範例 · ${escapeHTML(e.time)}</time><h3>${escapeHTML(e.title)}</h3><p class="micro">${escapeHTML(e.detail)}</p></article>`).join('')}<article><time>20:30 · 學習 25 分鐘</time><h3>${demo.mainDone?'已達標 25 分鐘':'進行中 · 已累積 18 分鐘'}</h3><p class="micro">今日主卡 · 場次 12/07 20:30</p></article><article><time>14:18 · 含糖飲料</time><h3>額度內，MISS</h3><p class="micro">實際行為 14:18 · 操作 14:18 · 同步 14:18<br>本週 ${demo.quota} 杯 · 規則 v0.4</p></article><article><time>07:08 · 起床紀錄範例</time><h3>實際早起，較晚按鍵</h3><p class="micro">實際行為 06:55 · 按鍵 07:08<br>非準點回報 · 無攻防／封印</p><a class="inline-button" href="#correction">查看與更正 ${icon('edit')}</a></article><article><time>昨天 23:30 · 就寢</time><h3>待確認</h3><p class="micro">保留未知，未代判未執行。</p></article></div><div class="actions">${btn('查看離線與同步','sync','secondary')}${btn('把一次行動存成成果','outcome','text-button')}</div>`;
screens.correction=()=>`${back('log','生活紀錄')}${heading('更正生活紀錄','記憶補上，紀錄更接近真實。','更正前先查看受影響的統計與戰報。原事件會保留可追溯版本。')}${form('correction',select('選擇紀錄','entry',[['study','12/06 學習 · 原記 25 分鐘'],['wake','12/07 起床 · 原記 06:55']],'study')+`<div id="correction-duration">${field('正確的有效分鐘','correctedMinutes','18','number')}</div>`+field('實際行為時間','actual','2026-12-06T20:30','datetime-local')+area('更正原因（選填）','reason','原先把暫停的 7 分鐘算進去了。')+notice('手填的實際時間不會回填成準點成功。離線即時按鍵則保留當下的操作時間。'),'先看更正影響')}`;
screens['correction-review']=()=>{const change=demo.pendingCorrection||{entry:'study',correctedMinutes:'18',actual:'2026-12-06T20:30'};const record=correctionRecords[change.entry] || correctionRecords.study;const wake=change.entry==='wake';const minutes=Number(change.correctedMinutes);const success=minutes>=25;return `${back('correction','修改內容')}${heading('更正預覽 / 尚未套用','變更哪些，保留哪些。',wake?'起床的實際行為時間已修改；原按鍵時間仍保留。':`12/06 主卡由 25 分鐘更正為 ${minutes} 分鐘。`)}<div class="panel">${details([['紀錄歸屬日',record.date],['當場規則版本',record.ruleVersion],...(wake?[['實際行為時間',escapeHTML(change.actual.replace('T',' '))],['原按鍵時間','12/07 07:08:00 · 不變'],['準點資格','手填不回填準點成功'],['日誌與戰報','依更正後實際行為重新判定']]:[['生活統計',`25 → ${minutes} 分鐘`],['該場判定',success?'維持達標':'成功 → 部分完成'],['該歸屬日封印',success?'維持原有效日，不重複增加':'不再計入有效日'],['受影響戰報','依原規則版本重算'],['連擊與進度','依後續事件順序重算']])])}</div><div class="panel feature"><div class="row left">${icon('shield')}<h3>已取得的紀念，仍然屬於你。</h3></div><p>晨鐘碎片、首次取得日與永久攻擊 +1 個百分點都會保留。卡背加上「當時紀錄後來有更新」。再次通過同層不重領。</p></div>${notice('如果這段時間有其他紀錄更新，將重新計算並請你再次確認影響。')}<div class="actions">${action(demo.correction?'已套用本機範例更正':'確認套用更正','apply-correction','primary',demo.correction?'disabled':'')}${btn('回去修改','correction','secondary')}</div>`;};

screens.battle=()=>{const isPartial=scenario==='partial'||(demo.lastResult==='partial'&&scenario==='default');const notdone=demo.lastResult==='notdone'&&scenario==='default';const zero=scenario==='zero-hp';let title='一個約定，又亮了一格。',copy='學習 25 分鐘 · 主卡成功';if(isPartial){title=scenario==='default' && demo.lastResult==='partial' ? '這次專注了 '+clockText(demo.reportSeconds ?? demo.timerSeconds)+'。' : '做到的 18 分鐘，也留下了。';copy='部分完成 · 本場反擊一次';}if(notdone){title='這次未執行，紀錄也保留下來。';copy='明確未做 · 本場反擊一次';}if(scenario==='exposed'){title='核心已暴露。';copy='傷害已足，還剩 2 次主約定。';}if(scenario==='seal-open'){title='封印已解。';copy='主卡日已足，還剩 6 HP。';}if(zero){title='回到這裡，就能再出發。';copy='生命歸零後，下一次主卡成功仍可攻擊。';}return `${back()}${heading('本次戰報 / 示意情境',title,copy)}<div class="center"><div class="medallion">${isPartial||notdone?'續':'光'}</div><div class="giant ${isPartial?'error':''}">${notdone?'−8':isPartial?'−4':'+10'}<small style="font-size:18px"> ${isPartial||notdone?'HP':'傷害'}</small></div><p class="micro">${isPartial||notdone?'不刪除進度，下次排到這項行動可接回。':'基傷 10 × 收藏加成 1.01，向下取整為 10。'}</p></div><div class="panel">${details([['本次封印',isPartial||notdone?'不增加':scenario==='exposed'?'1 / 3 · 尚需 2 日':scenario==='seal-open'?'2 / 2 · 已解':'+1 · 現為 1 / 2'],['Boss 剩餘',scenario==='exposed'?'1 HP · 不能提前擊破':scenario==='seal-open'?'6 HP':isPartial||notdone?'保留原進度':'10 / 20 HP'],['我的生命',zero?'0 → 12 / 24（上限一半，向上取整）':notdone?'24 → 16 / 24':isPartial?'24 → 20 / 24':'回復 2 HP · 目前 24 / 24'],['連擊',isPartial||notdone?'本次中斷':'第 1 次 · 加成 0']])}</div><details><summary>展開傷害與判定來源</summary><p>主卡傷害＝floor（基傷 × 收藏／配裝倍率）＋連擊與適用特效。第 3–6 次連擊 +2，第 7 次起 +4。支援成功固定 2 傷，每卡每日一次；支援不能打最後一擊。</p><p>休息、未遇觸發略過；待確認不能銜接前後成功。一天通關後的支援只留紀錄，不攻擊下一層。</p></details><div class="actions">${btn('回到今天','today')}${btn('看看港城燈塔','tower','secondary')}</div>`;};
screens.tower=()=>`${heading('第一章 / 港城燈塔','一層一層，靠近那道光。','先讓今天的一件事，成為長久的節奏。')}<div class="hero">${harbor()}<div class="hero-content"><p class="kicker">14 天初次旅程</p><h2 class="serif">霧港 · 01—03</h2></div></div><div class="tower-list"><a class="floor-card" href="#artifact"><span class="floor-number">01</span><div><h3>晚鐘守衛</h3><p>已通過 · 1 個有效日 · 晨鐘碎片</p></div>${icon('check')}</a><a class="floor-card current" href="#floor"><span class="floor-number">02</span><div><h3>霧港商人</h3><p>目前樓層 · 需要 2 個有效主卡日</p></div>${icon('arrow')}</a><a class="floor-card" href="#floor"><span class="floor-number">03</span><div><h3>灰燼騎士</h3><p>下一層 · 需要 3 個有效主卡日</p></div>${icon('lock')}</a></div><div class="panel muted-panel" style="margin-top:20px"><h3>遠方還有 96 層</h3><p>首輪先開放前三層，通過後可繼續打卡、換裝與回顧。第 4–99 層的敵招和卡圖仍待試玩後設計。</p></div>${scenario==='long-term'?`<table class="table"><thead><tr><th>樓層</th><th>每層有效日</th><th>累計</th></tr></thead><tbody>${[['1–3','1 / 2 / 3','6'],['4–11','4','38'],['12–22','5','93'],['23–33','6','159'],['34–44','7','236'],['45–55','8','324'],['56–66','9','423'],['67–77','10','533'],['78–88','12','665'],['89–98','15','815'],['99','20','835']].map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="footnote">每週 5 個有效日，下限約 167 週／3.2 年。這是遊戲下限估算，不是達成職涯成果的期限。</p>`:''}<div class="actions">${btn('查看攻略估時','estimate','secondary')}${btn('14 天試玩回顧','trial','text-button')}</div>`;
screens.floor=()=>`${back('tower','港城燈塔')}${heading('第 02 層 / 需要 2 個有效主卡日','霧港商人','他總會在你分心時，遞上一份看似划算的交易。')}<div class="hero">${harbor()}<div class="hero-content"><p class="kicker">出招預告</p><h2 class="serif">額度內，可閃避。</h2></div></div>${stats([['Boss 生命',scenario==='exposed'?'1':scenario==='seal-open'?'6':'20','/ 20'],['主卡封印',scenario==='seal-open'?'2':'0','/ 2'],['最低主卡日','2','日']])}${scenario==='exposed'?notice('核心已暴露，還剩 2 次約定。支援與額外傷害不會提前打出最後一擊。'):scenario==='seal-open'?notice('封印已解，剩餘 6 HP。仍需一次主卡成功才能打出最後一擊。'):''}<div class="panel"><h3>每一種主修，都有前進的路。</h3><p>額度週期守約可以拆掉護甲；零杯守約同樣有效。其他主修也能靠基礎主攻與封印通關。</p><p>不需要為了看見 MISS 而喝飲料。</p></div><div class="panel"><p class="kicker">首通紀念</p><h3>守夜燈芯</h3><p>收藏：生命上限 +2。配戴時，主卡有效持續時間達標額外回復 1 HP。首輪特效數值為試玩起點。</p></div><div class="actions">${btn('去完成今天的約定','today')}${btn('預覽首通領獎','reward','secondary')}</div><p class="footnote">Boss 護甲數值與動畫長度尚待試玩定案。</p>`;
screens.reward=()=>`${back('tower','港城燈塔')}${heading('首通領獎 / 第 01 層情境','晨鐘響了，為這次實踐。')}<div class="center"><div class="medallion" style="width:148px;height:148px;font-size:58px">鐘</div><h2 class="serif">晨鐘碎片</h2><p class="lead">你選了一件做得到的事，<br>也真的為它留了一段時間。</p></div><div class="panel feature">${details([['立即生效的收藏屬性','永久攻擊 +1 個百分點'],['下一次基礎主攻','floor(10 × 1.01)＝10'],['是否跨過整數門檻','尚未 · 收藏加成已生效'],['首次取得','2026/12/06 · 學習 25 分鐘']])}</div><div class="actions">${action('收進卡冊','collect')}${btn('查看卡背與裝備','artifact','secondary')}</div><p class="footnote">每段旅程每層首通只領一次。更正歷史紀錄，也會保留這份紀念。</p>`;
screens.album=()=>`${heading('神器卡冊 / 1 OF 99','走過的路，會留下形狀。','收藏屬性立即生效；裝備特效同時只選一張。')}${stats([['永久攻擊','+1','百分點'],['額外生命','+0','HP'],['已收藏','1','/ 99']])}<div class="artifact-grid"><a class="artifact-card" href="#artifact"><span class="pill">第 01 層 · 已收藏</span><div class="medallion">鐘</div><strong>晨鐘碎片</strong><small>${demo.equipped==='晨鐘碎片'?'目前配戴':'可配戴'} · 攻擊 +1 個百分點</small></a><a class="artifact-card locked" href="#floor"><span class="pill dim">第 02 層</span><div class="medallion">燈</div><strong>守夜燈芯</strong><small>待首次通過第 2 層</small></a><a class="artifact-card locked" href="#tower"><span class="pill dim">第 03 層</span><div class="medallion">燼</div><strong>餘燼指環</strong><small>待首次通過第 3 層</small></a><a class="artifact-card locked" href="#tower"><span class="pill dim">第 11 層 · 章王</span><div class="medallion">鴞</div><strong>守橋石鴞之瞳</strong><small>長程規劃 · 尚未開放</small></a></div><p class="footnote">奇數層收藏攻擊 +1 個百分點；偶數層生命上限 +2。99 張共 +50 個攻擊百分點與 +98 生命上限。</p><div class="actions">${btn('回到港城燈塔','tower','secondary')}</div>`;
screens.artifact=()=>`${back('album','神器卡冊')}${heading('ARTIFACT 001 / 晨鐘碎片','第一次，為自己敲響。')}<div class="medallion" style="width:136px;height:136px">鐘</div><div class="panel">${details([['首次取得日','2026/12/06'],['擊破行動','學習 25 分鐘'],['層內有效主卡日','1 日'],['收藏屬性','永久攻擊 +1 個百分點']])}</div>${demo.correction?notice('當時紀錄後來有更新。首次取得日、收藏與紀念卡仍保留。'):''}<div class="panel feature"><h3>配戴特效 · 晨鐘回音</h3><p>準點回報換成敲鐘演出，搭配晨鐘卡框。若偏好減少動效，可改為靜態回饋。</p><p>此卡沒有額外傷害特效。下一次基傷 10、收藏 +1%：主攻仍為 10。</p></div><div class="actions">${action(demo.equipped==='晨鐘碎片'?'卸下目前裝備':'配戴晨鐘碎片','equip')}${btn('回到卡冊','album','secondary')}</div><p class="footnote">卸下不影響永久收藏屬性。更換裝備只套用之後的場次，歷史戰報按原版本重播。</p>`;
screens.review=()=>`${heading('每週回顧 / 12.07—12.13','這一週，有哪一點不一樣？','只需留下一次真的有意義的前進。')}${stats([['完成','3','次'],['部分完成','1','次'],['待確認','1','次']])}<div class="week-grid" aria-label="週一、二、四完成；週三部分；週五待確認；六日休息">${['一','二','三','四','五','六','日'].map((d,i)=>`<div>${d}<span class="${[0,1,3].includes(i)?'yes':i===2?'partial':i===4?'unknown':''}">${[0,1,3].includes(i)?'✓':i===2?'半':i===4?'?':'休'}</span></div>`).join('')}</div><p class="quote">「這週哪一次行動，讓你的目標真的往前了？」</p>${form('review',select('挑一張行動卡','highlight',[['study','學習 25 分鐘'],['delivery','邀請一位使用者試用'],['skip','這週先留白']],'study')+area('想記下什麼？（選填）','reflection','','例如：終於發現使用者找不到新增按鈕。'),'存成這週的回顧',btn('這次略過','today','text-button'))}<div class="actions">${btn('查看習慣與成果趨勢','trends','secondary')}${btn('新增一張成果卡','outcome','text-button')}</div>`;
screens.trends=()=>`${back('review','每週回顧')}${heading('近 4 週 / 範例資料','規律之外，也看看方向。','預定機會、實際完成與未知分開顯示；不把未回報當成失敗。')}${stats([['預定機會','20','次'],['已完成','13','次'],['未回報','3','次']])}<div class="panel"><h3>每週實際完成</h3><div class="metric-chart" role="img" aria-label="四週依序完成 2、3、4、4 次">${[2,3,4,4].map(v=>`<div style="height:${v*20}%"><span>${v}</span></div>`).join('')}</div><p>依序：11/16、11/23、11/30、12/07。另有 4 次已回報未達標。</p></div><div class="panel feature"><h3>目標成果 · 使用者完成核心任務</h3><div class="row"><span class="wide-number">0 → 0</span>${pill('尚無變化','dim')}</div><p>近月更規律，但還沒有外部使用者完成任務。下週可以把一次開發，改成一次使用者試用。</p></div>${form('naturalness',select('遇到約定情境時，開始有多自然？（選填）','naturalness',[['skip','先不填'],['1','1 · 還需要很刻意'],['2','2 · 常需要提醒'],['3','3 · 一半一半'],['4','4 · 大多自然開始'],['5','5 · 很自然就開始']],'skip'),'保存這次感受')}<p class="footnote">依自己的變化觀察，不用固定天數判定是否形成習慣。</p>`;
screens.outcome=()=>`${back('review','每週回顧')}${heading('成果卡 / 任何一天都可以','今天做出的，值得留一張卡。','記下作品、外部回饋與下一個實驗。達成目標不必等到第 99 層。')}${scenario==='no-outcome'?notice('這一季還沒有可展示成果，也可以誠實留白。下一次章王回顧會呈現「尚未留下成果」。'):''}${form('outcome',field('成果標題','title','','text','例如：第一次讓使用者自行完成新增任務')+field('作品／證據連結（選填）','url','','url')+area('作品與外部回饋','feedback','','對方實際做了什麼、說了什麼？')+area('下一個實驗（選填）','experiment','')+field('成果原始數據（選填）','metric','','text','可填使用者數、交付件數；是否記錄金額由你決定。'),'留下這張成果卡',btn('還沒成果，先留白','review','text-button'))}${demo.outcomes.length?`<div class="section-head"><h2>本機已保存</h2></div>${demo.outcomes.map(o=>`<div class="panel"><h3>${escapeHTML(o.title)}</h3><p>${escapeHTML(o.feedback)}</p></div>`).join('')}`:''}`;
screens.estimate=()=>`${back('tower','港城燈塔')}${heading('攻略估時 / 算式預估','依照生活的節奏，估一段路。','這是幫你安排未來的估算，不改變同一配置的單次傷害。')}${scenario==='no-schedule'?`<div class="panel center"><div class="empty-art">${icon('clock')}</div><h2>尚無可估日期</h2><p>先排一個可做到的機會，再回來看看。</p></div>${btn('安排未來場次','schedule')}`:`<div class="panel feature"><p class="kicker">第 12 層示例 · 60 HP / 最少 5 個主卡日</p><div class="giant">約 2 週</div><p>每次主攻 10 傷，需要 6 次成功；預期每週成功 3 次。這是保守情境，實際可更長。</p></div>${details([['觀察期',scenario==='initial'?'尚無足夠資料':'最近 28 天（展示假設）'],['預定機會 / 回報樣本',scenario==='initial'?'0 / 0':'20 / 17'],['完成 / 未達標 / 未回報',scenario==='initial'?'0 / 0 / 0':'13 / 4 / 3'],['樣本完成率',scenario==='initial'?'初始假設，非個人預測':'13 / 17 · 約 76%'],['單次主攻','10 · 不隨完成率浮動']])}${notice(scenario==='initial'?'資料不足：採初始排程假設，不宣稱個人準確率。':'即使配裝讓每次傷害達 14，仍至少需要 5 個有效主卡日。週額度主修需等週期確認才批次結算。')}<div class="actions">${btn('調整未來排程','schedule')}${btn('比較配戴效果','artifact','secondary')}</div>`}<p class="footnote">AI 建議不可用時，計時、打卡與戰鬥照常運作。採樣區間仍待試玩驗證；此頁為可追溯算式示例。</p>`;
screens.season=()=>`${back('review','每週回顧')}${heading('季度交接','方向可以變，走過的路不會消失。')}<div class="panel"><p class="kicker">這一季的主修</p><h3>${escapeHTML(demo.goal)}</h3><p>已有 ${demo.outcomes.length} 張本機範例成果卡。可以帶著觀察，決定繼續、調整，或換方向。</p></div>${form('season',select('下一季想怎麼走？','decision',[['continue','延續這個方向'],['adjust','調整可驗證成果'],['change','換一個主修方向']],'continue')+area('帶到下一季的一句話（選填）','learning','')+notice('季度換方向會沿用塔層、神器與歷史紀錄。重新登塔是通關後的另一個選項，不會在此誤觸。'),'設定下一季成果')}`;
screens.settings=()=>`${back()}${heading('偏好設定','讓提醒，配合你的生活。')}<div class="panel"><a class="settings-row" href="#notifications"><span>通知與提醒<small>先測試，再決定適合的節奏。</small></span>${icon('bell')}</a><a class="settings-row" href="#schedule"><span>時區與每週排程<small>Asia/Taipei · 只變更未來場次</small></span>${icon('clock')}</a><a class="settings-row" href="#sync"><span>離線與同步<small>檢視待送出與需要確認的紀錄。</small></span>${icon('cloud')}</a><a class="settings-row" href="#season"><span>季度主修與成果<small>換方向，沿用塔層和卡冊。</small></span>${icon('flag')}</a><label class="settings-row"><span>減少動效<small>以文字和靜態圖示呈現攻防。</small></span><input type="checkbox" id="reduce-motion" class="toggle" ${demo.reduceMotion?'checked':''}></label><label class="settings-row"><span>就寢戰報隔天再看<small>回報後直接收尾，減少停留。</small></span><input type="checkbox" id="quiet-night" class="toggle" ${demo.quietNight!==false?'checked':''}></label></div><p class="footnote">提醒可以逐卡開關。即使關閉提醒，仍能在「今天」找到同一場次。</p>`;
screens.notifications=()=>`${back('settings','偏好設定')}${heading('通知設定','一聲提醒，剛好就好。','開始、結束與期末確認，各有自己的提醒。你可以逐卡調整。')}${scenario==='denied'?notice('瀏覽器通知權限已拒絕。可到瀏覽器設定調整，或直接使用「今天」。','error'):scenario==='unsupported'?notice('目前裝置不支援這種通知。站內提醒與今天的場次仍可使用。'):notice('iPhone／iPad 需 iOS／iPadOS 16.4 以上，先加入主畫面，再由你點按授權。')}<div class="panel">${['起床／就寢 · 約定時刻一次','學習 · 開始與預計結束','額度 · 週期結束確認'].map((name,i)=>`<label class="settings-row"><span>${name}</span><input type="checkbox" class="toggle" name="notification-${i}" checked></label>`).join('')}</div><div class="actions">${action('模擬開啟通知','enable-notifications')}${action('發送站內測試提醒','test-notification','secondary')}${btn('直接回今天操作','today','text-button')}</div><div id="notification-result" aria-live="polite"></div><p class="footnote">點開通知可直達該場次；快捷操作依裝置支援顯示。靜音、網路與系統可能使提示延遲。</p>`;
screens.sync=()=>`${back('settings','偏好設定')}${heading('離線與同步','離線時的努力，也會留下。','保留實際行為時間、操作時間與同步時間。同一事件重送不重複扣血或發獎。')}${scenario==='conflict'?notice('這張卡的紀錄在另一裝置有更新。先查看兩份版本，確認後再更正。','error'):pill(scenario==='offline'?'離線 · 等待恢復連線':'同步狀態示意','blue')}<div class="panel" style="margin-top:16px"><h3>07:03 起床 · 待送出</h3>${details([['操作時間','12/07 07:03:00'],['同步時間','尚未同步'],['來源','離線即時按鍵'],['歸屬日','12/07 · Asia/Taipei']])}</div><div class="panel"><h3>14:18 飲料 · 已同步</h3><p>重送確認：同一事件只保留一次結算。</p></div>${scenario==='conflict'?`<div class="panel">${details([['本機版本','學習 18 分鐘'],['已同步版本','學習 25 分鐘']])}</div>${btn('先查看更正影響','correction')}`:`<div class="actions">${action('模擬重試同步','retry-sync','primary',scenario==='offline'?'disabled':'')}${btn('查看生活紀錄','log','secondary')}</div>`}<div id="sync-result" aria-live="polite"></div><p class="footnote">離線時不用重複按鍵。恢復連線後會重送同一筆回報，不會重複扣血或發獎。</p>`;
screens.trial=()=>`${back('tower','港城燈塔')}${heading('14 天試玩 / 第 14 天情境','兩週，看看什麼真的適合你。','先觀察願不願意如實回報、願不願意回來，以及提醒有沒有融入生活。')}${stats([['實踐','8','日'],['如實未達標','2','次'],['待確認','2','次']])}<div class="panel"><h3>前 3 層的光，已經亮起。</h3><p>你可以繼續打卡、換裝和留下回顧。第 4 層以後仍待試玩回饋與完整設計。</p></div>${form('trial',area('上次知道會被打，最後有沒有回報？（選填）','honesty','')+area('什麼時候會想換成回復或連擊裝備？（選填）','equipment','')+area('哪一種提醒想保留、關閉或調整？（選填）','reminders',''),'保存試玩回顧',btn('繼續今天的約定','today','text-button'))}`;
screens.ending=()=>`${heading('第 99 層 / 長程結局提案','回望，已是一座亮著的港城。')}<div class="hero">${harbor()}<div class="hero-content"><h2 class="serif">你把很多個今天，<br>走成了一段路。</h2></div></div>${stats([['最低實踐','835+','次'],['有效時數','—','待真實紀錄'],['收藏','99','/ 99']])}<div class="panel feature"><h3>作品與外部回饋</h3><p>${demo.outcomes.length?escapeHTML(demo.outcomes[demo.outcomes.length-1].title):'尚未留下成果卡，也可以誠實留白。這段旅程的意義，由你用真實經驗命名。'}</p></div>${details([['永久收藏攻擊','+50 個百分點'],['額外生命上限','+98 HP'],['成果的檢查日期','由你定義，通關後仍可追蹤']])}<div class="actions">${action('沿用提醒，進入維持模式','maintain')}${action('規劃另一段登塔旅程','restart','secondary')}${btn('留一張此刻的成果卡','outcome','text-button')}</div><div id="ending-choice"></div><p class="footnote">此為結局狀態提案。835 次是遊戲下限，不是保證達成職涯或收入目標的期限。</p>`;
screens.system=()=>`${heading('DESIGN SYSTEM / V1','港城的共同語言。','深海藍承接安定感，港燈金指出下一個行動。資訊層級先於遊戲特效。')}<div class="section-head"><h2>色彩</h2></div><div class="token-swatches">${[['夜海','#0b1c24'],['卡片','#132a34'],['港燈','#edc77d'],['文字','#f3eee4'],['次要文字','#acbfc5'],['成功','#a9d4bb'],['警示','#f4b0a8'],['資訊','#accfe4']].map(([label,color])=>`<div class="swatch"><div style="background:${color}"></div><p>${label}<br>${color.toUpperCase()}</p></div>`).join('')}</div><div class="section-head"><h2>文字與空間</h2></div>${details([['頁面標題','27 / 39 · Semibold'],['內容／操作','14 / 24 · Regular / Semibold'],['註解','11 / 20 · Regular'],['數字','Georgia · 等寬數字'],['間距','4、8、12、16、24、32'],['圓角','10 操作 / 18 卡片'],['觸控','主要操作 ≥ 44 × 44']])}<div class="section-head"><h2>原創線條 icon · 24 × 24</h2></div><div class="icon-grid">${Object.keys(ICONS).map(name=>`<div>${icon(name)}<span>${name}</span></div>`).join('')}</div><div class="section-head"><h2>回饋與狀態</h2></div><div class="row">${pill('已完成','green')}${pill('待確認','dim')}${pill('需處理','red')}</div><p class="footnote">狀態同時用文字和圖示，不只依靠顏色。鍵盤焦點清楚可見，支援減少動效；不以計時逼迫誠實回報。</p><div class="actions">${btn('回到今天','today')}${btn('從旅程入口開始','welcome','secondary')}</div>`;

const EMPTY = {
 today:['今天還沒有約定','先選一件做得到的事，一張卡也可以開始旅程。','選一張行動卡','cards'],
 album:['第一份紀念，正在路上。','通過第 1 層後，晨鐘碎片會留在這裡。','看看今天的約定','today'],
 log:['還沒有生活紀錄','從今天的一次回報開始，不用補滿過去。','回到今天','today'],
 review:['這週還沒有回報','未知會保留未知。你可以直接留下這週的感受。','留下成果或想法','outcome'],
 trends:['資料還在慢慢累積','尚無足夠紀錄，不顯示虛構完成率。','回到今天','today'],
 outcome:['還沒有成果，也可以。','作品與外部回饋不必每週都有；有新發現再留一張卡。','建立成果卡','outcome'],
 estimate:['資料不足，先用初始假設','目前無個人樣本；可以先安排未來機會。','設定排程','schedule'],
 sync:['所有紀錄都已處理','目前沒有等待同步或需要檢視的事件。','查看生活紀錄','log'],
 cards:['還沒建立行動卡','計時、準點、額度，選一種貼近你的生活。','建立第一張卡','card-create']
};
function stateContent(item){
 if(scenario==='loading')return `${heading('正在讀取',item.title)}<div aria-busy="true" aria-label="正在載入 ${item.title}"><div class="skeleton"></div><div class="skeleton big"></div><div class="skeleton"></div><div class="skeleton"></div></div><p class="micro" role="status">正在讀取這一頁，請稍候。</p>${action('返回一般預覽','normal','secondary')}`;
 if(scenario==='error')return `${heading('這次沒有讀取成功',item.title)}<div class="state-view"><div class="empty-art">${icon('cloud')}</div><h2>資料暫時無法載入。</h2><p class="lead">你已留下的紀錄不會因這次錯誤被判定失敗。稍後再試一次。</p>${action('重新讀取','normal')}${btn('先回今天','today','text-button')}</div>`;
 if(scenario==='empty'){const [title,copy,label,route]=EMPTY[current]||['這裡還沒有紀錄','先完成一次設定或回報，內容會慢慢累積。','開始這個流程',current];return `${heading('起點，也是一種狀態',item.title)}<div class="state-view"><div class="empty-art">${icon('light')}</div><h2>${title}</h2><p class="lead">${copy}</p>${action(label,'empty-start','primary',`data-route="${route}"`)}</div>`;}
 return screens[current]();
}
function sectionFor(id){if(['tower','floor','battle','reward','estimate','trial'].includes(id))return'tower';if(['album','artifact'].includes(id))return'album';if(['review','trends','outcome','season','ending'].includes(id))return'review';return'today';}
function render(){
 const requested=location.hash.slice(1).split('?')[0];current=CATALOG.some(c=>c.id===requested)?requested:(client && !demo.loadout ? 'welcome' : 'today');
 const item=CATALOG.find(c=>c.id===current);
 const allowed=[...COMMON,...(SPECIAL[current]||[])];if(!allowed.some(s=>s[0]===scenario))scenario='default';
 if (client) {
   const timerVisible = current === 'timer' && !['loading', 'empty', 'error'].includes(scenario);
   document.title = item.title + ' · 99 微光成塔';
   document.body.classList.toggle('reduce-motion', !!demo.reduceMotion);
   client.draw({
     route: current, section: sectionFor(current), title: item.title, scenario, icons: ICONS, seconds: demo.timerSeconds,
     content: timerVisible ? '' : stateContent(item),
     timer: timerVisible ? { running: demo.timerRunning, display: clockText(demo.timerSeconds) } : null
   });
   const minutes = $('[name="minutes"]');
   if (minutes) minutes.step = 'any';
   return;
 }
 $('#scenario').innerHTML=allowed.map(([id,label])=>`<option value="${id}" ${id===scenario?'selected':''}>${label}</option>`).join('');
 $('#studio-title').textContent=item.title;$('#screen-select').value=current;
 document.title=`${item.title} · 99 微光成塔 UI/UX`;
 document.querySelectorAll('.nav-item').forEach(a=>{a.classList.toggle('active',a.dataset.screen===current);if(a.dataset.screen===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 $('#note-title').textContent=item.title;$('#note-copy').textContent=item.purpose;
 $('#note-meta').innerHTML=details([['SDD 對照',`第 ${item.sdd} 節`],['畫面 ID',item.id],['狀態覆蓋',allowed.map(s=>s[1]).join('、')],['交付狀態','本機可操作設計稿<br>Stitch 同步待完成']]);
 $('#app').innerHTML=`${scenario==='offline'?`<div class="offline-banner">${icon('offline')}離線情境 · 回報保留於本機，連線後待同步</div>`:''}<header class="app-top"><a class="app-brand" href="#today">${icon('light')}99 微光成塔</a><a class="icon-button" href="#settings" aria-label="開啟偏好設定">${icon('settings')}</a></header><main class="app-body" id="screen-content">${stateContent(item)}</main><nav class="bottom-nav" aria-label="主要導覽">${[['today','sun','今天'],['tower','tower','燈塔'],['album','cards','卡冊'],['review','review','回顧']].map(([id,i,label])=>`<a href="#${id}" class="${sectionFor(current)===id?'active':''}" ${sectionFor(current)===id?'aria-current="page"':''}>${icon(i)}${label}</a>`).join('')}</nav>`;
 if(scenario==='submitting'){$('#screen-content').insertAdjacentHTML('afterbegin','<div class="submit-curtain" role="status" aria-live="polite">正在送出這次回報…請勿重複提交。<br><button type="button" class="inline-button" data-action="normal">返回一般預覽</button></div>');$('#screen-content').querySelectorAll('button:not([data-action="normal"]),input,select,textarea').forEach(el=>el.disabled=true);}
 document.body.classList.toggle('reduce-motion',!!demo.reduceMotion);
 const minutes=$('[name="minutes"]');if(minutes)minutes.step='any';
}
function logEvent(title,detail){demo.events.push({title,detail,time:new Date().toLocaleTimeString('zh-TW',{hour12:false,hour:'2-digit',minute:'2-digit'})});if(demo.events.length>30)demo.events.shift();persist();}
function setScenario(value) {
  if (client && value === 'default') history.replaceState(null, '', '#' + current);
  scenario = value;
  render();
}
function requireText(data,key,label,error){const value=String(data.get(key)||'').trim();if(!value){error(`${label}還沒有填寫。`);return null;}return value;}
function validURL(value){if(!value)return true;try{return ['https:','http:'].includes(new URL(value).protocol);}catch{return false;}}
const RULES={withinQuota:(count,limit,mode)=>mode==='less'?count<limit:count<=limit, punctual:(press,target)=>press>=target&&press<=target+300000, durationSuccess:seconds=>seconds>=1500};
document.addEventListener('submit',event=>{
 const el=event.target;if(!el.matches('[data-form]'))return;event.preventDefault();if(scenario==='submitting')return;
 const data=new FormData(el);const error=(message)=>{const target=el.querySelector('.form-error');target.textContent=message;target.hidden=false;target.scrollIntoView({block:'nearest'});};
 const kind=el.dataset.form;let value;
 if(kind==='goal'){value=requireText(data,'goal','可驗證的成果',error);if(!value)return;if(!data.get('reviewDate'))return error('請選擇檢視日期。');Object.assign(demo,{goal:value,direction:data.get('direction'),reviewDate:data.get('reviewDate')});persist();go('baseline');}
 if(kind==='baseline'){value=requireText(data,'baseline','目前的起點',error);if(!value)return;demo.baseline=value;demo.baselineMetric=data.get('baselineMetric');persist();go('card-create');}
 if(kind==='card-create'){value=requireText(data,'cardName','行動卡名稱',error);if(!value)return;const type=data.get('cardType');if(['duration','quantity'].includes(type)&&(!data.get('target')||Number(data.get('target'))<=0))return error('目標需大於 0。');if(type==='quota'&&(!data.get('target')||!Number.isInteger(Number(data.get('target')))||Number(data.get('target'))<0||(data.get('limitMode')==='less'&&Number(data.get('target'))===0)))return error('上限需為非負整數；零次可用「最多 0 次」或「少於 1 次」。');if(type==='punctual'&&!data.get('targetTime'))return error('請選擇目標時刻。');if(type==='delivery'&&!requireText(data,'definition','驗收條件',error))return;if(type==='substitution'&&(!requireText(data,'trigger','觸發情境',error)||!requireText(data,'replacement','替代動作',error)))return;if(type==='checklist'&&!requireText(data,'steps','必做步驟',error))return;demo.created.push(Object.fromEntries(data));persist();toast('行動卡已保存在本機範例');go('schedule');}
 if(kind==='schedule'){if(!data.get('scheduledTime'))return error('請選擇約定時間。');if(data.getAll('days').length===0)return error('請至少選 1 個預定日；未選的日子視為休息。');demo.schedule={...Object.fromEntries(data),days:data.getAll('days')};persist();go('loadout');}
 if(kind==='loadout'){const supports=data.getAll('support');if(supports.length>2)return error('最多選 2 張戰鬥支援，其餘可作日誌卡。');if(data.get('main')==='quota'&&supports.includes('quota'))return error('同一張卡不能同時擔任主卡與支援。');if(scenario==='locked')demo.nextLoadout={main:data.get('main'),supports};else demo.loadout={main:data.get('main'),supports};persist();toast(scenario==='locked'?'已儲存明天的範例配置':'已儲存本機出戰配置');go('today');}
 if(kind==='result'){const minutes=Number(data.get('minutes'));if(!data.get('minutes')||!Number.isFinite(minutes)||minutes<0)return error('請填入 0 以上的實際分鐘。');const type=data.get('result')==='notdone'?'notdone':RULES.durationSuccess(Math.round(minutes*60))?'success':'partial';if(demo.mainSettled){toast('本場已結算；如需修改，請使用更正紀錄。');return go('log');}demo.mainSettled=true;demo.lastResult=type;demo.timerSeconds=Math.round(minutes*60);demo.reportSeconds=demo.timerSeconds;demo.timerRunning=false;demo.mainDone=type==='success';logEvent('學習回報',type==='success'?'主卡達標，本場結算一次':type==='notdone'?'明確未執行 · 本場受 8 傷':'部分完成 · 本場受 4 傷');scenario='default';go('battle');}
 if(kind==='late-checkin'){const actual=data.get('actualTime');if(!actual)return error('請填寫實際起床時間。');if(demo.checkins[checkinSlots.wake])return;demo.checkins[checkinSlots.wake]='journal';logEvent('起床補記',actual<='07:05'?'行為準時、晚按；只記日誌，無攻防／封印':'確實遲起；記部分完成，受 4 傷');toast('已保存生活紀錄；不會補成準點成功');go('log');}
 if(kind==='quota-close'){const total=Number(data.get('total'));if(!data.get('total')||!Number.isInteger(total)||total<0)return error('請填入 0 以上的整數杯數。');if(!data.get('confirm'))return error('請先勾選確認最終總量。');const within=RULES.withinQuota(total,2,quotaModeForWeek(quotaWeek));const newHit=!within&&!demo.quotaHit;demo.quota=total;if(newHit)demo.quotaHit=true;logEvent('週額度已確認',within?`共 ${total} 杯，守約；主卡日資格依排程與日結判定`:`共 ${total} 杯，未守約；${newHit?'補結算一次 8 傷':'本週已扣過，不重扣'}`);toast(within?'週期守約已記錄；可查看獨立的週主卡結算範例':'已保留真實總數，本週不重複扣血');go(within?'weekly':'log');}
 if(kind==='portion'){const amount=Number(data.get('amount'));if(!Number.isInteger(amount)||amount<=0)return error('請填入大於 0 的整數頁數。');demo.pages+=amount;logEvent('閱讀紀錄',`新增 ${amount} 頁，今日共 ${demo.pages} 頁；今天為日誌卡`);toast(demo.pages>=10?'目標達成，已留下生活紀錄':'這幾頁也留下了');render();}
 if(kind==='delivery'){value=requireText(data,'description','具體交付內容',error);if(!value)return;if(!validURL(data.get('url')))return error('請使用有效的 http 或 https 連結。');if(!data.get('verified'))return error('請先確認已符合事先約定的條件。');if(demo.delivered)return toast('此範例場次已回報，未重複結算。');demo.delivered=true;logEvent('交付成果',value);toast('本機範例交付已保存');go('log');}
 if(kind==='checklist'){if(demo.checklistSettled){toast('本場已回報，如需調整請使用更正紀錄。');return go('log');}demo.checklistSettled=true;demo.checked=data.getAll('steps');logEvent('睡前清單',demo.checked.length===3?'3 / 3 全部完成；一場只結算一次':`${demo.checked.length} / 3，部分完成；場次範例`);toast(demo.checked.length===3?'全部完成，留下這一場紀錄':'已如實保留部分完成');go('log');}
 if(kind==='correction'){if(data.get('entry')==='study'&&(!data.get('correctedMinutes')||Number(data.get('correctedMinutes'))<0))return error('請填入 0 以上的實際分鐘。');demo.pendingCorrection=Object.fromEntries(data);persist();go('correction-review');}
 if(kind==='review'){demo.reflection=Object.fromEntries(data);persist();toast('這週的回顧已保存在本機');go('outcome');}
 if(kind==='naturalness'){demo.naturalness=data.get('naturalness');persist();toast('感受已保存在本機；未填也不影響進度');}
 if(kind==='outcome'){value=requireText(data,'title','成果標題',error);if(!value)return;if(!requireText(data,'feedback','作品或外部回饋',error))return;if(!validURL(data.get('url')))return error('請使用有效的 http 或 https 連結。');demo.outcomes.push(Object.fromEntries(data));persist();toast('成果卡已保存在本機');render();}
 if(kind==='season'){demo.nextSeason=Object.fromEntries(data);persist();go('goal');toast('設定下一季成果；既有塔層與卡冊會沿用');}
 if(kind==='trial'){demo.trial=Object.fromEntries(data);persist();toast('試玩回顧已保存在本機');go('today');}
});
document.addEventListener('click',event=>{
 if(current==='quota' && event.target.closest('a[href="#quota-close"]'))resumeQuotaScenario();
 const el=event.target.closest('[data-action]');if(!el||el.disabled)return;const act=el.dataset.action;
 if(act==='normal')return setScenario('default');
 if(act==='empty-start'){scenario='default';return go(el.dataset.route);}
 if(act==='timer-toggle'){demo.timerRunning=!demo.timerRunning;persist();render();}
 if(act==='timer-target'){demo.timerSeconds=1500;demo.timerRunning=false;persist();render();toast('已切換到 25:00 達標情境');}
 if(act==='checkin'){const slot=checkinSlot();if(demo.checkins[slot]||scenario==='early')return;demo.checkins[slot]='punctual';logEvent(scenario==='midnight'?'準備就寢':'已起床','準點回報 · 支援成功，本卡今日只結算一次');toast(scenario==='midnight'?'已記下就寢；戰報留到隔天':'晨鐘已響，這次支援已記錄');go('today');}
 if(act==='quota-add'){resumeQuotaScenario();demo.quota++;const within=RULES.withinQuota(demo.quota,2,quotaModeForWeek(quotaWeek));const newHit=!within&&!demo.quotaHit;if(newHit)demo.quotaHit=true;logEvent('飲料紀錄',within?'MISS · 無傷害，無額外獎勵':newHit?'首次越界 · 本週受 8 傷':'已超額 · 不重複扣血');render();toast(within?'MISS · 沒有扣血，也沒有獎勵':newHit?'首次越界，本週受 8 傷':'已記錄，不重複扣血');}
 if(act==='quota-undo'){resumeQuotaScenario();if(!demo.quota)return;demo.quota--;logEvent('撤銷上一筆飲料','已更新範例總量；正式版須以更正事件重算');render();toast('上一筆已撤銷，本機總量已更新');}
 if(act==='quota-day'){resumeQuotaScenario();demo.dayConfirmed=true;logEvent('額度日結',`確認今天共 ${demo.quota} 杯；主卡資格由當日凍結配置決定`);render();toast('今日已確認；週主修需等週末守約才結算');}
 if(act==='weekly-report'){$('#weekly-results').innerHTML=notice('12/07 → 12/08 → 12/10 → 12/12：依歸屬日逐筆結算。週三學習已占名額；週五未知不計入。此為獨立資格示例，尚未執行後端戰鬥。');}
 if(act==='urge'){demo.urged=true;logEvent('衝動出現','準備執行替代動作');render();}
 if(act==='replace'){if(!demo.urged||demo.replaced)return;demo.replaced=true;logEvent('替代動作完成','本日反制一次；重複情境仍可保留日誌');render();toast('你把注意力帶回來了');}
 if(act==='no-trigger'){logEvent('未遇觸發','略過本場攻防與連擊判定');toast('已記為未遇觸發');go('today');}
 if(act==='apply-correction'){if(demo.correction)return;demo.correction=true;logEvent('生活紀錄已更正','展示重算影響；晨鐘碎片、取得日和收藏屬性保留');toast('範例更正已套用，神器仍在卡冊');go('artifact');}
 if(act==='collect'){demo.collected=true;persist();toast('晨鐘碎片已在卡冊，不會重複領取');go('album');}
 if(act==='equip'){demo.equipped=demo.equipped==='晨鐘碎片'?'':'晨鐘碎片';persist();render();toast(demo.equipped?'已配戴晨鐘碎片':'已卸下；永久收藏屬性仍生效');}
 if(act==='enable-notifications'){demo.notifications=true;persist();$('#notification-result').innerHTML=notice('展示通知已開啟。本原型未取得系統推播權限。','success');}
 if(act==='test-notification'){$('#notification-result').innerHTML=`<div class="panel feature"><p class="kicker">站內測試提醒</p><h3>學習 25 分鐘 · 現在開始</h3><p>點開提醒，直接回到同一場次。</p>${btn('開啟這次場次','timer','text-button')}</div>`;}
 if(act==='retry-sync'){$('#sync-result').innerHTML=notice('範例重試完成：同一事件未新增第二筆。本原型未連接同步伺服器。','success');}
 if(act==='maintain'){demo.maintenance=true;persist();toast('已選擇維持模式範例；沿用提醒與紀錄');go('today');}
 if(act==='restart'){$('#ending-choice').innerHTML=`<div class="panel"><h3>先規劃下一個目標</h3><p>原旅程的卡冊與成果會留存。此原型只開啟規劃，不清除任何既有紀錄。</p>${btn('寫下新方向','goal','text-button')}</div>`;}
});
document.addEventListener('change',event=>{
 const el=event.target;
 if(el.name==='entry'){document.querySelector('#correction-duration').hidden=el.value==='wake';document.querySelector('[name=actual]').value=el.value==='wake'?'2026-12-07T06:55':'2026-12-06T20:30';}
 if(el.name==='cardType')$('#card-fields').innerHTML=cardFields(el.value);
 if(el.name==='nextQuotaMode'){
   demo.scheduledQuotaRule={effectiveWeek:nextQuotaWeek,mode:el.value};
   persist();
   toast('已儲存下週額度，12/14 生效');
 }
 if(el.name==='steps'){demo.checked=Array.from(document.querySelectorAll('[name="steps"]:checked')).map(i=>i.value);persist();$('#checklist-count').textContent=`${demo.checked.length} / 3 項完成`;}
 if(el.id==='reduce-motion'){demo.reduceMotion=el.checked;persist();document.body.classList.toggle('reduce-motion',el.checked);}
 if(el.id==='quiet-night'){demo.quietNight=el.checked;persist();}
});
if (!client) {
  let group='';$('#screen-nav').innerHTML=CATALOG.map((item,i)=>{let header='';if(item.group!==group){group=item.group;header=`<p class="nav-group">${group}</p>`;}return`${header}<a class="nav-item" href="#${item.id}" data-screen="${item.id}"><span>${String(i+1).padStart(2,'0')}</span>${item.title}</a>`;}).join('');
  $('#screen-select').innerHTML=CATALOG.map(item=>`<option value="${item.id}">${item.title}</option>`).join('');
  $('#screen-select').addEventListener('change',e=>{scenario='default';go(e.target.value);});
  $('#scenario').addEventListener('change',e=>setScenario(e.target.value));
  $('#device').addEventListener('change',e=>$('.device').style.width=e.target.value+'px');
  $('#reset-demo').addEventListener('click',()=>{demo=structuredClone(initial);persist();scenario='default';render();toast('已重設本機展示資料');});
}
window.addEventListener('hashchange',()=>{scenario=routeScenario();render();window.scrollTo(0,0);});
if(new URLSearchParams(location.search).has('capture'))document.body.classList.add('capture');
setInterval(()=>{if(demo.timerRunning){demo.timerSeconds++;persist();if(client && current==='timer') render();else if(current==='timer'&&$('#timer-time'))$('#timer-time').textContent=clockText(demo.timerSeconds);}},1000);
if (!client) window.Atlas={catalog:CATALOG,special:SPECIAL,common:COMMON,icons:ICONS,rules:RULES,quotaModeForWeek,setScenario,reset:()=>{demo=structuredClone(initial);persist();scenario='default';render();},getDemo:()=>structuredClone(demo)};
render();
