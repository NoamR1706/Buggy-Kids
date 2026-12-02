// Runs on Netlify at every deploy. Reads content/*.json (edited from /admin)
// and writes them into index.html (activities between the ACT-* markers; birthday, gallery and reviews by section structure).
// No dependencies. Safe to run many times.
const fs = require('fs');

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let data = { items: [] };
try { data = JSON.parse(fs.readFileSync('content/activities.json', 'utf8')); }
catch (e) { console.warn('activities.json missing or invalid - no extra activities added'); }
const items = (data.items || []).filter((it) => it && it.title);

const tabs = [];
const rows = [];
items.forEach((it, i) => {
  const id = 'c' + (i + 1);
  const wa = 'https://wa.me/972533885833?text=' +
    encodeURIComponent('שלום, אשמח לשמוע על ' + it.title);
  tabs.push(
    `<button type="button" role="tab" aria-selected="false" id="tb-${id}" aria-controls="tp-${id}" tabindex="-1"><b>${esc(it.title)}</b></button>`);

  const img = it.image
    ? `<div class="ph" data-r><img src="${esc(String(it.image).replace(/^\//, ''))}" loading="lazy" decoding="async" width="800" height="600" alt="${esc(it.title)}"></div>`
    : '';
  const fine = it.age ? `<p class="fine">מתאים לגילאי <bdi dir="ltr">${esc(it.age)}</bdi>.</p>` : '';
  const price = (it.price !== undefined && it.price !== null && String(it.price) !== '')
    ? `<span class="price"><bdi dir="ltr">${esc(it.price)} <span class="sh">₪</span></bdi>${it.price_note ? ' ' + esc(it.price_note) : ''}</span>`
    : '';
  const paras = String(it.text || '').split(/\n+/).filter(Boolean)
    .map((t) => `<p>${esc(t)}</p>`).join('\n        ');
  rows.push(`    <div class="row${i % 2 === 0 ? '' : ' flip'}" role="tabpanel" id="tp-${id}" aria-labelledby="tb-${id}">
      ${img}
      <div class="tx" data-r style="--d:70ms">
        <h3>${esc(it.title)}</h3>
        ${paras}
        ${fine}
        <div class="foot-row">${price}<a class="more" href="${wa}" target="_blank" rel="noopener">שאלו אותנו</a></div>
      </div>
    </div>`);
});


// ---------- helpers for the other editable sections ----------
const readJson = (f) => { try { return (JSON.parse(fs.readFileSync(f, 'utf8')).items || []); } catch (e) { console.warn(f + ' missing or invalid - section left as is'); return null; } };
const clean = (p) => String(p || '').replace(/^\//, '');
// <img> with a phone-size variant (NAME-s.webp) when such a file exists next to the image
const picture = (path, alt, extra) => {
  const p = clean(path); if (!p) return '';
  const sm = p.replace(/\.webp$/, '-s.webp');
  const srcset = (sm !== p && fs.existsSync(sm)) ? ` srcset="${esc(sm)} 520w, ${esc(p)} 1000w"` : '';
  return `<img src="${esc(p)}"${srcset} loading="lazy" decoding="async" alt="${esc(alt)}"${extra || ''}>`;
};
const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
const money = (v) => `<bdi dir="ltr">${esc(v)} <span class="sh">₪</span></bdi>`;
const WA = 'https://wa.me/972533885833?text=';

// ---------- birthday packages ----------
const bdItems = (readJson('content/birthday.json') || []).filter((p) => p && p.title);
const bdTabs = bdItems.map((p, i) =>
  `      <button type="button" role="tab" aria-selected="${i === 0}" id="tb-p${i + 1}" aria-controls="tp-p${i + 1}"${i === 0 ? '' : ' tabindex="-1"'}><b>${esc(p.title)}</b></button>`);
const bdPkgs = bdItems.map((p, i) => {
  const extras = (p.extras || []).filter((x) => x && x.name)
    .map((x) => `<span class="ex">${esc(x.name)}${x.price ? ' ' + money(x.price) : ''}</span>`).join('');
  const paras = String(p.text || '').split(/\n+/).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('\n        ');
  const ph = p.image ? `<div class="ph">${picture(p.image, p.alt || p.title, ` sizes="(min-width:760px) 45vw, 92vw"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}`)}</div>` : '';
  return `      <div class="pkg" data-r${i ? ` style="--d:${Math.min(i, 3) * 70}ms"` : ''} role="tabpanel" id="tp-p${i + 1}" aria-labelledby="tb-p${i + 1}">
        ${ph}
        <h3>${esc(p.title)}</h3>
        ${p.price ? `<p class="pp">${money(p.price)}</p>` : ''}
        ${paras}
        ${extras ? `<p class="extra">תוספות: ${extras}</p>` : ''}
        <a class="btn btn-sun" href="${WA}${encodeURIComponent('שלום, אשמח לשמוע על חבילת יום הולדת: ' + p.title)}" target="_blank" rel="noopener">${esc(p.button || 'שאלו על החבילה')}</a>
      </div>`;
});

// ---------- gallery ("איך זה נראה אצלנו") ----------
const galItems = (readJson('content/gallery.json') || []).filter((g) => g && g.image);
const galHtml = galItems.map((g) => {
  const cap = g.caption || '';
  const alt = g.alt || cap || 'תמונה מהמתחם';
  return `      <figure${g.wide ? ' class="w"' : ''}><button type="button" data-full="${esc(clean(g.image))}" aria-label="הגדלת התמונה: ${esc(cap || alt)}">${picture(g.image, alt, ` sizes="50vw"${g.focus ? ` style="object-position:${esc(g.focus)}"` : ''}`)}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</button></figure>`;
});

// ---------- parent reviews ("מה הורים מספרים") ----------
const rvItems = (readJson('content/reviews.json') || []).filter((r) => r && r.name && r.text);
const rvHtml = rvItems.map((r) => {
  const n = Math.max(1, Math.min(5, parseInt(r.stars, 10) || 5));
  const ph = r.image
    ? `<button type="button" class="rph" data-full="${esc(clean(r.image))}" data-cap="${esc(r.name)}" aria-label="הגדלת התמונה מההמלצה של ${esc(r.name)}">${picture(r.image, 'תמונה מההמלצה של ' + r.name, ' sizes="(min-width:900px) 360px, 84vw"')}</button>`
    : '';
  return `<li class="rc">${ph}<div class="rb"><div class="stars" role="img" aria-label="${n} מתוך 5 כוכבים">${star.repeat(n)}</div><blockquote><p dir="auto">${esc(r.text)}</p></blockquote><div class="rn"><span class="av" aria-hidden="true">${esc(Array.from(r.name.trim())[0] || '')}</span><cite dir="auto">${esc(r.name)}</cite></div></div></li>`;
});

let html = fs.readFileSync('index.html', 'utf8');
const swap = (name, body) => {
  const re = new RegExp(`(<!--${name}-->)[\\s\\S]*?(<!--/${name}-->)`);
  if (!re.test(html)) throw new Error('marker missing: ' + name);
  html = html.replace(re, (_, a, b) => `${a}\n${body}\n    ${b}`);
};
swap('ACT-TABS', tabs.join('\n    '));
swap('ACT-ROWS', rows.join('\n'));
// These sections are found by their structure (no markers needed in index.html).
const swapRe = (name, re, body) => {
  if (!re.test(html)) throw new Error('section not found: ' + name);
  html = html.replace(re, (_, a, c) => `${a}\n${body}\n    ${c}`);
};
if (bdItems.length) {
  swapRe('birthday tabs', /(data-tabs="#birthday \.pkg">)[\s\S]*?(<\/div>\s*<div class="pkgs">)/, bdTabs.join('\n'));
  swapRe('birthday packages', /(<div class="pkgs">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, bdPkgs.join('\n'));
}
if (galItems.length) swapRe('gallery', /(<div class="gal">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/, galHtml.join('\n'));
if (rvItems.length) swapRe('reviews', /(<ul class="rv-track">)[\s\S]*?(<\/ul>)/, rvHtml.join('\n'));
if (rvItems.length) html = html.replace(/(<span class="rv-c"><bdi dir="ltr">)\d+( \/ )\d+(<\/bdi>)/, `$11$2${rvItems.length}$3`);
fs.writeFileSync('index.html', html);
console.log('extra activities:', items.length, '| birthday packages:', bdItems.length, '| gallery:', galItems.length, '| reviews:', rvItems.length);
