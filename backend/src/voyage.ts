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
  elapsed:number; revision:number; receipt:ReturnType<typeof settle> | null;
};
export function settle(seconds: number, unknown: boolean, before: number, previousPartial: boolean) {
  const result = unknown ? 'unknown' : seconds >= target ? 'success' : 'partial';
  const clear = result === 'success';
  return { seconds, result, before, hp: clear ? 24 : unknown ? before : Math.max(0, before - 4),
    enemy: clear ? 0 : 10, seals: clear ? 1 : 0, returning: clear && previousPartial,
    award: clear ? '晨鐘碎片' : null };
}

async function lock(db: PoolClient, req: Request, id: string) {
  const owner = await player(db, req);
  uuid(id);
  const { rows } = await db.query(`SELECT id,hp,time_zone,rule_id FROM journeys
    WHERE id=$1 AND player_id=$2 AND archived_at IS NULL FOR UPDATE`, [id,owner.id]);
  if (!rows[0]) throw new ForbiddenException();
  if (rows[0].rule_id !== rule) throw new ConflictException();
  return rows[0] as { id:string; time_zone:string; hp:number; rule_id:string };
}

async function current(db: PoolClient, journey: Awaited<ReturnType<typeof lock>>) {
  const {rows:[{date, stamp}]} = await db.query(`SELECT (ts AT TIME ZONE $1)::date::text AS date, ts::text AS stamp
    FROM (SELECT date_trunc('milliseconds',clock_timestamp()) ts) t`, [journey.time_zone]);
  // Unfinished work stays with its original local day, including across midnight.
  const prior = await db.query(`SELECT id FROM focus_days WHERE journey_id=$1 AND
    (local_day=$2 OR phase IN ('running','paused','confirm') OR receipt->>'result'='success')
    ORDER BY local_day DESC LIMIT 1`, [journey.id,date]);
  const id = prior.rows[0]?.id ?? (await db.query(
    'INSERT INTO focus_days(journey_id,local_day) VALUES($1,$2) RETURNING id',[journey.id,date])).rows[0].id;
  const {rows:[day]} = await db.query<Day>(`SELECT id,local_day::text,phase,revision,receipt,
    (elapsed_ms + COALESCE(GREATEST(0,EXTRACT(epoch FROM ($2::timestamptz-running_since))*1000),0))::float8 AS elapsed
    FROM focus_days WHERE id=$1`,[id,stamp]);
  return {day, stamp};
}

function view(journey: Awaited<ReturnType<typeof lock>>, day: Day) {
  return {session_id:day.id, local_day:day.local_day, time_zone:journey.time_zone,
    rule_id:journey.rule_id, target_seconds:target, phase:day.phase, revision:day.revision,
    elapsed_ms:day.elapsed, hp:day.receipt?.hp ?? journey.hp, receipt:day.receipt};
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
      if (action==='start' && (phase==='paused'||phase==='ready')) day.phase='running';
      else if ((action==='pause' && phase==='running') || (action==='back' && phase==='confirm')) day.phase='paused';
      else if (action==='finish' && (phase==='paused'||phase==='running')) day.phase='confirm';
      else if ((action==='report'||action==='unknown') && phase==='confirm') {
        const previous=await db.query(`SELECT 1 FROM focus_days WHERE journey_id=$1
          AND local_day=$2::date-1 AND receipt->>'result'='partial'`, [id,day.local_day]);
        day.receipt=settle(Math.floor(day.elapsed/1000),action==='unknown',journey.hp,!!previous.rowCount);
        day.phase='report';
        await db.query('UPDATE journeys SET hp=$2 WHERE id=$1',[id,day.receipt.hp]);
        if(day.receipt.award) await db.query('INSERT INTO first_clears VALUES($1,1,$2,$3)',[id,day.id,day.receipt.award]);
      } else throw new ConflictException();
      day.revision++;
      await db.query(`UPDATE focus_days SET phase=$2,elapsed_ms=$3,running_since=$4,revision=$5,receipt=$6
        WHERE id=$1`,[day.id,day.phase,day.elapsed,day.phase==='running'?stamp:null,day.revision,day.receipt]);
      const response=view(journey,day);
      await db.query(`INSERT INTO focus_events(journey_id,event_id,session_id,action,expected_revision,response)
        VALUES ($1,$2,$3,$4,$5,$6)`,[id,event_id,session_id,action,expected_revision,response]);
      return response;
    });
  }
}
