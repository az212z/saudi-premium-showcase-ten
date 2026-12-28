'use strict';
const $=q=>document.querySelector(q),services=shop.services, key='salon-v2/'+shop.slug, storageKey=key+'/last', statuses=['بانتظار التأكيد','مؤكد','مكتمل','ملغى'], defaultState=()=>({rev:0,from:shop.slug==="lily-oasis"?14:10,to:shop.slug==="lily-oasis"?22:21,off:[],dur:services.map(s=>s[2]),items:[]})
let db=defaultState(),place=0,service=0,choice='',moveId='',filter='all',photo=0,busy=false,timer,last='',success='',loaded=false
function now(){return new Date(Date.now()+10800000)}
function day(n=0){return new Date(now().getTime()+86400000*n).toISOString().slice(0,10)}
const holiday=d=>shop.slug==="lily-oasis"&&new Date(d+"T12:00:00Z").getUTCDay()===1,first=()=>day(holiday(day(1))?2:1)
let date=first(),view=date
const pretty=d=>new Date(d+'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}), clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const toast=t=>{clearTimeout(timer);$('#notice').textContent=t;$('#notice').hidden=false;timer=setTimeout(()=>$('#notice').hidden=true,4300)}
async function read(){
 let raw
 if(shop.cloud){let r=await fetch('calendar',{cache:'no-store'});if(!r.ok)throw Error();raw=await r.json()}
 else raw=JSON.parse(localStorage.getItem(key)||'null')
 db=raw||defaultState()
 loaded=true
}
const todayMinutes=()=>now().getUTCHours()*60+now().getUTCMinutes()
function available(d,s,m,ignore=''){
 let end=m+db.dur[s]
 return d>=day()&&d<=day(60)&&!holiday(d)&&!db.off.includes(d)&&m>=db.from*60&&end<=db.to*60&&(d!==day()||m>todayMinutes())&&!db.items.some(x=>x.id!==ignore&&x.d===d&&x.status!==3&&x.m<end&&m<x.m+x.len)
}
async function save(change){
 if(busy||!loaded)return
 busy=true
 try{
  let next=structuredClone(db);let result=change(next)
  if(result===false){toast('الوقت غير متاح، اختاري موعدًا آخر');return false}
  next.rev++
  if(shop.cloud){
   let r=await fetch('calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)})
   if(r.status===409){await read();render();toast('تغيّر الجدول. راجعي آخر المواعيد وحاولي مجددًا.');return false}
   if(!r.ok)throw Error()
  }else{
   if((JSON.parse(localStorage.getItem(key)||'null')?.rev||0)!==db.rev){await read();render();toast('تغيّر الجدول، اختاري من جديد');return false}
   localStorage.setItem(key,JSON.stringify(next))
  }
  db=next;return true
 }catch{toast('تعذّر الحفظ. تحققي من الاتصال ومساحة المتصفح ثم أعيدي المحاولة.');return false}finally{busy=false}
}
const btn=(act,label,val='',cl='chip',disabled=false)=>`<button class="${cl}" data-act="${act}" data-val="${val}" ${disabled?'disabled':''}>${label}</button>`
const dateBox=(id,v,min=day(),max=day(60))=>`<input aria-label="التاريخ" id="${id}" type="date" value="${v}" min="${min}" max="${max}">`
function card(x,admin){
 let tools=''
 if(x.status<2)tools=(admin&&x.status===0?btn('confirm','تأكيد',x.id,'act'):'')+(admin&&x.status===1?btn('finish','إتمام',x.id):'')+btn('move','تعديل الموعد',x.id)+btn('cancel','إلغاء الموعد',x.id,'chip danger')
 return `<div class="entry"><div class="between"><strong dir="ltr">${clock(x.m)} – ${clock(x.m+x.len)}</strong><span class="status">${statuses[x.status]}</span></div><h3>${services[x.s][0]}</h3><span class="meta">${shop.places[x.place]} · ${pretty(x.d)} · رقم الطلب <bdi>${x.id}</bdi></span><div class="row">${tools}</div></div>`
}
function booking(){
 let recent=db.items.find(x=>x.id===last)
 if(success&&recent){$('#book').innerHTML=`<div class="panel"><div class="eyebrow">تجربة الحجز</div><h1>${success}</h1>${card(recent,false)}<p>تم تسجيل الطلب التجريبي. جرّبي إدارة الموعد من لوحة الإدارة. لم يُرسل طلب إلى المكان.</p><div class="row"><a href="#desk" class="btn">فتح لوحة الإدارة</a>${btn('again','طلب جديد')}</div></div>`;return}
 if(shop.slug==='basma-roses')place=service>=2?1:0
 let times=[],offset=Math.max(0,Math.min(54,Math.floor((Date.parse(date)-Date.parse(day()))/86400000/7)*7))
 for(let m=db.from*60;m<db.to*60;m+=30)if(available(date,service,m,moveId))times.push(m)
 if(!times.includes(Number(choice)))choice=''
 let calendar=Array.from({length:7},(_,i)=>{let d=day(offset+i);return btn('day',pretty(d).split(' ')[0]+'<b>'+Number(d.slice(-2))+'</b>',d,'chip '+(d===date?'active':''),holiday(d)||db.off.includes(d))}).join('')
 $('#book').innerHTML=`<div class="between"><h1>${moveId?'تعديل الموعد':'اختاري موعدك'}</h1><a class="underline" href="#home">العودة للرئيسية</a></div><div class="booking"><div class="panel"><h3>١　الخدمة</h3><div class="chips">${services.map(([n],i)=>btn('service',n,i,'chip '+(service===i?'active':''))).join('')}</div><p class="meta">${services[service][1]}</p><h3>مكان الخدمة</h3><div class="chips">${shop.places.map((s,i)=>btn("place",s,i,"chip "+(place===i?"active":""),shop.slug==='basma-roses'&&place!==i)).join("")}</div><div class="between"><h3>٢　اليوم</h3>${dateBox('pick',date)}</div><div class="days">${calendar}</div><p class="meta">${pretty(date)} · بتوقيت السعودية</p><h3>٣　الأوقات المتاحة</h3><div class="times">${times.map(m=>btn('time',clock(m),m,'chip '+(choice===String(m)?'active':''))).join('')||'لا توجد أوقات متاحة. جرّبي يومًا آخر.'}</div></div>
 <div class="panel summary"><div class="eyebrow">${shop.name}</div><h2>تفاصيل الموعد</h2><h3>${services[service][0]}</h3><p>${shop.places[place]} · ${pretty(date)}<br>${choice?'<bdi>'+clock(+choice)+' – '+clock(+choice+db.dur[service])+'</bdi>':'لم تختاري وقتًا بعد'} · ${db.dur[service]} دقيقة</p><div class="row">${btn('reserve',moveId?'حفظ تعديل الموعد':'تسجيل طلب تجريبي','','act',!choice)}${moveId?btn('exit','تراجع'):''}</div><p class="meta">الأوقات والمدد للتجربة فقط. لا تُرسل بيانات إلى الصالون.</p>${recent&&!moveId?'<h3>آخر طلب</h3>'+card(recent,false):''}</div></div>`
}
function desk(){
 let items=db.items.filter(x=>x.d===view).sort((a,b)=>a.m-b.m)
 let shown=items.filter(x=>filter==='all'||String(x.status)===filter)
 let closed=holiday(view)||db.off.includes(view)
 $('#desk').innerHTML=`<div class="between"><div><div class="eyebrow">${shop.name}</div><h1>إدارة المواعيد</h1></div><div class="row"><a href="#home" class="underline">الموقع</a>${btn('new','+ موعد يدوي','','act')}</div></div>
 <div class="between"><h3>${pretty(view)}</h3><div class="row">${btn('today','اليوم')}${dateBox('view',view,'2025-01-01')}${btn('refresh','تحديث')}</div></div>
 <div class="metrics">${statuses.map((label,i)=>'<div><strong>'+items.filter(x=>x.status===i).length+'</strong>'+label+'</div>').join('')}</div>
 <div class="panel"><div class="between"><div class="row">${['الكل',...statuses].map((n,i)=>{let v=i?String(i-1):'all';return btn('filter',n,v,'chip '+(v===filter?'active':''))}).join('')}</div>${view>=day()&&!holiday(view)?btn('close',closed?'إعادة فتح اليوم':'إيقاف حجوزات اليوم المحدد'):''}</div><p class="meta">${closed?'الحجز مغلق لهذا التاريخ. تبقى الطلبات السابقة حتى تعديلها.':'تقويم واحد · لا تتداخل المواعيد · التوقيت السعودي'}</p>${shown.map(x=>card(x,true)).join('')||'<p>لا توجد مواعيد بهذا الاختيار.</p>'+btn('new','إضافة موعد')}</div>
 <details class="settings panel"><summary>ساعات العمل ومدة الخدمات</summary><p>التعديلات للمواعيد الجديدة فقط. المدد بالدقائق.</p><div class="row"><label>الفتح<input type="number" min="0" max="23" id="start" value="${db.from}"></label><label>الإغلاق<input type="number" min="1" max="24" id="end" value="${db.to}"></label></div><div class="row">${services.map(([s],i)=>'<label>'+s+'<input class="duration" type="number" min="15" step="5" max="480" value="'+db.dur[i]+'"></label>').join('')}</div><p>${btn('settings','حفظ الإعدادات','','act')}</p></details>
 <section class="panel"><h3>المواعيد القادمة</h3><div class="chips">${[...new Set(db.items.filter(x=>x.status<2&&x.d>=day()).map(x=>x.d))].sort().map(d=>btn('jump',pretty(d),d)).join('')||'لا توجد طلبات قادمة'}</div></section>${shop.cloud?'':btn('reset','مسح بيانات التجربة من هذا المتصفح','','chip danger')}`
}
function render(){
 let page=location.hash.slice(1);if(!['book','desk'].includes(page))page='home'
 document.querySelectorAll('main').forEach(m=>m.hidden=m.id!==page)
 if(page==='book')booking()
 if(page==='desk')desk()
 if(page==='home'&&['#services','#visit'].includes(location.hash))$(location.hash).scrollIntoView()
}
function go(hash){if(location.hash==='#'+hash)render();else location.hash=hash;window.scrollTo(0,0)}
window.onhashchange=()=>{if(location.hash!=='#book'){moveId='';success='';choice=''}render();if(!['#services','#visit'].includes(location.hash))window.scrollTo(0,0)}
document.addEventListener('change',e=>{
 if(!['pick','view'].includes(e.target.id))return
 if(!e.target.value||!e.target.checkValidity()){toast('اختاري تاريخًا ضمن النطاق المتاح');render();return}
 if(e.target.id==='pick'){date=e.target.value;choice=''}else{view=e.target.value;filter='all'}render()
})
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-act]');if(!b||busy)return
 let {act,val}=b.dataset,x=db.items.find(x=>x.id===val)
 if(act==='select'||act==='new'||act==='again'){service=act==='select'?+val:0;date=act==='new'&&view>=day()?view:first();success=choice=moveId='';go('book');return}
 if(act==='service'){service=+val;choice=''}
 if(act==='place')place=+val
 if(act==='day'){date=val;choice=''}
 if(act==='time')choice=val
 if(act==='filter')filter=val
 if(act==='jump'||act==='today'){view=val||day();filter='all';scrollTo(0,0)}
 if(act==='refresh'){try{await read();toast('تم تحديث الجدول')}catch{toast('تعذّر الاتصال')}}
 if(act==='exit'){moveId=choice='';go('desk');return}
 if(act==='move'&&x){moveId=x.id;service=x.s;place=x.place;date=x.d<day()?day():x.d;choice='';success='';go('book');return}
 if(act==='reserve'&&choice){
 let item={place,id:moveId||crypto.randomUUID().slice(0,8).toUpperCase(),d:date,m:+choice,s:service,len:db.dur[service],status:0}
 if(!await save(n=>{if(!available(date,service,+choice,moveId))return false;if(moveId)n.items=n.items.filter(x=>x.id!==moveId);n.items.push(item)}))return
 last=item.id;view=date;filter='all';success=moveId?'تم تعديل الطلب':'تم تسجيل الطلب';moveId=choice='';window.scrollTo(0,0)
 }
 if(['confirm','finish','cancel'].includes(act)&&x){
 if(act==='cancel'&&!confirm('إلغاء الموعد وإتاحة الوقت مجددًا؟'))return
 if(await save(n=>{n.items.find(y=>y.id===val).status={confirm:1,finish:2,cancel:3}[act]})){toast('تم تحديث الموعد');if(act==='cancel'&&location.hash==='#book')success='تم إلغاء الموعد';filter='all'}
 }
 if(act==='close'){if(await save(n=>{n.off=n.off.includes(view)?n.off.filter(d=>d!==view):[...n.off,view]}))toast('تم تحديث التوفر')}
 if(act==='settings'){
 let from=$('#start').valueAsNumber,to=$('#end').valueAsNumber,dur=[...document.querySelectorAll('.duration')].map(i=>i.valueAsNumber)
 if(![from,to,...dur].every(Number.isInteger)||[...document.querySelectorAll('.settings input')].some(i=>!i.checkValidity())||to<=from||dur.some(m=>m>(to-from)*60))return toast('راجعي ساعات العمل ومدد الخدمات')
 if(await save(n=>Object.assign(n,{from,to,dur})))toast('تم حفظ الإعدادات')
 }
 if(act==='reset'&&!shop.cloud&&confirm('مسح جميع مواعيد التجربة لهذا المكان من هذا المتصفح؟')){localStorage.removeItem(key);db=defaultState();last='';filter='all'}
 render()
})
$('#menu').innerHTML=services.map(([s,p],i)=>`<div class="service"><div class="between"><strong>${s}</strong><button data-act="select" data-val="${i}" aria-label="اختيار ${s}">↙</button></div><p>${p}</p></div>`).join('')
for(let [q,dir] of [['#prev',-1],['#next',1]])$(q).onclick=()=>{photo=(photo+dir+4)%4;$('.visual img').src=photo+'.jpg';$('#count').textContent='0'+(photo+1)+' / 04'}
window.addEventListener('storage',e=>{if(!shop.cloud&&e.key===key)read().then(render)})
read().then(render).catch(()=>{render();toast('تعذّرت قراءة الجدول، أعيدي تحميل الصفحة قبل الحجز')})

