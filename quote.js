const starLevels=new Float32Array(32), $=s=>document.querySelector(s)
const [ref,token]=location.hash.slice(1).split('/')
const money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100)
async function call(choice){
 if(!ref||!token)throw Error()
 const res=await fetch('https://isthxtaj-booking.isthxtaj.workers.dev/quote',{
  method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
  body:JSON.stringify({ref,token,choice}),signal:AbortSignal.timeout(20000)})
 const data=await res.json()
 if(!res.ok||data.error)throw Error()
 return data
}
async function openQuote(){
 try{
 const q=await call()
 if(!Number.isInteger(q.cents)||q.cents<5000)throw Error()
 $('#loading').hidden=true
 $('article:nth-child(2)').hidden=false
 $('#title').textContent=q.artist+'’s project'
 $('.summary').textContent=[q.type,q.mix,q.songs&&q.songs+' song(s)',q.date,q.time&&q.time+' ET',q.hours].filter(Boolean).join(' · ')
 $('#message').textContent=q.note
 $('#all').textContent=$('#amount').textContent=money(q.cents)
 $('#partial').hidden=q.cents===5000
 $('#full').checked=q.cents===5000
 const pay=$('#checkout')
 function update(){
  const due=$('#full').checked?q.cents:5000
  $('#balance').textContent=money(q.cents-due)
  pay.textContent='Continue to Stripe · '+money(due)+' →'
 }
 $('#choices').onchange=update
 update();pay.disabled=false
 pay.onclick=async()=>{
   pay.disabled=true;$('#choices').inert=true;pay.textContent='Opening Stripe…'
   try{
     const {url}=await call($('#full').checked?'full':'deposit')
     if(new URL(url).origin!=='https://checkout.stripe.com')throw Error()
     location.assign(url)
   }catch{
     $('#hint').textContent='Checkout unavailable. If you already paid, please wait for your confirmation. Otherwise, contact AJ.'
     pay.disabled=false;$('#choices').inert=false;update()
   }
 }
 }catch{$('#loading').innerHTML='<h1>Quote unavailable</h1><p>This quote may be expired or already paid. <a href="mailto:isthxtaj@gmail.com" style="color:#ddbcff">Contact AJ</a> for help.</p>'}
}
openQuote()
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
