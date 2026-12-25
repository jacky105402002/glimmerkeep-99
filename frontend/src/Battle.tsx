import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {art, bosses} from './nine-lights';
import {numberName, picture} from './chapter';
import {clock} from './journey';
import {matchesRelic, MedalArt} from './Rewards';

export type Day = {
  session_id:string; local_day:string; phase:'ready'|'running'|'paused'|'confirm'|'report';
  revision:number; rule_id:string; target_seconds:number; elapsed_ms:number; hp:number;
  floor:number; equipped:number; required_seals:number; seals:number; enemy:number; max_hp:number;
  receipt: null | {seconds:number; result:'success'|'partial'|'unknown'; before:number; hp:number;
    seals:number; combo?:number; attack?:number; returning:boolean; award:string|null};
};

function identity(journey:string, d:Day) {
  return journey+'/'+d.session_id+'/'+d.revision;
}

export function confirmedClear(d:Day) {
  return d.phase==='report' && d.receipt?.result==='success' &&
    d.enemy===0 && d.required_seals>0 && d.seals===d.required_seals &&
    matchesRelic(d.floor,d.receipt.award);
}

function title(d:Day) {
  const r=d.receipt!;
  if (confirmedClear(d)) return d.floor===9?'九盞燈，都亮了':'第'+numberName(d.floor)+'盞燈亮了';
  if (r.award) return '日報已保存';
  if (r.result==='success') return '第'+numberName(d.seals)+'道封印解開了';
  return r.result==='partial'?'你已經開始了':'今天先留白';
}

function effect(d:Day) {
  const r=d.receipt;
  if (d.phase!=='report'||!r) return;
  if (r.award && !confirmedClear(d)) return;
  if (r.result==='unknown'||r.result==='partial') return r.result;
  if (r.result==='success' && r.attack!=null && r.attack>0 && d.seals>0)
    return r.award ? 'clear' : 'seal';
}

const motionQuery='(prefers-reduced-motion: no-preference)';
type Playback={id:string; kind:NonNullable<ReturnType<typeof effect>>; stage:'live'|'replay'|'reward'};

// A direct, acknowledged settlement is the only source of autoplay. Reading a
// report (including after reconnect) never creates a playback.
export function useBattle(journey:string|undefined, day:Day|undefined) {
  const [playing,setPlaying]=useState<Playback>();
  const [motion,setMotion]=useState(()=>matchMedia(motionQuery).matches);
  const [failed,setFailed]=useState('');
  const [announcement,announce]=useState('');
  const lastAuto=useRef('');
  const generation=useRef(0);
  const id=journey&&day?identity(journey,day):'';
  const available=day && motion && day.session_id!==failed ? effect(day) : undefined;
  const active=playing?.id===id && available ? playing : undefined;

  function stop(){
    ++generation.current;
    setPlaying(undefined);
    announce('');
  }
  useEffect(()=>{
    const media=matchMedia(motionQuery);
    const change=()=>{stop();setMotion(media.matches);};
    media.addEventListener('change',change);
    document.addEventListener('visibilitychange',stop);
    window.addEventListener('pagehide',stop);
    return ()=>{
      ++generation.current;
      media.removeEventListener('change',change);
      document.removeEventListener('visibilitychange',stop);
      window.removeEventListener('pagehide',stop);
    };
  },[]);
  function finish(play:Playback){
    setPlaying(current=>current===play?undefined:current);
  }
  function advance(play:Playback) {
    if (play.stage!=='live' || play.kind!=='clear' || document.hidden) return finish(play);
    setPlaying(current=>current===play?{...play,stage:'reward'}:current);
  }
  useEffect(()=>{
    if (!active) return;
    // Safety net if the browser drops animationend or the stylesheet is missing.
    const limit=active.stage==='reward'?1450:active.kind==='clear'?1700:1050;
    const timer=window.setTimeout(()=>finish(active),limit);
    return ()=>window.clearTimeout(timer);
  },[active]);

  function settle(d:Day, ticket:number){
    if (!journey || ticket!==generation.current || document.hidden) return;
    const key=identity(journey,d);
    if (lastAuto.current===key) return;
    lastAuto.current=key;
    announce('日報已保存。'+title(d)+(confirmedClear(d)?'，已收藏'+d.receipt!.award+(d.floor===9?'，獲得初航勳章':''):''));
    const kind=effect(d);
    if (kind && motion && d.session_id!==failed) setPlaying({id:key,kind,stage:'live'});
  }
  function toggle(){
    if (active) finish(active);
    else if (available && !document.hidden) {
      setPlaying({id,kind:available,stage:'replay'});
      window.scrollTo({top:0,behavior:'instant'});
    }
  }
  function imageError(){
    if (day) setFailed(day.session_id);
    stop();
  }
  return {active,stop,settle,toggle,finish,advance,imageError,announcement,canPlay:!!available,
    ticket:()=>generation.current};
}

type Battle = ReturnType<typeof useBattle>;

export function BattleScene({day:d,battle}:{day:Day;battle:Battle}){
  const play=battle.active;
  if (!play) return null;
  if (play.stage==='reward') return <i className="reward-sequence" aria-hidden="true"
    onAnimationEnd={e=>{if(e.target===e.currentTarget) battle.finish(play);}}>
    {d.floor===9 && <MedalArt/>}
  </i>;
  const hit=play.kind==='clear'||play.kind==='seal';
  return <div className="battle-fx" aria-hidden="true" onAnimationEnd={event=>{
    if (event.target===event.currentTarget) battle.advance(play);
  }}>
    {play.kind==='clear' && <div className="battle-guardian">
      <img src={picture(art[d.floor-1])} alt=""/>
      <div><small>第{numberName(d.floor)}層　／　{d.floor===9?'章王':'守關者'}</small>
        <strong>{bosses[d.floor-1]}</strong>本次攻擊 {d.receipt?.attack} 點</div>
    </div>}
    {hit && <><i className="battle-cut"/><i className="battle-star"/>
      <svg className="battle-seal" viewBox="-50 -50 100 100" fill="none" stroke="currentColor">
        <path d="M0 -46 46 0 0 46 -46 0Z M0 -37 37 0 0 37 -37 0Z"/>
        <path d="M0 -29 5 -5 29 0 5 5 0 29 -5 5 -29 0 -5 -5Z" fill="currentColor"/>
      </svg></>}
    <div className="battle-embers">{Array.from({length:12},(_,i)=>
      <i key={i} style={{'--angle':i*30+'deg','--reach':(i%2?42:67)+'px'} as CSSProperties}/>)}</div>
  </div>;
}

export function BattleSummary({day:d,battle,busy}:{day:Day;battle:Battle;busy:boolean}){
  const r=d.receipt!;
  const success=r.result==='success';
  const shield=success && d.enemy===1 && d.seals<d.required_seals;
  return <>
    <div className="battle-line">
      <small>{d.local_day}　／　日報已保存</small>
      {battle.canPlay && <button className="battle-toggle" type="button" disabled={busy} onClick={battle.toggle}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
          <path d={battle.active?'M5 6l6 6-6 6m8-12 6 6-6 6':'M4 10a8 8 0 1 1 1 7M4 4v6h6'}/>
        </svg>
        {battle.active?'略過演出':'重播戰況'}
      </button>}
    </div>
    <h2>{title(d)}</h2>
    <div className="battle-stats">
      <div className="battle-line"><span>專注 {clock(r.seconds)}</span>
        <strong className="battle-life">生命 {r.before} → {r.hp} HP</strong></div>
      {success && <div className="battle-line">
        <span>{r.combo!=null && r.combo>0?'連擊 '+r.combo+'　':''}{r.attack!=null?'攻擊 '+r.attack+' 點':''}</span>
        <span>{d.floor===2?'商人':d.floor===9?'章王':'守關者'} {d.enemy} HP</span>
      </div>}
      <div className="merchant-progress">
        <span>主卡封印 {d.seals} / {d.required_seals}</span>
        <span aria-hidden="true">{Array.from({length:d.required_seals},(_,i)=>
          <i key={i} className={i<d.seals?'lit':''}/>)}</span>
      </div>
    </div>
    {shield && <p className="battle-shield">最後的封印保護著{bosses[d.floor-1]}。還差 {d.required_seals-d.seals} 個達標日。</p>}
    {r.returning && <p className="nl-note">你回來了，這次反制成功。</p>}
  </>;
}
