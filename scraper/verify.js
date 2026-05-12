const fs = require('fs');
const path = require('path');

const GRAD_PATH = path.join(__dirname, '../public/grad-index.json');
const UNDERGRAD_PATH = path.join(__dirname, '../public/undergrad-index.json');

if (!fs.existsSync(GRAD_PATH) || !fs.existsSync(UNDERGRAD_PATH)) {
  console.error('Error: index files not found. Run `npm run scrape` first.');
  process.exit(1);
}

const grad = JSON.parse(fs.readFileSync(GRAD_PATH, 'utf-8'));
const undergrad = JSON.parse(fs.readFileSync(UNDERGRAD_PATH, 'utf-8'));

const GRAD_PATTERN = '/graduate-24-26/';
const UNDERGRAD_PATTERN = '/undergraduate-25-27/';

let errors = 0;

function checkNoDuplicatesWithin(docs, label) {
  const seen = new Set();
  docs.forEach(d => {
    if (seen.has(d.id)) {
      console.error(`FAIL [${label}]: duplicate id within index: ${d.id}`);
      errors++;
    }
    seen.add(d.id);
  });
}

checkNoDuplicatesWithin(grad, 'grad');
checkNoDuplicatesWithin(undergrad, 'undergrad');

grad.forEach(doc => {
  if (!doc.url.includes(GRAD_PATTERN)) {
    console.error(`FAIL [grad]: URL does not belong to grad bulletin: ${doc.url}`);
    errors++;
  }
  if (doc.bulletin !== 'graduate') {
    console.error(`FAIL [grad]: bulletin field is "${doc.bulletin}", expected "graduate": ${doc.id}`);
    errors++;
  }
  if (!doc.id.startsWith('graduate-')) {
    console.error(`FAIL [grad]: id does not start with "graduate-": ${doc.id}`);
    errors++;
  }
});

undergrad.forEach(doc => {
  if (!doc.url.includes(UNDERGRAD_PATTERN)) {
    console.error(`FAIL [undergrad]: URL does not belong to undergrad bulletin: ${doc.url}`);
    errors++;
  }
  if (doc.bulletin !== 'undergraduate') {
    console.error(`FAIL [undergrad]: bulletin field is "${doc.bulletin}", expected "undergraduate": ${doc.id}`);
    errors++;
  }
  if (!doc.id.startsWith('undergraduate-')) {
    console.error(`FAIL [undergrad]: id does not start with "undergraduate-": ${doc.id}`);
    errors++;
  }
});

// Check no ID collisions across indexes
const allIds = [...grad.map(d => d.id), ...undergrad.map(d => d.id)];
const unique = new Set(allIds);
if (unique.size !== allIds.length) {
  console.error(`FAIL: duplicate IDs found across indexes`);
  errors++;
}

if (errors === 0) {
  console.log(`✓ Data separation verified`);
  console.log(`  Graduate:     ${grad.length} documents`);
  console.log(`  Undergraduate: ${undergrad.length} documents`);
  process.exit(0);
} else {
  console.error(`\n✗ ${errors} error(s) found. Fix scraper before proceeding.`);
  process.exit(1);
}
