import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Pool, type PoolClient } from 'pg';
import { fields, player, sameOrigin, transaction, uuid, valid } from './member.js';

export const voyageSchema = `
  CREATE TABLE IF NOT EXISTS focus_days (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    journey_id uuid NOT NULL REFERENCES journeys,
    local_day date NOT NULL, revision integer NOT NULL DEFAULT 0,
    phase text NOT NULL DEFAULT 'ready' CHECK(phase IN ('ready','running','paused','confirm','report')),
    elapsed_ms bigint NOT NULL DEFAULT 0 CHECK(elapsed_ms>=0), running_since timestamptz,
    CHECK ((phase='running')=(running_since IS NOT NULL)),
    receipt jsonb,
    CHECK ((phase='report')=(receipt IS NOT NULL)),
    UNIQUE(journey_id,local_day), UNIQUE(journey_id,id)
  );
  ALTER TABLE focus_days ADD COLUMN IF NOT EXISTS floor smallint NOT NULL DEFAULT 1;
  ALTER TABLE focus_days ADD COLUMN IF NOT EXISTS equipped smallint NOT NULL DEFAULT 0 CHECK(equipped BETWEEN 0 AND 9);
  DO $migration$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='focus_days'::regclass
                   AND conname='focus_days_chapter_check') THEN
      ALTER TABLE focus_days ADD CONSTRAINT focus_days_chapter_check CHECK(floor BETWEEN 1 AND 9);
      ALTER TABLE focus_days DROP CONSTRAINT IF EXISTS focus_days_floor_check;
    END IF;
  END $migration$;
  CREATE TABLE IF NOT EXISTS focus_events (
    journey_id uuid NOT NULL, event_id uuid NOT NULL, session_id uuid NOT NULL,
    action text NOT NULL, expected_revision integer NOT NULL,
    received_at timestamptz NOT NULL DEFAULT clock_timestamp(), response jsonb NOT NULL,
    FOREIGN KEY(journey_id,session_id) REFERENCES focus_days(journey_id,id),
    PRIMARY KEY(journey_id,event_id), UNIQUE(session_id,expected_revision)
  );
  CREATE TABLE IF NOT EXISTS first_clears (
    journey_id uuid NOT NULL, floor integer NOT NULL, session_id uuid NOT NULL, artifact text NOT NULL,
    PRIMARY KEY(journey_id,floor), FOREIGN KEY(journey_id,session_id) REFERENCES focus_days(journey_id,id)
  );
`;
const rule = 'nine-member-preview-v1';
const target = 1500;
function goalText(input: unknown) {
  valid(typeof input === 'string' && !/[\u0000-\u001f]/.test(input));
  const text = input.trim();
  valid(text.length && [...text].length <= 80);
  return text;
}
type Day = {
  id:string; local_day:string; phase:'ready'|'running'|'paused'|'confirm'|'report';
  floor:number; equipped:number; prior:Day['receipt']; yesterday:Day['receipt'];
  elapsed:number; revision:number; receipt:ReturnType<typeof settle> | null;
};
const artifacts=['晨鐘碎片','守夜燈芯','餘燼指環','潮紋披風','定向羅盤','遠航模型','星砂漏斗','風羽筆','初航燈塔'];
const required=(floor:number)=>Math.min(floor,4);
const capacity=(owned:number)=>24+Math.floor(owned/2)*2;
const attackBonus=(owned:number)=>Math.ceil(owned/2);

export function settle(seconds:number, unknown:boolean, before:number, previousPartial:boolean,
                       floor=1, priorSeals=0, priorEnemy=(required(floor)-priorSeals)*10,
                       previousCombo=0, equipped=0) {
  const success=!unknown && seconds>=target;
  const result=unknown?'unknown':success?'success':'partial';
  const seals=priorSeals+Number(success);
  const returning=success && previousPartial;
  const combo=success ? previousCombo+1 : 0;
  const base=Math.floor(10*(100+attackBonus(floor-1))/100);
  const attack=success ? base+(combo>=7?4:combo>=3?2:0)+(combo===3 && equipped===3?2:0) : 0;
  // Excess damage never replaces a missing day.
  const enemy=Math.max(seals===required(floor)?0:1,priorEnemy-attack);
  const clear=success && enemy===0 && seals===required(floor);
  const cap=capacity(floor-1);
  let hp=before;
  if(clear) hp=capacity(floor);
  else if(result==='partial') hp=Math.max(0,before-(equipped===4?2:4));
  else if(success) hp=before===0 ? Math.ceil(cap/2) : Math.min(cap,before+2+Number(returning)+Number(equipped===2));
  return {seconds,result,before,hp,enemy,seals,returning,combo,attack,equipped,
    award:clear?artifacts[floor-1]:null};
}

async function lock(db: PoolClient, req: Request, id: string) {
  const owner = await player(db, req);
  uuid(id);
  const { rows } = await db.query(`SELECT id,hp,time_zone,rule_id,equipped,chapter_revision,reflection FROM journeys
    WHERE id=$1 AND player_id=$2 AND archived_at IS NULL FOR UPDATE`, [id,owner.id]);
  if (!rows[0]) throw new ForbiddenException();
  if (rows[0].rule_id !== rule) throw new ConflictException();
  return rows[0] as { id:string; time_zone:string; hp:number; rule_id:string; equipped:number; chapter_revision:number; reflection:string };
}

async function current(db: PoolClient, journey: Awaited<ReturnType<typeof lock>>) {
  const {rows:[{date, stamp}]} = await db.query(`SELECT (ts AT TIME ZONE $1)::date::text AS date, ts::text AS stamp
    FROM (SELECT date_trunc('milliseconds',clock_timestamp()) ts) t`, [journey.time_zone]);
  // Unfinished work stays with its original local day, including across midnight.
  // A daily success need not clear a floor. Only the last released floor stays on its report.
  const prior = await db.query(`SELECT id FROM focus_days WHERE journey_id=$1 AND
    (local_day=$2 OR phase IN ('running','paused','confirm') OR (floor=9 AND receipt->>'award' IS NOT NULL))
    ORDER BY local_day DESC LIMIT 1`, [journey.id,date]);
  const id = prior.rows[0]?.id ?? (await db.query(`
    INSERT INTO focus_days(journey_id,local_day,floor)
    SELECT $1::uuid,$2::date,COALESCE(max(floor),0)+1 FROM first_clears WHERE journey_id=$1
    RETURNING id`,[journey.id,date])).rows[0].id;
  const {rows:[day]} = await db.query<Day>(`SELECT id,local_day::text,phase,revision,receipt,floor,equipped,
    (SELECT p.receipt FROM focus_days p WHERE p.journey_id=f.journey_id AND p.floor=f.floor
      AND p.local_day<f.local_day AND p.phase='report' ORDER BY p.local_day DESC LIMIT 1) AS prior,
    (SELECT p.receipt FROM focus_days p WHERE p.journey_id=f.journey_id AND p.local_day=f.local_day-1) AS yesterday,
    (elapsed_ms + COALESCE(GREATEST(0,EXTRACT(epoch FROM ($2::timestamptz-running_since))*1000),0))::float8 AS elapsed
    FROM focus_days f WHERE id=$1`,[id,stamp]);
  return {day, stamp};
}

function view(journey: Awaited<ReturnType<typeof lock>>, day: Day) {
  const last=day.receipt ?? day.prior;
  const owned=day.floor-1+Number(Boolean(day.receipt?.award));
  return {session_id:day.id, local_day:day.local_day, time_zone:journey.time_zone,
    floor:day.floor, required_seals:required(day.floor), seals:last?.seals??0,
    enemy:last?.enemy??required(day.floor)*10, max_hp:capacity(owned),
    equipped:day.phase==='ready'?journey.equipped:day.equipped,
    rule_id:journey.rule_id, target_seconds:target, phase:day.phase, revision:day.revision,
    elapsed_ms:day.elapsed, hp:day.receipt?.hp ?? journey.hp, receipt:day.receipt};
}

async function chapter(db:PoolClient, journey:Awaited<ReturnType<typeof lock>>) {
  const {rows:clears}=await db.query<{floor:number;artifact:string;day:string}>(`SELECT c.floor,c.artifact,f.local_day::text AS day
    FROM first_clears c JOIN focus_days f ON f.id=c.session_id AND f.journey_id=c.journey_id
    WHERE c.journey_id=$1 ORDER BY c.floor`,[journey.id]);
  const {rows:[stats]}=await db.query<{successes:number;returns:number}>(`SELECT count(*) FILTER(WHERE receipt->>'result'='success')::int AS successes,
    count(*) FILTER(WHERE receipt->>'returning'='true')::int AS returns
    FROM focus_days WHERE journey_id=$1 AND phase='report'`,[journey.id]);
  const complete=clears.some(c=>c.floor===9);
  return {clears,...stats,revision:journey.chapter_revision,equipped:journey.equipped,
    max_hp:capacity(clears.length),attack_bonus:attackBonus(clears.length),
    medal:complete?'初航勳章':null,reflection:complete?journey.reflection:null};
}

@Controller('api/v1/journeys')
export class VoyageController {
  constructor(private readonly pool:Pool) {}

  @Post()
  async create(@Req() req: Request, @Body() body: unknown) {
    sameOrigin(req);
    fields(body,['request_id','goal','rule_id','player_id']);
    uuid(body.request_id);
    valid(body.rule_id === rule);
    const goal = goalText(body.goal);
    return transaction(this.pool, async db => {
      const owner = await player(db,req);
      if (body.player_id !== owner.id) throw new ForbiddenException();
      await db.query('SELECT id FROM players WHERE id=$1 FOR UPDATE',[owner.id]);
      const {rows:[old]} = await db.query(`SELECT id,goal,request_id,rule_id,
        COALESCE(original_goal_hash,sha256(convert_to(goal,'UTF8')))=sha256(convert_to($2::text,'UTF8')) AS same_input
        FROM journeys WHERE player_id=$1 AND archived_at IS NULL`, [owner.id,goal]);
      if (old) {
        if (old.request_id !== body.request_id || !old.same_input || old.rule_id !== rule) throw new ConflictException();
        return {id:old.id,goal:old.goal,rule_id:rule};
      }
      const {rows} = await db.query(`INSERT INTO journeys(player_id,request_id,goal,rule_id,time_zone)
        VALUES ($1,$2,$3,$4,$5) RETURNING id,goal,rule_id`,[owner.id,body.request_id,goal,rule,owner.time_zone]);
      return rows[0];
    });
  }

  @Patch(':id/goal')
  async editGoal(@Req() req:Request, @Param('id') id:string, @Body() body:unknown) {
    sameOrigin(req);
    fields(body,['goal','goal_revision']);
    const goal = goalText(body.goal);
    const revision = body.goal_revision;
    valid(typeof revision === 'number' && Number.isSafeInteger(revision) && revision >= 0 && revision < 2147483647);
    return transaction(this.pool,async db => {
      await lock(db,req,id);
      // Keep the creation request idempotent even after an edit. No changes to game progress.
      const {rows:[result]}=await db.query(`UPDATE journeys SET
        original_goal_hash=COALESCE(original_goal_hash,sha256(convert_to(goal,'UTF8'))),
        goal=$2, goal_revision=goal_revision+1
        WHERE id=$1 AND goal_revision=$3 AND goal<>$2 RETURNING id,goal,goal_revision`,[id,goal,revision]);
      if (result) return result;
      const {rows:[current]}=await db.query('SELECT id,goal,goal_revision FROM journeys WHERE id=$1',[id]);
      if (current.goal===goal) return current;
      throw new ConflictException({ statusCode:409, current });
    });
  }

  @Get(':id/chapter')
  async readChapter(@Req() req:Request,@Param('id') id:string) {
    return transaction(this.pool,async db=>chapter(db,await lock(db,req,id)));
  }

  @Patch(':id/chapter')
  async updateChapter(@Req() req:Request,@Param('id') id:string,@Body() body:unknown) {
    sameOrigin(req);
    const wear=!!body && typeof body==='object' && Object.hasOwn(body,'equipped');
    fields(body,['revision',wear?'equipped':'reflection']);
    const {revision,equipped,reflection}=body;
    valid(typeof revision==='number' && Number.isSafeInteger(revision) && revision>=0);
    return transaction(this.pool,async db=>{
      const owner=await lock(db,req,id);
      const current=await chapter(db,owner);
      if(wear) {
        valid(typeof equipped==='number' && Number.isInteger(equipped) && equipped>=0 && equipped<=9);
        if(equipped && !current.clears.some(c=>c.floor===equipped)) throw new ForbiddenException();
        owner.equipped=equipped;
      } else {
        if(!current.medal) throw new ForbiddenException();
        valid(typeof reflection==='string' && [...reflection].length<=180 && !reflection.includes('\0'));
        owner.reflection=reflection.trim();
      }
      if(current.equipped===owner.equipped && current.reflection===(current.medal?owner.reflection:null)) return current;
      if(revision!==owner.chapter_revision) throw new ConflictException();
      owner.chapter_revision++;
      await db.query('UPDATE journeys SET equipped=$2,reflection=$3,chapter_revision=$4 WHERE id=$1',
        [id,owner.equipped,owner.reflection,owner.chapter_revision]);
      return chapter(db,owner);
    });
  }

  @Get(':id/today')
  async today(@Req() req:Request, @Param('id') id:string) {
    return transaction(this.pool,async db => {
      const journey = await lock(db,req,id);
      return view(journey,(await current(db,journey)).day);
    });
  }

  @Post(':id/events') @HttpCode(200)
  async change(@Req() req:Request, @Param('id') id:string, @Body() body:unknown) {
    sameOrigin(req);
    fields(body,['session_id','event_id','expected_revision','action','rule_id','source']);
    const {event_id,session_id,expected_revision,action} = body;
    uuid(event_id); uuid(session_id);
    valid(body.source==='web' && body.rule_id===rule && Number.isSafeInteger(expected_revision) &&
      typeof action==='string' && ['start','pause','finish','back','report','unknown'].includes(action));
    return transaction(this.pool,async db=>{
      const journey = await lock(db,req,id);
      const {rows:[event]} = await db.query('SELECT * FROM focus_events WHERE journey_id=$1 AND event_id=$2',[id,event_id]);
      if (event) {
        if (event.session_id!==session_id || event.action!==action || event.expected_revision!==expected_revision)
          throw new ConflictException();
        return event.response;
      }
      const {day,stamp} = await current(db,journey);
      if (day.id!==session_id || day.revision!==expected_revision) throw new ConflictException();
      const phase=day.phase;
      if (action==='start' && (phase==='paused'||phase==='ready')) {
        if(phase==='ready') day.equipped=journey.equipped;
        day.phase='running';
      }
      else if ((action==='pause' && phase==='running') || (action==='back' && phase==='confirm')) day.phase='paused';
      else if (action==='finish' && (phase==='paused'||phase==='running')) day.phase='confirm';
      else if ((action==='report'||action==='unknown') && phase==='confirm') {
        day.receipt=settle(Math.floor(day.elapsed/1000),action==='unknown',journey.hp,
          day.yesterday?.result==='partial',day.floor,day.prior?.seals,day.prior?.enemy,
          day.yesterday?.combo,day.equipped);
        day.phase='report';
        await db.query('UPDATE journeys SET hp=$2 WHERE id=$1',[id,day.receipt.hp]);
        if(day.receipt.award) await db.query('INSERT INTO first_clears(journey_id,floor,session_id,artifact) VALUES($1,$2,$3,$4)',
          [id,day.floor,day.id,day.receipt.award]);
      } else throw new ConflictException();
      day.revision++;
      await db.query(`UPDATE focus_days SET phase=$2,elapsed_ms=$3,running_since=$4,revision=$5,receipt=$6,equipped=$7
        WHERE id=$1`,[day.id,day.phase,day.elapsed,day.phase==='running'?stamp:null,day.revision,day.receipt,day.equipped]);
      const response=view(journey,day);
      await db.query(`INSERT INTO focus_events(journey_id,event_id,session_id,action,expected_revision,response)
        VALUES ($1,$2,$3,$4,$5,$6)`,[id,event_id,session_id,action,expected_revision,response]);
      return response;
    });
  }
}
