import * as React from 'react';
import { BattleScene, BattleSummary, confirmedClear, useBattle, type Day } from './Battle.js';
import { FirstMedal, RelicCard } from './Rewards.js';
import { timeZoneLabel } from './time-zone.js';
import { SecurityPanel, type SettingsMode } from './security.js';

import { HarborHome, Icon } from './HarborHome.js';
import { bosses,treasures } from './nine-lights.js';
import { ChapterView, DailyPlan, Lights, numberName, picture, type Chapter, type Page } from './chapter.js';

const h = React.createElement;
type Me = {member: {id:string; handle:string; time_zone:string} | null;
  recovery_expires_at?: string|null;
  journey?: {id:string; goal:string; goal_revision:number; rule_id:string}};
type GoalDraft = { id:string; text:string; revision:number };
type Credentials = 'login'|'register';

async function api<T>(path:string, body?:object, method='POST'): Promise<T> {
  const res=await fetch('./api/v1/'+path, {
    cache:'no-store', signal:AbortSignal.timeout(15000),
    ...(body ? {method,headers:{'Content-Type':'application/json','X-Glimmerkeep':'member'},
      body:JSON.stringify(body)} : {})
  });
  if (!res.ok) throw res.status;
  return res.json() as Promise<T>;
}

function FirstGoal({busy,clearError}:{busy:boolean;clearError:()=>void}) {
  const field=React.useRef<HTMLInputElement>(null);
  const [text,setText]=React.useState('');
  const examples=['寫出第一個 Python 小工具','讀完一本日文小說'];
  return h(React.Fragment,null,
    h('label',null,'我的目標',h('input',{ref:field,name:'goal',required:true,maxLength:80,
      value:text,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>{setText(e.target.value);clearError();},
      placeholder:'例如，學會寫一個小遊戲','aria-describedby':'goal-help'})),
    h('div',{className:'goal-examples',role:'group','aria-label':'範例目標'},
      h('span',{id:'goal-help'},text.trim()?'目標隨時能修改。清空後可重選範例。':'點選範例後也能修改'),
      examples.map(example=>h('button',{key:example,type:'button',disabled:busy||!!text.trim(),
        onClick:()=>{setText(example);clearError();field.current?.focus();}},example))));
}

function FirstLamp({minutes}:{minutes:number}) {
  return h('div',{className:'first-lamp'},
    h('p',null,'專注滿 '+minutes+' 分鐘，回報達標，點亮第一盞燈。'),
    h('details',null,h('summary',null,'怎麼點燈？'),
      h('p',null,'晚鐘守衛守在每一個「明天再開始」的夜晚。選一件現在做得到的小事，按下「開始專注」。'),
      h('p',null,'時間到了，按「結束並回報」，再選「確認達標」。解開第一道封印，港燈就會亮起，你也能收藏「'+treasures[0]+'」。')));
}

export function Member() {
  const [me,setMe]=React.useState<Me>();
  const [mode,setMode]=React.useState<Credentials>('login');
  const [settings,setSettings]=React.useState<SettingsMode>();
  const [notice,setNotice]=React.useState('');
  const [expanded,setExpanded]=React.useState(false);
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
  const battle=useBattle(journey?.id,day);
  const [saving,setSaving]=React.useState(false);
  const index=(day?.floor??1)-1;
  const running=day?.phase==='running';
  const seconds=day ? Math.floor((day.elapsed_ms + (running ? Math.max(0,now-saved) : 0))/1000) : 0;

  function show(next?:Day) {
    const stamp=Date.now();
    setSaved(stamp);setNow(stamp);setDay(next);
  }
  async function load() {
    battle.stop();
    const next=await api<Me>('me');
    const today=next.journey ? await api<Day>('journeys/'+next.journey.id+'/today') : undefined;
    if (loadedPlayer.current!==next.member?.id) {
      loadedPlayer.current=next.member?.id;setExpanded(false);
      setChapter(undefined);setPage(undefined);
      setSettings(undefined);setNotice('');setDraft(undefined);
    }
    setMe(next);show(today);
    pending.current=null;
  }
  function signedOut() {
    loadedPlayer.current=undefined;setExpanded(false);
    setChapter(undefined);setPage(undefined);battle.stop();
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
      else setError(day?.phase==='confirm'?'還沒確認是否保存，請重新讀取。':'無法確認伺服器狀態，請檢查連線並重新讀取。');
    } finally { setBusy(false);guard.current=false; }
  }

  React.useEffect(()=>{
    const sync=()=>{
      if (document.hidden) return;
      if (guard.current) battle.stop();
      else void run(load);
    };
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
    const submit=field==='event_id' && 'action' in data && (data.action==='report'||data.action==='unknown');
    const ticket=battle.ticket();
    if (submit) setSaving(true);
    try {
      const response=await api<Day>(path,pending.current.body);
      if (submit && day?.phase==='confirm' && response.phase==='report' && response.receipt &&
          response.session_id===day.session_id && response.revision===day.revision+1 &&
          response.floor===day.floor && response.local_day===day.local_day &&
          loadedPlayer.current===member?.id && ticket===battle.ticket() && !document.hidden) {
        // Keep the original task day even if this was confirmed after midnight.
        pending.current=null;
        show(response);
        battle.settle(response,ticket);
        window.scrollTo({top:0,behavior:'instant'});
      } else {
        await load();
        if (field==='request_id') window.scrollTo(0,0);
      }
    } finally {
      if (submit) setSaving(false);
    }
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
    return h('form',{className:'nl-panel first-goal',key:member!.id,onSubmit:(e:React.FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      const goal=String(new FormData(e.currentTarget).get('goal')).trim();
      if (!goal) {setError('請先寫下一個小目標。');return;}
      void run(()=>send('journeys',{player_id:member!.id,goal,rule_id:'nine-member-preview-v1'},'request_id'));
    }},
      h('h2',null,'你想學會什麼？'),
      note('寫下一件想完成的事，每天為它留 25 分鐘。'),
      h(FirstGoal,{busy,clearError:()=>setError('')}),
      note('目標會存到測試站，請勿填寫個人資料。'),
      submit('建立會員旅程'));
  }
  function goalPanel() {
    if (!journey) return null;
    const { id,goal,goal_revision }=journey;
    if (!draft || draft.id!==id) return h('div',{className:'port-goal'},
      h(Icon,{id:'目標'}),
      [...goal].length>12 ?
        h('button',{className:'port-expand',type:'button','aria-expanded':expanded,onClick:()=>setExpanded(v=>!v)},
          h('span',{className:'my-goal'},goal),h('span',{'aria-hidden':true},expanded?'⌃':'⌄')) :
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
    setError('');setNotice('');battle.stop();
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
  function report(d:Day){
    const r=d.receipt;
    if (!r) return null;
    const finale=d.floor===9;
    return h('section',{className:'daily-report',key:d.session_id},
      h(BattleSummary,{day:d,battle,busy}),
      d.equipped>0 && h('div',{className:'equipped-token'},
        h('img',{src:picture('relic'+(d.equipped-1)),alt:''}),'本次配戴　'+treasures[d.equipped-1]),
      confirmedClear(d) ? h(React.Fragment,null,
        h(Lights,{count:d.floor}),
        h(RelicCard,{index,date:d.local_day,onInspect:battle.stop}),
        note('已回滿至 '+d.max_hp+' HP。'),
        finale?h(React.Fragment,null,h(FirstMedal),
          button('初航回信',()=>navigate('初航回信')),note('第 10 層尚未開放。第 99 層才是完整終章。')):
          note('下一個任務日，前往第'+numberName(d.floor+1)+'層挑戰「'+bosses[index+1]+'」。'))
        : r.award || (r.result==='success' && d.seals>=d.required_seals) ? note('收藏資料需要確認，請重新讀取神器卡冊。')
        : r.result==='success'?d.enemy===1?null:note('再完成 '+(d.required_seals-r.seals)+' 個達標日，就能獲得'+treasures[index]+'。')
        : note(r.result==='partial'?'今天的努力也算數。已解開的封印都會保留，下個任務日再來挑戰。':'不扣生命，也不計入通關。下個任務日可以重新挑戰。'),
      button('重新讀取今日進度',()=>void run(load),'secondary'));
  }

  function home(d:Day, alerts:React.ReactNode) {
    const confirm=d.phase==='confirm', ready=d.phase==='ready', reached=seconds>=d.target_seconds;
    const award=confirmedClear(d);
    // The server advances the floor only on the next local day after a first clear.
    const lit=d.floor-1+Number(award);
    const actions=d.receipt?null:ready ?
      h('button',{type:'button',disabled:busy,className:'sail',onClick:event('start')},h(Icon,{id:'開始'}),'開始專注') :
      confirm ? h(React.Fragment,null,
        button(reached?'確認達標':d.equipped===4?'確認部分完成（−2 HP）':'確認部分完成（−4 HP）',event('report'),'sail'),
        button('返回繼續挑戰',event('back'),'outline'),
        button('保留為未確認（不扣血）',event('unknown'),'text-button')) :
        h(React.Fragment,null,button(running?'暫停':'繼續計時',event(running?'pause':'start'),'sail'),
          button('結束並回報',event('finish'),'outline'));
    const plan=d.receipt?null:ready ? h(DailyPlan,{index,key:d.session_id}):
      note(d.local_day+' · '+(confirm?'計時已停。確認後，這個任務日就結束了。返回挑戰後，請按「繼續計時」。':
        running?(reached?'已達時間，請按「結束並回報」，再確認達標。':'關頁仍會計時。時間到了，請按「結束並回報」。'):
        '已保留專注時間，按「繼續計時」就能接著挑戰。'));
    return h(HarborHome,{
      model:{goal:journey!.goal,lit,hp:d.hp,maxHp:d.max_hp,floor:d.floor,seals:d.seals,required:d.required_seals,
        enemy:d.enemy,equipped:d.equipped,seconds,target:d.target_seconds,phase:d.phase,award},
      effects:h(BattleScene,{day:d,battle}),
      actions,plan,report:report(d),alerts,busy,date:d.local_day,navigate,editing:Boolean(draft),goalPanel:goalPanel(),
      rewardHint:d.floor===1?h(FirstLamp,{minutes:d.target_seconds/60}):undefined,
      tools:h('button',{className:'port-settings',type:'button',disabled:busy||Boolean(draft),
        'aria-label':'帳號設定',title:'帳號設定',onClick:()=>openSettings('settings')},h(Icon,{id:'設定'}))
    });
  }

  function openSettings(panel?:SettingsMode) {
    setSettings(panel);setError('');setNotice('');battle.stop();window.scrollTo(0,0);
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
  const alerts=h(React.Fragment,null,
    saving && h('p',{className:'member-notice',role:'status'},'正在保存這次專注…'),
    notice && h('p',{className:'member-notice',role:'status'},notice),
    error && h('div',{role:'alert',className:'member-error'},error,button('重新讀取',()=>void run(load),'text-button')));
  const logout=button('登出',()=>void run(async()=>{await api('auth/logout',{});signedOut();}),'text-button');
  if(member && journey && day && !security && !shelf) {
    return h('main',{className:'nl member port-screen','aria-busy':busy,
      'data-battle':battle.active?.stage==='reward'?undefined:battle.active?.kind,
      'data-reward':battle.active?.stage==='reward'?(day.floor===9?'medal':'relic'):undefined,onErrorCapture:battle.imageError},
      h('span',{role:'status',className:'battle-live'},battle.announcement),
      home(day,alerts),
      h('footer',{className:'identity'},h('span',null,member.handle+' · '+timeZoneLabel(member.time_zone)),logout));
  }
  return h('main',{className:'nl member'+(security?' account-view':''),'aria-busy':busy},
    h('header',null,h('a',{href:'#welcome'},'‹　九燈初航'),
      member ? h('div',{className:'member-tools'},
        !security && !shelf && !draft && button('帳號設定',()=>openSettings('settings'),'text-button'),logout)
        : h('span',null,'會員測試')),
    !shelf && h('div',{className:'nl-art'},
      h('img',{src:picture('harbor'),alt:''}),
      h('div',null,h('small',null,security?'九燈初航　／　會員旅程':'微光成塔　／　九燈初航'),
        h('h1',null,security?(member?'帳號設定':'找回旅程'):member?'你的第一段旅程':'回到燈火旁'))),
    member && !shelf && h('div',{className:'identity'},member.handle+' · '+timeZoneLabel(member.time_zone)),
    (security || shelf) && running && h('p',{className:'member-notice'},'專注仍在計時，返回旅程即可暫停。'),
    alerts,
    shelf && day ? h(ChapterView,{key:journey.id+page,chapter,page,floor:day.floor,goal:journey.goal,busy,
      close:()=>navigate(),navigate,save:saveChapter}) :
    security || (!me ? !error && note('正在確認登入狀態…') : !member ? authForm() : !journey ? goalForm() : null),
    h('footer',null,'會員測試　·　與快轉試玩分開保存'));
}
