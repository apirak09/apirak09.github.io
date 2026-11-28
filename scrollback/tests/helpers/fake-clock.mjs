/** Controllable clock for retry/cooldown tests. Never waits in real time. */
export function createFakeClock(initial=0) {
  let current=initial;
  const pending=new Set(),history=[];
  const now=()=>current;
  function sleep(ms,signal) {
    const duration=Math.max(0,Number(ms)||0);
    if(signal?.aborted) return Promise.reject(new DOMException('Aborted','AbortError'));
    if(!duration) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const waiter={due:current+duration,duration,resolve,reject,signal,aborted:false};
      const abort=()=>{waiter.aborted=true;pending.delete(waiter);signal?.removeEventListener('abort',abort);reject(new DOMException('Aborted','AbortError'));};
      waiter.finish=()=>{pending.delete(waiter);signal?.removeEventListener('abort',abort);resolve();};
      history.push(waiter);pending.add(waiter);signal?.addEventListener('abort',abort,{once:true});
    });
  }
  function advance(ms) {
    if(ms<0) throw new Error('A fake clock cannot move backward');
    current+=ms;
    for(const waiter of [...pending]) if(waiter.due<=current) waiter.finish();
  }
  function advanceNext() {
    if(!pending.size) return false;
    advance(Math.max(0,Math.min(...[...pending].map(waiter=>waiter.due))-current));
    return true;
  }
  return {now,sleep,advance,advanceNext,pending,history};
}
