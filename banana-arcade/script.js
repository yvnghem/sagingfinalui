/* ============================================================
   DARK SYSTEM — SPA Page Switching  (original behaviour kept)
   + Banana Arcade FX: pixel sprites, night-sea scene, drawer,
     loader, help modal, dropzone preview, history search.
   ============================================================ */

const MAIN_SELECTOR = '.main';

// Tracks which page is actually rendered. (location is already updated when
// popstate fires, so comparing against it made Back/Forward skip the swap.)
let shownFile = location.pathname.split('/').pop() || 'index.html';

async function navigate(url, push = true) {
  if (url === shownFile) { DS.closeMenu(); return; }

  const currentMain = document.querySelector(MAIN_SELECTOR);
  if (!currentMain) return;

  // Fade out
  currentMain.style.opacity = '0';
  currentMain.style.transform = 'translateY(6px)';

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load');
    const html = await res.text();

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const newMain = doc.querySelector(MAIN_SELECTOR);
    if (!newMain) throw new Error('No main content');

    setTimeout(() => {
      currentMain.innerHTML = newMain.innerHTML;
      currentMain.style.opacity = '1';
      currentMain.style.transform = 'translateY(0)';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      shownFile = url;
      DS.afterSwap(url);                         // FX: re-decorate new content
    }, 150);

    // Update sidebar active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.getAttribute('href') === url);
    });

    // Update document title
    document.title = doc.title;

    if (push) history.pushState({ url }, '', url);
    DS.closeMenu();
  } catch (err) {
    // Fallback: regular navigation
    window.location.href = url;
  }
}

/* ---- Intercept sidebar clicks ---- */
document.addEventListener('click', function (e) {
  // FX: buttons that act as links (e.g. "Start New Inspection")
  const go = e.target.closest('[data-href]');
  if (go) { navigate(go.getAttribute('data-href')); return; }

  const link = e.target.closest('.nav-item');
  if (!link) return;

  const href = link.getAttribute('href');
  if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:')) return;

  e.preventDefault();
  navigate(href);
});

/* ---- Handle browser back/forward ---- */
window.addEventListener('popstate', function (e) {
  const url = (e.state && e.state.url) || location.pathname.split('/').pop() || 'index.html';
  navigate(url, false);
});

/* ---- Store initial state ---- */
history.replaceState({ url: location.pathname.split('/').pop() || 'index.html' }, '', location.href);

/* ---- Mark correct nav item on first load ---- */
document.addEventListener('DOMContentLoaded', function () {
  const currentFile = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.getAttribute('href') === currentFile);
  });
});


/* ============================================================
   BANANA ARCADE FX
   ============================================================ */
const DS = (() => {
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };

  // tiny seeded RNG so the scene is identical on every load
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- sprite engine: string rows -> crisp SVG ---------- */
  const PAL = {
    y:'#ffd93b', c:'#fff3c4', g:'#f5a623', b:'#8a5a0a', k:'#3b2410', q:'#4a2a08',
    s:'#6fbf3a', p:'#ff5c8a', n:'#0b1230', m:'#5f7fc4', w:'#a9c3f2', d:'#2f4a8c',
    t:'#4de8ff', f:'#1d3a78', x:'currentColor', e:'#6fd3ff', l:'#2f78c4'
  };
  function sprite(rows, px = 4, cls = '', pal = PAL) {
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    let r = '';
    rows.forEach((row, y) => {
      let x = 0;
      while (x < w) {
        const c = row[x] || '.';
        if (c === '.' || c === ' ') { x++; continue; }
        let e = x + 1;
        while (e < w && (row[e] || '.') === c) e++;
        r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${pal[c] || 'currentColor'}"/>`;
        x = e;
      }
    });
    return `<svg class="px ${cls}" viewBox="0 0 ${w} ${h}" width="${w * px}" height="${h * px}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${r}</svg>`;
  }
  const spriteURI = (rows, px) => {
    const s = sprite(rows, px).replace('class="px "', 'xmlns="http://www.w3.org/2000/svg"');
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  };

  /* ---------- hand-drawn sprites ---------- */
  const BANANA = [
    '.............kk..',
    '............ksk..',
    '...........kyyk..',
    '..........kcyyk..',
    '.........kcyyyk..',
    '........kcyyygk..',
    '.......kcyyyygk..',
    '......kcyyyyggk..',
    '.....kcyyyyggk...',
    '....kcyyyyggk....',
    '...kcyyyyggk.....',
    '..kcyyyggk.......',
    '.kbcyyggk........',
    '.kbbyggk.........',
    '..kbbkk..........',
    '...kkk...........'
  ];
  const CLOUD_A = [
    '.........mmmm...........',
    '.......mmwwwwmm.........',
    '...mmmmwwwwwwwwmmm......',
    '.mmwwwwwwwwwwwwwwwmm....',
    'mmwwwwwwwwwwwwwwwwwwmm..',
    '.dddddddddddddddddddddd.'
  ];
  const CLOUD_B = [
    '....mmm.........',
    '..mmwwwmm...mm..',
    '.mwwwwwwwmmwwwm.',
    'mwwwwwwwwwwwwwwm',
    '.dddddddddddddd.'
  ];
  const FISH = [
    '...ff.....',
    '.ffffff..f',
    'ffffffffff',
    '.ffffff..f',
    '...ff.....'
  ];
  const WAVE = [
    '..ee......ee....',
    '.eeee....eeee...',
    'll..ll..ll..ll..'
  ];
  const ICONS = {
    'index.html':      ['xxxx.xxxx','xxxx.xxxx','xxxx.xxxx','xxxx.xxxx','.........','xxxx.xxxx','xxxx.xxxx','xxxx.xxxx','xxxx.xxxx'],
    'inspection.html': ['xxx...xxx','x.......x','x.......x','...xxx...','...xxx...','...xxx...','x.......x','x.......x','xxx...xxx'],
    'history.html':    ['..xxxxx..','.x.....x.','x...x...x','x...x...x','x...xxx.x','x.......x','x.......x','.x.....x.','..xxxxx..'],
    'dataset.html':    ['.xxxxxxx.','xxxxxxxxx','.xxxxxxx.','x.......x','.xxxxxxx.','x.......x','.xxxxxxx.','x.......x','.xxxxxxx.'],
    'model.html':      ['....xx...','....xx...','....xx.xx','....xx.xx','xx..xx.xx','xx..xx.xx','xx..xx.xx','xx..xx.xx','xxxxxxxxx'],
    'settings.html':   ['....x....','.x.xxx.x.','.xxxxxxx.','..xx.xx..','xxxx.xxxx','..xx.xx..','.xxxxxxx.','.x.xxx.x.','....x....']
  };

  /* ---------- generated sprites (math) ---------- */
  // Banana-shaped crescent moon
  function moonRows() {
    const W = 46, H = 46;
    const o = { x: 22, y: 24, r: 21 }, i = { x: 28.6, y: 17.4, r: 20 };
    const dx = i.x - o.x, dy = i.y - o.y, d = Math.hypot(dx, dy);
    const a = (o.r * o.r - i.r * i.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, o.r * o.r - a * a));
    const px = o.x + a * dx / d, py = o.y + a * dy / d;
    const t1 = { x: px + h * dy / d, y: py - h * dx / d }, t2 = { x: px - h * dy / d, y: py + h * dx / d };
    const rows = [];
    for (let y = 0; y < H; y++) {
      let row = '';
      for (let x = 0; x < W; x++) {
        const cx = x + .5, cy = y + .5;
        const dO = Math.hypot(cx - o.x, cy - o.y), dI = Math.hypot(cx - i.x, cy - i.y);
        if (dO <= o.r && dI > i.r) {
          const eO = o.r - dO, eI = dI - i.r;
          let ch = 'y';
          if (eO < 1.3) ch = 'b'; else if (eO < 3.6) ch = 'g'; else if (eI < 2.4) ch = 'c';
          if (ch === 'g' && (x * 7 + y * 13) % 29 === 0) ch = 'b';
          if (Math.hypot(cx - t1.x, cy - t1.y) < 3.6) ch = 's';
          if (Math.hypot(cx - t2.x, cy - t2.y) < 3.2) ch = 'q';
          row += ch;
        } else row += '.';
      }
      rows.push(row);
    }
    return rows;
  }

  // Banana-hulled boat: base + two flag frames
  function boatRows() {
    const W = 48, H = 27;
    const mk = () => Array.from({ length: H }, () => Array(W).fill('.'));
    const base = mk(), fa = mk(), fb = mk();
    const inE = (x, y, cx, cy, rx, ry) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1;
    const cols = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (y + .5 >= 13 && inE(x, y, 24, 13, 24, 12) && !inE(x, y, 24, 7.5, 22, 10.5)) (cols[x] = cols[x] || []).push(y);
    }
    Object.entries(cols).forEach(([x, ys]) => {
      const lo = Math.min(...ys), hi = Math.max(...ys);
      ys.forEach(y => {
        let c = 'y';
        if (y === lo) c = 'c'; else if (y >= hi - 1) c = 'g';
        if (y === hi) c = 'b';
        if (+x < 3 || +x >= W - 3) c = 'q';
        base[y][x] = c;
      });
    });
    for (let y = 11; y <= 17; y++) for (let x = 17; x <= 29; x++) base[y][x] = 'n';   // cabin
    [[19,13],[20,13],[24,13],[25,13],[26,13]].forEach(([x, y]) => base[y][x] = 't');   // windows
    for (let y = 1; y <= 11; y++) base[y][22] = 'n';                                   // mast
    for (let x = 14; x <= 31; x++) base[10][x] = base[10][x] === '.' ? 'n' : base[10][x]; // cabin roof lip
    const flag = (g, rowsX) => rowsX.forEach(([y, x0, x1]) => { for (let x = x0; x <= x1; x++) g[y][x] = 'p'; });
    flag(fa, [[1,23,27],[2,23,29],[3,23,28],[4,23,26]]);
    flag(fb, [[1,23,26],[2,23,28],[3,23,29],[4,23,27]]);
    const j = g => g.map(r => r.join(''));
    return { base: j(base), fa: j(fa), fb: j(fb), W, H };
  }

  /* ---------- world: ambient + hero scene ---------- */
  function buildWorld() {
    if ($('.fx-scene')) return;

    // ambient underwater details (fixed, behind everything)
    const amb = el('div', 'fx-ambient');
    for (let i = 0; i < 16; i++) {
      const s = [6, 8, 10, 12][Math.floor(rnd() * 4)];
      const b = el('i', 'fx-bubble');
      b.style.cssText = `left:${(rnd() * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-duration:${(16 + rnd() * 20).toFixed(1)}s;animation-delay:-${(rnd() * 30).toFixed(1)}s`;
      amb.appendChild(b);
    }
    for (let i = 0; i < 4; i++) {
      const f = el('div', 'fx-fish' + (i % 2 ? ' rev' : ''), sprite(FISH, 4 + (i % 2) * 2));
      f.style.cssText = `top:${(46 + rnd() * 46).toFixed(0)}vh;animation-duration:${(55 + rnd() * 40).toFixed(0)}s;animation-delay:-${(rnd() * 60).toFixed(0)}s`;
      amb.appendChild(f);
    }
    [[6,62],[88,48],[72,84],[20,88]].forEach(([l, t], i) => {
      const f = el('div', 'fx-float', sprite(BANANA, 3));
      f.style.cssText = `left:${l}%;top:${t}vh;animation-duration:${8 + i * 2}s`;
      amb.appendChild(f);
    });
    document.body.prepend(amb);

    // hero scene
    const scene = el('div', 'fx-scene');
    const sky = el('div', 'fx-sky');
    for (let i = 0; i < 70; i++) {
      const s = rnd() > .8 ? 4 : 2;
      const st = el('i', 'fx-star');
      st.style.cssText = `left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 330).toFixed(0)}px;width:${s}px;height:${s}px;animation-delay:-${(rnd() * 3).toFixed(1)}s;animation-duration:${(2 + rnd() * 3).toFixed(1)}s`;
      sky.appendChild(st);
    }
    scene.appendChild(sky);

    const moon = el('div', 'fx-moon', sprite(moonRows(), 5));
    scene.appendChild(moon);

    [[56, 340, 150], [140, 250, 190], [250, 360, 230]].forEach(([top, w, dur], i) => {
      const c = el('div', 'fx-cloud', sprite(i % 2 ? CLOUD_B : CLOUD_A, 6));
      c.style.cssText = `top:${top}px;width:${w}px;animation-duration:${dur}s;animation-delay:-${(i * 53) % dur}s;opacity:${i === 1 ? .55 : .8}`;
      scene.appendChild(c);
    });

    scene.appendChild(el('div', 'fx-sea'));

    const waveImg = spriteURI(WAVE, 4);
    ['', 'two', 'three'].forEach(cls => {
      const w = el('div', 'fx-waves ' + cls);
      w.style.backgroundImage = waveImg;
      scene.appendChild(w);
    });

    const refl = el('div', 'fx-reflect');
    [96, 80, 66, 74, 52, 60, 38, 44, 26].forEach((wd, i) => {
      const b = el('i'); b.style.width = wd + '%'; b.style.animationDelay = `-${(i * .37).toFixed(2)}s`;
      b.style.opacity = (1 - i * .09).toFixed(2);
      refl.appendChild(b);
    });
    scene.appendChild(refl);

    const B = boatRows();
    const boat = el('div', 'fx-boat');
    boat.innerHTML = sprite(B.base, 4) +
      `<span class="flag-a">${sprite(B.fa, 4)}</span><span class="flag-b">${sprite(B.fb, 4)}</span>`;
    scene.appendChild(boat);

    document.body.insertBefore(scene, $('.app'));
  }

  /* ---------- chrome: brand/nav icons, drawer, help modal ---------- */
  function decorateChrome() {
    const bi = $('.brand-icon');
    if (bi && !bi.dataset.fx) { bi.dataset.fx = 1; bi.innerHTML = sprite(BANANA, 2); }
    document.querySelectorAll('.nav-item').forEach(a => {
      if (a.dataset.fx) return;
      a.dataset.fx = 1;
      const rows = ICONS[a.getAttribute('href')];
      const old = $('.nav-icon', a);
      if (rows && old) old.outerHTML = sprite(rows, 2, 'nav-pix');
    });

    if (!$('.fx-burger')) {
      const burger = el('button', 'fx-burger', '<i></i>');
      burger.type = 'button';
      burger.setAttribute('aria-label', 'Open menu');
      burger.addEventListener('click', () => document.body.classList.toggle('menu-open'));
      const back = el('div', 'fx-backdrop');
      back.addEventListener('click', closeMenu);
      document.body.append(burger, back);
    }

    const help = $('.help-btn');
    if (help && !help.dataset.fx) {
      help.dataset.fx = 1;
      help.setAttribute('aria-label', 'How it works');
      const modal = el('div', 'fx-modal');
      modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = `
        <div class="card fx-dialog">
          <div class="card-head card-head--bordered"><h3 class="card-title">How it works</h3></div>
          <div class="card-body">
            <p>Grade Lakatan bananas from a single photo.</p>
            <ol class="fx-steps">
              <li>Open Banana Inspection and add a clear, well-lit photo.</li>
              <li>YOLOv11-Nano finds each banana in the image.</li>
              <li>ResNet-50 labels its ripeness and freshness.</li>
              <li>You get a quality score and a Pass, Caution or Fail result.</li>
            </ol>
            <button type="button" class="btn-primary fx-close">Got it</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      const open = () => { modal.classList.add('open'); $('.fx-close', modal).focus(); };
      const close = () => { modal.classList.remove('open'); help.focus(); };
      help.addEventListener('click', open);
      $('.fx-close', modal).addEventListener('click', close);
      modal.addEventListener('click', e => { if (e.target === modal) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); closeMenu(); } });
    }
  }

  function closeMenu() { document.body.classList.remove('menu-open'); }

  /* ---------- per-page content enhancements ---------- */
  function initDropzone(root) {
    const dz = $('.dropzone', root);
    if (!dz || dz.dataset.fx) return;
    dz.dataset.fx = 1;

    const icon = $('.dropzone-icon', dz);
    if (icon) icon.innerHTML = sprite(BANANA, 4);

    const input = el('input'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; input.hidden = true;
    const pv = el('div', 'dz-preview', '<img alt="Selected banana photo preview"><span></span>');
    dz.append(input, pv);
    dz.tabIndex = 0; dz.setAttribute('role', 'button'); dz.setAttribute('aria-label', 'Upload banana image');

    let url = null;
    const clear = () => { if (url) URL.revokeObjectURL(url); url = null; dz.classList.remove('has-file'); input.value = ''; };
    const show = file => {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return;
      clear();
      url = URL.createObjectURL(file);
      $('img', pv).src = url;
      $('span', pv).textContent = file.name;
      dz.classList.add('has-file');
    };

    dz.addEventListener('click', e => { if (e.target !== input) input.click(); });
    dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', () => show(input.files[0]));
    ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('is-drag'); }));
    ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('is-drag'); }));
    dz.addEventListener('drop', e => show(e.dataTransfer.files[0]));

    const reset = $('.btn-icon[title="Reset"]', root);
    if (reset) reset.addEventListener('click', clear);
  }

  function initSearch(root) {
    const q = $('.search-input', root), tb = $('.table tbody', root);
    if (!q || !tb || q.dataset.fx) return;
    q.dataset.fx = 1;
    const title = $('.card-title', q.closest('.card'));
    const rows = [...tb.querySelectorAll('tr')];
    q.addEventListener('input', () => {
      const v = q.value.trim().toLowerCase();
      let n = 0;
      rows.forEach(tr => { const hit = !v || tr.textContent.toLowerCase().includes(v); tr.style.display = hit ? '' : 'none'; if (hit) n++; });
      if (title) title.textContent = v ? `${n} of ${rows.length} Records` : `${rows.length} Records`;
    });
  }

  function enhance(root) {
    initDropzone(root);
    initSearch(root);
  }

  function setHome(url) {
    const f = url || location.pathname.split('/').pop() || 'index.html';
    document.body.classList.toggle('is-home', f === 'index.html' || f === '');
  }

  function afterSwap(url) { setHome(url); enhance($(MAIN_SELECTOR)); }

  /* ---------- boot loader (once per session) ---------- */
  function boot() {
    let seen = false;
    try { seen = sessionStorage.getItem('ds-booted') === '1'; sessionStorage.setItem('ds-booted', '1'); } catch (e) {}
    if (seen || reduceMotion) return;
    const n = 12;
    const ov = el('div', 'fx-boot',
      sprite(BANANA, 6) +
      '<div class="fx-boot-text">LOADING BANANAS</div>' +
      '<div class="fx-boot-bar">' + '<i></i>'.repeat(n) + '</div>');
    document.body.appendChild(ov);
    const bars = ov.querySelectorAll('.fx-boot-bar i');
    let k = 0;
    const t = setInterval(() => {
      if (k < n) bars[k++].classList.add('on');
      else { clearInterval(t); ov.classList.add('done'); setTimeout(() => ov.remove(), 450); }
    }, 70);
  }

  function init() {
    setHome();
    buildWorld();
    decorateChrome();
    enhance(document);
  }

  boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { afterSwap, closeMenu };
})();
