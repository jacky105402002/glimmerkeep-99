// Trial rules only. Production must recalculate using the server's session snapshot.
export const rule = 'nine-first-demo-v1';
export const target = 1500;
export const methods = ['早餐後，先翻開書', '睡前，把書放在桌上'];
export type Submission = {
  event_id: string;
  session_id: string;
  rule_id: typeof rule;
  expected_revision: number;
  kind: 'report' | 'unknown';
  seconds: number;
  pressed_at: string;
  occurred_at: string;
  source: 'demo';
};
export type Journey = {
  id: string;
  revision: number;
  phase: 'home' | 'timer' | 'confirm' | 'report';
  method: number;
  elapsedMs: number;
  startedAt: number | null;
  finishedAt?: number;
  events: Submission[];
};
export type Action = 'method' | 'start' | 'pause' | 'skipTime' | 'finish' | 'back' | 'advance';
export function fresh(id: string): Journey {
  return { id, revision: 0, phase: 'home', method: 0, elapsedMs: 0, startedAt: null, events: [] };
}
export function elapsed(j: Journey, now: number) {
  return j.elapsedMs + (j.startedAt === null ? 0 : Math.max(0, now - j.startedAt));
}
export function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function requireValue(valid: boolean, message = 'INVALID') {
  if (!valid) throw new Error(message);
}
function validTime(value: number) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
}
function validate(event: Submission) {
  requireValue(typeof event.event_id === 'string' && !!event.event_id.trim() &&
    typeof event.session_id === 'string' && event.rule_id === rule && event.source === 'demo' &&
    (event.kind === 'report' || event.kind === 'unknown') &&
    Number.isSafeInteger(event.seconds) && event.seconds >= 0 &&
    Number.isSafeInteger(event.expected_revision) && event.expected_revision >= 0 &&
    [event.occurred_at, event.pressed_at].every(t => typeof t === 'string' && Number.isFinite(Date.parse(t))));
}

export function reports(j: Journey) {
  let hp = 24;
  let previousPartial = false;
  const ids = new Set<string>();
  return j.events.map((event, index) => {
    validate(event);
    const day = index + 1;
    requireValue(!ids.has(event.event_id) && event.expected_revision === index &&
      event.session_id === j.id + ':' + day);
    ids.add(event.event_id);
    const result: 'unknown' | 'success' | 'partial' =
      event.kind === 'unknown' ? 'unknown' : event.seconds >= target ? 'success' : 'partial';
    const clear = result === 'success';
    requireValue(!clear || day === j.events.length);
    const before = hp;
    const returning = previousPartial && clear;
    previousPartial = result === 'partial';
    if (previousPartial) hp = Math.max(0, hp - 4);
    if (clear) hp = 24;
    return {
      day, revision: day, event_id: event.event_id, seconds: event.seconds,
      result, returning, before, hp, enemy: clear ? 0 : 10, seals: clear ? 1 : 0,
      award: clear ? '晨鐘碎片' : null, effect_id: event.event_id + ':daily'
    };
  });
}

export function restore(raw: unknown): Journey {
  if (!raw || typeof raw !== 'object') throw new Error('INVALID');
  const j = raw as Journey;
  requireValue(typeof j.id === 'string' && !!j.id.trim() && validTime(j.revision) &&
    Array.isArray(j.events) && j.revision >= j.events.length && validTime(j.elapsedMs) &&
    Number.isInteger(j.method) && !!methods[j.method] &&
    ['home', 'timer', 'confirm', 'report'].includes(j.phase) &&
    (j.startedAt === null || (j.phase === 'timer' && validTime(j.startedAt))));
  const last = reports(j).at(-1);
  if (j.phase === 'report') requireValue(!!last && last.seconds === Math.floor(j.elapsedMs / 1000));
  else requireValue(!last?.award);
  if (j.finishedAt !== undefined) requireValue(validTime(j.finishedAt));
  if (j.phase === 'home') requireValue(j.elapsedMs === 0);
  return j;
}

export function change(j: Journey, action: Action, now: number): Journey {
  requireValue(validTime(now));
  const next = { ...j, revision: j.revision + 1, finishedAt: undefined };
  switch (action) {
    case 'method':
      requireValue(j.phase === 'home');
      return { ...next, method: (j.method + 1) % methods.length };
    case 'start':
      requireValue((j.phase === 'home' || j.phase === 'timer') && j.startedAt === null);
      return { ...next, phase: 'timer', startedAt: now };
    case 'pause':
    case 'finish':
      requireValue(j.phase === 'timer');
      return { ...next, phase: action === 'pause' ? 'timer' : 'confirm',
        finishedAt: action === 'finish' ? now : undefined,
        elapsedMs: elapsed(j, now), startedAt: null };
    case 'skipTime':
      requireValue(j.phase === 'timer' && elapsed(j, now) < (target - 1) * 1000);
      return { ...next, elapsedMs: (target - 1) * 1000, startedAt: null };
    case 'back':
      requireValue(j.phase === 'confirm');
      return { ...next, phase: 'timer' };
    case 'advance':
      requireValue(j.phase === 'report' && !reports(j).at(-1)?.award);
      return { ...next, phase: 'home', elapsedMs: 0, startedAt: null };
  }
}

export function submission(j: Journey, kind: Submission['kind'], id: string, now: number): Submission {
  const time = new Date(now).toISOString();
  return {
    event_id: id, session_id: j.id + ':' + (j.events.length + 1),
    rule_id: rule, expected_revision: j.events.length, kind,
    seconds: Math.floor(elapsed(j, now) / 1000), pressed_at: time,
    occurred_at: new Date(j.finishedAt ?? now).toISOString(), source: 'demo'
  };
}

export function submit(j: Journey, event: Submission) {
  validate(event);
  // Idempotent retries must work even after the next scheduled day has started.
  const index = j.events.findIndex(e => e.event_id === event.event_id);
  if (index >= 0) {
    const prior = j.events[index];
    requireValue((Object.keys(prior) as (keyof Submission)[]).every(k => prior[k] === event[k]) &&
      Object.keys(event).length === Object.keys(prior).length, 'CONFLICT');
    return { journey: j, receipt: reports(j)[index] };
  }
  requireValue(j.phase === 'confirm' && event.session_id === j.id + ':' + (j.events.length + 1) &&
    event.expected_revision === j.events.length, 'CONFLICT');
  requireValue(event.seconds === Math.floor(j.elapsedMs / 1000));
  const journey: Journey = { ...j, phase: 'report', revision: j.revision + 1, events: [...j.events, event] };
  return { journey, receipt: reports(journey).at(-1)! };
}
