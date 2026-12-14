import test from 'node:test';
import assert from 'node:assert/strict';
import { settle } from '../dist/voyage.js';

test('nine first clears need 30 different successes despite combo damage',()=>{
  let combo=0, hp=24;
  const awards=[];
  for(const [i,days] of [1,2,3,4,4,4,4,4,4].entries()){
    const floor=i+1;
    let enemy=10*days;
    for(let n=1;n<=days;n++){
      const r=settle(1500,false,hp,false,floor,n-1,enemy,combo);
      enemy=r.enemy;
      hp=r.hp;
      combo=r.combo;
      assert.equal(r.seals,n);
      if(n<days){
        assert.ok(enemy>=1);
        assert.equal(r.award,null);
      }else{
        assert.equal(enemy,0);
        assert.equal(hp,24+Math.floor(floor/2)*2);
        awards.push(r.award);
      }
    }
  }
  assert.equal(combo,30);
  assert.deepEqual(awards,['晨鐘碎片','守夜燈芯','餘燼指環','潮紋披風','定向羅盤','遠航模型','星砂漏斗','風羽筆','初航燈塔']);
});

test('recovery, equipment and a protected last seal',()=>{
  assert.equal(settle(1500,false,18,true,3,0,30,0,2).hp,22);
  assert.equal(settle(1500,false,0,false,3).hp,13);
  assert.equal(settle(1500,false,24,false,4,0,40,2,3).attack,14);
  assert.equal(settle(1500,false,24,false,4,0,40,3,3).attack,12);
  const core=settle(1500,false,32,false,9,2,12,8);
  assert.deepEqual([core.enemy,core.seals,core.award],[1,3,null]);
  const partial=settle(1499,false,32,false,9,3,1,9,4);
  assert.deepEqual([partial.combo,partial.hp,partial.enemy,partial.seals],[0,30,1,3]);
  const blank=settle(1600,true,30,true,9,3,1,0,4);
  assert.deepEqual([blank.attack,blank.hp,blank.award,blank.enemy],[0,30,null,1]);
});
