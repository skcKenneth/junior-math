(() => {
  const form = document.getElementById('pack-filters');
  if (!form) return;
  const results = document.getElementById('pack-count');
  const cards = Array.from(document.querySelectorAll('#lesson-packs [data-classroom-card]'));
  const zh = document.documentElement.lang.startsWith('zh');
  const fields = ['year','volume','topic'];
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const rows = cards.map(card => ({card, text:norm([card.dataset.topic,card.dataset.classroomCard,
    card.querySelector('[data-practice-source-navigation]').textContent].join(' '))}));

  function refresh(save) {
    const data = new FormData(form);
    const terms = norm(data.get('topic')).split(' ').filter(Boolean);
    let n = 0;
    for (const {card, text} of rows) {
      const match = (!data.get('year') || card.dataset.year === data.get('year')) &&
                    (!data.get('volume') || card.dataset.volume === data.get('volume')) &&
                    terms.every(t=>text.includes(t));
      card.hidden = !match;
      if (match) n++;
    }
    results.textContent = n ? (zh ? '共 '+n+' 套課堂包' : n+' of '+cards.length+' packs') :
      zh ? '未有符合條件的課堂包。請更改課題或重設篩選。' : 'No matching packs. Try another topic or reset the filters.';
    if (save) {
      const url = new URL(location.href);
      for (const key of fields) {
        const value = data.get(key).trim();
        if (value) url.searchParams.set(key,value);
        else url.searchParams.delete(key);
      }
      history.replaceState(history.state,'',url);
    }
    const language = document.querySelector('[data-language-switch]');
    if (language) {
      const dest = new URL(language.href);
      dest.search = location.search;
      language.href = dest.href;
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const inquiry = params.get('route') === 'inquiry';
    for (const card of cards) {
      const links = card.querySelector('.pack-actions');
      const alternate = links.querySelector('a[href*="?route=inquiry"]');
      if ((links.firstElementChild === alternate) !== inquiry) {
        links.prepend(links.children[1]);
        links.firstElementChild.textContent += ' →';
        links.children[1].textContent = links.children[1].textContent.replace(' →','');
      }
    }
    for (const key of fields) {
      const field = form.elements.namedItem(key);
      field.value = (params.get(key)||'').slice(0,96);
      if (field.selectedIndex === -1) field.selectedIndex = 0;
    }
    refresh(false);
  }
  form.addEventListener('input',()=>refresh(true));
  form.addEventListener('submit',e=>{e.preventDefault(); refresh(true)});
  form.addEventListener('reset',()=>setTimeout(()=>refresh(true),0));
  addEventListener('popstate',restore);
  addEventListener('pageshow',restore);
  form.hidden = false;
  restore();
})();
