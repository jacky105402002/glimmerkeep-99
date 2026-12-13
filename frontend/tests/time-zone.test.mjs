import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeZoneLabel } from '../src/time-zone.ts';

test('AC-14 stored zones, inverted Etc signs, fractional offsets and daylight saving', () => {
  for (const z of ['Asia/Taipei','Etc/GMT-8']) assert.equal(timeZoneLabel(z),'台灣時間 UTC+8');
  assert.equal(timeZoneLabel('Etc/GMT+8'),'UTC-8');
  assert.equal(timeZoneLabel('UTC'),'UTC');
  assert.equal(timeZoneLabel('Asia/Kolkata'),'Asia/Kolkata · UTC+5:30');
  assert.equal(timeZoneLabel('America/New_York',new Date('2026-07-01')),'America/New_York · UTC-4');
  assert.equal(timeZoneLabel('America/New_York',new Date('2026-12-01')),'America/New_York · UTC-5');
  assert.equal(timeZoneLabel('unknown'),'unknown');
});
