// Pezzi comuni a crediti (index.html) e scheda (work/index.html): lingua, indice a tutto schermo.
// Vuole: works.js caricato prima, window.ASKA_BASE = percorso verso works/ ('' dai crediti, '../' dalla scheda), un elemento .panel.
const Aska=(()=>{
const BASE=window.ASKA_BASE||'';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pretty=esc;
const CATS=['film','commissioned','projects'];
const JP={film:'映画',commissioned:'委嘱作品',projects:'プロジェクト',contact:'連絡先',about:'略歴',index:'目次',credits:'作品',close:'閉じる',garden:'庭',
 'directed by':'監督','created by':'企画','written by':'脚本',starring:'出演',released:'公開',country:'製作国','original score':'音楽',music:'音楽',
 trailer:'予告編',watch:'映像',soundtrack:'サウンドトラック',listen:'試聴',info:'詳細',works:'作品',scroll:'スクロール',
 studio:'スタジオ',management:'マネジメント',elsewhere:'リンク',year:'年',for:'クライアント',production:'制作',award:'受賞','presented by':'提供',length:'上映時間',email:'メール','crystal bowls':'クリスタルボウル',
 documentary:'ドキュメンタリー',series:'シリーズ','doc series':'ドキュメンタリーシリーズ',miniseries:'ミニシリーズ',short:'短編','virtual instrument':'バーチャル・インストゥルメント',choir:'合唱団',band:'バンド','ambient music':'アンビエント',exhibition:'展覧会',
 what:'種類','the bowls':'ボウル','recorded at':'録音場所','made with':'共同制作','virtual instrument, a plugin':'バーチャル・インストゥルメント（プラグイン）','seven, in quartz crystal':'七つ、クォーツ・クリスタル','round chapel, london':'Round Chapel（ロンドン）','gold, original music · ciclope 2020':'金賞（オリジナル音楽）· Ciclope 2020',premiere:'プレミア上映','mar del plata film festival, 2022':'マル・デル・プラタ国際映画祭 2022','nueva vision award · santa barbara 2023':'Nueva Vision 賞 · サンタバーバラ国際映画祭 2023',
 'United States':'アメリカ','South Korea':'韓国','United Kingdom':'イギリス',Japan:'日本',Canada:'カナダ',Italy:'イタリア',Brazil:'ブラジル',Sweden:'スウェーデン',Argentina:'アルゼンチン',
 English:'英語',Thai:'タイ語',Korean:'韓国語',Japanese:'日本語',Mandarin:'中国語',French:'フランス語',Dutch:'オランダ語',Spanish:'スペイン語',Italian:'イタリア語'};
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
let jp=false;try{jp=localStorage.getItem('aska-lang')==='jp'}catch(e){}
const subs=[];
const t=k=>jp&&JP[k]?JP[k]:k;
const setLang=v=>{jp=v;try{localStorage.setItem('aska-lang',v?'jp':'en')}catch(e){}document.documentElement.lang=v?'ja':'en';subs.forEach(f=>f(v));if(el)build()};
const onLang=f=>subs.push(f);
const url=w=>BASE+'work/index.html#'+w.slug;
const img=(w,small)=>w.img<0?'':BASE+'img/'+(small?'s/':'')+w.img+'.jpg';

const css=`
#ix{position:absolute;inset:0;z-index:40;background:linear-gradient(180deg,#faf7f5 50%,#efe9f2);color:#6d5d7c;font-weight:500;display:flex;flex-direction:column;opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s;--fs:clamp(14px,min(calc((100vh - 300px)/19),1.5vw),22px)}
#ix.open{opacity:1;visibility:visible;transition:opacity .3s}
#ix::before{content:"";position:absolute;inset:0;z-index:-1;background:url(${BASE}bg.jpg) center/100% 100% no-repeat;opacity:.22;pointer-events:none}
#ix i{font-style:normal}
#ix .top,#ix .bot{display:flex;justify-content:space-between;align-items:center;padding:26px 36px;flex:none}
#ix .top b{font-size:15px;font-weight:500}
#ix .pill{border:1px solid currentColor;border-radius:20px;padding:3px 12px}
#ix .cols{flex:1;min-height:0;display:grid;grid-template-columns:max-content minmax(0,1fr) clamp(140px,14vw,200px);gap:0 48px;padding:8px 36px 0;align-items:center}
#ix .menu{display:flex;flex-direction:column;align-items:flex-start;gap:clamp(2px,1.3vh,14px)}
#ix .menu>*{font-size:clamp(28px,min(6.4vh,3.5vw),58px);line-height:1.22;letter-spacing:-.03em;opacity:.5;transition:opacity .2s;white-space:nowrap;text-align:left}
#ix .menu>*:hover,#ix .menu>.on{opacity:1;text-decoration:none}
#ix .menu sup{font-size:12px;letter-spacing:.01em;color:#85779a;margin-left:10px;vertical-align:top;position:relative;top:.9em}
#ix .menu>.on::after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#b89b4a;margin-left:14px;vertical-align:middle}
#ix .sub{min-width:0;align-self:center}
#ix .col{display:none}#ix .col.on{display:block}
#ix h3{font-weight:500;font-size:12px;letter-spacing:.01em;color:#85779a;display:flex;gap:14px;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid rgba(109,93,124,.25)}
#ix h3 button{display:none}
#ix ol{list-style:none;columns:1;column-gap:34px}
#ix .c-film ol{columns:2}
#ix li{break-inside:avoid}
#ix li a{display:block;font-size:var(--fs);line-height:1.7;letter-spacing:-.01em;white-space:nowrap;opacity:.6;transition:opacity .2s}
#ix li a>span:last-child{display:block;overflow:hidden;text-overflow:ellipsis}
#ix li .th{display:none}
#ix ol a:hover,#ix a.cur{opacity:1}
#ix a.cur>span:last-child::after{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#b89b4a;margin-left:12px;vertical-align:middle}
#ix .side{visibility:hidden}#ix.has .side{visibility:visible}
#ix .side .k{display:block;text-align:right;font-family:M,serif;font-weight:400;font-size:clamp(56px,7vw,100px);line-height:1;color:transparent;-webkit-text-stroke:1px rgba(109,93,124,.55);margin-bottom:24px}
#ixp{width:100%;aspect-ratio:2/3;border-radius:3px;background:#e6dfea center/cover;box-shadow:0 14px 36px rgba(80,60,100,.14);transition:opacity .2s}
#ixc{font-size:12px;line-height:1.5;margin-top:12px;min-height:3em}#ixc span{color:#85779a}
#ix .bot{gap:22px;justify-content:flex-start;font-size:12px}#ix .bot .sp{flex:1}
@media (max-width:760px){
 #ix .top,#ix .bot{padding:18px 16px}
 #ix .cols{display:block;padding:0 16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
 #ix .menu{padding-top:4vh;gap:0}#ix .menu>*{font-size:min(11vw,6.7vh);line-height:1.38;opacity:1}
 #ix.has .menu{display:none}#ix .sub{display:none}#ix.has .sub{display:block}
 #ix .side{display:none}
 #ix h3{align-items:center;position:sticky;top:0;background:rgba(243,238,243,.94);padding:10px 0;z-index:1}
 #ix h3 button{display:block;color:#6d5d7c;margin-right:auto;font-size:12px}
 #ix .c-film ol{columns:1}
 #ix li a{display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px;align-items:center;font-size:21px;line-height:1.15;white-space:normal;padding:7px 0;border-bottom:1px solid rgba(109,93,124,.16);opacity:1}
 #ix li .th{display:block;width:44px;height:66px;border-radius:2px;background:#e6dfea center/cover}
 #ix li small{display:block;font-size:12px;color:#85779a;margin-top:5px;font-weight:500}
}
@media (min-width:761px){#ix li small{display:none}}
@media (min-width:761px) and (max-width:1100px){#ix .cols{grid-template-columns:max-content minmax(0,1fr)}#ix .side{display:none}}
@media (prefers-reduced-motion:reduce){#ix,#ixp{transition:none}}`;
let el=null,pv=null,tab='',curSlug='';
const pick=c=>{tab=c;if(!el)return;el.classList.toggle('has',!!c);el.querySelectorAll('.col').forEach(x=>x.classList.toggle('on',x.dataset.c===c));el.querySelectorAll('.menu [data-tab]').forEach(x=>x.classList.toggle('on',x.dataset.tab===c));
 if(c){const cl=el.querySelector('.col.on');show(cl.querySelector('a.cur')||cl.querySelector('a[data-im]:not([data-im=""])'));fit()}};
const fit=()=>requestAnimationFrame(()=>{if(innerWidth<=760)return;el.querySelectorAll('.col.on li a').forEach(x=>{const sp=x.lastElementChild;let k=1;x.style.fontSize='';while(sp.scrollWidth>sp.clientWidth+1&&k>.62){k-=.04;x.style.fontSize=`calc(var(--fs)*${k})`}})});
function build(){
 const inCat=c=>WORKS.filter(w=>w.cat===c&&w.slug!=='crystal-bowls');// crystal bowls ha la sua voce nel menu
 const col=c=>{const ws=inCat(c);return `<div class="col c-${c}" data-c="${c}"><h3><button data-tab="">← ${esc(t('index'))}</button><span>${esc(t(c))}</span></h3><ol>${ws.map(w=>
  `<li><a href="${url(w)}" data-s="${w.slug}" data-im="${img(w)}" data-c="${esc(w.title)}|${esc(sub(w))}"${w.slug===curSlug?' class="cur"':''}><span class="th"${w.img<0?'':` style="background-image:url(${img(w,1)})"`}></span><span>${pretty(w.title)}${(jp&&w.jp)||sub(w)?`<small>${esc(jp&&w.jp?w.jp:sub(w))}</small>`:''}</span></a></li>`).join('')}</ol></div>`};
 el.innerHTML=`<div class="top"><b>aska matsumiya</b><button class="pill micro" data-a="close">${esc(t('close'))}</button></div>
 <div class="cols"><nav class="menu">${CATS.map(c=>`<button data-tab="${c}">${esc(t(c))}</button>`).join('')}
 <a href="${BASE}index.html#bowls" data-a="go">${esc(t('crystal bowls'))}</a><a href="${BASE}index.html#wavy" data-a="go">WAVY</a><a href="${BASE}index.html#bcwc" data-a="go">black cat white cat</a><a href="${BASE}index.html#about" data-a="go">${esc(t('about'))}</a><a href="${BASE}index.html#contact" data-a="go">${esc(t('contact'))}</a></nav>
 <div class="sub">${CATS.map(col).join('')}</div><div class="side"><span class="k" aria-hidden="true">目次</span><div id="ixp"></div><p id="ixc"></p></div></div>
 <div class="bot micro"><a href="${BASE}../giardino/index.html">${esc(t('garden'))}</a><span class="sp"></span><button class="pill" data-a="lang">en / 日本語</button></div>`;
 pv=el.querySelector('#ixp');pick(tab);
}
const show=a=>{if(!a||!pv)return;const c=(a.dataset.c||'').split('|');pv.style.backgroundImage=a.dataset.im?`url(${a.dataset.im})`:'none';el.querySelector('#ixc').innerHTML=esc(c[0])+'<br><span>'+esc(c[1]||'')+'</span>'};
function open(slug){
 if(!el){const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  el=document.createElement('div');el.id='ix';el.setAttribute('role','dialog');el.setAttribute('aria-label','index');
  document.querySelector('.panel').appendChild(el);
  el.addEventListener('click',e=>{const a=e.target.closest('[data-a],[data-tab],a[data-s]');if(!a)return;
   if(a.dataset.a==='close')close();else if(a.dataset.a==='lang')setLang(!jp);
   else if(a.dataset.a==='go')close();else if(a.dataset.tab!==undefined){pick(a.dataset.tab);el.querySelector('.cols').scrollTop=0}
   else if(a.dataset.s){close()}});
  // la locandina a destra mostra il lavoro sotto il mouse
  el.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const m=e.target.closest('.menu [data-tab]');if(m&&m.dataset.tab!==tab)pick(m.dataset.tab);show(e.target.closest('a[data-s]'))});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.stopImmediatePropagation();close()}},true);
 }
 curSlug=slug||'';const w=WORKS.find(x=>x.slug===curSlug);tab=w?w.cat:'';
 build();el.classList.add('open');
}
const close=()=>{if(el)el.classList.remove('open')};
const isOpen=()=>!!el&&el.classList.contains('open');
document.documentElement.lang=jp?'ja':'en';
const sub=w=>[t(w.type),w.year].filter(Boolean).join(' · ');
// testi lunghi e date nella lingua scelta (jp.js puo' mancare: allora resta l'inglese)
const X=typeof JPX==='undefined'?null:JPX;
const plot=w=>jp&&X&&X.plot[w.slug]||w.plot||'';
const quote=w=>jp&&X&&X.quote[w.slug]||w.quote||'';
const places=s=>jp?String(s||'').split(', ').map(t).join('、'):s;
const date=s=>{if(!jp||!s)return s;const m=/^(\w+) (\d+), (\d{4})(?: \((.+)\))?$/.exec(s);return m?`${m[3]}年${MONTHS.indexOf(m[1])+1}月${+m[2]}日${m[4]?'（'+t(m[4])+'）':''}`:s};
return {sub,plot,quote,places,date,esc,pretty,t,onLang,setLang,isJp:()=>jp,url,img,open,close,isOpen,CATS};
})();
