const $=s=>document.querySelector(s)
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false)}})
let n=0
document.querySelectorAll('.controls button').forEach(b=>b.onclick=()=>{
 n=(n+Number(b.value)+4)%4
 $('.photo img').src=n+'.jpg'
 $('.controls span').textContent='0'+(n+1)+' / 04'
})
const form=$('form')
if(form){
 const sel=$('select'),q=Number(new URLSearchParams(location.search).get('s'))
 if(Number.isInteger(q)&&q>=0&&q<sel.options.length)sel.selectedIndex=q
 const out=$('output'),wa=$('#wa')
 function update(){
 out.textContent=['السلام عليكم، أرغب في الاستفسار لدى '+form.dataset.brand,...Array.from(form.querySelectorAll('input,select,textarea')).filter(e=>e.value.trim()&&(e.type!=='checkbox'||e.checked)).map(e=>e.name+' — '+e.value.trim())].join('\n')
 if(wa)wa.href='https://wa.me/'+form.dataset.phone+'?text='+encodeURIComponent(out.textContent)
 $('#copy').textContent='نسخ الطلب'
 }
 form.oninput=update
 form.onsubmit=e=>e.preventDefault()
 update()
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(out.textContent);$('#copy').textContent='تم النسخ'}catch{getSelection().selectAllChildren(out);$('#copy').textContent='حدّدنا النص للنسخ اليدوي'}}
}
if(form){
 const date=$('input[type=date]')
 date.min=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
 document.querySelectorAll('#wa,#copy,.review .btn').forEach(el=>el.addEventListener('click',e=>{if(!form.reportValidity()){e.preventDefault();e.stopImmediatePropagation()}},true))
}
if(form){
 const resetExtras=()=>document.querySelectorAll('.extra input').forEach(e=>{
  e.disabled=e.value===$('select').value
  if(e.disabled)e.checked=false
 })
 resetExtras()
 form.addEventListener('input',resetExtras,true)
}
