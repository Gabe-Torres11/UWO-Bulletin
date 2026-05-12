/* global MiniSearch */

const MINISEARCH_OPTIONS = {
  fields: ['title', 'section', 'body'],
  storeFields: ['title', 'body', 'url', 'bulletin', 'section'],
  boost: { title: 2, section: 1.5 },
};

let gradIndex = null;
let undergradIndex = null;

async function loadIndexes() {
  const [gradDocs, undergradDocs] = await Promise.all([
    fetch('./grad-index.json').then(r => r.json()),
    fetch('./undergrad-index.json').then(r => r.json()),
  ]);

  gradIndex = new MiniSearch(MINISEARCH_OPTIONS);
  gradIndex.addAll(gradDocs);

  undergradIndex = new MiniSearch(MINISEARCH_OPTIONS);
  undergradIndex.addAll(undergradDocs);
}

function runSearch(query, filter) {
  const opts = { prefix: true, fuzzy: 0.2 };
  if (filter === 'graduate') return gradIndex.search(query, opts);
  if (filter === 'undergraduate') return undergradIndex.search(query, opts);
  const combined = [
    ...gradIndex.search(query, opts),
    ...undergradIndex.search(query, opts),
  ];
  return combined.sort((a, b) => b.score - a.score);
}

function getSnippet(body, query) {
  const firstTerm = query.toLowerCase().split(/\s+/)[0];
  const idx = body.toLowerCase().indexOf(firstTerm);
  const start = Math.max(0, idx < 0 ? 0 : idx - 80);
  const end = Math.min(body.length, start + 240);
  let snippet = body.slice(start, end).trim();
  if (start > 0) snippet = '…' + snippet;
  if (end < body.length) snippet += '…';
  return snippet;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightTerms(text, query) {
  const terms = query.split(/\s+/).filter(Boolean);
  let result = escapeHtml(text);
  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
  }
  return result;
}

function renderResults(results, query) {
  const countEl = document.getElementById('result-count');
  const container = document.getElementById('results');

  if (!results.length) {
    countEl.textContent = '';
    container.innerHTML = '<div class="empty-state">No results found. Try different keywords.</div>';
    return;
  }

  countEl.textContent = `${results.length} result${results.length === 1 ? '' : 's'} for "${escapeHtml(query)}"`;

  container.innerHTML = results.map(r => {
    const safeUrl = /^https:\/\//i.test(r.url) ? r.url : '#';
    const snippet = highlightTerms(getSnippet(r.body, query), query);
    const isGrad = r.bulletin === 'graduate';
    const labelClass = isGrad ? 'label-grad' : 'label-undergrad';
    const labelText = isGrad ? 'GRADUATE' : 'UNDERGRADUATE';
    return `
      <div class="result-card">
        <div class="result-header">
          <span class="result-title">${escapeHtml(r.title)}</span>
          <span class="bulletin-label ${labelClass}">${labelText}</span>
        </div>
        <p class="result-snippet">${snippet}</p>
        <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener" class="result-link">
          View in bulletin &rarr;
        </a>
      </div>
    `;
  }).join('');
}

function clearResults() {
  document.getElementById('result-count').textContent = '';
  document.getElementById('results').innerHTML = '';
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadIndexes();
  } catch (err) {
    document.getElementById('results').innerHTML =
      '<div class="empty-state">Failed to load bulletin data. Please contact the site administrator.</div>';
    console.error('Failed to load indexes:', err);
    return;
  }

  const searchInput = document.getElementById('search-input');
  const filterBtns = document.querySelectorAll('.filter-btn');
  let currentFilter = 'all';

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      const q = searchInput.value.trim();
      if (q.length >= 2) renderResults(runSearch(q, currentFilter), q);
    });
  });

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim();
    if (q.length < 2) { clearResults(); return; }
    renderResults(runSearch(q, currentFilter), q);
  });
});
