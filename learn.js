const $=id=>document.getElementById(id),v=$('v'),all=lessons.map((l,i)=>({...l,...expanded[i]})),fmt=s=>String(Math.floor((s+.0001)/60)).padStart(2,'0')+':'+String(Math.floor((s+.0001)%60)).padStart(2,'0'),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let state={done:{},star:{},time:{},index:0,rate:'1',auto:false}
try{Object.assign(state,JSON.parse(localStorage.getItem('qadam-1')))}catch{}
const save=()=>{try{localStorage.setItem('qadam-1',JSON.stringify(state))}catch{}}
state.longTime ||= {}
state.completed ||= {}
state.notes ||= {}
let full=state.full!==false,L=full?all:lessons
const doneMap=()=>full?state.completed:state.done
const timeMap=()=>full?state.longTime:state.time
let index=state.index,filter=0,tab=0,ready=false,last=-1
const search=all.map((l,i)=>[l.title,...l.questions,...l.scenes.flat(),...lessons[i].scenes.flat()].join(' ').toLowerCase())
function drawList(focus=false){
 const s=$('query').value.trim().toLowerCase().replace(/^№\s*/,'')
 const n=L.filter((_,j)=>doneMap()[j]).length
 $('count').textContent=n+' / 65 аяқталды';$('bar').value=n
 setActive('filters',filter)
 $('list').innerHTML=L.map((l,j)=>{
  if(filter===1&&doneMap()[j]||filter===2&&!state.star[j])return ''
  if(s&&!( /^\d+$/.test(s)?l.ids.includes(+s):search[j].includes(s)))return ''
  return '<button data-id="'+j+'" class="item '+(index===j?'on ':'')+(doneMap()[j]?'done':'')+'"><span class="num">'+(doneMap()[j]?'✓':String(j+1).padStart(2,'0'))+'</span><div>'+esc(l.title)+'<small>№ '+l.ids.join(', ')+' · '+fmt(l.times.at(-1))+(state.star[j]?' · ★':'')+'</small></div></button>'
 }).join('')||'<div class="empty">Бұл тізімде сабақ жоқ.</div>'
 if(focus){const el=$('list').querySelector('.on');if(el)el.scrollIntoView({block:'nearest'})}
}
function setActive(id,k){[...$(id).children].forEach((b,i)=>b.classList.toggle('on',i===k))}
function flags(){
 $('star').textContent=state.star[index]?'★ Таңдаулы':'☆ Таңдаулы'
 $('done').textContent=doneMap()[index]?'✓ Аяқталды':'Аяқтадым'
 for(let k of ['done','star'])$(k).classList.toggle('on',!!(k==='star'?state.star:doneMap())[index])
}
function highlight(){
 const k=Math.min(L[index].scenes.length-1,L[index].times.findLastIndex(t=>t<=v.currentTime))
 if(k!==last&&!tab){
  last=k;setActive('body',k)
  if(full&&k>0&&innerWidth>690&&!v.paused){
   const el=$('body').children[k],r=$('reader')
   if(el&&el.getBoundingClientRect().bottom>r.getBoundingClientRect().bottom)r.scrollTop+=el.getBoundingClientRect().top-r.getBoundingClientRect().top-28
  }
 }
}
function render(){
 let l=L[index];setActive('tabs',tab)
 if(tab===2){
  const [question,answer,oral]=all[index].practice
  $('body').innerHTML='<div class="testbox"><b>Бейнежазбаға қарамай жауап беріп көр</b><h3>'+esc(question)+'</h3><textarea id="note" aria-label="Менің жауабым" rows="3" placeholder="Жауабыңды жаз немесе дауыстап айтып көр"></textarea><button class="primary" id="reveal">Жауапты көрсету</button><div id="explain" hidden><p>'+esc(answer)+'</p></div><details><summary>Емтиханда қалай айтуға болады?</summary><p class="exam">'+esc(oral)+'</p></details><button id="jump">▶ Жауап үлгісін тыңдау</button></div>'
  experiment(l.ids[0]);$('note').value=state.notes[index]||''
  $('note').oninput=e=>{state.notes[index]=e.target.value;save()}
  $('reveal').onclick=()=>{let a=$('explain');a.hidden=!a.hidden;$('reveal').textContent=a.hidden?'Жауапты көрсету':'Жауапты жасыру'}
  $('jump').onclick=()=>{if(!full)changeMode(true);tab=0;render();seek(all[index].times.at(-2))}
  return
 }
 $('body').innerHTML=tab?l.answers.map((a,i)=>'<section class="answer"><h3>№ '+l.ids[i]+' · '+esc(l.questions[i])+'</h3>'+a+'</section>').join(''):l.scenes.map((s,i)=>'<button class="cue" data-time="'+l.times[i]+'"><strong><time>'+fmt(l.times[i])+'</time>'+esc(s[0])+'</strong>'+(full?'<p>'+esc(s.at(-1))+'</p>':esc(s.at(-1)))+(s.length===5?'<span>'+s.slice(1,4).map(esc).join(' · ')+'</span>':'')+'</button>').join('')
 last=-1;highlight()
}
function menu(open){$('side').classList.toggle('open',open);$('browse').textContent=open?'Жабу ×':'Сабақтар ☰';if(open)drawList(true)}
function play(){v.play().catch(()=>{})}
let pendingSeek=null
function seek(t){
 timeMap()[index]=t;save();if(ready)v.currentTime=t;else pendingSeek=t
 play();if(innerWidth<=690)window.scrollTo(0,0)
}
function changeMode(long){
 if(full===long)return
 if(ready&&v.currentTime>0&&!v.ended){timeMap()[index]=v.currentTime;save()}
 const wasPlaying=!v.paused
 ready=false;v.pause();full=state.full=long;L=full?all:lessons;load(index,wasPlaying)
}
;[...$('mode').children].forEach((el,i)=>el.onclick=()=>changeMode(!i))
function load(j,go=false){
 $('pauseOption').hidden=!full;pendingSeek=null;setActive('mode',full?0:1)
 if(!L[j])return
 ready=false;v.pause();index=state.index=j;save();let l=L[j];tab=0;menu(false)
 $('error').hidden=true
 $('title').textContent=l.title
 $('tag').textContent=(j+1)+' / 65   ·   '+fmt(l.times.at(-1))
 $('qs').innerHTML=l.questions.map((q,k)=>'<p class="prompt"><b>№ '+l.ids[k]+'.</b> '+esc(q)+'</p>').join('')
 $('prev').disabled=!j;$('next').disabled=j===L.length-1
 v.poster=l.file.replace('.mp4','.jpg');v.src=l.file;v.playbackRate=+state.rate
 v.onloadedmetadata=()=>{if(pendingSeek!==null){v.currentTime=pendingSeek;pendingSeek=null}else if(timeMap()[j]&&timeMap()[j]<v.duration-1)v.currentTime=timeMap()[j];v.playbackRate=+state.rate;ready=true}
 if(go)play()
 flags();render();drawList(true);$('reader').scrollTop=0;window.scrollTo(0,0)
}
v.onerror=()=>{$('error').hidden=false}
v.ontimeupdate=()=>{if(!ready)return;highlight();timeMap()[index]=v.ended?0:v.currentTime;save()}
v.onended=()=>{timeMap()[index]=0;doneMap()[index]=true;save();flags();drawList();if(state.auto)load(index+1,true)}
$('body').onclick=e=>{let b=e.target.closest('.cue');if(!b)return;seek(+b.dataset.time)}
$('list').onclick=e=>{let b=e.target.closest('.item');if(b)load(+b.dataset.id,true)}
$('query').oninput=()=>drawList()
$('query').onkeydown=e=>{if(e.key==='Enter')$('list').querySelector('.item')?.click()}
;[...$('filters').children].forEach((b,i)=>b.onclick=()=>{filter=i;drawList()})
;[...$('tabs').children].forEach((b,i)=>b.onclick=()=>{tab=i;if(tab===2)v.pause();render()})
$('browse').onclick=()=>menu(!$('side').classList.contains('open'))
$('prev').onclick=()=>load(index-1,true)
$('next').onclick=()=>load(index+1,true)
$('random').onclick=()=>load((index+1+Math.floor(Math.random()*(L.length-1)))%L.length)
for(let k of ['done','star'])$(k).onclick=()=>{let obj=k==='star'?state.star:doneMap();obj[index]=!obj[index];save();flags();drawList()}
$('auto').checked=state.auto;$('auto').onchange=e=>{state.auto=e.target.checked;save()}
$('rate').value=state.rate;$('rate').onchange=e=>{state.rate=e.target.value;v.playbackRate=+state.rate;save()}
load(index)

