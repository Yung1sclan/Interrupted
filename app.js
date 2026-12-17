const $=s=>document.querySelector(s)
const icons={
play:'<path fill="currentColor" d="M7 4 20 12 7 20Z"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
volume:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5"/>',
add:'<path d="M12 4v16M4 12h16"/>',check:'<path d="m5 12 5 5 9-10"/>',
down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
time:'<circle cx="12" cy="13" r="8.5"/><path d="M10 1h4m-2 0v3m0 4v5l3 2M19 6l2-2"/>',
summary:'<path d="M2 10v4m5-8v12m5-16v20m5-15v10m5-7v4"/>'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>'

icons.dice='<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h0m4 4h0m4 4h0"/>'
icons.odds='<path d="M5 19 19 5"/><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/>'
icons.folder='<path d="M2 18V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 11h20"/>'
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))

const cards=new Map(),selected=new Set(JSON.parse(localStorage.picks||'[]'))
const duration=$('#time'),odds=$('#odds'),interval=$('#interval'),volume=$('#volume')
const modal=$('#modal'),file=$('#file'),nameInput=$('#name'),save=$('#save')
const compare=new Intl.Collator(undefined,{sensitivity:'base',numeric:true})
let db,ctx,gain,session,notice,preview,previous=65
for(let i=1;i<=10;i++)odds.add(new Option(i+'/10',i))
for(let i=1;i<=60;i++)interval.add(new Option(i+(i===1?' second':' seconds'),i))
for(const field of [duration,odds,interval]){
 field.value=localStorage[field.id]||(field===interval?'10':field.value)
 field.onchange=()=>{localStorage[field.id]=field.value}
}
function toast(msg){
 clearTimeout(notice);$('#toast').textContent=msg;$('#toast').hidden=false
 notice=setTimeout(()=>$('#toast').hidden=true,4000)
}
function audio(){
 if(!ctx){ctx=new AudioContext();gain=ctx.createGain();gain.connect(ctx.destination);gain.gain.value=volume.value/100}
 return ctx.resume()
}
function setVolume(){
 localStorage.level=volume.value
 if(gain)gain.gain.setTargetAtTime(volume.value/100,ctx.currentTime,.01)
 $('#mute').innerHTML=icon(+volume.value?'volume':'mute')
 $('#mute').ariaLabel=+volume.value?'Mute':'Unmute'
 $('#level').textContent=volume.value+'%'
}
volume.value=localStorage.level||65
volume.oninput=setVolume;setVolume()
$('#mute').onclick=()=>{if(+volume.value){previous=volume.value;volume.value=0}else volume.value=previous;setVolume()}
function soundCount(n){return n+(n===1?' sound':' sounds')}
function refresh(){
 for(const [id,c] of cards){
 c.pick.setAttribute('aria-pressed',selected.has(id))
 if(!selected.has(id)&&c!==preview)stop(c)
 }
 localStorage.picks=JSON.stringify([...selected])
 $('#clear').disabled=!selected.size;$('#all').disabled=selected.size===cards.size
 $('#total').textContent=soundCount(cards.size)
 if(session&&!selected.size)return finish('Session stopped. No sounds selected.')
 if(!session)$('#count').textContent=soundCount(selected.size)
 else distribute()
 $('#start').disabled=!selected.size
 $('#start').innerHTML=session?icon('stop')+'Stop session':icon('play')+'Start session'
 duration.disabled=interval.disabled=odds.disabled=!!session
}
$('#all').onclick=()=>{for(const id of cards.keys())selected.add(id);refresh()}
$('#clear').onclick=()=>{selected.clear();refresh()}

function draw(card,buffer){
 const samples=buffer.getChannelData(0),bars=[]
 const step=Math.max(1,Math.floor(samples.length/60000))
 for(let j=0;j<56;j++){
 let peak=0
 for(let k=Math.floor(samples.length*j/56);k<samples.length*(j+1)/56;k+=step)peak=Math.max(peak,Math.abs(samples[k]))
 bars.push(peak)
 }
 const max=Math.max(...bars,.001)
 card.el.querySelector('.wave').innerHTML=bars.map((p,i)=>{
 const h=1+15*p/max
 return '<path stroke-width="2" d="M'+(i*4+2)+' '+(18-h)+'v'+(h*2)+'"/>'
 }).join('')
 card.el.querySelector('.length').textContent=buffer.duration.toFixed(1)+' s'
}
function decode(card){
 if(!card.pending)card.pending=card.file.arrayBuffer().then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
 draw(card,buffer);return buffer
 }).catch(e=>{card.pending=null;throw e})
 return card.pending
}
function release(c,voice){
 if(!c.voices.delete(voice))return
 voice.source?.disconnect()
 if(c.voices.size)return
 if(preview===c)preview=null
 c.el.classList.remove('playing');c.play.innerHTML=icon('play');c.play.title='Preview '+c.name
}
function stop(c,keep=null){
 for(const voice of c.voices){
 if(voice===keep)continue
 if(voice.source){voice.source.onended=null;voice.source.stop()}
 release(c,voice)
 }
}
async function play(c,isPreview=false,at=0){
 if(isPreview||preview===c)stop(c)
 if(isPreview){if(preview)stop(preview);preview=c}
 const voice={}
 c.voices.add(voice)
 c.el.classList.add('playing');c.play.innerHTML=icon('stop');c.play.title='Stop '+c.name
 try{
 await audio()
 const buffer=await decode(c)
 if(!c.voices.has(voice))return
 if(buffer.duration>=5)stop(c,voice)
 const source=voice.source=ctx.createBufferSource()
 source.buffer=buffer;source.connect(gain)
 source.onended=()=>release(c,voice)
 source.start(at)
 }catch{if(c.voices.has(voice)){release(c,voice);toast('Unable to play '+c.name)}}
}
function writeRecord(record,remove=false){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('sounds','readwrite')
 tx.oncomplete=resolve;tx.onabort=reject
 const store=tx.objectStore('sounds')
 if(remove)store.delete(record.id);else store.add(record)
 })
}
function insert(record,buffer){
 const {id,name,file}=record
 const el=document.createElement('article');el.className='card'
 el.innerHTML='<button class="pick"><span class="box">'+icon('check')+'</span><span class="title"></span></button><svg class="wave" viewBox="0 0 224 36" preserveAspectRatio="none"></svg><div class="row info"><button class="play">'+icon('play')+'</button><span class="length"></span></div><button class="remove">'+icon('close')+'</button>'
 const pick=el.querySelector('.pick'),button=el.querySelector('.play'),remove=el.querySelector('.remove')
 el.querySelector('.title').textContent=name;pick.title=name
 const card={id,name,file,el,pick,play:button,voices:new Set()}
 cards.set(id,card)
 pick.onclick=()=>{if(selected.has(id))selected.delete(id);else selected.add(id);refresh()}
 button.title='Preview '+name
 button.onclick=()=>card.voices.size?stop(card):play(card,true)
 remove.title='Remove '+name
 remove.onclick=async()=>{
 if(!confirm('Remove “'+name+'” from Interrupted? Your original file will stay on disk.'))return
 try{await writeRecord(record,true);stop(card);selected.delete(id);cards.delete(id);el.remove();refresh()}
 catch{toast('Could not remove this sound.')}
 }
 const next=[...document.querySelectorAll('.title')].find(t=>compare.compare(t.textContent.toLowerCase(),name.toLowerCase())>0)
 $('#grid').insertBefore(el,next?.closest('.card')||$('#add'))
 if(buffer){card.pending=Promise.resolve(buffer);draw(card,buffer)}
 return card
}

// Each sound gets a separate slot in every roll interval and its own random draw.
function distribute(){
 const now=Date.now()
 session.order=Array.from(selected,id=>cards.get(id))
 session.slot=1000*Number(interval.value)/session.order.length
 session.index=0
 session.next=now+session.slot
}
function finish(msg){
 session=null;window.ipc.postMessage('stop')
 for(const c of cards.values())stop(c)
 $('#status').textContent='Selected';refresh();if(msg)toast(msg)
}
window.tick=()=>{
 if(!session)return
 const now=Date.now()
 if(now>=session.end)return finish('Session complete')
 const seconds=Math.floor((session.end===Infinity?now-session.begin:session.end-now+999)/1000)
 const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
 if($('#count').textContent!==time)$('#count').textContent=time
 if(now<session.next)return
 // Skip stale rolls after sleep. Schedule dense groups on the audio clock
 // so libraries with more than 20 sounds still get every roll at 1 second.
 const missed=Math.max(0,Math.floor((now-session.next-150)/session.slot))
 const {order}=session
 session.next+=missed*session.slot
 session.index=(session.index+missed)%order.length
 const base=ctx.currentTime
 const first=session.next
 while(session.next<=now){
 const card=order[session.index]
 if(Math.random()*10<Number(odds.value))play(card,false,base+(session.next-first)/1000)
 session.next+=session.slot
 session.index=(session.index+1)%order.length
 }
}
$('#start').onclick=()=>{
 if(session)return finish()
 if(+duration.value&&+duration.value*selected.size<=+interval.value)return toast('Choose a shorter roll interval or a longer session.')
 audio()
 if(preview)stop(preview)
 const begin=Date.now()
 session={begin,end:+duration.value?begin+duration.value*1000:Infinity}
 $('#status').textContent=+duration.value?'Time left':'Elapsed'
 refresh();tick();window.ipc.postMessage('start')
 if(!+volume.value)toast('Session started with volume muted.')
}

let suggestion=''
$('#add').onclick=()=>{
 $('#importer').reset();suggestion=''
 $('#filename').textContent='Choose a file';$('#browse').title=''
 $('#change').hidden=true;save.disabled=true;$('#error').textContent=''
 modal.showModal()
}
$('#cancel').onclick=()=>modal.close()
$('#browse').onclick=()=>file.click()
file.onchange=()=>{
 const f=file.files[0]
 if(!f)return
 $('#filename').textContent=f.name;$('#browse').title=f.name;$('#change').hidden=false
 const fill=!nameInput.value.trim()||nameInput.value===suggestion
 suggestion=(f.name.replace(/\.[^.]+$/,'')||f.name).slice(0,90)
 if(fill)nameInput.value=suggestion
 $('#error').textContent='';save.disabled=false
}
$('#importer').onsubmit=async e=>{
 e.preventDefault()
 const f=file.files[0]
 if(!f||save.disabled)return
 const record={file:f,name:nameInput.value.trim()||suggestion,id:'custom-'+Date.now()+'-'+Math.random()}
 save.disabled=$('#browse').disabled=$('#cancel').disabled=true
 modal.oncancel=e=>e.preventDefault()
 try{
 await audio()
 const buffer=await ctx.decodeAudioData(await f.arrayBuffer())
 try{await writeRecord(record)}catch{$('#error').textContent='Could not save the file. Check available disk space.';return}
 const card=insert(record,buffer);selected.add(record.id);refresh()
 modal.close();card.el.scrollIntoView({block:'center'})
 }catch{$('#error').textContent='Unable to read this audio file. Try a WAV or MP3.'}
 finally{save.disabled=$('#browse').disabled=$('#cancel').disabled=false;modal.oncancel=null}
}
// Keep the existing database key to retain imports across upgrades.
const request=indexedDB.open('Hushpop',1)
request.onupgradeneeded=()=>request.result.createObjectStore('sounds',{keyPath:'id'})
request.onerror=()=>toast('Unable to open the local library.')
request.onsuccess=()=>{
 db=request.result
 const list=db.transaction('sounds').objectStore('sounds').getAll()
 list.onsuccess=async()=>{
 const restored=list.result.map(record=>insert(record))
 for(const id of selected)if(!cards.has(id))selected.delete(id)
 $('#add').disabled=false;refresh()
 if(restored.length){
 audio()
 for(const c of restored){
 try{await decode(c)}catch{c.el.querySelector('.length').textContent='Unavailable'}
 }
 }
 }
 list.onerror=request.onerror
}
