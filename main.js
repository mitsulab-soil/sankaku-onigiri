const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
const names=['かえりみち','さんかくの夜','湯気のむこう','雨のすきま']
/* 試聴 */
const audio=$('audio'),bar=$('.bar'),pos=$('.pos');let cur=0
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
function paint(){
 const on=!audio.paused
 $$('.play,.cta').forEach(b=>{const me=+b.dataset.song===cur&&on;b.classList.toggle('on',me);b.setAttribute('aria-label',names[b.dataset.song-1]+(me?'を一時停止':'（歌なし）を再生'))})
 $('.toggle').classList.toggle('on',on);$('.toggle').setAttribute('aria-label',on?'一時停止':'再生')
}
function start(n,t){
 if(cur!==n){cur=n;audio.src='audio/0'+n+'.m4a';$('.now').textContent=names[n-1]+'（歌なし）';pos.value=0;$('.t').textContent='0:00'}
 bar.hidden=false;document.body.classList.add('playing')
 if(t!=null){if(audio.readyState)audio.currentTime=t;else audio.addEventListener('loadedmetadata',()=>audio.currentTime=t,{once:true})}
 audio.play().catch(e=>{if(e.name!=='AbortError')$('.now').textContent=names[n-1]+'　再生できませんでした'})
}
$$('.play,.cta').forEach(b=>b.onclick=()=>{const n=+b.dataset.song;cur===n&&!audio.paused?audio.pause():start(n)})
$$('.seek').forEach(b=>b.onclick=()=>start(+b.dataset.song,+b.dataset.t))
$('.toggle').onclick=()=>audio.paused?start(cur):audio.pause()
$('.close').onclick=()=>{audio.pause();bar.hidden=true;document.body.classList.remove('playing')}
pos.oninput=()=>{if(audio.duration)audio.currentTime=pos.value/100*audio.duration}
audio.ontimeupdate=()=>{if(audio.duration)pos.value=audio.currentTime/audio.duration*100;$('.t').textContent=fmt(audio.currentTime)}
audio.onplay=audio.onpause=audio.onended=paint
/* メニュー */
const tg=$('#toggle'),nav=$('#nav'),open=s=>{tg.setAttribute('aria-expanded',s);tg.textContent=s?'閉じる':'メニュー';nav.classList.toggle('open',s)}
tg.onclick=()=>open(!nav.classList.contains('open'))
nav.onclick=e=>{if(e.target.closest('a'))open(false)}
document.addEventListener('click',e=>{if(!e.target.closest('.atama'))open(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){open(false);tg.focus()}})
/* 絵を動かす：はじめは止まった絵。画面に入ったものだけ、動く絵（名-u.webp）に替える */
const uk=/^media\/(s\d+|p\d|kaiju|takara|tobira|gakudan)(-sp|-s)?(-u)?\.webp/,yasumu=matchMedia('(prefers-reduced-motion: reduce)')
let tomaru=false;try{tomaru=localStorage.getItem('e')==='tomaru'}catch(e){}
const miru=new Set
function kae(img,on){
 on=on&&!tomaru&&!yasumu.matches&&!navigator.connection?.saveData
 if(!!img.ugoku===on)return;img.ugoku=on
 const f=(el,k)=>{const v=el.getAttribute(k);if(v)el.setAttribute(k,v.replace(/(-u)?\.webp/g,on?'-u.webp':'.webp'))},p=img.closest('picture')
 if(p)$$('source',p).forEach(e=>f(e,'srcset'));f(img,'srcset');f(img,'src')
}
const eio=new IntersectionObserver(l=>l.forEach(({target:g,isIntersecting:v})=>{v?miru.add(g):miru.delete(g)
 if(v&&!(g.complete&&g.naturalWidth))g.addEventListener('load',()=>kae(g,miru.has(g)),{once:true});else kae(g,v)}),{rootMargin:'40px'})
const kaeru=()=>{miru.forEach(g=>kae(g,true));$$('.tomeru').forEach(b=>{b.setAttribute('aria-pressed',tomaru);b.textContent=tomaru?'絵の動きを再開する':'絵の動きを止める'})}
$$('.tomeru').forEach(b=>b.onclick=()=>{tomaru=!tomaru;try{localStorage.setItem('e',tomaru?'tomaru':'ugoku')}catch(e){}kaeru()})
yasumu.addEventListener('change',kaeru);kaeru()
const mimamoru=()=>$$('img').forEach(g=>{if(uk.test(g.getAttribute('src')))eio.observe(g)})
document.readyState==='complete'?mimamoru():addEventListener('load',mimamoru)
/* 二つの軸 */
const axes=[
['身体性 × 空間性','Ambient Blues','息の切れ目で環境音が前に出る。足で刻んでいた拍を、いつの間にか雨粒が引き継ぎます。',4,'雨のすきま'],
['記憶 × 実験','Experimental Folk','食卓に残る歌の記憶を、金属の音とワルツの往復でたどります。',7,'さじの月'],
['身体性 × 記憶','Acoustic Blues','声とギターが交互に歌い、二人の歩幅が少しずつ揃います。',1,'かえりみち'],
['身体性 × 実験','Experimental Soul','五つの拍を、三つと二つ、二つと三つに組み替えます。揺れ方の違いを手で確かめて。',6,'木目の拍'],
['記憶 × 空間性','Ambient Folk','寝静まった家の低音に、別の曲で一度聴いた歌が重なります。',9,'眠る家'],
['実験 × 空間性','Generative Ambient','長さの異なる環境音と反復が、少しずつ重なり方を変える。雨の間奏は、この発想の入り口です。',5,'雨戸のあと']]
const box=$('.axes'),fo=$('.focus')
if(box){
 const select=i=>{const[,en,copy,n,name]=axes[i];$$('button',box).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $$('.jiku li').forEach(l=>l.classList.toggle('iru',axes[i][0].includes($('b',l).textContent)))
  fo.innerHTML=`<a href="kyoku.html#song${n}"><img src="media/s${n}-s.webp" width="480" height="600" alt=""></a><div><h3>${en}</h3><p>${copy}</p><a class="mini" href="kyoku.html#song${n}">「${name}」の部屋へ</a><br><a class="mini" href="oto.html#k=${i}">この組み合わせを、音の水辺で鳴らす</a></div>`;eio.observe($('img',fo))}
 axes.forEach(([l],i)=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.onclick=()=>select(i);box.append(b)});select(0)
}
/* 選んだ色が、画面いっぱいにひろがる */
const still=matchMedia('(prefers-reduced-motion: reduce)').matches
$$('.irokabe .iro').forEach(a=>a.addEventListener('click',ev=>{
 if(still||ev.metaKey||ev.ctrlKey||ev.shiftKey||!a.animate)return
 const h=document.getElementById(a.dataset.k);ev.preventDefault()
 const r=a.getBoundingClientRect(),o=document.createElement('div');o.id='hako';o.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${getComputedStyle(h).backgroundColor}`
 const g=$('img',a).cloneNode();o.append(g);document.body.append(o);$('.e',h).loading='eager'
 g.animate([{opacity:1},{opacity:1,offset:.35},{opacity:0}],{duration:560,fill:'forwards'})
 o.animate([{},{left:0,top:0,width:innerWidth+'px',height:innerHeight+'px'}],{duration:560,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).finished.then(()=>{
  history.pushState(null,'','#'+a.dataset.k);const d=document.documentElement;d.style.scrollBehavior='auto';scrollTo(0,h.getBoundingClientRect().top+scrollY);d.style.scrollBehavior=''
  const t=$('h2',h);t.tabIndex=-1;t.focus({preventScroll:true});o.animate([{opacity:1},{opacity:0}],{duration:380}).finished.then(()=>o.remove())})
}))
/* MVと試聴が重ならないように、片方を止める */
$$('.mv video').forEach(v=>{v.onplay=()=>{audio.pause();$$('.mv video').forEach(w=>w!==v&&w.pause())};audio.addEventListener('play',()=>v.pause())})
