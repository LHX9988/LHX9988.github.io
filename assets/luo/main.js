/* No frameworks or requests. The HTML is the single source of publication data. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;

  // Navigation and display preferences
  const theme = $('#theme');
  const updateLabel = () => theme.setAttribute('aria-label',
    root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('hl-theme', root.dataset.theme); } catch (_) {}
    updateLabel();
  });
  updateLabel();
  const menu = $('#menu'), nav = $('#navigation');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', event => {
    const open = !nav.classList.contains('open');
    toggleMenu(open);
    if (open && event.detail === 0) nav.querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.mast')) toggleMenu(false);
  });
  const anchors = $$('#navigation a');
  const sections = anchors.map(a => $(a.hash));
  let pending = false;
  function highlight() {
    let active = 0;
    const line = $('.mast').offsetHeight + 55;
    sections.forEach((s,i) => { if (s.getBoundingClientRect().top <= line) active = i; });
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 3) active = sections.length - 1;
    anchors.forEach((a,i) => {
      if (active === i) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    pending = false;
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(highlight); }
  }
  window.addEventListener('scroll', schedule, { passive:true });
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);

  // The bibliography may be omitted at build time. Navigation and printing still run.
  if ($('#works')) {
    // The entire collection remains readable without JavaScript.
    const search = $('#search'), year = $('#year'), more = $('#load-more');
    const topics = $$('[data-topic]'), tag = $('#topic'), controls = $$('.filters button');
    const info = $('.filter-info'), status = $('#status');
    const normal = s => s.toLowerCase().normalize('NFKC').replace(/[–—‐‑]/g,'-');
    const works = $$('#works > li').map((li,i) => {
      const get = selector => li.querySelector(selector).textContent.trim();
      const item = {
        li, type:li.dataset.type, year:li.dataset.year,
        topics:li.dataset.topics.split(' '), selected:li.hasAttribute('data-selected'),
        title:get('h3'), authors:get('.authors'), venue:get('.source span'),
        url:li.querySelector('h3 a')?.getAttribute('href') || '',
        text:normal(li.textContent), id:i+1
      };
      if (typeof $('#citation').showModal === 'function') {
        const cite = document.createElement('button');
        cite.type = 'button';
        cite.className = 'cite';
        cite.textContent = 'Cite';
        cite.setAttribute('aria-label', 'Cite ' + item.title);
        cite.addEventListener('click', () => openCitation(item));
        li.querySelector('.actions').append(cite);
      }
      return item;
    });
    [...new Set(works.map(w => w.year).filter(Boolean))].sort().reverse()
      .forEach(y => year.add(new Option(y,y)));
    // Rank featured papers separately. Other filters keep the YAML file order.
    const rank = w => Number(w.li.dataset.selected) || Infinity;
    const featured = works.filter(w => w.selected).sort((a,b) => rank(a) - rank(b));
    let displayedOrder = works;
    const batch = 10;
    let category = 'selected', subject = '', limit = batch;
    function byType(w) {
      if (category === 'selected') return w.selected;
      if (category === 'all') return true;
      if (category === 'other') return ['book','patent'].includes(w.type);
      return category === w.type;
    }
    function render(extend = false) {
      if (!extend) limit = batch;
      const words = normal(search.value).trim().split(/\s+/).filter(Boolean);
      const order = category === 'selected' ? featured : works;
      if (displayedOrder !== order) {
        $('#works').prepend(...order.map(w => w.li));
        displayedOrder = order;
      }
      const matches = order.filter(w => byType(w) && (!subject || w.topics.includes(subject)) &&
        (!year.value || year.value === w.year) && words.every(word => w.text.includes(word)));
      const visible = new Set(matches.slice(0, limit));
      works.forEach(w => w.li.hidden = !visible.has(w));
      controls.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === category)));
      const count = matches.length;
      info.hidden = category === 'selected' && !subject && !words.length && !year.value;
      tag.hidden = !subject;
      status.textContent = count === 0 ? 'No matching works. Try a different filter.' :
        (visible.size < count ? 'Showing ' + visible.size + ' of ' : '') + count + (count === 1 ? ' work' : ' works');
      $('.key').hidden = ![...visible].some(w => w.authors.includes('*'));
      more.hidden = visible.size === count;
      more.textContent = 'Show ' + Math.min(batch, count - visible.size) + ' more';
      schedule();
    }
    function clearFields() {
      subject = '';
      search.value = '';
      year.value = '';
    }
    controls.forEach(button => button.addEventListener('click', () => {
      category = button.dataset.kind;
      if (category === 'selected') clearFields();
      if (category === 'review') year.value = '';
      render();
    }));
    topics.forEach(a => a.addEventListener('click', evt => {
      if (evt.ctrlKey || evt.metaKey || evt.shiftKey || evt.altKey) return;
      clearFields();
      category = 'all';
      subject = a.dataset.topic;
      tag.textContent = a.querySelector('h3').textContent;
      tag.setAttribute('aria-label', 'Clear topic ' + tag.textContent);
      render();
    }));
    tag.addEventListener('click', () => { subject = ''; render(); search.focus({preventScroll:true}); });
    $('#clear').addEventListener('click', () => {
      clearFields(); category = 'selected'; render(); controls[0].focus({preventScroll:true});
    });
    search.addEventListener('input', () => {
      if (category === 'selected' && search.value.trim()) category = 'all';
      render();
    });
    year.addEventListener('change', () => {
      if (year.value && (category === 'selected' || category === 'review')) category = 'all';
      render();
    });
    more.addEventListener('click', () => {
      const before = new Set(works.filter(w => !w.li.hidden));
      limit += batch;
      render(true);
      const first = displayedOrder.find(w => !before.has(w) && !w.li.hidden);
      first?.li.querySelector('a, button')?.focus({preventScroll:true});
    });
    $('.pub-controls').hidden = false;
    render();

    // Export bibliographic fields present in the page, with no inferred DOIs or page ranges.
    const modal = $('#citation'), bib = $('#bib'), save = $('#save-bib'), feedback = $('#copy-status');
    function makeBib(w) {
      const type = {journal:'article', conference:'inproceedings', review:'misc', book:'book', patent:'misc'}[w.type];
      const preprint = w.type === 'review';
      const id = preprint ? w.url.split('/').pop() : '';
      const date = preprint ? '20' + id.slice(0,2) : w.year;
      const authorList = w.authors.replaceAll('*','').split(/[,，]/).map(v => v.trim())
        .filter(Boolean).map(n => /[\u3400-\u9fff]/.test(n) ? '{' + n + '}' : n);
      const key = (authorList[0].split(/\s+/).pop().replace(/[^a-zA-Z]/g,'') || 'Work') + date + '_' + w.id;
      const fields = {title:'{' + w.title + '}', author:authorList.join(' and '), year:date};
      if (preprint) {
        fields.eprint = id;
        fields.archivePrefix = 'arXiv';
        fields.note = 'Preprint';
      } else if (w.type === 'patent') {
        fields.howpublished = w.venue;
      } else {
        const field = {journal:'journal',conference:'booktitle',book:'publisher'}[w.type];
        fields[field] = w.venue.replace(/ \([^()]+\)$/,'');
      }
      if (w.url) fields.url = w.url;
      const lines = Object.entries(fields).map(([k,v]) => '  ' + k + ' = {' +
        (k === 'url' ? v : v.replace(/[&%#_$]/g, c => '\\' + c)) + '}');
      return {key, text:'@' + type + '{' + key + ',\n' + lines.join(',\n') + '\n}\n'};
    }
    function openCitation(w) {
      const citation = makeBib(w);
      feedback.textContent = '';
      bib.value = citation.text;
      save.download = citation.key + '.bib';
      save.href = URL.createObjectURL(new Blob([citation.text],{type:'text/plain;charset=utf-8'}));
      modal.showModal();
    }
    modal.addEventListener('close', () => URL.revokeObjectURL(save.href));
    modal.addEventListener('click', e => {
      if (e.target === modal) {
        const r = modal.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
      }
    });
    $('#copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(bib.value);
        feedback.textContent = 'BibTeX copied.';
      } catch (_) {
        bib.focus(); bib.select();
        feedback.textContent = 'Text selected. Press Ctrl+C or ⌘C to copy.';
      }
    });
  }

  // Expand professional activities while printing, then restore their state.
  let folded = [];
  window.addEventListener('beforeprint', () => {
    folded = $$('details:not([open])');
    folded.forEach(d => d.open = true);
  });
  window.addEventListener('afterprint', () => folded.forEach(d => d.open = false));
})();
