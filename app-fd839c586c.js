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
 if(memory.has(key))return Number(memory.get(key))||0
 try{memory.set(key,localStorage.getItem('gi26:'+key))}catch{memory.set(key,0);failSave()}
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
 const cards=all('.reward'),query=$('#query'),status=$('#status'),dialog=$('#item-dialog')
 const compact=matchMedia('(max-width: 380px)')
 function placeholder(){query.placeholder=compact.matches?'Item or game':'Search items or games...'}
 placeholder()
 compact.addEventListener?.('change',placeholder)
 const qty=10,main=$('#gallery')
 let page=0,kind='all'
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'')
 const meta=cards.map(card=>({
   card,mark:card.querySelector('.collect'),ribbon:card.querySelector('.marked'),
   name:card.querySelector('h3').textContent,key:normalize(card.dataset.search),previous:-1
 }))
 const state=c=>{const n=read(c.dataset.id);return n===1||n===2?n:0}
 const standard=new Set('a an the for of in on to get earn how can i do roblox giftsplosion giftplosion 2026 ugc free reward rewards event items item all list guides guide claim unlock find what are is 29 33 4'.split(' '))
 function search(){
   const raw=query.value.toLowerCase().replace(/\badoptme\b/g,'adopt me').replace(/\b(?:giveaway|promo) codes?\b/g,'codes').replace(/\b(lamp shades?|lamp-shades?)\b/g,'lampshade').replace(/[’']/g,'').replace(/(\+|plus\s*)1\b/g,'plus1')
   const terms=raw.match(/[a-z0-9]+/g)||[]
   const isDti=/\b(?:dti|dress\s*to\s*impress|happy\s*2027)\b/.test(raw)
   const tokens=isDti?terms.filter(t=>!['code','codes','2027'].includes(t)):terms
   let group='all'
   const words=tokens.filter(t=>{
     if(['lamp','lamps','lampshade','lampshades','launchers','launcher'].includes(t)){group='Lampshade';return false}
     if(t==='games'||t==='game'&&!tokens.includes('ink')&&!tokens.includes('boxing')){group='Game';return false}
     return !standard.has(t)
   })
   // A generic event query shows the entire catalog. Unsupported scripts never match everything silently.
   const invalid=/[^\x00-\x7F]/.test(raw)&&!words.length
   return {words,group,invalid}
 }
 function render(){
  let total=0,earned=0
  const {words,group,invalid}=search()
  const matches=meta.filter(entry=>{
   const {card:c,mark,name,ribbon}=entry
   const val=state(c),done=val===2
   total+=Number(done);earned+=Number(val===1)
   if(val!==entry.previous){
    entry.previous=val
    mark.setAttribute('aria-pressed',String(done))
    mark.title=done?'Undo collection':'Mark collected'
    mark.setAttribute('aria-label',mark.title+' · '+name)
    ribbon.hidden=val!==1
   }
   const statusOk=status.value==='any'||(status.value==='saved'?val>0:status.value==='missing'?!done:status.value===String(val))
   return statusOk&&!invalid&&(kind==='all'||kind===c.dataset.kind)&&(group==='all'||group===c.dataset.kind)&&words.every(w=>entry.key.includes(w))
  })
  const mine=status.value==='saved'
  const last=Math.max(0,Math.ceil(matches.length/qty)-1)
  page=Math.min(last,Math.max(0,page))
  const visible=new Set(matches.slice(page*qty,(page+1)*qty))
  for(const entry of meta){
   const hidden=!visible.has(entry)
   if(entry.card.hidden!==hidden)entry.card.hidden=hidden
  }
  const text=(sel,s)=>{const el=$(sel);if(el.textContent!==String(s))el.textContent=s}
  text('#total',total+' / '+cards.length)
  $('progress').value=total
  text('#count',matches.length)
  $('#empty').hidden=matches.length>0
  $('#mine').hidden=!mine
  if(mine)text('#mine-label',earned+' badge'+(earned===1?'':'s')+' to claim · '+total+' collected')
  if(!matches.length){
   let heading='No matching items',hint='Try a shorter name or clear the type and progress filters.',link='',label=''
   if(/\bcodes?\b/i.test(query.value)){
    heading='Looking for a code?';hint='No verified event code is needed for these rewards. Check the game task or collect a launcher drop.';link='#codes';label='About codes'
   }else if(/\b(200[0-9]|201[0-9]|202[0-5])\b/.test(query.value)){
    heading='Looking for an older event?';hint='This gallery covers December 2026. Old gift boxes are separate from this year’s event.';link='#editions';label='Event years'
   }else if(/\b(gift|gifts|time|times|schedule|unwrapping|reset|daily|open|opening)\b/i.test(query.value)){
    heading='Looking for daily gifts?';hint='Daily boxes have their own checklist and opening times.';link='/schedule/';label='Gift schedule'
   }else if(mine&&!earned&&!total){
    heading='Your list is empty';hint='Open How to get and choose Badge earned, or use a card’s check mark to save a collected item.'
   }else if(status.value==='1'&&!earned){
    heading='No pending badges';hint='Select Badge earned on a game item to keep it here until you claim it at HQ.'
   }else if(status.value==='2'&&!total){
    heading='No collected items yet';hint='Use a card’s check mark after you find the item in your avatar inventory.'
   }
   text('#empty h3',heading);text('#empty p',hint)
   $('#empty-help').hidden=!link
   if(link){$('#empty-help').href=link;text('#empty-help span',label)}
  }
  for(const a of all('header nav a')){
   if(a.getAttribute('href')===(mine?'/#collection':'/'))a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
  }
  for(const b of all('button[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
  $('#pages').hidden=last<1
  text('#pages span',`Page ${page+1} of ${last+1}`)
  $('[data-delta="-1"]').disabled=!page
  $('[data-delta="1"]').disabled=page>=last
  text('#message',matches.length+' matching items, '+earned+' badges to claim, '+total+' collected.'+(matches.length?'':' '+$('#empty h3').textContent))
 }
 const scroll=()=>main.scrollIntoView({block:'start'})
 const snapshot=()=>({gi:{q:query.value,kind,status:status.value,page}})
 function remember(){history.replaceState({...history.state,...snapshot()},'',location.href)}
 function filter(){
  page=0
  const target=status.value==='saved'?'#collection':''
  if(location.hash!==target||history.state?.gi)history.replaceState(null,'',location.pathname+target)
  render()
 }
 function reset(){kind='all';query.value='';status.value='any';filter()}
 function locationFilter(){
   const hash=location.hash.slice(1)
   if(hash==='codes'||hash==='editions'){
     const details=document.getElementById(hash)
     if(details){details.setAttribute('open','');details.querySelector('summary').focus({preventScroll:true})}
   }
   const saved=history.state?.gi
   if(saved){
    kind=saved.kind;page=saved.page;query.value=saved.q;status.value=saved.status;render()
    return
   }
   const entry=meta.find(e=>e.card.id===hash)
   if(!['gallery','collection','lampshades'].includes(hash)&&!entry){
    if(!hash){kind='all';query.value='';status.value='any';page=0}
    render()
    return
   }
   status.value=hash==='collection'?'saved':'any'
   kind=hash==='lampshades'?'Lampshade':'all'
   page=0;query.value=entry?entry.name:''
   render();remember()
   if(hash!=='lampshades')requestAnimationFrame(scroll)
 }
 query.oninput=filter;status.onchange=filter
 query.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault()
   const only=cards.filter(c=>!c.hidden)
   if(only.length===1)only[0].querySelector('summary').click()
   else{main.focus({preventScroll:true});scroll()}
  }
 }
 for(const b of all('button[data-kind]')) b.onclick=()=>{kind=b.dataset.kind;filter()}
 for(const b of all('.reset'))b.onclick=()=>{reset();query.focus({preventScroll:true})}
 for(const b of all('[data-delta]')) b.onclick=()=>{
  page+=Number(b.dataset.delta);render();remember();scroll()
  $('.reward:not([hidden]) summary')?.focus({preventScroll:true})
 }
 $('[data-lamps]').onclick=e=>{e.preventDefault();kind='Lampshade';query.value='';status.value='any';filter();scroll()}
 for(const a of all('a[href="/#collection"],a[href="#collection"]'))a.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault();remember()
   if(location.hash!=='#collection')history.pushState(null,'','#collection')
   else history.replaceState(null,'','#collection')
   locationFilter()
 }
 function update(c,n){
   const prev=state(c)
   if(n===2&&prev!==2)save('undo-'+c.dataset.id,prev)
   save(c.dataset.id,n)
   render();remember()
   if(c.hidden)($('#empty').hidden?$('.reward:not([hidden]) summary'):$('#empty .reset'))?.focus({preventScroll:true})
 }
 for(const c of cards){
   c.querySelector('.collect').onclick=()=>update(c,state(c)===2?(read('undo-'+c.dataset.id)===1?1:0):2)
   c.querySelector('summary').onclick=e=>{
    e.preventDefault()
    const body=$('#dialog-body')
    body.replaceChildren(c.querySelector('.steps').cloneNode(true))
    const tip=document.createElement('p')
    tip.textContent=c.id==='lana'?'If you already earned both badges, check shoulder accessories in your Roblox avatar inventory.':c.dataset.kind==='Lampshade'?'Stay in the same server as the launcher and move to the landing spot. No partner badge is needed.':`After earning the badge, check the ${c.querySelector('.card-caption span').textContent.trim()} display at HQ. If Claim appears, select it and check your avatar inventory.`
    body.querySelector('.fallback-tip').replaceWith(tip)
    body.append($('#progress-buttons').content.cloneNode(true))
    if(c.dataset.kind==='Lampshade')body.querySelector('[data-mark="1"]').remove()
    for(const b of body.querySelectorAll('[data-mark]')){
      b.setAttribute('aria-pressed',String(Number(b.dataset.mark)===state(c)))
      b.onclick=()=>{dialog.close();update(c,Number(b.dataset.mark))}
    }
    dialog.setAttribute('aria-label','How to get '+body.querySelector('h3').textContent)
    dialog.showModal()
    dialog.scrollTop=0
   }
 }
 // Store the current search only on navigation, never in the URL or analytics.
 main.addEventListener('click',e=>{
  const link=e.target.closest('a[href]')
  if(link&&link.getAttribute('href').startsWith('#')&&link.getAttribute('href')!=='#collection')remember()
 },true)
 window.addEventListener('popstate',locationFilter)
 window.addEventListener('hashchange',locationFilter)
 locationFilter()
 return render
}
const dtiCopy=$('[data-copy-dti]')
if(dtiCopy){
 dtiCopy.hidden=false
 dtiCopy.onclick=async()=>{
  const code=$('.dti-ticket code')
  try{
   await navigator.clipboard.writeText(code.textContent)
   $('#dti-result').textContent='Copied. Open DTI to redeem.'
  }catch{
   const range=document.createRange()
   range.selectNodeContents(code)
   const selection=window.getSelection()
   selection?.removeAllRanges()
   selection?.addRange(range)
   $('#dti-result').textContent='Select and copy the code manually.'
  }
 }
}
const refresh=$('#gallery')?gallery():$('#daily')?schedule():()=>{}
function sync(){memory.clear();refresh()}
window.addEventListener('storage',sync)
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})

