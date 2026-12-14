import test from 'node:test';
import assert from 'node:assert/strict';
import { settle } from '../dist/voyage.js';

test('first-light thresholds, unknown and recovery use server rules', () => {
  assert.deepEqual(settle(1499, false, 24, false), {
    combo:0,attack:0,equipped:0,result:'partial', before:24, hp:20, seconds:1499, enemy:10, seals:0, returning:false, award:null
  });
  assert.deepEqual(settle(1500, false, 20, true), {
    combo:1,attack:10,equipped:0,result:'success', before:20, hp:24, seconds:1500, enemy:0, seals:1, returning:true, award:'晨鐘碎片'
  });
  assert.equal(settle(1501, true, 3, true).hp,3);
  assert.equal(settle(1501, true, 3, true).award,null);
  assert.equal(settle(4, false, 1, true).hp,0);
});

test('merchant holds seals through a break and rewards only the second day',()=>{
  assert.deepEqual(settle(1500,false,20,true,2,0),{
    combo:1,attack:10,equipped:0,seconds:1500,result:'success',before:20,hp:23,enemy:10,seals:1,returning:true,award:null
  });
  assert.equal(settle(1500,false,0,false,2,0).hp,12);
  assert.equal(settle(1500,false,23,false,2,0).hp,24);
  const partial=settle(1499,false,23,false,2,1);
  assert.equal(partial.seals,1);
  assert.equal(partial.hp,19);
  const blank=settle(1700,true,19,true,2,1);
  assert.deepEqual([blank.seals,blank.hp,blank.enemy,blank.award],[1,19,10,null]);
  const win=settle(1500,false,19,false,2,1);
  assert.deepEqual([win.hp,win.enemy,win.seals,win.award],[26,0,2,'守夜燈芯']);
});
