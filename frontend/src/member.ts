import * as React from 'react';
import { clock } from './journey.js';
import { timeZoneLabel } from './time-zone.js';
import { SecurityPanel, type SettingsMode } from './security.js';

import { art,areas,bosses,hints,treasures } from './nine-lights.js';
import { ChapterView, DailyPlan, Lights, Story, numberName, picture, type Chapter, type Page } from './chapter.js';

const h = React.createElement;
type Me = {member: {id:string; handle:string; time_zone:string} | null;
  recovery_expires_at?: string|null;
  journey?: {id:string; goal:string; goal_revision:number; rule_id:string}};
type GoalDraft = { id:string; text:string; revision:number };
type Day = {
  session_id:string; local_day:string; phase:'ready'|'running'|'paused'|'confirm'|'report';
  revision:number; rule_id:string; target_seconds:number; elapsed_ms:number; hp:number;
  floor:number; equipped:number; required_seals:number; seals:number; enemy:number; max_hp:number;
  receipt: null | {seconds:number; result:'success'|'partial'|'unknown'; before:number; hp:number;
    seals:number; combo?:number; attack?:number; returning:boolean; award:string|null};
};
type Credentials = 'login'|'register';

function battleProgress(d:Day) {
  return h('div',{className:'merchant-progress'},
    h('span',null,(d.floor===2?'商人':d.floor===9?'章王':'守關者')+' '+d.enemy+' HP'),
    h('span',null,'主卡封印 '+d.seals+' / '+d.required_seals,
      Array.from({length:d.required_seals},(_,i)=>h('i',{key:i,className:i<d.seals?'lit':'','aria-hidden':true}))));
}

async function api<T>(path:string, body?:object, method='POST'): Promise<T> {
  const res=await fetch('./api/v1/'+path, {
    cache:'no-store', signal:AbortSignal.timeout(15000),
    ...(body ? {method,headers:{'Content-Type':'application/json','X-Glimmerkeep':'member'},
      body:JSON.stringify(body)} : {})
  });
  if (!res.ok) throw res.status;
  return res.json() as Promise<T>;
}

export function Member() {
  const [me,setMe]=React.useState<Me>();
  const [mode,setMode]=React.useState<Credentials>('login');
  const [settings,setSettings]=React.useState<SettingsMode>();
  const [notice,setNotice]=React.useState('');
  const [draft,setDraft]=React.useState<GoalDraft>();
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [day,setDay]=React.useState<Day>();
  const [now,setNow]=React.useState(Date.now);
  const [saved,setSaved]=React.useState(0);
  const [zone]=React.useState(()=>Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const guard=React.useRef(false);
  const loadedPlayer=React.useRef<string>(undefined);
  const pending=React.useRef<{path:string; body:object; key:string} | null>(null);
  const member=me?.member, journey=me?.journey;
  const [chapter,setChapter]=React.useState<Chapter>();
  const [page,setPage]=React.useState<Page>();
  const [animated,setAnimated]=React.useState('');
  const index=(day?.floor??1)-1;
  const running=day?.phase==='running';
  const seconds=day ? Math.floor((day.elapsed_ms + (running ? Math.max(0,now-saved) : 0))/1000) : 0;

  function show(next?:Day) {
    const stamp=Date.now();
    setSaved(stamp);setNow(stamp);setDay(next);
  }
  async function load() {
    const next=await api<Me>('me');
    const today=next.journey ? await api<Day>('journeys/'+next.journey.id+'/today') : undefined;
    if (loadedPlayer.current!==next.member?.id) {
      loadedPlayer.current=next.member?.id;
      setChapter(undefined);setPage(undefined);setAnimated('');
      setSettings(undefined);setNotice('');setDraft(undefined);
    }
    setMe(next);show(today);
    pending.current=null;
  }
  function signedOut() {
    loadedPlayer.current=undefined;
    setChapter(undefined);setPage(undefined);setAnimated('');
    setSettings(undefined);setMode('login');setMe({member:null});setDraft(undefined);
    setNotice('');show();pending.current=null;window.scrollTo(0,0);
  }
  async function run(job:()=>Promise<void>, auth?:Credentials|SettingsMode) {
    if (guard.current) return;
    guard.current=true;setBusy(true);setError('');
    try { await job(); }
    catch (status) {
      if (status===409 && auth==='register') setError('這個代號無法使用，請換一個。');
      else if (status===401 && auth==='recover') setError('代號或復原碼無效，請確認是否已用過或過期。');
      else if (status===403 && (auth==='change'||auth==='generate')) setError('請確認目前密碼是否正確。');
      else if (status===401 && (auth==='login'||auth==='register')) setError('代號或密碼不正確，請再試一次。');
      else if (status===401 || status===403 || status===409) {
        setMe(undefined);show();pending.current=null;setSettings(undefined);
        try { await load(); setError(status===409?'另一個畫面已更新進度。已讀取最新紀錄。':'登入狀態已變更，請重新確認。'); }
        catch { setError('暫時讀不到旅程，請再試一次。'); }
      } else if (status===429) setError('嘗試次數較多，請稍等一分鐘再試。');
      else if (status===422) setError('請確認輸入內容及時區設定。');
      else setError('無法確認伺服器狀態，請檢查連線並重新讀取。');
    } finally { setBusy(false);guard.current=false; }
  }

  React.useEffect(()=>{
    const sync=()=>{if(!document.hidden) void run(load);};
    void run(load);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('focus',sync);
    window.addEventListener('pageshow',sync);
    return ()=>{
      document.removeEventListener('visibilitychange',sync);
      window.removeEventListener('focus',sync);
      window.removeEventListener('pageshow',sync);
    };
  },[]);
  React.useEffect(()=>{
    if (!running) return;
    const tick=window.setInterval(()=>setNow(Date.now()),200);
    return ()=>window.clearInterval(tick);
  },[running]);
  // Keep the id on retry after an interrupted response, including an unacknowledged finish.
  async function send(path:string, data:object, field:'request_id'|'event_id') {
    const key=path+JSON.stringify(data);
    if (pending.current?.key!==key) pending.current={path,body:{...data,[field]:crypto.randomUUID()},key};
    const response=await api<Day>(path,pending.current.body);
    if (field==='event_id' && response.receipt) {
      // A report submitted after midnight still belongs to the original day.
      pending.current=null;
      show(response);
      setAnimated(response.session_id);
      window.scrollTo(0,0);
    } else await load();
  }
  const event=(action:string)=>()=>void run(()=>send('journeys/'+journey!.id+'/events',{
    session_id:day!.session_id,expected_revision:day!.revision,rule_id:day!.rule_id,source:'web',action
  },'event_id'));
  const button=(text:string, click:()=>void, style='primary')=>
    h('button',{type:'button',className:style,disabled:busy,onClick:click},text);
  const note=(text:string)=>h('p',{className:'nl-note'},text);
  const submit=(text:string)=>h('button',{className:'primary',type:'submit',disabled:busy},busy?'連線中…':text);
  function authForm(){
    const signup=mode==='register';
    return h('form',{key:mode,className:'nl-panel',onSubmit:(e:React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      const values=new FormData(e.currentTarget);
      const handle=String(values.get('handle')).trim(), password=String(values.get('password'));
      if (!/^[a-zA-Z0-9_]{4,24}$/.test(handle) || password.length<12 || !password.trim()) {
        setError('代號限 4–24 位英數或底線，密碼至少 12 個字元。');return;
      }
      if (signup && password!==values.get('again')) {setError('兩次密碼不同，請重新確認。');return;}
      void run(async()=>{
        await api('auth/'+mode,{handle,password,...(signup?{time_zone:zone}:{})});
        await load();
      },mode);
    }},
      h('h2',null,signup?'建立測試帳號':'登入你的旅程'),
      note(signup?'請用測試代號和專用密碼。註冊後請到帳號設定保存復原碼。':'換一台裝置，也能接著上次的進度。'),
      h('label',null,'旅人代號',h('input',{required:true,name:'handle',maxLength:24,autoComplete:'username',
        autoCapitalize:'none',placeholder:'4–24 位英數或底線'})),
      h('label',null,'密碼',h('input',{required:true,type:'password',name:'password',maxLength:128,
        autoComplete:signup?'new-password':'current-password',placeholder:'至少 12 個字元'})),
      signup && h('label',null,'再次輸入密碼',h('input',{required:true,type:'password',name:'again',autoComplete:'new-password',maxLength:128})),
      signup && note('每日任務時區　'+timeZoneLabel(zone)),
      submit(signup?'註冊並登入':'登入'),
      !signup && button('忘記密碼？',()=>openSettings('recover'),'text-button'),
      button(signup?'已有帳號，返回登入':'建立測試帳號',()=>{setError('');setMode(signup?'login':'register');},'secondary'));
  }
  function goalForm(){
    return h('form',{className:'nl-panel',key:member!.id,onSubmit:(e:React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      const goal=String(new FormData(e.currentTarget).get('goal')).trim();
      if (!goal) {setError('請先寫下一個小目標。');return;}
      void run(()=>send('journeys',{player_id:member!.id,goal,rule_id:'nine-member-preview-v1'},'request_id'));
    }},
      h('h2',null,'想靠近哪一個目標？'),
      note('從每天專注學習 25 分鐘開始。一次進行一段旅程，目標文字可以隨時修改。'),
      h('label',null,'我的目標',h('input',{name:'goal',maxLength:80,required:true,placeholder:'例如，讀完第一本日文小說'})),
      note('目標會存到測試伺服器。請用範例，不填個人資料。'),
      submit('建立會員旅程'));
  }
  function goalPanel() {
    if (!journey) return null;
    const { id,goal,goal_revision }=journey;
    if (!draft || draft.id!==id) return h('div',{className:'goal-row'},
      h('p',{className:'my-goal'},goal),
      button('修改目標',()=>{
        setDraft({id,text:goal,revision:goal_revision});setError('');setNotice('');
      },'text-button'));
    const changed=draft.revision!==goal_revision;
    return h('form',{className:'nl-panel goal-editor',onSubmit:(e:React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      const text=draft.text.trim();
      if (!text) {setError('請先寫下目標。');return;}
      void run(async()=>{
        try {
          const update=await api<{goal:string;goal_revision:number}>('journeys/'+id+'/goal',
            {goal:text,goal_revision},'PATCH');
          setMe(prev=>prev?.journey?.id===id ? {...prev,journey:{...prev.journey,...update}} : prev);
          setDraft(undefined);setNotice('目標已更新，原本的進度已保留。');
        } catch (status) {
          if (status!==409) throw status;
          await load();
        }
      });
    }},
      h('label',null,'修改我的目標',h('input',{name:'edited_goal',value:draft.text,required:true,maxLength:80,
        disabled:busy,autoFocus:true,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>setDraft({...draft,text:e.target.value})})),
      changed ? h('div',{className:'goal-conflict',role:'alert'},'另一台裝置已更新目標。請確認是否用上方草稿取代：',h('p',null,goal)) :
        note('只修改文字。天數、生命和獎勵都會保留，正在進行的計時不會暫停。'),
      submit(changed?'用草稿取代最新目標':'儲存目標'),
      button(changed?'保留最新目標':'取消修改',()=>{setDraft(undefined);setError('');},'secondary'));
  }
  const chapterPath='journeys/'+journey?.id+'/chapter';
  function navigate(next?:Page) {
    setError('');setNotice('');setAnimated('');
    void run(async()=>{
      if(next) setChapter(await api<Chapter>(chapterPath));
      else {await load();setChapter(undefined);}
      setPage(next);window.scrollTo(0,0);
    });
  }
  function saveChapter(patch:{reflection:string}|{equipped:number},done?:()=>void) {
    void run(async()=>{
      try {
        const latest=await api<Chapter>(chapterPath,{revision:chapter!.revision,...patch},'PATCH');
        setChapter(latest);done?.();
        setNotice('reflection' in patch?'初航回信已保存。':patch.equipped?'已配戴「'+treasures[patch.equipped-1]+'」。':'已卸下神器。');
      } catch(status) {
        if(status!==409) throw status;
        setChapter(await api<Chapter>(chapterPath));
        setNotice('進度有變動，請確認最新內容再儲存。');
      }
      window.scrollTo(0,0);
    });
  }
  function actionPanel(d:Day){
    const r=d.receipt, ready=d.phase==='ready', confirm=d.phase==='confirm';
    const reached=seconds>=d.target_seconds;
    const finale=d.floor===9;
    const title=r?.award ? (finale?'九盞燈，都亮了':'第'+numberName(d.floor)+'盞燈亮了')
      : r?.result==='success'?'第'+numberName(r.seals)+'道封印解開了':r?.result==='partial'?'你已經開始了':'今天先留白';
    if (r) return h('section',{className:'nl-panel daily-report',key:d.session_id},
      animated===d.session_id && h('div',{className:'sparks '+r.result,'aria-hidden':true},
        Array.from({length:10},(_,i)=>h('i',{key:i}))),
      h('small',null,d.local_day+'　／　日報已保存'),
      h('h2',null,title),
      note('專注 '+clock(r.seconds)+'　·　生命 '+r.before+' → '+r.hp+' HP'),
      battleProgress(d),
      r.result==='success' && r.combo && note('連擊 '+r.combo+'　·　攻擊 '+r.attack+' 點'+
        (d.enemy===1 && d.seals<d.required_seals?'　·　還有封印未解開':'')),
      d.equipped>0 && h('div',{className:'equipped-token'},
        h('img',{src:picture('relic'+(d.equipped-1)),alt:''}),'本次配戴　'+treasures[d.equipped-1]),
      r.returning && note('回歸反制成功。你回來了，這次守關者沒能攔住你。'),
      r.award ? h(React.Fragment,null,h('strong',null,'已收藏　'+r.award),
        h(Lights,{count:d.floor}),
        note((d.floor%2?'永久攻擊加成提升 1 個百分點':'生命上限提升 2 點')+'，已回滿至 '+d.max_hp+' HP。'),
        h(Story,{index}),
        finale?h(React.Fragment,null,h('strong',{className:'medal'},'第一章完成　·　初航勳章'),
          button('初航回信',()=>navigate('初航回信')),note('第 10 層尚未開放。第 99 層才是完整終章。')):
          note('下一個任務日，前往第'+numberName(d.floor+1)+'層挑戰「'+bosses[index+1]+'」。'))
        : r.result==='success'?note('再完成 '+(d.required_seals-r.seals)+' 個達標日，就能獲得'+treasures[index]+'。')
        : note(r.result==='partial'?'今天的努力也算數。明天再回來，已解開的封印都會保留。':'不扣生命，也不計入通關。明天可以重新挑戰。'),
      button('重新讀取今日進度',()=>void run(load),'secondary'));
    return h('section',{className:'nl-panel'},
      h('small',null,d.local_day+'　／　學習主卡'),
      h('h2',null,ready?(d.floor===1?'先翻開一頁就好':d.floor===2?'今天，少一個干擾':hints[index]):confirm?'確認今天的專注':'專注學習　·　25 分鐘'),
      battleProgress(d),
      d.equipped>0 && note('配戴　'+treasures[d.equipped-1]),
      ready?h(React.Fragment,null,
        note('每天專注 25 分鐘，再累積 '+(d.required_seals-d.seals)+' 個達標日即可通關。'),
        h(DailyPlan,{index,key:d.session_id})) :
        h(React.Fragment,null,h('div',{role:'timer',className:'nl-clock'},clock(seconds)),
          h('progress',{value:Math.min(seconds,d.target_seconds),max:d.target_seconds,'aria-label':'今日專注進度'}),
          note(confirm?'時間已凍結。確認後，今天不能再結算。':running?'正在計時　·　暫停時不計入':'已暫停　·　下次可以接著讀')),
      ready ? button('開始專注',event('start')) :
      confirm ? h(React.Fragment,null,
        button(reached?'確認達標':d.equipped===4?'確認部分完成（−2 HP）':'確認部分完成（−4 HP）',event('report')),
        button('返回繼續挑戰',event('back'),'secondary'),
        button('保留為未確認（不扣血）',event('unknown'),'text-button')) :
        h(React.Fragment,null,button(running?'暫停':'繼續計時',event(running?'pause':'start')),
          button('結束並回報',event('finish'),'secondary')));
  }

  function openSettings(panel?:SettingsMode) {
    setSettings(panel);setError('');setNotice('');setAnimated('');window.scrollTo(0,0);
  }
  const security = settings && (settings==='recover' ? me && !member : member) &&
    h(SecurityPanel,{key:(member?.id??'guest')+settings,member,mode:settings,busy,expires:me?.recovery_expires_at,
      onBack:()=>openSettings(),onMode:openSettings,clearError:()=>setError(''),
      onSubmit:(data,display)=>void run(async()=>{
        if (settings==='generate') {
          const saved=await api<{code:string;expires_at:string}>('auth/recovery-code',data);
          setMe(prev=>prev && {...prev,recovery_expires_at:saved.expires_at});
          display(saved);
        } else {
          await api(settings==='recover'?'auth/reset-password':'auth/change-password',data);
          signedOut();setNotice('密碼已更新。請用新密碼登入，再建立新的復原碼。');
        }
      },settings)});
  const shelf=member && journey && page && chapter && !security;
  const artName=day?.receipt?.award?'relic'+index:journey?art[index]:'harbor';
  const reveal=day?.receipt?.award && day.session_id===animated;
  return h('main',{className:'nl member'+(security?' account-view':reveal&&!shelf?' nl-clear':''),'aria-busy':busy},
    h('header',null,h('a',{href:'#welcome'},'‹　九燈初航'),
      member ? h('div',{className:'member-tools'},
        !security && !shelf && !draft && button('帳號設定',()=>openSettings('settings'),'text-button'),
        button('登出',()=>void run(async()=>{await api('auth/logout',{});signedOut();}),'text-button'))
        : h('span',null,'會員測試')),
    shelf ? null : security ? h('div',{className:'nl-art'},
      h('img',{src:'./first-light/harbor.webp',alt:''}),
      h('div',null,h('small',null,'九燈初航　／　會員旅程'),h('h1',null,member?'帳號設定':'找回旅程'))) :
    h('div',{className:'nl-art'},
      h('img',{src:picture(artName),alt:''}),
      h('div',null,h('small',null,journey?'第'+numberName(index+1)+'層　／　'+(index===8?'章王挑戰':areas[index]):'微光成塔　／　九燈初航'),
        h('h1',null,journey?bosses[index]:member?'你的第一段旅程':'回到燈火旁'))),
    member && !shelf && h('div',{className:'identity'},h('span',null,member.handle+' · '+timeZoneLabel(member.time_zone)),
      !security && day && h('span',null,'♡ '+day.hp+' / '+(day.max_hp??24))),
    (security || shelf) && running && h('p',{className:'member-notice'},'專注仍在計時，返回旅程即可暫停。'),
    !security && !shelf && goalPanel(),
    notice && h('p',{className:'member-notice',role:'status'},notice),
    error && h('div',{role:'alert',className:'member-error'},error,button('重新讀取',()=>void run(load),'text-button')),
    shelf && day ? h(ChapterView,{key:journey.id+page,chapter,page,floor:day.floor,goal:journey.goal,busy,
      close:()=>navigate(),navigate,save:saveChapter}) :
    security || (!me ? !error && note('正在確認登入狀態…') : !member ? authForm() : !journey ? goalForm() : day && actionPanel(day)),
    day && !security && !shelf && !draft && h('nav',{className:'chapter-links','aria-label':'第一章'},
      button('燈塔',()=>navigate('燈塔'),'secondary'),button('神器卡冊',()=>navigate('神器卡冊'),'secondary')),
    h('footer',null,'會員測試　·　與快轉試玩分開保存'));
}
