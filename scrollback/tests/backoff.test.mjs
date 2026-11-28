import test from 'node:test';
import assert from 'node:assert/strict';
import {runQueue} from '../queue.mjs';
import {createFakeClock} from './helpers/fake-clock.mjs';
import {flush,createScanHarness} from './helpers/actual-scan.mjs';

const items=count=>Array.from({length:count},(_,id)=>({id:String(id)}));
async function drainClock(clock,promise) {
  let done=false,result,error;
  promise.then(value=>{result=value;done=true;},reason=>{error=reason;done=true;});
  for(let turn=0;!done && turn<1000;turn++) {
    await flush();if(!done && !clock.advanceNext()) await flush();
  }
  assert.equal(done,true,'Retry queue must settle under a bounded fake-clock run');
  if(error) throw error;return result;
}

test('429 retries automatically, and its Retry-After cooldown gates every worker',async()=>{
  const clock=createFakeClock(),calls=[],results=[],cooldowns=[],progress=[];
  const pending=[];
  const promise=runQueue(items(7),{
    concurrency:3,maxAttempts:4,now:clock.now,sleep:clock.sleep,
    work:(item,_signal,attempt)=>{
      const call={item,attempt,at:clock.now(),settled:false};calls.push(call);
      return new Promise((resolve,reject)=>{call.resolve=resolve;call.reject=reject;pending.push(call);});
    },
    onResult:(value,item)=>results.push({value,item}),
    onError:(error,_item,context)=>({retry:context.canRetry,cooldownMs:error.retryAfterMs,intervalMs:100,kind:'rate-limit'}),
    onCooldown:state=>cooldowns.push({...state}),onProgress:state=>progress.push({...state}),
  });
  await flush();assert.equal(calls.length,3);
  pending[0].settled=true;pending[0].reject(Object.assign(new Error('HTTP 429'),{rateLimited:true,retryAfterMs:2000}));
  await flush();
  for(const call of pending.slice(1,3)) {call.settled=true;call.resolve({status:'ready'});}
  await flush();assert.equal(calls.length,3);
  assert.equal(cooldowns[0].until,2000);
  assert.ok(progress.at(-1).completed<3,'Retried attempt does not count as a finished item');
  clock.advance(1999);await flush();assert.equal(calls.length,3,'No worker starts during cooldown');
  clock.advance(1);await flush();assert.ok(calls.length>3);
  let done=false;promise.then(()=>{done=true;});
  for(let turn=0;!done && turn<1000;turn++) {
    await flush();
    const call=pending.find(call=>!call.settled);
    if(call) {call.settled=true;call.resolve({status:'ready'});}else clock.advanceNext();
  }
  const summary=await promise;
  assert.equal(summary.completed,7);assert.equal(results.length,7);
  assert.equal(calls.filter(call=>call.item.id==='0').length,2);
  assert.ok(calls.slice(3).every(call=>call.at>=2000));
  const times=calls.slice(3).map(call=>call.at);
  assert.ok(times.slice(1).every((at,index)=>at-times[index]>=100),'Adaptive pacing applies across all workers');
});

test('five retries are bounded to six total attempts and one completed item',async()=>{
  const clock=createFakeClock(),attempts=[],errors=[],progress=[];
  const promise=runQueue(items(1),{
    concurrency:1,maxAttempts:6,now:clock.now,sleep:clock.sleep,
    work:async(_item,_signal,attempt)=>{attempts.push(attempt);throw new TypeError('Temporary network failure');},
    onError:(error,item,context)=>{errors.push({error,item,context});return {retry:true,cooldownMs:100,kind:'transport'};},
    onProgress:state=>progress.push({...state}),
  });
  const summary=await drainClock(clock,promise);
  assert.deepEqual(attempts,[1,2,3,4,5,6]);
  assert.equal(errors.at(-1).context.canRetry,false);
  assert.ok(errors.slice(0,-1).every(({context})=>context.canRetry));
  assert.equal(summary.completed,1);assert.equal(summary.started,1);
  assert.ok(progress.every(state=>state.completed<=1));
});

test('a final non-retried failure still cools down before the next video',async()=>{
  const clock=createFakeClock(),calls=[];
  const promise=runQueue(items(2),{
    concurrency:1,maxAttempts:1,now:clock.now,sleep:clock.sleep,
    work:async(item,_signal,attempt)=>{calls.push({id:item.id,attempt,at:clock.now()});if(item.id==='0') throw new Error('HTTP 429');return {status:'ready'};},
    onError:()=>({retry:false,cooldownMs:5000,kind:'rate-limit'}),
  });
  await flush();assert.equal(calls.length,1);
  clock.advance(4999);await flush();assert.equal(calls.length,1);
  clock.advance(1);await drainClock(clock,promise);
  assert.deepEqual(calls.map(call=>call.at),[0,5000]);
});

test('ordinary lookup misses neither retry nor delay unrelated videos',async()=>{
  const clock=createFakeClock(),calls=[],cooldowns=[];
  const promise=runQueue(items(15),{
    concurrency:4,maxAttempts:4,now:clock.now,sleep:clock.sleep,
    work:async(item,_signal,attempt)=>{calls.push({id:item.id,attempt});throw Object.assign(new Error('URL lookup missed'),{lookupMiss:true});},
    onError:error=>({retry:!error.lookupMiss}),onCooldown:state=>cooldowns.push(state),
  });
  const summary=await drainClock(clock,promise);
  assert.equal(calls.length,15);assert.ok(calls.every(call=>call.attempt===1));
  assert.equal(summary.completed,15);assert.equal(summary.paused,false);
  assert.equal(cooldowns.length,0);assert.equal(clock.history.length,0);assert.equal(clock.now(),0);
});

test('manual abort cancels cooldown waits/retries; immediate resume has no stale cooldown',async()=>{
  const clock=createFakeClock(),controller=new AbortController(),calls=[],results=[],progress=[];
  const promise=runQueue(items(8),{
    concurrency:2,maxAttempts:4,signal:controller.signal,now:clock.now,sleep:clock.sleep,
    work:async(item,_signal,attempt)=>{calls.push({id:item.id,attempt,at:clock.now()});throw Object.assign(new Error('Busy'),{rateLimited:true});},
    onError:()=>({retry:true,cooldownMs:30000,kind:'rate-limit'}),
    onResult:value=>results.push(value),onProgress:state=>progress.push(state),
  });
  await flush();assert.ok(clock.pending.size>0);
  const starts=calls.length,updates=progress.length;controller.abort();
  await promise;
  assert.equal(clock.pending.size,0,'Abort removes pending cooldown sleepers');
  clock.advance(60000);await flush();
  assert.equal(calls.length,starts);assert.equal(progress.length,updates);assert.equal(results.length,0);
  const resumed=[];
  await runQueue(items(1),{now:clock.now,sleep:clock.sleep,work:async(item)=>{resumed.push({id:item.id,at:clock.now()});return 'new run';}});
  assert.equal(resumed.length,1);assert.equal(resumed[0].at,60000);
});

test('actual app honors Retry-After globally, then completes the batch automatically',async()=>{
  const h=await createScanHarness({count:12}),run=h.start();await h.prime(run);
  assert.equal(h.queueSettings[0].startIntervalMs,1500,'Production calls are paced rather than burst-started');
  assert.equal(h.queueSettings[0].maxAttempts,4);
  const initial=[...h.calls],failureAt=h.clock.now();
  await h.reject(initial[0],Object.assign(new Error('HTTP 429'),{rateLimited:true,kind:'rate-limit',httpStatus:429,retryAfterMs:32000}));
  assert.equal(h.state().waitUntil,failureAt+32000);
  assert.equal(h.state().running,true,'One rate limit must not end the scan');
  for(const call of initial.slice(1)) await h.resolve(call);
  assert.equal(Object.values(h.state().records).filter(record=>record.status==='ready').length,3,'Active successful covers remain visible during cooldown');
  await h.advance(31999);assert.equal(h.calls.length,4);
  await h.advance(1);assert.ok(h.calls.length>4);
  await h.finish(run);
  const state=h.state();assert.equal(state.checked,12);assert.equal(h.calls.length,13);
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,12);
  assert.ok(h.calls.slice(4).every(call=>call.at>=failureAt+32000));
  assert.equal(h.intervals.size,0,'Completed scan clears its UI cooldown ticker');
});

test('actual app per-video lookup miss does not cool down or stop other videos',async()=>{
  const h=await createScanHarness({count:10}),run=h.start();await h.prime(run);
  const failed=h.calls[0];
  await h.reject(failed,Object.assign(new Error('Url parsing is failed! Please check url.'),{lookupMiss:true,kind:'lookup-miss'}));
  assert.equal(h.state().waitUntil,0);
  await h.finish(run);
  const state=h.state();assert.equal(state.checked,10);assert.equal(h.calls.length,10);
  assert.equal(h.calls.filter(call=>call.id===failed.id).length,1);
  assert.equal(state.records[failed.id].status,'retry');
  assert.ok(state.records[failed.id].nextRetryAt>h.clock.now());
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,9);
  assert.ok(Object.values(state.records).every(record=>record.status!=='unavailable'));
  assert.doesNotMatch(state.pauseReason,/busy|blocked|still failing/i);
});

test('actual app pause cancels waits; resume honors service cooldown and rejects stale updates',async()=>{
  const h=await createScanHarness({count:8}),old=h.start();await h.prime(old);
  const initial=[...h.calls];
  await h.reject(initial[0],Object.assign(new Error('HTTP 429'),{rateLimited:true,kind:'rate-limit',retryAfterMs:30000}));
  const serviceUntil=h.state().waitUntil;
  h.stop('Manual pause');assert.equal(h.clock.pending.size,0);assert.equal(h.intervals.size,0);
  const resumed=h.start();await flush();
  assert.equal(h.queueSettings.at(-1).notBefore,serviceUntil,'Resuming cannot bypass the service-requested cooldown');
  assert.equal(h.calls.length,4);
  const before=h.state();
  for(const call of initial.slice(1)) await h.resolve(call,{title:'STALE'});
  await h.finish(old);assert.deepEqual(h.state(),before);
  await h.advance(serviceUntil-h.clock.now()-1);assert.equal(h.calls.length,4);
  await h.advance(1);assert.ok(h.calls.length>4);
  await h.finish(resumed);
  const state=h.state();assert.equal(state.checked,8);
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,8);
  assert.ok(Object.values(state.records).every(record=>record.title!=='STALE'));
  assert.equal(h.intervals.size,0);
});

async function failEveryRequest(h,run) {
  for(let turn=0;!run.done && turn<1000;turn++) {
    await flush();
    const call=h.calls.find(call=>!call.settled && call.epoch===run.epoch);
    if(call) await h.reject(call,Object.assign(new TypeError('Temporary network failure'),{kind:'network'}));
    else h.clock.advanceNext();
  }
  assert.equal(run.done,true,'Persistent failure handling must terminate within bounded fake time');
  await run.promise;
}

test('actual app exhausts four attempts for one video without calling it unavailable',async()=>{
  const h=await createScanHarness({count:1}),run=h.start();await failEveryRequest(h,run);
  const state=h.state();assert.equal(h.calls.length,4);assert.equal(state.checked,1);
  assert.equal(Object.values(state.records)[0].status,'retry');
  assert.equal(state.running,false);assert.equal(h.intervals.size,0);
});

test('actual app persistent outage ends honestly after bounded automatic attempts',async()=>{
  const h=await createScanHarness({count:20}),run=h.start();await h.prime(run);await failEveryRequest(h,run);
  const state=h.state();assert.ok(h.calls.length>=8 && h.calls.length<=11);
  assert.equal(state.running,false);assert.match(state.pauseReason,/still failing.*repeated automatic attempts/i);
  assert.ok(Object.values(state.records).every(record=>record.status!=='unavailable'));
  assert.equal(h.clock.pending.size,0);assert.equal(h.intervals.size,0);
});

test('actual app recovers legacy retry records on Load without repeating lookup misses each batch',async()=>{
  const legacy='7000000000000000000',miss='7000000000000000001',waiting='7000000000000000002';
  const h=await createScanHarness({count:5,records:{
    [legacy]:{status:'retry',reason:'Earlier cover service error'},
    [miss]:{status:'retry',errorKind:'lookup-miss',nextRetryAt:0},
    [waiting]:{status:'retry',errorKind:'network',nextRetryAt:900000},
  }});
  const run=h.start();await h.finish(run);
  const state=h.state();assert.equal(state.planned,3);assert.equal(h.calls.length,3);
  assert.equal(state.records[legacy].status,'ready');
  assert.equal(state.records[legacy].errorKind,null);assert.equal(state.records[legacy].nextRetryAt,0);
  assert.equal(h.calls.filter(call=>call.id===miss || call.id===waiting).length,0);
  const next=h.start();await h.finish(next);
  assert.equal(h.calls.length,3,'Later normal batches do not repeatedly retry ambiguous lookup misses');
  const explicit=h.start(true);await h.finish(explicit);
  assert.equal(h.calls.length,5,'Retry failed remains an explicit way to check those videos again');
  assert.equal(h.state().records[miss].status,'ready');assert.equal(h.state().records[waiting].status,'ready');
});
