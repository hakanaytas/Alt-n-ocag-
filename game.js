const $=s=>document.getElementById(s), board=$('board'), panel=$('panel')
const gems=[
 ['#0064e7','#21ceff','#a4ffff','#052caa','10,34 27,13 73,13 90,34 50,89'],
 ['#c60034','#ff3251','#ffb197','#87002f','50,6 86,30 86,70 50,94 14,70 14,30'],
 ['#008445','#37e667','#cbff8a','#005348','26,12 74,12 88,26 88,74 74,88 26,88 12,74 12,26'],
 ['#7219c9','#c466ff','#ffbbff','#360890','50,4 81,33 81,67 50,96 19,67 19,33'],
 ['#ed7800','#ffcb12','#fffca2','#b63806','50,5 64,32 95,38 73,60 78,91 50,77 22,91 27,60 5,38 36,32'],
 ['#03797f','#19efce','#d1ffff','#004953','50,6 91,82 9,82']
]
function jewel([dark,mid,light,base,path],n){
 let pts=path.split(' '),inside=pts.map(p=>p.split(',').map(v=>50+(+v-50)*.61).join(','))
 return '<svg viewBox="0 0 100 100"><polygon fill="'+base+'" points="'+path+'" transform="translate(0 3)" stroke="'+base+'" stroke-width="5"/><polygon points="'+path+'" fill="'+dark+'"/>'+
 pts.map((p,i)=>{let j=(i+1)%pts.length;return '<polygon points="'+[p,pts[j],inside[j],inside[i]].join(' ')+'" fill="'+[light,mid,dark,base,dark,mid,light][Math.floor(i/pts.length*7)]+'"/>'}).join('')+
 '<polygon points="'+inside.join(' ')+'" fill="'+mid+'"/><polygon points="'+inside.slice(0,Math.ceil(pts.length/2)).join(' ')+' 41,57 '+inside.at(-1)+'" fill="white" opacity=".18"/><polygon points="'+path+'" stroke="'+light+'" stroke-width="2" fill="none"/><path fill="white" d="M32 20l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/></svg>'
}
const icons=gems.map(jewel),key='altin-ocagi-save-v1'
let data={unlocked:1,current:1,stars:{},muted:false},g,selected,mode,busy=false,drag,ctx,timer
try{let s=JSON.parse(localStorage.getItem(key));if(s?.unlocked>=1&&s.stars)data={...data,...s}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
function beep(f=530,d=.12){
 if(data.muted)return
 try{ctx??=new AudioContext();ctx.resume();let o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.45,t+d);v.gain.value=.07;v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(ctx.destination);o.start();o.stop(t+d)}catch{}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
function notice(msg){clearTimeout(timer);$('message').textContent=msg;timer=setTimeout(()=>$('message').textContent='',1050)}
function hud(){
 $('moves').textContent=g.left;$('level').textContent=g.n;$('amount').textContent=g.gold+' / '+g.goal
 $('bar').style.width=Math.min(100,g.gold/g.goal*100)+'%'
 for(let k in g.stock){let b=$(k);b.querySelector('sup').textContent=g.stock[k];b.disabled=!g.stock[k];b.classList.toggle('selected',mode===k)}
 $('tip').textContent=mode?mode==='pick'?'Kırmak istediğin taşı seç.':'Patlatmak istediğin alanı seç.':g.hero>=42?'Madenci güvende! Altın hedefini tamamla.':g.gold>=g.goal?'Altın tamam! Madencinin altını aç.':'Üç taşı eşleştir, madenciyi en alta indir.'
}
function render(){
 for(let el of [...board.children])if(!g.a.some(x=>x.el===el))el.remove()
 g.a.forEach((x,i)=>{
  let tr='translate('+100*col(i)+'%,'+100*row(i)+'%)'
  if(!x.el){
   x.el=document.createElement('div');x.el.className='tile'
   board.append(x.el)
   if(busy)x.el.animate([{translate:'0 -150%',opacity:0},{translate:'0 0',opacity:1}],220)
  }
  if(x.prev!==x.t){x.el.innerHTML=icons[x.t]||'<img draggable="false" alt="Madenci" src="miner.webp">';x.prev=x.t}
  x.el.style.transform=tr;x.el.classList.toggle('selected',selected===i)
  x.el.classList.remove('highlight')
 })
 hud()
}
function start(n){
 panel.close();g=new Mine(n);data.current=n;checkpoint();selected=mode=drag=null;notice('');render()
}
function end(){
 delete data.run;save();let win=g.win,s=1+(g.left>=3)+(g.left>=7)
 if(win){data.unlocked=Math.max(data.unlocked,g.n+1);data.current=g.n+1;delete data.run;data.stars[g.n]=Math.max(data.stars[g.n]||0,s);save();beep(970,.48)}
 show(win?'Bölüm tamamlandı!':'Hamlelerin bitti',win?'<h2>'+'★'.repeat(s)+'☆'.repeat(3-s)+'</h2>'+g.gold+' altın topladın. Madenci güvende!':g.hero<42?'Madencinin hemen altındaki taşları kazmayla kırmayı dene.':'Dörtlü eşleşmeyle bütün sırayı temizleyebilirsin.',[[win?'Sonraki bölüm':'Tekrar dene',()=>start(g.n+(win?1:0))],['Bölümler',levels]])
}
function clear(){mode=selected=null;render()}
async function play(i,j){
 if(busy||panel.open||!cells.includes(i))return
 let hits=[]
 if(mode){
  if(i===g.hero&&mode==='pick'){notice('Bir taş seç');return}
  hits=cells.filter(k=>k!==g.hero&&(mode==='pick'?k===i:Math.abs(row(k)-row(i))<=1&&Math.abs(col(k)-col(i))<=1))
  g.stock[mode]--
 }else{
  if(j==null){
   if(i===g.hero){clear();notice('Altını aç!');return}
   if(selected==null||!adj(selected,i)){selected=selected===i?null:i;render();beep(300);return}
   j=selected
  }
  if(!cells.includes(j)||!adj(i,j)||[i,j].includes(g.hero)){clear();return}
  busy=true;selected=null;g.swap(i,j);render();beep(380);await wait(220);hits=g.matches()
  if(!hits.length){g.swap(i,j);render();beep(130);await wait(220);busy=false;return}
  g.left--
 }
 busy=true;clear();let chain=0
 while(hits.length){
  chain++;beep(470+Math.min(9,chain)*90,.23)
  if(chain>1||hits.length>=7)notice(chain>1?chain+'× Kombo!':'Harika!')
  for(let k of hits){
   let el=g.a[k].el
   el.animate([{scale:1},{scale:1.18,filter:'brightness(2)'},{scale:0,opacity:0}],{duration:185,fill:'forwards'})
   for(let a=0;a<5;a++){
    let p=document.createElement('i');el.parentNode.parentNode.append(p)
    p.style.cssText='pointer-events:none;position:absolute;width:2%;height:2%;border-radius:50%;background:#ffdc54;box-shadow:0 0 6px #ff9;left:'+(9+13.6*col(k))+'%;top:'+(9+13.6*row(k))+'%'
    p.animate([{transform:'none'},{transform:'translate('+Math.cos(a*1.26)*480+'%,'+Math.sin(a*1.26)*480+'%)',opacity:0}],430).onfinish=()=>p.remove()
   }
  }
  await wait(190);g.drop(hits);render();await wait(245);hits=g.matches()
 }
 if(!g.hint()){g.mix();render();notice('Taşlar yenilendi')}
 busy=false
 if(g.win||!g.left)end();else checkpoint()
}
board.onpointerdown=e=>{
 if(busy||!e.isPrimary)return
 let r=board.getBoundingClientRect(),s=r.width/7
 drag={i:Math.floor((e.clientX-r.left)/s)+7*Math.floor((e.clientY-r.top)/s),x:e.clientX,y:e.clientY,s,id:e.pointerId}
 board.setPointerCapture(e.pointerId)
}
board.onpointercancel=()=>drag=null
board.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let {i,x,y,s}=drag;drag=null;x=e.clientX-x;y=e.clientY-y
 play(i,Math.max(Math.abs(x),Math.abs(y))<s*.28?null:i+(Math.abs(x)>Math.abs(y)?Math.sign(x):7*Math.sign(y)))
}
for(let k of ['pick','bomb','shuffle','hint'])$(k).onclick=()=>{
 if(busy)return
 beep();let old=mode;clear()
 if(k==='hint'){for(let i of g.hint())g.a[i].el.classList.add('highlight');$('tip').textContent='Işıklı iki taşın yerini değiştir.'}
 else if(k==='shuffle'){g.stock[k]--;g.mix();render();checkpoint();notice('Karıştırıldı')}
 else{mode=old===k?null:k;hud()}
}
function show(title,msg,actions){
 panel.innerHTML='<h2>'+title+'</h2><p>'+msg+'</p>'
 actions.forEach(([label,fn],i)=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;if(!i)b.className='go';panel.append(b)})
 if(!panel.open)panel.showModal()
}
function levels(page=Math.floor((g.n-1)/12)){
 let actions=[['Geri',()=>{if(g.win||!g.left)end();else panel.close()}]]
 if(page)actions.push(['Önceki',()=>levels(page-1)])
 if(data.unlocked>12*(page+1))actions.push(['Sonraki',()=>levels(page+1)])
 show('Bölümler','<nav></nav>',actions)
 for(let i=page*12+1;i<=page*12+12;i++){
  let b=document.createElement('button');b.disabled=i>data.unlocked;let s=Math.min(3,Math.max(0,data.stars[i]|0))
  b.innerHTML=i+'<small>'+(b.disabled?'•':'★'.repeat(s)+'☆'.repeat(3-s))+'</small>';b.onclick=()=>start(i);panel.querySelector('nav').append(b)
 }
}
function pause(){
 show('Mola','Komşu taşları kaydır veya sırayla seç. Kırdığın her taş bir altın eder. Madencinin altını açıp onu son sıraya indir.<br><br>Dört taşı eşleştirirsen tüm sırayı, beş veya daha fazlasını eşleştirirsen aynı renkteki tüm taşları kırarsın. Kazma ve bomba hamle harcamaz.',[
 ['Devam et',()=>panel.close()],['Yeniden başla',()=>start(g.n)],['Bölümler',()=>levels()],[data.muted?'Sesi aç':'Sesi kapat',()=>{data.muted=!data.muted;save();beep();pause()}],
 [document.fullscreenElement?'Küçült':'Tam ekran',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();panel.close()}catch{panel.close();notice('Desteklenmiyor')}}]])
}
panel.oncancel=e=>{if(g.win||!g.left)e.preventDefault()}
$('menu').onclick=()=>{if(!busy)pause()}
$('levels').onclick=()=>{if(!busy)levels()}

function checkpoint(){
 data.run={n:g.n,left:g.left,gold:g.gold,stock:{...g.stock},tiles:g.a.map(x=>x.t)}
 save()
}
const resume=data.run
start(Math.min(data.unlocked,Math.max(1,data.current|0)))
if(resume?.n===g.n&&resume.left>0&&resume.tiles?.length===49&&resume.tiles.filter(t=>t===-1).length===1&&resume.tiles.every(t=>Number.isInteger(t)&&t>=-1&&t<6)){
 const restored=new Mine(g.n)
 restored.a=resume.tiles.map(t=>({t}))
 if(!restored.matches().length&&restored.hint()){
  g=restored;g.gold=resume.gold;g.left=resume.left;g.stock=resume.stock;render();checkpoint()
 }
}
