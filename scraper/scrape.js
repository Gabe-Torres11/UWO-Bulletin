const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const { extractPage } = require('./extract');

const BULLETINS = [
  {
    type: 'undergraduate',
    rootUrl: 'https://www.uwosh.edu/bulletins/undergraduate-25-27/',
    urlPrefix: 'https://www.uwosh.edu/bulletins/undergraduate-25-27/',
    outputFile: path.join(__dirname, '../public/undergrad-index.json'),
  },
  {
    type: 'graduate',
    rootUrl: 'https://www.uwosh.edu/bulletins/graduate-24-26/',
    urlPrefix: 'https://www.uwosh.edu/bulletins/graduate-24-26/',
    outputFile: path.join(__dirname, '../public/grad-index.json'),
  },
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeUrl(href) {
  return href.replace(/\/?$/, '/');
}

async function fetchLinks(rootUrl, urlPrefix) {
  const res = await axios.get(rootUrl, { timeout: 10000 });
  const $ = cheerio.load(res.data);
  const links = new Set();

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href) return;
    const full = href.startsWith('http') ? href : new URL(href, rootUrl).href;
    const normalized = normalizeUrl(full);
    // Only include pages at least 2 levels deep (policies/slug or programs/slug)
    const depth = normalized.replace(urlPrefix, '').replace(/\/$/, '').split('/').length;
    if (normalized.startsWith(urlPrefix) && normalized !== normalizeUrl(rootUrl) && depth >= 2) {
      links.add(normalized);
    }
  });

  return [...links];
}

async function scrapeBulletin(config) {
  console.log(`\nScraping ${config.type} bulletin...`);
  const links = await fetchLinks(config.rootUrl, config.urlPrefix);
  console.log(`Found ${links.length} pages to scrape`);

  const docs = [];
  for (const url of links) {
    try {
      const res = await axios.get(url, { timeout: 10000 });
      const $ = cheerio.load(res.data);
      const doc = extractPage($, url, config.type);
      if (doc.body.length > 50) {
        docs.push(doc);
      }
      process.stdout.write('.');
    } catch (err) {
      console.error(`\n  Failed ${url}: ${err.message}`);
    }
    await sleep(150); // be polite to the server
  }

  console.log(`\nExtracted ${docs.length} documents`);
  if (docs.length < 10) {
    throw new Error(`Only ${docs.length} documents extracted from ${config.type} bulletin. Check that the root URL is accessible and links correctly.`);
  }
  fs.mkdirSync(path.dirname(config.outputFile), { recursive: true });
  fs.writeFileSync(config.outputFile, JSON.stringify(docs, null, 2));
  console.log(`Written → ${config.outputFile}`);
  return docs;
}

async function main() {
  for (const bulletin of BULLETINS) {
    await scrapeBulletin(bulletin);
  }
  console.log('\nDone! Run `npm run verify` to check data separation.');
}

main().catch(err => { console.error(err); process.exit(1); });
