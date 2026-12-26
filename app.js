/* AsgardReborn : WIKI（2026-12-16 終端機風格）。資料由 wiki-site/sync_site.py 從伺服器產生，這支只管畫面。
   核心：branches(種類, 編號, 從哪裡來) 回傳「下一層有什麼」，每一頁的關係樹、每一個節點的展開都用它。 */
'use strict';
let W, DESC = null;
const X = {};
const $ = (s, r = document) => r.querySelector(s);
const num = (n) => Number(n || 0).toLocaleString('en-US');
const big = (n) => (n >= 1e8 ? +(n / 1e8).toFixed(2) + ' 億' : n >= 1e5 ? +(n / 1e4).toFixed(1) + ' 萬' : num(n));
const gold = (g) => (!g ? 0 : Array.isArray(g) ? (g[1] ? (g[0] === g[1] ? big(g[0]) : `${big(g[0])}～${big(g[1])}`) : 0) : big(g));
const uniq = (a) => [...new Set(a)];
const push = (o, k, v) => (o[k] ||= []).push(v);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (x) => { if (Array.isArray(x)) x.forEach(add); else if (x !== null && x !== undefined && x !== false) el.append(x.nodeType ? x : String(x)); };
  kids.forEach(add);
  return el;
}

// ---------- 種類：名稱、顏色、圖、連結 ----------
const TYPE = { region: '地區', map: '地圖', npc: 'NPC', quest: '任務', mon: '怪物', item: '物品', skill: '技能', title: '稱號', event: '活動', sys: '系統', inst: '副本' };
const CUR = { gold: '金幣', epoint: '活動點數' };
const STAT = { hp: 'HP', mp: 'MP', sp: 'SP', str: '力量', dex: '敏捷', int: '智力', con: '體質', wis: '智慧', ac: '物理防禦', mc: '魔法防禦', atk: '攻擊', crit: '爆擊' };
// 每個圖示一個小檔，捲到才下載；沒圖的放種類色點
function sprite(dir, c, box, cls) {
  const out = h('span', { class: 'pic ' + (cls || ''), style: `width:${box}px;height:${box}px`, 'aria-hidden': 'true' });
  if (!c || !c[0]) { out.append(h('i', { class: 'none' })); return out; }
  const [name, w, ht] = c, f = Math.min(box / w, box / ht), k = f >= 1 ? Math.floor(f) : f; if (k < 1) out.classList.add('dn');
  out.append(h('img', { src: `img/${dir}/${name}.webp`, width: Math.round(w * k), height: Math.round(ht * k), loading: 'lazy', decoding: 'async', alt: '' }));
  return out;
}
const itemPic = (i, box = 32) => sprite('i', W.cells[W.items[i][2]], box, 'item');
const body = (p, box) => sprite('m', W.monPics[p], box, 'body');
const skPic = (kind, i, box = 32) => sprite('s', [W.skillIcons[kind]?.[i], box, box], box);
const mapImg = (m, alt) => (W.maps[m]?.i ? h('img', { src: `mapimg/${m}.webp`, width: W.maps[m].i[0], height: W.maps[m].i[1], loading: 'lazy', decoding: 'async', alt: alt ?? '' }) : h('span', { class: 'noimg' }, '還沒有地圖圖片'));
const mapName = (m) => W.maps[m]?.n || `未命名地圖 ${m}`;
const lvText = (a, b) => (!a && !b ? '' : a === b ? `Lv ${a}` : `Lv ${a}～${b}`);
const PIC = {
  region: (i, b) => thumb(X.region[i].face, b), map: (i, b) => thumb(i, b), npc: (i, b) => body(W.npcs[i].p, b), mon: (i, b) => body(W.mons[i].p, b), item: itemPic,
  skill: (i, b) => skPic(...(W.skills[i][7] || ['spell', null]), b), title: (i, b) => skPic('spell', W.titles[i][5], b),
};
const mapSmall = (m) => (W.maps[m]?.i ? h('img', { src: `img/t/${m}.webp`, loading: 'lazy', decoding: 'async', alt: '' }) : mapImg(m));
const thumb = (m, b) => h('span', { class: 'pic shot', style: `width:${b}px;height:${b}px` }, W.maps[m]?.i ? mapSmall(m) : h('i', { class: 'none' }));
const NAME = {
  region: (i) => i, map: mapName, npc: (i) => W.npcs[i].n, mon: (i) => W.mons[i].n, item: (i) => W.items[i][1], quest: (i) => W.quests[i].n,
  skill: (i) => W.skills[i][3], title: (i) => W.titles[i][1], event: (i) => W.events[i].n, sys: (i) => W.systems[i].n, inst: (i) => W.inst[i].n,
};
const SUB = {
  region: (i) => lvText(...X.region[i].lv), map: (i) => lvText(...mapLv(i)), npc: (i) => mapName(W.npcs[i].m), mon: (i) => `Lv ${W.mons[i].lv}${W.mons[i].b ? '　頭目' : ''}`,
  item: (i) => (W.items[i][4] ? `Lv ${W.items[i][4]}　` : '') + kindOf(i), quest: (i) => `Lv ${W.quests[i].lo}${W.quests[i].hi ? '～' + W.quests[i].hi : ' 起'}${W.quests[i].k === 1 ? '　每日' : ''}`,
  skill: (i) => W.jobs[W.skills[i][1]], title: (i) => Object.entries(W.titles[i][3]).map(([k, v]) => `${STAT[k] || k} ${v > 0 ? '+' : ''}${v}`).join('　'), event: (i) => (W.events[i].off ? '未開放　' : '') + W.events[i].w, sys: (i) => W.systems[i].c, inst: (i) => W.inst[i].q,
};
const KEY = { npc: (i) => W.npcs[i].id, mon: (i) => W.mons[i].id, item: (i) => W.items[i][0], quest: (i) => W.quests[i].id, skill: (i) => W.skills[i][0], title: (i) => W.titles[i][0], event: (i) => W.events[i].id, sys: (i) => W.systems[i].id };
const href = (t, i) => (t === 'inst' ? '#sys/instance' : '#' + t + '/' + encodeURIComponent(KEY[t] ? KEY[t](i) : i));
const kindOf = (i) => { const [a, b] = W.subs[W.items[i][3]].split('|'); return b || a; };
const catOf = (i) => W.subs[W.items[i][3]].split('|')[0];
const mapLv = (m) => { const l = (X.monOn[m] || []).map((i) => W.mons[i].lv).filter(Boolean); return l.length ? [Math.min(...l), Math.max(...l)] : [0, 0]; };
const jobsText = (j) => (j ? j.map((x) => W.jobs[x]).join('、') : '全職業');
const tag = (t, c) => h('span', { class: 'tag ' + (c || '') }, t);

// ---------- 索引 ----------
const parentRegion = (r) => ({ 斯歐米森林: '斯歐米', 童話幻境魔王區: '童話幻境', 依卡魯斯原野: '依卡魯斯' }[r] || r.replace(/(森林|原野)$/, '')) || r;
function index() {
  X.monOn = {}; X.npcOn = {}; X.drop = {}; X.sell = {}; X.qNpc = {}; X.qKill = {}; X.qNeed = {}; X.qGive = {}; X.qFrom = {}; X.next = {}; X.craft = {}; X.use = {}; X.recipe = {}; X.box = {}; X.unbox = {}; X.evNpc = {}; X.evItem = {};
  X.out = {}; X.in = {}; X.teleOf = {}; X.instMap = {}; X.instNpc = {}; X.id = {};
  for (const t of Object.keys(KEY)) X.id[t] = new Map();
  W.npcs.forEach((n, i) => { push(X.npcOn, n.m, i); X.id.npc.set(String(n.id), i); });
  W.mons.forEach((m, i) => { [m.id, ...(m.a || [])].forEach((k) => X.id.mon.set(String(k), i)); m.m.forEach((k) => push(X.monOn, k, i)); m.d.forEach((k) => push(X.drop, k, i)); });
  for (const l of Object.values(X.monOn)) l.sort((a, b) => W.mons[a].lv - W.mons[b].lv);
  W.items.forEach((x, i) => X.id.item.set(x[0], i));
  W.shops.forEach((s) => s.i.forEach((g) => s.w.forEach((w) => push(X.sell, g[0], [w, `${num(g[1])} ${CUR[g[2] || s.c] || s.c}`]))));
  W.quests.forEach((q, i) => {
    X.id.quest.set(q.id, i);
    uniq([...(q.w || []), ...(q.rw || [])]).forEach((w) => push(X.qNpc, w, i));
    (q.talk || []).forEach((t) => t[2].forEach((w) => { if (!(X.qNpc[w] || []).includes(i)) push(X.qNpc, w, i); }));
    uniq((q.kill || []).flatMap((k) => k[2])).forEach((m) => push(X.qKill, m, i));
    (q.need || []).forEach((n) => [n[0], ...(n[2] || [])].forEach((k) => push(X.qNeed, k, i)));
    uniq([...(q.ri || []), ...(q.jr || []).flatMap((r) => r[1])].flatMap((r) => [r[0], ...(r[2] || [])])).forEach((k) => push(X.qGive, k, i));
    (q.from || []).forEach(([k, ms]) => { push(X.qFrom, k, [i, ms]); });
    (q.pre || []).forEach((p) => push(X.next, p, i));
  });
  W.crafts.forEach((c, ci) => c.r.forEach((r) => { r[1].forEach((o) => push(X.craft, o, [ci, r])); r[0].forEach((x) => push(X.use, x[0], r[1][0])); }));
  W.recipes.forEach((r) => { push(X.recipe, r[2], r); r[1].forEach((x) => push(X.use, x[0], r[2])); });
  W.boxes.forEach(([b, l]) => { X.unbox[b] = l; l.forEach((i) => push(X.box, i, b)); });
  W.warps.forEach((w) => { push(X.out, w[0], w); push(X.in, w[3], w); });
  W.tele.forEach((t) => push(X.teleOf, t[0], t));
  W.inst.forEach((x, i) => { x.m.forEach((m) => push(X.instMap, m, i)); x.w.forEach((w) => push(X.instNpc, w, i)); });
  W.skills.forEach((s, i) => X.id.skill.set(s[0], i));
  W.titles.forEach((t, i) => X.id.title.set(String(t[0]), i));
  ['events', 'systems'].forEach((k) => W[k].forEach((e, i) => {
    const t = k === 'events' ? 'event' : 'sys'; X.id[t].set(e.id, i);
    e.b.forEach((b) => { (b.w || []).forEach((w) => push(X.evNpc, w, [t, i])); (b.i || []).forEach((x) => push(X.evItem, x, [t, i, b.nt?.[x]])); });
  }));
  // 地區：村莊和它外面的森林放在一起
  X.region = {}; const order = new Map(W.regions.map((r, i) => [r, i]));
  for (const [k, m] of Object.entries(W.maps)) {
    if (!m.n) continue;
    const r = parentRegion(m.r); (X.region[r] ||= { maps: [], o: 999, cats: {} }).maps.push(+k);
    X.region[r].o = Math.min(X.region[r].o, order.get(m.r) ?? 998); X.region[r].cats[m.c] = (X.region[r].cats[m.c] || 0) + 1;
  }
  for (const r of Object.values(X.region)) {
    const l = r.maps.map(mapLv).filter((x) => x[1]); r.lv = l.length ? [Math.min(...l.map((x) => x[0])), Math.max(...l.map((x) => x[1]))] : [0, 0];
    r.town = r.maps.filter((m) => W.maps[m].c === '城鎮').sort((a, b) => (X.npcOn[b] || []).length - (X.npcOn[a] || []).length)[0];
    r.face = r.town ?? [...r.maps].sort((a, b) => (X.monOn[b] || []).length - (X.monOn[a] || []).length)[0];
    r.cat = r.town !== undefined && (X.npcOn[r.town] || []).length ? '城鎮' : Object.entries(r.cats).sort((a, b) => b[1] - a[1])[0][0];
  }
  route();
}

// ---------- 怎麼去：傳送官能到的圖當起點，往外一步一步走 ----------
function route() {
  X.back = {}; const dist = {}; let edge = [];
  for (const [m, o] of Object.entries(W.maps)) if (o.t) { dist[m] = 0; edge.push(+m); }
  const tele = {}; W.tele.forEach((t) => push(tele, W.npcs[t[0]].m, t)); W.inst.forEach((x, i) => x.w.forEach((w) => push(tele, W.npcs[w].m, [w, x.m[0], x.q, i])));
  X.tele = tele;
  while (edge.length) {
    const nx = [];
    for (const m of edge) {
      for (const w of X.out[m] || []) if (dist[w[3]] === undefined) { dist[w[3]] = dist[m] + 1; X.back[w[3]] = ['w', w]; nx.push(w[3]); }
      for (const t of tele[m] || []) if (t[1] !== undefined && dist[t[1]] === undefined) { dist[t[1]] = dist[m] + 1; X.back[t[1]] = ['t', t]; nx.push(t[1]); }
    }
    for (const m of edge) for (const i of X.instMap[m] || []) for (const k of W.inst[i].m) if (dist[k] === undefined) { dist[k] = dist[m] + 1; X.back[k] = ['i', i]; nx.push(k); }
    edge = nx;
  }
}
function pathFrom(a, b) {
  const seen = { [a]: null }; let q = [a];
  while (q.length && seen[b] === undefined) { const n = []; for (const m of q) for (const w of X.out[m] || []) if (seen[w[3]] === undefined) { seen[w[3]] = w; n.push(w[3]); } q = n; }
  if (seen[b] === undefined) return null;
  const out = []; for (let m = b; seen[m]; m = seen[m][0]) out.unshift(seen[m]); return out;
}
const aMap = (m) => h('a', { href: href('map', m) }, mapName(m));
const aNpc = (i) => h('a', { href: href('npc', i) }, W.npcs[i].n);
const walk = (w) => ['走到 ', h('b', {}, `(${w[1]}, ${w[2]})`), ' → 進入 ', aMap(w[3])];
function stepsTo(m) {
  const steps = []; let at = m;
  while (!W.maps[at]?.t && X.back[at]) {
    const [k, v] = X.back[at];
    if (k === 'w') { steps.unshift(walk(v)); at = v[0]; }
    else if (k === 't') { const n = W.npcs[v[0]]; steps.unshift([`找 `, aNpc(v[0]), ` (${n.x}, ${n.y}) 傳送到 `, aMap(v[1]), v[2] ? h('small', {}, v[2]) : null]); at = n.m; }
    else { steps.unshift(['在副本裡打過前面的地圖，就會到 ', aMap(at)]); at = W.inst[v].m[0]; if (steps.length > 40) return null; }
  }
  const t = W.maps[at]?.t; if (!t) return null;
  return [['找各大城的 ', h('b', {}, '地圖傳送官'), '（免費），選 ', t.map((x, i) => [i ? ' → ' : '', h('b', {}, `「${x}」`)])], ...steps];
}
let FROM = 2001; try { FROM = +localStorage.getItem('from') || 2001; } catch { /* 隱私模式 */ }
const TOWNS = () => ['米魯里斯城', '斯歐米城', '路爾斯城', '魔界村', '海賊村', '加利卡拉', '伊卡魯斯城', '萊貝雅城鎮', '櫻花村', '科斯莫多廣場', '阿尼姆斯'].map((n) => Object.keys(W.maps).filter((m) => W.maps[m].n === n).sort((a, b) => (X.npcOn[b] || []).length - (X.npcOn[a] || []).length)[0]).filter((m) => m && X.out[m]).map(Number);
function goBox(m) {
  const s = stepsTo(m), box = h('div', { class: 'go' });
  box.append(s ? h('ol', { class: 'steps' }, s.map((x) => h('li', {}, x))) : h('p', { class: 'none' }, '目前查不到怎麼進去。'));
  const towns = TOWNS(); if (!towns.length) return box;
  const out = h('div', {});
  const draw = () => { const p = pathFrom(FROM, m); out.replaceChildren(p ? (p.length ? h('ol', { class: 'steps' }, p.map((w) => h('li', {}, walk(w)))) : h('p', { class: 'none' }, '你已經在這裡了。')) : h('p', { class: 'none' }, '從這裡走不到，請用傳送官。')); };
  box.append(h('details', { class: 'walk', ontoggle: draw }, h('summary', {}, '用走的怎麼去'), h('label', {}, '從 ', h('select', { onchange: (e) => { FROM = +e.target.value; try { localStorage.setItem('from', FROM); } catch { /* 隱私模式 */ } draw(); } }, towns.map((t) => h('option', { value: t, selected: t === FROM }, mapName(t))))), out));
  return box;
}

// ---------- 下一層有什麼 ----------
const B = (title, type, list, opt) => ({ h: title, t: type, l: list.map((x) => (Array.isArray(x) ? (x.length > 1 && typeof x[0] === 'string' && TYPE[x[0]] ? x : [type, ...x]) : [type, x])), ...opt });
const G = (title, m) => ({ h: title, t: 'map', el: () => goBox(m) });
const npcRole = (i) => [X.qNpc[i] && '任務', W.npcs[i].s !== undefined && '商店', W.npcs[i].c && '製作', (X.teleOf[i] || X.instNpc[i]) && '傳送'].filter(Boolean);
// 同一張圖上同名、沒有功能的（礦脈、雪堆）併成一列
const npcList = (l) => { const g = new Map(); [...l].sort((a, b) => npcRole(b).length - npcRole(a).length).forEach((i) => { const r = npcRole(i).join('・'), k = r ? 'i' + i : W.npcs[i].n + W.npcs[i].m; g.has(k) ? g.get(k)[2]++ : g.set(k, [i, r, 1]); }); return [...g.values()].map(([i, r, n]) => [i, n > 1 ? `${n} 個` : r]); };
const dropGroups = (d) => W.cats.map((c) => [c, d.filter((i) => catOf(i) === c)]).filter((x) => x[1].length);
function branches(t, i, from) {
  const out = [];
  if (t === 'region') {
    const r = X.region[i]; const n = r.maps.flatMap((m) => X.npcOn[m] || []);
    const has = (f) => npcList(n.filter(f));
    out.push(B('給任務的 NPC', 'npc', has((x) => X.qNpc[x]), { open: 2 }), B('商店與製作', 'npc', has((x) => !X.qNpc[x] && (W.npcs[x].s !== undefined || W.npcs[x].c))), B('傳送與副本入口', 'npc', has((x) => X.teleOf[x] || X.instNpc[x])),
      B('打怪的地方', 'map', r.maps.filter((m) => X.monOn[m]).sort((a, b) => mapLv(a)[0] - mapLv(b)[0]), { open: 2 }),
      B('通往其他地區', 'region', uniq(r.maps.flatMap((m) => (X.out[m] || []).map((w) => parentRegion(W.maps[w[3]].r)))).filter((x) => x !== i && X.region[x])));
  }
  if (t === 'map') {
    if (from !== 'region') out.push(G('怎麼去', i));
    if (from !== 'npc' && from !== 'mon' && from !== 'item' && from !== 'quest') {
      out.push(B('這裡的怪物', 'mon', X.monOn[i] || []), B('這裡的 NPC', 'npc', npcList(X.npcOn[i] || [])));
    }
    if (!from) out.push(B('這裡能接的任務', 'quest', uniq((X.npcOn[i] || []).flatMap((n) => X.qNpc[n] || []))));
    if (!from || from === 'region') out.push(B('出口', 'map', (X.out[i] || []).map((w) => [w[3], `走到 (${w[1]}, ${w[2]})`])));
  }
  if (t === 'npc') {
    const n = W.npcs[i];
    if (from !== 'map' && from !== 'region') out.push(B('在哪裡', 'map', [[n.m, `座標 (${n.x}, ${n.y})`]], { open: 1 }));
    if (from === 'item' || from === 'quest') return out;
    out.push(B('能接的任務', 'quest', [...(X.qNpc[i] || [])].sort((a, b) => W.quests[a].lo - W.quests[b].lo), { open: 1 }));
    if (n.s !== undefined) { const s = W.shops[n.s]; out.push(B('賣什麼', 'item', s.i.map((g) => [g[0], `${num(g[1])} ${CUR[g[2] || s.c] || s.c}`]))); }
    (n.c || []).forEach((c) => out.push(B(W.crafts[c].t || '製作', 'item', uniq(W.crafts[c].r.map((r) => r[1][0])))));
    out.push(B('傳送到', 'map', (X.teleOf[i] || []).map((x) => [x[1], x[2]])), B('副本入口', 'inst', X.instNpc[i] || []), B('相關活動與系統', 'event', (X.evNpc[i] || []).map((x) => [x[0], x[1]])));
  }
  if (t === 'mon') {
    const m = W.mons[i];
    if (from !== 'map') out.push(B('在哪裡', 'map', [...m.m].sort((a, b) => (W.maps[a].t ? 0 : 1) - (W.maps[b].t ? 0 : 1)), { open: 1, none: '目前沒有出現在任何地圖。' }));
    if (from !== 'item') { if (from) out.push(B('會掉什麼', 'item', m.d)); else dropGroups(m.d).forEach(([c, l]) => out.push(B('掉落：' + c, 'item', l))); }
    if (from !== 'item' && from !== 'quest') out.push(B('打牠的任務', 'quest', X.qKill[i] || []));
  }
  if (t === 'quest') {
    const q = W.quests[i];
    if (from !== 'npc') out.push(B('找誰接', 'npc', q.w || [], { open: from ? 0 : 2 }));
    if (!from) out.push(B('要先完成', 'quest', q.pre || []));
    out.push(B('要打的怪', 'mon', (q.kill || []).flatMap((k) => k[2].slice(0, 4).map((m) => [m, `${k[0] !== W.mons[m].n && !k[0].includes(W.mons[m].n) ? `任務寫「${k[0]}」　` : ''}${num(k[1])} 隻`])), { open: from ? 0 : 1, text: (q.kill || []).filter((k) => !k[2].length).map((k) => `${k[0]} ${num(k[1])} 次`) }));
    out.push(B('要交的東西', 'item', (q.need || []).map((n) => [n[0], `×${num(n[1])}`]), { open: from ? 0 : 1 }));
    out.push(B('要找的人', 'npc', uniq((q.talk || []).flatMap((x) => x[2])), { text: (q.talk || []).filter((x) => !x[2].length).map((x) => x[0]) }));
    if (!from && q.rw && q.rw.some((w) => !(q.w || []).includes(w))) out.push(B('回報給', 'npc', q.rw));
    out.push(B('獎勵', 'item', [...(q.ri || []).map((r) => [r[0], `×${num(r[1])}`]), ...(q.jr || []).flatMap((r) => r[1].map((x) => [x[0], `${jobsText(r[0])} ×${x[1]}`]))], { text: q.more ? ['這是連續任務的其中一步，獎勵在後面的任務給'] : gain(q) }));
    if (!from) out.push(B('接下來的任務', 'quest', X.next[i] || []));
  }
  if (t === 'item') {
    const src = [B('誰會掉', 'mon', (X.drop[i] || []).filter((m) => W.mons[m].m.length).sort((a, b) => W.mons[a].lv - W.mons[b].lv), { open: from ? 0 : 2 }),
      B('任務中打怪取得', 'mon', uniq((X.qFrom[i] || []).flatMap((x) => x[1]))), B('哪裡買', 'npc', X.sell[i] || [], { open: from ? 0 : 1 }), B('任務獎勵', 'quest', X.qGive[i] || [], { open: from ? 0 : 1 }),
      B('開箱取得', 'item', X.box[i] || []), B('活動與系統', 'event', X.evItem[i] || [])];
    (X.craft[i] || []).slice(0, 3).forEach(([c, r]) => src.push(B('製作：' + W.crafts[c].t, 'item', r[0].map((x) => [x[0], `×${num(x[1])}`]), { who: W.crafts[c].w })));
    (X.recipe[i] || []).slice(0, 3).forEach((r) => src.push(B(['卷軸製作', '解除封印', '製作'][r[0]] + '要的材料', 'item', r[1].map((x) => [x[0], `×${num(x[1])}`]), { open: from ? 0 : 1 })));
    if (W.cash[i] !== undefined) src.push({ h: '商城', t: 'sys', l: [], text: [`商城販售　${num(W.cash[i])} 點`].concat(W.cashnote && W.cashnote[1].includes(+i) ? [W.cashnote[0]] : []) });   // 2026-12-24 限時商品（site_build cashnote）
    if (from === 'mon' || from === 'npc') src.length = 0;
    out.push(...src);
    if (!from || from === 'mon' || from === 'npc') {
      if (X.unbox[i]) out.push(B('打開會得到', 'item', X.unbox[i]));
      out.push(B('哪些任務要用', 'quest', X.qNeed[i] || []), B('可以做成', 'item', uniq(X.use[i] || [])));
    }
  }
  return out.filter((b) => b.el || b.l?.length || b.text?.length || b.none);
}
const gain = (q) => [q.x && `經驗 ${num(q.x)}`, q.ax && `善惡經驗 ${num(q.ax)}`, q.fx && `信仰經驗 ${num(q.fx)}`, q.px && `守護動物經驗 ${num(q.px)}`, q.tt && `稱號「${q.tt}」`, q.f && `名聲 ${num(q.f)}`, q.g && `${num(q.g)} 金幣`].filter(Boolean);

// ---------- 關係樹 ----------
function node([t, i, note], from, open, root) {
  const kids = () => branches(t, i, from === 'root' ? root : from);
  const box = h('div', { class: 'kids', hidden: true });
  const can = t !== 'event' && t !== 'sys' && t !== 'inst' && t !== 'skill' && t !== 'title' && kids().length > 0;
  let made = false;
  const btn = can && h('button', { type: 'button', class: 'tw', 'aria-expanded': 'false', 'aria-label': `展開 ${NAME[t](i)}`, onclick: () => set(box.hidden) });
  const set = (on, depth = 0) => { if (!made) { made = true; box.append(...kids().map((b) => branch(b, t, depth))); } box.hidden = !on; el.classList.toggle('open', on); btn.setAttribute('aria-expanded', String(on)); };
  const el = h('li', { class: 'nd', 'data-t': t }, h('div', { class: 'row' }, h('a', { href: href(t, i) }, PIC[t] ? PIC[t](i, 32) : h('span', { class: 'pic mark' }), h('span', { class: 'tx' }, h('b', {}, NAME[t](i)), h('small', {}, SUB[t](i)))), note && h('em', {}, note), btn), box);
  if (can && open > 0) set(true, open - 1);
  return el;
}
const FIRST = 6;
function branch(b, from, depth = 0) {
  const el = h('section', { class: 'br', 'data-t': b.t });
  el.append(h('h3', {}, b.h, b.l?.length > 1 && h('span', {}, b.l.length)));
  if (b.who?.length) el.append(h('p', { class: 'who' }, '找 ', aNpc(b.who[0]), `（${mapName(W.npcs[b.who[0]].m)}）`));
  if (b.text?.length) el.append(h('p', { class: 'txt' }, b.text.map((x) => h('span', {}, x))));
  if (b.el) el.append(b.el());
  if (b.none && !b.l.length) el.append(h('p', { class: 'none' }, b.none));
  if (b.l?.length) {
    const ul = h('ul', {}); el.append(ul);
    const add = (a, z) => b.l.slice(a, z).forEach((n, k) => ul.append(node(n, from, a + k === 0 ? Math.max(depth, 0) : 0)));
    add(0, FIRST);
    if (b.l.length > FIRST) { let at = FIRST; const more = h('button', { type: 'button', class: 'more', onclick: () => { add(at, at + 30); at += 30; if (at >= b.l.length) more.remove(); else more.textContent = `再看 ${b.l.length - at} 個`; } }, `再看 ${b.l.length - at} 個`); el.append(more); }
  }
  return el;
}
function tree(t, i, title, skip) {
  const bs = branches(t, i).filter((b) => !skip || !skip.includes(b.h)); if (!bs.length) return null;
  const grid = h('div', { class: 'tree' }, bs.map((b) => branch(b, t, b.open || 0)));
  return h('section', { class: 'sec' }, h('h2', {}, title || '關係樹'), h('p', { class: 'hint' }, '按 ＋ 一層一層往下看，點名稱開那一頁。'), grid);
}

// ---------- 共用版面 ----------
const crumbs = (...l) => h('nav', { class: 'crumbs', 'aria-label': '目前位置' }, l.map(([n, u]) => (u ? h('a', { href: u }, n) : h('span', {}, n))));
const facts = (rows) => { const l = rows.filter((r) => r && r[1] !== '' && r[1] !== 0 && r[1] !== null && r[1] !== undefined && r[1] !== false); return l.length ? h('dl', { class: 'facts' }, l.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))) : null; };
const stage = (pic) => h('span', { class: 'stage' }, pic);

// 怪物、NPC 動畫（wiki-site/mon_anims.py 產生）：W.anims[圖號] = [檔名, 寬, 高, 有哪些動作]（寬高是全部動作的外框）；每個動作一張圖，點到才下載。
// full：可選動作、轉角度（按鈕或左右拖）；沒選角度時每播兩輪自動轉一格。小卡只播站立。
const ACT = { 4: '站立', 5: '走路', 7: '攻擊', 8: '倒下' }, FACE = ['背面', '右邊', '正面', '左邊', '右後', '右前', '左前', '左後'], TURN = [2, 6, 3, 7, 0, 4, 1, 5];
const SEEN = 'IntersectionObserver' in window ? new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { SEEN.unobserve(e.target); e.target.go(); } }), { rootMargin: '150px' }) : null;
function actor(p, full, name) {
  const a = W.anims?.[p], fit = (w, ht, bw, bh) => { const f = Math.min(bw / w, bh / ht); return f >= 1 ? Math.min(5, Math.floor(f)) : f; };
  if (!a) return stage(body(p, full ? 200 : 84));
  const [file, w, ht, acts] = a, box = stage(body(p, full ? 180 : 84));
  const cv = h('canvas', { class: 'pic', 'aria-hidden': 'true' }), g = cv.getContext('2d'), imgs = {};
  let meta, act = acts.includes('4') ? '4' : acts[0], turn = 1, auto = true, play = !matchMedia('(prefers-reduced-motion: reduce)').matches, at = 0, left = 0, last = 0, loops = 0, want = act, x0 = 0, y0 = 0;
  const seq = () => { const l = meta[act].s; if (!l[TURN[turn]].length) { const n = TURN.findIndex((d) => l[d].length); if (n >= 0) turn = n; } return l[TURN[turn]]; };
  const paint = () => { const q = seq(); if (at >= q.length) at = 0; const [x, y, fw, fh, ox, oy] = meta[act].f[q[at]]; left = q[at + 1]; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(imgs[act], x, y, fw, fh, ox - x0, oy - y0, fw, fh); if (ui) { ui.face.textContent = FACE[TURN[turn]]; } };
  const tick = (t) => {
    if (!cv.isConnected) return; requestAnimationFrame(tick); const d = Math.min(t - last, 200); last = t; if (!play || (left -= d) > 0) return;
    const over = left; at += 2; if (at >= seq().length) { at = 0; if (auto && ++loops >= 2) { loops = 0; turn = (turn + 1) % 8; } } paint(); left = Math.max(1, left + over);
  };
  const use = (n) => {
    want = n; const i = imgs[n] || new Image(), ok = () => { if (want !== n) return; imgs[n] = i; act = n; at = loops = 0; if (!cv.isConnected) { box.replaceChildren(cv); last = performance.now(); requestAnimationFrame(tick); } paint(); };
    if (imgs[n]) return ok(); i.onload = ok; i.src = `img/a/${file}-${n}.webp`;
  };
  const spin = (n) => { auto = false; play = true; turn = (turn + n + 8) % 8; at = 0; if (meta && cv.isConnected) paint(); mark(); };
  const mark = () => { if (!ui) return; ui.acts.forEach((b) => b.setAttribute('aria-pressed', b.dataset.a === want)); ui.auto.setAttribute('aria-pressed', auto); };
  const go = box.go = async () => {
    try { meta ||= await (await fetch(`img/a/${file}.json`)).json(); } catch { return; }
    if (!box.isConnected) return;
    // 大小照站立的身體算，攻擊特效伸太遠就讓它超出舞台；整張放得下就整張放
    const f = meta[act].f, l = Math.min(...f.map((q) => q[4])), t = Math.min(...f.map((q) => q[5])), bw = Math.max(...f.map((q) => q[4] + q[2])) - l, bh = Math.max(...f.map((q) => q[5] + q[3])) - t;
    const mid = (n) => f.map((q) => q[n]).sort((x, y) => x - y)[f.length >> 1];
    const z = full ? Math.max(fit(w, ht, 320, 284), Math.min(4, Math.floor(Math.min(320 / mid(2), 284 / mid(3)) / 1.3))) : fit(bw, bh, 116, 116), W2 = full ? Math.ceil(320 / z) : bw, H2 = full ? Math.ceil(284 / z) : bh;
    x0 = Math.round(l + bw / 2 - W2 / 2); y0 = Math.round(t + bh / 2 - H2 / 2);
    if (full && w * z <= 320) x0 = Math.min(Math.max(x0, w - W2), 0); if (full && ht * z <= 284) y0 = Math.min(Math.max(y0, ht - H2), 0);
    cv.width = W2; cv.height = H2; cv.style.width = W2 * z + 'px'; cv.style.height = H2 * z + 'px'; if (z < 1) cv.classList.add('dn'); use(want);
  };
  const ui = full && { face: h('b', { 'aria-live': 'off' }), auto: h('button', { type: 'button', onclick: () => { auto = !auto; play = true; loops = 0; mark(); } }, '自動轉'), acts: [...acts].map((n) => h('button', { type: 'button', 'data-a': n, onclick: () => { play = true; if (meta) use(n); else want = n; mark(); } }, ACT[n])) };
  if (!full) { if (SEEN) SEEN.observe(box); else setTimeout(go, 0); return box; }
  ui.face.textContent = FACE[TURN[turn]]; mark(); setTimeout(() => { if (box.isConnected) go(); }, 150);      // 滑過清單時只有停下來的那隻才下載
  let drag = null; box.addEventListener('pointerdown', (e) => { drag = e.clientX; box.setPointerCapture(e.pointerId); }); box.addEventListener('pointermove', (e) => { if (drag !== null && Math.abs(e.clientX - drag) > 28) { spin(e.clientX > drag ? -1 : 1); drag = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { drag = null; });
  return h('section', { class: 'actor', 'aria-label': `${name}的動畫` }, box, h('div', { class: 'ctl' }, ui.acts), h('div', { class: 'ctl turn' }, h('button', { type: 'button', 'aria-label': '往左轉', onclick: () => spin(1) }, '◀'), ui.face, h('button', { type: 'button', 'aria-label': '往右轉', onclick: () => spin(-1) }, '▶'), ui.auto));
}
const sheet = (t, pic, name, tags, ...rest) => h('header', { class: 'head sheet' + (pic ? ' art' : ''), 'data-t': t }, h('p', { class: 'kind' }, TYPE[t]), pic ? (pic.matches('.actor, .stage') ? pic : stage(pic)) : null, h('div', {}, h('h1', {}, name), tags?.length ? h('div', { class: 'tags' }, tags) : null, rest));
const head = (t, pic, name, tags, ...rest) => h('header', { class: 'head', 'data-t': t }, pic, h('div', {}, h('p', { class: 'kind' }, TYPE[t]), h('h1', {}, name), tags?.length ? h('div', { class: 'tags' }, tags) : null, rest));
const card = (t, i, note) => h('a', { class: 'card', 'data-t': t, href: href(t, i) }, PIC[t] ? PIC[t](i, 44) : h('span', { class: 'pic mark' }), h('span', { class: 'tx' }, h('b', {}, NAME[t](i)), h('small', {}, note ?? SUB[t](i))));
const tabs = (list, cur) => h('nav', { class: 'tabs' }, list.map(([n, u]) => h('a', { href: u, 'aria-current': u === cur ? 'page' : null }, n)));
const ST = {};
const dash = (x) => (x ? x : h('i', { class: 'nil' }, '—'));
const COLS = {
  item: [['等級', (i) => W.items[i][4], 'n'], ['種類', kindOf], ['職業', (i) => (W.items[i][5] ? (W.items[i][5].length > 3 ? `${W.items[i][5].length} 個職業` : jobsText(W.items[i][5])) : '全職業')], ['怪物掉落', (i) => (X.drop[i] || []).length && `${X.drop[i].length} 種怪`], ['商店', (i) => X.sell[i]?.[0]?.[1], 'n']],
  mon: [['等級', (i) => W.mons[i].lv, 'n'], ['HP', (i) => W.mons[i].hp && big(W.mons[i].hp), 'n'], ['經驗', (i) => W.mons[i].x && big(W.mons[i].x), 'n'], ['出現在', (i) => W.mons[i].m.length && mapName(W.mons[i].m[0]) + (W.mons[i].m.length > 1 ? ` 等 ${W.mons[i].m.length} 處` : '')], ['掉落', (i) => W.mons[i].d.length && `${W.mons[i].d.length} 樣`, 'n']],
  quest: [['等級', (i) => `${W.quests[i].lo}${W.quests[i].hi ? '～' + W.quests[i].hi : ' 起'}`, 'n'], ['找誰接', (i) => W.quests[i].w && W.npcs[W.quests[i].w[0]].n], ['種類', (i) => ['一次', '每日', '可重複'][W.quests[i].k || 0]], ['獎勵', (i) => gain(W.quests[i])[0] || (W.quests[i].ri && NAME.item(W.quests[i].ri[0][0]))]],
  npc: [['在哪裡', (i) => mapName(W.npcs[i].m)], ['座標', (i) => `${W.npcs[i].x}, ${W.npcs[i].y}`, 'n'], ['功能', (i) => npcRole(i).join('・')]],
  title: [['能力', (i) => SUB.title(i)], ['怎麼拿', (i) => W.titles[i][4][0]]],
};
const PEEK = { mon: (i) => viewMon(i), item: (i) => viewItem(i), quest: (i) => viewQuest(i), npc: (i) => viewNpc(i), title: (i) => viewTitle(i) };
function row(t, i) {
  return h('a', { class: 'row' + (t === 'mon' && W.mons[i].b ? ' boss' : ''), 'data-t': t, href: href(t, i), 'data-k': t + ':' + i }, PIC[t] ? PIC[t](i, 32) : h('span', { class: 'pic mark' }), h('b', {}, NAME[t](i), t === 'mon' && W.mons[i].b ? h('em', { class: 'bossmark' }, '頭目') : null), COLS[t].map(([n, f, c]) => { const v = f(i); return h('span', { class: 'cell ' + (c || '') + (v ? '' : ' empty'), 'data-l': n }, dash(v)); }));
}
const rowHead = (t) => h('div', { class: 'rowhead ' + t, 'aria-hidden': 'true' }, h('span', {}), h('span', {}, '名稱'), COLS[t].map(([n, , c]) => h('span', { class: c || '' }, n)));
/** 清單頁：篩選＋卡片，一次 60 筆。filters＝[鍵, 標籤, 選項]（選項 null＝文字框）。 */
function listPage(id, title, lead, filters, rows, make, top, rt) {
  const f = (ST[id] ||= { n: 60 });
  if (rt) make = (i) => row(rt, i);
  const out = h('div', { class: rt ? 'rows ' + rt : 'cards shots' }), cnt = h('p', { class: 'count', 'aria-live': 'polite' }), more = h('button', { type: 'button', class: 'more wide', onclick: () => { f.n += 120; draw(); } }, '顯示更多');
  const draw = () => { const l = rows(f); cnt.replaceChildren(h('b', {}, num(l.length)), ' 筆'); out.replaceChildren(...l.slice(0, f.n).map(make)); if (!l.length) out.append(h('p', { class: 'none' }, '沒有符合的資料，換個關鍵字或把篩選改回全部。')); more.hidden = l.length <= f.n; };
  const bar = h('div', { class: 'filters' }, filters.map(([k, label, opts]) => h('label', {}, h('span', {}, label), opts
    ? h('select', { onchange: (e) => { f[k] = e.target.value; f.n = 60; draw(); } }, h('option', { value: '' }, '全部'), opts.map(([v, n]) => h('option', { value: v, selected: String(f[k] || '') === String(v) }, n)))
    : h('input', { type: 'search', value: f[k] || '', oninput: (e) => { if (e.isComposing) return; f[k] = e.target.value; f.n = 60; draw(); }, oncompositionend: (e) => { f[k] = e.target.value; draw(); } }))));
  draw();
  const list = h('div', { class: 'list' }, rt && rowHead(rt), out, more);
  if (rt) {
    const peek = h('aside', { class: 'peek' }); let cur = '';
    const show = (a) => { if (!a || a.dataset.k === cur) return; cur = a.dataset.k; out.querySelector('.row.on')?.classList.remove('on'); a.classList.add('on'); const v = PEEK[rt](+cur.split(':')[1]); peek.replaceChildren(v[1], ...[v[2]].filter(Boolean)); wake(); };
    out.addEventListener('pointerover', (e) => show(e.target.closest('.row'))); out.addEventListener('focusin', (e) => show(e.target.closest('.row')));
    setTimeout(() => show(out.querySelector('.row')), 0);
    return [top, h('div', { class: 'phead' }, h('h1', { class: 'title' }, title), cnt), bar, h('div', { class: 'withpeek' }, list, peek)];
  }
  return [top, h('div', { class: 'phead' }, h('h1', { class: 'title' }, title), cnt), bar, list];
}
const has = (s, q) => !q || String(s).toLowerCase().includes(q.trim().toLowerCase());
const LV = [['1-20', '1～20'], ['21-40', '21～40'], ['41-60', '41～60'], ['61-80', '61～80'], ['81-99', '81～99'], ['100-120', '100～120'], ['121-999', '121 以上']];
const inLv = (a, b, f) => { if (!f) return true; const [x, y] = f.split('-').map(Number); return a <= y && (b || a) >= x; };

// ---------- 首頁 ----------
let MYLV = 30; try { MYLV = +localStorage.getItem('lv') || 30; } catch { /* 隱私模式 */ }
const todayEvents = () => { const day = new Date(Date.now() + 8 * 3600e3).getUTCDay(), t = W.week[(day + 6) % 7]; return [t[0], [...t[1].filter(([id]) => !W.events[X.id.event.get(id)].off).map(([id, x]) => [X.id.event.get(id), x]), ...W.events.map((e, i) => (e.c === '每日' && !e.off ? [i, '每天'] : null)).filter(Boolean)]]; };
const spotsFor = (lv, n) => Object.keys(W.maps).map(Number).filter((m) => X.monOn[m] && W.maps[m].n && W.maps[m].t && !/副本與活動|公會獎勵地城/.test(W.maps[m].c)).map((m) => { const l = X.monOn[m].filter((i) => !W.mons[i].b).map((i) => W.mons[i].lv).sort((a, b) => a - b); return [m, l[l.length >> 1] || 0, l.length]; }).filter((x) => x[2] && Math.abs(x[1] - lv) <= 12).sort((a, b) => Math.abs(a[1] - lv) - Math.abs(b[1] - lv)).slice(0, n).map((x) => x[0]);
/** 等級拉桿：改了就叫 f(等級)。 */
function lvPick(f) {
  const set = (v, from) => { MYLV = Math.max(1, Math.min(150, +v || 1)); if (from !== n) n.value = MYLV; if (from !== r) r.value = MYLV; r.style.setProperty('--p', (Math.min(MYLV, 130) - 1) / 129); try { localStorage.setItem('lv', MYLV); } catch { /* 隱私模式 */ } f(MYLV); };
  const r = h('input', { type: 'range', min: 1, max: 130, value: MYLV, 'aria-label': '用拉桿選等級', oninput: (e) => set(e.target.value, r) }), n = h('input', { type: 'number', min: 1, max: 150, value: MYLV, 'aria-label': '我的一般等級', oninput: (e) => set(e.target.value, n) });
  r.style.setProperty('--p', (Math.min(MYLV, 130) - 1) / 129); return [r, n];
}
const bossList = () => W.mons.map((m, i) => i).filter((i) => W.mons[i].b && W.mons[i].m.length && W.mons[i].d.length > 8).sort((a, b) => W.mons[b].lv - W.mons[a].lv);
const sec = (t, ...k) => h('section', { class: 'sec' }, h('h2', {}, t), k);
const evRows = () => { const [d, l] = todayEvents(); return [d, h('div', { class: 'evs' }, l.map(([i, t]) => h('a', { href: href('event', i) }, h('span', {}, t), h('b', {}, W.events[i].n))))]; };
const COUNT = () => [['items', '裝備物品', W.items.filter((x) => x[8]).length, '件'], ['mons', '怪物', W.mons.filter((m) => m.m.length).length, '種'], ['maps', '地圖', Object.values(W.maps).filter((m) => m.n).length, '張'], ['quests', '任務', W.quests.length, '個'], ['jobs', '技能', W.skills.length, '個'], ['npcs', 'NPC', W.npcs.length, '位']];
function viewHome() {
  const [day, evs] = evRows(), bosses = bossList();
  const spots = h('div', { class: 'rows spot' }), draw = (lv) => { const l = spotsFor(lv, 8); spots.replaceChildren(...l.map((m) => h('a', { class: 'row', href: href('map', m) }, thumb(m, 48), h('b', {}, mapName(m)), h('span', { class: 'cell n', 'data-l': '等級' }, mapLv(m).join('～')), h('span', { class: 'cell faces' }, X.monOn[m].slice(0, 6).map((i) => body(W.mons[i].p, 40)))))); if (!l.length) spots.append(h('p', { class: 'none' }, '這個等級附近沒有野外地圖，看看鷹馬副本。')); wake(); };
  const pick = lvPick(draw); draw(MYLV);
  return [h('section', { class: 'cmd' }, h('h1', {}, '神之領域 WIKI'), searchForm(true), h('p', {}, '例如 ', ['蒂拉諾', '命運之劍', '路爾斯', '鷹馬'].map((x) => h('a', { href: '#search/' + encodeURIComponent(x) }, x)))),
    h('div', { class: 'tally' }, COUNT().map(([u, n, c, e]) => h('a', { href: '#' + u }, h('b', {}, num(c)), h('span', {}, n)))),
    h('div', { class: 'grid2' }, sec('我的等級可以去哪', h('div', { class: 'finder' }, pick), spots), h('div', {}, sec(`今天（週${day}）的活動`, evs), sec('頭目', h('div', { class: 'bossgrid' }, bosses.slice(0, 12).map((i) => h('a', { href: href('mon', i), title: W.mons[i].n }, body(W.mons[i].p, 64), h('small', {}, W.mons[i].lv))))))),
    sec('世界', worldTree(true))];
}


// ---------- 世界 ----------
const WORLD = [['城鎮與周邊', ['城鎮', '原野']], ['地城', ['地城', '惡魔島', '地下']], ['天上界', ['天上界']], ['副本與活動', ['副本與活動', '公會獎勵地城']], ['還沒歸類', ['未分類']]];
function worldTree(brief) {
  return h('div', { class: 'world' }, WORLD.slice(0, brief ? 3 : 5).map(([n, cats]) => {
    const l = Object.entries(X.region).filter(([, r]) => cats.includes(r.cat)).sort((a, b) => (a[1].lv[0] || 999) - (b[1].lv[0] || 999));
    return h('section', {}, h('h3', {}, n), h('div', { class: 'cards' }, l.map(([r, o]) => card('region', r, [lvText(...o.lv) || '沒有怪物', `${o.maps.length} 張圖`].join('　')))));
  }));
}
const WTABS = [['地區', '#world'], ['全部地圖', '#maps'], ['NPC', '#npcs']];
const viewWorld = () => [tabs(WTABS, '#world'), h('h1', { class: 'title' }, '世界地圖'), h('p', { class: 'lead' }, '先選地區，裡面有 NPC、任務、打怪的地方和出口。'), worldTree()];
const monFaces = (l, n = 4) => h('span', { class: 'faces' }, l.slice(0, n).map((i) => body(W.mons[i].p, 28)), l.length > n && h('small', {}, `+${l.length - n}`));
function mapCard(m) {
  const l = X.monOn[m] || [], n = (X.npcOn[m] || []).length;
  return h('a', { class: 'shotcard', 'data-t': 'map', href: href('map', m) }, h('span', { class: 'ph' }, mapSmall(m)), h('b', {}, mapName(m)), h('small', {}, l.length ? `${lvText(...mapLv(m))}　${l.length} 種怪` : n ? `${n} 個 NPC` : '空白'), l.length ? monFaces(l) : null);
}
function viewRegion(r) {
  const o = X.region[r]; if (!o) return missing();
  const grp = (t, l) => (l.length ? h('section', { class: 'sec' }, h('h2', {}, t), h('div', { class: 'cards shots' }, l.map(mapCard))) : null);
  const mon = o.maps.filter((m) => X.monOn[m]).sort((a, b) => mapLv(a)[0] - mapLv(b)[0]), town = o.maps.filter((m) => !X.monOn[m] && X.npcOn[m]), none = o.maps.filter((m) => !X.monOn[m] && !X.npcOn[m]);
  const nq = uniq(o.maps.flatMap((m) => X.npcOn[m] || []).flatMap((n) => X.qNpc[n] || []));
  return [crumbs(['世界', '#world'], [r]), head('region', null, r, [lvText(...o.lv) && tag(lvText(...o.lv)), tag(`${o.maps.length} 張地圖`), tag(`${nq.length} 個任務`)].filter(Boolean)),
    o.town !== undefined ? h('section', { class: 'sec' }, h('h2', {}, mapName(o.town)), mapBoard(o.town)) : null, tree('region', r, '這裡有什麼'), grp('有怪物的地圖', mon), grp('有 NPC 的地圖', town),
    none.length ? h('section', { class: 'sec' }, h('h2', {}, '空白的地圖'), h('p', { class: 'hint' }, '目前沒有怪物也沒有 NPC。'), h('div', { class: 'links' }, none.map((m) => h('a', { href: href('map', m) }, mapName(m))))) : null];
}

// ---------- 地圖：彩色實景＋標記 ----------
function mapBoard(m) {
  const o = W.maps[m]; if (!o) return null; const [gw, gh] = o.s; const mons = X.monOn[m] || [], pts = W.pts[m] || [], fixed = new Set(pts.map((p) => p[0]));
  const pos = (x, y) => `left:${((x + .5) / gw) * 100}%;top:${((y + .5) / gh) * 100}%`;
  const layer = (k, kids) => h('div', { class: 'lay ' + k }, kids);
  const pin = (t, i, x, y, label) => h('a', { class: 'pin', 'data-t': t, href: href(t, i), style: pos(x, y), title: label, 'aria-label': label });
  const L = { npc: layer('npc', (X.npcOn[m] || []).map((i) => pin('npc', i, W.npcs[i].x, W.npcs[i].y, W.npcs[i].n))), out: layer('out', (X.out[m] || []).map((w) => ((X.out[m].length > 14 && /民居|房間/.test(mapName(w[3]))) ? pin('map', w[3], w[1], w[2], mapName(w[3])) : h('a', { class: 'exit', href: href('map', w[3]), style: pos(w[1], w[2]) }, mapName(w[3]))))),
    mon: layer('mon', pts.map(([i, x, y]) => (W.mons[i].b ? h('a', { class: 'boss', href: href('mon', i), style: pos(x, y), title: W.mons[i].n, 'aria-label': W.mons[i].n }, body(W.mons[i].p, 40)) : pin('mon', i, x, y, `${W.mons[i].n} Lv ${W.mons[i].lv}`)))) };
  const way = o.n ? branches('map', m).find((b) => b.h === '怎麼去') : null;
  const board = h('div', { class: 'board', style: o.i ? `aspect-ratio:${o.i[0]}/${o.i[1]};max-width:min(100%,${Math.round(Math.min(o.i[0], 78 * 9 * o.i[0] / o.i[1]))}px);background-image:url(img/t/${m}.webp)` : '' }, mapImg(m, `${mapName(m)}的地圖`), L.out, L.npc, L.mon);
  const sw = (k, n, t) => h('label', { class: 'sw', 'data-t': t }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { L[k].hidden = !e.target.checked; } }), n);
  const dense = (X.npcOn[m] || []).length + (X.out[m] || []).length > 12;
  return h('div', { class: 'mapwrap' }, dense ? h('div', { class: 'pan', style: `max-width:${/([0-9]+)px\)/.exec(board.style.cssText)?.[1] || 1600}px` }, board) : board, h('aside', {}, mons.length ? [h('h3', {}, '這張圖會出的怪'), h('ul', { class: 'moblist' }, mons.map((i) => h('li', {}, h('a', { href: href('mon', i) }, body(W.mons[i].p, 34), h('b', {}, W.mons[i].n), h('small', {}, `Lv ${W.mons[i].lv}`, W.mons[i].b ? '　頭目' : '', fixed.has(i) ? '　紅點處' : ''))))), mons.some((i) => !fixed.has(i)) ? h('p', { class: 'hint' }, '沒有標紅點的怪，整張圖隨機出現。') : null] : X.npcOn[m] ? null : h('p', { class: 'none' }, '這張圖是空白的，沒有怪物也沒有 NPC。'),
    X.npcOn[m] ? [h('h3', { class: 'n' }, `這裡的 NPC（${X.npcOn[m].length}）`), h('ul', { class: 'moblist npcs' }, npcList(X.npcOn[m]).map(([i, role]) => h('li', {}, h('a', { href: href('npc', i) }, body(W.npcs[i].p, 34), h('b', {}, W.npcs[i].n), h('small', {}, role)))))] : null,
    way ? [h('h3', { class: 'g' }, '怎麼去'), way.el ? way.el() : h('p', { class: 'none' }, way.none || '')] : null,
    h('div', { class: 'sws' }, X.npcOn[m] && sw('npc', 'NPC', 'npc'), X.out[m] && sw('out', '出口', 'map'), pts.length ? sw('mon', '怪物位置', 'mon') : null)));
}
function mobCard(i) {
  const m = W.mons[i], l = m.d, box = h('div', { class: 'loot' });
  const draw = (all) => { box.replaceChildren(...(all ? l : l.slice(0, 10)).map((k) => h('a', { href: href('item', k) }, itemPic(k, 26), h('span', {}, NAME.item(k)), h('small', {}, W.items[k][4] ? `Lv ${W.items[k][4]}` : '')))); if (!all && l.length > 10) box.append(h('button', { type: 'button', class: 'more', onclick: () => draw(true) }, `全部 ${l.length} 樣`)); };
  if (l.length) draw(false); else box.append(h('p', { class: 'none' }, '還沒有掉落資料。'));
  return h('article', { class: 'mob' + (m.b ? ' isboss' : '') }, h('a', { class: 'who', href: href('mon', i) }, actor(m.p), h('span', { class: 'lv' }, `Lv ${m.lv}`), h('b', {}, m.n), m.b ? tag('頭目', 'hot') : null), h('div', {}, facts([['HP', m.hp && big(m.hp)], ['經驗', big(m.x)], m.f && ['名聲', big(m.f)], gold(m.g) && ['金幣', gold(m.g)]]), h('h4', {}, '會掉'), box));
}
function viewMap(id) {
  const m = +id, o = W.maps[m]; if (!o) return missing(); const l = X.monOn[m] || [], r = parentRegion(o.r);
  return [crumbs(['世界', '#world'], o.n ? [r, href('region', r)] : ['未命名'], [mapName(m)]), head('map', null, mapName(m), [tag(o.c), l.length ? tag(lvText(...mapLv(m))) : null, l.length ? tag(`${l.length} 種怪物`) : null, o.d ? tag('副本') : null].filter(Boolean), o.g ? h('p', { class: 'ingame' }, `遊戲裡顯示：${o.g}`) : null, o.q ? h('p', { class: 'ingame' }, `進去的條件：${o.q}`) : null), mapBoard(m),
    l.length ? h('section', { class: 'sec' }, h('h2', {}, '怪物與掉落'), h('div', { class: 'mobs' }, l.map(mobCard))) : null, tree('map', m, '從這裡展開', ['這裡的怪物', '怎麼去'])];
}

// ---------- 各種詳細頁 ----------
function viewMon(i) {
  const m = W.mons[i];
  return [crumbs(['怪物', '#mons'], [m.n]), sheet('mon', actor(m.p, true, m.n), m.n, [tag(`Lv ${m.lv}`), m.b && tag('頭目', 'hot'), m.u && tag('不死系')].filter(Boolean), facts([m.nt && ['說明', m.nt], ['HP', m.hp && num(m.hp)], ['經驗', m.x && num(m.x)], ['名聲', m.f && num(m.f)], ['金幣', gold(m.g) || ''], m.fb && ['重生時間', uniq(m.fb.map((x) => `${x[1]} 分鐘`)).join('、')]])), tree('mon', i, '在哪裡、掉什麼')];
}
// 特效動畫（wiki-site/fx_anims.py）：l＝[[檔名, 說明]…]
const fxSec = (title, l) => (l?.length ? h('section', { class: 'sec' }, h('h2', {}, title), h('div', { class: 'fxs' }, l.map(([f, n]) => h('figure', {}, h('img', { src: `img/f/${f}.gif`, alt: n + '特效', loading: 'lazy', decoding: 'async' }), h('figcaption', {}, h('b', {}, n)))))) : null);
function viewItem(i) {
  const it = W.items[i], d = h('div', { class: 'desc' });
  const put = () => { const t = DESC[i]; d.replaceChildren(...(t ? t.split('|').map((x) => h('p', {}, x.trim())) : [])); };
  if (DESC) put(); else descs().then(put);
  return [crumbs(['裝備物品', '#items'], [catOf(i), '#items/' + encodeURIComponent(catOf(i))], [it[1]]), sheet('item', itemPic(i, 128), it[1], [tag(kindOf(i)), it[4] ? tag(`Lv ${it[4]}`) : null, it[5] ? tag(jobsText(it[5])) : null, it[8] ? null : tag('目前拿不到', 'mute')].filter(Boolean), facts([['賣給商店', it[6] && `${num(it[6])} 金幣`], ['重量', it[7] && num(it[7])]]), d),
    fxSec('掛在身上的樣子', W.fx?.i[i] && [[W.fx.i[i], it[1].replace('[特效]', '')]]),
    tree('item', i, '從裝備反推') || h('section', { class: 'sec' }, h('h2', {}, '從裝備反推'), h('p', { class: 'none' }, '目前沒有取得方式，已列在「整理進度」。')), ];
}
const viewNpc = (i) => { const n = W.npcs[i]; return [crumbs(['世界', '#world'], [parentRegion(W.maps[n.m].r), href('region', parentRegion(W.maps[n.m].r))], [n.n]), sheet('npc', actor(n.p, true, n.n), n.n, [tag(mapName(n.m)), tag(`(${n.x}, ${n.y})`), ...npcRole(i).map((x) => tag(x))]), tree('npc', i, '找他能做什麼')]; };
function viewQuest(i) {
  const q = W.quests[i], al = { 1: '善', 2: '惡' }[q.al];
  return [crumbs(['任務', '#quests'], [q.n]), sheet('quest', null, q.n, [tag(SUB.quest(i)), q.k === 2 && tag('可重複'), q.jobs && tag(jobsText(q.jobs)), al && tag(`限${al}方`), q.mf && tag(`名聲 ${q.mf} 以上`), q.mal && tag(`善惡等級 ${q.mal} 以上`)].filter(Boolean), q.t ? h('div', { class: 'desc' }, q.t.split(/\n|\|/).map((x) => h('p', {}, x))) : h('p', { class: 'none' }, '還沒有任務說明。'), facts([['手續費', q.fee && `${num(q.fee)} 金幣`], ['時限', q.lim && `${q.lim} 分鐘`]])), tree('quest', i, '任務流程')];
}
function viewSkill(i) {
  const s = W.skills[i], p = W.rune[i], SL = [['紅', '增益減益維持時間增加'], ['橙', '技能階級效果增加'], ['綠', '再使用等待時間減少'], ['白', '詠唱時間減少（未開放）']];
  return [crumbs(['職業技能', '#jobs'], [W.jobs[s[1]], '#job/' + s[1]], [s[3]]), sheet('skill', PIC.skill(i, 93), s[3], [tag(W.jobs[s[1]]), tag(s[2]), tag(`${s[5]} 階`)], h('div', { class: 'desc' }, h('p', {}, s[4] || '還沒有說明。')), facts([['需要總共等級', s[6]]])),
    fxSec('技能特效', W.fx?.s[i]),
    p ? h('section', { class: 'sec' }, h('h2', {}, '可以裝的符文'), h('ul', { class: 'plain' }, [...p].map((c, k) => (c === 'x' || c === '0' ? null : h('li', {}, h('b', {}, SL[k][0] + '色插槽　'), c === '1' ? SL[k][1] : '消耗值減少')))), h('p', {}, h('a', { href: '#sys/rune' }, '看技能符文系統'))) : null,
    h('p', {}, h('a', { class: 'btn', href: '#job/' + s[1] }, `在${W.jobs[s[1]]}技能樹裡看`))];
}
const viewTitle = (i) => { const t = W.titles[i]; return [crumbs(['系統', '#systems'], ['稱號', '#titles'], [t[1]]), sheet('title', PIC.title(i, 93), t[1], [SUB.title(i) && tag(SUB.title(i))].filter(Boolean), h('div', { class: 'desc' }, h('p', {}, t[2]))), h('section', { class: 'sec' }, h('h2', {}, '怎麼拿'), t[4].length ? h('ul', { class: 'plain' }, t[4].map((x) => { const q = /「(.+?)」/.exec(x), k = q ? W.quests.findIndex((y) => y.n === q[1]) : -1; return h('li', {}, k >= 0 ? h('a', { href: href('quest', k) }, x) : x); })) : h('p', { class: 'none' }, '還沒有取得方式。'))]; };

// ---------- 活動與系統：一塊一個分支 ----------
function blockEl(b, page) {
  const el = h('section', { class: 'br', 'data-t': b.w ? 'npc' : b.i ? 'item' : b.q ? 'quest' : b.dg || b.inst ? 'map' : b.go ? 'sys' : page }); if (b.h) el.append(h('h3', {}, b.h));
  if (b.t) el.append(h('p', {}, b.t));
  if (b.kv) el.append(h('dl', { class: 'kv' }, b.kv.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))));
  if (b.tb) { el.classList.add(b.tb[0].length > 3 ? 'wide' : 'mid'); el.append(h('div', { class: 'tbl' }, h('table', {}, h('thead', {}, h('tr', {}, b.tb[0].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, b.tb.slice(1).map((r) => h('tr', {}, r.map((x) => h('td', {}, typeof x === 'number' ? aMap(x) : x)))))))); }
  const list = (t, l, notes) => { const x = branch({ h: '', t, l: l.map((i) => [t, i, notes?.[i]]) }, 'root'); x.firstChild.remove(); el.append(...x.childNodes); };
  if (b.w) list('npc', b.w); if (b.i?.length) list('item', b.i, b.nt); if (b.l) el.append(h('ul', { class: 'plain' }, b.l.map((x) => h('li', {}, x))));
  if (b.q) { const l = W.quests.map((q, i) => i).filter((i) => (b.q === 'fame' ? W.quests[i].f : W.quests[i].al)); if (b.q === 'fame') l.sort((x, y) => W.quests[y].f - W.quests[x].f); list('quest', l, b.q === 'fame' ? Object.fromEntries(l.map((i) => [i, `名聲 ${num(W.quests[i].f)}`])) : null); }
  // 會動的圖（webp 動圖，放 app/fx）：[檔名, 名稱, 一句說明]
  if (b.an) { el.classList.add('wide'); el.append(h('div', { class: 'fxs' }, b.an.map(([f, n, d]) => h('figure', {}, h('img', { src: `fx/${f}.webp`, alt: n + '的動畫', loading: 'lazy', decoding: 'async' }), h('figcaption', {}, h('b', {}, n), d ? h('small', {}, d) : null))))); }
  if (b.go) el.append(h('ul', { class: 'gos' }, b.go.map(([u, n, d]) => h('li', {}, h('a', { href: '#' + u.split('/').map(encodeURIComponent).join('/') }, h('b', {}, n), h('small', {}, d))))));
  if (b.dg) { el.classList.add('wide'); el.append(h('div', { class: 'dgs' }, b.dg.map(([c, n, a, z, ms]) => h('details', {}, h('summary', {}, h('b', {}, `［${c}］${n}`), h('small', {}, `綜合 ${a}～${z}`)), ms.length ? h('div', { class: 'links' }, ms.filter((m) => W.maps[m]).map((m) => h('a', { href: href('map', m) }, mapName(m)))) : h('p', { class: 'none' }, '還沒有地圖，暫不開放。'))))); }
  if (b.inst) { el.classList.add('wide'); el.append(h('div', { class: 'dgs' }, W.inst.map((x) => h('details', {}, h('summary', {}, h('b', {}, x.n), h('small', {}, x.q)), x.w.length ? h('p', {}, '入口：', aNpc(x.w[0]), `（${mapName(W.npcs[x.w[0]].m)} ${W.npcs[x.w[0]].x}, ${W.npcs[x.w[0]].y}）`) : null, h('div', { class: 'links' }, x.m.map((m) => h('a', { href: href('map', m) }, mapName(m)))))))); }
  return el;
}
const ETABS = [['活動', '#events'], ['系統', '#systems'], ['稱號', '#titles']];
const pageOf = (t, o) => [crumbs(t === 'event' ? ['活動', '#events'] : ['系統', '#systems'], [o.n]), sheet(t, null, o.n, [tag(o.c), o.w && tag(o.w), o.off && tag('未開放', 'mute')].filter(Boolean), h('p', { class: 'lead' }, o.d)), h('section', { class: 'sec' }, h('div', { class: 'tree' }, o.b.reduce((l, b) => { const e = blockEl(b, t); if (b.h || !l.length) l.push(e); else l[l.length - 1].append(...e.childNodes); return l; }, [])))];
function viewEvents() {
  const day = new Date(Date.now() + 8 * 3600e3).getUTCDay();
  return [tabs(ETABS, '#events'), h('h1', { class: 'title' }, '活動'), h('p', { class: 'lead' }, '時間都是台灣時間。'), h('div', { class: 'week' }, W.week.map(([d, l], k) => h('section', { class: (k + 1) % 7 === day ? 'today' : '' }, h('h3', {}, `週${d}${(k + 1) % 7 === day ? '　今天' : ''}`), l.filter(([id]) => !W.events[X.id.event.get(id)].off).map(([id, t]) => h('a', { href: '#event/' + id }, W.events[X.id.event.get(id)].n, h('small', {}, t)))))),
    ['每日', '每週', '常駐', '一次'].map((c) => h('section', { class: 'sec' }, h('h2', {}, c), h('div', { class: 'cards says' }, W.events.map((e, i) => (e.c === c ? card('event', i, (e.off ? '未開放　' : '') + e.d) : null)))))];
}
const viewSystems = () => [tabs(ETABS, '#systems'), h('h1', { class: 'title' }, '遊戲系統'), uniq(W.systems.map((s) => s.c)).map((c) => h('section', { class: 'sec' }, h('h2', {}, c), h('div', { class: 'cards says' }, W.systems.map((s, i) => (s.c === c ? card('sys', i, s.d) : null)))))];

// ---------- 職業：技能樹配點 ----------
const viewJobs = () => [h('h1', { class: 'title' }, '職業技能'), h('p', { class: 'lead' }, '選職業看技能樹，可以試配點。學了下一階（前置要升到最高等級的那一格），上一階會從技能視窗的技能清單消失、不能再用，快捷列自動換成新的一階；技能樹上的格子與點數照留。'), h('div', { class: 'cards' }, Object.keys(W.tree).map((j) => { const s = W.skills.findIndex((x) => String(x[1]) === j); return h('a', { class: 'card', 'data-t': 'skill', href: '#job/' + j }, PIC.skill(s, 44), h('span', { class: 'tx' }, h('b', {}, W.jobs[j]), h('small', {}, `${W.skills.filter((x) => String(x[1]) === j).length} 個技能`))); }))];
const PLAN = {};
function viewJob(j) {
  const T = W.tree[j]; if (!T) return missing(); const P = (PLAN[j] ||= { tab: 0, g: {}, sel: null }); const root = h('div', {});
  const key = (t, c) => `${t}:${c[0]}:${c[1]}`, got = (t, c) => P.g[key(t, c)] || 0, cost = (c, g) => (g ? c[8] + c[9] * (g - 1) : 0);
  const spent = (t, skip) => T[t].c.reduce((a, c) => a + (c === skip ? 0 : cost(c, got(t, c))), 0);
  const pre = (t, c) => (c[11] ? T[t].c.find((x) => x[0] === c[11] && x[1] === c[12]) : null);
  const why = (t, c) => (got(t, c) >= c[6] ? '已經學滿' : pre(t, c) && !got(t, pre(t, c)) ? `要先學「${pre(t, c)[2]}」` : spent(t, c) < c[10] ? `這個系列要先花 ${c[10]} 點` : '');
  const draw = () => {
    const t = P.tab, cells = T[t].c, r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1]));
    // 一格多大照字級和最長的名字算：名字換行時格子要跟著變高，不然第二行會被下一格的圖蓋住
    const fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 12, em = (n) => [...n].reduce((a, x) => a + (x.charCodeAt(0) < 256 ? .6 : 1.09), 0), CW = Math.max(92, Math.ceil(fs * 6.6) + 8), HW = Math.round(CW / 2);
    const room = (CW - fs - 4) / fs, split = (n) => (em(n) > room && n.indexOf('[') > 0 ? [n.slice(0, n.indexOf('[')), n.slice(n.indexOf('['))] : [n]);
    const lines = Math.max(...cells.map((c) => split(c[2]).reduce((a, x) => a + Math.ceil(em(x) / room), 0))), CH = Math.max(92, Math.ceil(50 + fs * 1.5 + lines * fs * 1.25) + 14);
    const w = (Math.max(...cells.map((c) => c[0])) - r0 + 1) * CW, ht = (Math.max(...cells.map((c) => c[1])) - c0 + 1) * CH, at = (c) => [(c[0] - r0) * CW, (c[1] - c0) * CH];
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', w); svg.setAttribute('height', ht);
    cells.forEach((c) => { const p = pre(t, c); if (!p) return; const [x1, y1] = at(p), [x2, y2] = at(c), e = document.createElementNS(NS, 'path'), a = [x1 + HW, y1 + 26], b = [x2 + HW, y2 + 26], my = (a[1] + b[1]) / 2; e.setAttribute('d', a[0] === b[0] || a[1] === b[1] ? `M${a}L${b}` : `M${a}V${my}H${b[0]}V${b[1]}`); if (got(t, p) && got(t, c)) e.setAttribute('class', 'on'); svg.append(e); });
    const total = T.reduce((a, _, k) => a + spent(k), 0), need = Math.max(0, ...T.flatMap((x, k) => x.c.map((c) => (got(k, c) ? c[7][got(k, c) - 1] || 0 : 0))));
    const s = cells.find((c) => key(t, c) === P.sel);
    const step = (c, d) => { const g = got(t, c) + d; if (g > 0) P.g[key(t, c)] = g; else delete P.g[key(t, c)]; draw(); };
    const idx = s && W.skills.findIndex((x) => String(x[1]) === String(j) && x[3] === s[2]);
    root.replaceChildren(h('div', { class: 'tabs' }, T.map((x, k) => h('button', { type: 'button', 'aria-pressed': String(k === t), onclick: () => { P.tab = k; P.sel = null; draw(); } }, x.n, spent(k) ? `　${spent(k)}` : ''))),
      h('p', { class: 'count' }, `已配 ${num(total)} 點　需要綜合等級 ${need || '—'}　`, total ? h('button', { type: 'button', class: 'more', onclick: () => { P.g = {}; draw(); } }, '全部清掉') : null),
      h('div', { class: 'sim' }, h('div', { class: 'scroll' }, h('div', { class: 'sktree', style: `width:${w}px;height:${ht}px` }, svg, cells.map((c) => { const g = got(t, c), [x, y] = at(c); return h('button', { type: 'button', class: `sk${g ? ' got' : ''}${!g && why(t, c) ? ' lock' : ''}`, 'aria-pressed': String(c === s), style: `left:${x}px;top:${y}px;width:${CW}px`, onclick: () => { P.sel = key(t, c); draw(); }, ondblclick: () => { if (!why(t, c)) step(c, 1); } }, skPic(c[5], c[4], 40), h('i', {}, `${g}/${c[6]}`), h('span', {}, split(c[2]).flatMap((x, k) => (k ? [h('br', {}), x] : [x])))); }))),
        h('aside', {}, s ? [h('h2', {}, s[2]), h('p', {}, s[3] || '還沒有說明。'), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'btn', disabled: !!why(t, s), onclick: () => step(s, 1) }, '學一階'), h('button', { type: 'button', class: 'btn alt', disabled: !got(t, s), onclick: () => step(s, -1) }, '退一階')), why(t, s) ? h('p', { class: 'none' }, why(t, s)) : null, facts([['第一階', `${s[8]} 點`], s[6] > 1 && ['之後每階', `${s[9]} 點`], s[10] && ['系列要先花', `${s[10]} 點`], pre(t, s) && ['前置技能', pre(t, s)[2]]]), s[7].length ? [h('h4', {}, '各階需要的綜合等級'), h('p', { class: 'txt' }, s[7].map((l, k) => h('span', {}, `${k + 1} 階 ${l}`)))] : null, idx >= 0 ? h('p', {}, h('a', { href: href('skill', idx) }, '看這個技能的頁面')) : null] : h('p', { class: 'none' }, '點一個技能看說明，連點兩下直接學一階。'))));
  };
  draw();
  return [crumbs(['職業技能', '#jobs'], [W.jobs[j]]), h('h1', { class: 'title' }, W.jobs[j]), root, h('section', { class: 'sec' }, h('h2', {}, '全部技能'), h('div', { class: 'cards' }, W.skills.map((s, i) => (String(s[1]) === String(j) ? card('skill', i, `${s[2]}　Lv ${s[6]}`) : null))))];
}

// ---------- 整理進度 ----------
function viewProgress() {
  const T = W.todo, done = (n, all) => h('span', { class: 'bar', role: 'img', 'aria-label': `已完成 ${all - n}／${all}` }, h('i', { style: `width:${((all - n) / all) * 100}%` }));
  const all = { map: Object.keys(W.maps).length, mon: W.mons.length, npc: W.npcs.length, quest: W.quests.length, item: W.items.length };
  const nm = Object.values(T.itemNoSrc).reduce((a, b) => a + b, 0);
  const box = (t, title, why, l) => { const d = h('details', { class: 'todo', 'data-t': t, ontoggle: () => { if (d.open && !d.dataset.ok) { d.dataset.ok = 1; fill(); } } }, h('summary', {}, h('b', {}, title), h('span', {}, num(l.length)), h('small', {}, why))); let at = 0; const more = h('button', { type: 'button', class: 'more wide', onclick: () => fill() }, '顯示更多'); const g = h('div', { class: t === 'map' ? 'cards shots' : 'cards' }); d.append(g, more); const fill = () => { l.slice(at, at + 60).forEach((i) => g.append(t === 'map' ? mapCard(i) : card(t, i))); at += 60; more.hidden = at >= l.length; }; return l.length ? d : null; };
  const blank = T.mapBlank, closed = [...W.events.filter((e) => e.off).map((e) => [`活動「${e.n}」`, '負責的 NPC 還沒放出來']), ['技能符文的白色插槽', '詠唱時間還沒開放，所以不能裝'], ...W.systems.find((s) => s.id === 'hokma').b.filter((b) => b.dg).flatMap((b) => b.dg).filter((d) => !d[4].length).map((d) => [`鷹馬地城「${d[1]}」綜合 ${d[2]}～${d[3]}`, '還沒有地圖'])];
  return [h('h1', { class: 'title' }, '整理進度'), h('p', { class: 'lead' }, `哪些還沒開放、哪些資料還是空的，全部列在這裡。每次更新自動重算，最後更新 ${W.gen}。`),
    h('div', { class: 'prog' }, [['map', '地圖有內容', blank.length + T.mapNoName.length + T.mapInside.length, all.map], ['mon', '怪物有出現地點', T.monNoMap.length, all.mon], ['quest', '任務有獎勵資料', T.questNoReward.length, all.quest], ['npc', 'NPC 有功能', T.npcIdle.length, all.npc], ['item', '物品拿得到', nm, all.item]].map(([t, n, x, a]) => h('div', { 'data-t': t }, h('b', {}, n), done(x, a), h('small', {}, `${num(a - x)}／${num(a)}`)))),
    h('section', { class: 'sec' }, h('h2', {}, '未開放'), h('ul', { class: 'plain' }, closed.map(([a, b]) => h('li', {}, h('b', {}, a), '　', b))), box('npc', '關門的商店', '目前不營業', T.npcClosed), box('map', '進不去的地圖', '有怪或 NPC，但查不到入口', T.mapNoWay)),
    h('section', { class: 'sec' }, h('h2', {}, '空白的地圖'), box('map', '沒有怪也沒有 NPC', '地圖在，裡面是空的', blank), box('map', '空的室內', '民居、房間、店面', T.mapInside), box('map', '沒有名稱', '還不知道叫什麼', T.mapNoName), box('map', '沒有地圖圖片', '等待補圖', T.mapNoPic), box('map', '還沒歸類', '不知道屬於哪個地區', T.mapNoRegion)),
    h('section', { class: 'sec' }, h('h2', {}, '資料待補'), box('mon', '沒有出現地點的怪物', '怪物資料有，但沒放在地圖上', T.monNoMap), box('mon', '沒有掉落的怪物', '打倒後不會掉東西', T.monNoDrop), box('npc', '還沒有功能的 NPC', '沒有任務、商店或傳送', T.npcIdle), box('quest', '沒有獎勵資料的任務', '獎勵待查', T.questNoReward), box('quest', '沒有說明的任務', '說明待補', T.questNoText), box('title', '不知道怎麼拿的稱號', '取得方式待查', T.titleNoHow), box('skill', '沒有說明的技能', '說明待補', T.skillNoText)),
    h('section', { class: 'sec' }, h('h2', {}, '目前拿不到的物品'), h('p', { class: 'hint' }, '遊戲資料裡有，但現在沒有任何取得方式。'), h('div', { class: 'cards' }, Object.entries(T.itemNoSrc).sort((a, b) => b[1] - a[1]).map(([c, n]) => h('a', { class: 'card', 'data-t': 'item', href: '#items/' + encodeURIComponent(c) + '/off' }, h('span', { class: 'tx' }, h('b', {}, c), h('small', {}, `${num(n)} 件`))))))];
}

// ---------- 排行榜（wiki-site/site_rankings.py；W.rank 有值才公開，資料另外放 rank/，每次打開都重新抓） ----------
const rankImg = (p, z) => h('span', { class: 'pic' }, p && h('img', { src: 'rank/' + encodeURIComponent(p[0]), width: p[1] * z, height: p[2] * z, loading: 'lazy', decoding: 'async', alt: '' }));
const RANKS = () => (X.rk ||= fetch('rank/rankings.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { X.rk = null; throw e; }));
function viewRank(id = 'level') {
  if (!W.rank) return missing();
  const root = h('div', {}, h('p', { class: 'lead' }, '載入排行榜中'));
  RANKS().then((d) => {
    const b = d.boards.find((x) => x.id === id); if (!b) return root.replaceChildren(...missing());
    const no = (r) => h('b', { class: 'no' }, r.r), val = (r) => [r.v && h('b', { class: 'val' }, r.v), r.s && h('small', {}, r.s)];
    root.replaceChildren(tabs(d.boards.map((x) => [x.n, '#rank/' + x.id]), '#rank/' + id), h('p', { class: 'lead' }, b.d), h('p', { class: 'hint' }, `榜單更新：${d.t}（台灣時間）。每小時整理一次，有變動才更新。${d.x}`),
      ...(b.rows.length ? [h('ol', { class: 'top3' }, b.rows.slice(0, 3).map((r) => h('li', {}, no(r), rankImg(r.p, 2), h('b', { class: 'who' }, r.n), h('span', { class: 'tag' }, r.j), val(r)))),
        b.rows.length > 3 && h('ol', { class: 'ranks' }, b.rows.slice(3).map((r) => h('li', {}, no(r), rankImg(r.p, 1), h('span', { class: 'id' }, h('b', { class: 'who' }, r.n), h('small', {}, r.j)), h('span', { class: 'num' }, val(r)))))].filter(Boolean) : [h('p', { class: 'none' }, '榜上還沒有人。')]));
    wake();
  }).catch(() => root.replaceChildren(h('p', { class: 'none' }, '排行榜載入失敗，等幾分鐘再重新整理一次。')));
  return [h('h1', { class: 'title' }, '排行榜'), root];
}

// ---------- 清單頁 ----------
const regionOpts = () => Object.entries(X.region).sort((a, b) => a[1].o - b[1].o).map(([r]) => [r, r]);
const inRegion = (ms, r) => !r || ms.some((m) => parentRegion(W.maps[m].r) === r);
const V = {
  world: viewWorld, jobs: viewJobs, events: viewEvents, systems: viewSystems, progress: viewProgress, rank: viewRank, region: viewRegion, map: viewMap, job: viewJob,
  maps: () => listPage('maps', '全部地圖', null, [['q', '地圖名稱'], ['r', '地區', regionOpts()], ['lv', '怪物等級', LV], ['k', '內容', [['mon', '有怪物'], ['npc', '有 NPC'], ['none', '空白']]]],
    (f) => Object.keys(W.maps).map(Number).filter((m) => W.maps[m].n && has(`${W.maps[m].n} ${W.maps[m].g || ''} ${m}`, f.q) && inRegion([m], f.r) && (!f.lv || (X.monOn[m] && inLv(...mapLv(m), f.lv))) && (!f.k || (f.k === 'mon' ? X.monOn[m] : f.k === 'npc' ? X.npcOn[m] : !X.monOn[m] && !X.npcOn[m]))), mapCard, tabs(WTABS, '#maps')),
  mons: () => listPage('mons', '怪物', '點進去看在哪裡、掉什麼、哪些任務要打。', [['q', '怪物名稱'], ['lv', '等級', LV], ['r', '地區', regionOpts()], ['k', '種類', [['b', '頭目'], ['fb', '野外頭目'], ['n', '一般怪']]]],
    (f) => W.mons.map((_, i) => i).filter((i) => { const m = W.mons[i]; return (m.m.length || f.q) && has(m.n, f.q) && inLv(m.lv, 0, f.lv) && inRegion(m.m, f.r) && (!f.k || (f.k === 'b' ? m.b : f.k === 'fb' ? m.fb : !m.b)); }).sort((a, b) => W.mons[a].lv - W.mons[b].lv), (i) => card('mon', i, `Lv ${W.mons[i].lv}${W.mons[i].b ? '　頭目' : ''}　${W.mons[i].m.length ? mapName(W.mons[i].m[0]) : '沒有出現'}`), null, 'mon'),
  items: (cat, off) => {
    if (!cat) return [h('h1', { class: 'title' }, '裝備物品'), h('p', { class: 'lead' }, '選分類，或直接搜尋名稱。點進去會反推誰掉的、怪在哪、怎麼去。'), searchForm(), W.cats.map((c) => { const l = W.items.map((_, i) => i).filter((i) => catOf(i) === c && W.items[i][8]); const subs = {}; l.forEach((i) => push(subs, kindOf(i), i)); return h('section', { class: 'sec' }, h('h2', {}, h('a', { href: '#items/' + encodeURIComponent(c) }, c), h('small', {}, `${num(l.length)} 件拿得到`)), h('div', { class: 'cards' }, Object.entries(subs).sort((a, b) => b[1].length - a[1].length).map(([s, x]) => h('a', { class: 'card', 'data-t': 'item', href: `#items/${encodeURIComponent(c)}/${encodeURIComponent(s)}` }, itemPic(x.find((i) => W.items[i][2] >= 0) ?? x[0], 44), h('span', { class: 'tx' }, h('b', {}, s), h('small', {}, `${num(x.length)} 件`)))))); })];
    const id = 'items/' + cat, f = (ST[id] ||= { n: 60 }); if (off === 'off') f.k = 'off'; else if (off) f.s = off;
    return listPage(id, cat, null, [['q', '物品名稱'], ['s', '種類', uniq(W.items.map((_, i) => i).filter((i) => catOf(i) === cat).map(kindOf)).map((x) => [x, x])], ['lv', '等級', LV], ['j', '職業', W.jobs.map((n, j) => [j, n]).slice(1)], ['k', '取得', [['mon', '怪物會掉'], ['shop', '商店有賣'], ['off', '目前拿不到']]]],
      (g) => W.items.map((_, i) => i).filter((i) => { const x = W.items[i]; return catOf(i) === cat && (g.k === 'off' ? !x[8] : x[8]) && has(x[1], g.q) && (!g.s || kindOf(i) === g.s) && (!g.lv || (x[4] && inLv(x[4], 0, g.lv))) && (!g.j || !x[5] || x[5].includes(+g.j)) && (g.k !== 'mon' || X.drop[i]) && (g.k !== 'shop' || X.sell[i]); }).sort((a, b) => W.items[a][4] - W.items[b][4]), (i) => card('item', i, `${W.items[i][4] ? `Lv ${W.items[i][4]}　` : ''}${kindOf(i)}${W.items[i][5] ? '　' + (W.items[i][5].length > 3 ? `${W.items[i][5].length} 個職業` : jobsText(W.items[i][5])) : ''}`), crumbs(['裝備物品', '#items'], [cat]), 'item');
  },
  npcs: (k) => { if (k) (ST.npcs ||= { n: 60 }).k = { shop: '商店', craft: '製作' }[k] || ''; return listPage('npcs', 'NPC', '有任務的排前面。', [['q', 'NPC 名稱'], ['r', '地區', regionOpts()], ['k', '功能', ['任務', '商店', '製作', '傳送'].map((x) => [x, x])]], (f) => W.npcs.map((_, i) => i).filter((i) => has(W.npcs[i].n, f.q) && inRegion([W.npcs[i].m], f.r) && (!f.k || npcRole(i).includes(f.k))).sort((a, b) => npcRole(b).length - npcRole(a).length), (i) => card('npc', i, [mapName(W.npcs[i].m), npcRole(i).join('・')].filter(Boolean).join('　')), tabs(WTABS, '#npcs'), 'npc'); },
  quests: () => listPage('quests', '任務', '點進去看流程：找誰接、打什麼、交什麼、給什麼。', [['q', '任務名稱或 NPC'], ['r', '地區', regionOpts()], ['lv', '等級', LV], ['k', '種類', [['1', '每日'], ['2', '可重複'], ['0', '只能做一次']]], ['g', '獎勵', [['ri', '有物品'], ['x', '有經驗'], ['f', '有名聲']]]],
    (f) => W.quests.map((_, i) => i).filter((i) => { const q = W.quests[i]; return has(`${q.n} ${(q.w || []).map((w) => W.npcs[w].n).join(' ')}`, f.q) && inRegion((q.w || []).map((w) => W.npcs[w].m), f.r) && inLv(q.lo, q.hi || 999, f.lv) && (!f.k || String(q.k || 0) === f.k) && (!f.g || q[f.g] || (f.g === 'ri' && q.jr)); }).sort((a, b) => W.quests[a].lo - W.quests[b].lo), (i) => card('quest', i, `${SUB.quest(i)}${W.quests[i].w ? '　' + W.npcs[W.quests[i].w[0]].n : ''}`), null, 'quest'),
  titles: () => listPage('titles', '稱號', null, [['q', '稱號、說明或取得方式']], (f) => W.titles.map((_, i) => i).filter((i) => has(`${W.titles[i][1]} ${W.titles[i][2]} ${W.titles[i][4].join(' ')}`, f.q)), (i) => card('title', i, [SUB.title(i), W.titles[i][4][0]].filter(Boolean).join('　')), tabs(ETABS, '#titles'), 'title'),
  search: (q) => viewSearch(q || ''),
};
const ONE = { mon: viewMon, item: viewItem, npc: viewNpc, quest: viewQuest, skill: viewSkill, title: viewTitle, event: (i) => pageOf('event', W.events[i]), sys: (i) => pageOf('sys', W.systems[i]) };
const missing = () => [h('h1', { class: 'title' }, '找不到這一頁'), h('p', { class: 'lead' }, '資料可能已經改名或移除，試試搜尋。'), searchForm()];

// ---------- 搜尋 ----------
const ix0 = (a) => a.map((_, i) => i);
function suggest(q) {
  const out = [], take = (t, ids, n) => { const l = ids.filter((i) => has(NAME[t](i), q)); l.sort((a, b) => (t === 'item' ? W.items[b][8] - W.items[a][8] : 0) || String(NAME[t](a)).indexOf(q) - String(NAME[t](b)).indexOf(q) || NAME[t](a).length - NAME[t](b).length); out.push(...l.slice(0, n).map((i) => [t, i])); };
  take('region', Object.keys(X.region), 1); take('mon', ix0(W.mons).filter((i) => W.mons[i].m.length), 3); take('item', ix0(W.items), 4); take('map', Object.keys(W.maps).filter((m) => W.maps[m].n), 2); take('npc', ix0(W.npcs), 2); take('quest', ix0(W.quests), 2); take('sys', ix0(W.systems), 1); take('event', ix0(W.events), 1); return out.slice(0, 9);
}
function searchForm(hero) { const f = searchForm0(hero), inp = f.q, box = h('div', { class: 'sug', hidden: true }); f.append(box); let at = -1;
  const draw = () => { const q = inp.value.trim(); at = -1; const l = q ? suggest(q) : []; box.hidden = !l.length; box.replaceChildren(...l.map(([t, i]) => h('a', { href: href(t, i), 'data-t': t }, PIC[t] ? PIC[t](i, 32) : h('span', { class: 'pic mark' }), h('b', {}, NAME[t](i)), h('small', {}, TYPE[t])))); wake(); };
  inp.addEventListener('input', (e) => { if (!e.isComposing) draw(); }); inp.addEventListener('compositionend', draw); inp.addEventListener('focus', draw);
  f.addEventListener('keydown', (e) => { const a = [...box.children]; if (e.key === 'Escape') box.hidden = true; if (!a.length || !/Arrow(Up|Down)/.test(e.key)) return; e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a[at].focus(); });
  f.addEventListener('focusout', (e) => { if (!f.contains(e.relatedTarget)) setTimeout(() => { box.hidden = true; }, 150); }); box.addEventListener('click', () => { box.hidden = true; inp.value = ''; });
  return f; }
function searchForm0(hero) { const id = hero ? 'hq' : 'sq'; return h('form', { class: 'search', role: 'search', onsubmit: (e) => { e.preventDefault(); const v = e.target.q.value.trim(); if (v) location.hash = '#search/' + encodeURIComponent(v); } }, h('label', { for: id, class: 'sr' }, '搜尋'), h('input', { id, name: 'q', type: 'search', placeholder: hero || $('#find form') ? '搜尋裝備、怪物、地圖' : innerWidth > 960 ? '搜尋　按 /' : '搜尋全站', 'aria-label': '搜尋', autocomplete: 'off' }), h('button', { type: 'submit' }, '搜尋')); }
function viewSearch(q) {
  const rank = (n) => (n === q ? 0 : n.startsWith(q) ? 1 : 2);
  const find = (t, all, text) => { const l = all.filter((i) => has(text ? text(i) : NAME[t](i), q)); return [t, t === 'item' ? l.sort((a, b) => W.items[b][8] - W.items[a][8] || rank(W.items[a][1]) - rank(W.items[b][1])) : l.sort((a, b) => rank(String(NAME[t](a))) - rank(String(NAME[t](b))))]; };
  const ix = (a) => a.map((_, i) => i);
  const r = [find('region', Object.keys(X.region)), find('map', Object.keys(W.maps).map(Number).filter((m) => W.maps[m].n), (m) => `${W.maps[m].n} ${W.maps[m].g || ''}`), find('item', ix(W.items)), find('mon', ix(W.mons)), find('npc', ix(W.npcs)), find('quest', ix(W.quests)), find('skill', ix(W.skills)), find('event', ix(W.events)), find('sys', ix(W.systems), (i) => W.systems[i].n + W.systems[i].d), find('title', ix(W.titles))].filter((x) => x[1].length);
  return [h('h1', { class: 'title' }, `搜尋「${q}」`), r.length ? r.map(([t, l]) => { const g = h('div', { class: 'cards' }); let at = 0; const more = h('button', { type: 'button', class: 'more wide', onclick: () => fill() }, '顯示更多'); const fill = () => { l.slice(at, at + 12 * (at ? 5 : 1)).forEach((i) => g.append(card(t, i))); at += 12 * (at ? 5 : 1); more.hidden = at >= l.length; }; fill(); return h('section', { class: 'sec' }, h('h2', {}, TYPE[t], h('small', {}, `${l.length} 筆`)), g, more); }) : h('p', { class: 'none' }, '找不到。試試名稱中的兩三個字，或換一種說法。')];
}

// ---------- 啟動與網址 ----------
const SECTION = { '': 'home', region: 'world', map: 'world', maps: 'world', npc: 'world', npcs: 'world', mon: 'mons', item: 'items', job: 'jobs', skill: 'jobs', quest: 'quests', event: 'events', sys: 'events', systems: 'events', titles: 'events', title: 'events' };
const POS = {}; let LAST = null;
const descs = () => (X.dp ||= fetch('data/desc.json?v=' + encodeURIComponent(W.gen)).then((r) => r.json()).then((d) => (DESC = d)));
function render() {
  if (!W) return;
  if (LAST !== null) POS[LAST] = scrollY;
  const raw = location.hash.slice(1), [v, ...a] = raw.split('/').map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  let out;
  if (!v) out = viewHome(); else if (ONE[v]) { const i = X.id[v].get(a[0]); if (i === undefined) out = missing(); else { const [c, top, ...rest] = ONE[v](i); out = [c, h('div', { class: 'duo' }, top, h('div', {}, rest))]; } } else out = V[v] ? V[v](...a) : missing();
  document.body.classList.toggle('home', !v); const main = $('main'); main.replaceChildren(h('div', { class: 'page' }, out));
  const t = $('h1', main)?.textContent; document.title = v && t ? `${t}｜AsgardReborn : WIKI` : 'AsgardReborn : WIKI';
  const sec = SECTION[v || ''] || v; document.querySelectorAll('.nav a').forEach((x) => (x.dataset.s === sec ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  $('.nav a[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  LAST = raw; scrollTo(0, BACK ? POS[raw] || 0 : 0); BACK = false; wake();
}
/** 畫面內（含下面半頁）的圖立刻下載，不等瀏覽器的延遲載入判斷。 */
function wake() { for (const i of document.querySelectorAll('img[loading="lazy"]')) { const b = i.parentElement.getBoundingClientRect(); if (b.width && b.bottom > -200 && b.top < innerHeight * 1.5) i.loading = 'eager'; } }
let wt = 0; const wakeSoon = () => { clearTimeout(wt); wt = setTimeout(wake, 60); };
addEventListener('scroll', wakeSoon, { passive: true }); addEventListener('input', wakeSoon); document.addEventListener('click', wakeSoon); document.addEventListener('toggle', wakeSoon, true);
let BACK = false;
addEventListener('popstate', () => { BACK = true; });
addEventListener('hashchange', render);
document.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => { BACK = false; }, 0); BACK = false; });
$('#find').append(searchForm());
const navCount = () => { const c = { world: Object.values(W.maps).filter((m) => m.n).length, mons: W.mons.filter((m) => m.m.length).length, items: W.items.filter((x) => x[8]).length, jobs: W.skills.length, quests: W.quests.length, events: W.events.length + W.systems.length }; document.querySelectorAll('.nav a').forEach((a) => { if (c[a.dataset.s]) a.append(h('i', {}, num(c[a.dataset.s]))); }); };
addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); ($('.home main .search input') || $('#find input')).focus(); } });
const VER = document.documentElement.dataset.v || '';
fetch('data/wiki.json?v=' + VER).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { W = d; index(); if (W.rank) $('.nav a[data-s="progress"]').before(h('a', { href: '#rank', 'data-s': 'rank' }, '排行榜')); navCount(); $('#gen').textContent = W.gen; render(); }).catch((e) => { console.error(e); $('main').replaceChildren(h('div', { class: 'page' }, h('h1', { class: 'title' }, '資料載入失敗'), h('p', { class: 'lead' }, '重新整理一次；如果還是不行，可能正在更新，等幾分鐘再試。'))); });

// ---------- 點陣字對齊 ----------
// 自動分欄的寬度常常不是整數，字會落在半格、邊緣變糊；把零頭墊到右邊，每一欄就從整格開始。
{
  const GRID = '.cards, .week, .tally, .filters, .loot, .kv, .dgs, .mobs, .bossgrid, .br > ul:not(.plain)', main = document.querySelector('main'); let wait = 0;
  const snap = () => {
    wait = 0; const d = devicePixelRatio || 1, l = [...main.querySelectorAll(GRID)]; l.forEach((e) => { e.style.paddingRight = ''; });
    l.map((e) => { const s = getComputedStyle(e), t = s.gridTemplateColumns.split(' ').map(parseFloat), f = t[0] * d; return [e, (f - Math.floor(f + .02)) / d * t.length, parseFloat(s.paddingRight) || 0]; }).forEach(([e, p, o]) => { if (p > .02) e.style.paddingRight = p + o + 'px'; });
  };
  const ask = () => { wait ||= requestAnimationFrame(snap); };
  new MutationObserver(ask).observe(main, { childList: true, subtree: true }); addEventListener('resize', ask); ask();
}
