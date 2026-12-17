addEventListener('load',async()=>{
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
function wave(name){
 const bytes=new Uint8Array(1644),v=new DataView(bytes.buffer)
 const text=(i,s)=>bytes.set(new TextEncoder().encode(s),i)
 text(0,'RIFF');v.setUint32(4,1636,true);text(8,'WAVEfmt ')
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
 text(36,'data');v.setUint32(40,1600,true)
 for(let i=0;i<800;i++)v.setInt16(44+2*i,Math.sin(i*.23)*9000,true)
 return new File([bytes],name,{type:'audio/wav'})
}
function choose(name){
 const dt=new DataTransfer();dt.items.add(wave(name));file.files=dt.files;file.onchange()
}
try{
for(let i=0;i<70&&document.querySelector('#add').disabled;i++)await wait(100)
check(!$('#add').disabled,'storage')
volume.value=0;setVolume()
await document.fonts.ready
check([...document.fonts].filter(f=>f.status==='loaded').length===2,'font loading')
const restored=cards.size>0
if(!restored){
 for(const title of ['Zulu','alpha']){
 $('#add').click();check(modal.open,'modal')
 nameInput.value=title;choose('old.wav');choose('new.wav')
 check(!$('#change').hidden&&$('#filename').textContent==='new.wav'&&nameInput.value===title,'change file')
 await $('#importer').onsubmit({preventDefault(){}})
 check(!modal.open,'save '+$('#error').textContent)
 }
}
check([...document.querySelectorAll('.title')].map(t=>t.textContent).join()==='alpha,Zulu','order '+JSON.stringify([...document.querySelectorAll('.title')].map(t=>t.textContent))+' '+navigator.language)
check($('#grid').lastElementChild.id==='add','add tile')
$('#clear').click();$('#all').click()
check(selected.size===2&&interval.options.length===60&&odds.options.length===10,'controls')
for(const card of cards.values()){
await play(card,true);check([...card.voices][0]?.source,'play '+card.name);stop(card)
}
const clip=[...cards.values()][0]
const originalBuffer=clip.pending
for(const seconds of [4.99,5,5.01]){
 clip.pending=Promise.resolve(ctx.createBuffer(1,Math.round(seconds*ctx.sampleRate),ctx.sampleRate))
 await play(clip);await play(clip)
 check(clip.voices.size===(seconds<5?2:1),'stack threshold '+seconds)
 if(seconds<5){
 const [first]=clip.voices
 first.source.stop()
 for(let i=0;i<20&&clip.voices.size>1;i++)await wait(25)
 check(clip.voices.size===1&&clip.el.classList.contains('playing'),'remaining copy')
 await play(clip)
 }
 finish()
 check(!clip.voices.size&&!clip.el.classList.contains('playing'),'stop all')
}
clip.pending=originalBuffer
const fired=[]
const start=AudioBufferSourceNode.prototype.start
AudioBufferSourceNode.prototype.start=function(...args){start.apply(this,args);fired.push([Date.now()-session.begin,[...cards.values()].find(c=>[...c.voices].some(v=>v.source===this)).name])}
interval.value='1';duration.value='30';odds.value='10'
$('#start').click()
for(let i=0;i<50&&fired.length<5;i++)await wait(100)
$('#start').click()
check(fired.length>=5&&fired.every(([t,n],i)=>Math.abs(t-(i+1)*500)<240&&(!i||n!==fired[i-1][1])),'rolls '+JSON.stringify(fired))
check(!session,'stop')
const original=Math.random
const before=fired.length
odds.value='1'
$('#start').click()
Math.random=()=>0.1
session.next=Date.now();tick()
check(![...cards.values()].some(c=>c.voices.size),'1/10 boundary')
Math.random=()=>0.099
session.next=Date.now();tick()
Math.random=original
await wait(80)
check(fired.length===before+1,'1/10 success')
finish()
ipc.postMessage('RESULT PASS restored='+restored+' '+JSON.stringify(fired))
}catch(e){ipc.postMessage('RESULT '+String(e)+' '+e.stack)}
})
