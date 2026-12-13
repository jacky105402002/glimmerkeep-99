import * as React from 'react';
import { clock } from './journey.js';

const h = React.createElement;
type Me = {member: {id:string; handle:string; time_zone:string} | null;
  journey?: {id:string; goal:string; rule_id:string}};
type Day = {
  session_id:string; local_day:string; phase:'ready'|'running'|'paused'|'confirm'|'report';
  revision:number; rule_id:string; target_seconds:number; elapsed_ms:number; hp:number;
  receipt: null | {seconds:number; result:'success'|'partial'|'unknown'; before:number; hp:number;
    seals:number; returning:boolean; award:string|null};
};
type Credentials = 'login'|'register';

async function api<T>(path:string, body?:object): Promise<T> {
  const res=await fetch('./api/v1/'+path, {
    cache:'no-store', signal:AbortSignal.timeout(15000),
    ...(body ? {method:'POST',headers:{'Content-Type':'application/json','X-Glimmerkeep':'member'},
      body:JSON.stringify(body)} : {})
  });
  if (!res.ok) throw res.status;
  return res.json() as Promise<T>;
}

export function Member() {
  const [me,setMe]=React.useState<Me>();
  const [mode,setMode]=React.useState<Credentials>('login');
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [day,setDay]=React.useState<Day>();
  const [now,setNow]=React.useState(Date.now);
  const [saved,setSaved]=React.useState(0);
  const [zone]=React.useState(()=>Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const guard=React.useRef(false);
  const pending=React.useRef<{path:string; body:object; key:string} | null>(null);
  const member=me?.member, journey=me?.journey;
  const running=day?.phase==='running';
  const seconds=day ? Math.floor((day.elapsed_ms + (running ? Math.max(0,now-saved) : 0))/1000) : 0;

  function show(next?:Day) {
    const stamp=Date.now();
    setSaved(stamp);setNow(stamp);setDay(next);
  }
  async function load() {
    const next=await api<Me>('me');
    const today=next.journey ? await api<Day>('journeys/'+next.journey.id+'/today') : undefined;
    setMe(next);show(today);
    pending.current=null;
  }
  async function run(job:()=>Promise<void>, auth?:Credentials) {
    if (guard.current) return;
    guard.current=true;setBusy(true);setError('');
    try { await job(); }
    catch (status) {
      if (status===409 && auth==='register') setError('這個代號無法使用，請換一個。');
      else if (status===401 && auth) setError('代號或密碼不正確，請再試一次。');
      else if (status===401 || status===403 || status===409) {
        setMe(undefined);show();pending.current=null;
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
    window.addEventListener('focus',sync);
    window.addEventListener('pageshow',sync);
    return ()=>{window.removeEventListener('focus',sync);window.removeEventListener('pageshow',sync);};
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
      note(signup?'請用測試代號和專用密碼，暫不提供密碼找回。':'換一台裝置，也能接著上次的進度。'),
      h('label',null,'旅人代號',h('input',{required:true,name:'handle',maxLength:24,autoComplete:'username',
        autoCapitalize:'none',placeholder:'4–24 位英數或底線'})),
      h('label',null,'密碼',h('input',{required:true,type:'password',name:'password',maxLength:128,
        autoComplete:signup?'new-password':'current-password',placeholder:'至少 12 個字元'})),
      signup && h('label',null,'再次輸入密碼',h('input',{required:true,type:'password',name:'again',autoComplete:'new-password',maxLength:128})),
      signup && note('每日任務時區　'+zone),
      submit(signup?'註冊並登入':'登入'),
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
      note('從每天專注學習 25 分鐘開始。測試版限一段旅程，建立後暫時無法更改。'),
      h('label',null,'我的目標',h('input',{name:'goal',maxLength:80,required:true,placeholder:'例如，讀完第一本日文小說'})),
      note('目標會存到測試伺服器。請用範例，不填個人資料。'),
      submit('建立會員旅程'));
  }
  function actionPanel(d:Day){
    const r=d.receipt, ready=d.phase==='ready', confirm=d.phase==='confirm';
    const reached=seconds>=d.target_seconds;
    if (r) return h('section',{className:'nl-panel'},
      h('small',null,d.local_day+'　／　日報已保存'),
      h('h2',null,r.award?'第一盞燈亮了':r.result==='partial'?'你已經開始了':'今天先留白'),
      note('專注 '+clock(r.seconds)+'　·　生命 '+r.before+' → '+r.hp+' HP　·　封印 '+r.seals+' / 1'),
      r.returning && note('回歸反制成功。你回來了，這次守衛沒能攔住你。'),
      r.award ? h(React.Fragment,null,h('strong',null,'已收藏　'+r.award),
        h('div',{className:'nl-lights','aria-label':'第一章已點亮一盞燈'},Array.from({length:9},(_,key)=>h('i',{key}))),
        note('港口響起第一聲鐘。守衛把鐘繩交給你，霧港商人將在下一關等你。'))
        : note(r.result==='partial'?'這一小段也算數。明天再翻開一頁吧。':'不扣生命，也不計入通關。明天可以重新挑戰。'),
      button('重新讀取今日進度',()=>void run(load),'secondary'));
    return h('section',{className:'nl-panel'},
      h('small',null,d.local_day+'　／　學習主卡'),
      h('h2',null,ready?'先翻開一頁就好':confirm?'確認今天的專注':'專注學習　·　25 分鐘'),
      ready?h(React.Fragment,null,note('守衛 10 HP　·　主卡封印 0 / 1'),
        note('給自己 25 分鐘。關閉網頁仍會計時，離開前記得暫停。')):
        h(React.Fragment,null,h('div',{role:'timer',className:'nl-clock'},clock(seconds)),
          h('progress',{value:Math.min(seconds,d.target_seconds),max:d.target_seconds,'aria-label':'今日專注進度'}),
          note(confirm?'時間已凍結。確認後，今天不能再結算。':running?'正在計時　·　暫停時不計入':'已暫停　·　下次可以接著讀')),
      ready ? button('開始專注',event('start')) :
      confirm ? h(React.Fragment,null,
        button(reached?'確認達標':'確認部分完成（−4 HP）',event('report')),
        button('返回繼續挑戰',event('back'),'secondary'),
        button('保留為未確認（不扣血）',event('unknown'),'text-button')) :
        h(React.Fragment,null,button(running?'暫停':'繼續計時',event(running?'pause':'start')),
          button('結束並回報',event('finish'),'secondary')));
  }

  return h('main',{className:'nl member'+(day?.receipt?.award?' nl-clear':''),'aria-busy':busy},
    h('header',null,h('a',{href:'#welcome'},'‹　九燈初航'),
      member ? button('登出',()=>void run(async()=>{await api('auth/logout',{});setMode('login');setMe({member:null});show();pending.current=null;}),'text-button') : h('span',null,'會員測試')),
    h('div',{className:'nl-art'},
      h('img',{src:'./first-light/'+(day?.receipt?.award?'relic0':journey?'warden':'harbor')+'.webp',alt:''}),
      h('div',null,h('small',null,journey?'第一層　／　建立習慣':'微光成塔　／　九燈初航'),
        h('h1',null,journey?'晚鐘守衛':member?'你的第一段旅程':'回到燈火旁'))),
    member && h('div',{className:'identity'},h('span',null,member.handle+' · '+member.time_zone),
      day && h('span',null,'♡ '+day.hp+' / 24')),
    journey && h('p',{className:'my-goal'},journey.goal),
    error && h('div',{role:'alert',className:'member-error'},error,button('重新讀取',()=>void run(load),'text-button')),
    !me ? !error && note('正在確認登入狀態…') : !member ? authForm() : !journey ? goalForm() : day && actionPanel(day),
    h('footer',null,'會員測試　·　與快轉試玩分開保存'));
}
