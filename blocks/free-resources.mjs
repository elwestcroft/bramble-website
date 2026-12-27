// The Free Resources page: /free-resources. To add a resource, put its file in files/, its picture in img/free/ (or use a post's), and a block in GROUPS.
// meta is what they get, href is where the button goes, more is an optional second link: [words, address, and a tracking name if it's a file]. build.mjs checks that every file and picture exists.
export const page = {
  slug: 'free-resources',
  title: 'Free Resources for Writers: Templates and Guides | Bramble',
  crumb: 'Free Resources',
  h1: 'Free Resources for Writers',
  lede: 'Printables, templates, and guides for planning and writing a novel. Take whatever helps. No email needed.',
  desc: 'Free resources for novelists: a printable 2027 novel plan, a series bible template, and a 20-page guide to writing LitRPG. No email needed.',
  updated: '2026-12-27',
};
const SUBSTACK = 'https://trybramble.substack.com/subscribe';

export const GROUPS = [
  { h2: 'Plan your novel', items: [
    { id: 'novel-plan', name: 'Your 2027 novel plan', meta: 'PDF, 1 page, two versions', img: ['/img/free/novel-plan.webp', 1128, 810], alt: 'The top of the one-page plan: the knight holds up a finished book on a castle made of numbered bricks, with a row for each month.',
      text: 'A printable novel planner for the whole year. Color in a brick for every 1,000 words, and build a castle as you go. Ten bricks a month from March gets you an 80,000-word first draft by December 31, with June and October left free for catching up. The ink saver is black outlines on white.',
      href: '/files/bramble-2027-novel-plan.pdf', button: 'Download in color', more: ['Download the ink saver', '/files/bramble-2027-novel-plan-ink-saver.pdf', 'novel-plan-ink-saver'] },
    { id: 'series-bible', name: 'Series bible template', meta: 'Word file', art: 'series-bible-template', alt: 'The knight writes with a giant quill in a huge book with seven tabs.',
      text: 'Seven short tables for your characters, places, items, rules, timeline, open threads, and style. It opens in Word, Google Docs, or Pages.',
      href: '/files/series-bible-template.docx', button: 'Download the template', more: ['See an example', '/blog/series-bible-template'] },
  ] },
  { h2: 'Write LitRPG', items: [
    { id: 'litrpg-guide', name: 'Your 2027 guide to writing LitRPG', meta: 'PDF, 20 pages', img: ['/img/free/litrpg-guide.webp', 1128, 836], alt: 'The guide’s cover, made to look like an old video game: a slime, a goblin with a big backpack, and a skeleton wait on three dungeon floors.',
      text: 'Build your System, write level-ups readers care about, and keep your numbers straight. It’s dressed up as an old game manual, with a worksheet at the back.',
      href: '/files/bramble-2027-litrpg-guide.pdf', button: 'Download the guide' },
    { id: 'stat-blocks', name: 'LitRPG stat block examples', meta: 'Copy and paste', art: 'litrpg-stat-block-examples', alt: 'The knight, sweating, meets a huge smiling troll called Evil Troll Lvl 98.',
      text: 'Ten stat blocks to copy and change, from a full character sheet to a one-line level-up.',
      href: '/blog/litrpg-stat-block-examples', button: 'Copy the examples' },
    { id: 'stat-log', name: 'LitRPG stat log', meta: 'Copy into a spreadsheet', art: 'track-litrpg-stats-systems-progression', alt: 'A small pixel hero climbs green steps toward a treasure chest.',
      text: 'One row for every stat change, with the chapter and the reason. You’ll always know if that 31 was a curse or a typo.',
      href: '/blog/track-litrpg-stats-systems-progression', button: 'Copy the layout' },
  ] },
];
export const READ = ['how-to-plan-a-book-series', 'writing-sprints-guide', 'how-to-track-characters-long-series', 'organize-fantasy-worldbuilding-notes', 'writing-with-adhd'];

export const words = `
      <h1>${page.h1}</h1>
      <p class="lede">${page.lede}</p>
      <div class="cta-row"><a class="btn" href="${SUBSTACK}" data-evt="notify_click" data-loc="free-resources-top">Get new ones by email</a></div>`;

const tile = (r, art) => {
  const [src, w, h] = r.art ? [`/img/blog/${r.art}-s.webp`, art[r.art].cw, art[r.art].sh] : r.img, file = r.href.startsWith('/files/');
  return `<article class="res" id="${r.id}">
        <img src="${src}" width="${w}" height="${h}" alt="${r.alt}" loading="lazy">
        <div class="res-in"><p class="res-meta">${r.meta}</p>
        <h3>${r.name}</h3>
        <p>${r.text}</p>
        <div class="res-go"><a class="btn${file ? '' : ' btn-ghost'}" href="${r.href}" data-evt="${file ? 'resource_download' : 'resource_open'}" data-loc="${r.id}">${r.button}</a>${r.more ? `<a class="res-more" href="${r.more[1]}"${r.more[1].startsWith('/files/') ? ` data-evt="resource_download" data-loc="${r.more[2]}"` : ''}>${r.more[0]}</a>` : ''}</div></div>
      </article>`;
};
export const main = ({ art, posts }) => `
  <div class="wrap free">
    ${GROUPS.map((g) => `<section aria-labelledby="${g.items[0].id}-h"><h2 id="${g.items[0].id}-h">${g.h2}</h2>
      <div class="shelf n${g.items.length}">
      ${g.items.map((r) => tile(r, art)).join('\n      ')}
      </div></section>`).join('\n    ')}
    <section class="post-me" aria-labelledby="more-h">
      <div><h2 id="more-h">Want the next one?</h2>
      <p>Subscribe on Substack, and new resources and writing tips will come to your inbox. It’s free, and easy to leave.</p>
      <a class="btn btn-big" href="${SUBSTACK}" data-evt="notify_click" data-loc="free-resources">Subscribe on Substack</a></div>
      <img src="/img/free/knight-calls.webp" width="701" height="800" alt="" loading="lazy">
    </section>
    <div class="free-foot">
      <section aria-labelledby="read-h"><h2 id="read-h">Writing guides to go with them</h2>
        <ul>${posts.map((p) => `<li><a href="/blog/${p.slug}">${p.title}</a></li>`).join('')}</ul></section>
      <section aria-labelledby="ask-h"><h2 id="ask-h">Good to know</h2>
        <h3>Do I need Bramble to use these?</h3><p>No. They work on any computer, or on paper. Bramble is our <a href="/">novel writing software for Mac</a>, if you’d like your story bible and your draft in one place.</p>
        <h3>How do I print the PDFs?</h3><p>The novel plan is one US Letter page. The color one has a dark background and uses a lot of ink, so there’s an ink saver too. The LitRPG guide has half-size pages, so two fit on each sheet.</p></section>
    </div>
  </div>`;

export const css = `
.top-free .btn{background:#1F4231;color:#F3ECDB}.top-free .btn:hover{background:#1A1F1C}.top-free .cta-row{margin-top:26px}
.free{width:min(1240px,100% - 64px);max-width:none;padding:56px 0 80px}.free section{padding:0}.free h2{font-size:clamp(1.75rem,3vw,2.25rem);margin:0 0 22px;text-wrap:balance}
.shelf{display:grid;gap:24px;margin-bottom:64px}.shelf.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.shelf.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.res{position:relative;display:flex;flex-direction:column;overflow:hidden;scroll-margin-top:92px;background:var(--card);border:1px solid var(--hairline);border-radius:12px;transition:border-color .2s}
.res:hover,.res:target{border-color:var(--green)}.res>img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover}.shelf.n2 .res>img{aspect-ratio:3/2;object-position:50% 0}
.res-in{display:flex;flex:1;flex-direction:column;padding:22px 26px 26px}.res h3{font-size:1.4rem;line-height:1.2;text-wrap:balance}.res-meta{margin-bottom:6px;font-size:.94rem;font-weight:600;color:var(--green)}
.res h3+p{margin:10px 0 22px;font-size:1rem;line-height:1.55;text-wrap:pretty;color:var(--prose)}.res .btn-ghost{border-color:#F3ECDB66}.res .btn-ghost:hover{border-color:var(--green)}.res-go{display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px;margin-top:auto}
.res .btn{display:inline-flex;align-items:center;min-height:46px;padding:8px 20px}.res .btn:hover{transform:none}.res .btn::after{content:"";position:absolute;inset:0;border-radius:inherit}
.res-more{position:relative;z-index:1;display:inline-flex;align-items:center;min-height:44px;color:var(--sage-hover)}
.free .post-me{position:relative;isolation:isolate;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:32px;margin-bottom:64px;padding:0 clamp(24px,5vw,64px);overflow:hidden;border-radius:14px;background:#2A523E}
.post-me>div{padding:48px 0 72px}.post-me h2{margin:0 0 12px}.post-me p{max-width:44ch;margin:0 0 26px;font-size:1.125rem;text-wrap:pretty;color:#DCE4D8}.post-me img{display:block;align-self:end;width:auto;height:310px;margin:28px 0 14px}.post-me::after{content:"";position:absolute;z-index:-1;inset:auto 0 -1px;height:44px;background:#1A1F1C;-webkit-mask:url(/img/story/edge-b.svg) 50%/100% 100% no-repeat;mask:url(/img/story/edge-b.svg) 50%/100% 100% no-repeat}
.free-foot{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px 56px}.free-foot h2{font-size:1.5rem;margin:0 0 14px}.free-foot ul{list-style:none}.free-foot li a{display:block;padding:11px 0;line-height:1.4;text-decoration:none;color:var(--sage-hover)}.free-foot li+li{border-top:1px solid var(--hairline)}.free-foot li a:hover{text-decoration:underline}
.free-foot h3{margin:0 0 6px;font:600 1.0625rem/1.4 var(--body);letter-spacing:0}.free-foot p{color:var(--prose)}.free-foot p+h3{margin-top:22px}
@media(max-width:960px){.shelf.n3{grid-template-columns:repeat(2,minmax(0,1fr))}.shelf.n3 .res:first-child{grid-column:1/-1}.shelf.n3 .res:first-child>img{aspect-ratio:2/1;object-position:50% 0}}
@media(max-width:700px){.free{width:calc(100% - 44px);padding-top:36px}.shelf.n2,.shelf.n3,.free-foot{grid-template-columns:minmax(0,1fr)}.shelf.n3 .res:first-child{grid-column:auto}.shelf.n3 .res:first-child>img,.shelf.n2 .res>img,.shelf .res>img{aspect-ratio:7/5}.shelf{margin-bottom:48px}.res-in{padding:20px 20px 22px}
  .free .post-me{grid-template-columns:minmax(0,1fr);gap:0;padding:0 24px;text-align:left}.post-me>div{padding:36px 0 20px}.post-me img{height:220px;justify-self:center;margin-top:0}}
@media(max-width:560px){.top-free .btn,.post-me .btn{display:block;width:100%;text-align:center}}
`;
