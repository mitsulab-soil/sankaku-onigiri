/* 音の水辺：小人を置いて鳴らす画面。音は oto-engine.js */
(() => {
'use strict'
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const NIN = [
  ['gt', 'ギター', '弦のつまびき', '逆さに鳴る弦の粒'], ['vc', 'チェロ', '弓の長い音', '低くつづく響き'], ['nae', 'ピアニカ', '短いふし', 'ゆっくり開く和音'], ['fushi', 'ベース', 'ゆっくり歩く低音', '沈んで浮かぶ低音'],
  ['tane', 'たいこ', '足ぶみの拍', '遠い雷'], ['zakuro', 'ことり', 'さえずり', '電子の鳥'], ['yuzu', 'さじ', '器をたたく音', '鳴りやまない鉢'], ['mayu', '水', '小川としずく', '寄せて返す波']]
/* 並び：[見出し, ひとこと, {名:[横,縦]}]。上の6つはトップの「ふたつの軸」と同じ順 */
const NARABI = [
  ['身体性 × 空間性', '低音の歩みを、波が引き継ぐ。', { gt: [22, 62], fushi: [40, 78], mayu: [84, 48], vc: [70, 30] }],
  ['記憶 × 実験', '食卓のさじと、電子の鳥。', { yuzu: [16, 66], nae: [34, 44], zakuro: [88, 40], gt: [74, 74] }],
  ['身体性 × 記憶', '川べりで、みんなで合奏。', { gt: [20, 60], vc: [36, 72], fushi: [10, 80], tane: [26, 34], nae: [44, 46] }],
  ['身体性 × 実験', '拍だけが、近くに残る。', { tane: [12, 74], fushi: [28, 56], yuzu: [78, 34], zakuro: [66, 66], gt: [92, 58] }],
  ['記憶 × 空間性', '寝静まった家と、遠い海。', { vc: [80, 56], nae: [90, 30], yuzu: [70, 76], mayu: [62, 40] }],
  ['実験 × 空間性', '楽器が、風景にほどける。', { gt: [92, 88], vc: [73, 32], zakuro: [97, 14], yuzu: [76, 64], mayu: [95, 50], tane: [68, 4] }],
  ['音の汽水域', 'ちょうど、川と海の境目。', { gt: [44, 64], vc: [54, 46], nae: [50, 78], mayu: [48, 30], yuzu: [60, 66] }]]
const heru = matchMedia('(prefers-reduced-motion: reduce)'), still = () => { try { return heru.matches || localStorage.getItem('e') === 'tomaru' } catch (e) { return heru.matches } }
const st = $('.mizube'), iku = $('#narasu'), say = $('.hanashi'), H = {}
let ctx = null, eng = null, playing = false, last = 0, tm = 0, jun = 0, queue = [], drift = false, nemuri = 0, rec = null

/* ---- 小人 ---- */
for (const [k, name, kawa, umi] of NIN) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'oto-hito'; b.dataset.k = k
  b.innerHTML = `<i style="background-image:url(media/nk/${k}.webp)"></i><b>${name}</b>`
  st.append(b); H[k] = { k, name, kawa, umi, el: b, i: b.firstChild, x: .3, y: .5, on: false, f: 25, dir: 1, act: 0, goal: null }
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const doko = h => h.x < .3 ? '川の近く' : h.x < .46 ? '川より' : h.x < .56 ? '川と海の境目' : h.x < .75 ? '海より' : '海の遠く'
function kaku(h) {
  h.el.style.left = 4 + h.x * 92 + '%'; h.el.style.top = 26 + h.y * 66 + '%'; h.el.style.zIndex = 10 + (h.y * 80 | 0); h.el.style.setProperty('--o', .72 + .4 * h.y)
  h.i.style.backgroundPosition = `${h.f % 12 / 11 * 100}% ${(h.f / 12 | 0) / 2 * 100}%`; h.i.style.transform = `scaleX(${h.dir})`
}
function fuda(h) { h.el.setAttribute('aria-pressed', h.on); h.el.setAttribute('aria-label', `${h.name}。${h.on ? doko(h) + 'で鳴る' : '休み'}。矢印キーで動く`) }
function todoke(h) { if (eng) eng.set(h.k, { x: h.x, y: h.y, on: h.on }) }
function ima(h) { say.innerHTML = ''; const b = document.createElement('b'); b.textContent = h.name; say.append(b, h.on ? `${doko(h)}　${h.x < .46 ? h.kawa : h.x < .56 ? h.kawa + ' ＋ ' + h.umi : h.umi}` : '休み') }
function oku(h, x, y) { h.x = clamp(x, 0, 1); h.y = clamp(y, 0, 1); kaku(h) }
function kaeru(h, on) { h.on = on; h.f = on ? 8 : 25; h.goal = null; kaku(h); fuda(h); todoke(h); ima(h); kakikomi() }

/* ---- 並びをURLに書く ---- */
let kt = 0
const moji = () => NIN.filter(([k]) => H[k].on).map(([k]) => k + '.' + Math.round(H[k].x * 100) + '.' + Math.round(H[k].y * 100)).join('_')
function kakikomi() { $$('.narabi button').forEach((b, i) => b.setAttribute('aria-pressed', i === narabi)); clearTimeout(kt); kt = setTimeout(() => history.replaceState(null, '', '#m=' + moji()), 400) }
let narabi = -1
function naraberu(m) {
  let j = 0; const fu = matchMedia('(max-aspect-ratio:1/1)').matches ? .185 : .075
  for (const k in H) { const h = H[k], p = m[k]; h.on = !!p; h.goal = null; h.f = p ? 8 : 25; if (p) oku(h, p[0] / 100, p[1] / 100); else { oku(h, (fu > .1 ? .09 : .04) + (j % 4) * fu + (j > 3 ? fu / 2 : 0), j > 3 ? .8 : 1); j++ } fuda(h); todoke(h) }
  kakikomi()
}
function yobu(i) { narabi = i; naraberu(NARABI[i][2]); say.innerHTML = ''; const b = document.createElement('b'); b.textContent = NARABI[i][0]; say.append(b, NARABI[i][1]) }

/* ---- 音 ---- */
const ryo = $('#ryo'), oto = () => (ryo.value / 100) ** 1.6
function okosu() {
  if (ctx) return
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' })
  eng = OtoEngine(ctx, ctx.destination, { onNote: (n, t, f) => queue.push([t, n, f]) })
  window.mizubeEngine = eng
  ctx.onstatechange = () => { if (playing && ctx.state !== 'running') tomeru(true) }
}
function susumu() { if (!playing) return; const t = ctx.currentTime, to = t + (document.hidden ? 3.2 : 1.1); if (to > last) { eng.plan(Math.max(last, t + .06), to); last = to } if (nemuri && Date.now() > nemuri) { nemuri = 0; $('#nemuri').value = '0'; tomeru(false, 12) } }
async function hajimeru() {
  okosu(); const my = ++jun
  try { await ctx.resume() } catch (e) {}
  if (my !== jun) return
  if (ctx.state !== 'running') { say.textContent = '音を出せませんでした。もう一度押してください。'; return }
  if (!Object.values(H).some(h => h.on)) yobu(6)
  const t = ctx.currentTime; eng.vol.cancelScheduledValues(t); eng.vol.setValueAtTime(.0001, t); eng.vol.setTargetAtTime(oto(), t, .5)
  for (const k in H) todoke(H[k])
  playing = true; last = 0; susumu(); clearInterval(tm); tm = setInterval(susumu, 250); men()
}
function tomeru(sugu, byo = 1.2) {
  if (!playing && !sugu) return
  playing = false; clearInterval(tm); const my = ++jun, t = ctx.currentTime; eng.vol.cancelScheduledValues(t); eng.vol.setValueAtTime(eng.vol.value, t); eng.vol.setTargetAtTime(0, t, byo / 4)
  for (const k in eng.voices) eng.voices[k].tk = eng.voices[k].tu = null
  queue = []; if (rec) rokuon(); setTimeout(() => { if (my === jun) ctx.suspend() }, byo * 1000 + 300); men()
}
function men() { iku.classList.toggle('on', playing); iku.querySelector('span').textContent = playing ? '止める' : '鳴らす'; st.classList.toggle('naru', playing) }
iku.onclick = () => playing ? tomeru() : hajimeru()
ryo.oninput = () => { if (playing) { eng.vol.cancelScheduledValues(ctx.currentTime); eng.vol.setTargetAtTime(oto(), ctx.currentTime, .08) } }

/* ---- さわる：つかんで動かす。軽く押すと、休む・起きる ---- */
for (const k in H) {
  const h = H[k], e = h.el; let d = null
  e.addEventListener('pointerdown', ev => { if (ev.button) return; const r = st.getBoundingClientRect(); d = { px: ev.clientX, py: ev.clientY, x: h.x, y: h.y, w: r.width * .92, t: r.height * .66, m: false }; h.goal = null; e.setPointerCapture(ev.pointerId) })
  e.addEventListener('pointermove', ev => {
    if (!d) return; const dx = ev.clientX - d.px, dy = ev.clientY - d.py
    if (!d.m && Math.hypot(dx, dy) < 7) return
    if (!d.m) { d.m = true; e.classList.add('motsu'); if (!h.on) h.on = true, fuda(h) }
    if (Math.abs(ev.movementX) > 1) h.dir = ev.movementX > 0 ? 1 : -1
    narabi = -1; h.f = (h.f + 1) % 8; oku(h, d.x + dx / d.w, d.y + dy / d.t); todoke(h); ima(h)
  })
  const owari = ev => { if (!d) return; const m = d.m; d = null; e.classList.remove('motsu'); if (m) { h.f = 8; kaku(h); fuda(h); kakikomi(); h.osu = true; setTimeout(() => h.osu = false, 60) } }
  e.addEventListener('pointerup', owari); e.addEventListener('pointercancel', owari)
  e.addEventListener('click', () => { if (h.osu) return; narabi = -1; kaeru(h, !h.on) })
  e.addEventListener('keydown', ev => { const s = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[ev.key]; if (!s) return; ev.preventDefault(); narabi = -1; if (!h.on) h.on = true, h.f = 8; if (s[0]) h.dir = Math.sign(s[0]); h.goal = null; oku(h, h.x + s[0], h.y + s[1]); fuda(h); todoke(h); ima(h); kakikomi() })
}

/* ---- 動き：鳴ったときに弾む。おまかせで歩く ---- */
let T = 0
function wa(h, f) { if (still()) return; const w = document.createElement('span'); w.className = 'wa ' + f; w.style.left = h.el.style.left; w.style.top = h.el.style.top; st.append(w); setTimeout(() => w.remove(), f === 'umi' ? 3600 : 1300) }
function ugoki() {
  if (document.hidden) { if (queue.length > 200) queue = []; return } T++
  if (playing) { const t = ctx.currentTime; queue = queue.filter(([a, n, f]) => { if (a > t) return true; const h = H[n]; if (h.on && t - a < .5) { h.act = f === 'umi' ? 14 : 8; h.umi_ = f === 'umi'; wa(h, f) } return false }) }
  for (const k in H) {
    const h = H[k]; if (!h.on || h.el.classList.contains('motsu')) continue
    if (drift && playing) { if (!h.goal && Math.random() < .012) h.goal = [clamp(h.x + (Math.random() - .5) * .7, .02, .98), clamp(h.y + (Math.random() - .5) * .5, .05, .95)]
      if (h.goal) { const dx = h.goal[0] - h.x, dy = h.goal[1] - h.y, l = Math.hypot(dx, dy); if (l < .008) { h.goal = null; h.f = 8; todoke(h); fuda(h); kakikomi() } else { h.dir = dx > 0 ? 1 : -1; h.f = T % 8; oku(h, h.x + dx / l * .0045, h.y + dy / l * .0045); if (T % 6 === 0) todoke(h) } continue } }
    if (still()) continue
    if (h.act > 0) { h.act--; h.f = h.umi_ ? 11 + [0, 1, 2, 3, 2, 1][T >> 1 & 7] || 11 : 29 + (7 - h.act) * 5 / 8 | 0; if (h.act <= 0) h.f = 8; kaku(h) }
  }
}
setInterval(ugoki, 90)

/* ---- 道具 ---- */
const nb = $('.narabi'); NARABI.forEach(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { yobu(i); if (!playing) hajimeru() }; nb.append(b) })
$('#makase').onclick = e => { drift = !drift; narabi = -1; e.currentTarget.setAttribute('aria-pressed', drift); if (drift && !playing) hajimeru(); if (!drift) for (const k in H) if (H[k].goal) { H[k].goal = null; H[k].f = 8; kaku(H[k]) } }
$('#nemuri').onchange = e => { nemuri = +e.target.value ? Date.now() + e.target.value * 6e4 : 0 }
$('#okuru').onclick = async e => { const b = e.currentTarget, u = location.origin + location.pathname + '#m=' + moji(); let ok = true; try { await navigator.clipboard.writeText(u) } catch (x) { ok = false; prompt('このリンクをコピーしてください', u) } if (ok) { b.textContent = 'コピーしました'; setTimeout(() => b.textContent = 'リンクをコピー', 2000) } }
/* 録る：この端末の中だけで録り、ファイルとして保存する */
const rb = $('#toru'); let rd = null, rt = 0
if (!window.MediaRecorder) rb.hidden = true
async function rokuon() {
  if (rec) { const r = rec; rec = null; clearInterval(rt); rb.textContent = '録る'; rb.setAttribute('aria-pressed', false); if (r.state !== 'inactive') r.stop(); return }
  if (!playing) await hajimeru(); if (!playing) return
  if (!rd) { rd = ctx.createMediaStreamDestination(); eng.out.connect(rd) }
  const ty = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), kiri = [], r = rec = new MediaRecorder(rd.stream, { mimeType: ty, audioBitsPerSecond: 192000 }), s0 = Date.now()
  r.ondataavailable = e => { if (e.data.size) kiri.push(e.data) }
  r.onstop = () => { const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob(kiri, { type: ty })); a.download = `音の水辺_${d.getMonth() + 1}月${d.getDate()}日_${d.getHours()}時${d.getMinutes()}分.${ty.includes('mp4') ? 'm4a' : 'webm'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4) }
  r.start(1000); rb.setAttribute('aria-pressed', true)
  const f = () => { const q = (Date.now() - s0) / 1000 | 0; rb.textContent = `録音を終えて保存　${q / 60 | 0}:${String(q % 60).padStart(2, '0')}`; if (q >= 600) rokuon() }; f(); rt = setInterval(f, 500)
}
rb.onclick = rokuon

/* ---- はじめの並び ---- */
function yomu() {
  const h = decodeURIComponent(location.hash), k = h.match(/^#k=([0-6])$/), m = h.match(/^#m=([\w.]+)$/)
  if (k) return yobu(+k[1])
  if (m) { const o = {}; m[1].split('_').forEach(p => { const [n, x, y] = p.split('.'); if (H[n] && x !== '' && isFinite(x) && isFinite(y)) o[n] = [clamp(+x, 0, 100), clamp(+y, 0, 100)] }); if (Object.keys(o).length) { narabi = -1; return naraberu(o) } }
  yobu(6)
}
addEventListener('hashchange', yomu); yomu(); men()
})()
