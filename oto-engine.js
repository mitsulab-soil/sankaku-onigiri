/* 音の水辺：音を作るところ。録音は使わず、すべてその場で合成する。
   OtoEngine(ctx, 出口, {seed, onNote}) → {set(名,{x,y,on}), plan(から,まで), volume}
   x：0=川（近く・生の楽器） 1=海（遠く・環境音と実験音）  y：0=奥 1=手前 */
(() => {
'use strict'
const TAU = Math.PI * 2
const hz = m => 440 * 2 ** ((m - 69) / 12)
/* 24秒ごとにゆっくり入れ替わる音の集まり（どれもレを中心に響く） */
const OTO = [[2, 4, 6, 9, 11], [2, 4, 7, 9, 11], [0, 2, 4, 7, 9], [2, 5, 7, 9, 0]]
const NAMES = ['gt', 'vc', 'nae', 'fushi', 'tane', 'zakuro', 'yuzu', 'mayu']

window.OtoEngine = function (ctx, out, opt = {}) {
  let s = opt.seed || (Math.random() * 1e9) | 0
  const R = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const rr = (a, b) => a + R() * (b - a), pick = a => a[(R() * a.length) | 0], sr = ctx.sampleRate
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g }
  const F = (type, f, q, to, gain) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (gain) b.gain.value = gain; if (to) b.connect(to); return b }

  /* 出口：低いうなりを切り、大きくなりすぎを抑える */
  const vol = G(1, out), lim = ctx.createDynamicsCompressor()
  lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 8; lim.attack.value = .006; lim.release.value = .3
  lim.connect(vol)
  const mix = F('highpass', 32, .6, lim)
  /* ひびき：左右で違う4.8秒の残響。高い音ほど早く消える */
  const conv = ctx.createConvolver(), irLen = (4.8 * sr) | 0, ir = ctx.createBuffer(2, irLen, sr)
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lp = 0
    for (let i = 0; i < irLen; i++) { const t = i / sr, k = .55 * Math.exp(-t * 1.1) + .03; lp += k * ((R() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * 1.35) * Math.min(1, t / .018) }
  }
  conv.buffer = ir
  const wetIn = F('highpass', 120, .5, conv), wet = G(.95, mix); conv.connect(wet)
  /* こだま：海の側だけに効く */
  const dl = ctx.createDelay(2), fb = G(.46), dlf = F('lowpass', 1900, .5, fb); dl.delayTime.value = .73; dl.connect(dlf); fb.connect(dl); dlf.connect(wetIn); dlf.connect(G(.35, mix))

  /* 雑音のもと */
  const noise = ctx.createBuffer(2, sr * 7, sr)
  for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1 }
  /* 弦をはじく音（カープラス・ストロング法）。作った音は取っておく */
  const cache = {}
  const pluckBuf = (m, bright, rev) => {
    const id = m + '_' + bright + (rev ? 'r' : '')
    if (cache[id]) return cache[id]
    const f = hz(m), p = sr / f, n = Math.floor(p - .5), fr = p - .5 - n, len = (sr * 3.6) | 0, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0)
    const line = new Float32Array(n + 1), pk = Math.max(1, (n * .17) | 0), ex = new Float32Array(n + 1); let lp = 0
    for (let i = 0; i <= n; i++) { lp += bright * ((R() * 2 - 1) - lp); ex[i] = lp }
    let mean = 0; for (let i = 0; i <= n; i++) { line[i] = ex[i] - ex[(i + n + 1 - pk) % (n + 1)]; mean += line[i] } mean /= n + 1
    for (let i = 0; i <= n; i++) line[i] -= mean
    const damp = Math.pow(.001, 1 / (f * (m < 50 ? 5.5 : 3.6)))
    let w = 0, ap = 0, px = 0, last = 0; const C = (1 - fr) / (1 + fr), L = n + 1
    /* 長さ n の輪＋平均（0.5標本）＋全域通過（端数） */
    const ring = new Float32Array(n); for (let i = 0; i < n; i++) ring[i] = line[i % L]
    let peak = 0
    for (let i = 0; i < len; i++) { const x = ring[w], av = (x + last) * .5 * damp; last = x; const y = C * av + px - C * ap; px = av; ap = y; ring[w] = y; w = (w + 1) % n; d[i] = x; if (Math.abs(x) > peak) peak = Math.abs(x) }
    for (let i = 0; i < len; i++) d[i] = d[i] / (peak || 1) * Math.min(1, i / 30) * Math.min(1, (len - i) / (sr * .5))
    if (rev) d.reverse()
    return cache[id] = b
  }

  /* 小人ごとの通り道：遠さ（明るさ・残響）と左右 */
  const V = {}
  for (const n of NAMES) {
    const inp = G(1), lp = F('lowpass', 9000, .4), pan = ctx.createStereoPanner(), lev = G(.0001), dry = G(1, mix), snd = G(.2, wetIn), ec = G(0, dl)
    inp.connect(lp); lp.connect(lev); lev.connect(pan); pan.connect(dry); pan.connect(snd); pan.connect(ec)
    V[n] = { n, inp, lp, pan, lev, dry, snd, ec, x: .3, y: .5, on: false, tk: null, tu: null }
  }
  function set(n, o, now = ctx.currentTime) {
    const v = V[n]; Object.assign(v, o)
    const g = (a, x, k = .25) => a.setTargetAtTime(x, now, k)
    g(v.lev.gain, v.on ? .42 + .58 * v.y : .0001, v.on ? .5 : .7); g(v.lp.frequency, 1500 * 2 ** (v.y * 3), .3)
    g(v.pan.pan, (v.x - .5) * 1.1); g(v.dry.gain, 1 - .62 * v.x); g(v.snd.gain, .14 + .6 * v.x + .25 * (1 - v.y)); g(v.ec.gain, Math.max(0, v.x - .4) * .55)
  }

  /* 山形の音量 */
  const env = (t, a, h, r, v, to) => { const g = G(0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + h); g.gain.setTargetAtTime(0, t + a + h, r / 4); return g }
  const osc = (type, f, t, e, to, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(e); return o }
  const buf = (b, t, to, rate = 1, off = 0, dur) => { const q = ctx.createBufferSource(); q.buffer = b; q.playbackRate.value = rate; q.connect(to); dur ? q.start(t, off, dur * rate) : q.start(t, off); return q }
  const scale = t => OTO[Math.floor(t / 24) % OTO.length]
  const near = (t, lo, hi) => { const c = scale(t), a = []; for (let m = lo; m <= hi; m++) if (c.includes(m % 12)) a.push(m); return a }

  /* 川の音と海の音。もどり値は、次に鳴るまでの秒数 */
  const K = {
    gt: {
      kawa(t, v, i) { const a = near(t, 50, 74); let k = (R() * (a.length - 5)) | 0, n = 3 + (R() * 4 | 0), q = t; const body = F('peaking', 210, 1.1, F('peaking', 2600, .8, i, -4), 4)
        if (R() < .55) buf(pluckBuf(pick(near(t, 38, 47)), .5), t, G(.42 * v, body))
        for (let j = 0; j < n; j++) { buf(pluckBuf(a[Math.max(0, Math.min(a.length - 1, k))], .62), q, G(rr(.32, .52) * v, body)); k += pick([1, 1, 2, -1, -2]); q += j % 2 ? .24 : .4 }
        return rr(4.6, 6.4) },
      umi(t, v, i) { const a = near(t, 62, 86); for (let j = 0; j < 9; j++) { const q = t + rr(0, 5); const p = ctx.createStereoPanner(); p.pan.value = rr(-.8, .8); p.connect(i); buf(pluckBuf(pick(a), .4, true), q, G(rr(.12, .28) * v, p), pick([.5, 1, 1])) } return rr(6.5, 9.5) }
    },
    vc: {
      kawa(t, v, i) { const m = pick(near(t, 38, 57)), d = rr(2.6, 4.6), e = t + d + 2.2, f = hz(m); const o = F('peaking', 300, 1.4, F('peaking', 800, 1.6, F('peaking', 2500, 2, i, -6), 3), 5), lp = F('lowpass', 600, .5, env(t, .45, d - .7, 1.1, .13 * v, o)); lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + d * .45); lp.frequency.linearRampToValueAtTime(700, t + d)
        const vb = ctx.createOscillator(), vg = G(0); vb.frequency.value = rr(4.8, 5.6); vg.gain.setValueAtTime(0, t + .5); vg.gain.linearRampToValueAtTime(9, t + 1.6); vb.connect(vg); vb.start(t); vb.stop(e)
        for (const [ty, dt, g] of [['sawtooth', -3, .55], ['sawtooth', 4, .45]]) { const w = osc(ty, f, t, e, G(g, lp), dt); vg.connect(w.detune) }
        buf(noise, t, F('bandpass', 1900, .8, env(t, .3, d - .6, .6, .012 * v, o)), 1, R() * 2, Math.min(4.8, d + .4)); return d + rr(.8, 2.6) },
      umi(t, v, i) { const d = 11, e = t + 18, a = [38, scale(t).includes(9) ? 45 : 43, 50]; for (const m of a) for (const [h, g] of [[1, .5], [2.003, .2], [3.008, .09], [.998, .4]]) osc('sine', hz(m) * h, t, e, env(t, 4.5, d - 6, 5, .1 * g * v, i)); return 10 }
    },
    nae: {
      kawa(t, v, i) { const a = near(t, 64, 81); let k = (R() * a.length) | 0, q = t; const n = 3 + (R() * 3 | 0), lp = F('lowpass', 2300, .7, F('peaking', 1100, 1.2, i, 4))
        for (let j = 0; j < n; j++) { const d = pick([.3, .3, .55, .9]), f = hz(a[Math.max(0, Math.min(a.length - 1, k))]), g = env(q, .035, d - .06, .16, .085 * v, lp); osc('square', f, q, q + d + .5, G(.55, g), -4); osc('sawtooth', f, q, q + d + .5, G(.4, g), 5); k += pick([-2, -1, -1, 1, 1, 2]); q += d + .04 } return rr(5.5, 8.5) },
      umi(t, v, i) { const a = near(t, 57, 76).filter((_, j) => j % 2 === 0), e = t + 17; const lp = F('lowpass', 500, 1.2, i); lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(1700, t + 6); lp.frequency.linearRampToValueAtTime(380, t + 13)
        for (let j = 0; j < 4; j++) { const f = hz(a[j % a.length]); const g = env(t + j * .6, 4, 3.5, 4.5, .05 * v, lp); osc('sawtooth', f, t, e, g, -6); osc('triangle', f, t, e, g, 6) } return rr(10, 13) }
    },
    fushi: {
      kawa(t, v, i) { const a = near(t, 33, 45), m = pick(a), g = F('lowpass', 900, .6, i); for (const [q, n, w] of [[0, m, 1], [1.5, m, .6], [2, pick(a), .8]]) { buf(pluckBuf(n, .22), t + q, G(.44 * w * v, g)); osc('sine', hz(n), t + q, t + q + 1.8, env(t + q, .015, .25, .9, .2 * w * v, g)) } return 4 },
      umi(t, v, i) { const m = pick([26, 33, 31]) + 12, e = t + 12, g = env(t, 3.2, 1.6, 4, .3 * v, i), o = osc('sine', hz(m), t, e, g); o.frequency.setValueAtTime(hz(m) * .985, t); o.frequency.linearRampToValueAtTime(hz(m), t + 4); osc('triangle', hz(m) * 2.002, t, e, G(.18, g)); return rr(8, 11) }
    },
    tane: {
      kawa(t, v, i) { const don = (q, w) => { const o = osc('sine', 128, q, q + .9, env(q, .004, .02, .5, .38 * w * v, i)); o.frequency.exponentialRampToValueAtTime(64, q + .09); buf(noise, q, F('lowpass', 700, .5, env(q, .002, .008, .06, .2 * w * v, i)), 1, R() * 5, .15) }, ta = (q, w) => buf(noise, q, F('bandpass', 1500, 1.3, env(q, .002, .012, .11, .26 * w * v, i)), 1, R() * 5, .3)
        don(t, 1); ta(t + 1, .7); don(t + 1.5, .55); don(t + 2, .85); ta(t + 3, .75); if (R() < .4) ta(t + 3.67, .35); return 4 },
      umi(t, v, i) { const o = osc('sine', 62, t, t + 6, env(t, .05, .1, 3.4, .5 * v, i)); o.frequency.exponentialRampToValueAtTime(38, t + 1.2); buf(noise, t, F('lowpass', 170, .8, env(t, .4, .6, 3, .75 * v, i)), .6, R(), 5); return rr(7, 12) }
    },
    zakuro: {
      kawa(t, v, i) { let q = t; const b = rr(2300, 3500), n = 2 + (R() * 4 | 0); for (let j = 0; j < n; j++) { const d = rr(.06, .15), o = osc('sine', b * rr(.92, 1.1), q, q + d + .12, env(q, .012, d - .02, .06, .05 * v, i)); o.frequency.exponentialRampToValueAtTime(b * rr(1.15, 1.45), q + d * .55); o.frequency.exponentialRampToValueAtTime(b * rr(.8, 1), q + d + .04); q += d + rr(.05, .16) } return rr(2.4, 6.5) },
      umi(t, v, i) { const a = near(t, 74, 93); let q = t; for (let j = 0; j < 5; j++) { const f = hz(pick(a)), g = env(q, .004, .01, .7, .055 * v, i), c = osc('sine', f, q, q + 1.4, g), md = G(0, c.frequency); md.gain.setValueAtTime(f * rr(.6, 2.6), q); md.gain.exponentialRampToValueAtTime(1, q + .5); osc('sine', f * pick([1.41, 2, 2.76, 3.5]), q, q + 1.4, md); q += pick([.17, .23, .37, .61, 1.1]) } return rr(3.5, 7.5) }
    },
    yuzu: {
      kawa(t, v, i) { const a = near(t, 74, 88); let q = t; for (let j = 0, n = 1 + (R() * 3 | 0); j < n; j++) { const f = hz(pick(a)), w = rr(.6, 1); for (const [h, g, d] of [[1, 1, 1.5], [2.76, .5, .8], [5.4, .22, .35], [8.93, .1, .16]]) if (f * h < sr * .45) osc('sine', f * h, q, q + d * 1.6 + .1, env(q, .002, .004, d, .11 * g * w * v, i)); q += pick([.25, .5, .75]) } return rr(3.2, 7) },
      umi(t, v, i) { const f = hz(pick(near(t, 50, 64))), e = t + 15; for (const [h, g, d] of [[1, 1, 11], [1.006, .8, 11], [2.71, .5, 8], [2.728, .4, 8], [5.15, .16, 5]]) osc('sine', f * h, t, e, env(t, .12, .1, d, .085 * g * v, i)); return rr(7, 11) }
    },
    mayu: {
      kawa(t, v, i) { /* 小川のせせらぎと、しずく */ const g = env(t, 1.6, 3.2, 2.2, .085 * v, i); buf(noise, t, F('bandpass', 1500, .45, g), 1, 0, 6.9); buf(noise, t, F('highpass', 4200, .4, G(.28, g)), 1, .1, 6.8)
        for (let j = 0; j < 11; j++) { const q = t + rr(0, 4.8), f = rr(520, 1500), o = osc('sine', f, q, q + .14, env(q, .003, .012, .07, rr(.012, .05) * v, i)); o.frequency.exponentialRampToValueAtTime(f * rr(1.3, 1.9), q + .06) } return 4.8 },
      umi(t, v, i) { /* 寄せて返す波 */ const d = rr(3, 4.2), g = env(t, d, .2, 5.2, .26 * v, i), lp = F('lowpass', 300, .4, g); lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(rr(1500, 2500), t + d); lp.frequency.exponentialRampToValueAtTime(320, t + d + 4.5); const q = buf(noise, t, lp, 1, 0); q.loop = true; q.stop(t + d + 7); return d + rr(3, 5) }
    }
  }
  /* から〜まで のあいだに始まる音を、前もって並べる */
  function plan(a, b) {
    for (const n of NAMES) { const v = V[n]; if (!v.on) { v.tk = v.tu = null; continue }
      const gk = Math.cos(v.x * Math.PI / 2), gu = Math.sin(v.x * Math.PI / 2)
      for (const [key, f, g] of [['tk', 'kawa', gk], ['tu', 'umi', gu]]) {
        if (g < .2) { v[key] = null; continue }
        if (v[key] === null) v[key] = a + (key === 'tu' ? rr(.05, 1.2) : n === 'tane' || n === 'fushi' ? 4 * Math.ceil(a / 4 + .02) - a : rr(.05, 1.6))
        if (v[key] < a) v[key] = a
        while (v[key] < b) { const t = v[key]; const d = K[n][f](t, g, v.inp); opt.onNote && opt.onNote(n, t, f); v[key] = t + d }
      } }
  }
  return { set, plan, vol: vol.gain, out: vol, pluckBuf, voices: V, NAMES }
}
})()
