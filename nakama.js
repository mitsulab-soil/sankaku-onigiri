/* mitsulab のなかまたちの動きを、このサイト用に写したもの。小人を歩かせる・転ばせる・のぞかせる（2026-12-23）
   置き場 <div class="niwa" data-nk="tsugi gen" data-mono="zairyo:18 cedar:80"></div>
   のぞき <span class="nozoki" data-k="yuzu" data-from="left"></span>  絵は media/nk/<名>.webp（240pxのコマを12列3段） */
(()=>{'use strict';
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,R=Math.random,pick=a=>a[R()*a.length|0],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const N={gt:['うたとギター','hito',['もう一曲、いきますか。','ワン、ツー。','おにぎり、食べる？']],vc:['チェロ','hito',['弓の毛、張ってきました。','ちょっと調弦しますね。','いい音、しますよ。']],
nae:['おきゃくさん','hito',['つぎは、なんの曲？','ピアニカ、ふいたよ。']],fushi:['おきゃくさん','hito',['ベースは、ゆっくりでいいんじゃよ。','なつかしい音じゃ。']],tane:['おきゃくさん','kodomo',['もういっかい！','ドラム、たたいたよ！']],
mayu:['ひつじ','kemono',['めえ。']],yuzu:['ねこ','kemono',['にゃあ。']],zakuro:['ことり','tori',['ちちっ。']]};
/* 動き：[コマ,何拍か]。1拍=90ミリ秒 */
const A={aruku:[0,1,2,3,4,5,6,7].map(i=>[i,1]),tatsu:[[8,7],[9,7],[8,6],[10,1],[8,5]],tefuri:[11,12,13,14,13,12,11,12,13,14].map(i=>[i,1.6]),
korobu:[[15,1],[16,1],[17,1],[18,1.4],[19,3],[20,5],[21,11],[20,2],[22,2],[23,2],[24,3]],suwaru:[[25,6],[26,6],[25,6],[26,6],[25,7]],nozoku:[[27,6],[28,7],[27,5],[28,8]],
tobu:[29,30,31,32,33,29,30,31,32,33].map(i=>[i,1]),kakureru:[[8,14]]};
const HABA={zairyo:62,andon:26,cedar:34,tree:34,hedge:46,stump:26,boxes:40,hut:46,pine:42,maple:46,sakura:44,bamboo:44,signpost:20,mado:80};/* 小道具の幅（240pxで描いた絵の中での%） */
const yards=[];let T=0,timer=0,paused=false;
try{paused=localStorage.getItem('nakama')==='yasumi'}catch(e){}
class Hito{
 constructor(y,k){this.y=y;this.k=k;[this.name,this.kind,this.kotoba,this.hon,this.dai]=N[k];const e=this.el=document.createElement('div');e.className='nk nk-'+this.kind;e.innerHTML='<i></i>';this.i=e.firstChild;this.i.style.backgroundImage=`url(media/nk/${k}.webp)`;y.el.append(e);
  this.x=R()*y.w;this.dir=R()<.5?1:-1;this.lane=R()<.5?0:1;this.act='tatsu';this.n=0;this.left=0;this.goal=null;this.next=null;e.addEventListener('click',ev=>{if(!ev.target.closest('a'))this.osu()});e.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'&&!this.fk)this.iu(pick(this.kotoba),2600)})}
 go(act,next){this.act=act;this.n=0;this.left=0;this.next=next||null}
 to(x,next,lane){const w=this.y.w;this.goal=clamp(x,this.y.pad,w-this.y.pad);if(lane!==undefined)this.lane=lane;this.dir=this.goal>this.x?1:-1;this.go('aruku',next)}
 osu(){if(this.act==='korobu')return;this.go(this.kind==='hito'&&R()<.5?'tefuri':'tobu');this.iu(pick(this.kotoba),5200,true)}
 iu(t,ms,link){this.y.el.querySelectorAll('.fuki').forEach(f=>f.remove());const f=this.fk=document.createElement('div');f.className='fuki';const b=document.createElement('b');b.textContent=this.name;f.append(b,t);if(link&&this.hon&&!this.y.el.closest('.nolink')){const a=document.createElement('a');a.href=this.hon+'.html#read';a.textContent=this.dai+'を開く';f.append(a)}
  this.el.append(f);const r=f.getBoundingClientRect(),W=document.documentElement.clientWidth;if(r.left<8)f.style.setProperty('--zu',8-r.left+'px');if(r.right>W-8)f.style.setProperty('--zu',W-8-r.right+'px');clearTimeout(this.ft);this.ft=setTimeout(()=>{f.remove();this.fk=null},ms)}
 /* つぎに何をするか */
 omou(){const y=this.y,r=R();if(y.kakari&&!this.next){this.go(r<.45?'tatsu':r<.65?'tefuri':r<.8?'tobu':r<.9?'suwaru':'nozoku');return}const o=y.hito.filter(h=>h!==this);
  if(this.next){const f=this.next;this.next=null;f();return}
  if(y.mono.length&&r<.24){const m=pick(y.mono),s=R()<.5?-1:1;this.to(m.x+s*m.w*.1,()=>{this.dir=s;this.go('kakureru',()=>{this.to(m.x+s*(m.w*.5+y.t*.045),()=>{this.dir=s;this.go('nozoku',()=>this.to(m.x+s*m.w*.1,()=>this.go('kakureru'),0))},0)})},0);return}
  if(o.length&&r<.40){const h=pick(o);this.to(h.x+(this.x<h.x?-1:1)*y.t*.34,()=>{this.dir=h.x>this.x?1:-1;this.go(this.kind==='hito'?'tefuri':'tobu');if(h.act==='tatsu'||h.act==='suwaru'){h.dir=-this.dir;h.go('tobu')}},h.lane);return}
  if(r<.72){this.to(y.pad+R()*(y.w-2*y.pad),null,R()<.5?0:1);return}
  if(r<.80){this.go('suwaru');return}if(r<.86){this.go('tefuri');return}if(r<.90){this.go('tobu');return}this.go('tatsu')}
 step(){const y=this.y;if(this.left<=0){const a=A[this.act],loop=this.act==='aruku';
   if(this.n>=a.length){if(loop)this.n=0;else{this.omou();return this.step2()}}
   const[f,t]=A[this.act][this.n++];this.f=f;this.left=t}
  this.step2()}
 step2(){const y=this.y;this.left--;if(this.act==='aruku'){const v=y.t*(this.kind==='tori'?.05:this.kind==='kemono'?.044:this.kind==='kodomo'?.047:this.k==='fushi'?.03:.049);this.x+=this.dir*v;
   if((this.goal-this.x)*this.dir<=0){this.x=this.goal;this.n=99;this.left=0;this.act='tatsu';this.f=8}
   else if(R()<(this.k==='tsugi'||this.k==='tane'?.010:.0035)){const g=this.goal,nx=this.next;this.go('korobu',()=>{this.iu(this.kind==='hito'||this.kind==='kodomo'?'……いたた。':pick(this.kotoba),1500);this.to(g,nx)});y.kakeyoru(this)}}
  if(this.act==='korobu'&&this.f<19)this.x+=this.dir*y.t*.03;
  this.kaku()}
 kaku(){const f=this.f||0,y=this.y,s=this.kind==='kodomo'?.96:1;this.i.style.backgroundPosition=`${f%12/11*100}% ${(f/12|0)/2*100}%`;this.i.style.transform=`scale(${this.dir*s},${s})`;this.el.style.transform=`translate(${this.x-y.t*.393}px,${this.lane?y.t*.018:-y.t*.012}px)`;this.el.style.zIndex=this.lane?4:1}
}
class Niwa{
 constructor(el){this.el=el;el.setAttribute('aria-hidden','true');this.seen=false;this.kakari=el.classList.contains('kakari');this.hito=[];this.mono=[];this.size();
  (el.dataset.mono||'').split(' ').filter(Boolean).forEach(s=>{const[k,p]=s.split(':'),im=new Image;im.src=`media/nk/m-${k}.webp`;im.className='mono mono-'+k;im.alt='';im.style.left=p+'%';el.append(im);this.mono.push({k,p:+p,im})});this.size();
  this.names=el.dataset.nk.split(' ').filter(Boolean);if(this.w<700&&el.dataset.sp)this.names=el.dataset.sp.split(' ')}
 size(){this.w=this.el.clientWidth;if(!this.hk){this.hk=document.createElement('b');this.hk.style.cssText='position:absolute;visibility:hidden;height:0;width:var(--t)';this.el.append(this.hk)}this.t=this.hk.getBoundingClientRect().width||150;this.pad=this.el.dataset.pad?+this.el.dataset.pad*this.w:this.t*.2;this.mono.forEach(m=>{m.x=m.p/100*this.w;m.w=this.t*HABA[m.k]/100})}
 start(){if(this.on)return;this.on=true;this.hito=this.names.map(k=>new Hito(this,k));const n=this.hito.length;this.hito.forEach((h,i)=>{h.x=this.pad+(this.w-2*this.pad)*(n===1?.5:(i+.2+R()*.6)/n);h.n=99;h.f=8;if(this.kakari){h.dir=-1;h.f=11}h.kaku()})}
 /* 端からひとり、歩いて入ってくる */
 fuyasu(k){const h=new Hito(this,k),m=R()<.5;h.x=m?-this.t*.2:this.w+this.t*.2;h.f=8;this.hito.push(h);h.to(this.pad+R()*(this.w-2*this.pad),()=>h.go('tefuri'));h.step();return h}
 kaeru(k){this.names=[k];if(!this.on)return;this.hito.forEach(h=>h.el.remove());const h=new Hito(this,k);this.hito=[h];if(still||paused){h.x=this.w/2;h.dir=-1;h.f=11;h.kaku();return}h.x=this.w*.9;h.to(this.w*.5,()=>{h.dir=-1;h.go('tefuri')},1);h.step()}
 kakeyoru(h){const o=this.hito.filter(a=>a!==h&&a.act!=='korobu').sort((a,b)=>Math.abs(a.x-h.x)-Math.abs(b.x-h.x))[0];if(o&&Math.abs(o.x-h.x)<this.w*.5)o.to(h.x+(o.x<h.x?-1:1)*this.t*.36,()=>{o.dir=h.x>o.x?1:-1;o.go(o.kind==='hito'?'tefuri':'tobu')})}
 step(){this.hito.forEach(h=>h.step());if(!this.fk&&R()<.006){const h=pick(this.hito);if(h&&!h.fk&&h.act!=='korobu'&&h.act!=='kakureru')h.iu(pick(h.kotoba),2600)}}
}
/* ふたりで長い材を運ぶ */
class Hakobi{constructor(el){this.el=el;el.setAttribute('aria-hidden','true');el.innerHTML='<i></i>';this.i=el.firstChild;this.x=-.25;this.f=0;this.wait=0}
 size(){}start(){}step(){const W=this.el.parentElement.clientWidth,t=this.i.clientHeight;if(this.wait-->0)return;this.f=(this.f+1)%8;this.x+=t*.046/W;if(this.x>1.02){this.x=-(2*t/W)-.02;this.wait=60}this.i.style.backgroundPosition=`0 ${this.f/7*100}%`;this.i.style.transform=`translateX(${this.x*W}px)`}}
/* 物かげからのぞく */
class Nozoki{constructor(el){this.el=el;const k=el.dataset.k;el.setAttribute('aria-hidden','true');el.innerHTML='<i></i>';this.i=el.firstChild;this.i.style.backgroundImage=`url(media/nk/${k}.webp)`;this.d=el.dataset.from||'left';this.p=0;this.g=0;this.w=10+R()*40|0;this.f=27;el.addEventListener('pointerenter',()=>{if(this.p>.5){this.g=0;this.w=30+R()*40|0;this.haya=true}})}
 size(){}start(){}step(){this.w--;if(this.w<=0){if(this.g){this.g=0;this.w=24+R()*70|0}else{this.g=1;this.w=26+R()*30|0;this.haya=false}}
  this.p+=clamp(this.g-this.p,this.haya?-.5:-.16,.12);this.f=T%14<7?27:28;if(this.g&&this.w%17===3)this.f=10;this.kaku()}
 kaku(){const f=this.f,q=(1-this.p)*100,d=this.d;this.i.style.backgroundPosition=`${f%12/11*100}% ${(f/12|0)/2*100}%`;this.i.style.transform=d==='left'?`translateX(${-q}%)`:d==='right'?`translateX(${q}%) scaleX(-1)`:`translateY(${q}%)`}}
function tick(){T++;for(const y of yards)if(y.seen)y.step()}
function run(){const go=!paused&&!still&&!document.hidden&&yards.some(y=>y.seen);if(go&&!timer)timer=setInterval(tick,90);if(!go&&timer){clearInterval(timer);timer=0}}
const io=new IntersectionObserver(l=>{for(const e of l){const y=e.target._y;y.seen=e.isIntersecting;if(y.seen){y.start();if(still||paused)y.kaku?.()}}run()},{rootMargin:'120px 0px'});
const mk=(s,C)=>document.querySelectorAll(s).forEach(el=>{const y=new C(el);el._y=y;yards.push(y);if(y instanceof Nozoki&&(still||paused)){y.p=1;y.kaku()}io.observe(el)});
mk('.niwa',Niwa);mk('.hakobi',Hakobi);mk('.nozoki',Nozoki);
document.addEventListener('visibilitychange',run);let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>yards.forEach(y=>{const w=y.w;y.size();y.hito?.forEach(h=>{h.x*=y.w/(w||y.w);if(h.goal!==null)h.goal*=y.w/(w||y.w);h.kaku()})}),150)});
/* 動きを止めるボタン */
document.querySelectorAll('.yasumi').forEach(b=>{const f=()=>{b.textContent=paused?'なかまを歩かせる':'なかまを休ませる';b.setAttribute('aria-pressed',paused)};if(still)b.hidden=true;f();b.onclick=()=>{paused=!paused;try{paused?localStorage.setItem('nakama','yasumi'):localStorage.removeItem('nakama')}catch(e){}f();run()}});
/* 見出しに呼ばれたら手を振る（案内役） */
window.nakamaVersion=1;
})();
