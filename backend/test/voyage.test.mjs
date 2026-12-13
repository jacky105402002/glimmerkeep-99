import test from 'node:test';
import assert from 'node:assert/strict';
import { settle } from '../dist/voyage.js';

test('first-light thresholds, unknown and recovery use server rules', () => {
  assert.deepEqual(settle(1499, false, 24, false), {
    result:'partial', before:24, hp:20, seconds:1499, enemy:10, seals:0, returning:false, award:null
  });
  assert.deepEqual(settle(1500, false, 20, true), {
    result:'success', before:20, hp:24, seconds:1500, enemy:0, seals:1, returning:true, award:'晨鐘碎片'
  });
  assert.equal(settle(1501, true, 3, true).hp,3);
  assert.equal(settle(1501, true, 3, true).award,null);
  assert.equal(settle(4, false, 1, true).hp,0);
});
