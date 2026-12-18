'use strict'
const $ = s => document.querySelector(s)
const all = s => Array.from(document.querySelectorAll(s))
const events = [1797915629281,1798333229281,1798736429281]
const live = location.hostname === 'giftsplosionitems.com'
function track(action, result) {
 if (!live) return
 const w = /** @type {any} */ (window)
 w.plausible ||= function(){(w.plausible.q ||= []).push(arguments)}
 w.plausible('PWA '+action,result?{props:{result}}:{})
}
for (const dialog of all('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   const b=dialog.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
 })
}
function install(){
 let pending, installed=matchMedia('(display-mode: standalone)').matches||Reflect.get(navigator,'standalone')
 const dialog=$('#install-help'),native=$('#native'),message=$('#install-message')
 if(installed){
   track('Page View')
   try{if(!sessionStorage.getItem('gi-visit')){sessionStorage.setItem('gi-visit','1');track('Session')}}catch{}
 }
 function refresh(){
  native.hidden=!pending||installed
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  message.textContent=installed?'Already installed. Your checklist stays on this device.':pending?'Add the guide to your device for quick access. The game still opens on Roblox.':ios?'In Safari, tap Share, then Add to Home Screen and Add.':'Choose Install or Add to Home Screen in the browser menu if available. On a computer, press Ctrl+D or ⌘D to bookmark this page.'
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;track('Install Available');refresh()})
 window.addEventListener('appinstalled',()=>{installed=true; pending=null;refresh();track('Installed')})
 $('#install').onclick=()=>{
  refresh();$('#copy-result').textContent='';$('#fallback').hidden=true
  dialog.showModal();track('Install Help')
 }
 native.onclick=async()=>{
  if(!pending)return
  const p=pending;pending=null;track('Install Click')
  try{await p.prompt();const r=await p.userChoice;track('Install Result',r.outcome)}
  catch{track('Install Result','unavailable')}
  refresh()
 }
 $('#copy').onclick=async()=>{
  const link=$('#fallback')
  try{await navigator.clipboard.writeText(link.value);link.hidden=true;$('#copy-result').textContent='Site link copied.';track('Link Copied')}
  catch{link.hidden=false;link.select();$('#copy-result').textContent='Select and copy the link below.'}
 }
 if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>track('Service Worker Error'))
}
install()
const memory = new Map()
function failSave(){
 for (const el of all('[data-error]')) el.textContent='Browser storage is unavailable. Changes last only while this page is open.'
}
function read(key){
 try{if(!memory.has(key))memory.set(key,localStorage.getItem('gi26:'+key))}catch{failSave()}
 return Number(memory.get(key))||0
}
function save(key,state){
 memory.set(key,state)
 try{localStorage.setItem('gi26:'+key,String(state))}catch{failSave()}
}
function showTime(ms){
 if(ms<=0)return ms>-900000?'Scheduled now':'Past event'
 const secs=Math.floor(ms/1000)
 return [Math.floor(secs/86400)+'d',Math.floor(secs/3600)%24+'h',Math.floor(secs/60)%60+'m',secs%60+'s'].join(' ')
}
function clocks(){
 const now=Date.now(), next=events.find(t=>t+900000>now)
 const topClock=$('[data-clock]')
 if(topClock){
   topClock.textContent=next?showTime(next-now):'View past dates'
   if(!next)topClock.previousSibling.textContent='Event schedule'
 }
 for(const row of all('[data-time]'))row.querySelector('.timer').textContent=showTime(Date.parse(row.dataset.time)-now)
}
if($('[data-clock], [data-time]')){clocks();setInterval(clocks,1000)}
function schedule(){
 const zone=$('#zone')
 function display(){
   const timeZone=zone.value||Intl.DateTimeFormat().resolvedOptions().timeZone
   // Some privacy modes ignore the explicit time zone in Intl. The build supplies all listed conversions.
   const preset=all('#zone option').find(o=>o.value===timeZone)?.dataset.local?.split('|')
   const fmt=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
   all('[data-time] time').forEach((t,i)=>{t.textContent=preset?.[i]||fmt.format(new Date(t.dateTime))})
   $('#zone-label').textContent='Times in '+timeZone.replaceAll('_',' ')+'. Select a title to view the official event.'
 }
 zone.onchange=display;display()
 const now=new Date()
 let day=now.getFullYear()===2026&&now.getMonth()===11?Math.max(17,now.getDate()):17
 const get=d=>read('day-'+d)&3
 function log(){
   let completed=0
   for (const b of all('[data-day]')){
     const n=Number(b.dataset.day),state=get(n)
     completed+=Number(state===3)
     b.dataset.state=String(state)
     b.setAttribute('aria-pressed',String(day===n))
     b.setAttribute('aria-label','December '+n+', '+['no checks','sent','taken','complete'][state])
   }
   $('#log-count').textContent=completed+' / 15 complete'
   $('#chosen').textContent='December '+day
   for(const b of all('[data-bit]')) b.setAttribute('aria-pressed',String(Boolean(get(day)&Number(b.dataset.bit))))
 }
 for(const b of all('[data-day]')) b.onclick=()=>{day=Number(b.dataset.day); log()}
 for(const b of all('[data-bit]')) b.onclick=()=>{save('day-'+day,get(day)^Number(b.dataset.bit));log()}
 log()
 return log
}
for(const b of all('[data-help]'))b.onclick=()=>{
 for(const btn of all('[data-help]'))btn.setAttribute('aria-pressed',String(btn===b))
 for(const a of all('[data-answer]'))a.hidden=b.dataset.help!==a.dataset.answer
}
for(const a of all('[data-answer]'))a.hidden=a.dataset.answer!=='0'
function gallery(){
 const cards=all('.reward'),query=$('#query'),status=$('#status'),dialog=$('#item-dialog'),message=$('#message')
 const compact=matchMedia('(max-width: 380px)')
 function placeholder(){query.placeholder=compact.matches?'Item or game':'Search items or games...'}
 placeholder()
 compact.addEventListener?.('change',placeholder)
 const qty=10
 let page=0,kind='all',current
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'')
 const state=c=>[1,2].includes(read(c.dataset.id))?read(c.dataset.id):0
 function render(){
  let total=0
  const words=query.value.trim().split(/\s+/).map(normalize)
  const matches=cards.filter(c=>{
   const val=state(c),done=val===2
   total+=Number(done)
   const mark=c.querySelector('.collect')
   mark.setAttribute('aria-pressed',String(done))
   mark.title=done?'Undo collection':'Mark collected'
   mark.setAttribute('aria-label',mark.title+' · '+c.querySelector('h3').textContent)
   c.querySelector('.marked').hidden=val!==1
   const statusOk=status.value==='any'||(status.value==='missing'? !done:status.value===String(val))
   return (kind==='all'||kind===c.dataset.kind)&&statusOk&&words.every(w=>normalize(c.dataset.search).includes(w))
  })
  $('#total').textContent=total+' / '+cards.length
  $('progress').value=total
  $('#count').textContent=matches.length
  $('#empty').hidden=matches.length>0
  $('#mine').hidden=status.value!=='2'
  for(const a of all('header nav a')) {
   if(a.getAttribute('href')===(status.value==='2'?'/#collection':'/'))a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
  }
  for(const b of all('button[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
  const last=Math.ceil(matches.length/qty)-1
  page=Math.min(Math.max(0,last),Math.max(0,page))
  const visible=matches.slice(page*qty,(page+1)*qty)
  for(const c of cards)c.hidden=!visible.includes(c)
  $('#pages').hidden=last<1
  $('#pages span').textContent=`Page ${page+1} of ${last+1}`
  $('[data-delta="-1"]').disabled=!page
  $('[data-delta="1"]').disabled=page>=last
  message.textContent=matches.length+' matching items, '+total+' collected.'
 }
 const scroll=()=>$('#gallery').scrollIntoView()
 function filter(){
  if(location.hash)history.replaceState(null,'',location.pathname)
  page=0;render()
 }
 function reset(){kind='all';query.value='';status.value='any';filter()}
 function locationFilter(){
   const hash=location.hash.slice(1)
   const i=cards.findIndex(c=>c.id===hash)
   if(!['gallery','collection','lampshades'].includes(hash)&&i<0)return
   status.value=hash==='collection'?'2':'any';kind=hash==='lampshades'?'Lampshade':'all'
   page=0;query.value=i>=0?cards[i].querySelector('h3').textContent:''
   render();requestAnimationFrame(scroll)
 }
 query.oninput=filter;status.onchange=filter
 for(const b of all('button[data-kind]')) b.onclick=()=>{kind=b.dataset.kind;filter()}
 for(const b of all('.reset'))b.onclick=()=>{reset();query.focus()}
 for(const b of all('[data-delta]'))b.onclick=()=>{page+=Number(b.dataset.delta);render();scroll()}
 $('[data-lamps]').onclick=e=>{e.preventDefault();reset();kind='Lampshade';render();scroll()}
 for(const a of all('a[href="/#collection"],a[href="#collection"]')) a.onclick=e=>{e.preventDefault();if(location.hash==='#collection')locationFilter();else location.hash='collection'}
 for(const c of cards){
   c.querySelector('.collect').onclick=()=>{save(c.dataset.id,state(c)===2?0:2);render()}
   c.querySelector('summary').onclick=e=>{
    e.preventDefault()
    current=c
    const body=$('#dialog-body')
    body.replaceChildren(c.querySelector('.steps').cloneNode(true))
    const tip=document.createElement('p')
    tip.textContent=c.dataset.kind==='Lampshade'?'Look for the launcher in your own server. Move to the landing spot to try to pick up the drop.':`Once you see the partner badge, find the ${c.querySelector('.card-caption span').textContent.trim()} display at HQ. Use Claim, then check your avatar inventory.`
    body.querySelector('.fallback-tip').replaceWith(tip)
    body.append($('#progress-buttons').content.cloneNode(true))
    if(c.dataset.kind==='Lampshade')body.querySelector('[data-mark="1"]').remove()
    for(const b of body.querySelectorAll('[data-mark]')){
      b.setAttribute('aria-pressed',String(Number(b.dataset.mark)===state(current)))
      b.onclick=()=>{save(current.dataset.id,Number(b.dataset.mark));dialog.close();render()}
    }
    dialog.showModal()
   }
 }
 window.addEventListener('hashchange',locationFilter)
 render();locationFilter()
 return render
}
const refresh=$('#gallery')?gallery():$('#daily')?schedule():()=>{}
function sync(){memory.clear();refresh()}
window.addEventListener('storage',sync)
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})

