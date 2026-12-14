import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, HttpException,
  Post, Req, Res, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { Pool, type PoolClient } from 'pg';

export const memberSchema = `
  CREATE TABLE IF NOT EXISTS players (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    handle text UNIQUE NOT NULL,
    password_hash text NOT NULL,
    time_zone text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS logins (
    digest text PRIMARY KEY, player_id uuid NOT NULL REFERENCES players,
    expires_at timestamptz NOT NULL
  );
  CREATE INDEX IF NOT EXISTS login_expiry ON logins(expires_at);
  CREATE TABLE IF NOT EXISTS recovery_codes (
    player_id uuid PRIMARY KEY REFERENCES players,
    digest text NOT NULL,
    expires_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS journeys (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id uuid NOT NULL REFERENCES players, request_id uuid NOT NULL,
    goal text NOT NULL CHECK(char_length(goal) BETWEEN 1 AND 80),
    rule_id text NOT NULL, time_zone text NOT NULL,
    started_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz,
    hp smallint NOT NULL DEFAULT 24 CONSTRAINT journeys_hp_chapter_check CHECK(hp BETWEEN 0 AND 32),
    UNIQUE(player_id,request_id)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS active_journey ON journeys(player_id) WHERE archived_at IS NULL;
  ALTER TABLE journeys ADD COLUMN IF NOT EXISTS goal_revision integer NOT NULL DEFAULT 0;
  ALTER TABLE journeys ADD COLUMN IF NOT EXISTS original_goal_hash bytea;
  ALTER TABLE journeys ADD COLUMN IF NOT EXISTS equipped smallint NOT NULL DEFAULT 0 CHECK(equipped BETWEEN 0 AND 9);
  ALTER TABLE journeys ADD COLUMN IF NOT EXISTS reflection text NOT NULL DEFAULT '' CHECK(char_length(reflection)<=180);
  ALTER TABLE journeys ADD COLUMN IF NOT EXISTS chapter_revision integer NOT NULL DEFAULT 0;
  DO $migration$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='journeys'::regclass
                   AND conname='journeys_hp_chapter_check') THEN
      ALTER TABLE journeys ADD CONSTRAINT journeys_hp_chapter_check CHECK(hp BETWEEN 0 AND 32);
      ALTER TABLE journeys DROP CONSTRAINT IF EXISTS journeys_hp_check;
      ALTER TABLE journeys DROP CONSTRAINT IF EXISTS journeys_hp_preview_check;
    END IF;
  END $migration$;
`;

export async function transaction<T>(pool: Pool, operation: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await operation(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally { db.release(); }
}

export function valid(condition: unknown): asserts condition {
  if (!condition) throw new UnprocessableEntityException();
}
export function fields(body: unknown, keys: string[]): asserts body is Record<string, unknown> {
  valid(body && typeof body === 'object' && Object.keys(body).length === keys.length &&
    keys.every(k => Object.hasOwn(body, k)));
}
export function uuid(value: unknown): asserts value is string {
  valid(typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value));
}

const secure = !!process.env.RAILWAY_ENVIRONMENT_ID || process.env.NODE_ENV === 'production';
const cookie = secure ? '__Host-gk99' : 'gk99_local';
const options = { httpOnly: true, secure, sameSite: 'strict' as const, path: '/' };
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
function digest(req: Request) {
  const value = req.headers.cookie?.split(/; */).find(pair => pair.startsWith(cookie + '='))?.slice(cookie.length + 1);
  return value ? hash(value) : null;
}
export function sameOrigin(req: Request) {
  // No CORS. Require a non-simple request as well as same-origin browser metadata.
  if (req.get('X-Glimmerkeep') !== 'member' || !req.is('application/json') ||
      (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin')) throw new ForbiddenException();
}
export async function player(db: Pool | PoolClient, req: Request) {
  const key = digest(req);
  if (!key) throw new UnauthorizedException();
  const { rows } = await db.query(
    'SELECT id,handle,time_zone FROM players JOIN logins ON player_id=id WHERE digest=$1 AND expires_at>now()', [key]);
  if (!rows[0]) throw new UnauthorizedException();
  return rows[0] as { id: string; handle: string; time_zone: string };
}

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => err ? reject(err) : resolve(key));
  });
}

function validPassword(value: unknown): asserts value is string {
  valid(typeof value === 'string' && value.length >= 12 && value.length <= 128 && value.trim());
}

function normalizedHandle(value: unknown) {
  valid(typeof value === 'string' && /^[A-Za-z0-9_]{4,24}$/.test(value));
  return value.toLowerCase();
}

async function encodePassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return 's1:' + salt + ':' + (await derive(password, salt)).toString('hex');
}

async function passwordMatches(password: string, encoded?: string) {
  const [, salt, expected] = encoded?.split(':') ?? ['s1', randomBytes(16).toString('hex'), ''];
  const key = await derive(password, salt);
  const saved = Buffer.from(expected, 'hex');
  return saved.length === key.length && timingSafeEqual(key, saved);
}

async function replacePassword(db: PoolClient, id: string, encoded: string) {
  // Called with the player locked. The code and every login expire in the same transaction.
  await db.query('UPDATE players SET password_hash=$2 WHERE id=$1', [id, encoded]);
  await db.query('DELETE FROM recovery_codes WHERE player_id=$1', [id]);
  await db.query('DELETE FROM logins WHERE player_id=$1', [id]);
  return { ok: true };
}

// One staging replica. Bound concurrent password work and short-lived attempts.
const attempts = new Map<string, number[]>();
let working = 0;
function throttle(key: string, limit: number) {
  const since = Date.now() - 60_000;
  for (const [name, values] of attempts) if (values.at(-1)! < since) attempts.delete(name);
  const recent = (attempts.get(key) || []).filter(t => t >= since);
  if (recent.length >= limit || working >= 3) throw new HttpException('Try later', 429);
  attempts.set(key, [...recent, Date.now()]);
}

@Controller('api/v1')
export class MemberController {
  constructor(private readonly pool: Pool) {}

  @Get('me')
  async me(@Req() req: Request) {
    if (!digest(req)) return { member: null };
    try {
      const member = await player(this.pool, req);
      const { rows } = await this.pool.query(
        'SELECT id,goal,goal_revision,rule_id FROM journeys WHERE player_id=$1 AND archived_at IS NULL', [member.id]);
      const recovery = await this.pool.query(
        'SELECT expires_at FROM recovery_codes WHERE player_id=$1 AND expires_at>now()', [member.id]);
      return { member, journey: rows[0] ?? null, recovery_expires_at: recovery.rows[0]?.expires_at ?? null };
    } catch (e) {
      if (e instanceof UnauthorizedException) return { member: null };
      throw e;
    }
  }

  @Post('auth/register')
  register(@Req() req: Request, @Res({passthrough:true}) res: Response, @Body() body: unknown) {
    return this.authenticate(req, res, body, true);
  }

  @Post('auth/login') @HttpCode(200)
  login(@Req() req: Request, @Res({passthrough:true}) res: Response, @Body() body: unknown) {
    return this.authenticate(req, res, body, false);
  }

  private async authenticate(req: Request, res: Response, body: unknown, register: boolean) {
    sameOrigin(req);
    fields(body, register ? ['handle','password','time_zone'] : ['handle','password']);
    const { password, time_zone: zone } = body;
    validPassword(password);
    const handle = normalizedHandle(body.handle);
    if (register) {
      valid(typeof zone === 'string' && zone.length <= 64 && (zone === 'UTC' ||
        /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+$/.test(zone)));
      try { new Intl.DateTimeFormat('en', {timeZone: zone}); } catch { throw new UnprocessableEntityException(); }
    }
    throttle('ip:' + req.ip, 45);
    throttle('handle:' + handle, 8);
    working++;
    try {
      const record = register ? undefined : (await this.pool.query(
        'SELECT id,password_hash FROM players WHERE handle=$1', [handle])).rows[0];
      const encoded = register ? await encodePassword(password) : null;
      if (!register && !await passwordMatches(password, record?.password_hash)) throw new UnauthorizedException();
      const token = randomBytes(32).toString('hex');
      await transaction(this.pool, async db => {
        let id = record?.id;
        if (register) {
          const validZone = await db.query('SELECT 1 FROM pg_timezone_names WHERE name=$1', [zone]);
          valid(validZone.rowCount);
          const { rows } = await db.query(`INSERT INTO players(handle,password_hash,time_zone)
            VALUES($1,$2,$3) ON CONFLICT(handle) DO NOTHING RETURNING id`, [handle, encoded, zone]);
          if (!rows[0]) throw new ConflictException();
          id = rows[0].id;
        } else {
          // A credential change may have finished while scrypt was running.
          const check = await db.query('SELECT id FROM players WHERE id=$1 AND password_hash=$2 FOR UPDATE',
            [id,record.password_hash]);
          if (!check.rowCount) throw new UnauthorizedException();
        }
        await db.query('DELETE FROM logins WHERE digest=$1 OR expires_at<=now()', [digest(req)]);
        await db.query("INSERT INTO logins VALUES($1,$2,now()+interval '7 days')", [hash(token), id]);
      });
      res.cookie(cookie, token, { ...options, maxAge: 604800000 });
      return { ok: true };
    } finally { working--; }
  }

  private async reauthenticate<T>(req: Request, body: Record<string,unknown>,
    action: (db: PoolClient, id: string) => Promise<T>) {
    const current = body.current_password;
    validPassword(current);
    const owner = await player(this.pool, req);
    if (owner.id !== body.player_id) throw new ForbiddenException();
    throttle('ip:' + req.ip, 45);
    throttle('settings:' + owner.id, 8);
    working++;
    try {
      const {rows:[record]} = await this.pool.query('SELECT password_hash FROM players WHERE id=$1', [owner.id]);
      if (!await passwordMatches(current, record.password_hash)) throw new ForbiddenException();
      return await transaction(this.pool, async db => {
        const check = await db.query('SELECT id FROM players WHERE id=$1 AND password_hash=$2 FOR UPDATE',
          [owner.id, record.password_hash]);
        if (!check.rowCount || (await player(db,req)).id !== owner.id) throw new UnauthorizedException();
        return action(db, owner.id);
      });
    } finally { working--; }
  }

  @Post('auth/recovery-code') @HttpCode(200)
  async issueCode(@Req() req: Request, @Body() body: unknown) {
    sameOrigin(req);
    fields(body, ['player_id','current_password']);
    return this.reauthenticate(req, body, async (db,id) => {
      const code = randomBytes(20).toString('hex');
      const {rows:[saved]} = await db.query(`INSERT INTO recovery_codes(player_id,digest,expires_at)
        VALUES ($1,$2,now()+interval '365 days')
        ON CONFLICT(player_id) DO UPDATE SET digest=EXCLUDED.digest,expires_at=EXCLUDED.expires_at
        RETURNING expires_at`, [id, hash(code)]);
      return { code: code.toUpperCase().match(/.{5}/g)!.join('-'), expires_at: saved.expires_at };
    });
  }

  @Post('auth/change-password') @HttpCode(200)
  async changePassword(@Req() req: Request, @Res({passthrough:true}) res: Response, @Body() body: unknown) {
    sameOrigin(req);
    fields(body, ['player_id','current_password','new_password']);
    const next = body.new_password;
    validPassword(next);
    valid(next !== body.current_password);
    const result = await this.reauthenticate(req, body, async (db,id) =>
      replacePassword(db, id, await encodePassword(next)));
    res.clearCookie(cookie, options);
    return result;
  }

  @Post('auth/reset-password') @HttpCode(200)
  async resetPassword(@Req() req: Request, @Body() body: unknown) {
    sameOrigin(req);
    fields(body, ['handle','code','new_password']);
    const handle = normalizedHandle(body.handle);
    const next = body.new_password;
    validPassword(next);
    valid(typeof body.code === 'string' && body.code.length <= 100);
    const code = body.code.replace(/[\s-]/g,'').toLowerCase();
    valid(/^[0-9a-f]{40}$/.test(code));
    throttle('ip:' + req.ip, 45);
    throttle('reset:' + handle, 6);
    working++;
    try {
      // Match the expensive work for unknown handles and invalid codes.
      const encoded = await encodePassword(next);
      return await transaction(this.pool, async db => {
        const {rows:[owner]} = await db.query('SELECT id FROM players WHERE handle=$1 FOR UPDATE',[handle]);
        const {rows:[saved]} = await db.query(
          'SELECT digest FROM recovery_codes WHERE player_id=$1 AND expires_at>clock_timestamp()', [owner?.id ?? null]);
        const matches = timingSafeEqual(Buffer.from(hash(code)), Buffer.from(saved?.digest ?? '0'.repeat(64)));
        if (!saved || !matches) throw new UnauthorizedException();
        return replacePassword(db,owner.id,encoded);
      });
    } finally { working--; }
  }

  @Post('auth/logout') @HttpCode(200)
  async logout(@Req() req: Request, @Res({passthrough:true}) res: Response) {
    sameOrigin(req);
    await this.pool.query('DELETE FROM logins WHERE digest=$1', [digest(req)]);
    res.clearCookie(cookie, options);
    return { ok:true };
  }
}
