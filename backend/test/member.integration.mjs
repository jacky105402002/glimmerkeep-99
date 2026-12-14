// Run from the repository root against local Docker only. Fixtures affect newly generated test IDs only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const base='http://127.0.0.1:3099/api/v1/';
function client() {
  let cookie='';
  return async (path, body, expected=200, custom=true, method=body?'POST':'GET') => {
    const result=await fetch(base+path,{method,
      headers:{Cookie:cookie,'Content-Type':'application/json',...(custom?{'X-Glimmerkeep':'member'}:{})},
      body:JSON.stringify(body)});
    assert.equal(result.status,expected,path+' returned '+result.status);
    if (result.headers.get('set-cookie') && path!=='auth/logout') {
      const header=result.headers.get('set-cookie');
      assert.ok(header.includes('HttpOnly') && header.includes('SameSite=Strict'));
      cookie=header.split(';')[0];
    }
    return result.json();
  };
}
const rule_id='nine-member-preview-v1';
const a=client(), b=client(), guest=client();
const credentials=()=>({handle:'it_'+randomUUID().slice(0,8),password:randomUUID(),time_zone:'Asia/Taipei'});
const ca=credentials(),cb=credentials();
await a('auth/register',ca,403,false);
await a('auth/register',{...ca,time_zone:'Moon/Sea'},422);
await a('auth/register',ca,201);
await b('auth/register',cb,201);
await guest('auth/register',{...ca,handle:ca.handle.toUpperCase()},409);
await guest('auth/login',{handle:ca.handle,password:randomUUID()},401);
const player_id=(await a('me')).member.id;
const create={goal:'測試讀書',player_id,request_id:randomUUID(),rule_id};
await b('journeys',create,403);
const [j,j2]=await Promise.all([a('journeys',create,201),a('journeys',create,201)]);
assert.equal(j.id,j2.id);
await a('journeys',{...create,goal:'不同'},409);
const root='journeys/'+j.id+'/';
await guest(root+'today',undefined,401);
await b(root+'today',undefined,403);
let day=await a(root+'today');
const event=action=>({event_id:randomUUID(),session_id:day.session_id,expected_revision:day.revision,rule_id,source:'web',action});
const start=event('start');
await b(root+'events',start,403);
await a(root+'events',{...start,source:'demo'},422);
await a(root+'events',{...start,seconds:1500},422);
const [one,two]=await Promise.all([a(root+'events',start),a(root+'events',start)]);
assert.deepEqual(one,two);
await a(root+'events',{...start,action:'pause'},409);
await a(root+'events',{...start,event_id:randomUUID()},409);
day=one;
const send=async action=>{day=await a(root+'events',event(action));};
await send('pause');
const frozen=day.elapsed_ms;
await new Promise(resolve=>setTimeout(resolve,60));
assert.equal((await a(root+'today')).elapsed_ms,frozen);
await send('finish');
await send('back');
await send('finish');

function fixture(sql) {
  for (const id of [j.id,day.session_id,player_id]) assert.match(id,/^[0-9a-f-]{36}$/);
  return execFileSync('docker',['compose','exec','-T','db','psql','-X','-v','ON_ERROR_STOP=1',
    '-U','gk99','-d','gk99_local','-Atq'],{input:sql,encoding:'utf8'}).trim();
}
function setElapsed(ms,yesterday=false) {
  const row=fixture(`UPDATE focus_days f SET elapsed_ms=${ms}${yesterday?',local_day=local_day-1':''}
    FROM journeys j JOIN players p ON j.player_id=p.id WHERE f.id='${day.session_id}' AND f.journey_id=j.id
    AND j.id='${j.id}' AND p.id='${player_id}' AND p.handle='${ca.handle}' AND f.phase='confirm' RETURNING f.id;`);
  assert.equal(row,day.session_id);
}
setElapsed(1499000,true);
assert.equal((await a(root+'today')).session_id,day.session_id);
const partial=event('report');
day=await a(root+'events',partial);
assert.equal(day.receipt.seconds,1499);
assert.equal(day.receipt.hp,20);
const past=day;
day=await a(root+'today');
assert.notEqual(day.session_id,past.session_id);
assert.equal(day.hp,20);
assert.deepEqual(await a(root+'events',partial),past);
await send('start');
await send('finish');
setElapsed(1500000);
const clear=event('report');
const [r1,r2]=await Promise.all([a(root+'events',clear),a(root+'events',clear)]);
assert.deepEqual(r1,r2);
assert.ok(r1.receipt.returning);
assert.equal(r1.receipt.award,'晨鐘碎片');
assert.equal(r1.receipt.hp,24);
assert.equal(fixture("SELECT count(*) FROM first_clears WHERE journey_id='"+j.id+"'"),'1');
assert.deepEqual(await a(root+'today'),r1);
await a(root+'events',{...clear,event_id:randomUUID()},409);

// Move only the new fixture's completed days. Keep historical responses byte-for-byte.
let offset=2;
function advance() {
  offset*=3;
  const shifted=fixture(`UPDATE focus_days f SET local_day=local_day-${offset} FROM journeys j JOIN players p
    ON j.player_id=p.id WHERE f.journey_id=j.id AND j.id='${j.id}' AND p.id='${player_id}'
    AND p.handle='${ca.handle}' AND f.phase='report' RETURNING f.id;`);
  assert.ok(shifted.includes(day.session_id));
}
advance();
day=await a(root+'today');
assert.deepEqual([day.floor,day.seals,day.required_seals,day.enemy],[2,0,2,20]);
assert.deepEqual(await a(root+'events',clear),r1);
await a(root+'events',{...event('start'),floor:2},422);
await send('start');
await send('finish');
setElapsed(1500000,true);
assert.equal((await a(root+'today')).session_id,day.session_id);
const unlock=event('report');
const firstSeal=await a(root+'events',unlock);
assert.deepEqual([firstSeal.seals,firstSeal.enemy,firstSeal.receipt.award],[1,10,null]);
assert.equal(fixture("SELECT count(*) FROM first_clears WHERE journey_id='"+j.id+"'"),'1');
day=await a(root+'today');
assert.equal(day.seals,1);
await send('start');await send('finish');await send('unknown');
assert.equal(day.seals,1);
assert.deepEqual(await a(root+'today'),day);
advance();
day=await a(root+'today');
await send('start');await send('finish');setElapsed(1499000,true);await send('report');
assert.deepEqual([day.hp,day.seals,day.enemy],[20,1,10]);
day=await a(root+'today');
await send('start');await send('finish');setElapsed(1500000);
const finish=event('report');
const [left,right]=await Promise.all([a(root+'events',finish),a(root+'events',finish)]);
assert.deepEqual(left,right);
assert.deepEqual([left.receipt.award,left.receipt.returning,left.seals,left.enemy,left.hp,left.max_hp],
  ['守夜燈芯',true,2,0,26,26]);
await a(root+'events',{...finish,event_id:randomUUID()},409);
assert.deepEqual(await a(root+'events',unlock),firstSeal);
assert.equal(fixture("SELECT string_agg(artifact,',' ORDER BY floor) FROM first_clears WHERE journey_id='"+j.id+"'"),'晨鐘碎片,守夜燈芯');
advance();
const knight=await a(root+'today');
assert.deepEqual([knight.floor,knight.hp,knight.max_hp,knight.enemy,knight.seals],[3,26,26,30,0]);
assert.deepEqual(await a(root+'events',finish),left);
await b(root+'chapter',undefined,403);
await b(root+'chapter',{revision:0,equipped:1},403,true,'PATCH');
await guest(root+'chapter',undefined,401);
await a(root+'chapter',{revision:0,equipped:3},403,true,'PATCH');
await a(root+'chapter',{revision:0,reflection:'early'},403,true,'PATCH');
await a(root+'chapter',{revision:0,equipped:2},403,false,'PATCH');
const equip=()=>a(root+'chapter',{revision:0,equipped:2},200,true,'PATCH');
const [eq1,eq2]=await Promise.all([equip(),equip()]);
assert.deepEqual(eq1,eq2);
assert.deepEqual([eq1.equipped,eq1.revision,eq1.clears.length,eq1.medal],[2,1,2,null]);
await a(root+'chapter',{revision:0,equipped:1},409,true,'PATCH');
day=await a(root+'today');
await send('start');
await a(root+'chapter',{revision:1,equipped:1},200,true,'PATCH');
await send('pause');
assert.equal(day.equipped,2);
assert.equal((await a(root+'chapter')).equipped,1);
console.log('PASS chapter ownership, locked loot, early letter, concurrent equip, stale revision, frozen loadout');
console.log('PASS merchant next day, overnight, unknown, partial, two seals, unique reward and next floor');
await a('auth/logout',{});
assert.equal((await a('me')).member,null);
await a(root+'today',undefined,401);
const bj=await b('journeys',{...create,player_id:(await b('me')).member.id},201);
const other='journeys/'+bj.id+'/';
day=await b(other+'today');
for (const action of ['start','finish','unknown']) day=await b(other+'events',event(action));
assert.equal(day.receipt.result,'unknown');
assert.equal(day.receipt.hp,24);
assert.equal(day.receipt.seals,0);
await b('auth/logout',{});
console.log('PASS authentication, ownership, concurrency, cross-midnight, 1499/1500, server settlement, unique award, logout revocation');
