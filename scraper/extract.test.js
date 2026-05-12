const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const { extractPage } = require('./extract');

const programHtml = fs.readFileSync(
  path.join(__dirname, 'fixtures/sample-program.html'), 'utf-8'
);
const policyHtml = fs.readFileSync(
  path.join(__dirname, 'fixtures/sample-policy.html'), 'utf-8'
);

const PROGRAM_URL = 'https://www.uwosh.edu/bulletins/undergraduate-25-27/programs/computer-science/';
const POLICY_URL = 'https://www.uwosh.edu/bulletins/undergraduate-25-27/policies/admission-policies/';

describe('extractPage', () => {
  test('extracts title from h1', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.title).toBe('Computer Science');
  });

  test('extracts body text from entry-content', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.body).toContain('prepares students for careers');
  });

  test('excludes nav content from body', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.body).not.toContain('Navigation content');
  });

  test('excludes footer content from body', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.body).not.toContain('Footer content');
  });

  test('sets bulletin field to undergraduate', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.bulletin).toBe('undergraduate');
  });

  test('sets bulletin field to graduate', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'graduate');
    expect(result.bulletin).toBe('graduate');
  });

  test('derives section "programs" from URL', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.section).toBe('programs');
  });

  test('derives section "policies" from URL', () => {
    const $ = cheerio.load(policyHtml);
    const result = extractPage($, POLICY_URL, 'undergraduate');
    expect(result.section).toBe('policies');
  });

  test('generates id from bulletin and url slug', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.id).toBe('undergraduate-programs-computer-science');
  });

  test('stores url unchanged', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, PROGRAM_URL, 'undergraduate');
    expect(result.url).toBe(PROGRAM_URL);
  });

  test('derives section "general" for non-program non-policy URL', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, 'https://www.uwosh.edu/bulletins/undergraduate-25-27/about/', 'undergraduate');
    expect(result.section).toBe('general');
  });

  test('strips query string from id slug', () => {
    const $ = cheerio.load(programHtml);
    const result = extractPage($, 'https://www.uwosh.edu/bulletins/undergraduate-25-27/programs/computer-science/?tab=courses', 'undergraduate');
    expect(result.id).toBe('undergraduate-programs-computer-science');
  });

  test('falls back to body when no content selector matches', () => {
    const html = '<html><body><p>Only body content here.</p></body></html>';
    const $ = cheerio.load(html);
    const result = extractPage($, 'https://www.uwosh.edu/bulletins/undergraduate-25-27/about/', 'undergraduate');
    expect(result.body).toContain('Only body content here');
  });
});
