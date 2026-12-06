const form = document.querySelector('#talk-filters');
const search = form.elements.q;
const speaker = form.elements.speaker;
const count = document.querySelector('#talk-count');
const sections = [...document.querySelectorAll('.talk-year')].map(section => ({
  section,
  link: document.querySelector('[data-year-link="' + section.dataset.year + '"]'),
  rows: [...section.querySelectorAll('tbody tr')].map(row => ({
    row, speakers: row.dataset.speakers.split(' '), text: normalize(row.textContent)
  }))
}));

function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function filter(updateAddress) {
  const terms = normalize(search.value).split(' ').filter(Boolean);
  let total = 0;
  for (const { section, link, rows } of sections) {
    let matches = 0;
    for (const { row, speakers, text } of rows) {
      row.hidden = !!(speaker.value && !speakers.includes(speaker.value)) ||
        !terms.every(term => text.includes(term));
      if (!row.hidden) matches++;
    }
    section.hidden = link.hidden = matches === 0;
    total += matches;
  }
  count.textContent = total ? total + (total === 1 ? ' talk' : ' talks') : 'No talks match these filters.';
  if (updateAddress) {
    const url = new URL(location.href);
    for (const input of [speaker, search]) {
      if (input.value.trim()) url.searchParams.set(input.name, input.value.trim());
      else url.searchParams.delete(input.name);
    }
    url.hash = '';
    history.replaceState(null, '', url);
  }
}

function restore() {
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  speaker.value = params.get('speaker') || '';
  if (speaker.selectedIndex < 0) speaker.selectedIndex = 0;
  filter(false);
}

form.hidden = false;
restore();
form.addEventListener('input', () => filter(true));
form.addEventListener('submit', event => { event.preventDefault(); filter(true); });
form.addEventListener('reset', () => requestAnimationFrame(() => filter(true)));
window.addEventListener('pageshow', restore);
window.addEventListener('popstate', restore);
