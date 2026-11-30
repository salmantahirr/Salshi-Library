'use strict';
const $ = (id) => document.getElementById(id);
const palettes = [
  ['#e5ad96','#4d3043','✳'],['#aaa2ed','#29264b','✦'],['#a9d6c0','#214940','◇'],
  ['#d5ba84','#503e31','☼'],['#b8d0ed','#284661','✺'],['#e0b2cf','#52344f','✧'],
  ['#b7a5da','#332c57','❈'],['#e6ccac','#574333','☾']
];
const preview = [
  {id:'demo-1',title:'The Creative Mind',category:'Creativity',author:'Your next discovery',date:'2026-11-29',demo:true},
  {id:'demo-2',title:'Beyond the Horizon',category:'Stories',author:'Your next discovery',date:'2026-11-28',demo:true},
  {id:'demo-3',title:'Notes on Tomorrow',category:'Technology',author:'Your next discovery',date:'2026-11-27',demo:true},
  {id:'demo-4',title:'The Quiet Garden',category:'Lifestyle',author:'Your next discovery',date:'2026-11-26',demo:true},
  {id:'demo-5',title:'Little Big Ideas',category:'Education',author:'Your next discovery',date:'2026-11-25',demo:true},
  {id:'demo-6',title:'Paths to Wonder',category:'Travel',author:'Your next discovery',date:'2026-11-24',demo:true}
];
const state = {books:[], category:'All books',view:'all',sort:'recent',layout:'grid',search:'',demo:false};
let favorites = new Set();
try { favorites = new Set(JSON.parse(localStorage.getItem('salshi-library-favorites')||'[]')); } catch {}
const escapeHTML = (value) => String(value??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories = () => [...new Set(state.books.map(b => b.category || 'General'))].sort((a,b)=>a.localeCompare(b));
function dateValue(book){ const value = Date.parse(book.date||''); return Number.isFinite(value)?value:0; }
function palette(book){let h=0; for(const c of book.id||book.title) h=((h*31)+c.charCodeAt(0))>>>0;return palettes[h%palettes.length];}
function saveFavorites(){ try{localStorage.setItem('salshi-library-favorites',JSON.stringify([...favorites]));}catch{} }
function renderNavigation(){
  const counts = categories();
  $('sidebarCount').textContent = state.books.length;
  $('sidebarCategories').innerHTML = `<button class="category-nav-item ${state.category==='All books'?'active':''}" data-category="All books"><span class="category-dot" style="background:#a89bff"></span> All books <span>${state.books.length}</span></button>` + counts.map((name,i)=>`<button class="category-nav-item ${state.category===name?'active':''}" data-category="${escapeHTML(name)}"><span class="category-dot" style="background:${palettes[i%palettes.length][0]}"></span>${escapeHTML(name)}<span>${state.books.filter(b=>b.category===name).length}</span></button>`).join('');
  $('chips').innerHTML = ['All books',...counts].map(c=>`<button class="chip ${state.category===c?'active':''}" data-category="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join('');
  document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.view===state.view));
}
function filtered(){
  let result=state.books.filter(b=>{
    if(state.view==='favorites'&&!favorites.has(b.id)) return false;
    if(state.category!=='All books'&&b.category!==state.category) return false;
    const query=state.search.toLowerCase().trim();
    return !query||[b.title,b.category,b.author,b.filename].some(v=>String(v||'').toLowerCase().includes(query));
  });
  return result.sort((a,b)=>state.sort==='title'?a.title.localeCompare(b.title):state.sort==='category'?a.category.localeCompare(b.category):dateValue(b)-dateValue(a));
}
function card(book){
  const [bg,fg,symbol]=palette(book);
  const fav=favorites.has(book.id);
  return `<article class="book-card" data-id="${escapeHTML(book.id)}"><div class="cover-outer" data-open="${escapeHTML(book.id)}" role="button" tabindex="0" aria-label="Read ${escapeHTML(book.title)}"><div class="book-cover" style="background:${bg};color:${fg}"><span class="cover-category">${escapeHTML(book.category)}</span><span class="cover-title">${escapeHTML(book.title)}</span><span class="cover-flourish">${symbol}</span><span class="cover-author">SALSHI LIBRARY</span></div></div><div class="book-card-body"><span class="book-tag">✦ ${escapeHTML(book.category)}</span><h3 class="book-card-title" title="${escapeHTML(book.title)}">${escapeHTML(book.title)}</h3><p class="book-card-subtitle">${escapeHTML(book.author || (book.demo?'Preview edition':'PDF document'))}</p><div class="book-card-bottom"><span class="book-format"><span>▣</span> ${book.demo?'PREVIEW':'PDF'}${book.sizeText?' · '+escapeHTML(book.sizeText):''}</span><div class="book-actions"><button class="favorite-button ${fav?'is-favorite':''}" data-favorite="${escapeHTML(book.id)}" aria-label="${fav?'Remove from':'Add to'} favorites" title="Favorite">${fav?'♥':'♡'}</button><button class="book-open-button" data-open="${escapeHTML(book.id)}" title="Read book" aria-label="Read ${escapeHTML(book.title)}">↗</button></div></div></div></article>`;
}
function render(){
  $('bookCount').textContent=state.demo?'0':state.books.length;
  $('categoryCount').textContent=state.demo?'0':categories().length;
  $('favoriteCount').textContent=state.demo?'0':state.books.filter(b=>favorites.has(b.id)).length;
  $('sectionTitle').firstChild.textContent=state.view==='favorites'?'Your favorites ':state.view==='recent'?'Recently added ':'Your bookshelf ';
  const books=filtered(); $('totalChip').textContent=books.length;
  $('bookGrid').innerHTML=books.map(card).join('');
  $('bookGrid').classList.toggle('list-view',state.layout==='list');
  $('previewBanner').hidden=!state.demo;
  $('emptyState').hidden=books.length>0;
  if(!books.length){
    $('emptyTitle').textContent=state.search?'No matching books':state.view==='favorites'?'No favorites yet':'Your bookshelf is waiting';
    $('emptyDescription').textContent=state.search?'Try another search term.':state.view==='favorites'?'Tap the heart on any book to save it here.':'Upload your first PDF to the books folder on GitHub. It will appear here automatically.';
  }
  renderNavigation();
}
function selectView(view){state.view=view;state.category='All books';if(view==='recent')state.sort='recent';$('sortSelect').value=state.sort;render();closeMobile();$('collection').scrollIntoView({behavior:'smooth',block:'start'});}
function closeMobile(){ $('sidebar').classList.remove('open');$('scrim').hidden=true; }
function openBook(id){
  const book=state.books.find(b=>b.id===id);if(!book)return;
  if(book.demo){
    $('previewBanner').scrollIntoView({behavior:'smooth',block:'center'});
    $('previewBanner').animate([{outline:'2px solid #c8b8ff'},{outline:'2px solid transparent'}],{duration:1200});
    return;
  }
  // URLs are generated from relative paths in the checked-in catalog, not user text.
  const url=book.url;
  if(typeof url!=='string'||!url.startsWith('books/')||!url.toLowerCase().endsWith('.pdf')||url.includes('..')||url.includes('\\'))return;
  $('readerTitle').textContent=book.title;
  $('readerMeta').textContent=`${book.category} · PDF document`;
  $('downloadLink').href=url;
  $('downloadLink').setAttribute('download',book.filename||'book.pdf');
  $('openLink').href=url;
  $('pdfFrame').src=url+'#toolbar=1&navpanes=0';
  $('reader').hidden=false;document.body.style.overflow='hidden';$('closeReader').focus();
}
function closeReader(){ $('reader').hidden=true;$('pdfFrame').src='about:blank';document.body.style.overflow=''; }
document.addEventListener('click',(e)=>{
  const nav=e.target.closest('[data-view]');if(nav){selectView(nav.dataset.view);return;}
  const category=e.target.closest('[data-category]');if(category){state.category=category.dataset.category;state.view='all';render();closeMobile();return;}
  const fav=e.target.closest('[data-favorite]');if(fav){const id=fav.dataset.favorite;if(state.demo)return;if(favorites.has(id))favorites.delete(id);else favorites.add(id);saveFavorites();render();return;}
  const opened=e.target.closest('[data-open]');if(opened){openBook(opened.dataset.open);return;}
});
document.addEventListener('keydown',(e)=>{
  if(e.key==='Escape'){closeReader();closeMobile();}
  if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();$('searchInput').focus();}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-open]')){e.preventDefault();openBook(e.target.dataset.open);}
});
$('searchInput').addEventListener('input',e=>{state.search=e.target.value;render();});
$('sortSelect').addEventListener('change',e=>{state.sort=e.target.value;render();});
$('gridBtn').addEventListener('click',()=>{state.layout='grid';$('gridBtn').classList.add('selected');$('listBtn').classList.remove('selected');render();});
$('listBtn').addEventListener('click',()=>{state.layout='list';$('listBtn').classList.add('selected');$('gridBtn').classList.remove('selected');render();});
$('menuToggle').addEventListener('click',()=>{$('sidebar').classList.add('open');$('scrim').hidden=false;});
$('scrim').addEventListener('click',closeMobile);
$('exploreBtn').addEventListener('click',()=>$('collection').scrollIntoView({behavior:'smooth'}));
$('closeReader').addEventListener('click',closeReader);
$('reader').addEventListener('click',(e)=>{if(e.target===$('reader'))closeReader();});
$('resetFilters').addEventListener('click',()=>{state.search='';state.view='all';state.category='All books';$('searchInput').value='';render();});
$('year').textContent=new Date().getFullYear();
async function init(){
  try {
    const response=await fetch('catalog.json',{cache:'no-store'});
    if(!response.ok)throw new Error('Catalog not available');
    const data=await response.json();
    if(!Array.isArray(data.books))throw new Error('Invalid catalog');
    state.demo=data.books.length===0;
    state.books=state.demo?preview:data.books.filter(b=>b&&typeof b.id==='string'&&typeof b.title==='string'&&typeof b.category==='string'&&typeof b.url==='string');
    $('syncState').textContent=state.demo?'Preview mode':'Collection synced';
  }catch(error){
    state.demo=true;state.books=preview;
    $('syncState').textContent='Preview mode';
    console.warn('Could not load catalog:',error);
  }
  render();
}
init();
