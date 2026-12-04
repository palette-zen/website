(()=>{
const menu=document.querySelector('[data-menu]'),nav=document.querySelector('[data-nav]');
if(menu&&nav){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});}
const root=document.documentElement;const current=root.lang&&root.lang.toLowerCase().startsWith('de')?'de':'en';
let saved='';try{saved=localStorage.getItem('pz_lang')||'';}catch(e){}
const browser=(navigator.languages&&navigator.languages[0])||navigator.language||'en';const wanted=(saved||browser).toLowerCase().startsWith('de')?'de':'en';
document.querySelectorAll('[data-lang-choice]').forEach(a=>a.addEventListener('click',()=>{try{localStorage.setItem('pz_lang',a.getAttribute('data-lang-choice'));}catch(e){}}));
const offer=document.querySelector('[data-lang-offer]');if(offer&&!saved&&wanted!==current){offer.classList.add('show');const close=offer.querySelector('[data-lang-dismiss]');if(close)close.addEventListener('click',()=>offer.classList.remove('show'));}
const socialMap=[['instagram.com','instagram.svg','Instagram'],['tiktok.com','tiktok.svg','TikTok'],['facebook.com','facebook.svg','Facebook']];
document.querySelectorAll('.socials a').forEach(a=>{if(a.querySelector('.social-logo'))return;const match=socialMap.find(([host])=>(a.href||'').includes(host));if(!match)return;const img=document.createElement('img');img.src='/assets/icons/'+match[1];img.alt='';img.className='social-logo';img.setAttribute('aria-hidden','true');a.prepend(img);a.setAttribute('aria-label',match[2]);});

function amazonMeta(a){
  let u;try{u=new URL(a.href,location.href)}catch(e){return null}
  if(!/(^|\.)amazon\./i.test(u.hostname)||!u.pathname.includes('/dp/')) return null;
  const asin=(u.pathname.match(/\/dp\/([A-Z0-9]+)/i)||[])[1]||'';
  const card=a.closest('[data-book-card],.card');
  const title=(card?.querySelector('h3')?.textContent||document.querySelector('main h1')?.textContent||document.title||'').trim().replace(/\s+/g,' ');
  const parts=location.pathname.split('/').filter(Boolean);
  const isDetail=/\/(books|buecher)\/[^/]+\/?$/i.test(location.pathname)&&!/(coming-soon|demnaechst)/i.test(location.pathname);
  const slug=isDetail?(parts[parts.length-1]||''):(card?.dataset?.slug||'');
  const placement=isDetail?'book_detail':(card?'book_catalogue':'other');
  return {book_title:title,book_slug:slug,book_language:current,amazon_asin:asin,placement,link_url:u.href,link_domain:u.hostname};
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a)return;
  const meta=amazonMeta(a);if(!meta)return;
  if(typeof window.pzTrack==='function') window.pzTrack('amazon_click',meta);
});

const q=document.querySelector('[data-book-search]');const chips=[...document.querySelectorAll('[data-filter]')];const cards=[...document.querySelectorAll('[data-book-card]')];const count=document.querySelector('[data-count]');let active='all';
function render(){if(!cards.length)return;const s=(q?.value||'').trim().toLowerCase();let n=0;cards.forEach(c=>{const cats=(c.dataset.categories||'').split('|');const text=(c.dataset.search||'').toLowerCase();const ok=(active==='all'||cats.includes(active))&&(!s||text.includes(s));c.classList.toggle('hidden',!ok);if(ok)n++;});if(count)count.textContent=`${n} / ${cards.length}`;}
chips.forEach(b=>b.addEventListener('click',()=>{chips.forEach(x=>x.classList.remove('active'));b.classList.add('active');active=b.dataset.filter;render();}));if(q)q.addEventListener('input',render);render();
})();
