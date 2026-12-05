// Browser test harness. Load it with a script tag, then drive the game through window.h.
// It sends real key events and steps frames, so the game's own input and scene code runs.
(function () {
  const g = window.game;
  const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', z: 'z', x: 'x', space: ' ', tab: 'Tab', enter: 'Enter' };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const log = [];
  const note = (s) => { log.push(s); if (log.length > 80) log.shift(); };
  const ev = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key: KEYS[key] || key, bubbles: true }));
  const press = (key, frames = 2) => { ev('keydown', key); g.step(frames); ev('keyup', key); g.step(1); };
  const hold = (key, frames) => { ev('keydown', key); g.step(frames); ev('keyup', key); g.step(1); };
  const quick = () => !!g.s.flags.quick;
  const pos = () => (quick() ? [g.s.flags.ox, g.s.flags.oy] : [g.s.x, g.s.y]);

  const h = {
    log, press, hold, pos,
    /** Which option a choice takes. Replace to steer the story. */
    pick: () => 0,
    /** Play through everything that is not the field. Returns the mode it stopped in. */
    settle(max = 6000) {
      for (let n = 0; n < max; n++) {
        const m = g.mode;
        if (m === 'field') { g.step(1); if (g.mode === 'field') return 'field'; continue; }
        if (m === 'say' || m === 'hint' || m === 'card') { press('z', 1); continue; }
        if (m === 'choice') {
          const k = h.pick(g.G.info) || 0;
          for (let i = 0; i < k; i++) press('down', 1);
          note('choice: ' + g.G.info[k]);
          press('z', 1);
          continue;
        }
        if (m === 'list' && g.s.flags.ending) { press('z', 1); continue; }
        if (m === 'title' || m === 'typing' || m === 'leanout' || m === 'list' || m === 'bmenu' || m === 'btarget') return m;
        g.step(2);
      }
      return 'timeout:' + g.mode;
    },
    /** One step in a direction. Returns true if the position changed. */
    step(dir) {
      const [x0, y0] = pos();
      const y1 = g.s.year;
      if (quick()) hold(dir, 8); else { hold(dir, 14); g.step(12); }
      const m = h.settle();
      const [x, y] = pos();
      return { moved: x !== x0 || y !== y0, years: g.s.year - y1, mode: m };
    },
    wait() { const y1 = g.s.year; press('space', 2); g.step(12); const m = h.settle(); return { years: g.s.year - y1, mode: m }; },
    solid(x, y) {
      if (g.cell(x, y).solid) return true;
      if (quick() && x === g.s.x && y === g.s.y) return true;
      return g.actors().some((a) => a.x === x && a.y === y && a.solid);
    },
    /** Breadth-first path from the current position. `near` accepts stopping next to the target. */
    path(tx, ty, near) {
      const [sx, sy] = pos();
      const key = (x, y) => x + ',' + y;
      const prev = new Map([[key(sx, sy), null]]);
      const q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        const done = near ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty;
        if (done) { const out = []; let k = key(x, y); while (prev.get(k)) { const p = prev.get(k); out.unshift(p.d); k = p.k; } return out; }
        for (const d of Object.keys(DIRS)) {
          const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
          if (nx < -1 || ny < -1 || nx > 70 || ny > 70 || prev.has(key(nx, ny)) || h.solid(nx, ny)) continue;
          prev.set(key(nx, ny), { k: key(x, y), d });
          q.push([nx, ny]);
        }
      }
      return null;
    },
    /** Walk to a tile, waiting when the way is shut. Stops early if the chapter or map changes. */
    go(tx, ty, opts = {}) {
      const ch = g.s.ch, map = g.s.map;
      let waits = 0;
      for (let n = 0; n < (opts.max || 400); n++) {
        if (g.s.ch !== ch || g.s.map !== map) return 'changed';
        const [x, y] = pos();
        if (opts.near ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty) return 'there';
        const p = h.path(tx, ty, opts.near);
        if (!p || !p.length) { if (quick() || ++waits > (opts.waits || 60)) return 'no path'; h.wait(); continue; }
        const r = h.step(p[0]);
        if (r.mode !== 'field') return 'stopped:' + r.mode;
        if (!r.moved) { if (quick() || ++waits > (opts.waits || 60)) return 'stuck'; h.wait(); }
      }
      return 'too far';
    },
    talk(id) {
      const a = g.actors().find((x) => x.id === id);
      if (!a) return 'no actor ' + id;
      const r = h.go(a.x, a.y, { near: true });
      if (r !== 'there') return r;
      press('z', 2);
      return h.settle();
    },
    state() {
      const s = g.s;
      const [x, y] = pos();
      return { mode: g.mode, ch: s.ch, map: s.map, x, y, year: s.year, k: s.lee0 >= 0 ? 1 + Math.floor((s.year - s.lee0) / 25) : 0, lv: s.legend, mass: Math.round(s.mass * 100), name: s.name, slots: s.slots.join(','), worn: s.worn.join(','), party: [s.keeper && 'K', s.us && 'U', s.again && 'A', s.count && 'C'].filter(Boolean).join(''), off: s.offerings, fights: s.fights, losses: JSON.stringify(s.losses), err: g.errors.length };
    },
    /** Save the screen at 4x to shots/<name>.png through the dev server. */
    shot(name) {
      const src = document.getElementById('screen');
      const c = document.createElement('canvas');
      c.width = c.height = 640;
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(src, 0, 0, 640, 640);
      return new Promise((res) => c.toBlob((b) => fetch('/__shot?name=' + name, { method: 'POST', body: b }).then((r) => r.text()).then(res)));
    },
    /** Start a new game in the test save slot. */
    fresh(auto = 'competent') {
      g.setSaveSpace('test');
      try { localStorage.removeItem('erratic.v1.test'); } catch (e) { /* ignore */ }
      g.restart();
      g.G.auto = auto;
      g.step(3);
      press('z', 2);
      return h.settle();
    },
    checkpoint(name) { localStorage.setItem('erratic.cp.' + name, JSON.stringify(g.s)); return name; },
    restore(name, auto = 'competent') {
      const raw = localStorage.getItem('erratic.cp.' + name);
      if (!raw) return 'no checkpoint';
      g.setSaveSpace('test');
      localStorage.setItem('erratic.v1.test', raw);
      g.restart();
      g.G.auto = auto;
      g.step(3);
      press('z', 2);
      return h.settle();
    },
    clean() { for (const k of Object.keys(localStorage)) if (k.startsWith('erratic.cp.') || k === 'erratic.v1.test') localStorage.removeItem(k); },
  };
  /** Play whatever is on screen with random menu picks through real key presses, until the field is free again. */
  h.mash = (max = 40000, seed = 7) => {
    let a = seed;
    const rnd = (n) => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a % n; };
    const seen = {};
    for (let n = 0; n < max; n++) {
      const m = g.mode;
      seen[m] = (seen[m] || 0) + 1;
      if (m === 'field') { g.step(1); if (g.mode === 'field') return 'field ' + JSON.stringify(seen); continue; }
      if (m === 'say' || m === 'hint' || m === 'card' || m === 'choice') { press('z', 1); continue; }
      if (m === 'bmenu') { const k = rnd(Math.max(1, g.G.info.length)); for (let i = 0; i < k; i++) press('down', 1); press(rnd(9) === 0 ? 'x' : 'z', 1); continue; }
      if (m === 'btarget') { const k = rnd(4); for (let i = 0; i < k; i++) press('down', 1); press(rnd(7) === 0 ? 'x' : 'z', 1); continue; }
      if (m === 'title' || m === 'typing' || m === 'list' || m === 'leanout') return m + ' ' + JSON.stringify(seen);
      g.step(2);
    }
    return 'timeout:' + g.mode + ' ' + JSON.stringify(seen);
  };

  // The regression route: one function per chapter. Each returns what happened and saves a checkpoint named c<n>.
  const rx = (y) => 8 + [0, 0, 1, 1, 1, 0, 0, -1][y % 8];
  const done = (n, out) => { h.checkpoint('c' + n); out.push(JSON.stringify(h.state())); return out.join(' | '); };
  h.route = {
    1() {
      const o = [h.fresh('competent')];
      o.push('step ' + h.step('up').mode);
      let n = 0;
      while (!g.s.keeper && n++ < 6) h.wait();
      o.push('keeper ' + g.s.keeper);
      for (const [x, y] of [[9, 24], [9, 20], [10, 9], [10, 8], [10, 1]]) o.push(`${x},${y} ${h.go(x, y, { max: 90 })}`);
      return done(1, o);
    },
    2() {
      const o = [];
      h.pick = () => 0;
      o.push('council ' + h.go(20, 20, { max: 80 }), 'seated ' + h.talk('seated'), 'bank ' + h.go(9, 10, { max: 80 }));
      for (let i = 0; i < 7; i++) h.wait();
      o.push('bridge ' + !!g.s.flags.bridge, 'cross ' + h.go(g.s.flags.bank_x, 5, { max: 20 }), 'exit ' + h.go(14, 1, { max: 40 }));
      return done(2, o);
    },
    3() {
      const o = [];
      for (const id of ['weigh', 'way', 'h3', 'brace', 'thole']) o.push(id + ' ' + h.talk(id));
      o.push('lash ' + h.go(19, 9, { max: 60 }));
      hold('up', 500);
      o.push('after ' + h.settle());
      return done(3, o);
    },
    4() {
      const o = [];
      for (const y of [40, 34, 29, 24]) o.push(y + ' ' + h.go(rx(y), y, { max: 70 }));
      o.push('gate ' + h.go(8, 15, { max: 70 }), 'bump ' + h.step('up').moved);
      let n = 0;
      while (!g.s.flags.gate_open && n++ < 14) h.wait();
      o.push('open ' + !!g.s.flags.gate_open + ' after ' + n, 'city ' + h.go(rx(12), 12, { max: 30 }), 'socket ' + h.go(9, 3, { max: 40 }), 'wait ' + h.wait().mode);
      return done(4, o);
    },
    5() {
      const o = [];
      let n = 0;
      while ((g.s.flags.sit || 0) < 19 && n++ < 25) h.wait();
      o.push('sat ' + g.s.flags.sit, 'stand ' + h.step('down').mode);
      return done(5, o);
    },
    6(ending = 0) {
      const o = [];
      for (const y of [12, 18, 24, 29, 31, 36, 39, 45, 52, 55]) o.push(y + ' ' + h.go(rx(y), y, { max: 80 }));
      h.pick = (opts) => (opts.indexOf('DOOR.') >= 0 ? ending : 0);
      o.push('girl ' + h.talk('girl'), 'lee ' + h.talk('lee'));
      return done(6, o);
    },
  };
  window.h = h;
})();
