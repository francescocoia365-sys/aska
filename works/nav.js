// Pezzi comuni a crediti (index.html) e scheda (work/index.html): lingua, titoli con la lettera in corsivo, indice a tutto schermo.
// Vuole: works.js caricato prima, window.ASKA_BASE = percorso verso works/ ('' dai crediti, '../' dalla scheda), un elemento .panel.
const Aska=(()=>{
const BASE=window.ASKA_BASE||'';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pretty=t=>{const k=t.search(/[aeiouy]/);return k<0?esc(t):esc(t.slice(0,k))+'<i>'+esc(t[k])+'</i>'+esc(t.slice(k+1))};
const CATS=['film','commissioned','projects'];
const JP={film:'映画',commissioned:'委嘱作品',projects:'プロジェクト',contact:'連絡先',index:'目次',credits:'作品',close:'閉じる',garden:'庭',
 'directed by':'監督','created by':'企画','written by':'脚本',starring:'出演',released:'公開',country:'製作国','original score':'音楽',music:'音楽',
 trailer:'予告編',watch:'映像',soundtrack:'サウンドトラック',listen:'試聴',info:'詳細',works:'作品',scroll:'スクロール',
 studio:'スタジオ',management:'マネジメント',elsewhere:'リンク'};
let jp=false;try{jp=localStorage.getItem('aska-lang')==='jp'}catch(e){}
const subs=[];
const t=k=>jp&&JP[k]?JP[k]:k;
const setLang=v=>{jp=v;try{localStorage.setItem('aska-lang',v?'jp':'en')}catch(e){}document.documentElement.lang=v?'ja':'en';subs.forEach(f=>f(v));if(el)build()};
const onLang=f=>subs.push(f);
const url=w=>BASE+'work/index.html#'+w.slug;
const img=(w,small)=>w.img<0?'':BASE+'img/'+(small?'s/':'')+w.img+'.jpg';

const css=`
#ix{position:absolute;inset:0;z-index:40;background:#0d0d0d;color:#f1f1ef;display:flex;flex-direction:column;opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s;--fs:clamp(16px,min(calc((100vh - 290px)/18),1.85vw),28px)}
#ix.open{opacity:1;visibility:visible;transition:opacity .3s}
#ix .top,#ix .bot{display:flex;justify-content:space-between;align-items:center;padding:22px 28px;flex:none}
#ix .top b{font-size:22px;font-weight:500;letter-spacing:-.04em}
#ix .pill{border:1px solid #f1f1ef;border-radius:20px;padding:3px 10px}
#ix .cols{flex:1;min-height:0;display:grid;grid-template-columns:2.25fr 1fr 1fr;gap:0 36px;padding:8px 28px 0;align-content:center}
#ix h3{font-weight:400;font-size:10.5px;letter-spacing:.02em;text-transform:uppercase;opacity:.55;display:flex;gap:14px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid rgba(241,241,239,.18)}
#ix ol{list-style:none;columns:1;column-gap:36px}
#ix .c-film ol{columns:2}
#ix li{break-inside:avoid}
#ix li a{display:grid;grid-template-columns:26px minmax(0,1fr);align-items:baseline;font-size:var(--fs);line-height:1.5;letter-spacing:-.03em;white-space:nowrap;transition:opacity .2s}
#ix li a span:last-child{overflow:hidden;text-overflow:ellipsis}
#ix li a i{font-size:1.14em}
#ix li .n{font-size:10px;letter-spacing:.02em;opacity:.45}
#ix li .th{display:none}
#ix ol:hover a{opacity:.32}#ix ol a:hover,#ix a.cur{opacity:1}
#ix a.cur span:last-child{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.16em}
#ix .bot{gap:18px;justify-content:flex-start}#ix .bot .sp{flex:1}
#ix .tabs{display:none}
#ixp{position:absolute;left:0;top:0;width:calc(30vh*2/3);height:30vh;border-radius:3px;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .2s;z-index:41;background:#1a1a1a center/cover}
@media (max-width:760px){
 #ix .top,#ix .bot{padding:18px 16px}
 #ix .tabs{display:flex;gap:18px;padding:0 16px 12px;flex:none;font-size:10.5px;letter-spacing:.02em;text-transform:uppercase}
 #ix .tabs button{opacity:.45;padding:8px 0}#ix .tabs button.on{opacity:1;border-bottom:1px solid}
 #ix .cols{display:block;padding:0 16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
 #ix .col{display:none}#ix .col.on{display:block}
 #ix h3{display:none}
 #ix .c-film ol{columns:1}
 #ix li a{grid-template-columns:44px minmax(0,1fr);gap:14px;align-items:center;font-size:23px;line-height:1.15;white-space:normal;padding:7px 0;border-bottom:1px solid rgba(241,241,239,.12)}
 #ix li .n{display:none}
 #ix li .th{display:block;width:44px;height:66px;border-radius:2px;background:#1a1a1a center/cover}
 #ix li small{display:block;font-size:10.5px;letter-spacing:.02em;text-transform:uppercase;opacity:.5;margin-top:5px}
 #ix ol:hover a{opacity:1}
 #ixp{display:none}
}
@media (min-width:761px){#ix li small{display:none}}
@media (prefers-reduced-motion:reduce){#ix,#ixp{transition:none}}`;
let el=null,pv=null,tab='film',curSlug='';
function build(){
 const col=c=>{const ws=WORKS.filter(w=>w.cat===c);return `<div class="col c-${c}${c===tab?' on':''}" data-c="${c}"><h3><span>${esc(t(c))}</span><span>${String(ws.length).padStart(2,'0')}</span></h3><ol>${ws.map((w,i)=>
  `<li><a href="${url(w)}" data-s="${w.slug}" data-im="${img(w)}"${w.slug===curSlug?' class="cur"':''}><span class="n">${String(i+1).padStart(2,'0')}</span><span class="th"${w.img<0?'':` style="background-image:url(${img(w,1)})"`}></span><span>${pretty(w.title)}${w.meta||w.jp?`<small>${esc(jp&&w.jp?w.jp:w.meta||w.jp)}</small>`:''}</span></a></li>`).join('')}</ol></div>`};
 el.innerHTML=`<div class="top"><b>${jp?'目次':'ind<i>e</i>x'}</b><button class="pill micro" data-a="close">${esc(t('close'))}</button></div>
 <div class="tabs">${CATS.map(c=>`<button data-tab="${c}"${c===tab?' class="on"':''}>${esc(t(c))}</button>`).join('')}</div>
 <div class="cols">${CATS.map(col).join('')}</div>
 <div class="bot micro"><a href="${BASE}index.html#contact">${esc(t('contact'))}</a><a href="${BASE}../giardino/index.html">${esc(t('garden'))}</a><span class="sp"></span><button class="pill" data-a="lang">en / 日本語</button></div>`;
 // i titoli piu' lunghi della colonna si stringono invece di essere tagliati
 requestAnimationFrame(()=>{if(innerWidth<=760)return;el.querySelectorAll('li a').forEach(x=>{const sp=x.lastElementChild;let k=1;while(sp.scrollWidth>sp.clientWidth+1&&k>.62){k-=.04;x.style.fontSize=`calc(var(--fs)*${k})`}})});
}
function open(slug){
 if(!el){const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  el=document.createElement('div');el.id='ix';el.setAttribute('role','dialog');el.setAttribute('aria-label','index');
  pv=document.createElement('div');pv.id='ixp';const p=document.querySelector('.panel');p.appendChild(el);p.appendChild(pv);
  el.addEventListener('click',e=>{const a=e.target.closest('[data-a],[data-tab],a[data-s]');if(!a)return;
   if(a.dataset.a==='close')close();else if(a.dataset.a==='lang')setLang(!jp);
   else if(a.dataset.tab){tab=a.dataset.tab;el.querySelectorAll('.col').forEach(c=>c.classList.toggle('on',c.dataset.c===tab));el.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));el.querySelector('.cols').scrollTop=0}
   else if(a.dataset.s){close()}});
  // locandina che segue il mouse
  el.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const a=e.target.closest('a[data-s]');
   if(a&&a.dataset.im){const r=el.getBoundingClientRect(),w=pv.offsetWidth,h=pv.offsetHeight;let x=e.clientX-r.left+24,y=e.clientY-r.top-h/2;
    if(x+w>r.width-12)x=e.clientX-r.left-w-24;y=Math.max(12,Math.min(r.height-h-12,y));
    pv.style.backgroundImage=`url(${a.dataset.im})`;pv.style.transform=`translate(${x}px,${y}px)`;pv.style.opacity=1}else pv.style.opacity=0});
  el.addEventListener('pointerleave',()=>pv.style.opacity=0);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.stopImmediatePropagation();close()}},true);
 }
 curSlug=slug||'';const w=WORKS.find(x=>x.slug===curSlug);if(w)tab=w.cat;
 build();el.classList.add('open');
}
const close=()=>{if(el){el.classList.remove('open');pv.style.opacity=0}};
const isOpen=()=>!!el&&el.classList.contains('open');
document.documentElement.lang=jp?'ja':'en';
return {esc,pretty,t,onLang,setLang,isJp:()=>jp,url,img,open,close,isOpen,CATS};
})();
