import {useId, useRef, useState} from 'react';
import {areas, bosses, effects, stories, treasures} from './nine-lights';

export function matchesRelic(floor:number, award:string|null|undefined) {
  return Number.isInteger(floor) && floor>=1 && floor<=treasures.length && award===treasures[floor-1];
}

function wearEffect(index:number) {
  if (index===0) return '準點打卡支援尚未開放。';
  if (index===1) return '計時達標通常多回復 1 HP，上限與零血回復規則照常。';
  if (index===3) return '部分完成時，少受 2 點反擊傷害。';
  return index>=4 ? '純裝飾 · '+effects[index] : effects[index];
}

type CardProps = {index:number; date:string; onInspect?:()=>void};

export function RelicCard({index:i,date,onInspect}:CardProps) {
  const [reverse,flip]=useState(false);
  const [broken,hide]=useState(false);
  const control=useRef<HTMLButtonElement>(null);
  const id=useId();
  const [title,story,lesson]=stories[i];
  const name=treasures[i];
  const daily=!!onInspect;
  return <section className="relic-card" aria-label={name+'首通紀念'} onKeyDown={e=>{
    if (e.key!=='Escape') return;
    if (reverse) {e.stopPropagation();flip(false);control.current?.focus();}
  }}>
    <div className="relic-row"><strong>已收藏　{name}</strong><span>{String(i+1).padStart(2,'0')} / 09</span></div>
    <div id={id} className="relic-body" aria-live="polite" aria-atomic="true">
      {reverse ? <div key="story" className="relic-face relic-story">
        <small>{areas[i]}　／　{bosses[i]}</small>
        <h3>{title}</h3><p>{story}</p><strong>{lesson}</strong>
        <time dateTime={date}>首通任務日　{date}</time>
      </div> : <div key="front" className="relic-face relic-front">
        {!broken && <img src={'./first-light/relic'+i+'.webp'} alt="" onError={()=>hide(true)}/>}
        <div><small>{bosses[i]}的贈禮</small><h3>{title}</h3>
          <b>收藏加成<em>{i%2 ? '生命上限 ＋2' : '攻擊 ＋1 個百分點'}</em></b></div>
        <p>配戴效果　{wearEffect(i)}</p>
      </div>}
    </div>
    <button type="button" ref={control} className="relic-flip" aria-controls={id}
      onClick={()=>{onInspect?.();flip(!reverse);}}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M5 14V3h14v11M2 12q-3 9 18 6l-4-3m4 3-3 4M12 6l3 4-3 4-3-4Z"/>
      </svg>
      {reverse?'查看卡面':daily?'翻看紀念':'翻看故事'}
    </button>
  </section>;
}

export function MedalArt() {
  const id='voyage-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const gold='url(#'+id+')';
  return <svg viewBox="0 0 160 176" width="126" aria-hidden="true">
      <defs><linearGradient id={id} x2=".75" y2="1">
        <stop stopColor="#b77933"/><stop offset=".45" stopColor="#fff0b9"/><stop offset="1" stopColor="#cc8e42"/>
      </linearGradient></defs>
      <path fill="#105669" stroke={gold} strokeWidth="2" d="M39 108 21 165l18-9 10 14 21-50m51-12 18 57-18-9-10 14-21-50"/>
      <circle cx="80" cy="76" r="70" fill="#051c2a" stroke={gold} strokeWidth="4"/>
      <circle cx="80" cy="76" r="63" fill="none" stroke={gold} strokeWidth="4" strokeDasharray="1 3"/>
      <circle cx="80" cy="76" r="48" fill="#0d3341" stroke={gold}/>
      <g fill={gold}>
        <path opacity=".35" d="M80 61 36 71 43 47ZM80 61 124 71 117 47Z"/>
        <path d="M80 35 84 46 97 53H63L76 46ZM67 56H93V68H67ZM65 70H95L89 76 94 97 99 100H61L66 97 71 76Z"/>
        <path fill="#0d3341" d="M70 82 90 76 91 83 68 90ZM77 101V95A3 3 0 0 1 83 95V101Z"/>
        <path fill="#fff9cd" d="M80 44 83 58 98 62 83 65 80 78 77 65 62 62 77 58Z"/>
        <path fill="none" stroke={gold} strokeWidth="2" d="M49 103q10 5 21 1t21 0 20-1m-49 9q10-4 19-1t16 0"/>
        {Array.from({length:9},(_,i)=><g key={i} transform={'rotate('+i*40+' 80 76)'}>
          <circle cx="80" cy="20" r="8" opacity=".22"/><path fill="#ffdf8c" d="m80 13 5 7-5 7-5-7Z"/>
        </g>)}
      </g>
    </svg>;
}

export function FirstMedal() {
  return <div className="voyage-medal">
    <MedalArt/>
    <div><small>第一章完成　·　1 / 11</small><h3>初航勳章</h3><p>你的光抵達了對岸</p></div>
  </div>;
}
