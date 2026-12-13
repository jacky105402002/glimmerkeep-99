// Uses only freshly generated accounts against the loopback Docker environment.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const base='http://127.0.0.1:3099/api/v1/';
function client(){
  let cookie='';
  return async (path, body, expected=200, method=body?'POST':'GET')=>{
    const response=await fetch(base+path,{method,redirect:'error',
      headers:{Cookie:cookie,'Content-Type':'application/json','X-Glimmerkeep':'member'},
      body:JSON.stringify(body)});
    if (expected) assert.equal(response.status,expected,path+' HTTP '+response.status);
    if (response.headers.has('set-cookie') && ['auth/register','auth/login'].includes(path))
      cookie=response.headers.get('set-cookie').split(';')[0];
    const result=await response.json();
    return expected ? result : response.status;
  };
}

const a=client(), b=client(), guest=client(), second=client();
const handle='cfg_'+randomUUID().slice(0,8), password=randomUUID(), updated=randomUUID(), final=randomUUID();
const register={handle,password,time_zone:'Etc/GMT-8'};
await a('auth/register',register,201);
await second('auth/login',{handle,password});
await b('auth/register',{...register,handle:'oth_'+randomUUID().slice(0,8)},201);
const {member}=await a('me');
const player_id=member.id;
assert.equal(member.time_zone,'Etc/GMT-8');
const create={request_id:randomUUID(),player_id,rule_id:'nine-member-preview-v1',goal:'第一頁'};
const j=await a('journeys',create,201);
const root='journeys/'+j.id+'/';
const today=await a(root+'today');
const action=(d,action)=>a(root+'events',{session_id:d.session_id,event_id:randomUUID(),source:'web',
  rule_id:d.rule_id,expected_revision:d.revision,action});
const started=await action(today,'start');
const paused=await action(started,'pause');
const goal={goal:'每天讀 25 分鐘',goal_revision:0};
await b(root+'goal',goal,403,'PATCH');
await guest(root+'goal',goal,401,'PATCH');
for (const text of ['  ','x'.repeat(81),'a\nb']) await a(root+'goal',{...goal,goal:text},422,'PATCH');
const [first,other]=await Promise.all([a(root+'goal',goal,null,'PATCH'),
  second(root+'goal',{...goal,goal:'畫一張圖'},null,'PATCH')]);
assert.deepEqual([first,other].sort(),[200,409]);
const changed=(await a('me')).journey;
assert.equal(changed.goal_revision,1);
const replay=await a(root+'goal',{...goal,goal:changed.goal},200,'PATCH');
assert.equal(replay.goal_revision,1);
assert.equal((await a('journeys',create,201)).id,j.id);
await a('journeys',{...create,goal:changed.goal},409);
assert.deepEqual(await second(root+'today'),paused);
const receipt=await action(await action(paused,'finish'),'unknown');
await a(root+'goal',{goal:'第三頁',goal_revision:1},200,'PATCH');
assert.deepEqual(await second(root+'today'),receipt);
console.log('PASS own goal, concurrent 409, retry, input bounds, session and report preservation');

const proof={player_id,current_password:password};
await guest('auth/recovery-code',proof,401);
await b('auth/recovery-code',proof,403);
await a('auth/recovery-code',{...proof,current_password:randomUUID()},403);
const issue=async current_password=>(await a('auth/recovery-code',{player_id,current_password})).code;
const reset=(code,new_password=final)=>({handle,code,new_password});
const original=await issue(password);
const rotated=await issue(password);
assert.ok(rotated!==original && /^[0-9A-F]{5}(-[0-9A-F]{5}){7}$/.test(rotated));
const me=await a('me');
assert.ok(me.recovery_expires_at && !JSON.stringify(me).includes(rotated));
await guest('auth/reset-password',reset(original),401);
await a('auth/change-password',{...proof,new_password:password},422);
await a('auth/change-password',{...proof,new_password:updated,current_password:randomUUID()},403);
await a('auth/change-password',{...proof,new_password:updated});
assert.equal((await a('me')).member,null);
assert.equal((await second('me')).member,null);
await guest('auth/reset-password',reset(rotated),401);
await guest('auth/login',{handle,password},401);
await a('auth/login',{handle,password:updated});
console.log('PASS current password required, code rotation, password change and old login revocation');

const expired=await issue(updated);
assert.match(player_id,/^[a-f0-9-]{36}$/);
const sql=`UPDATE recovery_codes r SET expires_at=now()-interval '1 day' FROM players p
  WHERE p.id=r.player_id AND p.id='${player_id}' AND p.handle='${handle}' RETURNING r.player_id;`;
const fixture=execFileSync('docker',['compose','exec','-T','db','psql','-X','-v','ON_ERROR_STOP=1',
  '-U','gk99','-d','gk99_local','-Atq'],{input:sql,encoding:'utf8'});
assert.equal(fixture.trim(),player_id);
await guest('auth/reset-password',reset(expired),401);
const code=await issue(updated);
const outcomes=await Promise.all([guest('auth/reset-password',reset(code),null),
  second('auth/reset-password',reset(code.toLowerCase().replaceAll('-','')),null)]);
assert.deepEqual(outcomes.sort(),[200,401]);
await guest('auth/reset-password',reset(code),401);
assert.equal((await a('me')).member,null);
await guest('auth/login',{handle,password:updated},401);
await guest('auth/login',{handle,password:final});
assert.equal((await guest('me')).journey.goal,'第三頁');
assert.deepEqual(await guest(root+'today'),receipt);
assert.equal((await guest('me')).recovery_expires_at,null);
await guest('auth/logout',{});
await b('auth/logout',{});
console.log('PASS expired and used code denied, one concurrent winner, new login, preserved goal and report');
