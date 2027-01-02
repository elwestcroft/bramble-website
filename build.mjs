#!/usr/bin/env node
// Static page generator for Bramble.
//
// Source of truth for article content: content/<slug>.md (frontmatter + body).
// The shared header, footer and styles come from blocks/shell.html. The homepage (index.html) is written by hand.
// The painted top of each post is img/blog/<slug>.webp (and -s for phones), described in blocks/blog-art.json and
// styled by blocks/blog-top.css. "front" there means one figure is its own picture (<slug>-front.webp) and drifts as the
// page scrolls. A post with no picture yet gets a plain heading.
// Emits real, crawlable static HTML so search engines and non-JS crawlers get
// full article content, meta tags, and JSON-LD.
//
// Pure Node, zero dependencies. Run:  node build.mjs  (after editing content/*.md)
// Output (committed to the repo, served as-is by Vercel):
//   blog/index.html, blog/<slug>.html,
//   <page>.html for each pages/<page>.md (feature pages + About),
//   free-resources.html from blocks/free-resources.mjs,
//   eula.html from legal/eula.md,
//   sitemap.xml, robots.txt
//
// Only articles that have a `body` are emitted; stubs are skipped until written.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = 'https://trybramble.app';

// index.html is the homepage, written by hand. Every other page takes its header, footer and
// styles from blocks/shell.html, and its analytics and consent banner from index.html.
const src = readFileSync(join(ROOT, 'index.html'), 'utf8');
const shell = readFileSync(join(ROOT, 'blocks', 'shell.html'), 'utf8');
const grab = (from, re, label) => {
  const m = from.match(re);
  if (!m) throw new Error('Could not find ' + label);
  return m[0];
};

// ---- safeguards: stop the build if a new homepage loses what search engines rely on ----
const MUST_HAVE = [
  [/<title>[^<]{20,}<\/title>/, 'a <title>'],
  [/<meta name="description" content="[^"]{50,}"/, 'a meta description'],
  [/<link rel="canonical" href="https:\/\/trybramble\.app\/">/, 'the canonical link'],
  [/<meta property="og:title"/, 'og:title'],
  [/<meta property="og:image"/, 'og:image'],
  [/"@type":"SoftwareApplication"/, 'the SoftwareApplication schema'],
];
for (const [re, label] of MUST_HAVE) if (!re.test(src)) throw new Error('index.html is missing ' + label + '. Search and social previews depend on it.');
if (/<meta[^>]+name="robots"[^>]+noindex/i.test(src)) throw new Error('index.html is set to noindex, which would remove the site from search.');

// The FAQ search engines read must be the FAQ visitors read.
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const shownFaq = [...src.slice(src.indexOf('id="faq"')).matchAll(/<details[^>]*><summary>(.*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => plain(m[1]) + ' ' + plain(m[2]));
const schemaFaq = JSON.parse(grab(src, /\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?(?=<\/script>)/, 'the FAQPage schema in index.html')).mainEntity.map((q) => q.name + ' ' + q.acceptedAnswer.text);
if (shownFaq.join('\n') !== schemaFaq.join('\n')) throw new Error('index.html: the FAQPage schema and the questions on the page have drifted apart. Change both.');
for (const m of src.matchAll(/(?:src|href|data-loop)="(\/[^"#?]+\.\w+)"/g)) if (!existsSync(join(ROOT, m[1]))) throw new Error('index.html uses ' + m[1] + ', which doesn\'t exist');
// The homepage and the Bramble app's own Buy button both open /buy, which vercel.json forwards to the checkout.
if (!JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')).redirects?.some((r) => r.source === '/buy' && r.destination.startsWith('https://') && !r.permanent)) throw new Error('vercel.json no longer forwards /buy to the checkout. The homepage and the app both need it.');

const ICON = grab(shell, /<link rel="icon"[^>]*>/, 'the favicon link in blocks/shell.html');
const STYLE = grab(shell, /<style>[\s\S]*?<\/style>/, 'the <style> block in blocks/shell.html');
const HEADER = grab(shell, /<header[\s\S]*?<\/header>/, 'the <header> in blocks/shell.html');
const FOOTER = grab(shell, /<footer>[\s\S]*?<\/footer>/, 'the <footer> in blocks/shell.html');
const ANALYTICS = grab(src, /<!-- consent\+analytics:start -->[\s\S]*?<!-- consent\+analytics:end -->/, 'the analytics block in index.html');
const BANNER = grab(src, /<!-- consent-banner:start -->[\s\S]*?<!-- consent-banner:end -->/, 'the consent banner in index.html');

// ---- article content: one Markdown file per article in content/ ----
const parseArticle = (file) => {
  const raw = readFileSync(join(ROOT, 'content', file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('Bad frontmatter in content/' + file);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return {
    slug: file.replace(/\.md$/, ''),
    title: meta.title || '',
    tag: meta.tag || '',
    excerpt: meta.excerpt || '',
    cta: meta.cta || '',
    order: Number(meta.order) || 0,
    date: meta.date || '',
    updated: meta.updated || '',
    byline: meta.byline || '',
    feature: meta.feature || '', // name of a file in blocks/: gives the post its own header and figures
    h1: meta.h1 || meta.title || '',
    lede: meta.lede || '',
    body: m[2].replace(/\n+$/, '\n'),
  };
};
const ARTICLES = readdirSync(join(ROOT, 'content'))
  .filter((f) => f.endsWith('.md'))
  .map(parseArticle)
  .sort((a, b) => a.order - b.order);

// ---- helpers ----
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Markdown renderer for posts and pages.
function mdToHtml(md,joiner=' '){
  const lines=md.split('\n'); let html=''; let inList=false; let para=[]; let tbl=[]; let quote=[];
  const inline=s=>s.replace(/\[([^\[\]]+)\]\((\/[^\s)"]*|https:\/\/[^\s)"]+|mailto:[^\s)"]+)\)/g,'<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
  const flush=()=>{ if(para.length){ html+='<p>'+inline(para.join(joiner))+'</p>'; para=[]; } };
  const closeList=()=>{ if(inList){ html+=`</${inList}>`; inList=false; } };
  const flushQuote=()=>{ if(quote.length){ html+='<blockquote>'+quote.map(inline).join('<br>')+'</blockquote>'; quote=[]; } };
  const cells=r=>r.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|').map(c=>c.trim());
  const flushTable=()=>{
    if(!tbl.length) return;
    const rows=tbl; tbl=[];
    const isSep=r=>r.indexOf('-')>=0 && /^[\s:|-]+$/.test(r);
    let head=null, body=rows;
    if(rows.length>=2 && isSep(rows[1])){ head=rows[0]; body=rows.slice(2); }
    let t='<div class="tblwrap"><table>';
    if(head){ t+='<thead><tr>'+cells(head).map(c=>'<th>'+inline(c)+'</th>').join('')+'</tr></thead>'; }
    t+='<tbody>'+body.map(r=>'<tr>'+cells(r).map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    html+=t;
  };
  for(const raw of lines){
    const line=raw.replace(/\s+$/,'');
    if(/^\s*\|.*\|\s*$/.test(line)){ flush(); closeList(); flushQuote(); tbl.push(line); continue; }
    if(tbl.length) flushTable();
    if(/^> ?/.test(line) && line.charAt(0)==='>'){ flush(); closeList(); quote.push(line.replace(/^> ?/,'')); continue; }
    flushQuote();
    if(/^### /.test(line)){ flush(); closeList(); html+='<h3>'+inline(line.slice(4))+'</h3>'; }
    else if(/^## /.test(line)){ flush(); closeList(); html+='<h2>'+inline(line.slice(3))+'</h2>'; }
    else if(/^# /.test(line)){ flush(); }
    else if(/^---/.test(line)){ flush(); closeList(); }
    else if(/^\d+\. /.test(line)){ flush(); if(inList!=='ol'){closeList();html+='<ol>';inList='ol';} html+='<li>'+inline(line.replace(/^\d+\. /,''))+'</li>'; }
    else if(/^- /.test(line)){ flush(); if(inList!=='ul'){closeList();html+='<ul>';inList='ul';} html+='<li>'+inline(line.slice(2))+'</li>'; }
    else if(line===''){ flush(); closeList(); }
    else para.push(line);
  }
  flush(); if(tbl.length) flushTable(); closeList(); flushQuote();
  return html;
}

const head = (parts) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${ANALYTICS}
<title>${escHtml(parts.title)}</title>
<meta name="description" content="${escAttr(parts.desc)}">
<link rel="canonical" href="${parts.url}">${parts.robots ? `
<meta name="robots" content="${parts.robots}">` : ''}
<meta property="og:type" content="${parts.ogType}">
<meta property="og:title" content="${escAttr(parts.title)}">
<meta property="og:description" content="${escAttr(parts.desc)}">
<meta property="og:url" content="${parts.url}">
<meta property="og:site_name" content="Bramble">
<meta property="og:image" content="${SITE}/img/share-knight-dragon.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escAttr(parts.title)}">
<meta name="twitter:description" content="${escAttr(parts.desc)}">
<meta name="twitter:image" content="${SITE}/img/share-knight-dragon.jpg">
${ICON}
<link rel="preload" as="font" type="font/woff2" href="/fonts/fraunces-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/instrumentsans-latin.woff2" crossorigin>
${STYLE}${parts.css ? `\n<style>${parts.css}</style>` : ''}
${parts.jsonld.map((j) => `<script type="application/ld+json">${ld(j)}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${HEADER}`;

const FOOT = `${FOOTER}
${BANNER}
</body>
</html>
`;

const PUBLISHER = {
  '@type': 'Organization',
  name: 'Bramble',
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/img/logo.webp` },
  sameAs: ['https://www.instagram.com/trybramble', 'https://trybramble.substack.com'],
};
// "SJ McKay, founder of Bramble" -> a Person that points at the About page
const personLd = (byline) => ({ '@type': 'Person', '@id': `${SITE}/about#sj`, name: byline.split(',')[0].replace(/^By /i, ''), jobTitle: 'Founder of Bramble', url: `${SITE}/about` });
const bylineHtml = (byline) => { const [name, ...rest] = byline.split(','); return `<a href="/about">${escHtml(name)}</a>${rest.length ? ',' + escHtml(rest.join(',')) : ''}`; };

const crumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
});

// ---- the painted top of each post ----
const ART = JSON.parse(readFileSync(join(ROOT, 'blocks', 'blog-art.json'), 'utf8'));
const TOP_CSS = '\n' + readFileSync(join(ROOT, 'blocks', 'blog-top.css'), 'utf8');
for (const [slug, k] of Object.entries(ART)) {
  if (!k.alt) throw new Error('blocks/blog-art.json: ' + slug + ' has no alt text');
  for (const f of [slug, slug + '-s', ...(k.front ? [slug + '-front'] : [])]) if (!existsSync(join(ROOT, 'img', 'blog', f + '.webp'))) throw new Error('img/blog/' + f + '.webp is missing');
}
const topHtml = (slug, words, cls = '') => {
  const k = ART[slug], names = ['top', cls, k.light ? 'on-light' : 'on-dark', k.mid && 'on-mid', k.text && 'wide-' + k.text, k.high && 'top-high'].filter(Boolean).join(' ');
  return `<header class="${names}" style="--sky:${k.sky}">
    ${k.front ? '<div class="top-art">' : ''}<picture><source media="(max-width:560px)" srcset="/img/blog/${slug}-s.webp" width="${k.cw}" height="${k.sh}"><img src="/img/blog/${slug}.webp" width="3800" height="900" alt="${escAttr(k.alt)}" fetchpriority="high"></picture>${k.front ? `<img class="top-front" src="/img/blog/${slug}-front.webp" width="${k.cw}" height="${k.sh}" alt=""></div>` : ''}
    <div class="top-in"><div class="top-words">
      ${words}
    </div></div>
  </header>`;
};
const SEP = ' <span class="sep" aria-hidden="true">/</span> ';
const topCrumbs = (tag) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${SEP}${tag ? `<a href="/blog">Blog</a>${SEP}<span>${escHtml(tag)}</span>` : '<span aria-current="page">Blog</span>'}</nav>`;

// ---- article pages ----
const withBody = ARTICLES.filter((a) => a.body);
mkdirSync(join(ROOT, 'blog'), { recursive: true });

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
// 3 related articles: same tag first (nearest by order), then nearest others
const relatedTo = (a) => {
  const dist = (x) => Math.abs(x.order - a.order);
  const same = withBody.filter((x) => x.slug !== a.slug && x.tag === a.tag).sort((p, q) => dist(p) - dist(q));
  const rest = withBody.filter((x) => x.slug !== a.slug && x.tag !== a.tag).sort((p, q) => dist(p) - dist(q));
  return [...same, ...rest].slice(0, 3);
};

// {{name}} on its own line in a feature post becomes that figure from its blocks file
const featureBody = (a, blocks) => a.body.split(/^\{\{(\w+)\}\}$/m).map((part, i) => {
  if (i % 2 === 0) return mdToHtml(part);
  if (!blocks.figures[part]) throw new Error(`${a.slug}: blocks/${a.feature}.mjs has no figure called ${part}`);
  return blocks.figures[part];
}).join('\n');

for (const a of withBody) {
  const blocks = a.feature ? await import(`./blocks/${a.feature}.mjs`) : null;
  const url = `${SITE}/blog/${a.slug}`;
  const cta = a.cta;
  const related = relatedTo(a);
  const painted = Boolean(ART[a.slug]);
  if (blocks && !painted) throw new Error(a.slug + ': a post with its own blocks file needs a picture in blocks/blog-art.json');
  const dates = a.date ? `<time datetime="${a.date}">${fmtDate(a.date)}</time>${a.updated && a.updated !== a.date ? ' · Updated ' + fmtDate(a.updated) : ''}` : '';
  const pubdate = (join) => a.date ? `<p class="pubdate">${a.byline ? 'By ' + bylineHtml(a.byline) + join : ''}${dates}</p>` : '';
  const page = head({
    title: `${a.title} | Bramble`,
    desc: a.excerpt,
    url,
    ogType: 'article',
    css: (blocks?.css || '') + (painted ? TOP_CSS : ''),
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.title,
        description: a.excerpt,
        articleSection: a.tag,
        ...(a.date ? { datePublished: a.date, dateModified: a.updated || a.date } : {}),
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: `${SITE}/img/share-knight-dragon.jpg`,
        author: a.byline ? personLd(a.byline) : { '@type': 'Organization', name: 'Bramble', url: `${SITE}/` },
        publisher: PUBLISHER,
      },
      crumbLd([
        { name: 'Home', url: `${SITE}/` },
        { name: 'Blog', url: `${SITE}/blog` },
        { name: a.title, url },
      ]),
    ],
  }) + `
<main id="main">${blocks ? `
  ${topHtml(a.slug, topCrumbs(a.tag) + blocks.words({ h1: escHtml(a.h1), lede: escHtml(a.lede) }), 'top-tall')}
  ${blocks.under}
  <div class="sb-read" id="read">` : painted ? `
  ${topHtml(a.slug, `${topCrumbs(a.tag)}
      <h1>${escHtml(a.title)}</h1>
      ${pubdate('<br>')}`)}` : ''}
  <div class="article">${painted ? '' : `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${SEP}<a href="/blog">Blog</a>${SEP}<span aria-current="page">${escHtml(a.title)}</span></nav>
    <div class="tag">${escHtml(a.tag)}</div>
    <h1>${escHtml(a.title)}</h1>`}
    ${painted && !blocks ? '' : pubdate(' · ')}
    ${blocks ? featureBody(a, blocks) : mdToHtml(a.body)}
    <div class="related"><h2>Related reading</h2><ul>${related.map((r) => `<li><a href="/blog/${r.slug}">${escHtml(r.title)}</a></li>`).join('')}</ul></div>${blocks ? `
  </div>
  </div>
  ${blocks.end}` : `
    <div class="cta-block">${cta ? `<strong style="font-family:var(--display);font-size:19px">${escHtml(cta)}</strong>` : ''}<div style="margin-top:${cta ? '16px' : '0'}"><a class="btn" href="/#pricing" data-evt="trial_cta_click" data-loc="article">Try Bramble Free</a><span class="microtrust" style="margin-left:14px;display:inline-block">14 days. No credit card.</span></div></div>
  </div>`}
</main>
` + FOOT;
  writeFileSync(join(ROOT, 'blog', `${a.slug}.html`), page);
}

// ---- blog index ----
const card = (a) => a.body
  ? `<a class="post-card" href="/blog/${a.slug}">${ART[a.slug] ? `<img class="card-art" src="/img/blog/${a.slug}-s.webp" width="${ART[a.slug].cw}" height="${ART[a.slug].sh}" alt="" loading="lazy">` : ''}<div class="tag">${escHtml(a.tag)}</div><h2>${escHtml(a.title)}</h2><p>${escHtml(a.excerpt)}</p><div class="more">Read the article →</div></a>`
  : `<div class="post-card stub"><div class="tag">${escHtml(a.tag)}</div><h2>${escHtml(a.title)}</h2><p>${escHtml(a.excerpt)}</p><div class="more">Coming soon</div></div>`;

const blogIndex = head({
  title: 'The Bramble Blog | Field Notes for Writers',
  desc: 'Craft guides, honest comparisons, and systems for stories with moving parts.',
  url: `${SITE}/blog`,
  ogType: 'website',
  css: TOP_CSS,
  jsonld: [crumbLd([{ name: 'Home', url: `${SITE}/` }, { name: 'Blog', url: `${SITE}/blog` }])],
}) + `
<main id="main">
  ${topHtml('index', `${topCrumbs()}
      <h1>Field notes for writers with too many characters.</h1>
      <p class="lede">Craft guides, honest comparisons, and systems for stories with moving parts.</p>`, 'top-index')}
  <div class="wrap"><div class="blog-grid">
    ${ARTICLES.map(card).join('\n    ')}
  </div></div>
</main>
` + FOOT;
writeFileSync(join(ROOT, 'blog', 'index.html'), blogIndex);

// ---- feature pages + About: one Markdown file per page in pages/ ----
// Same Markdown as the articles, plus image lines: ![alt](/img/x.webp 880x1019)
const parsePage = (file) => {
  const m = readFileSync(join(ROOT, 'pages', file), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Bad frontmatter in pages/' + file);
  const meta = {};
  for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  for (const k of ['title', 'crumb', 'h1', 'desc', 'updated']) if (!meta[k]) throw new Error('pages/' + file + ' has no ' + k);
  return { slug: file.replace(/\.md$/, ''), ...meta, body: m[2] };
};
const pageBody = (md) => md.split(/^(!\[[^\]]*\]\(\S+ \d+x\d+\))$/m).map((part) => {
  const im = part.match(/^!\[([^\]]*)\]\((\S+) (\d+)x(\d+)\)$/);
  return im ? `<figure class="page-shot"><img src="${im[2]}" alt="${escAttr(im[1])}" width="${im[3]}" height="${im[4]}"></figure>` : mdToHtml(part);
}).join('\n');
const PAGES = readdirSync(join(ROOT, 'pages')).filter((f) => f.endsWith('.md')).map(parsePage);
const TRY = (loc) => `<a class="btn" href="/#pricing" data-evt="trial_cta_click" data-loc="${loc}">Try Bramble Free</a><span class="microtrust" style="margin-left:14px;display:inline-block">14 days. No credit card.</span>`;
for (const p of PAGES) {
  const url = `${SITE}/${p.slug}`, about = p.slug === 'about';
  writeFileSync(join(ROOT, p.slug + '.html'), head({
    title: p.title, desc: p.desc, url, ogType: about ? 'profile' : 'website',
    jsonld: [
      about
        ? { '@context': 'https://schema.org', '@type': 'ProfilePage', url, dateModified: p.updated, mainEntity: { ...personLd('SJ McKay'), worksFor: PUBLISHER } }
        : { '@context': 'https://schema.org', '@type': 'WebPage', url, name: p.h1, description: p.desc, dateModified: p.updated, about: { '@type': 'SoftwareApplication', name: 'Bramble', operatingSystem: 'macOS', url: `${SITE}/` }, publisher: PUBLISHER },
      crumbLd([{ name: 'Home', url: `${SITE}/` }, { name: p.crumb, url }]),
    ],
  }) + `
<main id="main">
  <div class="article page">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span class="sep" aria-hidden="true">/</span> <span aria-current="page">${escHtml(p.crumb)}</span></nav>
    <h1>${escHtml(p.h1)}</h1>
    ${p.lede ? `<p class="lede">${escHtml(p.lede)}</p>` : ''}
    ${about ? '' : `<div class="page-cta">${TRY(p.slug)}</div>`}
    ${pageBody(p.body)}
    <div class="cta-block"><strong style="font-family:var(--display);font-size:19px">${escHtml(p.cta || 'See how it feels in your own book.')}</strong><div style="margin-top:16px">${TRY(p.slug + '-end')}</div></div>
  </div>
</main>
` + FOOT);
}

// ---- Free Resources: the page Instagram's link in bio opens. Its tiles and words are in blocks/free-resources.mjs ----
const FREE = await import('./blocks/free-resources.mjs');
{
  const url = `${SITE}/${FREE.page.slug}`, all = FREE.GROUPS.flatMap((g) => g.items), abs = (u) => SITE + u;
  for (const r of all) for (const f of [r.href, r.img?.[0], r.more?.[1]]) if (f && !existsSync(join(ROOT, /\.\w+$/.test(f) ? f : f + '.html'))) throw new Error('blocks/free-resources.mjs: ' + f + " doesn't exist");
  const posts = FREE.READ.map((s) => withBody.find((a) => a.slug === s) ?? (() => { throw new Error('blocks/free-resources.mjs: no post called ' + s); })()).map((a) => ({ slug: a.slug, title: escHtml(a.title) }));
  writeFileSync(join(ROOT, FREE.page.slug + '.html'), head({
    title: FREE.page.title, desc: FREE.page.desc, url, ogType: 'website', css: TOP_CSS + FREE.css,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', url, name: FREE.page.h1, description: FREE.page.desc, dateModified: FREE.page.updated, isAccessibleForFree: true, publisher: PUBLISHER,
        mainEntity: { '@type': 'ItemList', numberOfItems: all.length, itemListElement: all.map((r, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'CreativeWork', name: r.name, description: r.text, url: abs(r.href), image: abs(r.art ? `/img/blog/${r.art}-s.webp` : r.img[0]), isAccessibleForFree: true } })) } },
      crumbLd([{ name: 'Home', url: `${SITE}/` }, { name: FREE.page.crumb, url }]),
    ],
  }) + `
<main id="main">
  ${topHtml(FREE.page.slug, topCrumbs().replace('>Blog<', '>' + FREE.page.crumb + '<') + FREE.words, 'top-free')}
  ${FREE.main({ art: ART, posts })}
</main>
` + FOOT);
}

// ---- every link between our own pages has to land somewhere ----
const KNOWN = new Set(['/', '/blog', '/privacy', '/eula', '/' + FREE.page.slug, ...PAGES.map((p) => '/' + p.slug), ...withBody.map((a) => '/blog/' + a.slug)]);
for (const x of [...withBody, ...PAGES]) for (const m of x.body.matchAll(/[^!]\[[^\]]+\]\((\/[^\s)#]*)/g)) if (!KNOWN.has(m[1]) && !(/\.\w+$/.test(m[1]) && existsSync(join(ROOT, m[1])))) throw new Error(`${x.slug}: links to ${m[1]}, which doesn't exist`);

// ---- privacy policy (generated, so edit it here and not in privacy.html) ----
const privacyBody = `
<main id="main">
  <div class="article">
    <a class="back" href="/">← Back to Bramble</a>
    <div class="tag">Legal</div>
    <h1>Privacy Policy</h1>
    <p><strong>The short version.</strong> Bramble is a macOS app that runs on your computer. Your manuscripts, characters, notes, and everything else you create live as plain files on your Mac, not on our servers. We can't read your book. We don't want to. We don't train anything on it.</p>
    <h2>What Bramble stores, and where</h2>
    <p>Your projects are non-proprietary files on your disk. They stay there. Bramble does not upload your writing to us, and there is no Bramble cloud your manuscript is copied to. If you choose to keep your library in iCloud, Dropbox, or Google Drive, that is your storage provider under their terms, not ours.</p>
    <h2>What we do collect</h2>
    <p>Only what's needed to sell and license the app, and to run the newsletter if you subscribe. When you buy Bramble, our payment provider handles the transaction and we receive your name, email address, and license status so we can support you and keep your license valid. The free trial runs on your Mac and doesn't ask for your name or email.</p>
    <ol>
      <li><strong>Purchase and license data.</strong> Handled by <a href="https://freemius.com/">Freemius, Inc.</a> (or any successor payment provider), our merchant of record. When you buy Bramble, Freemius collects and stores your name, email address, billing details, and transaction information to process the payment, manage your license, and help with billing. We never see or store your full card information. We receive your name, email, order, and license status. Purchases made before January 1, 2027 were handled by Lemon Squeezy. See the <a href="https://freemius.com/privacy/">Freemius Privacy Policy</a>.</li>
      <li><strong>License activation.</strong> When you enter your license key, Bramble sends it to Freemius with your Mac's name and a random ID made for that activation. That's how your Macs are counted and told apart. The key and ID are sent again if you deactivate that Mac, or if the license saved on it is damaged and has to be checked. Otherwise a lifetime license isn't checked again, so you can keep writing without a connection. None of this includes your writing. As with any web request, Freemius can see your IP address.</li>
      <li><strong>Update checks.</strong> Each time it opens, Bramble asks GitHub, where we publish new versions, whether there's a newer one. The request doesn't include your writing, your name, or your license key. As with any web request, GitHub can see your IP address. Nothing is downloaded until you say yes.</li>
      <li><strong>Optional support contact.</strong> If you email info@trybramble.app, we keep that correspondence to help you.</li>
      <li><strong>Newsletter.</strong> If you subscribe to our newsletter, you sign up on Substack, under Substack's <a href="https://substack.com/tos">terms</a> and <a href="https://substack.com/privacy">privacy policy</a>. Substack shares your email address and subscription activity with us. We use them only to run the newsletter, and you can unsubscribe at any time from any issue.</li>
    </ol>
    <h2>This website (analytics &amp; cookies)</h2>
    <p>This marketing website uses Google Analytics to understand how visitors find and move through the pages, so we can improve them. This is separate from the Bramble app; the app itself still runs no analytics or advertising trackers, as described above.</p>
    <p>We don't use advertising cookies. Google's advertising storage and ad personalization are switched off for everyone who visits, including people who accept analytics cookies.</p>
    <p>If you visit from the European Economic Area, the United Kingdom, Switzerland, or Quebec, analytics cookies are <strong>off by default</strong>, and none are set unless you choose <strong>Accept</strong> on the cookie banner. Elsewhere, analytics runs by default. Wherever you are, you can change your mind any time with the <strong>Cookie choices</strong> link in the footer, and your choice is remembered on your device. While analytics cookies are off, Google still receives basic signals, like a page being visited or a button being clicked, but they don't set or read cookies.</p>
    <p>The homepage can remember where you stopped, so it can offer to take you back there next time. It keeps the section you were reading, and the title if you typed one into the sample book. That note stays in your browser and is never sent to us. We don't keep it for visitors from the European Economic Area, the United Kingdom, Switzerland, or Quebec, or for anyone who has declined cookies. If you press Pause motion, your browser remembers that too. Clearing your browser's data for trybramble.app removes both.</p>
    <h2>What we don't do</h2>
    <p>We don't sell your data. We don't use your writing to train AI. We don't run advertising trackers inside the app. There is no generative AI in your manuscript, by design.</p>
    <h2>Your choices</h2>
    <p>You can request a copy of the limited data we hold (your name, email, order, and license status), ask us to delete it, or deactivate a license from your device. Because your writing lives on your Mac, deleting your account with us does not touch your manuscripts; those are yours to keep or remove.</p>
    <h2>Contact</h2>
    <p>Questions about privacy? Email <strong>info@trybramble.app</strong>. The full, current policy is published at https://trybramble.app/privacy.</p>
    <div class="cta-block"><strong style="font-family:var(--display);font-size:19px">Your words never leave your Mac unless you send them.</strong><div style="margin-top:16px"><a class="btn" href="/#pricing" data-evt="trial_cta_click" data-loc="privacy">Try Bramble Free</a><span class="microtrust" style="margin-left:14px;display:inline-block">14 days. No credit card.</span></div></div>
  </div>
</main>
`;
const privacyPage = head({
  title: 'Privacy Policy | Bramble',
  desc: "Bramble's privacy policy. Your manuscripts stay on your Mac. We don't read your book or train anything on it.",
  url: `${SITE}/privacy`,
  ogType: 'website',
  jsonld: [],
}) + privacyBody + FOOT;
writeFileSync(join(ROOT, 'privacy.html'), privacyPage);

// ---- license agreement: legal/eula.md, word for word the one in the app (EULA.md in the bramble repo). Freemius links here. ----
const eula = readFileSync(join(ROOT, 'legal', 'eula.md'), 'utf8');
if (/\[release date\]/.test(eula) && !process.env.DRAFT) throw new Error('legal/eula.md still has a [release date] to fill in, so it isn\'t ready to publish. To look at it on this Mac: DRAFT=1 node build.mjs');
const eulaBody = `
<main id="main">
  <div class="article">
    <a class="back" href="/">← Back to Bramble</a>
    <div class="tag">Legal</div>
    <h1>${grab(eula, /^# .+$/m, 'the title in legal/eula.md').slice(2)}</h1>
    ${mdToHtml(eula, '<br>').replace('https://trybramble.app/privacy', '<a href="/privacy">$&</a>').replace('info@trybramble.app', '<a href="mailto:$&">$&</a>')}
  </div>
</main>
`;
writeFileSync(join(ROOT, 'eula.html'), head({
  title: 'License Agreement | Bramble',
  desc: 'The license agreement for Bramble, the Mac writing app for novelists.',
  url: `${SITE}/eula`,
  ogType: 'website',
  css: '.article ul{margin:14px 0 14px 22px}.article ul li{margin:8px 0;color:var(--prose)}',
  jsonld: [],
}) + eulaBody + FOOT);

// ---- thank-you (download) page: starts the DMG download, holds the visitor for the
// one high-intent moment the trial funnel has. Noindexed; deliberately NOT in the sitemap.
// The download URL is the unversioned latest-release asset — never link a versioned name.
const DMG_URL = 'https://github.com/elwestcroft/bramble-releases/releases/latest/download/Bramble.dmg';
const thankYouBody = `
<main id="main">
  <div class="article">
    <a class="back" href="/">&larr; Back to Bramble</a>
    <div class="tag">Your download</div>
    <h1>Bramble is on its way.</h1>
    <p><strong>The download starts in a moment.</strong> When it lands: open the file, drag Bramble into your Applications folder, and write. Your 14 days start the first time you open it. No card, nothing to cancel.</p>
    <p class="microtrust">Download not starting? <a href="${DMG_URL}" data-evt="download_fallback_click" data-loc="thankyou">Get Bramble.dmg here</a>.</p>
    <p class="microtrust">Bramble needs macOS 15 Sequoia or later.</p>
    <div class="cta-block"><strong style="font-family:var(--display);font-size:19px">While it downloads: one email worth having.</strong><p class="microtrust" style="margin:10px 0 16px">Launch news, writing tips, and the occasional discount. Free on Substack, no spam, leave anytime.</p><a class="btn btn-ghost" href="https://trybramble.substack.com/subscribe" target="_blank" rel="noopener" data-evt="notify_click" data-loc="thankyou">Stay in the know</a></div>
  </div>
</main>
<script>
(function(){
  var DMG='${DMG_URL}';
  if(window.brambleLoadGA)brambleLoadGA(); // don't wait for a mouse move: many people never make one here
  window.addEventListener('load',function(){
    if(typeof gtag==='function'){gtag('event','download_start',{cta_location:'thankyou'});}
    setTimeout(function(){window.location.href=DMG;},700);
  });
})();
</script>`;
const thankYouPage = head({
  title: 'Your download | Bramble',
  desc: 'Bramble is downloading. Drag it into Applications, open it, and your 14 free days begin.',
  url: `${SITE}/thank-you`,
  ogType: 'website',
  jsonld: [],
  robots: 'noindex',
}) + thankYouBody + FOOT;
writeFileSync(join(ROOT, 'thank-you.html'), thankYouPage);

// ---- sitemap.xml + robots.txt ----
const newest = withBody.map((a) => a.updated || a.date).filter(Boolean).sort().pop() || '';
const entries = [
  { loc: `${SITE}/`, lastmod: newest },
  { loc: `${SITE}/blog`, lastmod: newest },
  { loc: `${SITE}/${FREE.page.slug}`, lastmod: FREE.page.updated },
  { loc: `${SITE}/privacy`, lastmod: newest },
  { loc: `${SITE}/eula`, lastmod: newest },
  ...PAGES.map((p) => ({ loc: `${SITE}/${p.slug}`, lastmod: p.updated })),
  ...withBody.map((a) => ({ loc: `${SITE}/blog/${a.slug}`, lastmod: a.updated || a.date })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
writeFileSync(join(ROOT, 'sitemap.xml'), sitemap);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`Generated ${withBody.length} article page(s), blog index, sitemap (${entries.length} urls), robots.txt`);
console.log('Articles:', withBody.map((a) => a.slug).join(', '));
const bare = withBody.filter((a) => !ART[a.slug]).map((a) => a.slug);
if (bare.length) console.log('No header picture yet (plain heading used):', bare.join(', '));
console.log('Skipped (no body yet):', ARTICLES.filter((a) => !a.body).map((a) => a.slug).join(', ') || 'none');
