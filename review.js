const [ref,token]=location.hash.slice(1).split('/'),owner=!token;
const el=id=>document.getElementById(id),panel=el('panel'),statusBox=el('status');
let password='',busy=false,current;
function add(tag,text,cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;panel.append(n);return n}
function field(title,type,value=''){
 const l=add('label',title),i=document.createElement('input');i.type=type;i.value=value;l.append(i);return i
}
function button(label,fn,cls=''){const b=add('button',label,cls);b.onclick=fn}
async function run(action,values={}){
 if(busy)return;
 busy=true;statusBox.textContent='Working…';panel.inert=true;
 try{
  const response=await fetch('https://isthxtaj-booking.isthxtaj.workers.dev/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,ref,token,password,rev:current?.rev,...values})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Unable to load. Please try again.');
  current=data;render(data);statusBox.textContent=data.calendarMessage||(action==='calendar'?(data.calendarSaved?'Added to iCloud.':'Calendar sync still pending.') : action==='view'?'':'Response saved.');
 }catch(e){statusBox.textContent=e.message+' Reopen the email link to check the latest status.'}
 finally{busy=false;panel.inert=false}
}
function render(b){
 panel.replaceChildren();el('title').textContent=owner?b.artist+' · '+b.state:'Your booking · '+b.state;
 add('p',[b.type,b.date,b.time?b.time+' ET':'Deadline',b.hours].filter(Boolean).join('  ·  '));
 if(owner){add('p',b.email);let d=add('details','');const s=document.createElement('summary');s.textContent='Original request';d.append(s);const p=document.createElement('pre');p.textContent=b.details;d.append(p)}
 if(owner&&b.calendarEnabled){
   if(b.calendarPending){
     add('p','Booking confirmed. Calendar sync pending.');
     button('Retry calendar sync',()=>run('calendar'),'light');
   }else if(b.calendarSaved)add('p','Saved to isthxtaj? bookings');
   if(!b.calendarSaved)button('Check iCloud connection',()=>run('checkCalendar'),'light');
 }
 if(b.outbox){add('p','Email delivery pending.');if(owner)button('Retry email',()=>run('retry'));return}
 if(!owner){
  add('p','Estimated total $'+b.total+' · Minimum deposit $50');
  if(b.state==='Proposed'){
   add('p','Accept to receive a payment link by email. '+(b.total===50?'Your $50 payment covers the full booking.':'Pay a deposit of at least $50 or the full $'+b.total+' to secure your booking.')+'');
   button('Accept new date',()=>run('accept'));button('Ask for another time',()=>run('change'),'light');
  }else add('p',b.state==='Approved'?'Check your email for the payment link.':'Your request for a different time was sent to the studio.');
  return
 }
 if(b.state==='Approved'){
  add('p','Total $'+b.total+'. Verify payment in Stripe or your own records before confirming.');
  const paid=field('Amount received ($)','number');paid.min=50;paid.max=b.total;paid.step='.01';
  button('Confirm payment & email client',()=>{if(confirm('Confirm you received $'+paid.value+' and secure this booking?'))run('paid',{amount:+paid.value})});return
 }
 if(b.state==='Confirmed'){add('p',b.paid===b.total?'Paid in full · $'+b.total:'Paid $'+b.paid+' · Balance $'+(b.total-b.paid).toFixed(2));return}
 if(b.state==='Declined')return;
 const total=field('Your total ($)','number',b.total||'');total.min=50;total.step='.01';
 const note=b.privateQuotes?field('Private note for the client (optional)','text',b.note||''):null;
 if(note)note.maxLength=500;
 add('small','Check availability and pricing before sending. Clients can pay a minimum $50 deposit or the full amount.');
 if(b.state!=='Proposed'&&b.state!=='Change requested')button(b.privateQuotes?'Approve & send private quote':'Approve & send payment link',()=>{if(confirm('Approve the displayed date for $'+total.value+' and email the client?'))run('approve',{total:+total.value,note:note?.value})});
 add('h2','Offer another date');const date=field('New date','date'),time=b.time?field('Start time · New York','time'):null;
 if(time)time.step=1800;
 button('Send reschedule offer',()=>{if(confirm('Send this proposed date and price to the client?'))run('propose',{date:date.value,time:time?.value,total:+total.value,note:note?.value})},'light');
 button('Decline request',()=>{if(confirm('Decline this request and notify the client?'))run('deny')},'deny');
}
if(!ref)add('p','Open the private link in your booking email.');
else if(owner){
 const input=field('Studio password','password');
 const login=()=>{password=input.value;input.value='';run('view')};
 input.onkeydown=e=>{if(e.key==='Enter')login()};
 button('Open request',login)
}else run('view');
window.addEventListener('hashchange',()=>location.reload());
