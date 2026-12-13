import * as React from 'react';

const h = React.createElement;
export type SettingsMode = 'settings'|'change'|'recover'|'generate';
type Saved = {code:string; expires_at:string};
type Props = {
  mode: SettingsMode;
  member?: {id:string; handle:string; time_zone:string} | null;
  expires?: string | null;
  busy: boolean;
  onBack: () => void;
  onMode: (mode:SettingsMode) => void;
  onSubmit: (data:Record<string,string>, display:(result:Saved)=>void) => void;
  clearError: () => void;
};

function input(name:string, label:string, hint:string, type='password', autocomplete='new-password') {
  return h('label',null,label,h('input',{name,required:true,autoComplete:autocomplete,
    type,placeholder:hint,autoCapitalize:'none',spellCheck:false,maxLength:type==='password'?128:100}));
}
function note(text:string) {return h('p',{className:'nl-note'},text);}

export function SecurityPanel(props: Props) {
  const {mode,member,busy,onBack,onMode,onSubmit}=props;
  const [shown,setShown]=React.useState<Saved>();
  const [problem,setProblem]=React.useState('');
  const [copied,setCopied]=React.useState(false);
  const change=mode==='change', recover=mode==='recover', generate=mode==='generate';
  const button=(text:string,click:()=>void,style='secondary')=>
    h('button',{type:'button',disabled:busy,onClick:click,className:style},text);
  const expiry=(value:string)=>new Intl.DateTimeFormat('zh-TW',{
    dateStyle:'medium',timeStyle:'short',timeZone:member?.time_zone
  }).format(new Date(value));

  if (shown) return h('section',{className:'nl-panel'},
    h('small',null,'只顯示這一次'),h('h2',null,'請保存你的復原碼'),
    note('請存到自己的密碼管理器，別傳給其他人。取得代號和復原碼的人可以重設密碼。'),
    h('code',{className:'recovery-code',dir:'ltr'},shown.code),
    note('有效至 '+expiry(shown.expires_at)+'，使用一次或變更密碼後失效。'),
    button(copied?'已複製':'複製復原碼',async()=>{
      try { await navigator.clipboard.writeText(shown.code);setCopied(true);setProblem(''); }
      catch { setProblem('瀏覽器無法複製，請長按上方復原碼手動複製。'); }
    }),
    problem && h('p',{role:'alert'},problem),
    button('已保存，返回旅程',onBack,'primary'));

  if (mode==='settings') return h('section',{className:'nl-panel'},
    h('h2',null,'密碼與帳號復原'),
    note('換密碼後，所有裝置都要重新登入。專注計時和旅程進度會保留。'),
    button('修改密碼',()=>onMode('change')),
    h('div',{className:'account-divider'}),
    h('strong',null,props.expires?'已設定一次性復原碼':'尚未設定復原碼'),
    note(props.expires?'有效至 '+expiry(props.expires)+'。遺失時可重新產生。':
      '帳號沒有綁定信箱。先保存一組復原碼，忘記密碼時才能自行重設。'),
    button(props.expires?'重新產生復原碼':'建立復原碼',()=>onMode('generate'),'primary'),
    button('返回旅程',onBack,'text-button'));

  function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    const values=new FormData(form);
    const field=(name:string)=>String(values.get(name)??'');
    const data:Record<string,string>={};
    setProblem('');props.clearError();
    if (recover) {
      data.handle=field('handle').trim();
      data.code=field('code').trim();
      if (!/^[A-Za-z0-9_]{4,24}$/.test(data.handle) || !/^[a-f0-9]{40}$/i.test(data.code.replace(/[\s-]/g,''))) {
        setProblem('請確認代號和完整的 40 碼復原碼。'); return;
      }
    } else {
      data.player_id=member!.id;
      data.current_password=field('current_password');
    }
    if (!generate) {
      const next=field('new_password');
      if (next.length<12 || !next.trim()) { setProblem('新密碼至少需要 12 個字元。');return; }
      if (next!==field('again')) { setProblem('兩次輸入的新密碼不同。');return; }
      if (change && next===data.current_password) { setProblem('請使用與目前不同的密碼。');return; }
      data.new_password=next;
    }
    onSubmit(data,result=>{form.reset();setShown(result);});
  }

  return h('form',{className:'nl-panel',onSubmit:submit},
    h('h2',null,recover?'重設密碼':change?'修改密碼':'建立一次性復原碼'),
    note(recover?'輸入事先保存的復原碼。若沒有復原碼，目前無法自助重設。':
      change?'儲存後會登出所有裝置，舊復原碼也會失效。':'產生新碼會立刻取代舊碼。請準備好安全的保存位置。'),
    recover && input('handle','旅人代號','輸入註冊時的代號','text','username'),
    recover ? input('code','一次性復原碼','貼上完整復原碼','text','off') :
      input('current_password','目前密碼','確認是本人操作','password','current-password'),
    !generate && input('new_password','新密碼','至少 12 個字元'),
    !generate && input('again','再次輸入新密碼','請再輸入一次'),
    problem && h('p',{className:'field-problem',role:'alert'},problem),
    h('button',{className:'primary',type:'submit',disabled:busy},busy?'處理中…':
      recover?'重設並返回登入':change?'儲存新密碼':'產生復原碼'),
    button(recover?'返回登入':'取消',()=>recover?onBack():onMode('settings'),'text-button'));
}
