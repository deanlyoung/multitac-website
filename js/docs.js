(() => {
  if (new URLSearchParams(location.search).get('embedded') === '1') {
    document.documentElement.dataset.embedded = 'true';
  }
  const input = document.querySelector('#docs-search');
  const picker = document.querySelector('#docs-section');
  const status = document.querySelector('#docs-search-status');
  const sections = [...document.querySelectorAll('.prose > section')];

  if (picker) {
    for (const link of document.querySelectorAll('nav.docs-nav a[data-help-topic]')) {
      const fragment = link.getAttribute('href') || '';
      const anchor = fragment.slice(1);
      if (fragment.startsWith('#') && anchor && document.getElementById(anchor)) {
        picker.add(new Option(link.textContent.trim(), anchor));
      }
    }
  }

  function search(raw) {
    const query = (raw || '').trim().toLocaleLowerCase();
    let matches = 0;
    sections.forEach(section => {
      const hit = !query || section.textContent.toLocaleLowerCase().includes(query);
      section.hidden = !hit;
      if (hit && query) matches += 1;
    });
    status.textContent = query ? `${matches} documentation ${matches === 1 ? 'section' : 'sections'} found` : '';
    document.querySelector('.docs-layout')?.classList.toggle('is-searching', Boolean(query));
    if (query) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      window.getSelection()?.removeAllRanges();
      window.find(query, false, false, true, false, true, false);
    } else {
      window.getSelection()?.removeAllRanges();
    }
    return matches;
  }

  input?.addEventListener('input', event => search(event.target.value));
  picker?.addEventListener('change', event => {
    if (!event.target.value) return;
    search('');
    if (input) input.value = '';
    document.getElementById(event.target.value)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'f') {
      event.preventDefault();
      input?.focus();
    }
  });
  function resolveHelpTopic(topic) {
    if (!/^[a-f0-9-]{36}$/i.test(topic || '')) return null;
    const destinations = new Set();
    for (const entry of document.querySelectorAll('nav.docs-nav a[data-help-topic], [data-help-topic-target]')) {
      const primary = entry.dataset.helpTopic || entry.dataset.helpTopicTarget;
      const aliases = (entry.dataset.helpTopicAliases || '').split(/\s+/);
      if (![primary, ...aliases].includes(topic.toLowerCase())) continue;
      const fragment = entry.getAttribute('href') || '';
      const anchor = entry.dataset.helpTopicTarget ? entry.id : fragment.startsWith('#') ? fragment.slice(1) : '';
      if (anchor && document.getElementById(anchor)) destinations.add(anchor);
    }
    return destinations.size === 1 ? [...destinations][0] : null;
  }
  window.multitacDocs = {
    highlightsMatches: true,
    search(query) { if (input) input.value = query || ''; return search(query); },
    goTo(section) { if (picker) picker.value = section || ''; document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };

  const topic = new URLSearchParams(location.search).get('topic');
  const destination = resolveHelpTopic(topic);
  if (destination) window.multitacDocs.goTo(destination);
})();
