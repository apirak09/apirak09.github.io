import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {runQueue} from '../../queue.mjs';
import {createFakeClock} from './fake-clock.mjs';

export const flush = async()=>{for(let step=0;step<30;step++) await Promise.resolve();};
export const fixtureVideos=count=>Array.from({length:count},(_,index)=>({id:String(7000000000000000000n+BigInt(index))}));

/** Execute the real app scan/stopScan and real queue with synthetic boundaries. */
export async function createScanHarness({count=120,batch='300',concurrency='4',records={},deferImages=false,imageResult=()=>true,queueOptions={}}={}) {
  const source=await readFile(new URL('../../app.mjs',import.meta.url),'utf8');
  const start=source.indexOf('function stopScan('),end=source.indexOf('\nfunction setCollection(',start);
  assert.ok(start>=0 && end>start,'The real app scan/stopScan functions must be extractable');
  const controls={batchSizeSelect:{value:batch},concurrencySelect:{value:concurrency}};
  const videos=fixtureVideos(count);
  const clock=createFakeClock();
  const intervals=new Map();let nextInterval=1;
  const h={calls:[],images:[],renders:0,scheduledRenders:0,persists:0,inFlight:0,maxInFlight:0,announcements:[],clock,queueSettings:[],intervals};
  const ControlledDate=class extends Date {static now(){return clock.now();}};
  const context=vm.createContext({
    AbortController,DOMException,Date:ControlledDate,navigator:{onLine:true},
    runQueue:(items,options)=>{
      h.queueSettings.push({concurrency:options.concurrency,startIntervalMs:options.startIntervalMs,maxAttempts:options.maxAttempts,notBefore:options.notBefore});
      return runQueue(items,{...options,now:clock.now,sleep:clock.sleep,...queueOptions});
    },
    setInterval:callback=>{const id=nextInterval++;intervals.set(id,callback);return id;},
    clearInterval:id=>intervals.delete(id),
    running:false,controller:null,epoch:0,checked:0,planned:0,activeLoads:0,pauseReason:'',
    waitUntil:0,waitReason:'',cooldownTimer:null,serviceIntervalMs:1500,
    scanPromise:Promise.resolve(),records:{...records},cardCache:new Map(),
    $:id=>{assert.ok(controls[id],`Unexpected DOM control ${id}`);return controls[id];},
    scopeVideos:()=>videos,
    render:()=>h.renders++,scheduleRender:()=>h.scheduledRenders++,persist:()=>h.persists++,
    announce:message=>h.announcements.push(message),
    resolveVideo:(id,{signal})=>{
      const call={id,signal,epoch:context.epoch,at:clock.now(),settled:false};
      h.calls.push(call);h.inFlight++;h.maxInFlight=Math.max(h.maxInFlight,h.inFlight);
      return new Promise((resolve,reject)=>{call.resolve=resolve;call.reject=reject;}).finally(()=>h.inFlight--);
    },
    checkImage:(cover,{signal})=>{
      const call={cover,signal,epoch:context.epoch,settled:false};h.images.push(call);
      if(!deferImages) {call.settled=true;return Promise.resolve(imageResult(cover));}
      return new Promise((resolve,reject)=>{call.resolve=resolve;call.reject=reject;});
    },
  });
  context.recordFor=id=>context.records[id]||{status:'pending'};
  const limits=source.match(/^const (?:batchLimit|parallelLimit) = [^\n]+/gm);
  assert.equal(limits?.length,2,'Use the actual app control limit functions');
  vm.runInContext(limits.join('\n')+'\n'+source.slice(start,end)+'\nglobalThis.scan=scan;globalThis.stopScan=stopScan;',context);
  h.start=(retry=false)=>{
    const run={promise:context.scan(retry),epoch:context.epoch,done:false};
    run.promise.then(()=>{run.done=true;});return run;
  };
  h.stop=message=>context.stopScan(message);
  h.state=()=>({checked:context.checked,planned:context.planned,running:context.running,activeLoads:context.activeLoads,pauseReason:context.pauseReason,epoch:context.epoch,waitUntil:context.waitUntil,waitReason:context.waitReason,records:JSON.parse(JSON.stringify(context.records))});
  h.advance=async ms=>{clock.advance(ms);await flush();};
  h.prime=async(run,target=Number(concurrency))=>{
    for(let turn=0;h.calls.filter(call=>call.epoch===run.epoch).length<target && turn<100;turn++) {
      await flush();clock.advanceNext();
    }
    await flush();
  };
  h.resolve=async(call,info={})=>{
    assert.equal(call.settled,false,'Synthetic request settles once');call.settled=true;
    call.resolve({status:'resolved',cover:`https://p16.tiktokcdn.com/${call.id}.jpg`,title:`Synthetic ${call.id}`,...info});await flush();
  };
  h.reject=async(call,error)=>{assert.equal(call.settled,false);call.settled=true;call.reject(error);await flush();};
  h.resolveImage=async(call,loaded=true)=>{assert.equal(call.settled,false);call.settled=true;call.resolve(loaded);await flush();};
  h.finish=async run=>{
    for(let turn=0;!run.done && turn<10000;turn++) {
      const request=h.calls.find(call=>!call.settled && call.epoch===run.epoch);
      const image=h.images.find(call=>!call.settled && call.epoch===run.epoch);
      const outstanding=h.calls.filter(call=>!call.settled && call.epoch===run.epoch).length+h.images.filter(call=>!call.settled && call.epoch===run.epoch).length;
      if(run.epoch===context.epoch && outstanding<Number(concurrency) && clock.advanceNext()) await flush();
      else if(request) await h.resolve(request);else if(image) await h.resolveImage(image);else await flush();
    }
    assert.equal(run.done,true,'Actual scan settles within bounded microtasks');return run.promise;
  };
  return h;
}
