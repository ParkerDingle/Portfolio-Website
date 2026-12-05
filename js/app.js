/* Parker's room: interactive pixel-art portfolio.
   Text lives in js/content.js; positions and the hit map in js/layout.js (generated from the art). */
(() => {
  'use strict';
  const C = window.CONTENT, L = window.LAYOUT;
  { const hl = document.getElementById('hudLooking'); if (hl) hl.textContent = 'Looking for: ' + C.lookingFor; }
  const NW = 400, NH = 225;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };

  const app = $('#app'), viewport = $('#viewport'), scene = $('#scene'), room = $('#room'), fx = $('#fx');
  const fxc = fx.getContext('2d');
  const screenEl = $('#screen'), inner = $('#screenInner'), staticCv = $('#static'), anchor = $('#screenAnchor');
  const remoteEl = $('#remote'), irled = $('#irled'), beam = $('#beam'), reticle = $('#reticle');
  const label = $('#label'), bubble = $('#bubble'), particles = $('#particles'), photo = $('#photo');
  const panel = $('#panel'), panelBody = $('#panelBody'), panelTitle = $('#panelTitle'), veil = $('#veil');

  /* ------------------------------------------------------------------ hit map */
  const HIT = new Uint8Array(NW * NH);
  for (let i = 0, p = 0; i < L.hit_rle.length; i += 2) { HIT.fill(L.hit_rle[i], p, p + L.hit_rle[i + 1]); p += L.hit_rle[i + 1]; }
  const ID2NAME = {};
  for (const [k, v] of Object.entries(L.ids)) ID2NAME[v] = k;
  const OUTLINE = {};
  for (let y = 0; y < NH; y++) {
    for (let x = 0; x < NW; x++) {
      const v = HIT[y * NW + x];
      const nb = [x > 0 ? HIT[y * NW + x - 1] : 0, x < NW - 1 ? HIT[y * NW + x + 1] : 0, y > 0 ? HIT[(y - 1) * NW + x] : 0, y < NH - 1 ? HIT[(y + 1) * NW + x] : 0];
      for (const n of nb) {
        if (n && n !== v) { (OUTLINE[n] = OUTLINE[n] || new Set()).add(y * NW + x); }
      }
    }
  }
  for (const k in OUTLINE) OUTLINE[k] = [...OUTLINE[k]];

  const NAMES = {
    tv: ['TV', 'My projects · click to watch'], vhs: ['VHS TAPES', 'Work experience'], jacket: ['LETTERMAN JACKET', 'School & clubs'],
    trophy_cup: ['TROPHY', 'Certification'], trophy_star: ['TROPHY', 'Certification'], trophy_chart: ['TROPHY', 'Certification'], phone: ['FLIP PHONE', 'Contact me'],
    whiskey: ['WHISKEY', 'Good boy · pet him'], window: ['WINDOW', 'Follows your time of day'], poster_noir: ['POSTER', 'Click for the film'],
    poster_grid: ['POSTER', 'Click for the film'], clock: ['CLOCK', 'Your local time'], calendar: ['CALENDAR', 'Graduation countdown'],
    door: ['DOOR', 'Leaving? Rate the room'], console: ['CONSOLE', 'Opens the TV guide'], lava: ['LAVA LAMP', 'Click to toggle'],
    plant: ['PLANT', 'Water me'], sneakers: ['SNEAKERS', 'Pickleball'], backpack: ['BACKPACK', 'School'], switch: ['LIGHT SWITCH', 'Lights on / off']
  };

  /* ------------------------------------------------------------------ state */
  const CH = C.channels;
  const S = {
    s: 1, L: 0, T: 0, mobile: false, zoom: false, tvModal: false, panel: false,
    mode: 'day', lightsOff: false, lavaOn: true, hover: 0,
    mouse: { x: -1, y: -1, inRoom: false }, chan: 0, view: 'guide', tape: 0,
    pan: { x: 0, y: 0, maxX: 0, maxY: 0, hold: 0 }, hoverZeroAt: 0, lastTick: 0, photoUntil: 0, taps: 0, seen: new Set(), petUntil: 0, pets: parseInt(store.get('pd_pets', '0'), 10) || 0, lastSurf: 0, timers: [], booted: false
  };
  const full = () => S.zoom || S.tvModal;

  /* ------------------------------------------------------------------ sound (synthesized, no files) */
  const Snd = (() => {
    let ac = null, master = null, nbuf = null;
    let on = store.get('pd_sound', 'on') !== 'off';
    const ctx = () => {
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        ac = new A(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
        nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nbuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    };
    const tone = (f, dur, o = {}) => {
      const a = ctx(); if (!a) return;
      const t = a.currentTime + (o.at || 0);
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = o.type || 'square';
      osc.frequency.setValueAtTime(f, t);
      if (o.slide) osc.frequency.linearRampToValueAtTime(Math.max(20, f + o.slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.vol ?? 0.06, t + (o.attack || 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(master); osc.start(t); osc.stop(t + dur + 0.03);
    };
    const noise = (dur, o = {}) => {
      const a = ctx(); if (!a) return;
      const t = a.currentTime + (o.at || 0);
      const src = a.createBufferSource(); src.buffer = nbuf; src.loop = true;
      const f = a.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.8;
      f.frequency.setValueAtTime(o.freq || 1800, t);
      if (o.sweep) f.frequency.linearRampToValueAtTime(Math.max(40, (o.freq || 1800) + o.sweep), t + dur);
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.vol ?? 0.05, t + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(master); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
    };
    const DT = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
    const sounds = {
      click() { tone(1900, 0.03, { vol: 0.035 }); tone(1250, 0.05, { at: 0.03, vol: 0.03 }); },
      tick() { tone(2600, 0.012, { vol: 0.012, type: 'triangle' }); },
      static() { noise(0.22, { vol: 0.06, freq: 3500, type: 'highpass' }); },
      power() { tone(55, 0.3, { type: 'sine', vol: 0.12 }); noise(0.4, { vol: 0.03, freq: 6000, type: 'highpass' }); tone(300, 0.35, { type: 'sine', vol: 0.025, slide: 900 }); },
      zoom() { noise(0.55, { vol: 0.03, freq: 300, sweep: 1800 }); },
      unzoom() { noise(0.45, { vol: 0.025, freq: 1800, sweep: -1500 }); },
      vhs() { tone(120, 0.07, { vol: 0.08 }); noise(0.07, { vol: 0.08, freq: 400 }); noise(0.8, { vol: 0.02, freq: 260, at: 0.15 }); tone(65, 0.7, { type: 'sawtooth', vol: 0.018, at: 0.15 }); },
      eject() { noise(0.25, { vol: 0.04, freq: 300, sweep: 600 }); tone(150, 0.06, { vol: 0.07, at: 0.24 }); },
      phone() { tone(1320, 0.08, { vol: 0.035 }); tone(1760, 0.12, { at: 0.1, vol: 0.035 }); },
      dtmf(k) { const p = DT[k]; if (p) { tone(p[0], 0.14, { type: 'sine', vol: 0.05 }); tone(p[1], 0.14, { type: 'sine', vol: 0.05 }); } },
      pet() { noise(0.13, { vol: 0.045, freq: 900 }); noise(0.13, { vol: 0.04, freq: 850, at: 0.2 }); tone(880, 0.09, { type: 'triangle', vol: 0.03, at: 0.06 }); tone(1320, 0.12, { type: 'triangle', vol: 0.03, at: 0.14 }); },
      woof() { tone(330, 0.16, { type: 'sawtooth', vol: 0.07, slide: -170 }); noise(0.14, { vol: 0.05, freq: 700 }); tone(300, 0.14, { type: 'sawtooth', vol: 0.06, slide: -160, at: 0.22 }); noise(0.12, { vol: 0.04, freq: 650, at: 0.22 }); },
      sparkle() { [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.028, at: i * 0.07 })); },
      swish() { noise(0.32, { vol: 0.045, freq: 1400, sweep: -900 }); },
      flip() { tone(500, 0.04, { vol: 0.05 }); noise(0.05, { vol: 0.05, freq: 2500 }); tone(900, 0.05, { vol: 0.04, at: 0.05 }); },
      switch() { tone(1000, 0.02, { vol: 0.05 }); noise(0.03, { vol: 0.06, freq: 4500 }); },
      water() { [0, 0.09, 0.17].forEach((t) => tone(600 + Math.random() * 500, 0.07, { type: 'sine', vol: 0.04, at: t, slide: 350 })); },
      open() { tone(660, 0.05, { vol: 0.03 }); tone(990, 0.07, { vol: 0.03, at: 0.05 }); },
      close() { tone(990, 0.05, { vol: 0.03 }); tone(660, 0.07, { vol: 0.03, at: 0.05 }); }
    };
    return {
      play(n, ...a) { if (!on) return; try { sounds[n] && sounds[n](...a); } catch (e) { /* audio unavailable */ } },
      unlock() { if (on) try { ctx(); } catch (e) { /* ignore */ } },
      toggle() { on = !on; store.set('pd_sound', on ? 'on' : 'off'); if (on) this.play('click'); return on; },
      get on() { return on; }
    };
  })();

  /* ------------------------------------------------------------------ images + time of day */
  const IMG = {};
  const load = (k, src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; IMG[k] = i; });
  const preload = Promise.all([
    ...['day', 'golden', 'night', 'day_off', 'golden_off', 'night_off'].flatMap((m) => [load('room_' + m, `assets/room_${m}.png`), load('happy_' + m, `assets/whiskey_happy_${m}.png`), load('lavaoff_' + m, `assets/lava_off_${m}.png`),
      load('pgrade_' + m, `assets/plant_grade_${m}.png`)]),
    load('remote', 'assets/remote_sheet.png')
  ]);
  function computeMode() {
    const h = new Date().getHours();
    if (h >= 20 || h < 6) return 'night';
    if ((h >= 17 && h < 20) || (h >= 6 && h < 8)) return 'golden';
    return 'day';
  }
  // the art to show = time of day + whether the ceiling light is on (e.g. "night", "day_off")
  const variant = () => S.mode + (S.lightsOff ? '_off' : '');
  function setMode(m) {
    S.mode = m;
    const v = variant();
    if (room.getAttribute('src') === `assets/room_${v}.png`) return;
    room.src = `assets/room_${v}.png`;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', v === 'night_off' ? '#0E1118' : '#1E2433');
  }
  const timeStr = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  /* ------------------------------------------------------------------ layout */
  function placeAbs(el, box) {
    el.style.left = (box[0] / NW * 100) + '%';
    el.style.top = (box[1] / NH * 100) + '%';
    el.style.width = ((box[2] - box[0]) / NW * 100) + '%';
    el.style.height = ((box[3] - box[1]) / NH * 100) + '%';
  }
  placeAbs(anchor, L.screen);

  let centeredOnce = false;
  function layout() {
    const vw = innerWidth, vh = innerHeight;
    const wasMobile = S.mobile;
    // phones and tablets (touch only) get the remote-control layout; laptops and desktops get the mouse-look room
    const noMouse = !matchMedia('(any-pointer: fine)').matches;
    S.mobile = noMouse || (vw < 760 && vh > vw * 1.05) || vw < 520 || (vh < 480 && vw > vh);
    S.land = S.mobile && vw > vh;
    app.classList.toggle('mobile', S.mobile);
    app.classList.toggle('land', S.land);
    if (S.mobile !== wasMobile) { if (S.zoom) { S.zoom = false; } if (S.tvModal && !S.mobile) closeTvModal(); centeredOnce = false; }
    if (S.land) {
      // phone held sideways: the room fills the height, the remote sits down the right side
      const mrW = Math.round(Math.min(190, Math.max(150, vw * 0.2)));
      app.style.setProperty('--mr-w', mrW + 'px');
      app.style.setProperty('--mr-h', '0px');
      app.style.setProperty('--mt-h', '0px');
      S.s = Math.max(vh / NH, (vw - mrW) / NW);
      S.L = 0; S.T = 0;
    } else if (S.mobile) {
      // phone held upright: name card on top, about half the room in the middle (swipe for the rest), remote at the bottom
      const mrH = Math.round(Math.min(170, Math.max(140, vh * 0.2)));
      const avail = vh - mrH;
      let s = Math.min(vw / 215, (avail - 96) / NH);
      s = Math.max(s, (avail - 240) / NH, vw / NW);
      const mtH = Math.max(0, Math.round(avail - NH * s));
      app.style.setProperty('--mr-h', mrH + 'px');
      app.style.setProperty('--mr-w', '0px');
      app.style.setProperty('--mt-h', mtH + 'px');
      app.classList.toggle('mt-short', mtH < 150);
      S.s = s; S.L = 0; S.T = 0;
    } else {
      S.s = Math.max(vw / NW, vh / NH) * 1.07;      // fill the window (no bars) with room to look around
      S.L = (vw - NW * S.s) / 2; S.T = (vh - NH * S.s) / 2;
    }
    Object.assign(scene.style, { width: NW * S.s + 'px', height: NH * S.s + 'px', left: S.L + 'px', top: S.T + 'px' });
    if (S.mobile && !centeredOnce) {
      viewport.scrollLeft = Math.max(0, 190 * S.s - viewport.clientWidth / 2);
      viewport.scrollTop = 0;
      centeredOnce = true;
    }
    S.pan.maxX = Math.max(0, (NW * S.s - vw) / 2);
    S.pan.maxY = Math.max(0, (NH * S.s - vh) / 2);
    S.pan.x = Math.max(-S.pan.maxX, Math.min(S.pan.maxX, S.pan.x));
    S.pan.y = Math.max(-S.pan.maxY, Math.min(S.pan.maxY, S.pan.y));
    scene.classList.remove('anim');
    scene.style.transform = S.zoom ? zoomTransform() : panTransform();
    sizeRemote();
    beam.width = vw; beam.height = vh;
    syncScreen();
  }
  const panTransform = () => (S.mobile ? 'none' : `translate(${S.pan.x.toFixed(2)}px, ${S.pan.y.toFixed(2)}px)`);
  function animateScene(tf) {
    scene.classList.add('anim');
    scene.style.transform = tf;
    S.pan.hold = performance.now() + 800;
    clearTimeout(animateScene.t);
    animateScene.t = setTimeout(() => scene.classList.remove('anim'), 800);
  }
  // look around: the view drifts toward the mouse, like turning your head
  function updatePan(t) {
    if (S.mobile || S.zoom || S.tvModal || t < S.pan.hold) return;
    const vw = innerWidth, vh = innerHeight;
    let tx = 0, ty = 0;
    if (S.mouse.x >= 0 && !S.panel) {
      const nx = (S.mouse.x / vw - 0.5) * 2, ny = (S.mouse.y / vh - 0.5) * 2;
      const curve = (v) => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 1.35);
      tx = -curve(nx) * S.pan.maxX;
      ty = -curve(ny) * S.pan.maxY;
    }
    ty += Math.sin(t / 2200) * Math.min(2, S.pan.maxY);   // a slow breath
    const ox = S.pan.x, oy = S.pan.y;
    S.pan.x += (tx - S.pan.x) * 0.06;
    S.pan.y += (ty - S.pan.y) * 0.06;
    if (Math.abs(S.pan.x - ox) + Math.abs(S.pan.y - oy) > 0.02) {
      scene.style.transform = panTransform();
      syncScreen();
    }
  }
  function zoomTransform() {
    if (!S.zoom || S.mobile) return 'none';
    const vw = innerWidth, vh = innerHeight;
    const [x0, y0, x1, y1] = L.tv;
    const z = Math.min(vh * 0.86 / ((y1 - y0) * S.s), vw * 0.9 / ((x1 - x0) * S.s));
    const cx = (x0 + x1) / 2 * S.s, cy = (y0 + y1) / 2 * S.s;
    return `translate(${vw / 2 - S.L - z * cx}px, ${vh / 2 - S.T - z * cy}px) scale(${z})`;
  }

  /* ------------------------------------------------------------------ TV screen sync + modal */
  function syncScreen() {
    if (S.tvModal) {
      const vw = innerWidth, vh = innerHeight;
      if (S.land) {
        const area = vw - (parseInt(getComputedStyle(app).getPropertyValue('--mr-w'), 10) || 170);
        const h = Math.min(vh - 84, (area - 80) / 1.6), w = h * 1.6;
        Object.assign(screenEl.style, { left: (area - w) / 2 + 'px', top: (vh - h) / 2 + 'px', width: w + 'px', height: h + 'px' });
        screenEl.style.setProperty('--u', (w / 100) + 'px');
        return;
      }
      const mrH = parseInt(getComputedStyle(app).getPropertyValue('--mr-h'), 10) || 170;
      const w = Math.min(vw - 36, (vh - mrH - 90) * 1.55, 900);
      const h = Math.min(vw < vh ? w * 1.25 : w * 0.66, vh - mrH - 90);
      Object.assign(screenEl.style, { left: (vw - w) / 2 + 'px', top: Math.max(58, (vh - mrH - h) / 2 + 10) + 'px', width: w + 'px', height: h + 'px' });
      screenEl.style.setProperty('--u', (w / 100) + 'px');
      return;
    }
    const r = anchor.getBoundingClientRect();
    Object.assign(screenEl.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    screenEl.style.setProperty('--u', (r.width / 100) + 'px');
  }
  let syncUntil = 0;
  function syncFor(ms) {
    syncUntil = performance.now() + ms;
    const step = () => { syncScreen(); if (performance.now() < syncUntil) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function openTvModal() {
    S.tvModal = true;
    screenEl.classList.add('tvmodal');
    screenEl.style.boxShadow = '0 0 0 10px #CFCEE4, 0 0 0 14px #0E1118, 0 0 0 22px #A8A6C8, 0 0 0 26px #0E1118';
    veil.hidden = false;
    Snd.play('power');
    syncScreen(); render(); powerFlash();
  }
  function closeTvModal() {
    S.tvModal = false;
    screenEl.classList.remove('tvmodal');
    screenEl.style.boxShadow = '';
    if (!S.panel) veil.hidden = true;
    if (S.view === 'embed') S.view = 'chan';
    syncScreen(); render();
    setTimeout(maybeAskRating, 900);
  }
  function zoomIn() {
    hideLabel();
    S.seen.add('tv');
    if (S.mobile) { if (!S.tvModal) openTvModal(); else render(); return; }
    if (!S.zoom) {
      S.zoom = true;
      animateScene(zoomTransform());
      Snd.play('zoom');
      syncFor(950);
    }
    render();
  }
  function zoomOut() {
    if (S.mobile) { closeTvModal(); return; }
    if (!S.zoom) return;
    S.zoom = false;
    animateScene(panTransform());
    Snd.play('unzoom');
    setTimeout(maybeAskRating, 1200);
    if (S.view === 'embed') S.view = 'chan';
    clearTimers();
    syncFor(950);
    render();
  }
  function powerFlash() {
    screenEl.classList.remove('poweron'); void screenEl.offsetWidth; screenEl.classList.add('poweron');
  }

  /* ------------------------------------------------------------------ static noise */
  const sctx = staticCv.getContext('2d');
  let flickUntil = 0;
  function flick(sound = true, ms = 240) {
    flickUntil = performance.now() + ms;
    screenEl.classList.add('flick');
    if (sound) Snd.play('static');
    const step = () => {
      const img = sctx.createImageData(96, 54);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v * 1.05; img.data[i + 3] = 255; }
      sctx.putImageData(img, 0, 0);
      if (performance.now() < flickUntil) requestAnimationFrame(step); else screenEl.classList.remove('flick');
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------ screen content */
  const CH_COLORS = ['#E0936E', '#A9C98A', '#8FC8C8', '#F2C46A', '#B7A6E0', '#E0936E', '#A9C98A', '#8FC8C8', '#F2C46A', '#B7A6E0'];
  const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

  function guideRows(maxRows) {
    let idx = CH.map((c, i) => i);
    if (maxRows && CH.length > maxRows) {
      let start = Math.max(0, Math.min(S.chan - 1, CH.length - maxRows));
      idx = idx.slice(start, start + maxRows);
    }
    return idx.map((i) => {
      const c = CH[i];
      return `<button class="grow${i === S.chan ? ' sel' : ''}" type="button" data-ch="${i}" style="--c:${CH_COLORS[i % CH_COLORS.length]}" tabindex="${full() ? 0 : -1}">
        <span class="num">${esc(c.num)}</span><span class="what"><span>${esc(c.title)}</span><span class="s">${esc(c.short)}</span></span></button>`;
    }).join('');
  }
  const osd = (left) => `<div class="osd"><span class="t">${left}</span><span class="clock">${esc(timeStr())}</span></div>`;
  const barHTML = (extra = '') => `<div class="bar"><div class="grp"><button type="button" data-act="prev">◀ CH</button><button type="button" data-act="next">CH ▶</button></div>
      <div class="grp">${extra}<button type="button" data-act="guide">GUIDE</button><button type="button" data-act="exit">✕ EXIT</button></div></div>`;

  function render() {
    const F = full();
    screenEl.classList.toggle('zoomed', F);
    clearTimers();
    let h = '';
    if (S.view === 'guide') {
      h = osd('TV GUIDE') + `<div class="guide">${guideRows(F ? 0 : 4)}<div class="hint">${F ? '▲ ▼ to flip · ENTER to watch · ESC back to the room' : 'CLICK TO WATCH'}</div></div>`;
      if (F) h += barHTML();
    } else if (S.view === 'chan') {
      const c = CH[S.chan];
      if (!F) {
        h = `<div class="card"><span class="chn">CH ${esc(c.num)}</span><span class="big">${esc(c.title)}</span><canvas data-chart="${c.chart}" data-seed="${esc(c.id)}" width="96" height="54"></canvas></div>`;
      } else {
        h = osd(`<span class="green">CH ${esc(c.num)}</span> &nbsp;${esc(c.title)}`) + `<div class="chan"><div class="body">${chanBody(c)}</div>${barHTML()}</div>`;
      }
    } else if (S.view === 'embed') {
      const c = CH[S.chan];
      h = osd(`<span class="rust">● LIVE</span> &nbsp;${esc(c.title)}`) + `<div class="chan"><div class="embedwrap"><iframe src="${esc(c.embed.url)}" title="${esc(c.title)} (live)" loading="lazy" referrerpolicy="no-referrer"></iframe></div>${barHTML('<button type="button" data-act="back">◀ BACK</button>')}</div>`;
    } else if (S.view === 'vcr') {
      const t = C.tapes[S.tape];
      if (!F) {
        h = `<div class="card"><span class="chn">▶ PLAY</span><span class="big">${esc(t.label)}</span><span class="dim">${esc(t.role)}</span></div>`;
      } else {
        h = `<div class="vcr"><div class="osd"><span>▶ PLAY</span><span class="teal">SP <span id="vcrc">0:00:00</span></span></div><div class="track"></div>
          <div class="body"><h3>${esc(t.company)}</h3><div class="meta">${esc(t.role)} · ${esc(t.dates)} · ${esc(t.where)}</div>
          <ul>${t.highlights.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div class="bar"><div class="grp"><button type="button" data-act="eject">⏏ EJECT</button><button type="button" data-act="nexttape">NEXT TAPE ▶</button></div>
          <div class="grp"><button type="button" data-act="guide">GUIDE</button><button type="button" data-act="exit">✕ EXIT</button></div></div></div>`;
      }
    }
    inner.innerHTML = h;
    inner.querySelectorAll('canvas[data-chart]').forEach((cv) => drawChart(cv, cv.dataset.chart, cv.dataset.seed));
    if (S.view === 'vcr' && F) {
      const lis = inner.querySelectorAll('.vcr li');
      lis.forEach((li, i) => S.timers.push(setTimeout(() => li.classList.add('on'), 500 + i * 650)));
      const t0 = performance.now();
      const tick = () => { const el = $('#vcrc'); if (!el) return; const s = Math.floor((performance.now() - t0) / 1000); el.textContent = `0:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; S.timers.push(setTimeout(tick, 1000)); };
      tick();
    }
    if (S.view === 'guide' && F) { const sel = inner.querySelector('.grow.sel'); sel && sel.scrollIntoView({ block: 'nearest' }); }
  }

  function chanBody(c) {
    let left = `<div><h3>${esc(c.title)}</h3><p class="lead">${esc(c.summary)}</p>`;
    if (c.bullets && c.bullets.length) left += `<ul>${c.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
    if (c.kind === 'about') {
      left += `<p class="amber">HOW TO LOOK AROUND</p><ul>${c.howto.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
      left += `<div class="links"><a class="tvbtn" href="mailto:${esc(C.contact.email)}">EMAIL ME</a><a class="tvbtn ghost" href="${esc(C.contact.resume)}" target="_blank" rel="noopener">RESUME</a></div>`;
    }
    if (c.kind === 'resume') {
      const e = C.education;
      left += `<ul><li>${esc(e.school)}: ${esc(e.degree)}, ${esc(e.grad)}, GPA ${esc(e.gpa)}</li>
        ${C.tapes.map((t) => `<li>${esc(t.role)}, ${esc(t.company)} (${esc(t.dates)})</li>`).join('')}</ul>
        <div class="tags">${C.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
        <div class="links"><a class="tvbtn" href="${esc(C.contact.resume)}" target="_blank" rel="noopener">OPEN PDF</a>
        <a class="tvbtn alt" href="${esc(C.contact.resume)}" download>DOWNLOAD</a></div>`;
    }
    if (c.tags && c.tags.length) left += `<div class="tags">${c.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;
    const links = (c.links || []).filter((l) => l.url);
    if (links.length || c.embed) {
      left += `<div class="links">${c.embed && c.embed.url ? `<button class="tvbtn alt" type="button" data-act="live">▶ WATCH LIVE</button>` : ''}
        ${links.map((l) => `<a class="tvbtn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label.toUpperCase())}</a>`).join('')}</div>`;
    }
    left += '</div>';
    const cap = { candles: 'paper trading, 24/7', scatter: 'k-nearest neighbors', bars: 'what drives views', line: 'the story in the data', split: 'one site becomes two',
      dash: c.kind === 'about' ? 'welcome to my room' : 'five questions, five answers', octagon: 'scored nightly', cup: 'demand vs. staffing' }[c.chart] || '';
    const art = `<div class="art"><canvas data-chart="${c.chart}" data-seed="${esc(c.id)}" width="96" height="54"></canvas><div class="cap">${esc(cap)}</div></div>`;
    return left + art;
  }

  /* ------------------------------------------------------------------ little pixel charts for each channel */
  function rng(seedStr) {
    let h = 2166136261;
    for (const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function drawChart(cv, kind, seed) {
    const g = cv.getContext('2d'), R = rng(seed || kind), W = 96, H = 54;
    const P = { bg: '#0E1626', grid: '#18233A', sage: '#A9C98A', rust: '#E0936E', teal: '#8FC8C8', amber: '#F2C46A', cream: '#E8E2D0', slate: '#5B6880', dark: '#0A0F1A' };
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
    const line = (x0, y0, x1, y1, c, dash) => {
      x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy, n = 0;
      for (;;) { if (!dash || (n++ % 4) < 2) px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    };
    rect(0, 0, W, H, P.bg);
    for (let x = 8; x < W; x += 12) rect(x, 0, 1, H, P.grid);
    for (let y = 9; y < H; y += 12) rect(0, y, W, 1, P.grid);
    if (kind === 'candles') {
      let v = 36;
      for (let i = 0; i < 14; i++) {
        const o = v; v += (R() - 0.38) * 9; v = Math.max(8, Math.min(46, v)); const c = v;
        const up = c < o, x = 4 + i * 6.5, hi = Math.min(o, c) - 2 - R() * 4, lo = Math.max(o, c) + 2 + R() * 4;
        rect(x + 1, hi, 1, lo - hi, P.slate);
        rect(x, Math.min(o, c), 3, Math.max(2, Math.abs(c - o)), up ? P.sage : P.rust);
      }
      line(4, 40, 92, 14, P.amber, true);
    } else if (kind === 'scatter') {
      for (let i = 0; i < 60; i++) {
        const a = R() < 0.5, x = a ? 10 + R() * 40 : 44 + R() * 44, y = a ? 8 + R() * 26 : 22 + R() * 26;
        rect(x, y, 2, 2, a ? P.teal : P.rust);
      }
      line(18, 50, 80, 4, P.amber, true);
    } else if (kind === 'bars') {
      const n = 9, vals = Array.from({ length: n }, () => 8 + R() * 38).sort((a, b) => b - a);
      vals.forEach((v, i) => { const x = 5 + i * 10; rect(x, 50 - v, 7, v, i === 0 ? P.amber : P.sage); rect(x, 50 - v, 7, 1, P.cream); });
      rect(3, 50, 90, 1, P.slate);
    } else if (kind === 'line') {
      let y = 44; const pts = [];
      for (let i = 0; i <= 11; i++) { pts.push([4 + i * 8, y]); y -= R() * 6 - 1; y = Math.max(8, y); }
      for (let i = 0; i < pts.length - 1; i++) {
        for (let x = pts[i][0]; x < pts[i + 1][0]; x++) { const t = (x - pts[i][0]) / 8, yy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; rect(x, yy + 1, 1, 50 - yy, '#1D2C3E'); }
        line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], P.teal);
      }
      pts.forEach((p) => rect(p[0] - 1, p[1] - 1, 3, 3, P.sage));
    } else if (kind === 'split') {
      const win = (x, y, w, h, c) => { rect(x, y, w, h, P.dark); rect(x, y, w, 4, c); rect(x + 2, y + 1, 2, 2, P.bg); for (let i = 0; i < 4; i++) { const bh = 4 + R() * (h - 12); rect(x + 4 + i * 6, y + h - 3 - bh, 4, bh, c); } };
      win(4, 6, 36, 40, P.amber);
      line(42, 26, 52, 16, P.cream); line(42, 26, 52, 36, P.cream);
      win(56, 2, 36, 24, P.teal); win(56, 28, 36, 24, P.rust);
    } else if (kind === 'dash') {
      const tile = (x, y, w, h) => { rect(x, y, w, h, P.dark); rect(x, y, w, 1, P.slate); };
      tile(3, 3, 42, 22); tile(49, 3, 44, 22); tile(3, 29, 28, 22); tile(35, 29, 58, 22);
      for (let i = 0; i < 6; i++) { const v = 4 + R() * 14; rect(6 + i * 6.5, 23 - v, 4, v, [P.sage, P.teal, P.amber][i % 3]); }
      let yy = 18; for (let x = 52; x < 91; x++) { const ny = Math.max(6, Math.min(22, yy + (R() - 0.55) * 3)); line(x, yy, x + 1, ny, P.rust); yy = ny; }
      for (let a = 0; a < 6.28; a += 0.12) { const r = 7; px(17 + Math.cos(a) * r, 40 + Math.sin(a) * r, a < 4 ? P.sage : P.amber); px(17 + Math.cos(a) * (r - 1), 40 + Math.sin(a) * (r - 1), a < 4 ? P.sage : P.amber); }
      rect(39, 34, 20, 4, P.cream); rect(39, 41, 32, 2, P.slate); rect(39, 45, 26, 2, P.slate); rect(76, 34, 14, 12, P.teal);
    } else if (kind === 'octagon') {
      const cx = 30, cy = 27, r = 21, pts = [];
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      for (let i = 0; i < 8; i++) line(pts[i][0], pts[i][1], pts[(i + 1) % 8][0], pts[(i + 1) % 8][1], P.cream);
      for (let i = 0; i < 8; i++) line(cx, cy, pts[i][0], pts[i][1], '#26324A');
      rect(cx - 3, cy - 3, 6, 6, P.rust);
      const vals = [14, 22, 30, 38]; vals.forEach((v, i) => rect(60 + i * 8, 48 - v, 6, v, i === 3 ? P.amber : P.sage));
    } else if (kind === 'cup') {
      rect(10, 22, 22, 22, P.cream); rect(32, 26, 6, 3, P.cream); rect(35, 26, 3, 12, P.cream); rect(32, 36, 6, 2, P.cream);
      rect(12, 22, 18, 3, '#8A5A2E'); rect(8, 44, 26, 3, P.slate);
      line(14, 18, 16, 12, P.slate); line(20, 18, 22, 12, P.slate); line(26, 18, 28, 12, P.slate);
      let y = 40; for (let x = 44; x < 92; x += 4) { const ny = 40 - (x - 44) * 0.5 + (R() - 0.5) * 5; line(x, y, x + 4, ny, x > 70 ? P.amber : P.teal, x > 70); y = ny; }
    }
  }

  /* ------------------------------------------------------------------ channel controls */
  function chanStep(d) {
    S.chan = (S.chan + d + CH.length) % CH.length;
    if (S.view === 'vcr' || S.view === 'embed') S.view = 'chan';
    if (S.view === 'chan') flick(); else Snd.play('tick');
    render();
  }
  function openChannel(i) {
    S.chan = i; S.view = 'chan';
    if (!full()) zoomIn();
    flick(); render();
  }
  function goGuide() { S.view = 'guide'; flick(false, 120); Snd.play('click'); render(); }
  function playTape(i) {
    S.tape = i; S.view = 'vcr';
    Snd.play('vhs');
    if (!full()) zoomIn();
    flick(false, 320); render();
  }
  inner.addEventListener('click', (e) => {
    const row = e.target.closest('.grow');
    if (row && full()) { e.stopPropagation(); openChannel(+row.dataset.ch); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    e.stopPropagation();
    remotePress();
    const a = b.dataset.act;
    if (a === 'prev') chanStep(-1);
    else if (a === 'next') chanStep(1);
    else if (a === 'guide') goGuide();
    else if (a === 'exit') { S.mobile ? closeTvModal() : zoomOut(); }
    else if (a === 'live') { S.view = 'embed'; flick(); render(); }
    else if (a === 'back') { S.view = 'chan'; flick(); render(); }
    else if (a === 'eject') { Snd.play('eject'); S.view = 'guide'; render(); openVHS(); }
    else if (a === 'nexttape') { playTape((S.tape + 1) % C.tapes.length); }
  });
  screenEl.addEventListener('click', (e) => {
    if (!full()) { e.stopPropagation(); remotePress(e.clientX, e.clientY); zoomIn(); }
  });
  screenEl.addEventListener('pointermove', (e) => {
    if (!full() && !S.mobile) { setHover(L.ids.tv, e.clientX, e.clientY); moveReticle(e); }
  });
  screenEl.addEventListener('pointerleave', () => { if (!full()) setHover(0); });
  screenEl.addEventListener('wheel', (e) => {
    if (!full() || S.view === 'embed') return;
    if (S.view === 'guide') return;
    const body = inner.querySelector('.chan .body, .vcr .body');
    if (body && body.scrollHeight > body.clientHeight + 2) return;
    e.preventDefault(); chanStep(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  /* ------------------------------------------------------------------ hover + click in the room */
  function nativeAt(cx, cy) {
    const r = scene.getBoundingClientRect();
    const x = Math.floor((cx - r.left) / r.width * NW), y = Math.floor((cy - r.top) / r.height * NH);
    if (x < 0 || y < 0 || x >= NW || y >= NH) return { x, y, id: 0 };
    if (Plant.has(x, y)) return { x, y, id: Plant.id };
    return { x, y, id: HIT[y * NW + x] };
  }
  function setHover(id, cx, cy) {
    const now = performance.now();
    if (!id && S.hover) {                       // brief grace so edges and gaps don't flicker
      if (!S.hoverZeroAt) S.hoverZeroAt = now;
      if (now - S.hoverZeroAt < 140) id = S.hover;
    } else S.hoverZeroAt = 0;
    if (id !== S.hover) {
      S.hover = id;
      if (id && now - S.lastTick > 140) { Snd.play('tick'); S.lastTick = now; }
    }
    const film = id && !S.mobile && !S.panel && !S.zoom ? FILM[ID2NAME[id]] : null;
    if (film) { showTicket(film); label.classList.remove('on'); reticle.classList.add('hot'); return; }
    ticket.classList.remove('on');
    if (id && ID2NAME[id] === 'whiskey' && !S.mobile && !S.panel && !S.zoom) { showPhoto(); label.classList.remove('on'); reticle.classList.add('hot'); return; }
    if (performance.now() > S.photoUntil) photo.classList.remove('on');
    if (id && !S.mobile && !S.panel) {
      const n = NAMES[ID2NAME[id]] || ['', ''];
      label.innerHTML = `<b>${esc(n[0])}</b>${esc(n[1])}`;
      label.classList.add('on');
      const lw = label.offsetWidth;
      label.style.left = Math.min(cx, innerWidth - lw - 24) + 'px';
      label.style.top = Math.min(cy, innerHeight - 60) + 'px';
      reticle.classList.add('hot');
    } else hideLabel();
  }
  function hideLabel() { label.classList.remove('on'); ticket.classList.remove('on'); reticle.classList.remove('hot'); if (performance.now() > S.photoUntil) photo.classList.remove('on'); }
  // movie ticket for a poster, pinned just under it
  const ticket = $('#ticket');
  const FILM = Object.fromEntries(C.films.map((f) => [f.id, f]));
  function showTicket(f) {
    if (ticket.dataset.id !== f.id) {
      ticket.dataset.id = f.id;
      ticket.innerHTML = `<div class="tk-top"><span>ADMIT ONE</span><span>FAVORITE FILM</span></div>
        <div class="tk-title">${esc(f.title)}</div>
        <div class="tk-meta">${esc(String(f.year))} · Dir. ${esc(f.director)}</div>
        <div class="tk-meta">Starring ${esc(f.stars)}</div>${f.extra ? `<div class="tk-meta">${esc(f.extra)}</div>` : ''}
        <div class="tk-foot"><span>CLICK FOR MORE</span><i class="tk-code"></i></div>`;
    }
    const b = L.boxes[f.id], r = scene.getBoundingClientRect(), k = r.width / NW;
    const w = ticket.offsetWidth || 240, hh = ticket.offsetHeight || 150;
    let x = r.left + (b[0] + b[2]) / 2 * k, y = r.top + (b[3] + 3) * k;
    x = Math.max(w / 2 + 10, Math.min(innerWidth - w / 2 - 10, x));
    y = Math.min(y, innerHeight - hh - 14);
    ticket.style.left = x + 'px'; ticket.style.top = y + 'px';
    ticket.classList.add('on');
  }
  // polaroid of the real Whiskey, pinned above his bed (not to the cursor, so it stays still)
  function placePhoto() {
    const b = L.whiskey, r = scene.getBoundingClientRect(), k = r.width / NW;
    const w = photo.offsetWidth || 220;
    let x = r.left + (b[0] + b[2]) / 2 * k, y = r.top + (b[1] + 2) * k;
    x = Math.max(w / 2 + 10, Math.min(innerWidth - w / 2 - 10, x));
    y = Math.max((photo.offsetHeight || 220) + 12, y);
    photo.style.left = x + 'px'; photo.style.top = y + 'px';
  }
  function showPhoto(ms) {
    placePhoto();
    photo.classList.add('on');
    if (ms) S.photoUntil = performance.now() + ms;
  }
  function moveReticle(e) {
    reticle.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    reticle.classList.remove('hidden');
  }

  let down = null;
  viewport.addEventListener('pointermove', (e) => {
    S.mouse.x = e.clientX; S.mouse.y = e.clientY; S.mouse.inRoom = true;
    if (S.mobile) return;
    moveReticle(e);
    if (S.zoom || S.panel) { setHover(0); return; }
    setHover(nativeAt(e.clientX, e.clientY).id, e.clientX, e.clientY);
  });
  viewport.addEventListener('pointerleave', () => { S.mouse.inRoom = false; setHover(0); });
  viewport.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, sl: viewport.scrollLeft, t: performance.now() }; Snd.unlock(); });
  viewport.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) + Math.abs(viewport.scrollLeft - down.sl);
    down = null;
    if (moved > 10) return;
    if (S.zoom) { remotePress(e.clientX, e.clientY); zoomOut(); return; }
    const id = nativeAt(e.clientX, e.clientY).id;
    if (!id) return;
    remotePress(e.clientX, e.clientY);
    activate(ID2NAME[id], e.clientX, e.clientY);
  });
  viewport.addEventListener('scroll', () => { if (!S.tvModal) syncScreen(); }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (!viewport.contains(e.target) && !(e.target === screenEl || screenEl.contains(e.target)) || (full() && screenEl.contains(e.target))) reticle.classList.add('hidden');
    S.mouse.x = e.clientX; S.mouse.y = e.clientY;
  });

  function boxCenter(name) {
    const b = L.boxes[name], r = scene.getBoundingClientRect(), k = r.width / NW;
    return { x: r.left + (b[0] + b[2]) / 2 * k, y: r.top + b[1] * k, k };
  }
  let bubbleT = 0;
  function say(name, text, ms = 3200) {
    const p = boxCenter(name);
    bubble.textContent = text;
    bubble.style.left = Math.max(150, Math.min(innerWidth - 150, p.x)) + 'px';
    bubble.style.top = Math.max(110, p.y) + 'px';
    bubble.classList.add('on');
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => bubble.classList.remove('on'), ms);
  }

  function activate(name, cx, cy) {
    hideLabel();
    S.taps += 1;
    if (name !== 'door') { S.seen.add(name); setTimeout(maybeAskRating, 2500); }
    switch (name) {
      case 'tv': S.view = S.view === 'embed' ? 'chan' : S.view; zoomIn(); break;
      case 'console': S.view = 'guide'; zoomIn(); break;
      case 'vhs': openVHS(); break;
      case 'jacket': openJacket('edu'); break;
      case 'backpack': openJacket('edu'); break;
      case 'trophy_cup': case 'trophy_star': case 'trophy_chart': openTrophies(name); break;
      case 'phone': openPhone(); break;
      case 'whiskey': pet(); break;
      case 'window': say(name, `The sky out there follows your clock. It's ${timeStr()} for you.`); break;
      case 'poster_noir': case 'poster_grid': openFilms(name); break;
      case 'clock': say(name, `It's ${timeStr()} where you are.`); Snd.play('click'); break;
      case 'calendar': {
        const now = new Date(), grad = new Date(2027, 4, 1);
        const months = (grad.getFullYear() - now.getFullYear()) * 12 + grad.getMonth() - now.getMonth();
        say(name, months > 0 ? `Graduating May 2027. About ${months} month${months === 1 ? '' : 's'} to go.` : 'Graduated from Georgia Southern in May 2027!');
        Snd.play('flip'); break;
      }
      case 'door': openRate(); break;
      case 'lava': S.lavaOn = !S.lavaOn; Snd.play('switch'); say(name, S.lavaOn ? 'Lava lamp on.' : 'Lava lamp off.', 1600); break;
      case 'plant': water(); break;
      case 'sneakers': say(name, 'My pickleball shoes. I\'m president of the Pickleball Club.'); Snd.play('click'); break;
      case 'switch': S.lightsOff = !S.lightsOff; Snd.play('switch'); setMode(computeMode()); say(name, S.lightsOff ? 'Lights off.' : 'Lights on.', 1600); break;
      default: break;
    }
  }

  /* ------------------------------------------------------------------ Whiskey + plant */
  function pet() {
    S.petUntil = performance.now() + 1700;
    S.pets += 1; store.set('pd_pets', String(S.pets));
    const b = L.whiskey, r = scene.getBoundingClientRect(), k = r.width / NW;
    const hx = r.left + (b[0] + (b[2] - b[0]) * 0.8) * k, hy = r.top + (b[1] + 6) * k;
    for (let i = 0; i < 5; i++) {
      const h = document.createElement('div');
      h.className = 'heart';
      h.style.left = (hx + (Math.random() - 0.5) * 26 * k / 4) + 'px';
      h.style.top = (hy - Math.random() * 10) + 'px';
      h.style.setProperty('--s', Math.max(2, Math.round(k * 0.75)));
      h.style.setProperty('--dx', ((Math.random() - 0.5) * 40) + 'px');
      h.style.animationDelay = (i * 0.12) + 's';
      particles.appendChild(h);
      setTimeout(() => h.remove(), 1800);
    }
    const msg = S.pets % 5 === 0 ? `Woof! Pets so far: ${S.pets}` : (S.pets === 1 ? 'He loves you already' : `Good boy. Pets so far: ${S.pets}`);
    Snd.play(S.pets % 5 === 0 ? 'woof' : 'pet');
    // the message goes in the polaroid caption (a bubble would cover the photo)
    const cap = photo.querySelector('.cap b');
    cap.textContent = msg.toUpperCase();
    clearTimeout(pet.t);
    pet.t = setTimeout(() => { cap.textContent = S.mobile ? 'TAP HIM AGAIN' : 'CLICK TO PET HIM'; }, 2400);
    showPhoto(S.mobile ? 3200 : 2400);
  }
  /* ------------------------------------------------------------------ the growing plant (space colonization + an L-system vine) */
  // Everything green in the corner is drawn live, in pixels, and grows each time it's watered:
  //  - the monstera grows with the space colonization algorithm, a tree-growing method used in games and graphics:
  //    new stalks grow toward scattered "light" points in a fixed space, and each point is used up once reached;
  //  - a flowering vine climbs out of the pot and up the corner of the wall, grown by a small L-system
  //    (string-rewriting rules, the other classic way games grow plants).
  // Both stop for good at full size (MAX waterings, or sooner if the monstera runs out of room); then it blooms.
  const Plant = (() => {
    const PR = L.plant_region || [0, 0, 64, 160];
    const RX = PR[0], RY = PR[1], RW = PR[2] - PR[0], RH = PR[3] - PR[1];
    const MAX = 8, STEPS = 7, D = 2.2, DI = 16, DK = 4, VINE_RW = 3;
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const MON = ['#1C4A33', '#276343', '#337D50', '#4C9C5E', '#74BF72'].map(hex);
    const RIB = hex('#8FD07E'), CUT = hex('#173A26'), LOUT = hex('#123020'), STEM = hex('#3E7A3E'), SOUT = hex('#173A26');
    const CREAM = hex('#F3EBD3'), CREAM2 = hex('#D2C6A4'), SPADIX = hex('#E8C95A');
    const VSTEM = hex('#4E8A3C'), VLEAF = ['#2F6B3A', '#4F9A4C', '#7DBE5E', '#A6D97A'].map(hex);
    const PETALS = [['#EBA7BD', '#C47791'], ['#BBA8EA', '#8D79C6'], ['#F2C08F', '#C98F5C']].map((p) => p.map(hex)), POLLEN = hex('#F6D776');
    const ROOT = [26.5, 139.5], SOIL_Y = 139;
    // the six leaves the plant starts with: cx, cy, width, length, angle (each points up and outward, fanning from the pot)
    const INIT = [[13, 125, 8.5, 5.6, -35], [40, 122, 8.5, 5.6, 32], [17, 107, 9.5, 6.6, -20], [37, 104, 9.5, 6.6, 22], [27, 93, 9, 6.6, -4], [27, 118, 7.5, 5.4, 8]];
    // where the monstera may grow: below the calendar, left of the window, clear of the watering can
    const ENV = [[10, 126], [9, 100], [11, 86], [16, 75], [24, 70], [35, 70], [45, 74], [52, 86], [53, 100], [49, 110], [44, 114], [42, 126]];
    // the vine's route: it spills over the left side of the pot, drops to the floor, trails over to the wall,
    // then climbs up the wall on the left of the plant and on up beside the calendar
    const VPATH = [[20, 139], [16, 138.5], [13.5, 140], [12.5, 144], [12.5, 149], [13, 154], [13.5, 158], [12, 160.5], [9, 160.5], [6.5, 157.5],
      [5, 152], [4.5, 146], [5, 138], [6, 128], [7, 118], [7, 110], [6.5, 98], [6.5, 86], [7, 74], [7.5, 62], [7.5, 50], [7, 40], [6, 32]];
    // the floor vine: over the front of the pot, down to the floor, then a loose curl across the floorboards
    // (clear of Whiskey's bed and the flip phone)
    const FPATH = [[30, 139], [33, 140], [35.5, 143], [36, 148], [35.5, 153], [35.5, 157.5], [37, 161], [41, 165], [46, 169], [50, 174],
      [51, 179], [48, 184], [43, 187], [37, 189], [31, 188.5], [26, 186], [22, 182]];
    const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const norm = (x, y) => { const m = Math.hypot(x, y) || 1; return [x / m, y / m]; };
    // a leaf: centre, width (across), length (along its midrib), and the way it points (ux, uy)
    const inLeaf = (l, x, y, m = 0) => {
      const dx = x - l.cx, dy = y - l.cy, along = dx * l.ux + dy * l.uy, across = -dx * l.uy + dy * l.ux;
      return (across / (l.w + m)) ** 2 + (along / (l.len + m)) ** 2 <= 1;
    };

    let seed = parseInt(store.get('pd_plant_seed_v5', '0'), 10);
    if (!seed) { seed = (Math.random() * 2 ** 31) | 0 || 7; store.set('pd_plant_seed_v5', String(seed)); }
    let stage = Math.max(0, Math.min(MAX, parseInt(store.get('pd_plant_stage_v5', '0'), 10) || 0));
    try {   // for testing: ?plant=reset starts over, ?plant=5 jumps to a stage
      const q = new URLSearchParams(location.search).get('plant');
      if (q === 'reset') { stage = 0; seed = (Math.random() * 2 ** 31) | 0 || 7; store.set('pd_plant_seed_v5', String(seed)); store.set('pd_plant_stage_v5', '0'); }
      else if (q !== null && /^\d+$/.test(q)) stage = Math.min(MAX, parseInt(q, 10));
    } catch (e) { /* no query string */ }

    /* ---------- the monstera: space colonization */
    let nodes, leaves, pts, iter, rnd, bloom, done;
    function reset() {
      rnd = rng(seed); nodes = [{ x: ROOT[0], y: ROOT[1], p: -1, born: -10, kids: 0, len: 0 }]; leaves = []; iter = 0; bloom = null; done = false;
      INIT.forEach(([lx, ly, w, len, a]) => {
        const r = a * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r);
        const bx = lx - ux * len * 0.95, by = ly - uy * len * 0.95;           // where the stalk meets the leaf
        const mid = [(ROOT[0] + bx) / 2, (ROOT[1] + by) / 2 + 3];
        let prev = 0;
        [[ROOT, mid], [mid, [bx, by]]].forEach(([p0, p1]) => {
          const n = Math.max(1, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2.5));
          for (let i = 1; i <= n; i++) {
            const t = i / n;
            nodes.push({ x: p0[0] + (p1[0] - p0[0]) * t, y: p0[1] + (p1[1] - p0[1]) * t, p: prev, born: -10, kids: 0, len: 0 });
            nodes[prev].kids++; prev = nodes.length - 1;
          }
        });
        leaves.push({ cx: lx, cy: ly, w, len, ux, uy, born: -10 });
      });
      pts = [];
      for (let tries = 0; pts.length < 80 && tries < 6000; tries++) {
        const x = 3 + rnd() * 51, y = 69 + rnd() * 58;
        if (inPoly(x, y, ENV) && !leaves.some((l) => inLeaf(l, x, y, 1.5))) pts.push([x, y]);
      }
    }
    // a leaf at the end of a stalk. Like a real monstera, leaves face up and fan outward from the middle of the pot;
    // it turns a little if that keeps it from piling onto the other leaves.
    function leafAt(n, big) {
      const fan = Math.max(-1, Math.min(1, (n.x - ROOT[0]) / 20));
      const base = Math.atan2(fan * 0.95 + (n.dx || 0) * 0.2, 1) + (rnd() - 0.5) * 0.25;   // angle from straight up
      let best = null;
      for (const turn of [0, 0.25, -0.25, 0.5, -0.5]) {
        const ang = Math.max(-1.15, Math.min(1.15, base + turn)), ux = Math.sin(ang), uy = -Math.cos(ang);
        const w = big ? 6.6 + rnd() * 2 : 5.4 + rnd() * 1.2, len = w * 0.68;
        const l = { cx: n.x + ux * len * 0.95, cy: n.y + uy * len * 0.95, w, len, ux, uy, born: iter };
        const room = Math.min(...leaves.map((o) => Math.hypot(o.cx - l.cx, o.cy - l.cy) / (o.w + l.w)));
        if (!best || room > best.room) best = { l, room };
        if (room > 0.62) break;
      }
      leaves.push(best.l);
      pts = pts.filter(([x, y]) => !inLeaf(best.l, x, y, 1.5));
    }
    function step() {
      iter++;
      pts = pts.filter(([x, y]) => !nodes.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < DK * DK));
      let grew = 0;
      nodes.forEach((n, i) => {
        if (!n.tip) return;
        let ax = 0, ay = 0, c = 0;
        for (const [x, y] of pts) { const d = Math.hypot(x - n.x, y - n.y); if (d < DI) { ax += (x - n.x) / d; ay += (y - n.y) / d; c++; } }
        let dx = n.dx * 0.55 + 0.1, dy = n.dy * 0.55 - 0.3;                  // keep its heading, reach up toward the light
        if (c) { dx += ax / c * 0.8; dy += ay / c * 0.8; }
        [dx, dy] = norm(dx, dy);
        const x = n.x + dx * D, y = n.y + dy * D;
        if (!inPoly(x, y, ENV) || n.len >= n.target) { n.tip = false; leafAt(n, true); return; }
        n.tip = false; n.kids++;
        nodes.push({ x, y, p: i, born: iter, kids: 0, tip: true, dx, dy, len: n.len + D, target: n.target });
        grew++;
      });
      return grew;
    }
    function sprout(count) {          // new stalks start off the existing stems, where there's the most open space
      for (let k = 0; k < count; k++) {
        let best = null;
        nodes.forEach((n, i) => {
          if (n.kids !== 1 || n.tip || n.y > 133 || n.y < 72 || n.noSprout) return;
          if (nodes.some((o) => o.kids >= 2 && o !== nodes[0] && Math.hypot(o.x - n.x, o.y - n.y) < 6)) return;
          let ax = 0, ay = 0, c = 0;
          for (const [x, y] of pts) { const d = Math.hypot(x - n.x, y - n.y); if (d < DI * 1.4) { ax += (x - n.x) / d; ay += (y - n.y) / d; c++; } }
          const score = c + rnd() * 3;
          if (c >= 3 && (!best || score > best.score)) best = { i, n, score, dx: ax / c, dy: ay / c };
        });
        if (!best) return false;
        const [dx, dy] = norm(best.dx, best.dy - 0.3);
        best.n.kids++;
        nodes.push({ x: best.n.x, y: best.n.y, p: best.i, born: iter, kids: 0, tip: true, dx, dy, len: 0, target: 9 + rnd() * 9, noSprout: true });
      }
      return true;
    }
    function growStage(si) {
      const ok = sprout(1 + (si + 1) % 2);
      let grew = 0;
      for (let s = 0; s < STEPS; s++) grew += step();
      nodes.forEach((n) => { if (n.tip) { n.tip = false; leafAt(n, n.len > 8); } });   // every new stalk ends in a leaf
      vineGrow();
      return ok ? grew : 0;
    }
    function finish() {
      done = true;
      let best = null;                // it blooms: a short flower stalk off a middle stem, toward the most open side
      nodes.forEach((n, i) => {
        if (n.kids !== 1 || n.y < 96 || n.y > 126) return;
        for (const [dx, dy] of [[0.5, -0.86], [-0.5, -0.86], [0.8, -0.6], [-0.8, -0.6]]) {
          const x = n.x + dx * 8, y = n.y + dy * 8;
          if (!inPoly(x, y, ENV)) continue;
          const room = Math.min(...leaves.map((o) => Math.hypot(o.cx - x, o.cy - y) - o.w));
          if (!best || room > best.room) best = { i, n, dx, dy, room };
        }
      });
      if (!best) return;
      let p = best.i;
      for (let k = 1; k <= 4; k++) { nodes[p].kids++; p = nodes.push({ x: best.n.x + best.dx * 2 * k, y: best.n.y + best.dy * 2 * k, p, born: iter, kids: 0, len: 0, noSprout: true }) - 1; }
      bloom = { x: Math.round(nodes[p].x), y: Math.round(nodes[p].y), born: iter };
    }

    /* ---------- the vines: an L-system each. A and B = the growing tip (B is the other side), I = a bit of stem,
       L/R = a leaf on the left/right, P/Q = a flower on the left/right, T/U = a tendril on the left/right */
    function makeVine(path, salt, flowerP) {
      const seg = []; let total = 0;
      for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); total += l; }
      const U = total / (MAX * VINE_RW * 2 + 1);         // stem length per "I", so it reaches the end of its route at full size
      const v = { U, gen: 0, mods: [], len: 0 };
      let str = 'A', r = null;
      v.reset = () => { str = 'A'; r = rng(seed ^ salt); v.gen = 0; read(); };
      v.grow = () => {
        for (let k = 0; k < VINE_RW; k++) {
          v.gen++;
          const bloomy = v.gen > 3;                                                     // flowers once it's established
          str = str.replace(/[AB]/g, (tip) => {
            const x = r(), left = tip === 'A';
            const thing = bloomy && x < flowerP ? (left ? 'P' : 'Q') : x > 0.9 ? (left ? 'T' : 'U') : (left ? 'L' : 'R');
            return 'II' + thing + (left ? 'B' : 'A');
          });
        }
        read();
      };
      function read() {               // turn the string into stem length and things placed along it
        v.mods = []; let s = 0;
        for (const ch of str) {
          if (ch === 'I') s += U;
          else if ('LRPQTU'.includes(ch)) v.mods.push({ k: 'LRPQTU'.indexOf(ch) < 2 ? 'leaf' : 'LRPQTU'.indexOf(ch) < 4 ? 'flower' : 'tendril', s, side: 'LPT'.includes(ch) ? -1 : 1 });
        }
        v.len = s;
      }
      v.at = (s) => {                 // a point on the route, plus the way it's heading
        s = Math.max(0, Math.min(total - 0.01, s));
        for (let i = 0; i < seg.length; i++) {
          if (s <= seg[i]) {
            const t = s / seg[i], [x0, y0] = path[i], [x1, y1] = path[i + 1];
            const [tx, ty] = norm(x1 - x0, y1 - y0);
            const wig = Math.sin(s * 0.42 + (seed ^ salt) % 7) * 0.9;     // a little sway so it isn't ruler-straight
            return { x: x0 + (x1 - x0) * t - ty * wig, y: y0 + (y1 - y0) * t + tx * wig, tx, ty };
          }
          s -= seg[i];
        }
        const [x, y] = path[path.length - 1];
        return { x, y, tx: -1, ty: 0 };
      };
      return v;
    }
    // one climbs the wall; the other spills over the front of the pot and only trails across the floor
    const VINES = [makeVine(VPATH, 0x5BD1E995, 0.3), makeVine(FPATH, 0x2C1B3C6D, 0.16)];
    const vineReset = () => VINES.forEach((v) => v.reset());
    const vineGrow = () => VINES.forEach((v) => v.grow());

    function build() {
      reset(); vineReset();
      for (let s = 0; s < stage; s++) if (!growStage(s)) { stage = MAX; break; }
      if (stage >= MAX) finish();
    }
    build();

    /* ---------- drawing in the room's pixel style, then lit to match the room */
    const cvs = document.createElement('canvas'); cvs.width = RW; cvs.height = RH;
    const g = cvs.getContext('2d');
    const col = new Uint8Array(RW * RH * 3), msk = new Uint8Array(RW * RH), tmp = new Uint8Array(RW * RH), stemM = new Uint8Array(RW * RH), scratch = new Uint8Array(RW * RH);
    const grades = {};
    function gradeFor(v) {
      if (grades[v]) return grades[v];
      const im = IMG['pgrade_' + v];
      if (!im || !im.complete || !im.naturalWidth) return null;
      const c = document.createElement('canvas'); c.width = RW; c.height = RH * 2;
      const cx = c.getContext('2d'); cx.drawImage(im, 0, 0);
      const d = cx.getImageData(0, 0, RW, RH * 2).data;
      return (grades[v] = { A: d.subarray(0, RW * RH * 4), M: d.subarray(RW * RH * 4) });
    }
    const put = (x, y, c) => { if (x < 0 || y < 0 || x >= RW || y >= RH) return; const i = y * RW + x; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; msk[i] = 1; };
    const on = (m, x, y) => x >= 0 && y >= 0 && x < RW && y < RH && m[y * RW + x];
    function line(m, x1, y1, x2, y2, w) {     // pixels whose centre is within w of the segment (like the room's thick_line)
      x1 -= RX; x2 -= RX; y1 -= RY; y2 -= RY;
      const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1e-9;
      for (let y = Math.floor(Math.min(y1, y2) - w - 1); y <= Math.max(y1, y2) + w + 1; y++) {
        for (let x = Math.floor(Math.min(x1, x2) - w - 1); x <= Math.max(x1, x2) + w + 1; x++) {
          if (x < 0 || y < 0 || x >= RW || y >= RH) continue;
          const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / L2));
          if (Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1))) <= w) m[y * RW + x] = 1;
        }
      }
    }
    // fill a leaf shape into tmp (cleared over its box) and return the box
    function leafMask(l, s, notch) {
      const w = l.w * s, len = l.len * s, R = Math.ceil(Math.max(w, len)) + 2;
      const x0 = Math.floor(l.cx - R) - RX, y0 = Math.floor(l.cy - R) - RY, x1 = x0 + 2 * R + 1, y1 = y0 + 2 * R + 1;
      const nx = l.cx - l.ux * len * 0.95, ny = l.cy - l.uy * len * 0.95;
      for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (x >= 0 && y >= 0 && x < RW && y < RH) tmp[y * RW + x] = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (x < 0 || y < 0 || x >= RW || y >= RH) continue;
        const dx = x + RX + 0.5 - l.cx, dy = y + RY + 0.5 - l.cy;
        const along = dx * l.ux + dy * l.uy, across = -dx * l.uy + dy * l.ux;
        if ((across / w) ** 2 + (along / len) ** 2 > 1) continue;
        if (notch && ((x + RX + 0.5 - nx) / (1.4 * s)) ** 2 + ((y + RY + 0.5 - ny - 0.6) / (1.6 * s)) ** 2 <= 1) continue;
        tmp[y * RW + x] = 1;
      }
      return { x0, y0, x1, y1, nx, ny, tx: l.cx + l.ux * len * 0.9, ty: l.cy + l.uy * len * 0.9, w, len };
    }
    function shadeLeaf(b, ramp) {      // light from the upper left, like everything else in the room
      for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
        if (!on(tmp, x, y)) continue;
        let c = ramp[2];
        if (!on(tmp, x + 1, y + 1)) c = ramp[0];
        if (!on(tmp, x - 2, y - 2)) c = ramp[3];
        if (!on(tmp, x - 1, y - 1)) c = ramp[4];
        put(x, y, c);
      }
    }
    function outlineLeaf(b, avoid) {
      for (let y = b.y0 - 1; y <= b.y1 + 1; y++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
        if (x < 0 || y < 0 || x >= RW || y >= RH || on(tmp, x, y) || (avoid && avoid[y * RW + x])) continue;
        if (on(tmp, x - 1, y) || on(tmp, x + 1, y) || on(tmp, x, y - 1) || on(tmp, x, y + 1)) put(x, y, LOUT);
      }
    }
    const SPRITE = (rows, x, y, pal) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) put(x + i, y + j, pal[ch]); }));
    const stalk = new Uint8Array(RW * RH);
    function paintVine(v, show, wall) {
      // how far along the vine is showing (it grows with the rest of the plant)
      const gens = Math.max(0, Math.min(v.gen, (show - 0.2) / STEPS * VINE_RW));
      const reach = Math.min(v.len, gens * 2 * v.U);
      if (reach <= 0.5) return;
      scratch.fill(0);
      for (let s = 0; s <= reach; s += 0.35) { const p = v.at(s); const x = Math.floor(p.x) - RX, y = Math.floor(p.y) - RY; if (x >= 0 && y >= 0 && x < RW && y < RH) scratch[y * RW + x] = 1; }
      for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
        if (scratch[y * RW + x]) put(x, y, VSTEM);
        else if (on(scratch, x - 1, y) || on(scratch, x + 1, y) || on(scratch, x, y - 1) || on(scratch, x, y + 1)) put(x, y, SOUT);
      }
      const VR = [VLEAF[0], VLEAF[0], VLEAF[1], VLEAF[2], VLEAF[3]];
      v.mods.forEach((m, i) => {
        const grow = Math.min(1, (reach - m.s) / (3 * v.U));
        if (grow <= 0) return;
        const p = v.at(m.s);
        const side = m.side, nx = -p.ty * side, ny = p.tx * side;            // out to the side of the stem
        if (wall && m.k === 'flower' && side > 0 && p.y < 70) m = { ...m, k: 'leaf' };   // no blossoms poking onto the calendar
        if (m.k === 'leaf') {
          const [ux, uy] = norm(nx * 0.85 + p.tx * 0.5, ny * 0.85 + p.ty * 0.5 - 0.15);
          const s = 0.45 + 0.55 * grow, l = { cx: p.x + ux * 3 * s, cy: p.y + uy * 3 * s, w: 2.5, len: 3.3, ux, uy };
          const b = leafMask(l, s, false); shadeLeaf(b, VR); outlineLeaf(b, scratch);
        } else if (m.k === 'tendril') {
          const x = Math.round(p.x + nx * 2), y = Math.round(p.y + ny * 2);
          put(x - RX, y - RY, VSTEM); put(x - RX + Math.sign(nx || 1), y - RY - 1, VSTEM); put(x - RX, y - RY - 2, VSTEM);
        } else {
          const cx = p.x + nx * 4 + p.tx * 1.2, cy = p.y + ny * 4 + p.ty * 1.2, [pc, ps] = PETALS[i % PETALS.length];
          const fx = Math.round(cx) - RX, fy = Math.round(cy) - RY;
          stalk.fill(0); line(stalk, p.x, p.y, p.x + (cx - p.x) * 0.6, p.y + (cy - p.y) * 0.6, 0.5);      // its little stalk
          for (let y = fy - 4; y <= fy + 4; y++) for (let x = fx - 4; x <= fx + 4; x++) if (on(stalk, x, y)) put(x, y, VSTEM);
          const hi = [Math.min(255, pc[0] + 28), Math.min(255, pc[1] + 28), Math.min(255, pc[2] + 28)];
          if (grow < 1) SPRITE(['.o.', 'opo', 'opo', '.o.'], fx - 1, fy - 2, { o: LOUT, p: pc });                  // a bud
          else SPRITE(['..ooo..', '.ohppo.', 'ohpppso', 'oppcpso', 'opppsso', '.ossso.', '..ooo..'], fx - 3, fy - 3, { o: LOUT, h: hi, p: pc, s: ps, c: POLLEN });
        }
      });
    }
    let shown = 0, anim = null, renderedFor = '', dirty = true, outline = [];
    const ease = (p) => 1 - (1 - p) * (1 - p);
    function paint(show) {
      col.fill(0); msk.fill(0); stemM.fill(0);
      const load = new Array(nodes.length).fill(1);
      for (let i = nodes.length - 1; i > 0; i--) if (nodes[i].born <= show) load[nodes[i].p] += load[i];
      for (let i = 1; i < nodes.length; i++) {
        const n = nodes[i], f = Math.max(0, Math.min(1, show - n.born + 1));
        if (f <= 0) continue;
        const p = nodes[n.p];
        line(stemM, p.x, p.y, p.x + (n.x - p.x) * f, p.y + (n.y - p.y) * f, load[i] > 40 ? 0.85 : 0.55);
      }
      stemM.fill(0, Math.max(0, SOIL_Y + 1 - RY) * RW);       // stems start at the soil
      for (let y = 0; y < RH && y + RY <= SOIL_Y; y++) for (let x = 0; x < RW; x++) {
        if (stemM[y * RW + x]) put(x, y, STEM);
        else if (on(stemM, x - 1, y) || on(stemM, x + 1, y) || on(stemM, x, y - 1) || on(stemM, x, y + 1)) put(x, y, SOUT);
      }
      leaves.forEach((l) => {                              // oldest first, so new leaves come out in front; they unfurl as they appear
        const age = l.born < 0 ? 9 : show - l.born;
        if (age <= 0.4) return;
        const s = 0.35 + 0.65 * Math.min(1, age / 2.5);
        const b = leafMask(l, s, true);
        shadeLeaf(b, MON);
        scratch.fill(0); line(scratch, b.nx, b.ny, b.tx, b.ty, 0.45);              // midrib, base to tip
        for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (on(scratch, x, y) && on(tmp, x, y)) put(x, y, RIB);
        if (s > 0.75) {                                                               // monstera splits
          scratch.fill(0);
          [0.25, 0.55].forEach((t) => {
            const px0 = b.nx + (b.tx - b.nx) * t, py0 = b.ny + (b.ty - b.ny) * t;
            [-1, 1].forEach((side) => {
              const ex = px0 - l.uy * side * b.w * 1.05, ey = py0 + l.ux * side * b.w * 1.05;
              line(scratch, px0 + (ex - px0) * 0.45, py0 + (ey - py0) * 0.45, ex, ey, 0.45);
            });
          });
          for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (on(scratch, x, y) && on(tmp, x, y)) put(x, y, CUT);
        }
        outlineLeaf(b, stemM);
      });
      paintVine(VINES[1], show, false);                    // the floor vine, over the front of the pot and across the floor
      paintVine(VINES[0], show, true);                     // the wall vine, over the side of the pot, across to the wall and up
      if (bloom && show - bloom.born > 0.5) {
        SPRITE(['....o....', '...oco...', '..occco..', '..occco..', '.occycco.', '.ocdycco.', '.ocdycco.', '.ocdycco.', '..odyco..', '..odyco..', '...odo...', '....o....'],
          bloom.x - RX - 4, bloom.y - RY - 11, { o: LOUT, c: CREAM, d: CREAM2, y: SPADIX });
      }
    }
    function light(v) {
      const gr = gradeFor(v), img = g.createImageData(RW, RH), d = img.data;
      for (let i = 0; i < RW * RH; i++) {
        if (!msk[i]) continue;
        for (let k = 0; k < 3; k++) d[i * 4 + k] = gr ? gr.A[i * 4 + k] + gr.M[i * 4 + k] / 255 * col[i * 3 + k] : col[i * 3 + k];
        d[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      return !!gr;
    }
    const PLANT_ID = +Object.keys(ID2NAME).find((k) => ID2NAME[k] === 'plant');
    function measure() {              // where the plant is now: for clicks, the hover outline and its label box
      let bx0 = 999, by0 = 999, bx1 = -1, by1 = -1;
      const inside = (x, y) => {
        if (x < 0 || y < 0 || x >= NW || y >= NH) return false;
        if (HIT[y * NW + x] === PLANT_ID) return true;
        const lx = x - RX, ly = y - RY;
        return lx >= 0 && ly >= 0 && lx < RW && ly < RH && !!msk[ly * RW + lx];
      };
      const out = [];
      for (let y = Math.max(0, RY - 1); y <= RY + RH; y++) for (let x = Math.max(0, RX - 1); x <= RX + RW; x++) {
        if (inside(x, y)) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1); continue; }
        if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) out.push(y * NW + x);
      }
      outline = out;
      if (bx1 > 0) {
        // the label box and the keyboard button cover the monstera and its pot (not the whole vine)
        let mx0 = 999, my0 = 999;
        leaves.forEach((l) => { mx0 = Math.min(mx0, l.cx - l.w); my0 = Math.min(my0, l.cy - l.w); });
        L.boxes.plant = [Math.max(0, Math.floor(mx0)), Math.max(0, Math.floor(my0)), Math.max(...leaves.map((l) => Math.ceil(l.cx + l.w)), 40), 159];
        const hs = document.querySelector('#hotspots .hs[data-plant]'); if (hs) placeAbs(hs, L.boxes.plant);
      }
    }
    return {
      MAX, get stage() { return stage; }, get full() { return done; }, get outline() { return outline; }, id: PLANT_ID,
      has(x, y) { const lx = x - RX, ly = y - RY; return lx >= 0 && ly >= 0 && lx < RW && ly < RH && !!msk[ly * RW + lx]; },
      newLeaves() {
        const out = leaves.filter((l) => l.born > iter - STEPS - 1 && l.born >= 0).map((l) => [Math.round(l.cx), Math.round(l.cy)]);
        VINES.forEach((v) => { if (v.gen) { const tip = v.at(v.len); out.push([Math.round(tip.x), Math.round(tip.y)]); } });
        return out;
      },
      leafSpots() { return leaves.map((l) => [Math.round(l.cx), Math.round(l.cy)]); },
      grow() {                                   // one watering: returns 'grew', 'bloomed' or 'full'
        if (done) return 'full';
        const from = iter + 3;
        const grew = growStage(stage);
        stage = Math.min(MAX, stage + 1);
        if (stage >= MAX || !grew) { stage = MAX; finish(); }
        store.set('pd_plant_stage_v5', String(stage));
        anim = { from: Math.min(from, iter - STEPS + 0.2), to: iter + 3, t0: performance.now(), dur: 2000 };
        return done ? 'bloomed' : 'grew';
      },
      draw(ctx, t) {
        const v = variant();
        if (anim) {
          const p = Math.min(1, (t - anim.t0) / anim.dur);
          shown = anim.from + (anim.to - anim.from) * ease(p);
          paint(shown); light(v); renderedFor = v;
          if (p >= 1) { anim = null; measure(); }
        } else if (dirty || renderedFor !== v) {
          shown = iter + 3; paint(shown);
          if (light(v)) renderedFor = v;
          if (dirty) measure();
          dirty = false;
        }
        ctx.drawImage(cvs, RX, RY);
      }
    };
  })();

  /* ------------------------------------------------------------------ watering the plant (drawn in pixels on the fx canvas) */
  const CAN = (() => {                              // a little watering can, spout to the left, drawn once
    const c = document.createElement('canvas'); c.width = 24; c.height = 16;
    const g = c.getContext('2d');
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const M = '#5FA79A', ML = '#93D3C3', MD = '#3C766C', MDD = '#2A544D';
    P(9, 6, 9, 8, M); P(10, 7, 1, 6, ML); P(11, 7, 1, 2, '#D2F3EA'); P(17, 6, 1, 8, MD); P(9, 13, 9, 1, MD);
    P(9, 5, 9, 1, MDD); P(9, 9, 9, 1, MD);
    [[10, 4], [11, 3], [12, 2], [13, 2], [14, 2], [15, 2], [16, 3], [17, 4]].forEach(([x, y]) => P(x, y, 1, 1, MD));
    [[8, 11], [7, 10], [6, 9], [5, 8], [4, 7], [3, 6]].forEach(([x, y]) => { P(x, y, 1, 1, ML); P(x, y + 1, 1, 1, MD); });
    P(1, 4, 2, 4, '#B9CCC6'); P(1, 4, 1, 4, '#E6F1ED');
    const d = g.getImageData(0, 0, 24, 16).data, on = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 16 && d[(y * 24 + x) * 4 + 3] > 0;
    g.fillStyle = '#141822';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    return c;
  })();
  const WATER = { t0: -1e9, drops: [], splash: [], wet: 0, last: 0 };
  const CAN_AT = { x: 58, y: 130 };               // where the can hangs while it pours: right of the plant, above the basket
  const SOIL = { x0: 16, x1: 37, y: 137 };        // top of the soil in the basket
  const plantLabel = () => { NAMES.plant[1] = Plant.full ? 'Fully grown, in bloom' : 'Water me'; };
  plantLabel();
  const GROW_LINES = ['', 'Watered! A vine is sprouting.', 'It grew. The vine is climbing.', 'Look at it go.', "It's reaching for the window.",
    'The vine is climbing past the calendar.', 'Getting big now.', 'Almost out of room in this corner.'];
  function water() {
    const now = performance.now();
    if (now - WATER.t0 < 2600) return;              // one pour at a time
    Object.assign(WATER, { t0: now, drops: [], splash: [], last: now, sparks: [] });
    setTimeout(() => Snd.play('water'), 520);
    setTimeout(() => Snd.play('water'), 1000);
    setTimeout(() => Snd.play('water'), 1450);
    setTimeout(() => {
      const r = Plant.grow();
      plantLabel();
      WATER.sparks = r === 'full' ? Plant.leafSpots().slice(0, 6) : Plant.newLeaves();
      Snd.play('sparkle');
      const msg = r === 'bloomed' ? 'Fully grown, and it bloomed!'
        : r === 'full' ? (Math.random() < 0.5 ? "It's fully grown. Any more water and it'll need a snorkel." : "Fully grown. There's no more room in this corner.")
        : (GROW_LINES[Plant.stage] || 'It grew!');
      say('plant', msg, 2600);
    }, 1900);
  }
  function drawWater(t) {
    const e = t - WATER.t0;
    if (e > 7000) return;
    const dt = Math.min(80, t - WATER.last); WATER.last = t;
    // the can: slides in, tips forward, pours, tips back, slides away
    let ang = 0, dx = 0;
    if (e < 350) dx = Math.round((1 - e / 350) * 16);
    else if (e < 600) ang = -0.62 * (e - 350) / 250;
    else if (e < 1850) ang = -0.62;
    else if (e < 2100) ang = -0.62 * (1 - (e - 1850) / 250);
    else dx = Math.round(((e - 2100) / 350) * 18);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // water from the rose while the can is tipped
    if (e > 560 && e < 1880) {
      const tx = CAN_AT.x + dx + (-11.5 * ca - -5 * sa), ty = CAN_AT.y + (-11.5 * sa + -5 * ca);
      const per = 22; let k = Math.floor((e - 560) / per) - Math.floor((e - 560 - dt) / per);
      while (k-- > 0) WATER.drops.push({ x: tx + Math.random() * 1.5 - 0.75, y: ty + Math.random(), vx: -0.03 - Math.random() * 0.02, vy: Math.random() * 0.01 });
    }
    // falling drops, then little splashes on the soil (or wherever they land)
    WATER.drops = WATER.drops.filter((d) => {
      d.vy += 0.00012 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y >= SOIL.y) {
        if (d.x > SOIL.x0 && d.x < SOIL.x1) WATER.wet = Math.min(1, WATER.wet + 0.05);
        for (let i = 0; i < 2; i++) WATER.splash.push({ x: d.x, y: SOIL.y - 1, vx: (Math.random() - 0.5) * 0.05, vy: -0.02 - Math.random() * 0.02, life: 260 });
        return false;
      }
      return true;
    });
    WATER.splash = WATER.splash.filter((p) => { p.life -= dt; p.vy += 0.00016 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; });
    // wet, darker soil that dries off slowly
    if (e > 2600) WATER.wet = Math.max(0, WATER.wet - dt / 4200);
    if (WATER.wet > 0) {
      fxc.fillStyle = `rgba(18,10,6,${0.6 * WATER.wet})`; fxc.fillRect(SOIL.x0, SOIL.y + 1, SOIL.x1 - SOIL.x0, 2);
      if (WATER.wet > 0.3) { fxc.fillStyle = `rgba(190,225,240,${WATER.wet * 0.8})`; fxc.fillRect(22, SOIL.y + 1, 1, 1); fxc.fillRect(31, SOIL.y + 1, 2, 1); }
    }
    // the can itself (nearest-neighbour rotation keeps it crisp)
    if (e < 2450) {
      fxc.save(); fxc.imageSmoothingEnabled = false;
      fxc.translate(Math.round(CAN_AT.x + dx), Math.round(CAN_AT.y)); fxc.rotate(ang); fxc.drawImage(CAN, -13, -10);
      fxc.restore();
    }
    WATER.drops.forEach((d) => { fxc.fillStyle = '#8FD3F4'; fxc.fillRect(Math.round(d.x), Math.round(d.y), 1, 2); fxc.fillStyle = '#E2F6FF'; fxc.fillRect(Math.round(d.x), Math.round(d.y), 1, 1); });
    fxc.fillStyle = '#BFE7FA';
    WATER.splash.forEach((p) => fxc.fillRect(Math.round(p.x), Math.round(p.y), 1, 1));
    // the plant perks up: little sparkles rise off the leaves, then beads of water glint on them for a while
    (WATER.sparks || []).forEach(([lx, ly], i) => {
      const p = (e - 2300 - (i % 8) * 90) / 700;
      if (p < 0 || p > 1) return;
      const x = lx + ((i % 2) ? 3 : -3), y = Math.round(ly - 4 - p * 7);
      fxc.fillStyle = p < 0.6 ? '#E4FFD2' : '#9EDB86';
      fxc.fillRect(x - 1, y, 3, 1); fxc.fillRect(x, y - 1, 1, 3);
      if (p < 0.35) { fxc.fillStyle = '#FFFFFF'; fxc.fillRect(x, y, 1, 1); }
    });
    if (e > 1700 && e < 6200) Plant.leafSpots().forEach(([bx, by], i) => {
      bx += (i % 3) - 1; by -= 1 + (i % 2);
      if (Math.sin(t / 160 + i * 1.7) > 0.2) { fxc.fillStyle = '#EAF8FF'; fxc.fillRect(bx, by, 1, 1); }
    });
  }

  /* ------------------------------------------------------------------ fx canvas: clock, lava lamp, happy dog, hover outline, twinkle */
  fxc.imageSmoothingEnabled = false;
  function bres(x0, y0, x1, y1, c) {
    fxc.fillStyle = c;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) { fxc.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  let lastFx = 0;
  function drawFx(t) {
    if (t - lastFx < 40) return;
    lastFx = t;
    fxc.clearRect(0, 0, NW, NH);
    Plant.draw(fxc, t);
    const night = S.mode === 'night', dark = variant() === 'night_off';
    // lava lamp (when it's off, cover its glow on the wall with the unlit version)
    if (!S.lavaOn && L.lava_off) {
      const im = IMG['lavaoff_' + variant()], b = L.lava_off[variant()];
      if (im && im.complete && b) fxc.drawImage(im, b[0], b[1]);
    }
    const LC = L.lava_colors;
    const blobs = S.lavaOn ? [[243.5, 105 + 4.6 * Math.sin(t / 1700), 1.7], [244.2, 103.5 + 5 * Math.sin(t / 2300 + 2), 1.25]] : [];
    for (const [x, y, hl] of L.lava_px) {
      let c = S.lavaOn ? (hl ? LC.hl : LC.base) : (hl ? LC.offhl : LC.off);
      for (const [bx, by, r] of blobs) if (((x + 0.5 - bx) / r) ** 2 + ((y + 0.5 - by) / (r * 1.25)) ** 2 <= 1) c = LC.blob;
      fxc.fillStyle = c; fxc.fillRect(x, y, 1, 1);
    }
    if (S.lavaOn) { fxc.fillStyle = LC.spec; fxc.fillRect(242, 100, 1, 1); }
    // clock hands (live)
    const d = new Date(), [ccx, ccy] = L.clock;
    const mA = (d.getMinutes() + d.getSeconds() / 60) / 60 * Math.PI * 2, hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2, sA = d.getSeconds() / 60 * Math.PI * 2;
    const hc = dark ? '#0E1118' : '#232832', sc = dark ? '#5A3A40' : '#CC7156';
    bres(ccx, ccy, Math.round(ccx + Math.sin(hA) * 3.6), Math.round(ccy - Math.cos(hA) * 3.6), hc);
    bres(ccx, ccy, Math.round(ccx + Math.sin(mA) * 5.6), Math.round(ccy - Math.cos(mA) * 5.6), hc);
    bres(ccx, ccy, Math.round(ccx + Math.sin(sA) * 6), Math.round(ccy - Math.cos(sA) * 6), sc);
    fxc.fillStyle = sc; fxc.fillRect(ccx, ccy, 1, 1);
    // happy Whiskey while being pet
    if (performance.now() < S.petUntil) {
      const im = IMG['happy_' + variant()], b = L.whiskey_happy;
      if (im && im.complete) fxc.drawImage(im, b[0], b[1]);
    }
    // string lights twinkle at night
    if (night && L.bulbs) {
      L.bulbs.forEach(([x, y], i) => { if (Math.sin(t / 420 + i * 1.7) > 0.93) { fxc.fillStyle = '#FFF6DA'; fxc.fillRect(x - 1, y, 3, 2); } });
    }
    drawWater(t);
    // touch screens have no hover, so little sparkles show what can be tapped (until a few things have been tapped)
    if (S.mobile && S.taps < 3 && !S.panel && !S.tvModal) {
      Object.entries(L.boxes).forEach(([name, b], i) => {
        if (!NAMES[name] || name === 'switch') return;
        const ph = (t / 1100 + i * 0.37) % 1;
        if (ph > 0.55) return;
        const x = Math.round((b[0] + b[2]) / 2), y = Math.max(2, b[1] - 3);
        fxc.fillStyle = '#FFF4D6';
        fxc.fillRect(x - 1, y, 3, 1); fxc.fillRect(x, y - 1, 1, 3);
        if (ph < 0.25) { fxc.fillRect(x - 2, y, 1, 1); fxc.fillRect(x + 2, y, 1, 1); fxc.fillRect(x, y - 2, 1, 1); fxc.fillRect(x, y + 2, 1, 1); }
        fxc.fillStyle = '#FFFFFF'; fxc.fillRect(x, y, 1, 1);
      });
    }
    // hover outline
    const ol = S.hover === Plant.id ? Plant.outline : OUTLINE[S.hover];
    if (S.hover && !S.zoom && !S.panel && ol) {
      fxc.fillStyle = dark ? '#FFE9B0' : '#FFF4D6';
      for (const p of ol) fxc.fillRect(p % NW, (p / NW) | 0, 1, 1);
    }
  }

  /* ------------------------------------------------------------------ the remote that follows the mouse */
  const RM = L.remote;
  const R = { x: innerWidth * 0.8, y: innerHeight + 40, a: 0, rs: 3, idx: 7, pressT: 0 };
  function sizeRemote() {
    R.rs = Math.max(2, Math.round(S.s * 0.95 * 2) / 2);
    Object.assign(remoteEl.style, {
      width: RM.fw * R.rs + 'px', height: RM.fh * R.rs + 'px', backgroundImage: 'url(assets/remote_sheet.png)',
      backgroundSize: `${RM.fw * RM.angles.length * R.rs}px ${RM.fh * R.rs}px`
    });
  }
  function remotePress(cx, cy) {
    Snd.play('click');
    R.pressT = performance.now();
    remoteEl.classList.remove('press'); void remoteEl.offsetWidth; remoteEl.classList.add('press');
    if (cx === undefined || S.mobile) return;
    const tip = RM.tips[R.idx];
    const sx = R.x - RM.pivot[0] * R.rs + tip[0] * R.rs, sy = R.y - RM.pivot[1] * R.rs + tip[1] * R.rs + pressOffset();
    const g = beam.getContext('2d');
    const t0 = performance.now();
    const draw = () => {
      const k = (performance.now() - t0) / 260;
      g.clearRect(0, 0, beam.width, beam.height);
      if (k >= 1) return;
      g.globalAlpha = 1 - k;
      g.fillStyle = '#FF8A70';
      const n = Math.max(1, Math.floor(Math.hypot(cx - sx, cy - sy) / 14));
      for (let i = 0; i <= n; i++) {
        const u = i / n; if (u > k * 2.2) break;
        g.fillRect(Math.round(sx + (cx - sx) * u) - 2, Math.round(sy + (cy - sy) * u) - 2, 4, 4);
      }
      g.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    draw();
  }
  const pressOffset = () => { const k = (performance.now() - R.pressT) / 160; return k < 1 ? -Math.sin(k * Math.PI) * 10 : 0; };
  function moveRemote() {
    if (S.mobile) return;
    const vw = innerWidth, vh = innerHeight, H_ = RM.fh * R.rs;
    let tx, ty, ta;
    if (S.mouse.x >= 0) {
      tx = Math.max(vw * 0.32, Math.min(vw * 0.96, S.mouse.x + vw * 0.13));
      ty = vh + H_ * 0.12 + (S.mouse.y / vh) * H_ * 0.18;
      ta = Math.atan2(S.mouse.x - R.x, R.y - S.mouse.y) * 180 / Math.PI;
    } else { tx = vw * 0.8; ty = vh + H_ * 0.25; ta = -12; }
    R.x += (tx - R.x) * 0.12; R.y += (ty - R.y) * 0.12;
    ta = Math.max(-28, Math.min(28, ta)); R.a += (ta - R.a) * 0.16;
    const cand = Math.max(0, Math.min(RM.angles.length - 1, Math.round((R.a + 28) / 4)));
    if (cand !== R.idx && Math.abs(R.a - RM.angles[R.idx]) > 2.6) R.idx = cand;
    remoteEl.style.backgroundPosition = `${-R.idx * RM.fw * R.rs}px 0`;
    remoteEl.style.transform = `translate(${R.x - RM.pivot[0] * R.rs}px, ${R.y - RM.pivot[1] * R.rs + pressOffset()}px)`;
    const tip = RM.tips[R.idx];
    irled.style.left = tip[0] * R.rs + 'px'; irled.style.top = tip[1] * R.rs + 'px';
  }

  /* ------------------------------------------------------------------ panels */
  let lastFocus = null;
  function openPanel(title, html, mount, opts = {}) {
    lastFocus = document.activeElement;
    panel.classList.toggle('bare', !!opts.bare);
    panel.style.top = '';
    panelTitle.textContent = title;
    panelBody.innerHTML = html;
    panel.hidden = false; veil.hidden = false; S.panel = true;
    if (!/^BEFORE YOU GO/.test(title)) S.seen.add(title);
    hideLabel(); setHover(0);
    Snd.play('open');
    if (mount) mount(panelBody);
    const f = panelBody.querySelector('button, a, [tabindex]') || panel.querySelector('[data-close]');
    f && f.focus({ preventScroll: true });
  }
  function closePanel() {
    if (!S.panel) return;
    panel.hidden = true; S.panel = false;
    if (!S.tvModal) veil.hidden = true;
    Snd.play('close');
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    setTimeout(maybeAskRating, 900);
  }
  panel.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closePanel(); });
  veil.addEventListener('click', () => { if (S.panel) closePanel(); else if (S.tvModal) closeTvModal(); });

  function cropCanvas(box, scale, mode = 'day') {
    const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const im = IMG['room_' + mode];
    if (im && im.complete) g.drawImage(im, x0, y0, w, h, 0, 0, w, h);
    if (scale) c.style.width = w * scale + 'px';
    return c;
  }

  function openVHS() {
    const tapes = C.tapes.map((t, i) => `<button class="tape" type="button" data-tape="${i}" style="--c:${esc(t.color)}" aria-label="${esc(t.role)}, ${esc(t.dates)}. Play tape.">
      <div class="lbl"><span class="role">${esc(t.role)}</span><span class="date">${esc(t.dates)} · ${esc(t.label)}</span></div>
      <div class="reels"><i></i><i></i></div></button>`).join('');
    openPanel('WORK EXPERIENCE · VHS', `<p class="muted small">Pick a tape to play the highlights on the TV.</p><div class="shelf">${tapes}</div>`, (body) => {
      body.addEventListener('click', (e) => {
        const b = e.target.closest('.tape'); if (!b) return;
        closePanel(); playTape(+b.dataset.tape);
      });
    });
  }

  function openJacket(sel) {
    const JB = L.jacket;                         // crop box of the jacket in room pixels
    const W_ = JB[2] - JB[0], H_ = JB[3] - JB[1];
    const ox = JB[0], oy = JB[1];
    const JX = 311, JY = 61;
    const spots = {
      edu: [JX + 2, JY + 12, JX + 16, JY + 21, 'The "GS" letter: education'],
      yr: [JX - 22, JY + 24, JX - 13, JY + 31, 'Class of 2027'],
      tda: [JX - 12, JY + 11, JX - 1, JY + 20.5, 'Tech Developers Association patch'],
      pickleball: [JX - 12, JY + 20.5, JX - 2, JY + 30.5, 'Pickleball Club patch']
    };
    const e = C.education;
    const info = {
      edu: `<div class="kicker">THE "GS" LETTER · EDUCATION</div><h3>${esc(e.school)}</h3><p>${esc(e.degree)}</p><p class="muted">${esc(e.grad)} · GPA ${esc(e.gpa)} · ${esc(e.where)}</p>
        <div class="chips">${e.coursework.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>`,
      yr: `<div class="kicker">SLEEVE · CLASS YEAR</div><h3>Class of 2027</h3><p>${esc(e.grad)}. I'm looking for:</p><p class="muted">${esc(C.lookingFor)}</p>`
    };
    C.patches.forEach((p) => { info[p.id] = `<div class="kicker">CLUB PATCH</div><h3>${esc(p.name)}</h3><p class="amber">${esc(p.role)}${p.dates ? ' · ' + esc(p.dates) : ''}</p><p>${esc(p.detail)}</p>`; });
    const hs = Object.entries(spots).map(([k, b]) => `<button class="jhs" type="button" data-k="${k}" aria-label="${esc(b[4])}"
      style="left:${(b[0] - ox) / W_ * 100}%;top:${(b[1] - oy) / H_ * 100}%;width:${(b[2] - b[0]) / W_ * 100}%;height:${(b[3] - b[1]) / H_ * 100}%"></button>`).join('');
    const tabs = [['edu', 'GS'], ['yr', '27'], ...C.patches.map((p) => [p.id, p.name.split(' ')[0].toUpperCase()])]
      .map(([k, t]) => `<button class="pxbtn" type="button" data-k="${k}">${esc(t)}</button>`).join('');
    openPanel('LETTERMAN JACKET · GEORGIA SOUTHERN', `<div class="jacket"><div class="jwrap" id="jwrap">${hs}</div>
      <div class="jinfo"><div id="jinfo"></div><div class="jtabs">${tabs}</div><p class="muted small" style="margin-top:12px">Tip: click the letter, the sleeve or a patch.</p></div></div>`, (body) => {
      const wrap = body.querySelector('#jwrap');
      const cv = cropCanvas(JB, 0);
      cv.style.width = '100%';
      wrap.prepend(cv);
      const show = (k) => {
        body.querySelector('#jinfo').innerHTML = info[k];
        body.querySelectorAll('.jhs').forEach((b) => b.classList.toggle('sel', b.dataset.k === k));
        Snd.play('swish');
      };
      body.addEventListener('click', (ev) => { const b = ev.target.closest('[data-k]'); if (b) show(b.dataset.k); });
      body.querySelector('#jinfo').innerHTML = info[sel] || info.edu;
      body.querySelectorAll('.jhs').forEach((b) => b.classList.toggle('sel', b.dataset.k === sel));
    });
  }

  function openTrophies(which) {
    const cards = ['trophy_chart', 'trophy_cup', 'trophy_star'].map((k) => {
      const t = C.trophies[k];
      return `<div class="troph${k === which ? ' sel' : ''}" data-k="${k}"><span class="cv"></span><div><div class="plaque">CERTIFIED</div>
        <h3 style="font-size:26px">${esc(t.name)}</h3><p class="muted">${esc(t.issuer)}${t.date ? ' · ' + esc(t.date) : ''}</p><p class="small">${esc(t.detail)}</p>${t.id ? `<p class="small muted">${esc(t.id)}</p>` : ''}</div></div>`;
    }).join('');
    openPanel('TROPHY SHELF · CERTIFICATIONS', `<div class="trophies">${cards}</div>`, (body) => {
      body.querySelectorAll('.troph').forEach((el) => {
        const b = L.boxes[el.dataset.k];
        const cv = cropCanvas([b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1], 0);
        cv.style.width = '72px';
        el.querySelector('.cv').replaceWith(cv);
      });
    });
    Snd.play('sparkle');
  }

  function openPhone() {
    const c = C.contact;
    const items = [
      c.email && { ic: '@', label: 'Email me', href: `mailto:${c.email}` },
      c.linkedin && { ic: 'IN', label: 'LinkedIn', href: c.linkedin, ext: true },
      c.github && { ic: '</>', label: 'GitHub', href: c.github, ext: true },
      c.resume && { ic: 'PDF', label: 'Resume', href: c.resume, ext: true },
      c.email && { ic: 'CPY', label: 'Copy my email', copy: true }
    ].filter(Boolean);
    const menu = items.map((it, i) => it.copy
      ? `<button type="button" class="fp-item" data-i="${i}" role="menuitem"><span class="ic">${esc(it.ic)}</span>${esc(it.label)}<span class="go">▶</span></button>`
      : `<a class="fp-item" data-i="${i}" role="menuitem" href="${esc(it.href)}"${it.ext ? ' target="_blank" rel="noopener"' : ''}><span class="ic">${esc(it.ic)}</span>${esc(it.label)}<span class="go">▶</span></a>`).join('');
    const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
    const html = `<div class="fp" role="group" aria-label="Flip phone with Parker's contact info">
      <div class="fp-ant"></div>
      <div class="fp-top"><div class="fp-ear"></div>
        <div class="fp-lcd"><div class="fp-scr">
          <div class="fp-sb"><span class="fp-sig"><i></i><i></i><i></i><i></i></span><span class="fp-time">${esc(timeStr())}</span><span class="fp-bat"><i></i><i></i><i></i></span></div>
          <div class="fp-card"><div class="fp-av">PD</div><div><b>${esc(C.name)}</b><small>Data Analyst · ${esc(C.location)}</small></div></div>
          <div class="fp-menu" role="menu">${menu}</div>
          <div class="fp-msg" hidden></div>
          <div class="fp-soft"><span>SELECT</span><span>BACK</span></div>
        </div></div>
        <div class="fp-brand">PD-27</div>
      </div>
      <div class="fp-hinge"><i></i><i></i></div>
      <div class="fp-bot">
        <div class="fp-nav">
          <div class="fp-col"><button type="button" class="fp-pill" data-k="select" aria-label="Select">SELECT</button><button type="button" class="fp-pill call" data-k="call" aria-label="Call">CALL</button></div>
          <div class="fp-dpad"><button type="button" class="u" data-k="up" aria-label="Up">▲</button><button type="button" class="l" data-k="up" aria-label="Left">◀</button>
            <button type="button" class="ok" data-k="ok" aria-label="OK">OK</button><button type="button" class="r" data-k="down" aria-label="Right">▶</button><button type="button" class="d" data-k="down" aria-label="Down">▼</button></div>
          <div class="fp-col"><button type="button" class="fp-pill" data-k="back" aria-label="Back">BACK</button><button type="button" class="fp-pill end" data-k="end" aria-label="End">END</button></div>
        </div>
        <div class="fp-keys">${KEYS.map(([n, l]) => `<button type="button" class="fp-key" data-d="${n}" aria-label="Key ${n}">${n}<small>${l}</small></button>`).join('')}</div>
        <div class="fp-mic"></div>
      </div>
    </div>
    <p class="fp-tip">${esc(c.email)}</p>`;
    openPanel('CONTACT · FLIP PHONE', html, (body) => {
      const fp = body.querySelector('.fp');
      const its = [...body.querySelectorAll('.fp-item')];
      const msg = body.querySelector('.fp-msg');
      let sel = 0, digits = '', msgT = 0;
      const select = (i, focus) => {
        sel = (i + its.length) % its.length;
        its.forEach((el, k) => el.classList.toggle('sel', k === sel));
        if (focus) its[sel].focus({ preventScroll: true });
      };
      const show = (text, ms = 1800, cls = '') => {
        msg.innerHTML = `<div class="${cls}">${text}</div>`;
        msg.hidden = false;
        clearTimeout(msgT);
        if (ms) msgT = setTimeout(() => { msg.hidden = true; digits = ''; }, ms);
      };
      const activate = () => {
        const it = items[sel], el = its[sel];
        Snd.play('phone');
        if (it.copy) {
          const done = () => show('Copied!<br><span style="font-size:18px;color:#B9DCE6">' + esc(c.email) + '</span>', 2200);
          if (navigator.clipboard) navigator.clipboard.writeText(c.email).then(done, () => show(esc(c.email), 3000));
          else show(esc(c.email), 3000);
        } else el.click();
      };
      select(0);
      its.forEach((el, k) => {
        el.addEventListener('mouseenter', () => select(k));
        el.addEventListener('focus', () => select(k));
        if (items[k].copy) el.addEventListener('click', (e) => { e.preventDefault(); select(k); activate(); });
      });
      body.addEventListener('click', (e) => {
        const d = e.target.closest('[data-d]');
        if (d) {
          Snd.play('dtmf', d.dataset.d);
          digits = (digits + d.dataset.d).slice(-12);
          show(`<span class="dial">${esc(digits)}</span>`, 2600);
          return;
        }
        const k = e.target.closest('[data-k]');
        if (!k) return;
        const key = k.dataset.k;
        Snd.play('click');
        if (key === 'up') select(sel - 1, true);
        else if (key === 'down') select(sel + 1, true);
        else if (key === 'ok' || key === 'select') activate();
        else if (key === 'call') show(digits ? 'No signal in here.<br>Try <b>Email me</b> instead!' : 'Pick a contact first.', 2200);
        else if (key === 'end') { if (!msg.hidden) { msg.hidden = true; digits = ''; } else closePanel(); }
        else if (key === 'back') closePanel();
      });
      body.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select(sel + 1, true); Snd.play('tick'); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select(sel - 1, true); Snd.play('tick'); }
        else if (/^[0-9*#]$/.test(e.key)) { body.querySelector(`[data-d="${e.key}"]`)?.click(); }
      });
      // fit the whole phone on short screens
      const fit = () => {
        fp.style.transform = ''; fp.style.marginBottom = '';
        const bar = S.mobile && !S.land ? (parseInt(getComputedStyle(app).getPropertyValue('--mr-h'), 10) || 170) : 0;
        const avail = innerHeight - bar - (S.mobile && !S.land ? 70 : S.land ? 64 : 34);
        const h = fp.offsetHeight + 60;
        const k = Math.min(1, avail / h);
        if (k < 1) { fp.style.transform = `scale(${k})`; fp.style.marginBottom = `${-(1 - k) * fp.offsetHeight}px`; }
        panel.style.top = S.mobile && !S.land ? `${(innerHeight - bar) / 2 + 10}px` : '';
      };
      fit();
      its[0].focus({ preventScroll: true });
    }, { bare: true });
    Snd.play('flip'); setTimeout(() => Snd.play('phone'), 260);
  }

  function openQuick() {
    const c = C.contact, e = C.education;
    const proj = CH.filter((x) => x.kind === 'project').map((x) => `<div class="item"><b>${esc(x.title.charAt(0) + x.title.slice(1).toLowerCase())}</b> <span class="muted">· ${esc((x.tags || []).join(', '))}</span>
      <div>${esc(x.summary)}</div>${(x.links || []).filter((l) => l.url).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')}</div>`).join('');
    const jobs = C.tapes.map((t) => `<div class="item"><b>${esc(t.role)}</b> · ${esc(t.company)} <span class="muted">· ${esc(t.dates)} · ${esc(t.where)}</span><ul>${t.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>`).join('');
    const clubs = C.patches.map((p) => `<div class="item"><b>${esc(p.name)}</b> · ${esc(p.role)}<div>${esc(p.detail)}</div></div>`).join('');
    const certs = Object.values(C.trophies).map((t) => `<li>${esc(t.name)} (${esc(t.issuer)}${t.date ? ', ' + esc(t.date) : ''})</li>`).join('');
    openPanel('QUICK VIEW · THE PLAIN VERSION', `<div class="qv">
      <section><h3>${esc(C.name)}</h3><p>${esc(C.title)} · ${esc(C.location)}</p><p class="muted">${esc(C.lookingFor)}</p>
        <div class="row"><a href="mailto:${esc(c.email)}">${esc(c.email)}</a><a href="${esc(c.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="${esc(c.github)}" target="_blank" rel="noopener">GitHub</a><a href="${esc(c.resume)}" target="_blank" rel="noopener">Resume (PDF)</a></div></section>
      <section><h4>EXPERIENCE</h4>${jobs}</section>
      <section><h4>PROJECTS</h4>${proj}</section>
      <section><h4>EDUCATION</h4><div class="item"><b>${esc(e.school)}</b><div>${esc(e.degree)} · ${esc(e.grad)} · GPA ${esc(e.gpa)}</div><div class="muted">Coursework: ${esc(e.coursework.join(', '))}</div></div></section>
      <section><h4>CLUBS</h4>${clubs}</section>
      <section><h4>CERTIFICATIONS</h4><ul>${certs}</ul></section>
      <section><h4>SKILLS</h4><p>${esc(C.skills.join(' · '))}</p></section>
      <section class="qv-rate"><button type="button" class="pxbtn go" data-rate>HOW'D I DO? RATE THIS SITE</button></section></div>`, (body) => {
      body.querySelector('[data-rate]').addEventListener('click', () => { closePanel(); setTimeout(openRate, 60); });
    });
  }

  /* ------------------------------------------------------------------ favorite films (the posters) */
  function openFilms(focusId) {
    const cards = C.films.map((f) => `<article class="film${f.id === focusId ? ' on' : ''}">
      <div class="fthumb" data-box="${esc(f.id)}"></div>
      <div class="finfo"><div class="kicker">FAVORITE FILM · ${esc(String(f.year))}</div><h3>${esc(f.title)}</h3>
        <p>Directed by ${esc(f.director)}<br>Starring ${esc(f.stars)}${f.extra ? '<br>' + esc(f.extra) : ''}</p>
        <p class="muted">${esc(f.why)}</p>
        ${f.link ? `<a class="pxbtn" href="${esc(f.link)}" target="_blank" rel="noopener">SEE IT ON IMDB ↗</a>` : ''}</div></article>`).join('');
    openPanel('FAVORITE FILMS · THE POSTERS', `<p class="muted small">Both posters are my own pixel designs, made as a nod to these films.</p><div class="films">${cards}</div>`, (body) => {
      body.querySelectorAll('.fthumb').forEach((el) => el.appendChild(cropCanvas(L.boxes[el.dataset.box], 0, variant())));
    });
  }

  /* ------------------------------------------------------------------ "how'd I do?" rating (the door) */
  const STAR = (() => {
    const g = ['.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '.####.####.', '.###...###.', '##.......##'];
    let d = '';
    g.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') d += `M${x} ${y}h1v1h-1z`; }));
    return `<svg viewBox="0 0 11 10" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
  })();
  const RATE_LBL = ['Needs work', "It's OK", 'Pretty good', 'Really good', 'Loved it'];
  function openRate() {
    const before = parseInt(store.get('pd_rated', '0'), 10) || 0;
    const stars = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="star" role="radio" aria-checked="false" data-n="${n}" aria-label="${n} of 5: ${RATE_LBL[n - 1]}">${STAR}</button>`).join('');
    openPanel("BEFORE YOU GO · HOW'D I DO?", `<div class="rate">
      <p class="rate-q">${before ? `You gave the room ${before}/5 last time. Thanks! Want to update it?` : 'Thanks for stopping by. How did the room do?'}</p>
      <div class="stars" role="radiogroup" aria-label="Rating from 1 to 5 stars">${stars}</div>
      <div class="star-lbl" aria-live="polite">${S.mobile ? 'Tap' : 'Pick'} a star</div>
      <label class="rate-f"><span>Anything I should add or fix? (optional)</span><textarea maxlength="600" rows="3"></textarea></label>
      <label class="rate-f"><span>Your name or company (optional)</span><input type="text" maxlength="80" autocomplete="organization"></label>
      <div class="rate-actions"><button type="button" class="pxbtn go" data-send disabled>SEND RATING</button><button type="button" class="pxbtn" data-plain>PLAIN VERSION</button></div>
      <p class="rate-msg" hidden></p></div>`, (body) => {
      const btns = [...body.querySelectorAll('.star')], lbl = body.querySelector('.star-lbl');
      const send = body.querySelector('[data-send]'), msg = body.querySelector('.rate-msg');
      let n = 0;
      const paint = (k) => btns.forEach((b, i) => b.classList.toggle('on', i < k));
      const pick = (k) => {
        n = k; paint(k); send.disabled = false; lbl.textContent = `${k}/5 · ${RATE_LBL[k - 1]}`;
        btns.forEach((b, i) => b.setAttribute('aria-checked', String(i === k - 1)));
        Snd.play('click');
      };
      btns.forEach((b, i) => {
        b.addEventListener('click', () => pick(i + 1));
        b.addEventListener('mouseenter', () => { paint(i + 1); lbl.textContent = RATE_LBL[i]; });
        b.addEventListener('mouseleave', () => { paint(n); lbl.textContent = n ? `${n}/5 · ${RATE_LBL[n - 1]}` : 'Pick a star'; });
        b.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); const k = Math.min(5, (n || 0) + 1); pick(k); btns[k - 1].focus(); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); const k = Math.max(1, (n || 2) - 1); pick(k); btns[k - 1].focus(); }
        });
      });
      body.querySelector('[data-plain]').addEventListener('click', () => { closePanel(); setTimeout(openQuick, 60); });
      const finish = (text) => {
        store.set('pd_rated', String(n));
        body.querySelectorAll('.stars, .star-lbl, .rate-f, .rate-actions, .rate-q').forEach((el) => { el.hidden = true; el.style.display = 'none'; });
        msg.innerHTML = `<span class="big">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}">${STAR}</i>`).join('')}</span>${text}`;
        msg.hidden = false;
        Snd.play('sparkle');
      };
      send.addEventListener('click', () => {
        if (!n) return;
        const comment = body.querySelector('textarea').value.trim(), who = body.querySelector('input').value.trim();
        const endpoint = (C.rating && C.rating.formEndpoint) || '';
        const byEmail = () => {
          const subject = `Portfolio rating: ${n}/5`;
          const text = `Rating: ${n}/5 (${RATE_LBL[n - 1]})\n\n${comment || '(no comment)'}${who ? `\n\nFrom: ${who}` : ''}`;
          const a = document.createElement('a');
          a.href = `mailto:${C.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
          a.click();
          finish('Thanks! Your email app should open with the rating filled in. Just hit send.');
        };
        if (!endpoint) { byEmail(); return; }
        send.disabled = true; send.textContent = 'SENDING…';
        const payload = JSON.stringify({ rating: n, label: RATE_LBL[n - 1], comment, from: who, page: location.origin + location.pathname });
        const sent = () => finish('Thanks! Your rating was sent. It really helps.');
        const failed = () => { send.disabled = false; send.textContent = 'SEND RATING'; byEmail(); };
        if (/script\.google(usercontent)?\.com/.test(endpoint)) {
          // Google Apps Script web app (ratings go into a Google Sheet): a "simple" request, so no CORS preflight
          fetch(endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload }).then(sent, failed);
        } else {
          // Formspree or any form service that takes JSON
          fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: payload })
            .then((r) => { if (!r.ok) throw new Error(String(r.status)); sent(); }).catch(failed);
        }
      });
    });
  }
  // after a visitor has explored a bit, a small one-time nudge to rate the room
  const toast = $('#toast');
  function maybeAskRating() {
    if (S.seen.size < 4 || S.panel || S.zoom || S.tvModal || store.get('pd_rated', '')) return;
    try { if (sessionStorage.getItem('pd_asked')) return; sessionStorage.setItem('pd_asked', '1'); } catch (e) { if (S.asked) return; }
    S.asked = true;
    toast.innerHTML = `<span>Enjoying the room? Let me know how I did.</span><button type="button" class="pxbtn go" data-rate>RATE IT</button><button type="button" class="pxbtn x" data-x aria-label="Dismiss">×</button>`;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('on'));
    const hide = () => { toast.classList.remove('on'); setTimeout(() => { toast.hidden = true; }, 250); };
    toast.querySelector('[data-rate]').onclick = () => { hide(); openRate(); };
    toast.querySelector('[data-x]').onclick = hide;
    setTimeout(hide, 12000);
  }

  function openHelp() {
    const w = CH.find((x) => x.kind === 'about');
    openPanel('HOW TO LOOK AROUND', `<ul>${w.howto.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      <p class="muted small">Keyboard: Tab moves between objects · Enter opens · ▲▼ flips channels · Esc goes back · M mutes.</p>
      <p class="muted small">The window, lights and sky follow your local time. The posters are my own designs, inspired by ${esc(C.films.map((f) => f.title).join(' and '))}.</p>`);
  }

  /* ------------------------------------------------------------------ keyboard-accessible hotspots */
  const hsWrap = $('#hotspots');
  Object.entries(L.boxes).forEach(([name, b]) => {
    const n = NAMES[name]; if (!n) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hs'; btn.setAttribute('aria-label', `${n[0]}: ${n[1]}`);
    if (name === 'plant') btn.dataset.plant = '1';
    placeAbs(btn, b);
    btn.addEventListener('click', () => { const r = btn.getBoundingClientRect(); remotePress(); activate(name, r.left + r.width / 2, r.top + r.height / 2); });
    hsWrap.appendChild(btn);
  });

  /* ------------------------------------------------------------------ HUD + mobile remote */
  const btnSound = $('#btnSound');
  const syncSoundBtn = () => { btnSound.textContent = Snd.on ? 'SND ON' : 'SND OFF'; btnSound.setAttribute('aria-pressed', String(Snd.on)); btnSound.setAttribute('aria-label', Snd.on ? 'Sound on' : 'Sound off'); };
  btnSound.addEventListener('click', () => { Snd.toggle(); syncSoundBtn(); });
  $('#btnQuick').addEventListener('click', () => { Snd.unlock(); openQuick(); });
  $('#btnHelp').addEventListener('click', () => { Snd.unlock(); openHelp(); });
  syncSoundBtn();
  $('#mremote').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    Snd.unlock(); remotePress();
    const a = b.dataset.act;
    if (a === 'prev' || a === 'next') { if (!S.tvModal) { closePanel(); S.view = 'chan'; openTvModal(); } chanStep(a === 'next' ? 1 : -1); }
    else if (a === 'tv') { closePanel(); if (S.tvModal) { if (S.view === 'guide') openChannel(S.chan); else goGuide(); } else openTvModal(); }
    else if (a === 'vhs') { if (S.tvModal) closeTvModal(); openVHS(); }
    else if (a === 'jacket') { if (S.tvModal) closeTvModal(); openJacket('edu'); }
    else if (a === 'phone') { if (S.tvModal) closeTvModal(); openPhone(); }
    else if (a === 'quick') { if (S.tvModal) closeTvModal(); openQuick(); }
  });

  document.addEventListener('keydown', (e) => {
    Snd.unlock();
    if (e.key === 'Escape') { if (S.panel) closePanel(); else if (S.tvModal) closeTvModal(); else if (S.zoom) zoomOut(); return; }
    if (S.panel) return;
    const inForm = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (inForm) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); if (!full()) zoomIn(); chanStep(1); remotePress(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); if (!full()) zoomIn(); chanStep(-1); remotePress(); }
    else if (e.key === 'Enter' && full() && S.view === 'guide' && !document.activeElement.closest('#screen')) { openChannel(S.chan); }
    else if (e.key === 'g' || e.key === 'G') { if (!full()) zoomIn(); goGuide(); }
    else if (e.key === 'm' || e.key === 'M') { Snd.toggle(); syncSoundBtn(); }
  });

  /* ------------------------------------------------------------------ main loop */
  function frame(t) {
    updatePan(t);
    if (!S.mobile && !S.zoom && !S.panel && S.mouse.inRoom && S.mouse.x >= 0) setHover(nativeAt(S.mouse.x, S.mouse.y).id, S.mouse.x, S.mouse.y);
    if (photo.classList.contains('on')) { placePhoto(); if ((S.mobile || !S.hover || ID2NAME[S.hover] !== 'whiskey') && t > S.photoUntil) photo.classList.remove('on'); }
    drawFx(t);
    moveRemote();
    if (!full() && S.view === 'guide' && S.booted && t - S.lastSurf > 2600 && !S.panel) {
      S.lastSurf = t; S.chan = (S.chan + 1) % CH.length; render();
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ boot */
  addEventListener('resize', layout);
  addEventListener('orientationchange', () => setTimeout(layout, 200));
  setInterval(() => { setMode(computeMode()); inner.querySelectorAll('.clock').forEach((el) => { el.textContent = timeStr(); }); }, 30000);
  document.addEventListener('pointerdown', () => Snd.unlock(), { once: true });

  setMode(computeMode());
  layout();
  render();
  preload.then(() => {
    app.classList.remove('loading');
    layout();
    powerFlash();
    S.booted = true; S.lastSurf = performance.now();
    if (!S.mobile && S.pan.maxX > 50) {
      const h = document.createElement('div');
      h.className = 'dragHint'; h.textContent = 'move your mouse to look around';
      h.style.top = (innerHeight - 64) + 'px';
      document.body.appendChild(h); setTimeout(() => h.remove(), 4200);
    }
    if (S.mobile) {
      const h = document.createElement('div');
      const roomy = viewport.scrollWidth - viewport.clientWidth > 60;
      h.className = 'dragHint'; h.textContent = roomy ? '← drag to look around · tap the sparkles →' : 'tap anything that sparkles';
      const vr = viewport.getBoundingClientRect();
      h.style.top = (vr.bottom - 48) + 'px';
      h.style.left = (vr.left + vr.width / 2) + 'px';
      document.body.appendChild(h);
      const gone = () => { h.remove(); removeEventListener('pointerdown', gone, true); };
      addEventListener('pointerdown', gone, true); setTimeout(gone, 5000);
    }
    requestAnimationFrame(frame);
  });
})();
