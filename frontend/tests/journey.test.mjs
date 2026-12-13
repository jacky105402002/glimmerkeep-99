import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, change, elapsed, clock, reports, restore, submission, submit } from '../src/journey.ts';

const initial = fresh('test');
function settle(journey, seconds, kind = 'report') {
  const active = change(journey, 'start', 1000);
  const frozen = change(active, 'finish', 1000 + seconds * 1000);
  const event = submission(frozen, kind, 'id-' + journey.events.length, 2000 + seconds * 1000);
  return { ...submit(frozen, event), frozen, event };
}
const next = state => change(state, 'advance', 5000);

test('AC-4 active milliseconds survive pauses and a reload; confirmation freezes the value', () => {
  const running = change(initial, 'start', 0);
  const paused = change(running, 'pause', 90500);
  assert.equal(elapsed(paused, 200000), 90500);
  const resumed = change(restore(JSON.parse(JSON.stringify(paused))), 'start', 500000);
  const frozen = change(resumed, 'finish', 500500);
  assert.equal(clock(elapsed(frozen, 999999) / 1000), '01:31');
  const event = submission(frozen, 'report', 'delayed', 999999);
  assert.equal(Date.parse(event.occurred_at), 500500);
  assert.equal(Date.parse(event.pressed_at), 999999);
  assert.equal(change(frozen, 'back', 999999).elapsedMs, 91000);
  assert.throws(() => change(resumed, 'start', 0));
});

test('AC-4/5 final second and return after a partial', () => {
  const skip = change(change(initial, 'start', 0), 'skipTime', 500);
  assert.equal(skip.startedAt, null);
  assert.equal(clock(skip.elapsedMs / 1000), '24:59');
  const partial = settle(initial, 1499);
  assert.deepEqual([partial.receipt.result, partial.receipt.hp, partial.receipt.enemy, partial.receipt.seals],
    ['partial', 20, 10, 0]);
  const win = settle(next(partial.journey), 1500);
  assert.deepEqual([win.receipt.returning, win.receipt.hp, win.receipt.enemy, win.receipt.seals,
    win.receipt.award], [true, 24, 0, 1, '晨鐘碎片']);
  assert.equal(reports(restore(structuredClone(win.journey))).at(-1).award, '晨鐘碎片');
  assert.throws(() => next(win.journey));
});

test('AC-5 unknown has no combat or return bonus, extra seconds add no rewards', () => {
  const part = settle(initial, 60);
  const unknown = settle(next(part.journey), 1500, 'unknown');
  assert.deepEqual([unknown.receipt.result, unknown.receipt.hp, unknown.receipt.award], ['unknown', 20, null]);
  const extra = settle(next(unknown.journey), 1800);
  assert.equal(extra.receipt.returning, false);
  assert.equal(extra.receipt.seconds, 1800);
  assert.equal(reports(extra.journey).filter(r => r.award).length, 1);
  let j = initial;
  for (let i = 0; i < 7; i++) j = next(settle(j, 12).journey);
  assert.equal(reports(j).at(-1).hp, 0);
  assert.equal(settle(j, 1500).receipt.hp, 24);
});

test('AC-6 retry returns original receipt even after advancing; conflicting payloads are refused', () => {
  const a = settle(initial, 1499);
  const b = settle(next(a.journey), 1500);
  assert.deepEqual(submit(b.journey, a.event), { journey: b.journey, receipt: a.receipt });
  assert.deepEqual(submit(b.journey, b.event), { journey: b.journey, receipt: b.receipt });
  assert.throws(() => submit(b.journey, { ...b.event, kind: 'unknown' }), /CONFLICT/);
  assert.throws(() => submit(b.journey, { ...b.event, event_id: 'new' }), /CONFLICT/);
  for (const bad of [{session_id:'foreign'}, {expected_revision:0}, {rule_id:'old'}, {source:'web'},
    {seconds:1499}, {seconds:NaN}, {seconds:-1}, {seconds:1.3}, {event_id:''}, {kind:'win'}]) {
    assert.throws(() => submit(b.frozen, { ...b.event, ...bad }));
  }
  assert.equal(b.frozen.events.length, 1);
  assert.equal(b.journey.events.length, 2);
});

test('AC-6 damaged snapshots are rejected instead of silently resetting', () => {
  const {journey} = settle(initial, 1500);
  for (const value of [null, {}, {...journey,phase:'home'}, {...journey,startedAt:1},
      {...journey,events:[]}, {...journey,events:journey.events.concat(journey.events)}]) {
    assert.throws(() => restore(value));
  }
});
