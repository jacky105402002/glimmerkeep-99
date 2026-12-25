import * as React from 'react';
import { areas,art,bosses,hints,stories,tactics,treasures } from './nine-lights.js';
import { FirstMedal, RelicCard, matchesRelic } from './Rewards';
const h=React.createElement;
export const numberName=(floor:number)=>'一二三四五六七八九'[floor-1];
export const picture=(name:string)=>'./first-light/'+name+'.webp';
const note=(text:string)=>h('p',{className:'nl-note'},text);
export type Chapter = {
  revision:number; equipped:number; max_hp:number; attack_bonus:number;
  clears:{floor:number;day:string;artifact:string}[];
  successes:number; returns:number; medal:string|null; reflection:string|null;
};
export type Page='燈塔'|'神器卡冊'|'初航回信';

export function DailyPlan({index}:{index:number}) {
  const [choice,choose]=React.useState(index===0?-1:0);
  if(index===0) return h('div',{className:'merchant-plan first-method'},
    h('div',{role:'group','aria-label':'今天想試哪種方法？可不選'},
      ['打開教材，先試一題','翻開書，先讀一頁'].map((plan,i)=>
        h('button',{type:'button',key:plan,'aria-pressed':choice===i,onClick:()=>choose(choice===i?-1:i)},plan))),
    h('p',{className:'nl-note'},'關頁仍會計時，休息前請暫停。'));
  const plans=index===1?['把手機放到門外','清空桌面']:tactics[index];
  return h('div',{className:'merchant-plan'},
    h('div',{role:'group','aria-label':'今天想試哪種方法？'},plans.map((plan,i)=>
      h('button',{type:'button',key:plan,'aria-pressed':choice===i,onClick:()=>choose(i)},plan))),
    h('p',{className:'nl-note','aria-live':'polite'},index===1 ? (choice===0
      ? '按下開始後，把手機放遠。關閉網頁也會繼續計時。'
      : '關掉通知，桌上只留要讀的那本書。離開前記得暫停。')
      : '今天的約定　'+plans[choice]+'。關頁仍會計時，休息前請暫停。'));
}

export function Lights({count}:{count:number}){
  return h('div',{className:'nl-lights',role:'img','aria-label':'第一章已點亮 '+count+' 盞燈'},
    Array.from({length:9},(_,key)=>h('i',{key,className:key<count?'lit':''})));
}

export function Story({index}:{index:number}) {
  const [title,body]=stories[index];
  return h('div',{className:'merchant-story'},h('strong',null,title),note(body));
}

type Props = { chapter:Chapter; page:Page; floor:number; goal:string; busy:boolean;
  close:()=>void; navigate:(page:Page)=>void;
  save:(patch:{reflection:string}|{equipped:number},done?:()=>void)=>void };

export function ChapterView({chapter:c,page,floor,goal,busy,close,navigate,save}:Props){
  const [selected,select]=React.useState<number|null>(null);
  const [draft,setDraft]=React.useState<{text:string;revision:number}>();
  const owned=treasures.map((_,i)=>c.clears.find(r=>r.floor===i+1 && matchesRelic(r.floor,r.artifact)));
  const count=owned.filter(Boolean).length, album=page==='神器卡冊', letter=page==='初航回信';
  const complete=count===9 && c.medal==='初航勳章';
  const root=React.useRef<HTMLElement>(null);
  const previous=React.useRef<number|null>(null);
  React.useLayoutEffect(()=>{
    if (selected!==null) {
      previous.current=selected;
      root.current?.querySelector<HTMLElement>('.relic-flip, .nl-panel button')?.focus({preventScroll:true});
    } else if (previous.current!==null) {
      root.current?.querySelectorAll<HTMLButtonElement>('.chapter-grid button')[previous.current]?.focus();
      previous.current=null;
    }
  },[selected]);
  const button=(text:string,click:()=>void,style='secondary')=>
    h('button',{type:'button',className:style,onClick:click,disabled:busy},text);
  function pick(index:number|null){select(index);window.scrollTo(0,0);}
  const artKey=selected===null ? 'harbor' : album?'relic'+selected:art[selected];
  const name=selected===null?page:album?treasures[selected]:bosses[selected];
  const conflict=draft && draft.revision!==c.revision;
  const entry=selected===null?null:owned[selected];
  function details(i:number) {
    const equipped=c.equipped===i+1;
    if (album && entry) return h('section',{className:'nl-panel relic-detail',
      onKeyDown:(e:React.KeyboardEvent)=>{if(e.key==='Escape'&&!busy) pick(null);}},
      h(RelicCard,{index:i,date:entry.day}),
      note('一次配戴一件。已開始的專注沿用開始時的裝備。'),
      button(equipped?'卸下神器':'配戴神器',()=>save({equipped:equipped?0:i+1}),'primary'),
      button('返回神器卡冊',()=>pick(null)));
    return h('section',{className:'nl-panel'},
      h('small',null,'第'+numberName(i+1)+'層　／　'+areas[i]),
      h('h2',null,album?bosses[i]+'的贈禮':hints[i]),
      entry?note(entry.day+'　首通收藏 · '+entry.artifact):
        note('累積 '+Math.min(i+1,4)+' 個達標日，收藏「'+treasures[i]+'」。'),
      entry && h(Story,{index:i}),
      !entry && note(floor===i+1?'今天正在挑戰這一層。':i===floor?'通過前一層後，隔天開放。':'先點亮前面的燈，這一層就會開放。'),
      button('返回'+page,()=>pick(null)));
  }
  return h('section',{className:'chapter-view',ref:root},
    album && entry ? h('h1',{className:'relic-heading'},name) :
    h('div',{className:'nl-art'},h('img',{src:picture(artKey),alt:''}),
      h('div',null,h('small',null,'第一章　／　九燈初航'),h('h1',null,name))),
    letter && !complete ? note('章節資料需要確認，請回到今天重新讀取。') :
    letter && complete ? h('section',{className:'nl-panel letter'},
      h(FirstMedal),
      note('目前目標「'+goal+'」。這一路有 '+c.successes+' 個達標日，'+(c.returns?
        '其中有 '+c.returns+' 次，你在失手後隔天回來了。':'你把一次開始，變成了許多次回來。')),
      h(Lights,{count}),
      h('label',null,'你在生活中看見了什麼改變？',
        h('textarea',{rows:4,maxLength:180,disabled:busy,value:draft?.text??c.reflection??'',
          onChange:(e:React.ChangeEvent<HTMLTextAreaElement>)=>setDraft({text:e.target.value,revision:draft?.revision??c.revision}),
          placeholder:'可留白，請勿填寫敏感資料。'})),
      conflict && h('div',{role:'alert',className:'goal-conflict'},'另一台裝置已更新。最新回信：',note(c.reflection||'留白'),
        button('保留最新回信',()=>setDraft(undefined))),
      button(conflict?'改用我的草稿':'保存這一刻',()=>save({reflection:draft?.text??c.reflection??''},()=>setDraft(undefined)),'primary'),
      note('這是第一章的里程碑。下一章尚未開放，完整終章在第 99 層。'))
    : selected!==null?details(selected):
    h('section',{className:'chapter-shelf'},
      h('div',{className:'chapter-summary'},h('strong',null,album?'我的收藏':'已點亮的燈'),h('small',null,count+' / 9')),
      note(album?'攻擊 ＋'+c.attack_bonus+'%　·　生命上限 '+c.max_hp+'　·　'+(treasures[c.equipped-1]||'尚未配戴'):
        '點選樓層查看挑戰，或重讀已經走過的故事。'),
      h('div',{className:'chapter-grid'},bosses.map((boss,i)=>{
        const won=!!owned[i], active=!won && floor===i+1;
        const status=won && album && c.equipped===i+1?'配戴中':won?(album?'已收藏':'已點亮'):active?'挑戰中':'未解鎖';
        return h('button',{key:i,type:'button',disabled:busy,onClick:()=>pick(i),
          className:won?'owned':active?'active':'locked'},
          h('img',{src:picture(album?'relic'+i:art[i]),alt:''}),
          h('strong',null,album?treasures[i]:boss),
          h('span',null,(i===8?'章王':'0'+(i+1))+' · '+status));
      })),
      button(album?'查看燈塔':'查看神器卡冊',()=>navigate(album?'燈塔':'神器卡冊')),
      complete && button('初航回信',()=>navigate('初航回信'),'primary')),
    h('div',{className:'nl-actions'},button('回到今天',close,'secondary')));
}
