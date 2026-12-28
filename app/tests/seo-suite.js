import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(APP_DIR, 'dist');
const SRC_DIR = path.join(APP_DIR, 'src');

const checks = [];
function check(ok, label, detail = '') {
  checks.push({ ok, label, detail });
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${label}${detail ? ` — ${detail}` : ''}`);
}

console.log('\n======================================================');
console.log('   PORTFOLIO SEO & STRUCTURED DATA VERIFICATION SUITE');
console.log('======================================================\n');

const html = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');

// 1. Title
console.log('1. Checking Title & Meta Description...');
const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
const title = titleMatch ? titleMatch[1].replace(/&amp;/g, '&').trim() : '';
check(title.length >= 30 && title.length <= 65, 'Title length (30-65 chars)', `${title.length} chars: "${title}"`);
for (const kw of ['Gaurav Patel', 'AI', 'GenAI', 'Portfolio', 'Ahmedabad']) {
  check(title.includes(kw), `Title contains "${kw}"`);
}

// 2. Meta description
const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
const desc = descMatch ? descMatch[1].trim() : '';
check(desc.length >= 120 && desc.length <= 165, 'Meta description length (120-165 chars)', `${desc.length} chars`);
for (const kw of ['Gaurav Patel', 'GenAI Developer', 'Ahmedabad', 'RAG', 'LLM', 'NLP']) {
  check(desc.includes(kw), `Meta description contains "${kw}"`);
}

// 3. Canonical, hreflang, robots, google-site-verification
console.log('\n2. Checking Canonical, Crawlability & Verification...');
check(/<link\s+rel="canonical"\s+href="https:\/\/gauravpatel\.vercel\.app\/"\s*\/?>/i.test(html), 'Canonical URL is exact HTTPS URL');
check(/<link\s+rel="alternate"\s+hreflang="en"\s+href="https:\/\/gauravpatel\.vercel\.app\/"\s*\/?>/i.test(html), 'Hreflang en link present');
check(/<meta\s+name="google-site-verification"\s+content="bhTrxTftVT0r36KInIpuxDcGAA9uCwkrmKW3AYYyYcI"\s*\/?>/i.test(html), 'Google site verification meta tag preserved');
check(/<meta\s+name="robots"\s+content="[^"]*index,\s*follow[^"]*"/i.test(html), 'Robots meta allows index, follow');
check(/<meta\s+name="googlebot"\s+content="[^"]*index,\s*follow[^"]*"/i.test(html), 'Googlebot meta allows index, follow');
check(/<meta\s+name="geo\.placename"\s+content="Ahmedabad/i.test(html), 'Geo placename metadata set to Ahmedabad');
check(/<html\s+lang="en"/i.test(html), 'HTML lang attribute set');

// 4. Open Graph & Twitter tags
console.log('\n3. Checking Open Graph & Twitter Metadata...');
const ogTags = ['og:type', 'og:url', 'og:title', 'og:description', 'og:image', 'og:image:secure_url', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:site_name', 'og:locale'];
for (const prop of ogTags) {
  const re = new RegExp(`<meta\\s+property="${prop}"\\s+content="([^"]+)"`, 'i');
  const m = html.match(re);
  check(Boolean(m), `Open Graph ${prop}`, m ? m[1].slice(0, 70) : 'missing');
}
check(/property="og:image"\s+content="https:\/\/gauravpatel\.vercel\.app\/assets\/hero_center\.png"/i.test(html), 'og:image uses absolute HTTPS URL');

const twTags = ['twitter:card', 'twitter:url', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt'];
for (const name of twTags) {
  const re = new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]+)"`, 'i');
  const m = html.match(re);
  check(Boolean(m), `Twitter ${name}`, m ? m[1].slice(0, 70) : 'missing');
}
check(/name="twitter:image"\s+content="https:\/\/gauravpatel\.vercel\.app\/assets\/hero_center\.png"/i.test(html), 'twitter:image uses absolute HTTPS URL');

// 5. JSON-LD validation
console.log('\n4. Checking JSON-LD Structured Data...');
const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
check(Boolean(ldMatch), 'JSON-LD script present in initial HTML');
if (ldMatch) {
  const data = JSON.parse(ldMatch[1]);
  check(data['@context'] === 'https://schema.org', 'JSON-LD @context is https://schema.org');
  const graph = Array.isArray(data['@graph']) ? data['@graph'] : [];
  const types = graph.map((n) => n['@type']);
  for (const t of ['WebSite', 'Person', 'ProfilePage', 'BreadcrumbList', 'ItemList', 'ImageObject']) {
    check(types.includes(t), `JSON-LD @graph includes ${t}`);
  }
  const ids = new Set(graph.map((n) => n['@id']).filter(Boolean));
  const refs = [];
  JSON.stringify(graph, (k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && v['@id']) {
      refs.push(v['@id']);
    }
    return v;
  });
  const dangling = refs.filter((r) => !ids.has(r));
  check(dangling.length === 0, 'JSON-LD @id cross-references valid', dangling.length ? `dangling: ${dangling.join(', ')}` : `${refs.length} refs verified`);
  const person = graph.find((n) => n['@type'] === 'Person');
  check(person?.sameAs?.some((u) => u.includes('github.com/gauravpatel007')), 'Person.sameAs includes GitHub');
  check(person?.sameAs?.some((u) => u.includes('linkedin.com/in/gaurav-patel-7a7586378')), 'Person.sameAs includes LinkedIn');
  check(person?.address?.addressLocality === 'Ahmedabad', 'Person.address.addressLocality is Ahmedabad');
  const itemList = graph.find((n) => n['@type'] === 'ItemList');
  check(itemList?.itemListElement?.length === itemList?.numberOfItems, 'ItemList count matches numberOfItems');
}

// 6. Initial HTML noscript fallback
console.log('\n5. Checking Initial HTML Fallback...');
const noscriptMatch = html.match(/<noscript>([\s\S]*?)<\/noscript>/i);
check(Boolean(noscriptMatch), 'Semantic <noscript> fallback present in initial HTML');
if (noscriptMatch) {
  const ns = noscriptMatch[1];
  check(/<h1>[\s\S]*Gaurav Patel[\s\S]*<\/h1>/i.test(ns), '<noscript> has H1 with Gaurav Patel');
  check(ns.includes('github.com/gauravpatel007'), '<noscript> links to GitHub');
  check(ns.includes('linkedin.com/in/gaurav-patel-7a7586378'), '<noscript> links to LinkedIn');
  check(ns.includes('Ahmedabad'), '<noscript> mentions Ahmedabad');
}

// 7. Sitemap, robots.txt & GSC verification file
console.log('\n6. Checking Sitemap, Robots & Verification Files...');
const robots = fs.readFileSync(path.join(DIST_DIR, 'robots.txt'), 'utf-8');
check(robots.includes('Allow: /') && robots.includes('Sitemap: https://gauravpatel.vercel.app/sitemap.xml'), 'dist/robots.txt valid with absolute sitemap URL');
check(!/Disallow:\s*\/\s*$/m.test(robots), 'dist/robots.txt does not block crawlers');

const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf-8');
check(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'dist/sitemap.xml has XML declaration');
check(sitemap.includes('<loc>https://gauravpatel.vercel.app/</loc>'), 'dist/sitemap.xml uses absolute HTTPS loc');
check(!/<loc>\s*\/[^/]*<\/loc>/.test(sitemap), 'dist/sitemap.xml has no relative URLs');
const locMatches = [...sitemap.matchAll(/<(?:loc|image:loc)>([^<]+)<\/(?:loc|image:loc)>/g)].map((m) => m[1]);
for (const url of locMatches) {
  check(url.startsWith('https://gauravpatel.vercel.app/'), `Sitemap URL is absolute: ${url}`);
  const rel = url.replace('https://gauravpatel.vercel.app/', '');
  if (rel) {
    check(fs.existsSync(path.join(DIST_DIR, rel)), `Sitemap asset exists in dist/: ${rel}`);
  }
}

const gscFile = path.join(DIST_DIR, 'googlee4b95fe37be47c29.html');
check(fs.existsSync(gscFile) && fs.readFileSync(gscFile, 'utf-8').includes('googlee4b95fe37be47c29.html'), 'Google Search Console HTML verification file copied to dist/');

// 8. vercel.json JSON validity
const vercelJson = JSON.parse(fs.readFileSync(path.join(APP_DIR, 'vercel.json'), 'utf-8'));
check(Array.isArray(vercelJson.headers) && vercelJson.headers.length >= 3, 'vercel.json valid with SEO/security headers');

// 9. Semantic HTML & Image Attributes
console.log('\n7. Checking Semantic HTML, Alt Text & Performance...');
const compDir = path.join(SRC_DIR, 'components');
const activeComps = ['Navbar.jsx', 'Hero.jsx', 'LetterFlingIntro.jsx', 'About.jsx', 'Services.jsx', 'Projects.jsx', 'Experience.jsx', 'BreakoutGame.jsx', 'Contact.jsx', 'ComingSoonModal.jsx'];
let h1Count = 0;
let missingAlt = 0;
for (const file of activeComps) {
  const src = fs.readFileSync(path.join(compDir, file), 'utf-8');
  const h1s = src.match(/<h1\b/g) || [];
  h1Count += h1s.length;
  const imgs = src.match(/<img\b[^>]*>/gs) || [];
  for (const tag of imgs) {
    if (!/\balt=/.test(tag)) missingAlt++;
  }
}
check(h1Count === 1, 'Exactly one <h1> element across all active components', `found ${h1Count}`);
check(missingAlt === 0, 'All <img> tags have alt attributes', `missing ${missingAlt}`);
check(/<link\s+rel="preload"\s+as="image"\s+href="\/assets\/hero_center\.png"[^>]*fetchpriority="high"/i.test(html), 'Hero portrait preloaded with fetchpriority="high"');
const contactSrc = fs.readFileSync(path.join(compDir, 'Contact.jsx'), 'utf-8');
check(contactSrc.includes('preload="metadata"'), 'Contact background video uses preload="metadata"');
check(contactSrc.includes('rel="me noopener noreferrer"'), 'Contact profile links use rel="me noopener noreferrer"');
const expSrc = fs.readFileSync(path.join(compDir, 'Experience.jsx'), 'utf-8');
check(expSrc.includes('import { ScrollTrigger, useScrollReveals }') && expSrc.includes('ScrollTrigger.refresh()'), 'Experience.jsx properly imports ScrollTrigger');

const passed = checks.filter((c) => c.ok).length;
const failed = checks.filter((c) => !c.ok).length;
console.log('\n======================================================');
console.log(`SEO SUMMARY: ${passed}/${checks.length} PASSED, ${failed} FAILED`);
console.log('======================================================\n');
process.exit(failed > 0 ? 1 : 0);
