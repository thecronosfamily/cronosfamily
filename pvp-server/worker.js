var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod2) => function __require() {
  try {
    return mod2 || (0, cb[__getOwnPropNames(cb)[0]])((mod2 = { exports: {} }).exports, mod2), mod2.exports;
  } catch (e) {
    throw mod2 = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod2, isNodeMode, target) => (target = mod2 != null ? __create(__getProtoOf(mod2)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod2 || !mod2.__esModule ? __defProp(target, "default", { value: mod2, enumerable: true }) : target,
  mod2
));

// src/engine.cjs
var require_engine = __commonJS({
  "src/engine.cjs"(exports, module) {
    (function(root, make) {
      const E2 = make();
      if (typeof module === "object" && module.exports) module.exports = E2;
      else root.LHKEngine = E2;
    })(typeof self !== "undefined" ? self : exports, function() {
      "use strict";
      const B = {
        lion: 1,
        // whoever leads a pack adds this to the highest die: the Lion, or a free king on his own throne
        home: 4,
        // lands of every player at the start
        start: [5, 3],
        // warriors on the home throne, on the other home lands
        free: [1, 3],
        // guard of free lands
        shield: { 2: 5, 3: 5, 4: 5 },
        // the heart shields every home throne until the owner's turn after this round
        guard: 6,
        // guard of a free king, unless the table of fair starts says something else
        base: 3,
        land: 4,
        throne: 1,
        // warriors per turn: base + 1 per so many lands + per throne
        marches: 1,
        // so many times a turn warriors may march through the own lands
        armor: 3,
        // so many losses the diamond of Adamantis takes
        rest: 3,
        // a king who was called is back on your third turn after it
        restFull: 2,
        // the same with his whole kingdom in your hands
        stir: 3,
        // first round in which a free king uses his power himself
        need: { 2: 7, 3: 6, 4: 5 },
        // thrones that make the heart whole
        pull: 8,
        step: 3,
        least: 4,
        // Sudden Death: from this round on, every three rounds, one throne less is enough, but never fewer than four
        fade: { from: 8, by: 2, still: 11 },
        // the longer the heart is broken, the weaker the free kings: so many guards leave them every round, later they no longer strike
        oath: 2,
        // guards who join you when you win the throne of a free king
        late: { 2: [0, 3], 3: [1, 3, 6], 4: [2, 1, 2, 4] }
        // extra warriors on the first turn for later seats
      };
      const RARITY = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 3 };
      const TATTOOS = {
        none: { start: 1 },
        // +1 warrior on the first turn
        crofam: { every: 3, plus: 1 },
        // every 3rd turn more warriors
        crobinhood: { reroll: 1 },
        // first roll of the turn: the lowest die is rolled again, the better one counts
        wolfswap: { again: 1 },
        // the first other pack that wins may go on too, just like the pack of the Lion
        bark: { every: 3, plus: 1 },
        // every 3rd turn: +1 on the first conquest
        caw: { scout: 1 },
        // first roll of the turn: the defender has one die less
        obsidian: { every: 3, wall: 1 },
        // every 3rd round: the first loss in defence does not count
        loaded: { cannon: 1, min: 3 },
        // first attack of the turn on 3 or more: the defender loses 1 before the roll
        croots: { every: 2, plus: 1 },
        // every 2nd turn: +1 on the weakest border land
        crobone: { every: 3, back: 1 },
        // every 3rd turn: the first fallen attacker returns
        kult: { every: 3, again: 1 },
        // every 3rd turn: if all own dice lose, they are rolled again once
        ultcat: { every: 3, escape: 1 },
        // every 3rd round: one escapes when a land falls
        ultdeg: { rage: 1 },
        // first roll of the turn: one die more, the best ones count
        ulti: { every: 2, ties: 1 },
        // every 2nd turn, first roll: the attacker wins ties
        ulton: { shield: 1 },
        // once a round: +1 on the highest die in defence
        mery: { every: 2, fear: 1 }
        // every 2nd round, once: the attacker has one die less
      };
      const KINGS = {
        nyxar: { k: "dark", t: "gate" },
        // a gate from one own land to any land on the map: attack through it this turn
        zeravex: { k: "blocked", t: "foe" },
        // 2 warriors, then 1 in up to two neighbours of the same owner
        auron: { k: "polar", t: "own" },
        // land cannot be attacked until your next turn
        sylvarion: { k: "aurora", t: "own" },
        // +1 on the land and every own neighbour
        adamantis: { k: "diamond", t: "none" },
        // the next losses of this turn in attack do not count
        aurelius: { k: "golden", t: "own" },
        // +4 on one land
        ignarok: { k: "molten", t: "foe" },
        // burns half of a pack
        maremor: { k: "lagoon", t: "move" },
        // carries warriors to any own land
        amorin: { k: "wonder", t: "charm" },
        // a neighbouring land with up to 3 warriors joins you
        glacior: { k: "iceland", t: "rival" }
        // pack cannot attack or march on the next turn of its owner
      };
      const STARTS = {
        2: "H5646867H8 6666HH6666 9H99747H44 H8H5456668 766H7676H6 H56566H766 5H79H48474 6666H666H7 677556H5H7 5H6665H766 999H44H498 66H676H765 4H448449H9 H768844H66 59444HH449 99H4444H49".split(" "),
        3: "6H6H765H66 4H66HH9447 H559HH4458 49HH4H9949 H9H4679H44 4H984HH947 H999H49H44 H6999HH494 9H4H5H4594 H99HH64444 4HH4849H64 4H47H944H8 H49H84H846 9HH94459H4".split(" "),
        4: "H6H87H69H6 5HH55H75H5 496HHH9H45 H87H7H4H99 H4H9546HH4 4HH9484HH8 49HH95H9H5 49HHH594H4 H9H499H6H9".split(" ")
      };
      const GOLD = 4, CHARM = 3;
      let M = null, SEAT = {}, KOF = {}, SEATS = [];
      function setMap(m) {
        M = m;
        SEAT = {};
        KOF = {};
        SEATS = [];
        for (const w in KINGS) KOF[KINGS[w].k] = w;
        m.T.forEach((t, i) => {
          if (t.seat) {
            SEATS.push(i);
            SEAT[KOF[t.k]] = i;
          }
        });
      }
      const kingAt = (t) => M.T[t].seat ? KOF[M.T[t].k] : "";
      const int2 = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
      function shuffle(a, r) {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      }
      const owned = (st, p) => {
        const o = [];
        for (let i = 0; i < st.owner.length; i++) if (st.owner[i] === p) o.push(i);
        return o;
      };
      const thrones = (st, p) => SEATS.reduce((a, t) => a + (st.owner[t] === p ? 1 : 0), 0);
      const full = (st, p, k) => M.K[k].terr.every((t) => st.owner[t] === p);
      const kingdoms = (st, p) => Object.keys(M.K).filter((k) => full(st, p, k));
      const isBorder = (st, t) => M.T[t].nb.some((x) => st.owner[x] !== st.owner[t]);
      const armies = (st, p) => st.n.reduce((a, v, i) => a + (st.owner[i] === p ? v : 0), 0);
      const on = (pl) => pl.turns % (TATTOOS[pl.tat].every || 1) === 0;
      const shieldFor = (P) => B.shield[P] || 0;
      const MODES = ["sudden", "normal"];
      const needAt = (P, r, mode) => mode === "normal" || r < B.pull ? B.need[P] : Math.max(B.least, B.need[P] - 1 - Math.floor((r - B.pull) / B.step));
      const pulls = (P, mode) => {
        const o = [];
        for (let r = 2; r < 60; r++) {
          const n = needAt(P, r, mode);
          if (n < needAt(P, r - 1, mode)) o.push([r, n]);
        }
        return o;
      };
      function homeOf(s, taken) {
        const out = [s], k = M.T[s].k;
        let ring = [s];
        while (out.length < B.home && ring.length) {
          const nx = [];
          for (const a of ring) for (const b of M.T[a].nb) if (!out.includes(b) && !nx.includes(b) && !M.T[b].seat && !(taken && taken.has(b))) nx.push(b);
          nx.sort((a, b) => (M.T[b].k === k) - (M.T[a].k === k));
          for (const b of nx) if (out.length < B.home) out.push(b);
          ring = nx;
        }
        return out;
      }
      function dist(a, b) {
        if (a === b) return 0;
        const s = /* @__PURE__ */ new Set([a]);
        let r = [a], d = 0;
        while (r.length) {
          d++;
          const n = [];
          for (const x of r) for (const y of M.T[x].nb) if (!s.has(y)) {
            if (y === b) return d;
            s.add(y);
            n.push(y);
          }
          r = n;
        }
        return 99;
      }
      function homes(P, rng, want) {
        const f = (want || []).filter((x) => x !== void 0 && x !== null), W = Object.keys(KINGS), at = (s2, t) => s2[W.indexOf(kingAt(t))], l = STARTS[P].filter((s2) => f.every((t) => at(s2, t) === "H")), s = l[Math.floor(rng() * l.length)];
        const rest = shuffle(SEATS.filter((t) => !f.includes(t) && (s ? at(s, t) === "H" : M.T[t].k !== "iceland")), rng), guard = {};
        if (s) {
          for (const t of SEATS) if (at(s, t) !== "H") guard[t] = +at(s, t);
        }
        return { home: f.concat(rest).slice(0, P), guard };
      }
      function create(players, rng, opt) {
        rng = rng || Math.random;
        opt = opt || {};
        const P = players.length, N2 = M.T.length;
        const st = {
          v: 4,
          mode: opt.mode === "normal" ? "normal" : "sudden",
          owner: Array(N2).fill(-1),
          n: Array(N2).fill(0),
          done: Array(N2).fill(0),
          ice: Array(N2).fill(0),
          dome: Array(N2).fill(0),
          players: players.map((p) => ({ name: p.name, ai: p.ai || null, king: p.king || null, tat: TATTOOS[p.tat] ? p.tat : "none", rar: p.rar in RARITY ? p.rar : "common", alive: true, turns: 0, lost: 0, won: 0, home: -1 })),
          lion: Array(P).fill(-1),
          arm: Array(P).fill(0),
          marches: 0,
          mv: null,
          gate: null,
          once: players.map(() => ({})),
          rest: {},
          called: 0,
          put: [],
          cur: 0,
          phase: "muster",
          pool: 0,
          round: 1,
          next: "",
          winner: -1,
          win: null,
          need: B.need[P]
        };
        const { home: h, guard } = homes(P, rng, opt.homes), taken = new Set(h);
        h.forEach((s, p) => {
          st.players[p].home = s;
        });
        h.forEach((s, p) => {
          homeOf(s, taken).forEach((t, i) => {
            taken.add(t);
            st.owner[t] = p;
            st.n[t] = B.start[i ? 1 : 0];
          });
          st.lion[p] = s;
          if (shieldFor(P) > 0) st.dome[s] = 1;
        });
        for (let i = 0; i < N2; i++) if (st.owner[i] < 0) st.n[i] = M.T[i].seat ? guard[i] || B.guard : B.free[0] + Math.floor(rng() * (B.free[1] - B.free[0] + 1));
        st.bonus = [];
        for (let p = 0; p < P; p++) {
          const o = owned(st, p);
          for (let i = 0; i < RARITY[st.players[p].rar]; i++) {
            const t = o[i % o.length];
            st.n[t]++;
            st.bonus.push([p, t]);
          }
        }
        for (const w in KINGS) st.rest[w] = 0;
        st.need = needAt(P, 1, st.mode);
        begin(st);
        return st;
      }
      function income(st, p) {
        const pl = st.players[p], ab = TATTOOS[pl.tat], land = Math.floor(owned(st, p).length / B.land), thr = thrones(st, p) * B.throne, first = pl.turns === 0 ? B.late[st.players.length][p] + (ab.start || 0) : 0;
        const tat = pl.tat === "crofam" && (pl.turns + 1) % ab.every === 0 ? ab.plus : 0;
        const base = B.base - (pl.ai && LEVEL[pl.ai] && LEVEL[pl.ai].less || 0);
        return { base, land, thrones: thr, tattoo: tat, first, total: base + land + thr + tat + first };
      }
      function begin(st) {
        const p = st.cur, pl = st.players[p], ev = [];
        if (st.winner < 0 && pl.turns > 0 && thrones(st, p) >= st.need) {
          st.winner = p;
          st.win = "heart";
          return ev;
        }
        st.pool = income(st, p).total;
        pl.turns++;
        st.phase = "muster";
        st.once[p] = {};
        st.arm[p] = 0;
        st.called = 0;
        st.marches = B.marches;
        st.mv = null;
        st.gate = null;
        st.put = [];
        for (let i = 0; i < st.owner.length; i++) if (st.owner[i] === p) {
          st.done[i] = 0;
          st.dome[i] = i === pl.home && st.round <= shieldFor(st.players.length) ? 1 : 0;
        }
        for (const w in KINGS) if (st.owner[SEAT[w]] === p && st.rest[w] > 0) st.rest[w]--;
        if (pl.tat === "croots" && on(pl)) {
          const b = owned(st, p).filter((t) => isBorder(st, t)).sort((a, c) => st.n[a] - st.n[c]);
          if (b.length) {
            st.n[b[0]] += TATTOOS.croots.plus;
            ev.push({ t: "croots", at: b[0] });
          }
        }
        return ev;
      }
      const BIG = 70, ROLL = {}, TAB = {};
      function rolls(na, nd, ba, bd) {
        const key = na + "/" + nd + "/" + ba + "/" + bd;
        if (ROLL[key]) return ROLL[key];
        const top = (n) => {
          const o = {}, x = Array(n).fill(1);
          for (; ; ) {
            let a = 0, b = 0;
            for (const v of x) if (v > a) {
              b = a;
              a = v;
            } else if (v > b) b = v;
            const k = a * 10 + b;
            o[k] = (o[k] || 0) + 1;
            let i = 0;
            while (i < n && x[i] === 6) x[i++] = 1;
            if (i === n) return Object.keys(o).map((k2) => [k2 / 10 | 0, k2 % 10, o[k2]]);
            x[i]++;
          }
        }, c = [0, 0, 0], m = Math.min(na, nd), A = top(na), D = top(nd);
        let all = 0;
        for (const [a, b, p] of A) for (const [d, e, q] of D) {
          const la = (a + ba <= d + bd ? 1 : 0) + (m > 1 && b <= e ? 1 : 0);
          c[la] += p * q;
          all += p * q;
        }
        return ROLL[key] = c.map((v, la) => [v / all, la, m - la]).filter((x) => x[0] > 0);
      }
      function table(ba, bd) {
        const key = ba + "/" + bd;
        if (TAB[key]) return TAB[key];
        const T = [];
        for (let a = 0; a <= BIG; a++) {
          T.push([]);
          for (let d = 0; d <= BIG; d++) {
            if (!d) {
              T[a].push([1, a, 0]);
              continue;
            }
            if (!a) {
              T[a].push([0, 0, d]);
              continue;
            }
            const o = [0, 0, 0];
            for (const [p, la, ld] of rolls(Math.min(3, a), Math.min(2, d), ba, bd)) {
              const r = T[a - la][d - ld];
              for (let i = 0; i < 3; i++) o[i] += p * r[i];
            }
            T[a].push(o);
          }
        }
        return TAB[key] = T;
      }
      function odds(a, d, ba, bd) {
        a = Math.max(0, a);
        const k = Math.max(1, a / BIG, d / BIG), o = table(ba ? 1 : 0, bd ? 1 : 0)[Math.min(BIG, Math.round(a / k))][Math.min(BIG, Math.max(d > 0 ? 1 : 0, Math.round(d / k)))];
        return { c: o[0], left: o[0] > 1e-9 ? Math.max(1, o[1] / o[0] * k) : 0, rest: o[0] < 1 - 1e-9 ? o[2] / (1 - o[0]) * k : 0 };
      }
      const leads = (st, t) => {
        const q = st.owner[t];
        return q < 0 ? !!kingAt(t) : st.lion[q] === t;
      };
      function forecast(st, f, t, k) {
        const p = st.owner[f], a = st.n[f] - (k || 1), ba = st.lion[p] === f, bd = leads(st, t), o = odds(a + (st.arm[p] || 0) * 0.9, st.n[t], ba, bd);
        return { c: o.c, left: Math.min(a, o.left), rest: o.rest, a: st.n[f], d: st.n[t], na: Math.min(3, st.n[f] - 1), nd: Math.min(2, st.n[t]), ba: ba ? B.lion : 0, bd: bd ? B.lion : 0 };
      }
      const near = (st, f, t) => M.T[f].nb.includes(t) || !!st.gate && st.gate[0] === f && st.gate[1] === t;
      const canMove = (st, f) => st.owner[f] === st.cur && !st.ice[f] && st.n[f] > 1;
      const canAct = (st, f) => canMove(st, f) && !st.done[f];
      const canAttack = (st, f, t) => canAct(st, f) && st.owner[t] !== st.cur && !st.dome[t] && near(st, f, t);
      function reach(st, f) {
        const p = st.owner[f], from = { [f]: -1 }, q = [f];
        while (q.length) {
          const x = q.shift();
          for (const y of M.T[x].nb) if (st.owner[y] === p && !(y in from)) {
            from[y] = x;
            q.push(y);
          }
        }
        return from;
      }
      function way(st, f, t) {
        const r = reach(st, f);
        if (!(t in r) || f === t) return null;
        const o = [t];
        while (o[0] !== f) o.unshift(r[o[0]]);
        return o;
      }
      const canMarch = (st, f, t) => canMove(st, f) && st.marches > 0 && f !== t && st.owner[t] === st.cur && t in reach(st, f);
      function roll(st, f, t, rng) {
        const p = st.cur, q = st.owner[t], A = st.players[p], D = q < 0 ? null : st.players[q], oa = st.once[p], od = D ? st.once[q] : {}, first = !oa.fought, die = () => 1 + Math.floor(rng() * 6), cast = (k) => Array.from({ length: k }, die).sort((x, y) => y - x), r = { fx: [] };
        oa.fought = 1;
        if (A.tat === "loaded" && first && st.n[t] >= TATTOOS.loaded.min) {
          st.n[t] -= TATTOOS.loaded.cannon;
          if (D) D.lost += TATTOOS.loaded.cannon;
          r.pre = TATTOOS.loaded.cannon;
          r.fx.push("loaded");
        }
        let na = Math.min(3, st.n[f] - 1), nd = Math.min(2, st.n[t]);
        if (D && D.tat === "mery" && on(D) && !od.used && na > 1) {
          na--;
          od.used = 1;
          r.fx.push("mery");
        }
        if (A.tat === "caw" && first && nd > 1) {
          nd--;
          r.fx.push("caw");
        }
        r.a = cast(na);
        r.d = cast(nd);
        r.ba = st.lion[p] === f ? B.lion : 0;
        r.bd = leads(st, t) ? B.lion : 0;
        if (A.tat === "ultdeg" && first) {
          const x = cast(na + 1);
          r.drop = x.pop();
          r.a = x;
          r.fx.push("ultdeg");
        }
        if (A.tat === "crobinhood" && first) {
          const o = r.a.pop(), n = die();
          r.re = [o, n];
          r.a.push(Math.max(o, n));
          r.a.sort((x, y) => y - x);
          r.fx.push("crobinhood");
        }
        if (D && D.tat === "ulton" && !od.used) {
          r.bd += TATTOOS.ulton.shield;
          od.used = 1;
          r.fx.push("ulton");
        }
        const tie = A.tat === "ulti" && on(A) && first, m = Math.min(na, nd), see = () => {
          r.w = [];
          for (let i = 0; i < m; i++) {
            const x = r.a[i] + (i ? 0 : r.ba), y = r.d[i] + (i ? 0 : r.bd);
            r.w.push(x > y || tie && x === y);
          }
        };
        see();
        if (tie && r.w.some((w, i) => w && r.a[i] + (i ? 0 : r.ba) === r.d[i] + (i ? 0 : r.bd))) r.fx.push("ulti");
        if (A.tat === "kult" && on(A) && !oa.again && !r.w.includes(true)) {
          r.old = r.a;
          r.a = cast(na);
          see();
          oa.again = 1;
          r.fx.push("kult");
        }
        let la = r.w.filter((x) => !x).length, ld = m - la;
        if (ld && D && D.tat === "obsidian" && on(D) && !od.used) {
          ld--;
          od.used = 1;
          r.fx.push("obsidian");
        }
        if (la && st.arm[p]) {
          const x = Math.min(la, st.arm[p]);
          la -= x;
          st.arm[p] -= x;
          r.fx.push("armor");
        }
        if (la && A.tat === "crobone" && on(A) && !oa.bone) {
          la--;
          oa.bone = 1;
          r.fx.push("crobone");
        }
        st.n[f] -= la;
        st.n[t] -= ld;
        A.lost += la;
        if (D) D.lost += ld;
        r.la = la;
        r.ld = ld;
        r.n = [st.n[f], st.n[t]];
        return r;
      }
      function fight(st, f, t, m, rng) {
        const p = st.cur, q = st.owner[t], A = st.players[p], D = q < 0 ? null : st.players[q], od = D ? st.once[q] : {}, oa = st.once[p], lead = st.lion[p] === f, e = { k: "go", p, q, f, t, n0: st.n[f], was: st.n[t], lead, far: !M.T[f].nb.includes(t), king: q < 0 ? kingAt(t) : "", rolls: [], win: false }, stop = Math.max(1, int2(m.min, 1, 999) ? m.min : 1);
        do
          e.rolls.push(roll(st, f, t, rng));
        while (m.all === true && st.n[t] > 0 && st.n[f] > stop);
        e.al = e.n0 - st.n[f];
        e.dl = e.was - Math.max(0, st.n[t]);
        if (st.n[t] > 0) return e;
        e.win = true;
        const last = e.rolls[e.rolls.length - 1];
        if (D && D.tat === "ultcat" && on(D) && !od.cat) {
          const nb = M.T[t].nb.filter((z) => st.owner[z] === q).sort((x, y) => st.n[x] - st.n[y]);
          if (nb.length) {
            st.n[nb[0]]++;
            od.cat = 1;
            last.fx.push("ultcat");
            e.esc = nb[0];
          }
        }
        e.in = Math.max(1, Math.min(st.n[f] - 1, last.a.length));
        st.owner[t] = p;
        st.n[f] -= e.in;
        st.n[t] = e.in;
        st.ice[t] = 0;
        st.dome[t] = 0;
        st.done[f] = 1;
        const wolf = !lead && A.tat === "wolfswap" && !oa.wolf;
        if (wolf) {
          oa.wolf = 1;
          last.fx.push("wolfswap");
        }
        st.done[t] = lead || wolf ? 0 : 1;
        A.won++;
        if (A.tat === "bark" && on(A) && !oa.bark) {
          oa.bark = 1;
          st.n[t] += TATTOOS.bark.plus;
          last.fx.push("bark");
          e.plus = TATTOOS.bark.plus;
        }
        if (lead) st.lion[p] = t;
        const w = kingAt(t);
        if (w) {
          st.rest[w] = 1;
          e.crown = w;
          if (q < 0) {
            st.n[t] += B.oath;
            e.oath = B.oath;
          }
          if (st.next === w) st.next = "";
        }
        if (D) {
          if (st.lion[q] === t) {
            st.lion[q] = flee(st, q, t);
            e.flee = st.lion[q];
          }
          if (!owned(st, q).length) {
            D.alive = false;
            st.lion[q] = -1;
            e.out = q;
            if (st.players.filter((z) => z.alive).length === 1) {
              st.winner = p;
              st.win = "all";
            }
          }
        }
        if (st.n[f] > 1 && st.winner < 0) {
          st.mv = [f, t, st.n[f] - 1];
          e.more = st.n[f] - 1;
        }
        return e;
      }
      function flee(st, q, t) {
        const own = owned(st, q);
        if (!own.length) return -1;
        const s = own.filter((x) => M.T[x].seat), l = s.length ? s : own;
        return l.map((x) => [dist(t, x), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
      }
      const ready = (st, p, w) => st.owner[SEAT[w]] === p && !(st.rest[w] > 0) && !st.ice[SEAT[w]];
      function targets(st, p, w, f) {
        const all = st.owner.map((_, i) => i), mine = owned(st, p);
        switch (KINGS[w].t) {
          case "own":
            return w === "auron" ? mine.filter((t) => !st.dome[t]) : mine;
          case "foe":
            return all.filter((t) => st.owner[t] !== p && !st.dome[t] && st.n[t] > 1);
          case "rival":
            return all.filter((t) => st.owner[t] !== p && st.owner[t] >= 0 && !st.ice[t]);
          case "charm":
            return all.filter((t) => st.owner[t] !== p && !M.T[t].seat && !st.dome[t] && st.n[t] <= CHARM && !(st.owner[t] >= 0 && st.lion[st.owner[t]] === t) && M.T[t].nb.some((x) => st.owner[x] === p));
          case "gate":
            return f === void 0 ? mine.filter((t) => canAct(st, t)) : all.filter((t) => st.owner[t] !== p && !st.dome[t] && !M.T[f].nb.includes(t));
          case "move":
            return f === void 0 ? mine.filter((t) => st.n[t] > 1 && !st.ice[t]) : mine.filter((t) => t !== f);
        }
        return [];
      }
      function call2(st, m, rng) {
        const p = st.cur, w = m.who;
        if (typeof w !== "string" || !Object.keys(KINGS).includes(w) || st.called || !ready(st, p, w)) return null;
        const K = KINGS[w], e = { k: "king", p, who: w, hit: [] };
        if (K.t === "gate" || K.t === "move") {
          if (!targets(st, p, w).includes(m.f) || !targets(st, p, w, m.f).includes(m.t) || K.t === "move" && !int2(m.n, 1, st.n[m.f] - 1)) return null;
        } else if (K.t !== "none" && !targets(st, p, w).includes(m.t)) return null;
        const t = m.t, ch = (x, v) => {
          st.n[x] += v;
          e.hit.push([x, v]);
        };
        if (w === "nyxar") {
          st.gate = [m.f, t];
          e.f = m.f;
          e.t = t;
        } else if (w === "maremor") {
          st.n[m.f] -= m.n;
          st.n[t] += m.n;
          st.done[t] = 0;
          e.f = m.f;
          e.t = t;
          e.n = m.n;
          if (st.lion[p] === m.f) {
            st.lion[p] = t;
            e.lead = true;
          }
        } else if (w === "adamantis") st.arm[p] = B.armor;
        else {
          e.t = t;
          strike(st, w, t, p, ch, e);
        }
        st.called = 1;
        st.rest[w] = full(st, p, K.k) ? B.restFull : B.rest;
        return e;
      }
      function strike(st, w, t, p, ch, e) {
        if (w === "zeravex") {
          const q = st.owner[t];
          ch(t, -Math.min(2, st.n[t] - 1));
          M.T[t].nb.filter((x) => st.owner[x] === q && st.n[x] > 1 && !st.dome[x]).sort((a, b) => st.n[b] - st.n[a]).slice(0, 2).forEach((x) => ch(x, -1));
        } else if (w === "ignarok") ch(t, -Math.floor(st.n[t] / 2));
        else if (w === "auron") st.dome[t] = 1;
        else if (w === "sylvarion") [t, ...M.T[t].nb.filter((x) => st.owner[x] === p)].forEach((x) => ch(x, 1));
        else if (w === "aurelius") ch(t, GOLD);
        else if (w === "glacior") st.ice[t] = 1;
        else if (w === "amorin") {
          e.q = st.owner[t];
          st.owner[t] = p;
          st.ice[t] = 0;
          st.done[t] = 1;
          if (e.q >= 0 && !owned(st, e.q).length) {
            st.players[e.q].alive = false;
            st.lion[e.q] = -1;
            e.out = e.q;
          }
        }
      }
      function strongest(st) {
        return st.players.map((p, i) => [i, p.alive ? thrones(st, i) : -1, owned(st, i).length, armies(st, i)]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3])[0][0];
      }
      function stir(st, rng) {
        const free = () => SEATS.filter((s) => st.owner[s] < 0).map(kingAt), ev = [];
        SEATS.forEach((s) => {
          if (st.owner[s] < 0) st.dome[s] = 0;
        });
        if (st.round >= B.fade.from) {
          const hit = [];
          SEATS.forEach((s) => {
            const v = st.owner[s] < 0 ? Math.min(B.fade.by, st.n[s] - 1) : 0;
            if (v > 0) {
              st.n[s] -= v;
              hit.push([s, -v]);
            }
          });
          if (hit.length) ev.push({ t: "fade", hit });
        }
        const w = st.next;
        if (w && st.owner[SEAT[w]] < 0 && st.round >= B.stir && st.round < B.fade.still) {
          const p = strongest(st), s = SEAT[w], own = owned(st, p).filter((t) => !st.dome[t]), big = own.slice().sort((a, b) => st.n[b] - st.n[a]), e = { t: "stir", who: w, p, hit: [] }, ch = (x, v) => {
            st.n[x] += v;
            e.hit.push([x, v]);
          };
          if (w === "ignarok") {
            if (big.length && st.n[big[0]] > 1) {
              e.at = big[0];
              ch(big[0], -Math.min(3, Math.floor(st.n[big[0]] / 2)));
            }
          } else if (w === "zeravex") {
            big.filter((t) => st.n[t] > 1).slice(0, 3).forEach((t) => ch(t, -1));
            e.at = e.hit.length ? e.hit[0][0] : s;
          } else if (w === "glacior") {
            if (big.length) {
              e.at = big[0];
              st.ice[big[0]] = 1;
            }
          } else if (w === "nyxar") {
            if (big.length && st.n[big[0]] > 2) {
              e.at = big[0];
              ch(big[0], -2);
              ch(s, 2);
            }
          } else if (w === "maremor") {
            const c = own.filter((t) => M.T[t].k === "lagoon" || M.T[t].nb.some((x) => M.T[x].k === "lagoon")).concat(big).filter((t, i, l2) => st.n[t] > 1 && l2.indexOf(t) === i).slice(0, 2);
            c.forEach((t) => ch(t, -1));
            e.at = c.length ? c[0] : s;
          } else if (w === "amorin") {
            const c = own.filter((t) => !M.T[t].seat && st.lion[p] !== t && st.n[t] <= CHARM && own.length > 3).map((t) => [dist(s, t), t]).sort((a, b) => a[0] - b[0]);
            if (c.length) {
              const t = c[0][1];
              st.owner[t] = -1;
              st.ice[t] = 0;
              e.at = t;
            }
          } else if (w === "auron") {
            st.dome[s] = 1;
            e.at = s;
          } else if (w === "sylvarion") {
            [s, ...M.T[s].nb.filter((x) => st.owner[x] < 0)].forEach((x) => ch(x, 1));
            e.at = s;
          } else {
            ch(s, w === "aurelius" ? 3 : 2);
            e.at = s;
          }
          if (e.at !== void 0) ev.push(e);
        }
        const f = free().filter((x) => x !== w), l = f.length ? f : free();
        st.next = l.length && st.round >= B.stir - 1 && st.round < B.fade.still - 1 ? l[Math.floor(rng() * l.length)] : "";
        return ev;
      }
      function act(st, m, rng) {
        rng = rng || Math.random;
        if (!m || st.winner >= 0) return null;
        const p = st.cur, N2 = st.owner.length, T = (x) => int2(x, 0, N2 - 1);
        if (m.a === "put") {
          if (!T(m.t) || st.phase !== "muster" || st.owner[m.t] !== p || !st.pool) return null;
          const n = int2(m.n, 1, 999) ? Math.min(m.n, st.pool) : 1;
          st.n[m.t] += n;
          st.pool -= n;
          st.put.push([m.t, n]);
          if (!st.pool) st.phase = "act";
          return { k: "put", p, t: m.t, n };
        }
        if (m.a === "undo") {
          if (!st.put.length) return null;
          const [t, n] = st.put.pop();
          st.n[t] -= n;
          st.pool += n;
          st.phase = "muster";
          return { k: "undo", p, t, n };
        }
        if (m.a === "mv") {
          if (!st.mv || !int2(m.n, 0, st.mv[2])) return null;
          const [f, t] = st.mv;
          st.mv = null;
          st.n[f] -= m.n;
          st.n[t] += m.n;
          return { k: "mv", p, f, t, n: m.n };
        }
        if (m.a === "king") {
          const e = call2(st, m, rng);
          if (e) {
            st.put = [];
            st.mv = null;
          }
          return e;
        }
        if (m.a === "go") {
          if (!T(m.f) || !T(m.t) || st.phase !== "act" || !canAttack(st, m.f, m.t)) return null;
          st.put = [];
          st.mv = null;
          return fight(st, m.f, m.t, m, rng);
        }
        if (m.a === "march") {
          if (!T(m.f) || !T(m.t) || st.phase !== "act" || !int2(m.n, 1, st.n[m.f] - 1) || !canMarch(st, m.f, m.t)) return null;
          st.put = [];
          st.mv = null;
          const lead = st.lion[p] === m.f, w = way(st, m.f, m.t);
          st.n[m.f] -= m.n;
          st.n[m.t] += m.n;
          st.marches--;
          if (lead) st.lion[p] = m.t;
          return { k: "march", p, f: m.f, t: m.t, n: m.n, lead, way: w };
        }
        if (m.a === "end") {
          if (st.phase !== "act") return null;
          return { k: "turn", p, evs: next(st, rng) };
        }
        return null;
      }
      function next(st, rng) {
        if (st.winner >= 0) return [];
        const p = st.cur, P = st.players.length;
        for (let i = 0; i < st.owner.length; i++) if (st.owner[i] === p) st.ice[i] = 0;
        st.arm[p] = 0;
        st.put = [];
        st.mv = null;
        st.gate = null;
        let c = p, ev = [], need = 0, guard = 0;
        do {
          c = (c + 1) % P;
          if (c === 0) {
            st.round++;
            const nd = needAt(P, st.round, st.mode);
            if (nd < st.need) need = nd;
            ev = ev.concat(stir(st, rng || Math.random));
          }
        } while (!st.players[c].alive && guard++ < 8);
        st.cur = c;
        const b = begin(st);
        if (need && st.winner < 0) {
          st.need = need;
          ev.unshift({ t: "pull", need });
        }
        return ev.concat(b);
      }
      function leave(st, p) {
        st.players[p].alive = false;
        st.lion[p] = -1;
        const a = st.players.map((x, i) => x.alive ? i : -1).filter((i) => i >= 0);
        if (a.length === 1 && st.winner < 0) {
          st.winner = a[0];
          st.win = "left";
        }
        return a;
      }
      function decide(st) {
        const v = st.players.map((x, i) => ({ i, a: x.alive ? 1 : 0, s: thrones(st, i), l: owned(st, i).length, n: armies(st, i), x: x.lost })).sort((a, b) => b.a - a.a || b.s - a.s || b.l - a.l || b.n - a.n || a.x - b.x || b.i - a.i);
        st.winner = v[0].i;
        st.win = "limit";
      }
      const LEVEL = { easy: { noise: 7, safe: 0.62, king: 0.25, greed: 0.5, lionCare: 0.4, less: 1 }, normal: { noise: 1.4, safe: 0.6, king: 0.85, greed: 1, lionCare: 1 }, hard: { smart: 1, noise: 0.25, bold: 14 } };
      const level = (st) => {
        const L = LEVEL[st.players[st.cur].ai] || LEVEL.normal;
        return st.round >= L.bold ? LEVEL.normal : L;
      };
      function worth(st, p, t) {
        const T = M.T[t], q = st.owner[t], K = M.K[T.k], own = K.terr.filter((x) => st.owner[x] === p).length;
        let v = 2.2 + 1.6 * own / K.terr.length;
        if (q >= 0) v += 1.2 + (st.lion[q] === t ? 1.5 : 0) + (owned(st, q).length <= 2 ? 3 : 0);
        if (own === K.terr.length - 1) v += 1.5;
        if (T.seat) {
          v += 8;
          const s = thrones(st, p);
          if (s >= st.need - 2) v += 3;
          if (s >= st.need - 1) v += 8;
          if (q >= 0 && thrones(st, q) >= st.need - 1) v += 26;
          else if (q >= 0 && thrones(st, q) >= st.need - 2) v += 7;
        } else if (T.nb.some((x) => M.T[x].seat && st.owner[x] !== p)) v += 0.9;
        return v;
      }
      function threat(st, p, t) {
        let m = 0;
        for (const x of M.T[t].nb) {
          const q = st.owner[x];
          if (q >= 0 && q !== p && st.players[q].alive && !st.ice[x]) m = Math.max(m, st.n[x] - 1 + (st.lion[q] === x ? 1.5 : 0));
        }
        return m;
      }
      function needFor(st, f, t, safe) {
        const ba = st.lion[st.owner[f]] === f, bd = leads(st, t), d = st.n[t];
        let a = 1;
        while (a < BIG && odds(a, d, ba, bd).c < safe) a++;
        return a;
      }
      function hold(st, p, f) {
        if (!M.T[f].seat) return 1;
        const h = threat(st, p, f);
        if (!h) return 1;
        return Math.max(1, Math.min(st.n[f], Math.ceil(h * (thrones(st, p) >= st.need - 1 ? 0.9 : 0.6))));
      }
      function plans(st, p, L, rng, pool) {
        const o = [];
        for (const f of owned(st, p)) {
          if (st.ice[f] || st.done[f] || st.n[f] + pool < 2) continue;
          const lead = st.lion[p] === f, h = hold(st, p, f), to = st.gate && st.gate[0] === f ? M.T[f].nb.concat(st.gate[1]) : M.T[f].nb;
          for (const t of to) if (st.owner[t] !== p && !st.dome[t]) {
            const need = needFor(st, f, t, L.safe), have = st.n[f] - h, v = worth(st, p, t) * L.greed + (lead ? 0.6 : 0) + rng() * L.noise;
            o.push({ f, t, need, have, h, extra: Math.max(0, need - have), v, s: v - need * 0.42 - Math.max(0, need - have) * 0.35 });
          }
        }
        return o.sort((a, b) => b.s - a.s);
      }
      function aiMuster(st, rng) {
        rng = rng || Math.random;
        const p = st.cur, L = level(st);
        let pool = st.pool;
        const uf = /* @__PURE__ */ new Set(), ut = /* @__PURE__ */ new Set(), safe = L.safe ? L : LEVEL.normal;
        const d = owned(st, p).filter((t) => M.T[t].seat).map((t) => [threat(st, p, t) * (thrones(st, p) >= st.need ? 1 : 0.7) - st.n[t] - (st.lion[p] === t ? 1 : 0), t]).sort((a, b) => b[0] - a[0])[0];
        if (d && d[0] > 0 && L.noise < 4) return { a: "put", t: d[1], n: Math.min(pool, Math.ceil(d[0])) };
        for (const x of plans(st, p, safe, rng, pool)) {
          if (uf.has(x.f) || ut.has(x.t) || x.extra > pool || x.s < 0) continue;
          uf.add(x.f);
          ut.add(x.t);
          if (x.extra > 0) return { a: "put", t: x.f, n: x.extra };
        }
        const fr = owned(st, p).filter((t) => isBorder(st, t)).map((t) => [Math.max(...M.T[t].nb.map((x) => st.owner[x] !== p ? worth(st, p, x) : 0)) + (st.lion[p] === t ? 4 : 0) + threat(st, p, t) * 0.15 + rng() * L.noise, t]).sort((a, b) => b[0] - a[0])[0];
        return { a: "put", t: fr ? fr[1] : owned(st, p)[0], n: pool };
      }
      function aiKing(st, rng) {
        const p = st.cur, L = level(st);
        if (st.called) return null;
        let b = null;
        const add = (s, m) => {
          s += rng() * L.noise * 0.6;
          if (!b || s > b.s) b = { s, m: Object.assign({ a: "king" }, m) };
        };
        const danger = (q) => q < 0 ? 0 : thrones(st, q) >= st.need ? 14 : thrones(st, q) >= st.need - 1 ? 6 : thrones(st, q);
        for (const who in KINGS) {
          if (!ready(st, p, who)) continue;
          const ts = targets(st, p, who);
          if (KINGS[who].t !== "none" && !ts.length) continue;
          const adj = (t) => M.T[t].nb.some((x) => st.owner[x] === p && st.n[x] > 1);
          if (who === "ignarok") for (const t of ts) add(Math.floor(st.n[t] / 2) * 1.25 * (adj(t) ? 1.3 : 0.75) + (M.T[t].seat && adj(t) ? 2 : 0) + danger(st.owner[t]) * (M.T[t].seat ? 0.6 : 0.15) - 2.4, { who, t });
          else if (who === "zeravex") for (const t of ts) {
            const q = st.owner[t], c = M.T[t].nb.filter((x) => st.owner[x] === q && st.n[x] > 1).length;
            add(Math.min(2, st.n[t] - 1) * 1.2 + Math.min(2, c) * 0.8 + (M.T[t].seat && adj(t) ? 1.5 : 0) + danger(q) * 0.2 - 2, { who, t });
          }
          else if (who === "glacior") for (const t of ts) add((st.n[t] - 2) * 0.8 * (M.T[t].nb.some((x) => st.owner[x] === p) ? 1 : 0.5) + (st.lion[st.owner[t]] === t ? 2.2 : 0) + danger(st.owner[t]) * 0.2 - 2, { who, t });
          else if (who === "auron") for (const t of ts) {
            const h = threat(st, p, t) * 0.8 - st.n[t];
            if (st.phase === "act") add((M.T[t].seat ? 3 : 0) + (h > 0 ? 2 + h * 0.5 : -1) + (thrones(st, p) >= st.need && M.T[t].seat && h > -3 ? 9 : 0) - 3.2, { who, t });
          }
          else if (who === "sylvarion") for (const t of ts) add(1 + M.T[t].nb.filter((x) => st.owner[x] === p).length - 1.2, { who, t });
          else if (who === "aurelius") {
            const g = ts.filter((t) => isBorder(st, t)).map((t) => [(st.lion[p] === t ? 2 : 0) + Math.max(0, ...M.T[t].nb.map((x) => st.owner[x] !== p ? worth(st, p, x) * 0.3 : 0)) + (M.T[t].seat ? threat(st, p, t) * 0.3 : 0), t]).sort((a, b2) => b2[0] - a[0])[0];
            if (g) add(3 + g[0] * 0.4, { who, t: g[1] });
          } else if (who === "amorin") for (const t of ts) add(worth(st, p, t) * 0.8 + st.n[t] * 0.7 - 1, { who, t });
          else if (who === "adamantis") {
            if (st.phase !== "act") continue;
            let g = 0;
            for (const x of plans(st, p, LEVEL.normal, () => 0, 0)) if (!x.extra) g = Math.max(g, Math.min(3, st.n[x.t] * 0.8) + 0.1 * x.v);
            add(g * 1.2 - 2.2, { who });
          } else if (who === "nyxar") {
            if (st.phase !== "act") continue;
            for (const f of ts) {
              const k = st.n[f] - hold(st, p, f);
              if (k < 3) continue;
              for (const t of targets(st, p, who, f)) {
                const c = odds(k, st.n[t], st.lion[p] === f, leads(st, t));
                if (c.c < 0.65) continue;
                add(worth(st, p, t) * c.c - (k - c.left) * 0.5 - 4, { who, f, t });
              }
            }
          } else if (who === "maremor") {
            if (st.phase !== "act") continue;
            for (const f of ts) {
              if (isBorder(st, f)) continue;
              const k = st.n[f] - hold(st, p, f);
              if (k < 3) continue;
              for (const t of owned(st, p)) if (t !== f && isBorder(st, t)) add(k * 0.55 + Math.max(0, ...M.T[t].nb.map((x) => st.owner[x] !== p ? worth(st, p, x) * 0.25 : 0)) - 2.5, { who, f, t, n: k });
            }
          }
        }
        return b && b.s > 0 && rng() < L.king ? b.m : null;
      }
      function aiMove(st) {
        const p = st.cur, [f, t, x] = st.mv;
        const back = isBorder(st, f) || M.T[f].seat ? threat(st, p, f) : 0, h = M.T[f].seat ? Math.min(st.n[f], Math.max(1, Math.ceil(back * 0.7))) : back > threat(st, p, t) * 1.2 ? Math.min(st.n[f], Math.ceil(st.n[f] * 0.4)) : 1;
        return { a: "mv", n: Math.max(0, Math.min(x, st.n[f] - h)) };
      }
      function aiMarch(st) {
        const p = st.cur;
        if (st.marches < 1) return null;
        let b = null;
        for (const f of owned(st, p)) {
          if (!canMove(st, f) || isBorder(st, f)) continue;
          const n = st.n[f] - (M.T[f].seat ? Math.min(2, st.n[f] - 1) : 1);
          if (n < 1) continue;
          const r = reach(st, f);
          for (const y in r) {
            const t = +y;
            if (t === f || !isBorder(st, t)) continue;
            const s = n * 1.2 + Math.max(...M.T[t].nb.map((x) => st.owner[x] !== p ? worth(st, p, x) * 0.3 : 0)) + Math.max(0, threat(st, p, t) - st.n[t]) * 0.5 + (st.lion[p] === f ? 1.5 : 0);
            if (!b || s > b.s) b = { s, m: { a: "march", f, t, n } };
          }
        }
        return b && b.m;
      }
      function aiAct(st, rng) {
        const p = st.cur, L = level(st);
        let b = null;
        for (const x of plans(st, p, L, rng, 0)) {
          const spare = st.n[x.f] - x.h;
          if (spare < 1) continue;
          const lead = st.lion[p] === x.f, c = odds(spare, st.n[x.t], lead, leads(st, x.t));
          if (c.c < L.safe) continue;
          const th = threat(st, p, x.t), s = x.v * c.c - (spare - c.left) * 0.42 - (1 - c.c) * spare * 0.6 - (th > c.left + 1 ? lead ? 1.6 * L.lionCare : 0.5 : 0);
          if (s > 0 && (!b || s > b.s)) b = { s, m: { a: "go", f: x.f, t: x.t, all: true, min: x.h } };
        }
        return b ? b.m : aiMarch(st);
      }
      const man = (x) => ({ name: x.name, ai: x.ai, king: x.king, tat: x.tat, rar: x.rar, alive: x.alive, turns: x.turns, lost: x.lost, won: x.won, home: x.home });
      const copy = (st) => ({ v: st.v, mode: st.mode, owner: st.owner.slice(), n: st.n.slice(), done: st.done.slice(), ice: st.ice.slice(), dome: st.dome.slice(), players: st.players.map(man), lion: st.lion.slice(), arm: st.arm.slice(), marches: st.marches, mv: st.mv && st.mv.slice(), gate: st.gate && st.gate.slice(), once: st.once.map((x) => ({ ...x })), rest: { ...st.rest }, called: st.called, put: [], cur: st.cur, phase: st.phase, pool: st.pool, round: st.round, next: st.next, winner: st.winner, win: st.win, need: st.need, bonus: st.bonus });
      function rate(st, p) {
        if (st.winner >= 0) return st.winner === p ? 999 : -999;
        const P = st.players.length, N2 = st.owner.length, s = Array(P).fill(0), T = Array(P).fill(0), risk = Array(P).fill(0), L = Array(P).fill(0);
        const d = Array(N2).fill(9);
        let r = [];
        for (let i = 0; i < N2; i++) if (st.owner[i] >= 0 && M.T[i].nb.some((x) => st.owner[x] !== st.owner[i])) {
          d[i] = 0;
          r.push(i);
        }
        for (let k = 1; r.length && k < 5; k++) {
          const nx = [];
          for (const a of r) for (const y of M.T[a].nb) if (st.owner[y] === st.owner[a] && d[y] > k) {
            d[y] = k;
            nx.push(y);
          }
          r = nx;
        }
        for (let i = 0; i < N2; i++) {
          const q = st.owner[i];
          if (q < 0 || !st.players[q].alive) continue;
          const t = M.T[i], lion2 = st.lion[q] === i;
          L[q]++;
          s[q] += 1.3 + (st.n[i] - 1) * [1, 0.8, 0.68, 0.58, 0.5, 0.44, 0.38, 0.3, 0.3, 0.3][d[i]] + 0.5;
          if (t.seat) {
            T[q]++;
            s[q] += 7;
          }
          if (!st.dome[i]) {
            let a = 0, la = false;
            for (const x of t.nb) {
              const o2 = st.owner[x];
              if (o2 >= 0 && o2 !== q && st.players[o2].alive && !(st.ice[x] && o2 !== st.cur) && st.n[x] - 1 > a) {
                a = st.n[x] - 1;
                la = st.lion[o2] === x;
              }
            }
            if (a > 0) {
              const c = odds(a, st.n[i], la, lion2).c;
              if (c > 0.25) {
                const w = c * (q === p ? 0.62 : 0.3);
                s[q] -= w * ((t.seat ? 7.5 : 1.2) + (st.n[i] - 1) * 0.55 + (lion2 ? 1.5 : 0));
                if (t.seat) risk[q] += c;
              }
            }
          }
          if (lion2) {
            for (const x of t.nb) if (M.T[x].seat && st.owner[x] !== q) {
              s[q] += 1.1;
              break;
            }
          }
          if (st.ice[i] && q !== p) s[q] -= Math.min(6, (st.n[i] - 1) * 0.35);
        }
        for (const k in M.K) {
          const q = st.owner[M.K[k].terr[0]];
          if (q >= 0 && full(st, q, k)) s[q] += 1.8;
        }
        for (let q = 0; q < P; q++) {
          s[q] += Math.floor(L[q] / B.land) * 1.2 + T[q] * 0.8;
          if (T[q] >= st.need) s[q] += q === p ? T[q] - risk[q] >= st.need - 0.35 ? 55 : 22 : 60;
          else if (T[q] === st.need - 1) s[q] += q === p ? 3 : 9;
        }
        for (const w in KINGS) {
          const q = st.owner[SEAT[w]];
          if (q >= 0) s[q] -= (st.rest[w] || 0) * 0.35;
        }
        if (st.arm[p]) s[p] += 0.2;
        const o = [];
        for (let q = 0; q < P; q++) if (q !== p && st.players[q].alive) o.push(s[q]);
        const mx = Math.max(...o), av = o.reduce((x, y) => x + y, 0) / o.length;
        return s[p] - (P === 2 ? mx * 0.85 : mx * 0.5 + av * 0.3);
      }
      function after(st, p, f, t, h, win, o) {
        const x = copy(st), q = x.owner[t], lead = x.lion[p] === f, k = x.n[f] - h;
        x.mv = null;
        if (!win) {
          x.n[f] = h;
          x.n[t] = Math.max(1, Math.round(o.rest));
          return x;
        }
        const left = Math.max(1, Math.round(o.left));
        x.n[f] = h;
        x.n[t] = left + (q < 0 && M.T[t].seat ? B.oath : 0);
        x.owner[t] = p;
        x.ice[t] = 0;
        x.done[f] = 1;
        x.done[t] = lead ? 0 : 1;
        if (lead) x.lion[p] = t;
        const w = kingAt(t);
        if (w) x.rest[w] = 1;
        if (q >= 0) {
          if (x.lion[q] === t) x.lion[q] = flee(x, q, t);
          if (!owned(x, q).length) {
            x.players[q].alive = false;
            x.lion[q] = -1;
            if (x.players.filter((z) => z.alive).length === 1) {
              x.winner = p;
              x.win = "all";
            }
          }
        }
        return x;
      }
      function gain(st, p, m, base) {
        if (m.a === "go" || m.who === "nyxar") {
          const h = m.min || 1, k = st.n[m.f] - h;
          if (k < 1) return -99;
          const o = odds(k + (st.arm[p] || 0) * 0.9, st.n[m.t], st.lion[p] === m.f, leads(st, m.t));
          if (o.c < 0.38) return -99;
          o.left = Math.min(k, o.left);
          const v = rate(after(st, p, m.f, m.t, h, true, o), p);
          return (o.c > 0.985 ? v : o.c * v + (1 - o.c) * rate(after(st, p, m.f, m.t, h, false, o), p)) - base;
        }
        const x = copy(st);
        return act(x, m, () => 0.5) ? rate(x, p) - base : -99;
      }
      function moves(st, p) {
        const o = [];
        for (const f of owned(st, p)) {
          if (!canMove(st, f)) continue;
          const h = hold(st, p, f), to = st.gate && st.gate[0] === f ? M.T[f].nb.concat(st.gate[1]) : M.T[f].nb;
          for (const t of to) if (canAttack(st, f, t)) {
            if (h < st.n[f]) o.push({ a: "go", f, t, all: true, min: h });
            if (h > 1) o.push({ a: "go", f, t, all: true, min: 1 });
          }
          if (st.marches > 0) {
            const r = reach(st, f), n = st.n[f] - 1, back = !isBorder(st, f);
            for (const y in r) {
              const t = +y;
              if (t === f || !isBorder(st, t)) continue;
              o.push({ a: "march", f, t, n });
              if (!back && h > 1 && st.n[f] > h) o.push({ a: "march", f, t, n: st.n[f] - h });
            }
          }
        }
        if (!st.called) for (const who in KINGS) {
          if (!ready(st, p, who)) continue;
          const K = KINGS[who].t;
          if (K === "none") continue;
          if (K === "gate" || K === "move") {
            const fs = targets(st, p, who).sort((a, b) => st.n[b] - st.n[a]).slice(0, 5);
            for (const f of fs) for (const t of targets(st, p, who, f)) {
              if (K === "move" && !isBorder(st, t)) continue;
              const n = st.n[f] - 1;
              o.push(K === "gate" ? { a: "king", who, f, t, min: hold(st, p, f) } : { a: "king", who, f, t, n });
            }
          } else for (const t of targets(st, p, who)) o.push({ a: "king", who, t });
        }
        return o;
      }
      const price = { nyxar: 1.4, zeravex: 0.9, auron: 1.6, sylvarion: 0.9, aurelius: 0.4, ignarok: 1.5, maremor: 1.2, amorin: 0.7, glacior: 1.4, adamantis: 1 };
      function smart(st, rng, L) {
        const p = st.cur, base = rate(st, p), j = () => rng() * L.noise;
        if (st.phase === "muster") {
          const danger = owned(st, p).filter((t) => M.T[t].seat).map((t) => [threat(st, p, t) * 0.85 - st.n[t] - (st.lion[p] === t ? 1 : 0), t]).filter((x) => x[0] >= 0 && x[0] + 1 <= st.pool && !st.dome[x[1]]);
          let b2 = null;
          for (const f of owned(st, p)) {
            if (st.ice[f] || !isBorder(st, f)) continue;
            const x = copy(st);
            x.n[f] += x.pool;
            x.pool = 0;
            x.phase = "act";
            const r0 = rate(x, p);
            for (const t of M.T[f].nb) if (x.owner[t] !== p && !x.dome[t]) {
              const m = { a: "go", f, t, all: true, min: 1 }, g = gain(x, p, m, r0) + (st.lion[p] === f ? 1.5 : 0) + j();
              if (!b2 || g > b2.g) b2 = { g, f, t };
            }
          }
          if (danger.length && (!b2 || b2.g < 9)) {
            const w = danger.sort((x, y) => x[0] - y[0])[0];
            return { a: "put", t: w[1], n: Math.max(1, Math.min(st.pool, Math.ceil(w[0] + 0.6))) };
          }
          if (!b2 || b2.g < 0) {
            const w = owned(st, p).filter((t) => isBorder(st, t)).sort((x, y) => threat(st, p, y) - st.n[y] - threat(st, p, x) + st.n[x])[0];
            return { a: "put", t: w === void 0 ? owned(st, p)[0] : w, n: st.pool };
          }
          const e = needFor(st, b2.f, b2.t, 0.86) + hold(st, p, b2.f) - st.n[b2.f];
          return { a: "put", t: b2.f, n: e <= 0 ? Math.max(1, st.lion[p] === b2.f ? st.pool : Math.min(st.pool, 2)) : Math.min(st.pool, e) };
        }
        let b = null;
        for (const m of moves(st, p)) {
          const g = gain(st, p, m, base) - (m.a === "king" ? price[m.who] : m.a === "march" ? 0.25 : 0) + j();
          if (!b || g > b.g) b = { g, m };
        }
        if (b && b.g > 0.15 + L.noise * 0.5) {
          if (!st.called && !st.arm[p] && b.m.a === "go" && ready(st, p, "adamantis") && st.n[b.m.t] >= 3) return { a: "king", who: "adamantis" };
          if (b.m.a === "march") {
            let c = null;
            for (const m of moves(st, p)) if (m.a === "go") {
              const g = gain(st, p, m, base) + j();
              if (g > 0.3 && (!c || g > c.g)) c = { g, m };
            }
            if (c) return c.m;
          }
          if (b.m.who === "nyxar") return { a: "king", who: "nyxar", f: b.m.f, t: b.m.t };
          return b.m;
        }
        return { a: "end" };
      }
      function ai(st, rng) {
        rng = rng || Math.random;
        const L = level(st);
        if (st.mv) return aiMove(st);
        if (L.smart) return smart(st, rng, L);
        const k = rng() < 0.75 || st.phase === "act" ? aiKing(st, rng) : null;
        if (st.phase === "muster") return aiMuster(st, rng);
        if (k) return k;
        return aiAct(st, rng) || { a: "end" };
      }
      return { B, RARITY, TATTOOS, KINGS, LEVEL, GOLD, CHARM, setMap, map: () => M, seat: (w) => SEAT[w], kingAt, thrones, needAt, pulls, MODES, owned, kingdoms, full, isBorder, armies, income, create, homes, homeOf, dist, odds, rolls, forecast, leads, reach, way, canMove, canAct, canAttack, canMarch, ready, targets, act, next, leave, decide, strongest, threat, rate, aiMuster, ai };
    });
  }
});

// src/index.js
import { DurableObject } from "cloudflare:workers";

// node_modules/@noble/hashes/esm/crypto.js
var crypto2 = typeof globalThis === "object" && "crypto" in globalThis ? globalThis.crypto : void 0;

// node_modules/@noble/hashes/esm/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function anumber(n) {
  if (!Number.isSafeInteger(n) || n < 0)
    throw new Error("positive integer expected, got " + n);
}
function abytes(b, ...lengths) {
  if (!isBytes(b))
    throw new Error("Uint8Array expected");
  if (lengths.length > 0 && !lengths.includes(b.length))
    throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
function ahash(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new Error("Hash should be wrapped by utils.createHasher");
  anumber(h.outputLen);
  anumber(h.blockLen);
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out);
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error("digestInto() expects output buffer of length at least " + min);
  }
}
function u32(arr) {
  return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
function byteSwap(word) {
  return word << 24 & 4278190080 | word << 8 & 16711680 | word >>> 8 & 65280 | word >>> 24 & 255;
}
function byteSwap32(arr) {
  for (let i = 0; i < arr.length; i++) {
    arr[i] = byteSwap(arr[i]);
  }
  return arr;
}
var swap32IfBE = isLE ? (u) => u : byteSwap32;
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex2 = "";
  for (let i = 0; i < bytes.length; i++) {
    hex2 += hexes[bytes[i]];
  }
  return hex2;
}
var asciis = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
function asciiToBase16(ch) {
  if (ch >= asciis._0 && ch <= asciis._9)
    return ch - asciis._0;
  if (ch >= asciis.A && ch <= asciis.F)
    return ch - (asciis.A - 10);
  if (ch >= asciis.a && ch <= asciis.f)
    return ch - (asciis.a - 10);
  return;
}
function hexToBytes(hex2) {
  if (typeof hex2 !== "string")
    throw new Error("hex string expected, got " + typeof hex2);
  if (hasHexBuiltin)
    return Uint8Array.fromHex(hex2);
  const hl = hex2.length;
  const al = hl / 2;
  if (hl % 2)
    throw new Error("hex string expected, got unpadded hex of length " + hl);
  const array = new Uint8Array(al);
  for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
    const n1 = asciiToBase16(hex2.charCodeAt(hi));
    const n2 = asciiToBase16(hex2.charCodeAt(hi + 1));
    if (n1 === void 0 || n2 === void 0) {
      const char = hex2[hi] + hex2[hi + 1];
      throw new Error('hex string expected, got non-hex character "' + char + '" at index ' + hi);
    }
    array[ai] = n1 * 16 + n2;
  }
  return array;
}
function utf8ToBytes(str2) {
  if (typeof str2 !== "string")
    throw new Error("string expected");
  return new Uint8Array(new TextEncoder().encode(str2));
}
function toBytes(data) {
  if (typeof data === "string")
    data = utf8ToBytes(data);
  abytes(data);
  return data;
}
function concatBytes(...arrays) {
  let sum = 0;
  for (let i = 0; i < arrays.length; i++) {
    const a = arrays[i];
    abytes(a);
    sum += a.length;
  }
  const res = new Uint8Array(sum);
  for (let i = 0, pad = 0; i < arrays.length; i++) {
    const a = arrays[i];
    res.set(a, pad);
    pad += a.length;
  }
  return res;
}
var Hash = class {
};
function createHasher(hashCons) {
  const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
  const tmp = hashCons();
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = () => hashCons();
  return hashC;
}
function randomBytes(bytesLength = 32) {
  if (crypto2 && typeof crypto2.getRandomValues === "function") {
    return crypto2.getRandomValues(new Uint8Array(bytesLength));
  }
  if (crypto2 && typeof crypto2.randomBytes === "function") {
    return Uint8Array.from(crypto2.randomBytes(bytesLength));
  }
  throw new Error("crypto.getRandomValues must be defined");
}

// node_modules/@noble/hashes/esm/_md.js
function setBigUint64(view, byteOffset, value, isLE2) {
  if (typeof view.setBigUint64 === "function")
    return view.setBigUint64(byteOffset, value, isLE2);
  const _32n2 = BigInt(32);
  const _u32_max = BigInt(4294967295);
  const wh = Number(value >> _32n2 & _u32_max);
  const wl = Number(value & _u32_max);
  const h = isLE2 ? 4 : 0;
  const l = isLE2 ? 0 : 4;
  view.setUint32(byteOffset + h, wh, isLE2);
  view.setUint32(byteOffset + l, wl, isLE2);
}
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class extends Hash {
  constructor(blockLen, outputLen, padOffset, isLE2) {
    super();
    this.finished = false;
    this.length = 0;
    this.pos = 0;
    this.destroyed = false;
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE2;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    data = toBytes(data);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE: isLE2 } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE2);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen should be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE2);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to || (to = new this.constructor());
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/esm/_u64.js
var U32_MASK64 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
var _32n = /* @__PURE__ */ BigInt(32);
function fromBig(n, le = false) {
  if (le)
    return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
  return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
}
function split(lst, le = false) {
  const len = lst.length;
  let Ah = new Uint32Array(len);
  let Al = new Uint32Array(len);
  for (let i = 0; i < len; i++) {
    const { h, l } = fromBig(lst[i], le);
    [Ah[i], Al[i]] = [h, l];
  }
  return [Ah, Al];
}
var rotlSH = (h, l, s) => h << s | l >>> 32 - s;
var rotlSL = (h, l, s) => l << s | h >>> 32 - s;
var rotlBH = (h, l, s) => l << s - 32 | h >>> 64 - s;
var rotlBL = (h, l, s) => h << s - 32 | l >>> 64 - s;

// node_modules/@noble/hashes/esm/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA256 = class extends HashMD {
  constructor(outputLen = 32) {
    super(64, outputLen, 8, false);
    this.A = SHA256_IV[0] | 0;
    this.B = SHA256_IV[1] | 0;
    this.C = SHA256_IV[2] | 0;
    this.D = SHA256_IV[3] | 0;
    this.E = SHA256_IV[4] | 0;
    this.F = SHA256_IV[5] | 0;
    this.G = SHA256_IV[6] | 0;
    this.H = SHA256_IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E: E2, F, G, H } = this;
    return [A, B, C, D, E2, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E2, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E2 | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E: E2, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E2, 6) ^ rotr(E2, 11) ^ rotr(E2, 25);
      const T1 = H + sigma1 + Chi(E2, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E2;
      E2 = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E2 = E2 + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E2, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var sha256 = /* @__PURE__ */ createHasher(() => new SHA256());

// node_modules/@noble/hashes/esm/hmac.js
var HMAC = class extends Hash {
  constructor(hash, _key) {
    super();
    this.finished = false;
    this.destroyed = false;
    ahash(hash);
    const key = toBytes(_key);
    this.iHash = hash.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("Expected instance of class which extends utils.Hash");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54;
    this.iHash.update(pad);
    this.oHash = hash.create();
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54 ^ 92;
    this.oHash.update(pad);
    clean(pad);
  }
  update(buf) {
    aexists(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists(this);
    abytes(out, this.outputLen);
    this.finished = true;
    this.iHash.digestInto(out);
    this.oHash.update(out);
    this.oHash.digestInto(out);
    this.destroy();
  }
  digest() {
    const out = new Uint8Array(this.oHash.outputLen);
    this.digestInto(out);
    return out;
  }
  _cloneInto(to) {
    to || (to = Object.create(Object.getPrototypeOf(this), {}));
    const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.oHash = oHash._cloneInto(to.oHash);
    to.iHash = iHash._cloneInto(to.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac = (hash, key, message) => new HMAC(hash, key).update(message).digest();
hmac.create = (hash, key) => new HMAC(hash, key);

// node_modules/@noble/curves/esm/utils.js
var _0n = /* @__PURE__ */ BigInt(0);
var _1n = /* @__PURE__ */ BigInt(1);
function _abool2(value, title = "") {
  if (typeof value !== "boolean") {
    const prefix = title && `"${title}"`;
    throw new Error(prefix + "expected boolean, got type=" + typeof value);
  }
  return value;
}
function _abytes2(value, length, title = "") {
  const bytes = isBytes(value);
  const len = value?.length;
  const needsLen = length !== void 0;
  if (!bytes || needsLen && len !== length) {
    const prefix = title && `"${title}" `;
    const ofLen = needsLen ? ` of length ${length}` : "";
    const got = bytes ? `length=${len}` : `type=${typeof value}`;
    throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
  }
  return value;
}
function numberToHexUnpadded(num) {
  const hex2 = num.toString(16);
  return hex2.length & 1 ? "0" + hex2 : hex2;
}
function hexToNumber(hex2) {
  if (typeof hex2 !== "string")
    throw new Error("hex string expected, got " + typeof hex2);
  return hex2 === "" ? _0n : BigInt("0x" + hex2);
}
function bytesToNumberBE(bytes) {
  return hexToNumber(bytesToHex(bytes));
}
function bytesToNumberLE(bytes) {
  abytes(bytes);
  return hexToNumber(bytesToHex(Uint8Array.from(bytes).reverse()));
}
function numberToBytesBE(n, len) {
  return hexToBytes(n.toString(16).padStart(len * 2, "0"));
}
function numberToBytesLE(n, len) {
  return numberToBytesBE(n, len).reverse();
}
function ensureBytes(title, hex2, expectedLength) {
  let res;
  if (typeof hex2 === "string") {
    try {
      res = hexToBytes(hex2);
    } catch (e) {
      throw new Error(title + " must be hex string or Uint8Array, cause: " + e);
    }
  } else if (isBytes(hex2)) {
    res = Uint8Array.from(hex2);
  } else {
    throw new Error(title + " must be hex string or Uint8Array");
  }
  const len = res.length;
  if (typeof expectedLength === "number" && len !== expectedLength)
    throw new Error(title + " of length " + expectedLength + " expected, got " + len);
  return res;
}
var isPosBig = (n) => typeof n === "bigint" && _0n <= n;
function inRange(n, min, max) {
  return isPosBig(n) && isPosBig(min) && isPosBig(max) && min <= n && n < max;
}
function aInRange(title, n, min, max) {
  if (!inRange(n, min, max))
    throw new Error("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
}
function bitLen(n) {
  let len;
  for (len = 0; n > _0n; n >>= _1n, len += 1)
    ;
  return len;
}
var bitMask = (n) => (_1n << BigInt(n)) - _1n;
function createHmacDrbg(hashLen, qByteLen, hmacFn) {
  if (typeof hashLen !== "number" || hashLen < 2)
    throw new Error("hashLen must be a number");
  if (typeof qByteLen !== "number" || qByteLen < 2)
    throw new Error("qByteLen must be a number");
  if (typeof hmacFn !== "function")
    throw new Error("hmacFn must be a function");
  const u8n = (len) => new Uint8Array(len);
  const u8of = (byte) => Uint8Array.of(byte);
  let v = u8n(hashLen);
  let k = u8n(hashLen);
  let i = 0;
  const reset = () => {
    v.fill(1);
    k.fill(0);
    i = 0;
  };
  const h = (...b) => hmacFn(k, v, ...b);
  const reseed = (seed = u8n(0)) => {
    k = h(u8of(0), seed);
    v = h();
    if (seed.length === 0)
      return;
    k = h(u8of(1), seed);
    v = h();
  };
  const gen2 = () => {
    if (i++ >= 1e3)
      throw new Error("drbg: tried 1000 values");
    let len = 0;
    const out = [];
    while (len < qByteLen) {
      v = h();
      const sl = v.slice();
      out.push(sl);
      len += v.length;
    }
    return concatBytes(...out);
  };
  const genUntil = (seed, pred) => {
    reset();
    reseed(seed);
    let res = void 0;
    while (!(res = pred(gen2())))
      reseed();
    reset();
    return res;
  };
  return genUntil;
}
function _validateObject(object, fields, optFields = {}) {
  if (!object || typeof object !== "object")
    throw new Error("expected valid options object");
  function checkField(fieldName, expectedType, isOpt) {
    const val = object[fieldName];
    if (isOpt && val === void 0)
      return;
    const current = typeof val;
    if (current !== expectedType || val === null)
      throw new Error(`param "${fieldName}" is invalid: expected ${expectedType}, got ${current}`);
  }
  Object.entries(fields).forEach(([k, v]) => checkField(k, v, false));
  Object.entries(optFields).forEach(([k, v]) => checkField(k, v, true));
}
function memoized(fn) {
  const map = /* @__PURE__ */ new WeakMap();
  return (arg, ...args) => {
    const val = map.get(arg);
    if (val !== void 0)
      return val;
    const computed = fn(arg, ...args);
    map.set(arg, computed);
    return computed;
  };
}

// node_modules/@noble/curves/esm/abstract/modular.js
var _0n2 = BigInt(0);
var _1n2 = BigInt(1);
var _2n = /* @__PURE__ */ BigInt(2);
var _3n = /* @__PURE__ */ BigInt(3);
var _4n = /* @__PURE__ */ BigInt(4);
var _5n = /* @__PURE__ */ BigInt(5);
var _7n = /* @__PURE__ */ BigInt(7);
var _8n = /* @__PURE__ */ BigInt(8);
var _9n = /* @__PURE__ */ BigInt(9);
var _16n = /* @__PURE__ */ BigInt(16);
function mod(a, b) {
  const result = a % b;
  return result >= _0n2 ? result : b + result;
}
function pow2(x, power, modulo) {
  let res = x;
  while (power-- > _0n2) {
    res *= res;
    res %= modulo;
  }
  return res;
}
function invert(number, modulo) {
  if (number === _0n2)
    throw new Error("invert: expected non-zero number");
  if (modulo <= _0n2)
    throw new Error("invert: expected positive modulus, got " + modulo);
  let a = mod(number, modulo);
  let b = modulo;
  let x = _0n2, y = _1n2, u = _1n2, v = _0n2;
  while (a !== _0n2) {
    const q = b / a;
    const r = b % a;
    const m = x - u * q;
    const n = y - v * q;
    b = a, a = r, x = u, y = v, u = m, v = n;
  }
  const gcd = b;
  if (gcd !== _1n2)
    throw new Error("invert: does not exist");
  return mod(x, modulo);
}
function assertIsSquare(Fp, root, n) {
  if (!Fp.eql(Fp.sqr(root), n))
    throw new Error("Cannot find square root");
}
function sqrt3mod4(Fp, n) {
  const p1div4 = (Fp.ORDER + _1n2) / _4n;
  const root = Fp.pow(n, p1div4);
  assertIsSquare(Fp, root, n);
  return root;
}
function sqrt5mod8(Fp, n) {
  const p5div8 = (Fp.ORDER - _5n) / _8n;
  const n2 = Fp.mul(n, _2n);
  const v = Fp.pow(n2, p5div8);
  const nv = Fp.mul(n, v);
  const i = Fp.mul(Fp.mul(nv, _2n), v);
  const root = Fp.mul(nv, Fp.sub(i, Fp.ONE));
  assertIsSquare(Fp, root, n);
  return root;
}
function sqrt9mod16(P) {
  const Fp_ = Field(P);
  const tn = tonelliShanks(P);
  const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
  const c2 = tn(Fp_, c1);
  const c3 = tn(Fp_, Fp_.neg(c1));
  const c4 = (P + _7n) / _16n;
  return (Fp, n) => {
    let tv1 = Fp.pow(n, c4);
    let tv2 = Fp.mul(tv1, c1);
    const tv3 = Fp.mul(tv1, c2);
    const tv4 = Fp.mul(tv1, c3);
    const e1 = Fp.eql(Fp.sqr(tv2), n);
    const e2 = Fp.eql(Fp.sqr(tv3), n);
    tv1 = Fp.cmov(tv1, tv2, e1);
    tv2 = Fp.cmov(tv4, tv3, e2);
    const e3 = Fp.eql(Fp.sqr(tv2), n);
    const root = Fp.cmov(tv1, tv2, e3);
    assertIsSquare(Fp, root, n);
    return root;
  };
}
function tonelliShanks(P) {
  if (P < _3n)
    throw new Error("sqrt is not defined for small field");
  let Q = P - _1n2;
  let S = 0;
  while (Q % _2n === _0n2) {
    Q /= _2n;
    S++;
  }
  let Z = _2n;
  const _Fp = Field(P);
  while (FpLegendre(_Fp, Z) === 1) {
    if (Z++ > 1e3)
      throw new Error("Cannot find square root: probably non-prime P");
  }
  if (S === 1)
    return sqrt3mod4;
  let cc = _Fp.pow(Z, Q);
  const Q1div2 = (Q + _1n2) / _2n;
  return function tonelliSlow(Fp, n) {
    if (Fp.is0(n))
      return n;
    if (FpLegendre(Fp, n) !== 1)
      throw new Error("Cannot find square root");
    let M = S;
    let c = Fp.mul(Fp.ONE, cc);
    let t = Fp.pow(n, Q);
    let R = Fp.pow(n, Q1div2);
    while (!Fp.eql(t, Fp.ONE)) {
      if (Fp.is0(t))
        return Fp.ZERO;
      let i = 1;
      let t_tmp = Fp.sqr(t);
      while (!Fp.eql(t_tmp, Fp.ONE)) {
        i++;
        t_tmp = Fp.sqr(t_tmp);
        if (i === M)
          throw new Error("Cannot find square root");
      }
      const exponent = _1n2 << BigInt(M - i - 1);
      const b = Fp.pow(c, exponent);
      M = i;
      c = Fp.sqr(b);
      t = Fp.mul(t, c);
      R = Fp.mul(R, b);
    }
    return R;
  };
}
function FpSqrt(P) {
  if (P % _4n === _3n)
    return sqrt3mod4;
  if (P % _8n === _5n)
    return sqrt5mod8;
  if (P % _16n === _9n)
    return sqrt9mod16(P);
  return tonelliShanks(P);
}
var FIELD_FIELDS = [
  "create",
  "isValid",
  "is0",
  "neg",
  "inv",
  "sqrt",
  "sqr",
  "eql",
  "add",
  "sub",
  "mul",
  "pow",
  "div",
  "addN",
  "subN",
  "mulN",
  "sqrN"
];
function validateField(field) {
  const initial = {
    ORDER: "bigint",
    MASK: "bigint",
    BYTES: "number",
    BITS: "number"
  };
  const opts = FIELD_FIELDS.reduce((map, val) => {
    map[val] = "function";
    return map;
  }, initial);
  _validateObject(field, opts);
  return field;
}
function FpPow(Fp, num, power) {
  if (power < _0n2)
    throw new Error("invalid exponent, negatives unsupported");
  if (power === _0n2)
    return Fp.ONE;
  if (power === _1n2)
    return num;
  let p = Fp.ONE;
  let d = num;
  while (power > _0n2) {
    if (power & _1n2)
      p = Fp.mul(p, d);
    d = Fp.sqr(d);
    power >>= _1n2;
  }
  return p;
}
function FpInvertBatch(Fp, nums, passZero = false) {
  const inverted = new Array(nums.length).fill(passZero ? Fp.ZERO : void 0);
  const multipliedAcc = nums.reduce((acc, num, i) => {
    if (Fp.is0(num))
      return acc;
    inverted[i] = acc;
    return Fp.mul(acc, num);
  }, Fp.ONE);
  const invertedAcc = Fp.inv(multipliedAcc);
  nums.reduceRight((acc, num, i) => {
    if (Fp.is0(num))
      return acc;
    inverted[i] = Fp.mul(acc, inverted[i]);
    return Fp.mul(acc, num);
  }, invertedAcc);
  return inverted;
}
function FpLegendre(Fp, n) {
  const p1mod2 = (Fp.ORDER - _1n2) / _2n;
  const powered = Fp.pow(n, p1mod2);
  const yes = Fp.eql(powered, Fp.ONE);
  const zero = Fp.eql(powered, Fp.ZERO);
  const no = Fp.eql(powered, Fp.neg(Fp.ONE));
  if (!yes && !zero && !no)
    throw new Error("invalid Legendre symbol result");
  return yes ? 1 : zero ? 0 : -1;
}
function nLength(n, nBitLength) {
  if (nBitLength !== void 0)
    anumber(nBitLength);
  const _nBitLength = nBitLength !== void 0 ? nBitLength : n.toString(2).length;
  const nByteLength = Math.ceil(_nBitLength / 8);
  return { nBitLength: _nBitLength, nByteLength };
}
function Field(ORDER, bitLenOrOpts, isLE2 = false, opts = {}) {
  if (ORDER <= _0n2)
    throw new Error("invalid field: expected ORDER > 0, got " + ORDER);
  let _nbitLength = void 0;
  let _sqrt = void 0;
  let modFromBytes = false;
  let allowedLengths = void 0;
  if (typeof bitLenOrOpts === "object" && bitLenOrOpts != null) {
    if (opts.sqrt || isLE2)
      throw new Error("cannot specify opts in two arguments");
    const _opts = bitLenOrOpts;
    if (_opts.BITS)
      _nbitLength = _opts.BITS;
    if (_opts.sqrt)
      _sqrt = _opts.sqrt;
    if (typeof _opts.isLE === "boolean")
      isLE2 = _opts.isLE;
    if (typeof _opts.modFromBytes === "boolean")
      modFromBytes = _opts.modFromBytes;
    allowedLengths = _opts.allowedLengths;
  } else {
    if (typeof bitLenOrOpts === "number")
      _nbitLength = bitLenOrOpts;
    if (opts.sqrt)
      _sqrt = opts.sqrt;
  }
  const { nBitLength: BITS, nByteLength: BYTES } = nLength(ORDER, _nbitLength);
  if (BYTES > 2048)
    throw new Error("invalid field: expected ORDER of <= 2048 bytes");
  let sqrtP;
  const f = Object.freeze({
    ORDER,
    isLE: isLE2,
    BITS,
    BYTES,
    MASK: bitMask(BITS),
    ZERO: _0n2,
    ONE: _1n2,
    allowedLengths,
    create: (num) => mod(num, ORDER),
    isValid: (num) => {
      if (typeof num !== "bigint")
        throw new Error("invalid field element: expected bigint, got " + typeof num);
      return _0n2 <= num && num < ORDER;
    },
    is0: (num) => num === _0n2,
    // is valid and invertible
    isValidNot0: (num) => !f.is0(num) && f.isValid(num),
    isOdd: (num) => (num & _1n2) === _1n2,
    neg: (num) => mod(-num, ORDER),
    eql: (lhs, rhs) => lhs === rhs,
    sqr: (num) => mod(num * num, ORDER),
    add: (lhs, rhs) => mod(lhs + rhs, ORDER),
    sub: (lhs, rhs) => mod(lhs - rhs, ORDER),
    mul: (lhs, rhs) => mod(lhs * rhs, ORDER),
    pow: (num, power) => FpPow(f, num, power),
    div: (lhs, rhs) => mod(lhs * invert(rhs, ORDER), ORDER),
    // Same as above, but doesn't normalize
    sqrN: (num) => num * num,
    addN: (lhs, rhs) => lhs + rhs,
    subN: (lhs, rhs) => lhs - rhs,
    mulN: (lhs, rhs) => lhs * rhs,
    inv: (num) => invert(num, ORDER),
    sqrt: _sqrt || ((n) => {
      if (!sqrtP)
        sqrtP = FpSqrt(ORDER);
      return sqrtP(f, n);
    }),
    toBytes: (num) => isLE2 ? numberToBytesLE(num, BYTES) : numberToBytesBE(num, BYTES),
    fromBytes: (bytes, skipValidation = true) => {
      if (allowedLengths) {
        if (!allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
          throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
        }
        const padded = new Uint8Array(BYTES);
        padded.set(bytes, isLE2 ? 0 : padded.length - bytes.length);
        bytes = padded;
      }
      if (bytes.length !== BYTES)
        throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
      let scalar = isLE2 ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
      if (modFromBytes)
        scalar = mod(scalar, ORDER);
      if (!skipValidation) {
        if (!f.isValid(scalar))
          throw new Error("invalid field element: outside of range 0..ORDER");
      }
      return scalar;
    },
    // TODO: we don't need it here, move out to separate fn
    invertBatch: (lst) => FpInvertBatch(f, lst),
    // We can't move this out because Fp6, Fp12 implement it
    // and it's unclear what to return in there.
    cmov: (a, b, c) => c ? b : a
  });
  return Object.freeze(f);
}
function getFieldBytesLength(fieldOrder) {
  if (typeof fieldOrder !== "bigint")
    throw new Error("field order must be bigint");
  const bitLength = fieldOrder.toString(2).length;
  return Math.ceil(bitLength / 8);
}
function getMinHashLength(fieldOrder) {
  const length = getFieldBytesLength(fieldOrder);
  return length + Math.ceil(length / 2);
}
function mapHashToField(key, fieldOrder, isLE2 = false) {
  const len = key.length;
  const fieldLen = getFieldBytesLength(fieldOrder);
  const minLen = getMinHashLength(fieldOrder);
  if (len < 16 || len < minLen || len > 1024)
    throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
  const num = isLE2 ? bytesToNumberLE(key) : bytesToNumberBE(key);
  const reduced = mod(num, fieldOrder - _1n2) + _1n2;
  return isLE2 ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
}

// node_modules/@noble/curves/esm/abstract/curve.js
var _0n3 = BigInt(0);
var _1n3 = BigInt(1);
function negateCt(condition, item) {
  const neg = item.negate();
  return condition ? neg : item;
}
function normalizeZ(c, points) {
  const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
  return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
}
function validateW(W, bits) {
  if (!Number.isSafeInteger(W) || W <= 0 || W > bits)
    throw new Error("invalid window size, expected [1.." + bits + "], got W=" + W);
}
function calcWOpts(W, scalarBits) {
  validateW(W, scalarBits);
  const windows = Math.ceil(scalarBits / W) + 1;
  const windowSize = 2 ** (W - 1);
  const maxNumber = 2 ** W;
  const mask = bitMask(W);
  const shiftBy = BigInt(W);
  return { windows, windowSize, mask, maxNumber, shiftBy };
}
function calcOffsets(n, window, wOpts) {
  const { windowSize, mask, maxNumber, shiftBy } = wOpts;
  let wbits = Number(n & mask);
  let nextN = n >> shiftBy;
  if (wbits > windowSize) {
    wbits -= maxNumber;
    nextN += _1n3;
  }
  const offsetStart = window * windowSize;
  const offset = offsetStart + Math.abs(wbits) - 1;
  const isZero = wbits === 0;
  const isNeg = wbits < 0;
  const isNegF = window % 2 !== 0;
  const offsetF = offsetStart;
  return { nextN, offset, isZero, isNeg, isNegF, offsetF };
}
function validateMSMPoints(points, c) {
  if (!Array.isArray(points))
    throw new Error("array expected");
  points.forEach((p, i) => {
    if (!(p instanceof c))
      throw new Error("invalid point at index " + i);
  });
}
function validateMSMScalars(scalars, field) {
  if (!Array.isArray(scalars))
    throw new Error("array of scalars expected");
  scalars.forEach((s, i) => {
    if (!field.isValid(s))
      throw new Error("invalid scalar at index " + i);
  });
}
var pointPrecomputes = /* @__PURE__ */ new WeakMap();
var pointWindowSizes = /* @__PURE__ */ new WeakMap();
function getW(P) {
  return pointWindowSizes.get(P) || 1;
}
function assert0(n) {
  if (n !== _0n3)
    throw new Error("invalid wNAF");
}
var wNAF = class {
  // Parametrized with a given Point class (not individual point)
  constructor(Point, bits) {
    this.BASE = Point.BASE;
    this.ZERO = Point.ZERO;
    this.Fn = Point.Fn;
    this.bits = bits;
  }
  // non-const time multiplication ladder
  _unsafeLadder(elm, n, p = this.ZERO) {
    let d = elm;
    while (n > _0n3) {
      if (n & _1n3)
        p = p.add(d);
      d = d.double();
      n >>= _1n3;
    }
    return p;
  }
  /**
   * Creates a wNAF precomputation window. Used for caching.
   * Default window size is set by `utils.precompute()` and is equal to 8.
   * Number of precomputed points depends on the curve size:
   * 2^(𝑊−1) * (Math.ceil(𝑛 / 𝑊) + 1), where:
   * - 𝑊 is the window size
   * - 𝑛 is the bitlength of the curve order.
   * For a 256-bit curve and window size 8, the number of precomputed points is 128 * 33 = 4224.
   * @param point Point instance
   * @param W window size
   * @returns precomputed point tables flattened to a single array
   */
  precomputeWindow(point, W) {
    const { windows, windowSize } = calcWOpts(W, this.bits);
    const points = [];
    let p = point;
    let base = p;
    for (let window = 0; window < windows; window++) {
      base = p;
      points.push(base);
      for (let i = 1; i < windowSize; i++) {
        base = base.add(p);
        points.push(base);
      }
      p = base.double();
    }
    return points;
  }
  /**
   * Implements ec multiplication using precomputed tables and w-ary non-adjacent form.
   * More compact implementation:
   * https://github.com/paulmillr/noble-secp256k1/blob/47cb1669b6e506ad66b35fe7d76132ae97465da2/index.ts#L502-L541
   * @returns real and fake (for const-time) points
   */
  wNAF(W, precomputes, n) {
    if (!this.Fn.isValid(n))
      throw new Error("invalid scalar");
    let p = this.ZERO;
    let f = this.BASE;
    const wo = calcWOpts(W, this.bits);
    for (let window = 0; window < wo.windows; window++) {
      const { nextN, offset, isZero, isNeg, isNegF, offsetF } = calcOffsets(n, window, wo);
      n = nextN;
      if (isZero) {
        f = f.add(negateCt(isNegF, precomputes[offsetF]));
      } else {
        p = p.add(negateCt(isNeg, precomputes[offset]));
      }
    }
    assert0(n);
    return { p, f };
  }
  /**
   * Implements ec unsafe (non const-time) multiplication using precomputed tables and w-ary non-adjacent form.
   * @param acc accumulator point to add result of multiplication
   * @returns point
   */
  wNAFUnsafe(W, precomputes, n, acc = this.ZERO) {
    const wo = calcWOpts(W, this.bits);
    for (let window = 0; window < wo.windows; window++) {
      if (n === _0n3)
        break;
      const { nextN, offset, isZero, isNeg } = calcOffsets(n, window, wo);
      n = nextN;
      if (isZero) {
        continue;
      } else {
        const item = precomputes[offset];
        acc = acc.add(isNeg ? item.negate() : item);
      }
    }
    assert0(n);
    return acc;
  }
  getPrecomputes(W, point, transform) {
    let comp = pointPrecomputes.get(point);
    if (!comp) {
      comp = this.precomputeWindow(point, W);
      if (W !== 1) {
        if (typeof transform === "function")
          comp = transform(comp);
        pointPrecomputes.set(point, comp);
      }
    }
    return comp;
  }
  cached(point, scalar, transform) {
    const W = getW(point);
    return this.wNAF(W, this.getPrecomputes(W, point, transform), scalar);
  }
  unsafe(point, scalar, transform, prev) {
    const W = getW(point);
    if (W === 1)
      return this._unsafeLadder(point, scalar, prev);
    return this.wNAFUnsafe(W, this.getPrecomputes(W, point, transform), scalar, prev);
  }
  // We calculate precomputes for elliptic curve point multiplication
  // using windowed method. This specifies window size and
  // stores precomputed values. Usually only base point would be precomputed.
  createCache(P, W) {
    validateW(W, this.bits);
    pointWindowSizes.set(P, W);
    pointPrecomputes.delete(P);
  }
  hasCache(elm) {
    return getW(elm) !== 1;
  }
};
function mulEndoUnsafe(Point, point, k1, k2) {
  let acc = point;
  let p1 = Point.ZERO;
  let p2 = Point.ZERO;
  while (k1 > _0n3 || k2 > _0n3) {
    if (k1 & _1n3)
      p1 = p1.add(acc);
    if (k2 & _1n3)
      p2 = p2.add(acc);
    acc = acc.double();
    k1 >>= _1n3;
    k2 >>= _1n3;
  }
  return { p1, p2 };
}
function pippenger(c, fieldN, points, scalars) {
  validateMSMPoints(points, c);
  validateMSMScalars(scalars, fieldN);
  const plength = points.length;
  const slength = scalars.length;
  if (plength !== slength)
    throw new Error("arrays of points and scalars must have equal length");
  const zero = c.ZERO;
  const wbits = bitLen(BigInt(plength));
  let windowSize = 1;
  if (wbits > 12)
    windowSize = wbits - 3;
  else if (wbits > 4)
    windowSize = wbits - 2;
  else if (wbits > 0)
    windowSize = 2;
  const MASK = bitMask(windowSize);
  const buckets = new Array(Number(MASK) + 1).fill(zero);
  const lastBits = Math.floor((fieldN.BITS - 1) / windowSize) * windowSize;
  let sum = zero;
  for (let i = lastBits; i >= 0; i -= windowSize) {
    buckets.fill(zero);
    for (let j = 0; j < slength; j++) {
      const scalar = scalars[j];
      const wbits2 = Number(scalar >> BigInt(i) & MASK);
      buckets[wbits2] = buckets[wbits2].add(points[j]);
    }
    let resI = zero;
    for (let j = buckets.length - 1, sumI = zero; j > 0; j--) {
      sumI = sumI.add(buckets[j]);
      resI = resI.add(sumI);
    }
    sum = sum.add(resI);
    if (i !== 0)
      for (let j = 0; j < windowSize; j++)
        sum = sum.double();
  }
  return sum;
}
function createField(order, field, isLE2) {
  if (field) {
    if (field.ORDER !== order)
      throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
    validateField(field);
    return field;
  } else {
    return Field(order, { isLE: isLE2 });
  }
}
function _createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
  if (FpFnLE === void 0)
    FpFnLE = type === "edwards";
  if (!CURVE || typeof CURVE !== "object")
    throw new Error(`expected valid ${type} CURVE object`);
  for (const p of ["p", "n", "h"]) {
    const val = CURVE[p];
    if (!(typeof val === "bigint" && val > _0n3))
      throw new Error(`CURVE.${p} must be positive bigint`);
  }
  const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
  const Fn = createField(CURVE.n, curveOpts.Fn, FpFnLE);
  const _b = type === "weierstrass" ? "b" : "d";
  const params = ["Gx", "Gy", "a", _b];
  for (const p of params) {
    if (!Fp.isValid(CURVE[p]))
      throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
  }
  CURVE = Object.freeze(Object.assign({}, CURVE));
  return { CURVE, Fp, Fn };
}

// node_modules/@noble/curves/esm/abstract/weierstrass.js
var divNearest = (num, den) => (num + (num >= 0 ? den : -den) / _2n2) / den;
function _splitEndoScalar(k, basis, n) {
  const [[a1, b1], [a2, b2]] = basis;
  const c1 = divNearest(b2 * k, n);
  const c2 = divNearest(-b1 * k, n);
  let k1 = k - c1 * a1 - c2 * a2;
  let k2 = -c1 * b1 - c2 * b2;
  const k1neg = k1 < _0n4;
  const k2neg = k2 < _0n4;
  if (k1neg)
    k1 = -k1;
  if (k2neg)
    k2 = -k2;
  const MAX_NUM = bitMask(Math.ceil(bitLen(n) / 2)) + _1n4;
  if (k1 < _0n4 || k1 >= MAX_NUM || k2 < _0n4 || k2 >= MAX_NUM) {
    throw new Error("splitScalar (endomorphism): failed, k=" + k);
  }
  return { k1neg, k1, k2neg, k2 };
}
function validateSigFormat(format) {
  if (!["compact", "recovered", "der"].includes(format))
    throw new Error('Signature format must be "compact", "recovered", or "der"');
  return format;
}
function validateSigOpts(opts, def) {
  const optsn = {};
  for (let optName of Object.keys(def)) {
    optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
  }
  _abool2(optsn.lowS, "lowS");
  _abool2(optsn.prehash, "prehash");
  if (optsn.format !== void 0)
    validateSigFormat(optsn.format);
  return optsn;
}
var DERErr = class extends Error {
  constructor(m = "") {
    super(m);
  }
};
var DER = {
  // asn.1 DER encoding utils
  Err: DERErr,
  // Basic building block is TLV (Tag-Length-Value)
  _tlv: {
    encode: (tag, data) => {
      const { Err: E2 } = DER;
      if (tag < 0 || tag > 256)
        throw new E2("tlv.encode: wrong tag");
      if (data.length & 1)
        throw new E2("tlv.encode: unpadded data");
      const dataLen = data.length / 2;
      const len = numberToHexUnpadded(dataLen);
      if (len.length / 2 & 128)
        throw new E2("tlv.encode: long form length too big");
      const lenLen = dataLen > 127 ? numberToHexUnpadded(len.length / 2 | 128) : "";
      const t = numberToHexUnpadded(tag);
      return t + lenLen + len + data;
    },
    // v - value, l - left bytes (unparsed)
    decode(tag, data) {
      const { Err: E2 } = DER;
      let pos = 0;
      if (tag < 0 || tag > 256)
        throw new E2("tlv.encode: wrong tag");
      if (data.length < 2 || data[pos++] !== tag)
        throw new E2("tlv.decode: wrong tlv");
      const first = data[pos++];
      const isLong = !!(first & 128);
      let length = 0;
      if (!isLong)
        length = first;
      else {
        const lenLen = first & 127;
        if (!lenLen)
          throw new E2("tlv.decode(long): indefinite length not supported");
        if (lenLen > 4)
          throw new E2("tlv.decode(long): byte length is too big");
        const lengthBytes = data.subarray(pos, pos + lenLen);
        if (lengthBytes.length !== lenLen)
          throw new E2("tlv.decode: length bytes not complete");
        if (lengthBytes[0] === 0)
          throw new E2("tlv.decode(long): zero leftmost byte");
        for (const b of lengthBytes)
          length = length << 8 | b;
        pos += lenLen;
        if (length < 128)
          throw new E2("tlv.decode(long): not minimal encoding");
      }
      const v = data.subarray(pos, pos + length);
      if (v.length !== length)
        throw new E2("tlv.decode: wrong value length");
      return { v, l: data.subarray(pos + length) };
    }
  },
  // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
  // since we always use positive integers here. It must always be empty:
  // - add zero byte if exists
  // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
  _int: {
    encode(num) {
      const { Err: E2 } = DER;
      if (num < _0n4)
        throw new E2("integer: negative integers are not allowed");
      let hex2 = numberToHexUnpadded(num);
      if (Number.parseInt(hex2[0], 16) & 8)
        hex2 = "00" + hex2;
      if (hex2.length & 1)
        throw new E2("unexpected DER parsing assertion: unpadded hex");
      return hex2;
    },
    decode(data) {
      const { Err: E2 } = DER;
      if (data[0] & 128)
        throw new E2("invalid signature integer: negative");
      if (data[0] === 0 && !(data[1] & 128))
        throw new E2("invalid signature integer: unnecessary leading zero");
      return bytesToNumberBE(data);
    }
  },
  toSig(hex2) {
    const { Err: E2, _int: int2, _tlv: tlv } = DER;
    const data = ensureBytes("signature", hex2);
    const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
    if (seqLeftBytes.length)
      throw new E2("invalid signature: left bytes after parsing");
    const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
    const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
    if (sLeftBytes.length)
      throw new E2("invalid signature: left bytes after parsing");
    return { r: int2.decode(rBytes), s: int2.decode(sBytes) };
  },
  hexFromSig(sig) {
    const { _tlv: tlv, _int: int2 } = DER;
    const rs = tlv.encode(2, int2.encode(sig.r));
    const ss = tlv.encode(2, int2.encode(sig.s));
    const seq = rs + ss;
    return tlv.encode(48, seq);
  }
};
var _0n4 = BigInt(0);
var _1n4 = BigInt(1);
var _2n2 = BigInt(2);
var _3n2 = BigInt(3);
var _4n2 = BigInt(4);
function _normFnElement(Fn, key) {
  const { BYTES: expected } = Fn;
  let num;
  if (typeof key === "bigint") {
    num = key;
  } else {
    let bytes = ensureBytes("private key", key);
    try {
      num = Fn.fromBytes(bytes);
    } catch (error) {
      throw new Error(`invalid private key: expected ui8a of size ${expected}, got ${typeof key}`);
    }
  }
  if (!Fn.isValidNot0(num))
    throw new Error("invalid private key: out of range [1..N-1]");
  return num;
}
function weierstrassN(params, extraOpts = {}) {
  const validated = _createCurveFields("weierstrass", params, extraOpts);
  const { Fp, Fn } = validated;
  let CURVE = validated.CURVE;
  const { h: cofactor, n: CURVE_ORDER } = CURVE;
  _validateObject(extraOpts, {}, {
    allowInfinityPoint: "boolean",
    clearCofactor: "function",
    isTorsionFree: "function",
    fromBytes: "function",
    toBytes: "function",
    endo: "object",
    wrapPrivateKey: "boolean"
  });
  const { endo } = extraOpts;
  if (endo) {
    if (!Fp.is0(CURVE.a) || typeof endo.beta !== "bigint" || !Array.isArray(endo.basises)) {
      throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    }
  }
  const lengths = getWLengths(Fp, Fn);
  function assertCompressionIsSupported() {
    if (!Fp.isOdd)
      throw new Error("compression is not supported: Field does not have .isOdd()");
  }
  function pointToBytes(_c, point, isCompressed) {
    const { x, y } = point.toAffine();
    const bx = Fp.toBytes(x);
    _abool2(isCompressed, "isCompressed");
    if (isCompressed) {
      assertCompressionIsSupported();
      const hasEvenY = !Fp.isOdd(y);
      return concatBytes(pprefix(hasEvenY), bx);
    } else {
      return concatBytes(Uint8Array.of(4), bx, Fp.toBytes(y));
    }
  }
  function pointFromBytes(bytes) {
    _abytes2(bytes, void 0, "Point");
    const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
    const length = bytes.length;
    const head = bytes[0];
    const tail = bytes.subarray(1);
    if (length === comp && (head === 2 || head === 3)) {
      const x = Fp.fromBytes(tail);
      if (!Fp.isValid(x))
        throw new Error("bad point: is not on curve, wrong x");
      const y2 = weierstrassEquation(x);
      let y;
      try {
        y = Fp.sqrt(y2);
      } catch (sqrtError) {
        const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
        throw new Error("bad point: is not on curve, sqrt error" + err);
      }
      assertCompressionIsSupported();
      const isYOdd = Fp.isOdd(y);
      const isHeadOdd = (head & 1) === 1;
      if (isHeadOdd !== isYOdd)
        y = Fp.neg(y);
      return { x, y };
    } else if (length === uncomp && head === 4) {
      const L = Fp.BYTES;
      const x = Fp.fromBytes(tail.subarray(0, L));
      const y = Fp.fromBytes(tail.subarray(L, L * 2));
      if (!isValidXY(x, y))
        throw new Error("bad point: is not on curve");
      return { x, y };
    } else {
      throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
    }
  }
  const encodePoint = extraOpts.toBytes || pointToBytes;
  const decodePoint = extraOpts.fromBytes || pointFromBytes;
  function weierstrassEquation(x) {
    const x2 = Fp.sqr(x);
    const x3 = Fp.mul(x2, x);
    return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
  }
  function isValidXY(x, y) {
    const left = Fp.sqr(y);
    const right = weierstrassEquation(x);
    return Fp.eql(left, right);
  }
  if (!isValidXY(CURVE.Gx, CURVE.Gy))
    throw new Error("bad curve params: generator point");
  const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n2);
  const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
  if (Fp.is0(Fp.add(_4a3, _27b2)))
    throw new Error("bad curve params: a or b");
  function acoord(title, n, banZero = false) {
    if (!Fp.isValid(n) || banZero && Fp.is0(n))
      throw new Error(`bad point coordinate ${title}`);
    return n;
  }
  function aprjpoint(other) {
    if (!(other instanceof Point))
      throw new Error("ProjectivePoint expected");
  }
  function splitEndoScalarN(k) {
    if (!endo || !endo.basises)
      throw new Error("no endo");
    return _splitEndoScalar(k, endo.basises, Fn.ORDER);
  }
  const toAffineMemo = memoized((p, iz) => {
    const { X, Y, Z } = p;
    if (Fp.eql(Z, Fp.ONE))
      return { x: X, y: Y };
    const is0 = p.is0();
    if (iz == null)
      iz = is0 ? Fp.ONE : Fp.inv(Z);
    const x = Fp.mul(X, iz);
    const y = Fp.mul(Y, iz);
    const zz = Fp.mul(Z, iz);
    if (is0)
      return { x: Fp.ZERO, y: Fp.ZERO };
    if (!Fp.eql(zz, Fp.ONE))
      throw new Error("invZ was invalid");
    return { x, y };
  });
  const assertValidMemo = memoized((p) => {
    if (p.is0()) {
      if (extraOpts.allowInfinityPoint && !Fp.is0(p.Y))
        return;
      throw new Error("bad point: ZERO");
    }
    const { x, y } = p.toAffine();
    if (!Fp.isValid(x) || !Fp.isValid(y))
      throw new Error("bad point: x or y not field elements");
    if (!isValidXY(x, y))
      throw new Error("bad point: equation left != right");
    if (!p.isTorsionFree())
      throw new Error("bad point: not in prime-order subgroup");
    return true;
  });
  function finishEndo(endoBeta, k1p, k2p, k1neg, k2neg) {
    k2p = new Point(Fp.mul(k2p.X, endoBeta), k2p.Y, k2p.Z);
    k1p = negateCt(k1neg, k1p);
    k2p = negateCt(k2neg, k2p);
    return k1p.add(k2p);
  }
  class Point {
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    constructor(X, Y, Z) {
      this.X = acoord("x", X);
      this.Y = acoord("y", Y, true);
      this.Z = acoord("z", Z);
      Object.freeze(this);
    }
    static CURVE() {
      return CURVE;
    }
    /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
    static fromAffine(p) {
      const { x, y } = p || {};
      if (!p || !Fp.isValid(x) || !Fp.isValid(y))
        throw new Error("invalid affine point");
      if (p instanceof Point)
        throw new Error("projective point not allowed");
      if (Fp.is0(x) && Fp.is0(y))
        return Point.ZERO;
      return new Point(x, y, Fp.ONE);
    }
    static fromBytes(bytes) {
      const P = Point.fromAffine(decodePoint(_abytes2(bytes, void 0, "point")));
      P.assertValidity();
      return P;
    }
    static fromHex(hex2) {
      return Point.fromBytes(ensureBytes("pointHex", hex2));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    /**
     *
     * @param windowSize
     * @param isLazy true will defer table computation until the first multiplication
     * @returns
     */
    precompute(windowSize = 8, isLazy = true) {
      wnaf.createCache(this, windowSize);
      if (!isLazy)
        this.multiply(_3n2);
      return this;
    }
    // TODO: return `this`
    /** A point on curve is valid if it conforms to equation. */
    assertValidity() {
      assertValidMemo(this);
    }
    hasEvenY() {
      const { y } = this.toAffine();
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
      return !Fp.isOdd(y);
    }
    /** Compare one point to another. */
    equals(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
      const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
      return U1 && U2;
    }
    /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
    negate() {
      return new Point(this.X, Fp.neg(this.Y), this.Z);
    }
    // Renes-Costello-Batina exception-free doubling formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 3
    // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
    double() {
      const { a, b } = CURVE;
      const b3 = Fp.mul(b, _3n2);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      let t0 = Fp.mul(X1, X1);
      let t1 = Fp.mul(Y1, Y1);
      let t2 = Fp.mul(Z1, Z1);
      let t3 = Fp.mul(X1, Y1);
      t3 = Fp.add(t3, t3);
      Z3 = Fp.mul(X1, Z1);
      Z3 = Fp.add(Z3, Z3);
      X3 = Fp.mul(a, Z3);
      Y3 = Fp.mul(b3, t2);
      Y3 = Fp.add(X3, Y3);
      X3 = Fp.sub(t1, Y3);
      Y3 = Fp.add(t1, Y3);
      Y3 = Fp.mul(X3, Y3);
      X3 = Fp.mul(t3, X3);
      Z3 = Fp.mul(b3, Z3);
      t2 = Fp.mul(a, t2);
      t3 = Fp.sub(t0, t2);
      t3 = Fp.mul(a, t3);
      t3 = Fp.add(t3, Z3);
      Z3 = Fp.add(t0, t0);
      t0 = Fp.add(Z3, t0);
      t0 = Fp.add(t0, t2);
      t0 = Fp.mul(t0, t3);
      Y3 = Fp.add(Y3, t0);
      t2 = Fp.mul(Y1, Z1);
      t2 = Fp.add(t2, t2);
      t0 = Fp.mul(t2, t3);
      X3 = Fp.sub(X3, t0);
      Z3 = Fp.mul(t2, t1);
      Z3 = Fp.add(Z3, Z3);
      Z3 = Fp.add(Z3, Z3);
      return new Point(X3, Y3, Z3);
    }
    // Renes-Costello-Batina exception-free addition formula.
    // There is 30% faster Jacobian formula, but it is not complete.
    // https://eprint.iacr.org/2015/1060, algorithm 1
    // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
    add(other) {
      aprjpoint(other);
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = other;
      let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
      const a = CURVE.a;
      const b3 = Fp.mul(CURVE.b, _3n2);
      let t0 = Fp.mul(X1, X2);
      let t1 = Fp.mul(Y1, Y2);
      let t2 = Fp.mul(Z1, Z2);
      let t3 = Fp.add(X1, Y1);
      let t4 = Fp.add(X2, Y2);
      t3 = Fp.mul(t3, t4);
      t4 = Fp.add(t0, t1);
      t3 = Fp.sub(t3, t4);
      t4 = Fp.add(X1, Z1);
      let t5 = Fp.add(X2, Z2);
      t4 = Fp.mul(t4, t5);
      t5 = Fp.add(t0, t2);
      t4 = Fp.sub(t4, t5);
      t5 = Fp.add(Y1, Z1);
      X3 = Fp.add(Y2, Z2);
      t5 = Fp.mul(t5, X3);
      X3 = Fp.add(t1, t2);
      t5 = Fp.sub(t5, X3);
      Z3 = Fp.mul(a, t4);
      X3 = Fp.mul(b3, t2);
      Z3 = Fp.add(X3, Z3);
      X3 = Fp.sub(t1, Z3);
      Z3 = Fp.add(t1, Z3);
      Y3 = Fp.mul(X3, Z3);
      t1 = Fp.add(t0, t0);
      t1 = Fp.add(t1, t0);
      t2 = Fp.mul(a, t2);
      t4 = Fp.mul(b3, t4);
      t1 = Fp.add(t1, t2);
      t2 = Fp.sub(t0, t2);
      t2 = Fp.mul(a, t2);
      t4 = Fp.add(t4, t2);
      t0 = Fp.mul(t1, t4);
      Y3 = Fp.add(Y3, t0);
      t0 = Fp.mul(t5, t4);
      X3 = Fp.mul(t3, X3);
      X3 = Fp.sub(X3, t0);
      t0 = Fp.mul(t3, t1);
      Z3 = Fp.mul(t5, Z3);
      Z3 = Fp.add(Z3, t0);
      return new Point(X3, Y3, Z3);
    }
    subtract(other) {
      return this.add(other.negate());
    }
    is0() {
      return this.equals(Point.ZERO);
    }
    /**
     * Constant time multiplication.
     * Uses wNAF method. Windowed method may be 10% faster,
     * but takes 2x longer to generate and consumes 2x memory.
     * Uses precomputes when available.
     * Uses endomorphism for Koblitz curves.
     * @param scalar by which the point would be multiplied
     * @returns New point
     */
    multiply(scalar) {
      const { endo: endo2 } = extraOpts;
      if (!Fn.isValidNot0(scalar))
        throw new Error("invalid scalar: out of range");
      let point, fake;
      const mul = (n) => wnaf.cached(this, n, (p) => normalizeZ(Point, p));
      if (endo2) {
        const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(scalar);
        const { p: k1p, f: k1f } = mul(k1);
        const { p: k2p, f: k2f } = mul(k2);
        fake = k1f.add(k2f);
        point = finishEndo(endo2.beta, k1p, k2p, k1neg, k2neg);
      } else {
        const { p, f } = mul(scalar);
        point = p;
        fake = f;
      }
      return normalizeZ(Point, [point, fake])[0];
    }
    /**
     * Non-constant-time multiplication. Uses double-and-add algorithm.
     * It's faster, but should only be used when you don't care about
     * an exposed secret key e.g. sig verification, which works over *public* keys.
     */
    multiplyUnsafe(sc) {
      const { endo: endo2 } = extraOpts;
      const p = this;
      if (!Fn.isValid(sc))
        throw new Error("invalid scalar: out of range");
      if (sc === _0n4 || p.is0())
        return Point.ZERO;
      if (sc === _1n4)
        return p;
      if (wnaf.hasCache(this))
        return this.multiply(sc);
      if (endo2) {
        const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(sc);
        const { p1, p2 } = mulEndoUnsafe(Point, p, k1, k2);
        return finishEndo(endo2.beta, p1, p2, k1neg, k2neg);
      } else {
        return wnaf.unsafe(p, sc);
      }
    }
    multiplyAndAddUnsafe(Q, a, b) {
      const sum = this.multiplyUnsafe(a).add(Q.multiplyUnsafe(b));
      return sum.is0() ? void 0 : sum;
    }
    /**
     * Converts Projective point to affine (x, y) coordinates.
     * @param invertedZ Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
     */
    toAffine(invertedZ) {
      return toAffineMemo(this, invertedZ);
    }
    /**
     * Checks whether Point is free of torsion elements (is in prime subgroup).
     * Always torsion-free for cofactor=1 curves.
     */
    isTorsionFree() {
      const { isTorsionFree } = extraOpts;
      if (cofactor === _1n4)
        return true;
      if (isTorsionFree)
        return isTorsionFree(Point, this);
      return wnaf.unsafe(this, CURVE_ORDER).is0();
    }
    clearCofactor() {
      const { clearCofactor } = extraOpts;
      if (cofactor === _1n4)
        return this;
      if (clearCofactor)
        return clearCofactor(Point, this);
      return cofactor < Fn.ORDER ? this.multiplyUnsafe(cofactor) : wnaf._unsafeLadder(this, cofactor);
    }
    isSmallOrder() {
      return this.clearCofactor().is0();
    }
    toBytes(isCompressed = true) {
      _abool2(isCompressed, "isCompressed");
      this.assertValidity();
      return encodePoint(Point, this, isCompressed);
    }
    toHex(isCompressed = true) {
      return bytesToHex(this.toBytes(isCompressed));
    }
    toString() {
      return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
    }
    // TODO: remove
    get px() {
      return this.X;
    }
    get py() {
      return this.X;
    }
    get pz() {
      return this.Z;
    }
    toRawBytes(isCompressed = true) {
      return this.toBytes(isCompressed);
    }
    _setWindowSize(windowSize) {
      this.precompute(windowSize);
    }
    static normalizeZ(points) {
      return normalizeZ(Point, points);
    }
    static msm(points, scalars) {
      return pippenger(Point, Fn, points, scalars);
    }
    static fromPrivateKey(privateKey) {
      return Point.BASE.multiply(_normFnElement(Fn, privateKey));
    }
  }
  Point.BASE = new Point(CURVE.Gx, CURVE.Gy, Fp.ONE);
  Point.ZERO = new Point(Fp.ZERO, Fp.ONE, Fp.ZERO);
  Point.Fp = Fp;
  Point.Fn = Fn;
  const bits = Fn.BITS;
  const wnaf = new wNAF(Point, extraOpts.endo ? Math.ceil(bits / 2) : bits);
  Point.BASE.precompute(8);
  return Point;
}
function pprefix(hasEvenY) {
  return Uint8Array.of(hasEvenY ? 2 : 3);
}
function getWLengths(Fp, Fn) {
  return {
    secretKey: Fn.BYTES,
    publicKey: 1 + Fp.BYTES,
    publicKeyUncompressed: 1 + 2 * Fp.BYTES,
    publicKeyHasPrefix: true,
    signature: 2 * Fn.BYTES
  };
}
function ecdh(Point, ecdhOpts = {}) {
  const { Fn } = Point;
  const randomBytes_ = ecdhOpts.randomBytes || randomBytes;
  const lengths = Object.assign(getWLengths(Point.Fp, Fn), { seed: getMinHashLength(Fn.ORDER) });
  function isValidSecretKey(secretKey) {
    try {
      return !!_normFnElement(Fn, secretKey);
    } catch (error) {
      return false;
    }
  }
  function isValidPublicKey(publicKey, isCompressed) {
    const { publicKey: comp, publicKeyUncompressed } = lengths;
    try {
      const l = publicKey.length;
      if (isCompressed === true && l !== comp)
        return false;
      if (isCompressed === false && l !== publicKeyUncompressed)
        return false;
      return !!Point.fromBytes(publicKey);
    } catch (error) {
      return false;
    }
  }
  function randomSecretKey(seed = randomBytes_(lengths.seed)) {
    return mapHashToField(_abytes2(seed, lengths.seed, "seed"), Fn.ORDER);
  }
  function getPublicKey(secretKey, isCompressed = true) {
    return Point.BASE.multiply(_normFnElement(Fn, secretKey)).toBytes(isCompressed);
  }
  function keygen(seed) {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  }
  function isProbPub(item) {
    if (typeof item === "bigint")
      return false;
    if (item instanceof Point)
      return true;
    const { secretKey, publicKey, publicKeyUncompressed } = lengths;
    if (Fn.allowedLengths || secretKey === publicKey)
      return void 0;
    const l = ensureBytes("key", item).length;
    return l === publicKey || l === publicKeyUncompressed;
  }
  function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
    if (isProbPub(secretKeyA) === true)
      throw new Error("first arg must be private key");
    if (isProbPub(publicKeyB) === false)
      throw new Error("second arg must be public key");
    const s = _normFnElement(Fn, secretKeyA);
    const b = Point.fromHex(publicKeyB);
    return b.multiply(s).toBytes(isCompressed);
  }
  const utils = {
    isValidSecretKey,
    isValidPublicKey,
    randomSecretKey,
    // TODO: remove
    isValidPrivateKey: isValidSecretKey,
    randomPrivateKey: randomSecretKey,
    normPrivateKeyToScalar: (key) => _normFnElement(Fn, key),
    precompute(windowSize = 8, point = Point.BASE) {
      return point.precompute(windowSize, false);
    }
  };
  return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point, utils, lengths });
}
function ecdsa(Point, hash, ecdsaOpts = {}) {
  ahash(hash);
  _validateObject(ecdsaOpts, {}, {
    hmac: "function",
    lowS: "boolean",
    randomBytes: "function",
    bits2int: "function",
    bits2int_modN: "function"
  });
  const randomBytes2 = ecdsaOpts.randomBytes || randomBytes;
  const hmac2 = ecdsaOpts.hmac || ((key, ...msgs) => hmac(hash, key, concatBytes(...msgs)));
  const { Fp, Fn } = Point;
  const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn;
  const { keygen, getPublicKey, getSharedSecret, utils, lengths } = ecdh(Point, ecdsaOpts);
  const defaultSigOpts = {
    prehash: false,
    lowS: typeof ecdsaOpts.lowS === "boolean" ? ecdsaOpts.lowS : false,
    format: void 0,
    //'compact' as ECDSASigFormat,
    extraEntropy: false
  };
  const defaultSigOpts_format = "compact";
  function isBiggerThanHalfOrder(number) {
    const HALF = CURVE_ORDER >> _1n4;
    return number > HALF;
  }
  function validateRS(title, num) {
    if (!Fn.isValidNot0(num))
      throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
    return num;
  }
  function validateSigLength(bytes, format) {
    validateSigFormat(format);
    const size = lengths.signature;
    const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
    return _abytes2(bytes, sizer, `${format} signature`);
  }
  class Signature {
    constructor(r, s, recovery) {
      this.r = validateRS("r", r);
      this.s = validateRS("s", s);
      if (recovery != null)
        this.recovery = recovery;
      Object.freeze(this);
    }
    static fromBytes(bytes, format = defaultSigOpts_format) {
      validateSigLength(bytes, format);
      let recid;
      if (format === "der") {
        const { r: r2, s: s2 } = DER.toSig(_abytes2(bytes));
        return new Signature(r2, s2);
      }
      if (format === "recovered") {
        recid = bytes[0];
        format = "compact";
        bytes = bytes.subarray(1);
      }
      const L = Fn.BYTES;
      const r = bytes.subarray(0, L);
      const s = bytes.subarray(L, L * 2);
      return new Signature(Fn.fromBytes(r), Fn.fromBytes(s), recid);
    }
    static fromHex(hex2, format) {
      return this.fromBytes(hexToBytes(hex2), format);
    }
    addRecoveryBit(recovery) {
      return new Signature(this.r, this.s, recovery);
    }
    recoverPublicKey(messageHash) {
      const FIELD_ORDER = Fp.ORDER;
      const { r, s, recovery: rec } = this;
      if (rec == null || ![0, 1, 2, 3].includes(rec))
        throw new Error("recovery id invalid");
      const hasCofactor = CURVE_ORDER * _2n2 < FIELD_ORDER;
      if (hasCofactor && rec > 1)
        throw new Error("recovery id is ambiguous for h>1 curve");
      const radj = rec === 2 || rec === 3 ? r + CURVE_ORDER : r;
      if (!Fp.isValid(radj))
        throw new Error("recovery id 2 or 3 invalid");
      const x = Fp.toBytes(radj);
      const R = Point.fromBytes(concatBytes(pprefix((rec & 1) === 0), x));
      const ir = Fn.inv(radj);
      const h = bits2int_modN(ensureBytes("msgHash", messageHash));
      const u1 = Fn.create(-h * ir);
      const u2 = Fn.create(s * ir);
      const Q = Point.BASE.multiplyUnsafe(u1).add(R.multiplyUnsafe(u2));
      if (Q.is0())
        throw new Error("point at infinify");
      Q.assertValidity();
      return Q;
    }
    // Signatures should be low-s, to prevent malleability.
    hasHighS() {
      return isBiggerThanHalfOrder(this.s);
    }
    toBytes(format = defaultSigOpts_format) {
      validateSigFormat(format);
      if (format === "der")
        return hexToBytes(DER.hexFromSig(this));
      const r = Fn.toBytes(this.r);
      const s = Fn.toBytes(this.s);
      if (format === "recovered") {
        if (this.recovery == null)
          throw new Error("recovery bit must be present");
        return concatBytes(Uint8Array.of(this.recovery), r, s);
      }
      return concatBytes(r, s);
    }
    toHex(format) {
      return bytesToHex(this.toBytes(format));
    }
    // TODO: remove
    assertValidity() {
    }
    static fromCompact(hex2) {
      return Signature.fromBytes(ensureBytes("sig", hex2), "compact");
    }
    static fromDER(hex2) {
      return Signature.fromBytes(ensureBytes("sig", hex2), "der");
    }
    normalizeS() {
      return this.hasHighS() ? new Signature(this.r, Fn.neg(this.s), this.recovery) : this;
    }
    toDERRawBytes() {
      return this.toBytes("der");
    }
    toDERHex() {
      return bytesToHex(this.toBytes("der"));
    }
    toCompactRawBytes() {
      return this.toBytes("compact");
    }
    toCompactHex() {
      return bytesToHex(this.toBytes("compact"));
    }
  }
  const bits2int = ecdsaOpts.bits2int || function bits2int_def(bytes) {
    if (bytes.length > 8192)
      throw new Error("input is too large");
    const num = bytesToNumberBE(bytes);
    const delta = bytes.length * 8 - fnBits;
    return delta > 0 ? num >> BigInt(delta) : num;
  };
  const bits2int_modN = ecdsaOpts.bits2int_modN || function bits2int_modN_def(bytes) {
    return Fn.create(bits2int(bytes));
  };
  const ORDER_MASK = bitMask(fnBits);
  function int2octets(num) {
    aInRange("num < 2^" + fnBits, num, _0n4, ORDER_MASK);
    return Fn.toBytes(num);
  }
  function validateMsgAndHash(message, prehash) {
    _abytes2(message, void 0, "message");
    return prehash ? _abytes2(hash(message), void 0, "prehashed message") : message;
  }
  function prepSig(message, privateKey, opts) {
    if (["recovered", "canonical"].some((k) => k in opts))
      throw new Error("sign() legacy options not supported");
    const { lowS, prehash, extraEntropy } = validateSigOpts(opts, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    const h1int = bits2int_modN(message);
    const d = _normFnElement(Fn, privateKey);
    const seedArgs = [int2octets(d), int2octets(h1int)];
    if (extraEntropy != null && extraEntropy !== false) {
      const e = extraEntropy === true ? randomBytes2(lengths.secretKey) : extraEntropy;
      seedArgs.push(ensureBytes("extraEntropy", e));
    }
    const seed = concatBytes(...seedArgs);
    const m = h1int;
    function k2sig(kBytes) {
      const k = bits2int(kBytes);
      if (!Fn.isValidNot0(k))
        return;
      const ik = Fn.inv(k);
      const q = Point.BASE.multiply(k).toAffine();
      const r = Fn.create(q.x);
      if (r === _0n4)
        return;
      const s = Fn.create(ik * Fn.create(m + r * d));
      if (s === _0n4)
        return;
      let recovery = (q.x === r ? 0 : 2) | Number(q.y & _1n4);
      let normS = s;
      if (lowS && isBiggerThanHalfOrder(s)) {
        normS = Fn.neg(s);
        recovery ^= 1;
      }
      return new Signature(r, normS, recovery);
    }
    return { seed, k2sig };
  }
  function sign(message, secretKey, opts = {}) {
    message = ensureBytes("message", message);
    const { seed, k2sig } = prepSig(message, secretKey, opts);
    const drbg = createHmacDrbg(hash.outputLen, Fn.BYTES, hmac2);
    const sig = drbg(seed, k2sig);
    return sig;
  }
  function tryParsingSig(sg) {
    let sig = void 0;
    const isHex = typeof sg === "string" || isBytes(sg);
    const isObj = !isHex && sg !== null && typeof sg === "object" && typeof sg.r === "bigint" && typeof sg.s === "bigint";
    if (!isHex && !isObj)
      throw new Error("invalid signature, expected Uint8Array, hex string or Signature instance");
    if (isObj) {
      sig = new Signature(sg.r, sg.s);
    } else if (isHex) {
      try {
        sig = Signature.fromBytes(ensureBytes("sig", sg), "der");
      } catch (derError) {
        if (!(derError instanceof DER.Err))
          throw derError;
      }
      if (!sig) {
        try {
          sig = Signature.fromBytes(ensureBytes("sig", sg), "compact");
        } catch (error) {
          return false;
        }
      }
    }
    if (!sig)
      return false;
    return sig;
  }
  function verify(signature, message, publicKey, opts = {}) {
    const { lowS, prehash, format } = validateSigOpts(opts, defaultSigOpts);
    publicKey = ensureBytes("publicKey", publicKey);
    message = validateMsgAndHash(ensureBytes("message", message), prehash);
    if ("strict" in opts)
      throw new Error("options.strict was renamed to lowS");
    const sig = format === void 0 ? tryParsingSig(signature) : Signature.fromBytes(ensureBytes("sig", signature), format);
    if (sig === false)
      return false;
    try {
      const P = Point.fromBytes(publicKey);
      if (lowS && sig.hasHighS())
        return false;
      const { r, s } = sig;
      const h = bits2int_modN(message);
      const is = Fn.inv(s);
      const u1 = Fn.create(h * is);
      const u2 = Fn.create(r * is);
      const R = Point.BASE.multiplyUnsafe(u1).add(P.multiplyUnsafe(u2));
      if (R.is0())
        return false;
      const v = Fn.create(R.x);
      return v === r;
    } catch (e) {
      return false;
    }
  }
  function recoverPublicKey(signature, message, opts = {}) {
    const { prehash } = validateSigOpts(opts, defaultSigOpts);
    message = validateMsgAndHash(message, prehash);
    return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
  }
  return Object.freeze({
    keygen,
    getPublicKey,
    getSharedSecret,
    utils,
    lengths,
    Point,
    sign,
    verify,
    recoverPublicKey,
    Signature,
    hash
  });
}
function _weierstrass_legacy_opts_to_new(c) {
  const CURVE = {
    a: c.a,
    b: c.b,
    p: c.Fp.ORDER,
    n: c.n,
    h: c.h,
    Gx: c.Gx,
    Gy: c.Gy
  };
  const Fp = c.Fp;
  let allowedLengths = c.allowedPrivateKeyLengths ? Array.from(new Set(c.allowedPrivateKeyLengths.map((l) => Math.ceil(l / 2)))) : void 0;
  const Fn = Field(CURVE.n, {
    BITS: c.nBitLength,
    allowedLengths,
    modFromBytes: c.wrapPrivateKey
  });
  const curveOpts = {
    Fp,
    Fn,
    allowInfinityPoint: c.allowInfinityPoint,
    endo: c.endo,
    isTorsionFree: c.isTorsionFree,
    clearCofactor: c.clearCofactor,
    fromBytes: c.fromBytes,
    toBytes: c.toBytes
  };
  return { CURVE, curveOpts };
}
function _ecdsa_legacy_opts_to_new(c) {
  const { CURVE, curveOpts } = _weierstrass_legacy_opts_to_new(c);
  const ecdsaOpts = {
    hmac: c.hmac,
    randomBytes: c.randomBytes,
    lowS: c.lowS,
    bits2int: c.bits2int,
    bits2int_modN: c.bits2int_modN
  };
  return { CURVE, curveOpts, hash: c.hash, ecdsaOpts };
}
function _ecdsa_new_output_to_legacy(c, _ecdsa) {
  const Point = _ecdsa.Point;
  return Object.assign({}, _ecdsa, {
    ProjectivePoint: Point,
    CURVE: Object.assign({}, c, nLength(Point.Fn.ORDER, Point.Fn.BITS))
  });
}
function weierstrass(c) {
  const { CURVE, curveOpts, hash, ecdsaOpts } = _ecdsa_legacy_opts_to_new(c);
  const Point = weierstrassN(CURVE, curveOpts);
  const signs = ecdsa(Point, hash, ecdsaOpts);
  return _ecdsa_new_output_to_legacy(c, signs);
}

// node_modules/@noble/curves/esm/_shortw_utils.js
function createCurve(curveDef, defHash) {
  const create = (hash) => weierstrass({ ...curveDef, hash });
  return { ...create(defHash), create };
}

// node_modules/@noble/curves/esm/secp256k1.js
var secp256k1_CURVE = {
  p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
  n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
  h: BigInt(1),
  a: BigInt(0),
  b: BigInt(7),
  Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
  Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
};
var secp256k1_ENDO = {
  beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
  basises: [
    [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
    [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
  ]
};
var _2n3 = /* @__PURE__ */ BigInt(2);
function sqrtMod(y) {
  const P = secp256k1_CURVE.p;
  const _3n3 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
  const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
  const b2 = y * y * y % P;
  const b3 = b2 * b2 * y % P;
  const b6 = pow2(b3, _3n3, P) * b3 % P;
  const b9 = pow2(b6, _3n3, P) * b3 % P;
  const b11 = pow2(b9, _2n3, P) * b2 % P;
  const b22 = pow2(b11, _11n, P) * b11 % P;
  const b44 = pow2(b22, _22n, P) * b22 % P;
  const b88 = pow2(b44, _44n, P) * b44 % P;
  const b176 = pow2(b88, _88n, P) * b88 % P;
  const b220 = pow2(b176, _44n, P) * b44 % P;
  const b223 = pow2(b220, _3n3, P) * b3 % P;
  const t1 = pow2(b223, _23n, P) * b22 % P;
  const t2 = pow2(t1, _6n, P) * b2 % P;
  const root = pow2(t2, _2n3, P);
  if (!Fpk1.eql(Fpk1.sqr(root), y))
    throw new Error("Cannot find square root");
  return root;
}
var Fpk1 = Field(secp256k1_CURVE.p, { sqrt: sqrtMod });
var secp256k1 = createCurve({ ...secp256k1_CURVE, Fp: Fpk1, lowS: true, endo: secp256k1_ENDO }, sha256);

// node_modules/@noble/hashes/esm/sha3.js
var _0n5 = BigInt(0);
var _1n5 = BigInt(1);
var _2n4 = BigInt(2);
var _7n2 = BigInt(7);
var _256n = BigInt(256);
var _0x71n = BigInt(113);
var SHA3_PI = [];
var SHA3_ROTL = [];
var _SHA3_IOTA = [];
for (let round = 0, R = _1n5, x = 1, y = 0; round < 24; round++) {
  [x, y] = [y, (2 * x + 3 * y) % 5];
  SHA3_PI.push(2 * (5 * y + x));
  SHA3_ROTL.push((round + 1) * (round + 2) / 2 % 64);
  let t = _0n5;
  for (let j = 0; j < 7; j++) {
    R = (R << _1n5 ^ (R >> _7n2) * _0x71n) % _256n;
    if (R & _2n4)
      t ^= _1n5 << (_1n5 << /* @__PURE__ */ BigInt(j)) - _1n5;
  }
  _SHA3_IOTA.push(t);
}
var IOTAS = split(_SHA3_IOTA, true);
var SHA3_IOTA_H = IOTAS[0];
var SHA3_IOTA_L = IOTAS[1];
var rotlH = (h, l, s) => s > 32 ? rotlBH(h, l, s) : rotlSH(h, l, s);
var rotlL = (h, l, s) => s > 32 ? rotlBL(h, l, s) : rotlSL(h, l, s);
function keccakP(s, rounds = 24) {
  const B = new Uint32Array(5 * 2);
  for (let round = 24 - rounds; round < 24; round++) {
    for (let x = 0; x < 10; x++)
      B[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40];
    for (let x = 0; x < 10; x += 2) {
      const idx1 = (x + 8) % 10;
      const idx0 = (x + 2) % 10;
      const B0 = B[idx0];
      const B1 = B[idx0 + 1];
      const Th = rotlH(B0, B1, 1) ^ B[idx1];
      const Tl = rotlL(B0, B1, 1) ^ B[idx1 + 1];
      for (let y = 0; y < 50; y += 10) {
        s[x + y] ^= Th;
        s[x + y + 1] ^= Tl;
      }
    }
    let curH = s[2];
    let curL = s[3];
    for (let t = 0; t < 24; t++) {
      const shift = SHA3_ROTL[t];
      const Th = rotlH(curH, curL, shift);
      const Tl = rotlL(curH, curL, shift);
      const PI = SHA3_PI[t];
      curH = s[PI];
      curL = s[PI + 1];
      s[PI] = Th;
      s[PI + 1] = Tl;
    }
    for (let y = 0; y < 50; y += 10) {
      for (let x = 0; x < 10; x++)
        B[x] = s[y + x];
      for (let x = 0; x < 10; x++)
        s[y + x] ^= ~B[(x + 2) % 10] & B[(x + 4) % 10];
    }
    s[0] ^= SHA3_IOTA_H[round];
    s[1] ^= SHA3_IOTA_L[round];
  }
  clean(B);
}
var Keccak = class _Keccak extends Hash {
  // NOTE: we accept arguments in bytes instead of bits here.
  constructor(blockLen, suffix, outputLen, enableXOF = false, rounds = 24) {
    super();
    this.pos = 0;
    this.posOut = 0;
    this.finished = false;
    this.destroyed = false;
    this.enableXOF = false;
    this.blockLen = blockLen;
    this.suffix = suffix;
    this.outputLen = outputLen;
    this.enableXOF = enableXOF;
    this.rounds = rounds;
    anumber(outputLen);
    if (!(0 < blockLen && blockLen < 200))
      throw new Error("only keccak-f1600 function is supported");
    this.state = new Uint8Array(200);
    this.state32 = u32(this.state);
  }
  clone() {
    return this._cloneInto();
  }
  keccak() {
    swap32IfBE(this.state32);
    keccakP(this.state32, this.rounds);
    swap32IfBE(this.state32);
    this.posOut = 0;
    this.pos = 0;
  }
  update(data) {
    aexists(this);
    data = toBytes(data);
    abytes(data);
    const { blockLen, state } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      for (let i = 0; i < take; i++)
        state[this.pos++] ^= data[pos++];
      if (this.pos === blockLen)
        this.keccak();
    }
    return this;
  }
  finish() {
    if (this.finished)
      return;
    this.finished = true;
    const { state, suffix, pos, blockLen } = this;
    state[pos] ^= suffix;
    if ((suffix & 128) !== 0 && pos === blockLen - 1)
      this.keccak();
    state[blockLen - 1] ^= 128;
    this.keccak();
  }
  writeInto(out) {
    aexists(this, false);
    abytes(out);
    this.finish();
    const bufferOut = this.state;
    const { blockLen } = this;
    for (let pos = 0, len = out.length; pos < len; ) {
      if (this.posOut >= blockLen)
        this.keccak();
      const take = Math.min(blockLen - this.posOut, len - pos);
      out.set(bufferOut.subarray(this.posOut, this.posOut + take), pos);
      this.posOut += take;
      pos += take;
    }
    return out;
  }
  xofInto(out) {
    if (!this.enableXOF)
      throw new Error("XOF is not possible for this instance");
    return this.writeInto(out);
  }
  xof(bytes) {
    anumber(bytes);
    return this.xofInto(new Uint8Array(bytes));
  }
  digestInto(out) {
    aoutput(out, this);
    if (this.finished)
      throw new Error("digest() was already called");
    this.writeInto(out);
    this.destroy();
    return out;
  }
  digest() {
    return this.digestInto(new Uint8Array(this.outputLen));
  }
  destroy() {
    this.destroyed = true;
    clean(this.state);
  }
  _cloneInto(to) {
    const { blockLen, suffix, outputLen, rounds, enableXOF } = this;
    to || (to = new _Keccak(blockLen, suffix, outputLen, enableXOF, rounds));
    to.state32.set(this.state32);
    to.pos = this.pos;
    to.posOut = this.posOut;
    to.finished = this.finished;
    to.rounds = rounds;
    to.suffix = suffix;
    to.outputLen = outputLen;
    to.enableXOF = enableXOF;
    to.destroyed = this.destroyed;
    return to;
  }
};
var gen = (suffix, blockLen, outputLen) => createHasher(() => new Keccak(blockLen, suffix, outputLen));
var keccak_256 = /* @__PURE__ */ (() => gen(1, 136, 256 / 8))();

// src/index.js
var import_engine = __toESM(require_engine());

// src/map.json
var map_default = { T: [{ k: "dark", seat: false, nb: [1, 12] }, { k: "dark", seat: false, nb: [0, 2, 3, 13] }, { k: "dark", seat: false, nb: [1, 3, 4, 14] }, { k: "dark", seat: true, nb: [1, 2, 4] }, { k: "blocked", seat: false, nb: [2, 3, 5, 6, 14] }, { k: "blocked", seat: true, nb: [4, 6, 7] }, { k: "blocked", seat: false, nb: [4, 5, 7, 10, 14, 21] }, { k: "blocked", seat: false, nb: [5, 6, 8, 10] }, { k: "polar", seat: false, nb: [7, 9, 10, 11] }, { k: "polar", seat: true, nb: [8, 11] }, { k: "polar", seat: false, nb: [6, 7, 8, 11, 35] }, { k: "polar", seat: false, nb: [8, 9, 10, 40] }, { k: "aurora", seat: false, nb: [0, 13, 17, 18] }, { k: "aurora", seat: true, nb: [1, 12, 14, 15] }, { k: "aurora", seat: false, nb: [2, 4, 6, 13, 16, 21] }, { k: "aurora", seat: false, nb: [13, 16, 17, 19] }, { k: "aurora", seat: false, nb: [14, 15, 19, 21, 22, 29] }, { k: "diamond", seat: true, nb: [12, 15, 18, 19, 20, 27] }, { k: "diamond", seat: false, nb: [12, 17, 20] }, { k: "diamond", seat: false, nb: [15, 16, 17, 27, 29] }, { k: "diamond", seat: false, nb: [17, 18, 26, 27] }, { k: "golden", seat: true, nb: [6, 14, 16, 22, 23, 25, 36] }, { k: "golden", seat: false, nb: [16, 21, 24, 25, 29] }, { k: "golden", seat: false, nb: [21, 25, 33, 36] }, { k: "golden", seat: false, nb: [22, 25, 29, 31] }, { k: "golden", seat: false, nb: [21, 22, 23, 24, 31, 33] }, { k: "molten", seat: false, nb: [20, 27, 28] }, { k: "molten", seat: true, nb: [17, 19, 20, 26, 28, 29] }, { k: "molten", seat: false, nb: [26, 27, 30] }, { k: "molten", seat: false, nb: [16, 19, 22, 24, 27, 30, 31, 32] }, { k: "molten", seat: false, nb: [28, 29, 32] }, { k: "lagoon", seat: true, nb: [24, 25, 29, 32, 33] }, { k: "lagoon", seat: false, nb: [29, 30, 31, 34] }, { k: "lagoon", seat: false, nb: [23, 25, 31, 34, 36] }, { k: "lagoon", seat: false, nb: [32, 33, 38, 39] }, { k: "wonder", seat: false, nb: [10, 36] }, { k: "wonder", seat: false, nb: [21, 23, 33, 35, 37, 38] }, { k: "wonder", seat: true, nb: [36, 39, 41] }, { k: "wonder", seat: false, nb: [34, 36, 39] }, { k: "wonder", seat: false, nb: [34, 37, 38] }, { k: "iceland", seat: true, nb: [11, 41] }, { k: "iceland", seat: false, nb: [37, 40] }], K: { dark: { bonus: 2, terr: [0, 1, 2, 3] }, golden: { bonus: 4, terr: [21, 22, 23, 24, 25] }, aurora: { bonus: 3, terr: [12, 13, 14, 15, 16] }, molten: { bonus: 3, terr: [26, 27, 28, 29, 30] }, lagoon: { bonus: 2, terr: [31, 32, 33, 34] }, iceland: { bonus: 1, terr: [40, 41] }, polar: { bonus: 2, terr: [8, 9, 10, 11] }, diamond: { bonus: 3, terr: [17, 18, 19, 20] }, blocked: { bonus: 2, terr: [4, 5, 6, 7] }, wonder: { bonus: 3, terr: [35, 36, 37, 38, 39] } } };

// src/lions.js
var LEGEND = /* @__PURE__ */ new Set([1, 100, 200, 212, 300, 400, 500, 600, 700, 777]);
var TAT = ["crofam", "crobinhood", "wolfswap", "bark", "caw", "obsidian", "loaded", "croots", "crobone", "kult", "ultcat", "ultdeg", "ulton", "ulti", "mery"];
var hex = (n) => BigInt(n).toString(16).padStart(64, "0");
async function get(u, o, ms) {
  const r = await fetch(u, { ...o, signal: AbortSignal.timeout(ms || 8e3) });
  if (!r.ok) throw new Error("http " + r.status);
  return r.json();
}
async function call(env, data) {
  for (const u of env.RPCS.split(",")) {
    try {
      const j = await get(u.trim(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: env.NFT, data }, "latest"] }) });
      if (j.result && j.result !== "0x") return j.result;
      if (j.error && j.error.code === 3) return null;
    } catch (e) {
    }
  }
  throw new Error("rpc");
}
var str = (h) => {
  const b = h.slice(2), off = parseInt(b.slice(0, 64), 16) * 2, len = parseInt(b.slice(off, off + 64), 16);
  return new TextDecoder().decode(Uint8Array.from(b.slice(off + 64, off + 64 + len * 2).match(/../g) || [], (x) => parseInt(x, 16)));
};
var web = (u, gw) => String(u || "").replace(/^ipfs:\/\/(ipfs\/)?/, gw);
async function owns(env, addr, id) {
  const o = await call(env, "0x6352211e" + hex(id));
  if (o && BigInt(o) === BigInt(addr)) return true;
  const r = await get(env.VOTES.replace(/\/$/, "") + "/staked?wallet=" + addr);
  return !!(r && r.ok && Array.isArray(r.ids) && r.ids.map(Number).includes(id));
}
async function traits(env, id) {
  let m = null;
  try {
    const u = str(await call(env, "0xc87b56dd" + hex(id)));
    if (u.startsWith("data:application/json;base64,")) m = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(u.split(",")[1]), (c) => c.charCodeAt(0))));
    else if (u.startsWith("data:application/json")) m = JSON.parse(decodeURIComponent(u.slice(u.indexOf(",") + 1)));
    else for (const g of env.IPFS.split(",")) {
      try {
        m = await get(web(u, g.trim()), {}, 9e3);
        break;
      } catch (e) {
        if (!/^ipfs:/.test(u)) break;
      }
    }
  } catch (e) {
  }
  const at = m && Array.isArray(m.attributes) ? m.attributes : [], tt = (a) => String(a.trait_type || "").toLowerCase(), val = (n) => String((at.find((a) => tt(a) === n) || {}).value || "").toLowerCase();
  const clean2 = (v) => String(v || "").toLowerCase().replace(/^\s*tattoo\b/, "").replace(/\b(kopie|copy)\s*\d*\s*$/, "").replace(/[^a-z0-9]/g, "");
  const tat = at.filter((a) => tt(a).includes("arm") || tt(a).includes("tattoo") || /^\s*tattoo/i.test(String(a.value || ""))).map((a) => clean2(a.value)).find((v) => TAT.includes(v)) || "none";
  const fur = val("fur"), given = val("rarity");
  let rar = ["uncommon", "common", "rare", "epic", "legendary"].find((r) => given.includes(r));
  if (LEGEND.has(id)) rar = "legendary";
  if (!rar) rar = /opal/.test(fur) ? "epic" : /gold|silver/.test(fur) ? "rare" : !fur || /brown/.test(fur) ? "common" : "uncommon";
  const img = web(m && m.image, env.IPFS.split(",")[0].trim());
  return { id, rar, tat, image: /^https:\/\/[^\s"'()\\]{4,300}$/.test(img) ? img : "", incomplete: !m };
}

// src/index.js
import_engine.default.setMap(map_default);
var MISSES = 2;
var SHOW_MAX = 9e4;
var COUNT = 6e3;
var WAIT_HOST = 30 * 6e4;
var WAIT_GUEST = 3 * 6e4;
var KEEP = 30 * 6e4;
var VERSION = 5;
var ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
var CODE = /^[2-9A-HJKMNP-Z]{5}$/;
var ADDR = /^0x[0-9a-fA-F]{40}$/;
var rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
var pick = (n) => Array.from({ length: n }, () => ABC[Math.floor(rnd() * ABC.length)]).join("");
var int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
var N = map_default.T.length;
var Bad = class extends Error {
};
var BLOCK = /hitler|h1tler|nazi|n[i1]gg|f[a4]gg|kike|rapist|pedo/i;
function cleanName(s) {
  s = String(s || "").normalize("NFC").replace(/[^\p{L}\p{N} _.\-]/gu, "").replace(/\s+/g, " ").trim();
  s = Array.from(s).slice(0, 14).join("").trim();
  return !s || BLOCK.test(s.replace(/[ _.\-]/g, "")) ? "Lion" : s;
}
var Room = class extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.TURN = Math.max(1, +env.TURN_SECONDS || 90) * 1e3;
    this.ROUNDS = Math.max(3, +env.ROUNDS || 15);
    this.S = null;
    this.rate = /* @__PURE__ */ new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      this.S = await ctx.storage.get("s") || null;
      if (this.S && this.S.v !== VERSION) {
        this.S = null;
        await ctx.storage.deleteAll();
      }
    });
  }
  /* ---- waiting room ---- */
  async create(o) {
    if (this.S) return null;
    this.S = { v: VERSION, code: o.code, size: o.size, open: !!o.open, boost: o.boost !== false, mode: o.mode === "normal" ? "normal" : "sudden", phase: "wait", pl: [], host: "", st: null, seq: 0, match: 0, at: Date.now() };
    const me = this.seat(o);
    this.S.host = me.id;
    await this.keep();
    return { code: o.code, key: me.key };
  }
  seat(o) {
    const p = { id: pick(6), key: pick(24), name: cleanName(o.name), lion: o.lion, off: Date.now(), miss: 0, again: false, left: false };
    const used = new Set(this.S.pl.map((x) => x.name.toLowerCase())), base = Array.from(p.name).slice(0, 12).join("");
    for (let k = 2; used.has(p.name.toLowerCase()); k++) p.name = base + " " + k;
    this.S.pl.push(p);
    return p;
  }
  async join(o) {
    const S = this.S;
    if (!S) return { error: "gone" };
    if (S.phase === "play" || S.phase === "done") return { error: "started" };
    if (S.pl.length >= S.size) return { error: "full" };
    const me = this.seat(o);
    await this.keep();
    this.tell({ k: "join", id: me.id });
    return { code: S.code, key: me.key };
  }
  async info() {
    const S = this.S;
    if (!S) return null;
    return { code: S.code, phase: S.phase, size: S.size, boost: S.boost, mode: S.mode, n: S.pl.length, host: (S.pl.find((p) => p.id === S.host) || {}).name || "", names: S.pl.map((p) => p.name) };
  }
  /* ---- sockets ---- */
  async fetch() {
    if (!this.S) return new Response("gone", { status: 404 });
    if (this.ctx.getWebSockets().length > 16) return new Response("busy", { status: 429 });
    const [a, b] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(b);
    return new Response(null, { status: 101, webSocket: a });
  }
  sockets(id) {
    return this.ctx.getWebSockets().filter((w) => w.readyState === 1 && (w.deserializeAttachment() || {}).id === id);
  }
  live(id) {
    return this.sockets(id).length > 0;
  }
  send(w, m) {
    try {
      w.send(JSON.stringify(m));
    } catch (e) {
    }
  }
  view(id) {
    const S = this.S, i = S.pl.findIndex((p) => p.id === id);
    return {
      code: S.code,
      phase: S.phase,
      size: S.size,
      open: S.open,
      boost: S.boost,
      mode: S.mode,
      match: S.match,
      limit: this.ROUNDS,
      turn: this.TURN,
      you: i,
      host: S.pl.findIndex((p) => p.id === S.host),
      now: Date.now(),
      end: S.end || 0,
      st: S.st,
      pl: S.pl.map((p) => ({ name: p.name, lion: p.lion, on: this.live(p.id), left: p.left, again: p.again }))
    };
  }
  tell(ev) {
    const S = this.S;
    S.seq++;
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment();
      if (a && a.id) this.send(w, { t: "ev", seq: S.seq, ev, room: this.view(a.id) });
    }
  }
  async webSocketMessage(w, raw) {
    if (typeof raw !== "string" || raw.length > 400) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch (e) {
      return;
    }
    if (!m || typeof m !== "object") return;
    const S = this.S, a = w.deserializeAttachment();
    if (!S) {
      try {
        w.close(4004, "gone");
      } catch (e) {
      }
      return;
    }
    if (!a) {
      const p = m.a === "hi" && S.pl.find((x) => x.key === m.key && !x.left);
      if (!p) {
        try {
          w.close(4003, "unknown");
        } catch (e) {
        }
        return;
      }
      for (const o of this.sockets(p.id)) {
        o.serializeAttachment({});
        try {
          o.close(4001, "other tab");
        } catch (e) {
        }
      }
      w.serializeAttachment({ id: p.id });
      p.off = 0;
      await this.ready();
      await this.keep();
      this.send(w, { t: "sync", seq: S.seq, room: this.view(p.id) });
      for (const o of this.ctx.getWebSockets()) {
        const b = o.deserializeAttachment();
        if (o !== w && b && b.id) this.send(o, { t: "pres", room: this.view(b.id) });
      }
      return;
    }
    if (!a.id) return;
    const t = Date.now(), r = this.rate.get(a.id) || { t, n: 0 };
    if (t - r.t > 2e3) {
      r.t = t;
      r.n = 0;
    }
    this.rate.set(a.id, r);
    if (++r.n > 40) {
      if (r.n === 41) this.send(w, { t: "no", why: "slow", room: this.view(a.id) });
      return;
    }
    const i = S.pl.findIndex((p) => p.id === a.id);
    if (i < 0) return;
    try {
      await this.act(i, m);
    } catch (e) {
      if (!(e instanceof Bad)) {
        console.error(e);
        await this.ctx.storage.get("s").then((s) => {
          if (s) this.S = s;
        });
      }
      this.send(w, { t: "no", why: e instanceof Bad ? e.message : "error", room: this.view(a.id) });
    }
  }
  async webSocketClose(w) {
    await this.gone(w);
  }
  async webSocketError(w) {
    await this.gone(w);
  }
  async gone(w) {
    const a = w.deserializeAttachment(), S = this.S;
    if (!S || !a || !a.id) return;
    w.serializeAttachment({});
    const p = S.pl.find((x) => x.id === a.id);
    if (!p || this.live(p.id)) return;
    p.off = Date.now();
    if (S.phase === "count") {
      S.phase = "wait";
      S.end = 0;
    }
    await this.keep();
    for (const o of this.ctx.getWebSockets()) {
      const b = o.deserializeAttachment();
      if (b && b.id) this.send(o, { t: "pres", room: this.view(b.id) });
    }
  }
  /* start as soon as the room is full and everybody is really there */
  async ready(force) {
    const S = this.S;
    if (S.phase !== "wait" || S.pl.length < 2) return false;
    if (!force && S.pl.length < S.size) return false;
    if (!S.pl.every((p) => this.live(p.id))) return false;
    S.phase = "count";
    S.end = Date.now() + COUNT;
    return true;
  }
  begin() {
    const S = this.S;
    for (let i = S.pl.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [S.pl[i], S.pl[j]] = [S.pl[j], S.pl[i]];
    }
    S.pl.forEach((p) => {
      p.miss = 0;
      p.again = false;
    });
    S.st = import_engine.default.create(S.pl.map((p) => ({ name: p.name, rar: S.boost ? p.lion.rar : "common", tat: S.boost ? p.lion.tat : "none" })), rnd, { mode: S.mode });
    S.match++;
    S.phase = "play";
    S.acted = false;
    S.busyTo = 0;
    S.extra = 0;
    S.end = Date.now() + this.TURN + 6e3;
  }
  /* ---- moves ---- */
  async act(i, m) {
    const S = this.S, me = S.pl[i];
    if (m.a === "leave") return this.leave(i, "left");
    if (S.phase === "wait" || S.phase === "count") {
      if (m.a === "go") {
        if (me.id !== S.host) throw new Bad("host");
        if (!await this.ready(true)) throw new Bad("notready");
        await this.keep();
        return this.tell({ k: "room" });
      }
      throw new Bad("phase");
    }
    if (S.phase === "done") {
      if (m.a !== "again") throw new Bad("phase");
      me.again = true;
      const here = S.pl.filter((p) => !p.left && this.live(p.id));
      if (here.length > 1 && here.every((p) => p.again)) {
        S.pl = here;
        S.at = Date.now();
        S.phase = "count";
        S.end = Date.now() + COUNT;
        S.st = null;
        if (!here.some((p) => p.id === S.host)) S.host = here[0].id;
      }
      await this.keep();
      return this.tell({ k: "room" });
    }
    const st = S.st;
    if (st.cur !== i || me.left) throw new Bad("turn");
    if (Date.now() > S.end + 1500) throw new Bad("late");
    if (m.a === "end") {
      if (st.phase !== "act") throw new Bad("move");
      S.acted = true;
      me.miss = 0;
      return this.next();
    }
    if (!["put", "undo", "go", "mv", "march", "king"].includes(m.a)) throw new Bad("move");
    const ev = import_engine.default.act(st, m, rnd);
    if (!ev) throw new Bad("move");
    S.acted = true;
    me.miss = 0;
    if (ev.k === "go") this.show(900 + ev.rolls.reduce((a, _, i2) => a + Math.max(1e3, 2900 * Math.pow(0.8, i2)), 0) + (ev.win ? ev.crown ? 5200 : 2600 : 0));
    else if (ev.k === "king") this.show(2700);
    else if (ev.k === "march" || ev.k === "mv") this.show(600);
    if (st.winner >= 0) this.over();
    await this.keep();
    this.tell(ev);
  }
  /* battle scenes take time on the screens: the clock gets it back */
  show(ms) {
    const S = this.S, t = Date.now(), x = Math.min(ms, Math.max(0, SHOW_MAX - (S.extra || 0)));
    S.extra = (S.extra || 0) + x;
    S.end += x;
    S.busyTo = Math.max(t, S.busyTo || 0) + ms;
  }
  over() {
    const S = this.S;
    S.phase = "done";
    S.end = 0;
    S.doneAt = Date.now();
  }
  async next() {
    const S = this.S, st = S.st, t = Date.now(), p = st.cur;
    S.acted = false;
    S.extra = 0;
    const evs = import_engine.default.next(st, rnd);
    if (st.winner < 0 && st.round > this.ROUNDS) import_engine.default.decide(st);
    if (st.winner >= 0) this.over();
    else S.end = Math.max(t, Math.min(S.busyTo || 0, t + 15e3)) + this.TURN + 1500 + evs.filter((x) => x.t !== "croots").length * 2600;
    await this.keep();
    this.tell({ k: "turn", p, evs });
  }
  async leave(i, why) {
    const S = this.S, me = S.pl[i];
    if (S.phase !== "play") {
      const kill2 = this.sockets(me.id);
      S.pl.splice(i, 1);
      if (S.phase === "count") {
        S.phase = S.st ? "done" : "wait";
        S.end = 0;
      }
      for (const w of kill2) {
        w.serializeAttachment({});
        try {
          w.close(4e3, why);
        } catch (e) {
        }
      }
      if (!S.pl.length) return this.wipe();
      if (me.id === S.host) S.host = S.pl[0].id;
      if (S.phase === "done") {
        me.left = true;
        S.gone = (S.gone || 0) + 1;
        if (S.st) S.st = null;
      }
      await this.keep();
      return this.tell({ k: "room" });
    }
    const st = S.st;
    me.left = true;
    import_engine.default.leave(st, i);
    const kill = this.sockets(me.id);
    let turn = false;
    if (st.winner >= 0) this.over();
    else turn = st.cur === i;
    this.tell({ k: "out", p: i, why });
    for (const w of kill) if (why === "left") {
      w.serializeAttachment({});
      try {
        w.close(4e3, why);
      } catch (e) {
      }
    }
    if (turn) return this.next();
    await this.keep();
  }
  /* ---- clock ---- */
  async alarm() {
    const S = this.S, t = Date.now();
    if (!S) return;
    if (S.phase === "play" && t >= S.end - 50) {
      const st = S.st, i = st.cur, me = S.pl[i];
      if (!S.acted && ++me.miss >= MISSES) return this.leave(i, "time");
      const put = [];
      while (st.phase === "muster" && put.length < 60) {
        const e = import_engine.default.act(st, import_engine.default.aiMuster(st, rnd), rnd);
        if (!e) break;
        put.push([e.t, e.n]);
      }
      this.tell({ k: "late", p: i, put });
      return this.next();
    }
    if (S.phase === "count" && t >= S.end - 50) {
      if (S.pl.length > 1 && S.pl.every((p) => this.live(p.id))) {
        this.begin();
        await this.keep();
        return this.tell({ k: "start" });
      }
      S.phase = S.st ? "done" : "wait";
      S.end = 0;
      await this.keep();
      return this.tell({ k: "room" });
    }
    if (S.phase === "wait") {
      const n = S.pl.length;
      S.pl = S.pl.filter((p) => !p.off || t - p.off < (p.id === S.host ? WAIT_HOST : WAIT_GUEST) - 50);
      if (!S.pl.some((p) => p.id === S.host)) S.host = (S.pl[0] || {}).id;
      if (!S.pl.length || t - S.at > 3 * WAIT_HOST) return this.wipe();
      if (n !== S.pl.length) this.tell({ k: "room" });
    }
    if (S.phase === "done" && t - (S.doneAt || t) >= KEEP - 50) return this.wipe();
    await this.keep();
  }
  async keep() {
    const S = this.S, t = Date.now();
    if (!S) return;
    let a = 0;
    if (S.phase === "play" || S.phase === "count") a = S.end;
    else if (S.phase === "wait") a = Math.min(S.at + 3 * WAIT_HOST, ...S.pl.filter((p) => p.off).map((p) => p.off + (p.id === S.host ? WAIT_HOST : WAIT_GUEST)));
    else a = (S.doneAt || t) + KEEP;
    await this.ctx.storage.put("s", S);
    await this.ctx.storage.setAlarm(Math.max(t + 20, a));
    const h = S.pl.find((p) => p.id === S.host), on = S.open && S.phase === "wait" && S.pl.length < S.size && !!h && this.live(h.id), sig = on ? S.pl.length + h.name : "";
    if (sig !== (this.sig ?? S.sig ?? "")) {
      this.sig = S.sig = sig;
      const l = this.env.LOBBY.get(this.env.LOBBY.idFromName("lobby"));
      this.ctx.waitUntil(l.list(S.code, on ? { code: S.code, host: h.name, lion: h.lion, n: S.pl.length, size: S.size, boost: S.boost, mode: S.mode, at: S.at } : null).catch(() => {
      }));
      await this.ctx.storage.put("s", S);
    }
  }
  async wipe() {
    for (const w of this.ctx.getWebSockets()) {
      try {
        w.close(4004, "gone");
      } catch (e) {
      }
    }
    if (this.S) await this.env.LOBBY.get(this.env.LOBBY.idFromName("lobby")).list(this.S.code, null).catch(() => {
    });
    this.S = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
};
var Lobby = class extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.O = {};
    this.K = "";
    this.ip = /* @__PURE__ */ new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.O = await ctx.storage.get("open") || {};
      this.K = await ctx.storage.get("key") || "";
      if (!this.K) {
        this.K = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
        await ctx.storage.put("key", this.K);
      }
    });
  }
  async key() {
    return this.K;
  }
  async list(code, o) {
    if (o) this.O[code] = o;
    else {
      if (!this.O[code]) return;
      delete this.O[code];
    }
    await this.ctx.storage.put("open", this.O);
  }
  async open() {
    const t = Date.now();
    return Object.values(this.O).filter((o) => t - o.at < 3 * WAIT_HOST).sort((a, b) => b.at - a.at).slice(0, 30);
  }
  async may(ip) {
    const t = Date.now(), l = (this.ip.get(ip) || []).filter((x) => t - x < 6e4);
    if (l.length >= 40) return false;
    l.push(t);
    this.ip.set(ip, l);
    if (this.ip.size > 5e3) this.ip.clear();
    return true;
  }
  async trait(id, v) {
    if (v) {
      await this.ctx.storage.put("l" + id, { ...v, at: Date.now() });
      return v;
    }
    const x = await this.ctx.storage.get("l" + id);
    return x && Date.now() - x.at < 7 * 864e5 ? x : null;
  }
};
var enc = new TextEncoder();
var h2b = (h) => Uint8Array.from(h.replace(/^0x/, "").match(/../g) || [], (x) => parseInt(x, 16));
var b2h = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
function signer(message, sig) {
  const b = h2b(sig);
  if (b.length !== 65) throw new Bad("sig");
  const m = enc.encode(message), head = enc.encode("Ethereum Signed Message:\n" + m.length), d = new Uint8Array(head.length + m.length);
  d.set(head);
  d.set(m, head.length);
  let v = b[64];
  if (v >= 27) v -= 27;
  if (v !== 0 && v !== 1) throw new Bad("sig");
  const p = secp256k1.Signature.fromCompact(b.slice(0, 64)).addRecoveryBit(v).recoverPublicKey(keccak_256(d)).toRawBytes(false);
  return "0x" + b2h(keccak_256(p.slice(1)).slice(-20));
}
var MSG = /^Lionhearts Kingdoms\nThis free signature shows that the Lions in this wallet are yours\. It is not a transaction\.\nWallet: (0x[0-9a-fA-F]{40})\nIssued: (\S+)$/;
async function mac(key, s) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b2h(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(s))));
}
var secret = "";
var cache = null;
var cacheAt = 0;
var lobby = (env) => env.LOBBY.get(env.LOBBY.idFromName("lobby"));
var room = (env, c) => env.ROOM.get(env.ROOM.idFromName(c));
var sec = async (env) => secret || (secret = await lobby(env).key());
async function lion(env, q) {
  const id = q.lion;
  if (!id) return { id: 0, rar: "common", tat: "none", image: "" };
  if (!int(id, 1, 777)) throw new Bad("lion");
  const [a, x, s] = String(q.token || "").split(".");
  if (!ADDR.test(a || "") || !(+x > Date.now()) || s !== await mac(await sec(env), a + "." + x)) throw new Bad("token");
  let ok;
  try {
    ok = await owns(env, a, id);
  } catch (e) {
    throw new Bad("chain");
  }
  if (!ok) throw new Bad("owner");
  const l = lobby(env);
  let t = await l.trait(id);
  if (!t) {
    t = await traits(env, id);
    if (!t.incomplete) await l.trait(id, t);
  }
  return { id, rar: t.rar, tat: t.tat, image: t.image };
}
async function route(req, env, ctx) {
  const u = new URL(req.url), p = u.pathname.replace(/\/+$/, ""), m = req.method;
  if (m === "GET" && p === "") return { ok: true, game: "Lionhearts Kingdoms", version: VERSION };
  if (m === "GET" && p === "/open") {
    if (!cache || Date.now() - cacheAt > 4e3) {
      cache = await lobby(env).open();
      cacheAt = Date.now();
    }
    return { ok: true, list: cache };
  }
  if (m === "GET" && p.startsWith("/info/")) {
    const c = p.slice(6).toUpperCase();
    if (!CODE.test(c)) throw new Bad("gone");
    const i = await room(env, c).info();
    if (!i) throw new Bad("gone");
    return { ok: true, room: i };
  }
  if (m !== "POST") throw new Bad("route");
  if (+(req.headers.get("content-length") || 0) > 4e3) throw new Bad("size");
  const q = await req.json().catch(() => null);
  if (!q || typeof q !== "object") throw new Bad("json");
  if (!await lobby(env).may(req.headers.get("cf-connecting-ip") || "x")) throw new Bad("slow");
  if (p === "/auth") {
    const x = MSG.exec(String(q.message || ""));
    if (!x) throw new Bad("sig");
    const t = Date.parse(x[2]);
    if (!(Math.abs(Date.now() - t) < 10 * 6e4)) throw new Bad("old");
    let a;
    try {
      a = signer(q.message, String(q.signature || ""));
    } catch (e) {
      throw new Bad("sig");
    }
    if (a !== x[1].toLowerCase()) throw new Bad("sig");
    const s = a + "." + (Date.now() + 7 * 864e5);
    return { ok: true, token: s + "." + await mac(await sec(env), s) };
  }
  if (p === "/create") {
    const size = int(q.size, 2, 4) ? q.size : 2, l = await lion(env, q);
    for (let i = 0; i < 5; i++) {
      const code = pick(5), r = await room(env, code).create({ code, size, open: !!q.open, boost: q.boost !== false, mode: q.mode, name: q.name, lion: l });
      if (r) {
        cacheAt = 0;
        return { ok: true, ...r };
      }
    }
    throw new Bad("error");
  }
  if (p === "/join") {
    const c = String(q.code || "").toUpperCase();
    if (!CODE.test(c)) throw new Bad("gone");
    const l = await lion(env, q), r = await room(env, c).join({ name: q.name, lion: l });
    if (r.error) throw new Bad(r.error);
    cacheAt = 0;
    return { ok: true, ...r };
  }
  throw new Bad("route");
}
var index_default = { async fetch(req, env, ctx) {
  const o = req.headers.get("origin") || "", okay = env.ORIGINS.split(",").map((s) => s.trim()), good = !o || okay.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) && env.LOCAL === "1";
  const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "vary": "origin", ...good && o ? { "access-control-allow-origin": o, "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST", "access-control-max-age": "86400" } : {} };
  if (req.method === "OPTIONS") return new Response(null, { status: good ? 204 : 403, headers: H });
  const w = /^\/ws\/([^/]+)$/.exec(new URL(req.url).pathname);
  if (w) {
    if (!good) return new Response("origin", { status: 403 });
    if ((req.headers.get("upgrade") || "").toLowerCase() !== "websocket" || !CODE.test(w[1])) return new Response("ws", { status: 400 });
    return room(env, w[1]).fetch(req);
  }
  if (!good) return new Response('{"ok":false,"error":"origin"}', { status: 403, headers: H });
  try {
    return new Response(JSON.stringify(await route(req, env, ctx)), { headers: H });
  } catch (e) {
    if (!(e instanceof Bad)) console.error(e);
    return new Response(JSON.stringify({ ok: false, error: e instanceof Bad ? e.message : "error" }), { status: e instanceof Bad ? 400 : 500, headers: H });
  }
} };
export {
  Lobby,
  Room,
  index_default as default,
  signer
};
/*! Bundled license information:

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)

@noble/curves/esm/utils.js:
@noble/curves/esm/abstract/modular.js:
@noble/curves/esm/abstract/curve.js:
@noble/curves/esm/abstract/weierstrass.js:
@noble/curves/esm/_shortw_utils.js:
@noble/curves/esm/secp256k1.js:
  (*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
