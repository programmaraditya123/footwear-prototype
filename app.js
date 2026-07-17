(() => {
  'use strict';
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const toast = (message, type = '') => { const old = $('.lux-toast'); if (old) old.remove(); const el = document.createElement('div'); el.className = `lux-toast ${type}`; el.setAttribute('role','status'); el.textContent = message; document.body.append(el); setTimeout(() => el.remove(), 2800); };
  document.body.dataset.page=page.replace('.html','');document.body.classList.add('lux-page');
  $$('img').forEach((img,i)=>{if(i>0&&!img.hasAttribute('loading'))img.loading='lazy';img.decoding='async';});

  // Make the prototype work from a local folder as well as a web server.
  $$('a[href^="/"]').forEach(a => a.setAttribute('href', a.getAttribute('href').replace(/^\//, '') || 'index.html'));
  const destinations = {home:'index.html',shop:'shop.html',categories:'shop.html',about:'about.html',wishlist:'wishlist.html',contact:'contact.html',profile:'login.html',login:'login.html','about us':'about.html'};
  $$('a[href="#"], a:not([href])').forEach(a => { const label = a.textContent.trim().toLowerCase(); const key = Object.keys(destinations).find(k => label === k || label.includes(k)); if (key) a.href = destinations[key]; });
  $$('a').forEach(a => { if (/LUXE STEP/i.test(a.textContent) && (a.getAttribute('href') === '#' || !a.getAttribute('href'))) a.href='index.html'; });
  $$('nav a,header a').forEach(a=>{const href=(a.getAttribute('href')||'').split('?')[0].replace(/^\//,'');if(href===page||(page==='index.html'&&href==='')){a.setAttribute('aria-current','page');}});

  // Home calls-to-action and category cards.
  if (page === 'index.html') {
    $$('button').forEach(b => { const t=b.textContent.trim().toLowerCase(); if(t.includes('browse collection')) b.onclick=()=>location.href='shop.html'; if(t.includes('visit store')) b.onclick=()=>location.href='contact.html#visit'; });
    $$('h3').forEach(h => { if(['men','women','sports','kids'].includes(h.textContent.trim().toLowerCase())) { const card=h.closest('.group'); if(card){ card.tabIndex=0; card.setAttribute('role','link'); card.onclick=()=>location.href=`shop.html?category=${encodeURIComponent(h.textContent.trim())}`; card.onkeydown=e=>{if(e.key==='Enter')card.click();}; } } });
  }

  // Global search affordances.
  const searchTriggers = $$('button,span').filter(el => el.textContent.trim().toLowerCase()==='search');
  if(searchTriggers.length){ const modal=document.createElement('div'); modal.className='lux-search'; modal.hidden=true; modal.innerHTML='<div class="lux-search-card"><input type="search" aria-label="Search products" placeholder="Search shoes, categories, styles…"><p>Press Enter to search · Escape to close</p></div>'; document.body.append(modal); const input=$('input',modal); searchTriggers.forEach(el=>{ el.style.cursor='pointer'; el.onclick=()=>{modal.hidden=false;setTimeout(()=>input.focus(),0);}; }); modal.onclick=e=>{if(e.target===modal)modal.hidden=true;}; input.onkeydown=e=>{if(e.key==='Enter'&&input.value.trim())location.href=`shop.html?q=${encodeURIComponent(input.value.trim())}`;}; document.addEventListener('keydown',e=>{if(e.key==='Escape')modal.hidden=true;}); }

  // Forms become usable prototype flows with validation and persistence.
  $$('form').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = Object.fromEntries(new FormData(form).entries());
    if (page === 'login.html') { write('luxeUser',{name:data.name||data.email||'Member'}); toast('Welcome back. You are signed in.','success'); setTimeout(()=>location.href='index.html',700); }
    else if (page === 'signup.html') { write('luxeUser',{name:data.name||data.email||'Member'}); toast('Account created successfully.','success'); setTimeout(()=>location.href='index.html',700); }
    else if (page === 'contact.html') { const messages=read('luxeMessages',[]); messages.push({...data,createdAt:new Date().toISOString()}); write('luxeMessages',messages); toast('Message sent — we’ll get back to you shortly.','success'); form.reset(); }
    else if (page === 'addproduct.html') { const products=read('luxeProducts',[]); products.push({...data,id:Date.now()}); write('luxeProducts',products); toast('Product saved to inventory.','success'); setTimeout(()=>location.href='admin.html',700); }
    else { toast('Saved successfully.','success'); }
  }));

  // Password visibility controls.
  $$('input[type="password"]').forEach(input => { const btn=input.parentElement?.querySelector('button[type="button"]'); if(btn) btn.onclick=()=>{ input.type=input.type==='password'?'text':'password'; const icon=btn.querySelector('.material-symbols-outlined'); if(icon)icon.textContent=input.type==='password'?'visibility':'visibility_off'; }; });

  // Wishlist: add/remove and move-to-bag interactions persist across pages.
  const wishlist = read('luxeWishlist', []);
  if (page === 'shop.html' || page === 'productdetails.html') $$('button').filter(b=>/favorite|wishlist/i.test(b.textContent)||b.querySelector('[data-icon="favorite"]')).forEach((btn,i)=>{ btn.onclick=()=>{ const title=btn.closest('.group,section,main')?.querySelector('h2,h3,h4')?.textContent?.trim()||`Luxe Step style ${i+1}`; const list=read('luxeWishlist',[]); if(!list.includes(title))list.push(title); write('luxeWishlist',list); toast(`${title} added to wishlist.`,'success'); }; });
  if(page==='shop.html'){
    const panel=$('#shop-filters'), backdrop=$('.shop-filter-backdrop'), trigger=$('.shop-filter-trigger'), count=$('.shop-filter-count'), result=$('.shop-results-count'), price=$('#price-filter'), output=$('#price-output');
    const cards=$$('.group', $('.shop-layout')).filter(x=>x.querySelector('h3')&&x.querySelector('.font-price-display'));
    const open=()=>{panel?.classList.add('is-open');backdrop?.classList.add('is-open');document.body.classList.add('filters-open');trigger?.setAttribute('aria-expanded','true');};
    const close=()=>{panel?.classList.remove('is-open');backdrop?.classList.remove('is-open');document.body.classList.remove('filters-open');trigger?.setAttribute('aria-expanded','false');};
    trigger?.addEventListener('click',open);$$('[data-filter-close]').forEach(x=>x.addEventListener('click',close));
    const apply=()=>{const checks=$$('input[data-filter]:checked',panel);const terms=checks.map(x=>x.value);const max=Number(price?.value||250);let visible=0;cards.forEach(card=>{const text=card.textContent.toLowerCase();const amount=Number(card.querySelector('.font-price-display')?.textContent.replace(/[^0-9.]/g,''));const termMatch=!terms.length||terms.some(t=>text.includes(t)||(t==='formal'&&/oxford|loafer/.test(text))||(t==='running'&&/runner/.test(text))||(t==='casual'&&/chelsea|sneaker/.test(text)));const show=amount<=max&&termMatch;card.hidden=!show;if(show)visible++;});result.textContent=`Showing ${visible} product${visible===1?'':'s'}`;if(count){count.textContent=String(checks.length+(max<250?1:0));count.hidden=count.textContent==='0';}if(output)output.textContent=`$${max}`;};
    $$('input[data-filter]',panel).forEach(x=>x.addEventListener('change',apply));price?.addEventListener('input',apply);
    const sizes=$$('.grid button',panel);sizes.forEach(btn=>{btn.setAttribute('aria-pressed',String(btn.classList.contains('bg-primary')));btn.addEventListener('click',()=>{const active=btn.getAttribute('aria-pressed')==='true';sizes.forEach(x=>x.setAttribute('aria-pressed','false'));btn.setAttribute('aria-pressed',String(!active));});});
    $('.shop-clear-filters')?.addEventListener('click',()=>{$$('input[data-filter]',panel).forEach(x=>x.checked=false);if(price)price.value='250';sizes.forEach(x=>x.setAttribute('aria-pressed','false'));apply();});
    const sorter=$('.shop-actions select'), grid=cards[0]?.parentElement;sorter?.addEventListener('change',()=>{const mode=sorter.value;const sorted=[...cards].sort((a,b)=>{const pa=Number(a.querySelector('.font-price-display')?.textContent.replace(/[^0-9.]/g,'')),pb=Number(b.querySelector('.font-price-display')?.textContent.replace(/[^0-9.]/g,''));if(mode.includes('Low to High'))return pa-pb;if(mode.includes('High to Low'))return pb-pa;return 0;});sorted.forEach(card=>grid?.append(card));});
    const category=new URLSearchParams(location.search).get('category');if(category){const box=$(`input[value="${category.toLowerCase()}"]`,panel);if(box)box.checked=true;}apply();
  }
  if(page==='wishlist.html'){
    $$('button[aria-label="Remove item"]').forEach(btn=>btn.onclick=()=>{ const card=btn.closest('article,.group,div[class*="rounded"]'); card?.remove(); toast('Item removed from wishlist.'); });
    $$('button').filter(b=>/add to (bag|cart)/i.test(b.textContent)).forEach(btn=>btn.onclick=()=>{ const cart=read('luxeCart',[]); cart.push({name:btn.closest('article,.group,div')?.querySelector('h2,h3,h4')?.textContent||'Footwear',qty:1});write('luxeCart',cart);toast('Added to your bag.','success'); });
  }
  if(page==='productdetails.html'){
    $$('button').filter(b=>/add to (bag|cart)/i.test(b.textContent)).forEach(btn=>btn.onclick=()=>{const selected=$$('button').find(b=>/border-2 border-primary/.test(b.className)&&/^\d/.test(b.textContent.trim()));const cart=read('luxeCart',[]);cart.push({name:$('h1')?.textContent||'Premium footwear',size:selected?.textContent.trim()||'9',qty:1});write('luxeCart',cart);toast('Added to your bag.','success');});
    $$('button.h-12').filter(b=>/^\d/.test(b.textContent.trim())&&!b.disabled).forEach(btn=>btn.onclick=()=>{ $$('button.h-12').forEach(x=>x.classList.remove('border-2','border-primary','bg-surface-container'));btn.classList.add('border-2','border-primary','bg-surface-container'); });
  }

  // Admin prototype interactions.
  if(['admin.html','categorymanagement.html'].includes(page)) $$('button').filter(b=>b.title==='Delete'||/delete/i.test(b.textContent)).forEach(btn=>btn.onclick=()=>{ const row=btn.closest('tr,article,.group,div[class*="rounded"]'); if(row&&confirm('Remove this item?')){row.remove();toast('Item removed.');} });
  $$('button').filter(b=>/^log\s*out$/i.test(b.textContent.trim())||/logout/i.test(b.textContent)).forEach(btn=>btn.onclick=()=>{localStorage.removeItem('luxeUser');location.href='login.html';});

  // Newsletter and non-page placeholder links provide clear feedback.
  $$('button').filter(b=>/^join$/i.test(b.textContent.trim())).forEach(btn=>btn.onclick=()=>{const input=btn.parentElement?.querySelector('input');if(input?.value&&input.checkValidity())toast('You’re on the list. Welcome to Luxe Step.','success');else input?.reportValidity();});
  const reveals=$$('[data-reveal]');if(reveals.length){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.12});reveals.forEach(el=>observer.observe(el));}
  $$('main section, main>div').forEach((el,i)=>{if(i>0&&!el.hasAttribute('data-reveal')&&!el.closest('form'))el.classList.add('lux-auto-reveal');});
  if($('.lux-auto-reveal')){const autoObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');autoObserver.unobserve(entry.target);}}),{threshold:.06});$$('.lux-auto-reveal').forEach(el=>autoObserver.observe(el));}
  $$('button,.bg-primary').forEach(el=>el.addEventListener('pointerdown',e=>{const r=document.createElement('span');r.className='lux-ripple';const box=el.getBoundingClientRect();r.style.left=`${e.clientX-box.left}px`;r.style.top=`${e.clientY-box.top}px`;el.append(r);setTimeout(()=>r.remove(),550);}));
  window.addEventListener('pageshow',()=>document.body.classList.add('lux-ready'));
  $$('a[href="#"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();toast('This section is included in the full commerce release.');}));
})();
