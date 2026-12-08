'use strict';
(() => {
  const slides = window.DECK_DATA || [];
  const stage = document.getElementById('slideStage');
  const counter = document.getElementById('slideCounter');
  const progress = document.getElementById('progressFill');
  const previous = document.getElementById('previousButton');
  const next = document.getElementById('nextButton');
  const indexOverlay = document.getElementById('indexOverlay');
  const indexGrid = document.getElementById('indexGrid');
  const indexButton = document.getElementById('indexButton');
  const closeIndex = document.getElementById('closeIndex');
  const fullscreenButton = document.getElementById('fullscreenButton');
  const brandHome = document.getElementById('brandHome');
  const pad = n => String(n).padStart(2, '0');
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let active = 0;
  let returnFocus = null;
  let touchStartX = null;

  function renderStats(items) {
    if (!items?.length) return '';
    return `<div class="stat-grid">${items.map(([value,label],i)=>`<button class="stat-card" type="button" data-stat="${i}" aria-pressed="false"><strong class="stat-value">${escapeHTML(value)}</strong><span class="stat-label">${escapeHTML(label)}</span></button>`).join('')}</div><p class="stat-explainer" id="statExplainer" aria-live="polite">Select a figure to highlight its comparison.</p>`;
  }
  function renderFacts(facts, paragraphs) {
    if (!facts?.length) return '';
    return `<div class="fact-grid">${facts.map((fact,i)=>`<details class="fact-card"><summary><span class="fact-index">${pad(i+1)}</span><span>${escapeHTML(fact)}</span></summary><p>${escapeHTML(paragraphs?.[Math.min(i, (paragraphs?.length||1)-1)] || 'This factor is identified in the supplied research document.')}</p></details>`).join('')}</div>`;
  }
  function renderParagraphs(paragraphs) {
    if (!paragraphs?.length) return '';
    return `<div class="slide-paragraphs">${paragraphs.map(p=>`<p>${escapeHTML(p)}</p>`).join('')}</div>`;
  }
  function renderReferences(list, offset=0) {
    return `<div class="reference-grid">${list.map(([citation,url],i)=>`<article class="reference-item"><span class="reference-index">${pad(offset+i+1)}</span><p>${escapeHTML(citation)}${url?` <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">SOURCE ↗</a>`:''}</p></article>`).join('')}</div>`;
  }
  function renderSlide(slide, index) {
    const cover = slide.kind === 'cover';
    const refs = slide.kind === 'references';
    const classes = ['slide', cover?'cover':'', refs?'references':''].filter(Boolean).join(' ');
    if (cover) {
      return `<article class="${classes}" data-slide="${index}" aria-label="Title slide">
        <div class="cover-topline"><span>THE PHILIPPINES / 2026</span><span>AN INTERACTIVE PRESENTATION</span></div>
        <img class="cover-image" src="${escapeHTML(slide.image)}" alt="${escapeHTML(slide.alt)}" loading="eager">
        <div class="cover-content"><p class="slide-kicker">${escapeHTML(slide.category)}</p><h1 class="cover-title">UNEMPLOY<span>MENT.</span></h1><p class="cover-subtitle">${escapeHTML(slide.intro)}</p><div class="cover-actions"><button class="start-button" type="button" data-start>START PRESENTATION&nbsp; ↗</button><span class="text-hint">16 SLIDES&nbsp; · &nbsp;USE ARROW KEYS TO MOVE</span></div></div>
        <div class="cover-bottom"><span>INFORMATION / MEDIA / SOCIETY</span><span>01 — 16</span></div>
      </article>`;
    }
    const paragraphs = slide.paragraphs || [];
    const content = refs ? renderReferences(slide.references, index===14?0:10) : `${renderStats(slide.stats)}${renderParagraphs(paragraphs)}${slide.callout?`<blockquote class="callout">${escapeHTML(slide.callout)}</blockquote>`:''}${renderFacts(slide.facts,paragraphs)}`;
    const image = slide.image ? `<figure class="slide-visual"><img src="${escapeHTML(slide.image)}" alt="${escapeHTML(slide.alt||'')}" loading="lazy"><span class="visual-number">${pad(index+1)} / ${pad(slides.length)}</span><figcaption class="slide-caption">${escapeHTML(slide.category)}</figcaption></figure>` : '';
    return `<article class="${classes}" data-slide="${index}" aria-label="Slide ${index+1}">
      <div class="slide-copy"><p class="slide-kicker">${escapeHTML(slide.category)}</p><h2 class="slide-title">${escapeHTML(slide.title)}</h2><p class="slide-intro">${escapeHTML(slide.intro||'')}</p>${content}<p class="source-note">${escapeHTML(slide.source||'')}</p></div>${image}
    </article>`;
  }
  function buildDeck() {
    stage.innerHTML = slides.map(renderSlide).join('');
    indexGrid.innerHTML = slides.map((slide,i)=>`<button class="index-card" type="button" data-jump="${i}" aria-current="${i===active?'true':'false'}"><span>${pad(i+1)} / ${escapeHTML(slide.category)}</span><strong>${escapeHTML(slide.shortTitle||slide.title)}</strong></button>`).join('');
    update();
  }
  function update() {
    [...stage.children].forEach((el,i)=>{el.classList.toggle('is-active',i===active);el.setAttribute('aria-hidden',i===active?'false':'true');});
    [...indexGrid.children].forEach((el,i)=>el.setAttribute('aria-current',i===active?'true':'false'));
    counter.textContent=`${pad(active+1)} / ${pad(slides.length)}`;
    progress.style.width=`${((active+1)/slides.length)*100}%`;
    previous.disabled=active===0; next.disabled=active===slides.length-1;
  }
  function goTo(index) { active=Math.max(0,Math.min(slides.length-1,index)); update(); }
  function move(delta) { goTo(active+delta); }
  function openIndex() { returnFocus=document.activeElement; indexOverlay.classList.add('is-open');indexOverlay.setAttribute('aria-hidden','false');closeIndex.focus(); }
  function hideIndex() { indexOverlay.classList.remove('is-open');indexOverlay.setAttribute('aria-hidden','true');if(returnFocus?.focus)returnFocus.focus(); }
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (error) { fullscreenButton.textContent='FULLSCREEN UNAVAILABLE'; }
  }
  stage.addEventListener('click',event=>{
    if(event.target.closest('[data-start]')) { move(1); return; }
    const stat=event.target.closest('[data-stat]');
    if(stat){const cards=[...stat.parentElement.querySelectorAll('.stat-card')];cards.forEach(c=>{c.classList.toggle('is-selected',c===stat);c.setAttribute('aria-pressed',c===stat?'true':'false');});const explainer=document.getElementById('statExplainer');if(explainer){const label=stat.querySelector('.stat-label')?.textContent||'';explainer.textContent=`Selected figure: ${label.toLowerCase()}. Compare it with the other reporting periods shown.`;} }
  });
  indexGrid.addEventListener('click',event=>{const button=event.target.closest('[data-jump]');if(!button)return;goTo(Number(button.dataset.jump));hideIndex();});
  previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));indexButton.addEventListener('click',openIndex);closeIndex.addEventListener('click',hideIndex);fullscreenButton.addEventListener('click',toggleFullscreen);
  brandHome.addEventListener('click',event=>{event.preventDefault();goTo(0);});
  indexOverlay.addEventListener('click',event=>{if(event.target===indexOverlay)hideIndex();});
  document.addEventListener('keydown',event=>{
    if(indexOverlay.classList.contains('is-open')){if(event.key==='Escape')hideIndex();return;}
    if(['ArrowRight','PageDown',' '].includes(event.key)){event.preventDefault();move(1);}
    if(['ArrowLeft','PageUp'].includes(event.key)){event.preventDefault();move(-1);}
    if(event.key==='Home'){event.preventDefault();goTo(0);}
    if(event.key==='End'){event.preventDefault();goTo(slides.length-1);}
    if(event.key.toLowerCase()==='i'){openIndex();}
    if(event.key.toLowerCase()==='f'){toggleFullscreen();}
  });
  stage.addEventListener('touchstart',event=>{touchStartX=event.changedTouches[0].clientX;},{passive:true});
  stage.addEventListener('touchend',event=>{if(touchStartX===null)return;const delta=event.changedTouches[0].clientX-touchStartX;if(Math.abs(delta)>55)move(delta<0?1:-1);touchStartX=null;},{passive:true});
  document.addEventListener('fullscreenchange',()=>document.body.classList.toggle('is-fullscreen',Boolean(document.fullscreenElement)));
  const glow=document.querySelector('.cursor-glow');
  window.addEventListener('pointermove',event=>{if(!glow||event.pointerType!=='mouse')return;glow.style.left=`${event.clientX}px`;glow.style.top=`${event.clientY}px`;glow.style.opacity='.8';},{passive:true});
  window.addEventListener('pointerleave',()=>{if(glow)glow.style.opacity='0';});
  buildDeck();
})();
