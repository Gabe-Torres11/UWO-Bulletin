const CONTENT_SELECTORS = [
  '.entry-content',
  '.page-content',
  'article',
  'main',
  '#content',
];

function extractPage($, url, bulletin) {
  // Mutates $: caller must not reuse $ after this call
  $('nav, header, footer, aside, script, style').remove();

  // Find the first matching content container
  let contentEl = null;
  for (const sel of CONTENT_SELECTORS) {
    if ($(sel).length) { contentEl = $(sel).first(); break; }
  }
  // Fall back to body if no content wrapper found
  const source = contentEl || $('body');

  const title = source.find('h1').first().text().trim()
    || $('title').text().replace(/\s+[-–—|].*$/, '').trim();

  const body = source.text().replace(/\s+/g, ' ').trim();

  // Derive section from URL path segment (policies or programs)
  const sectionMatch = url.match(/\/(policies|programs)\//);
  const section = sectionMatch ? sectionMatch[1] : 'general';

  // Build id from bulletin + section + last meaningful path slug
  const cleanUrl = url.split('?')[0].replace(/\/$/, '');
  const slugMatch = cleanUrl.match(/\/([^/]+)$/);
  const slug = slugMatch ? slugMatch[1] : 'unknown';
  const id = `${bulletin}-${section}-${slug}`;

  return { id, title, body, url, section, bulletin };
}

module.exports = { extractPage };
