(async()=>{
  const session=new URLSearchParams(location.hash.slice(1)).get('session');
  if(!/^cs_live_[A-Za-z0-9]{15,200}$/.test(session||''))return;
  const start=Date.now();
  let checking=false,done=false;
  async function check(){
    if(checking||done||document.hidden)return;
    checking=true;
    try{
      const response=await fetch('https://isthxtaj-booking.isthxtaj.workers.dev/checkout-status',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session}),
        cache:'no-store',signal:AbortSignal.timeout(10000)
      });
      if(!response.ok)return;
      const result=await response.json();
      if(result.state!=='confirmed'||!result.body||!result.heading)return;
      document.querySelector('h1').textContent=result.heading;
      document.title=result.heading+' | isthxtaj?';
      document.querySelector('#message').textContent=result.body;
      document.querySelector('article svg').removeAttribute('hidden');
      done=true;
      clearInterval(timer);
    }catch{/* The confirmation email remains available if the check fails. */}
    finally{checking=false}
  }
  const timer=setInterval(()=>{
    if(Date.now()-start>300000)clearInterval(timer);
    else check();
  },15000);
  document.addEventListener('visibilitychange',check);
  await check();
})();
