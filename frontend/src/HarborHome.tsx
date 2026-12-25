import {art, bosses, treasures} from './nine-lights';
import {numberName, picture, type Page} from './chapter';
import {clock} from './journey';
import type {ReactNode} from 'react';

const paths = {
  港城:'M2 19q2 2 5 0t5 0t5 0t5 0M3 15l9-3 9 3-2 3M12 12V2L4 11h8m3-6 4 6h-4Z',
  燈塔:'M4 22h16M7 22l2-12h6l2 12M7 10h10M9 10V5h6v5M7 5l5-4 5 4M2 5l3 1M2 10l3-1m17-4-3 1m3 4-3-1M12 22v-4',
  神器卡冊:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M6 8l1 2 2 1-2 1-1 2-1-2-1-1 1-1z',
  設定:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h3m4 0h9M9 4v4m7 2v4m-7 2v4',
  生命:'M12 20 3 11C-1 5 7 0 12 7c5-7 13-2 9 4Z',
  目標:'M4 21V3m0 2c6-6 10 5 16-1v10c-6 6-10-5-16 1',
  開始:'M7 4v16l13-8z',
  時間:'M10 2h4m-2 0v3m7 1 2 2M12 9v4l3 2m5-2a8 8 0 1 1-16 0 8 8 0 1 1 16 0'
};

export function Icon({id}:{id:keyof typeof paths}) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]}/></svg>;
}
export type HomeModel = {
  goal:string; lit:number; hp:number; maxHp:number; floor:number; seals:number;
  required:number; enemy:number; equipped:number; seconds:number; target:number;
  phase:'ready'|'running'|'paused'|'confirm'|'report'; award:boolean;
};

type Props = {
  model:HomeModel; navigate:(page:Page)=>void; actions:ReactNode; plan:ReactNode;
  tools?:ReactNode; goalPanel?:ReactNode; report?:ReactNode; alerts?:ReactNode;
  date?:string; busy?:boolean; editing?:boolean; rewardHint?:ReactNode; effects?:ReactNode;
};

// Coordinates match the original 1170 × 780 harbor illustration.
const windows = [[96,239],[158,250],[225,292],[276,267],[350,382],[380,333],
  [539,332],[778,360],[865,399],[917,379],[1012,350],[1094,296],[946,440],[1077,433]];
function Ship({x,y,small=false}:{x:number;y:number;small?:boolean}) {
  return <g transform={`translate(${x} ${y}) scale(${small?0.62:1})`}>
    <g className="port-ship">
      <path fill="#051622" stroke="#ce8d48" strokeWidth="2" d="M-69-15Q0-3 65-18L45 2H-48Z"/>
      <path stroke="#492518" strokeWidth="5" d="M0-116V-9"/>
      <path fill="#ffe3a6" stroke="#995526" strokeWidth="2" d="M-5-105Q-31-62-57-25Q-19-34-4-26Z"/>
      <path fill="#edb569" d="M7-91Q44-58 48-30L8-35Z"/>
      <path stroke="#a15e33" fill="none" strokeWidth="2" d="M-5-98L-31-26M6-90Q24-47 23-33M-62-18L-3-110L61-15"/>
      <path fill="#d4603b" d="M2-116L32-110L2-103Z"/>
      <circle cx="32" cy="-17" r="21" fill="url(#harbor-halo)"/>
      <circle cx="32" cy="-17" r="5" fill="#fff3b2"/>
      <path d="M-47 9h84m-56 8h49m-25 8h20" stroke="#e9b25b" opacity=".65" strokeWidth="3"/>
    </g>
  </g>;
}

export function HarborScene({lit}:{lit:number}){
  return <div className="port-city" aria-hidden="true" data-lights={lit}>
    <img alt="" src={picture('harbor')}/>
    <svg viewBox="0 0 1170 780" preserveAspectRatio="xMidYMin slice" focusable="false">
      <defs>
        <radialGradient id="harbor-halo"><stop stopColor="#fffed1"/><stop offset=".24" stopColor="#ffce54" stopOpacity=".86"/>
          <stop offset="1" stopColor="#ffb132" stopOpacity="0"/></radialGradient>
        <linearGradient id="harbor-ray"><stop stopColor="#fff4bd" stopOpacity=".94"/><stop offset="1" stopColor="#ffc057" stopOpacity="0"/></linearGradient>
      </defs>
      {lit>=1 && <g className="port-lamp">
        <circle cx="597" cy="520" r="60" fill="url(#harbor-halo)"/>
        <path d="M597 491l4 24 21 5-21 4-4 23-4-23-21-4 21-5Z" fill="#fff6bc"/>
      </g>}
      {lit>=3 && <g className="port-windows">{windows.map(([x,y])=><g key={x}>
        <circle cx={x} cy={y} r="23" fill="url(#harbor-halo)"/>
        <rect x={x-3} y={y-5} width="6" height="10" fill="#fffbd2"/>
      </g>)}</g>}
      {lit>=6 && <><Ship x={772} y={619} small/><Ship x={902} y={635}/></>}
      {lit===9 && <g className="port-beacon">
        <path className="port-ray" fill="url(#harbor-ray)" d="M590 62L1210 -88V230L590 80Z"/>
        <circle cx="590" cy="69" r="150" fill="url(#harbor-halo)"/>
        <path d="M590 1l7 60 94 8-94 8-7 82-8-82-102-8 102-8Z" fill="#fffbdc"/>
      </g>}
    </svg>
  </div>;
}

export function HarborHome({model:m, navigate, actions, plan, tools, goalPanel, alerts, report, date, busy, editing, rewardHint, effects}:Props){
  const index=m.floor-1;
  const active=m.phase==='running'||m.phase==='paused'||m.phase==='confirm';
  const brand=<><Icon id="燈塔"/>微光成塔</>;
  return <div className="port" data-phase={m.phase}>
    <section className="port-scene" aria-label="第一章港城">
      <HarborScene lit={m.lit}/>
      <div className="port-brand">
        <span>{date?<a href="#welcome" aria-label="返回微光成塔入口">{brand}</a>:brand}{!date && tools}</span>
        <span aria-label={'生命 '+m.hp+' / '+m.maxHp}><Icon id="生命"/>{m.hp} / {m.maxHp}</span>
        {date && tools}
      </div>
      <div className="port-caption"><span>第一章</span><strong>九燈初航</strong></div>
      <button type="button" className="port-trail" disabled={busy||editing} onClick={()=>navigate('燈塔')}
        aria-label={'已點亮 '+m.lit+' / 9 盞燈，查看燈塔'}>
        <span className="port-dots" aria-hidden="true">{Array.from({length:9},(_,i)=>
          <i key={i} className={i<m.lit?'lit':i===index?'current':''}/>)}</span>
        <strong>{m.lit} / 9 盞</strong>
      </button>
    </section>
    <div className="port-body">
      {alerts}
      {goalPanel??<div className="port-goal"><Icon id="目標"/><span>{m.goal}</span></div>}
      <section className="port-task" aria-label="今日挑戰">
        <div className="port-foe">
          <img alt="" src={picture(m.award?'relic'+index:art[index])}/>
          <div><small>第{numberName(m.floor)}層　·　{m.award?'首通收藏':m.floor===9?'章王':'守關者'}</small>
            <h1>{m.award?treasures[index]:bosses[index]}</h1>
            <p>{m.award?'已點亮第'+numberName(m.floor)+'盞燈':
              (m.floor===2?'商人 ':m.floor===9?'章王 ':'')+m.enemy+' HP · 主卡封印 '+m.seals+' / '+m.required}</p>
          </div>
          {effects}
        </div>
        <div className="port-next">
          {active ? <div className="port-timer">
            <small>{m.phase==='running'?'專注中':m.phase==='paused'?'已暫停':'確認今天的專注'}</small>
            <strong role="timer">{clock(m.seconds)}</strong>
            <progress max={m.target} value={Math.min(m.target,m.seconds)} aria-label="今日專注進度"/>
          </div> : m.phase==='report' ? report :
            <h3><Icon id="時間"/>今日專注 <b>{m.target/60} 分鐘</b>{date&&<time>{date}</time>}</h3>}
          {plan}
          {actions}
        </div>
      </section>
      {m.phase==='ready' && (rewardHint??<p className="port-reward">再達標 {m.required-m.seals} 天，收藏「{treasures[index]}」</p>)}
      {m.equipped>0 && m.phase!=='report' && <p className="port-equipped">配戴　{treasures[m.equipped-1]}</p>}
    </div>
    {!editing && <nav className="port-nav" aria-label="第一章導覽">
      <span aria-current="page"><Icon id="港城"/>港城</span>
      {(['燈塔','神器卡冊'] as const).map(p=><button key={p} disabled={busy} onClick={()=>navigate(p)}><Icon id={p}/>{p}</button>)}
    </nav>}
  </div>;
}
