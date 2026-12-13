"use strict";
// 東海道五十三次 浮世繪導覽。資料在 data.js（window.DATA）：stations、base、content、sizes、credits
const D = window.DATA, C = D.content, $ = id => document.getElementById(id);
const ST = D.stations, PILOT = ST.filter(s => s.key), BY = Object.fromEntries(PILOT.map(s => [s.key, s])), SE = C.series, ORDER = ["hoeido", "hoeido_b", "gyosho", "reisho", "kyoka", "tate", "tsui", "sohitsu", "hokusai"];
const vers = k => ORDER.filter(s => D.sizes[k + "_" + s]), img = (k, s, t) => `img/${t ? "t/" : ""}${k}_${s}.jpg`;
const short = s => s.name.replace("京・三条大橋", "京"), noLabel = s => s.i === 0 ? "起點" : s.i === 54 ? "終點" : `第 ${s.i} 宿`;
const narrow = () => innerWidth <= 900;
let S = { scr: "map", st: null, ver: "hoeido", hs: true, el: null, tour: null, slide: 0, gf: "all", mm: "art", mf: "all", th: "fuji", ths: "all", thr: "all" }, seen = {};
try { seen = JSON.parse(localStorage.getItem("tokaido53_seen") || "{}"); } catch (e) {}
const saveSeen = () => { try { localStorage.setItem("tokaido53_seen", JSON.stringify(seen)); } catch (e) {} };

// ── 路由
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const key0 = S.scr + "/" + S.st, p = location.hash.replace(/^#\/?/, "").split("/"); $("cmp").classList.remove("on"); const prevSt = S.st;
  if (p[0] === "s" && BY[p[1]]) { S.scr = "st"; S.st = p[1]; S.ver = vers(S.st).includes(p[2]) ? p[2] : "hoeido"; if (prevSt !== S.st) S.el = null; seen[S.st] = 1; saveSeen(); }
  else if (p[0] === "t" && C.tours.find(t => t.id === p[1])) { S.scr = "tour"; S.tour = p[1]; S.slide = Math.max(0, Math.min(+p[2] || 0, C.tours.find(t => t.id === p[1]).slides.length - 1)); }
  else if (p[0] === "themes") { S.scr = "themes"; S.th = (C.themes.themes.find(t => t.id === p[1]) || C.themes.themes[0]).id; }
  else if (["gallery", "info", "tours", "here", "museum"].includes(p[0])) S.scr = p[0]; else S.scr = "map";
  render(); if (narrow() && key0 !== S.scr + "/" + S.st) scrollTo(0, 0);
}
addEventListener("hashchange", route);
function render() {
  document.querySelectorAll(".scr").forEach(n => n.classList.toggle("on", n.id === S.scr));
  document.querySelectorAll("#top nav a").forEach(a => a.classList.toggle("on", a.dataset.s === S.scr || (a.dataset.s === "tours" && S.scr === "tour")));
  $("ecmp").classList.remove("on"); ({ map: drawMap, st: drawStation, tour: drawTour, tours: drawTours, themes: drawThemes, gallery: drawGallery, info: drawInfo, here: drawHere, museum: drawMuseum })[S.scr]();
  drawPlates(); if (S.scr !== "st") hideLoupe();
}

// ── 最下方的五十五枚宿場札
function drawPlates() {
  $("plates").innerHTML = ST.slice().reverse().map(s => `<button class="${s.key ? "p" : ""}${s.key && seen[s.key] ? " seen" : ""}${S.scr === "st" && s.key === S.st ? " on" : ""}" ${s.key ? `data-k="${s.key}"` : `aria-disabled="true"`} title="${noLabel(s)}　${s.name}（${s.yomi}）${s.key ? "" : "　製作中"}"><i>${s.i === 0 ? "起" : s.i === 54 ? "終" : s.i}</i>${short(s)}</button>`).join("");
  $("plates").querySelectorAll("button.p").forEach(b => b.onclick = () => go("#/s/" + b.dataset.k));
  const P = $("plates"), on = P.querySelector(".on"); if (on) P.scrollLeft = on.offsetLeft - P.clientWidth / 2;
}
$("navToggle").onclick = () => { const m = $("nav55").classList.toggle("min"); $("navToggle").textContent = m ? "五十三次　▴ 展開" : "五十三次　▾"; $("navToggle").setAttribute("aria-expanded", String(!m)); try { localStorage.setItem("tokaido53_nav", m ? "min" : ""); } catch (e) {} setTimeout(() => { if (S.scr === "st") fitWrap(); }, 30); };
try { if (localStorage.getItem("tokaido53_nav") === "min") { $("nav55").classList.add("min"); $("navToggle").textContent = "五十三次　▴ 展開"; } } catch (e) {}

// ── 道中圖
const LON0 = 135.45, LAT1 = 35.95, KX = 306 * Math.cos(35 * Math.PI / 180), KY = 306, px = (lon, lat) => [(lon - LON0) * KX + 30, (LAT1 - lat) * KY + 6];
function tourButtons(box) { box.innerHTML = C.tours.map(t => `<button data-t="${t.id}"><b>${t.title}</b><span>${t.intro}　${t.slides.length} 張</span></button>`).join(""); box.querySelectorAll("button").forEach(b => b.onclick = () => go("#/t/" + b.dataset.t + "/0")); }
function drawMap() {
  const path = r => "M" + r.map(p => px(p[0], p[1]).map(v => v.toFixed(1)).join(",")).join("L") + "Z";
  let h = `<defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb4cb"/><stop offset=".55" stop-color="#35698f"/><stop offset="1" stop-color="#173b5c"/></linearGradient></defs><rect class="sea" x="-400" y="-300" width="2080" height="1070"/>`;
  h += D.base.land.map(r => `<path class="land" d="${path(r)}"/>`).join("") + D.base.lakes.map(r => `<path class="lake" d="${path(r)}"/>`).join("");
  const f = px(138.7274, 35.3606); h += `<path class="fuji" d="M${f[0] - 22},${f[1] + 12} L${f[0] - 5},${f[1] - 12} L${f[0] + 5},${f[1] - 12} L${f[0] + 22},${f[1] + 12}Z"/><text class="geo" x="${f[0] - 18}" y="${f[1] + 27}">富士山</text>`;
  for (const [t, lo, la] of [["琵琶湖", 136.02, 35.33], ["伊勢灣", 136.72, 34.72], ["駿河灣", 138.58, 34.82], ["相模灣", 139.42, 35.1], ["遠州灘", 137.75, 34.52], ["太平洋", 139.2, 34.62]]) { const q = px(lo, la); h += `<text class="geo" x="${q[0]}" y="${q[1]}">${t}</text>`; }
  h += `<path class="road" d="M${ST.map(s => px(s.lon, s.lat).map(v => v.toFixed(1)).join(",")).join("L")}"/>`;
  for (const s of ST) if (!s.key) { const q = px(s.lon, s.lat); h += `<circle class="dot" cx="${q[0]}" cy="${q[1]}" r="4.2" data-tip="${noLabel(s)}　${s.name}（${s.yomi}）　製作中"/>`; }
  const UP = { nihonbashi: 1, hakone: 1, hara: 0, kanbara: 1, yui: 0, mariko: 1, shimada: 0, goyu: 1, shono: 1, kyoto: 1 };
  for (const s of PILOT) if (!(s.key in UP)) { const q = px(s.lon, s.lat); h += `<g class="pin sm${seen[s.key] ? " seen" : ""}" tabindex="0" role="link" aria-label="${s.name}" data-k="${s.key}" data-tip="${noLabel(s)}　${s.name}（${s.yomi}）"><circle cx="${q[0]}" cy="${q[1]}" r="6.5"/></g>`; }
  for (const s of PILOT.filter(s => s.key in UP)) { const q = px(s.lon, s.lat), up = UP[s.key], nm = short(s), w = 24, hh = nm.length * 17 + 8, by = up ? q[1] - 26 - hh : q[1] + 26, bx = q[0] - w / 2;
    h += `<g class="pin${seen[s.key] ? " seen" : ""}" tabindex="0" role="link" aria-label="${s.name}" data-k="${s.key}" data-tip="${noLabel(s)}　${s.name}（${s.yomi}）"><line x1="${q[0]}" y1="${q[1]}" x2="${q[0]}" y2="${up ? by + hh : by}"/><rect x="${bx}" y="${by}" width="${w}" height="${hh}" rx="3"/>` +
      [...nm].map((ch, i) => `<text x="${q[0]}" y="${by + 19 + i * 17}" text-anchor="middle">${ch}</text>`).join("") + `<circle cx="${q[0]}" cy="${q[1]}" r="9.5"/></g>`; }
  const R = $("route"); R.innerHTML = h;
  R.querySelectorAll(".pin").forEach(g => { g.onclick = () => go("#/s/" + g.dataset.k); g.onkeydown = e => { if (e.key === "Enter") g.onclick(); }; });
  R.querySelectorAll("[data-tip]").forEach(n => { n.onmousemove = e => { const t = $("tip"); t.textContent = n.dataset.tip; t.style.display = "block"; t.style.left = (e.clientX + 14) + "px"; t.style.top = (e.clientY - 30) + "px"; }; n.onmouseleave = () => $("tip").style.display = "none"; });
  $("mapLead").textContent = C.leadTrip; tourButtons($("tourList"));
}
function drawTours() { tourButtons($("tourCards")); }

// ── 宿場
function fitBox(box, w, h, pad) { const W = box.clientWidth - pad, H = box.clientHeight - pad, k = Math.min(W / w, H / h); return [Math.max(40, Math.floor(w * k)), Math.max(40, Math.floor(h * k))]; }
function fitWrap() {
  const z = D.sizes[S.st + "_" + S.ver], v = $("view"), w = $("wrap");
  if (narrow()) { const W = v.clientWidth - 20, k = Math.min(W / z[0], (innerHeight * .62) / z[1]); w.style.width = Math.floor(z[0] * k) + "px"; w.style.height = Math.floor(z[1] * k) + "px"; }
  else { const [a, b] = fitBox(v, z[0], z[1], 44); w.style.width = a + "px"; w.style.height = b + "px"; }
}
addEventListener("resize", () => { if (S.scr === "st") { fitWrap(); hideLoupe(); } if ($("cmp").classList.contains("on")) fitCmp(); });
function drawStation() {
  $("st").classList.toggle("site", S.mm === "site"); document.querySelectorAll("#mmode button").forEach(b => { b.classList.toggle("on", b.dataset.m === S.mm); b.onclick = () => { S.mm = b.dataset.m; drawStation(); scrollTo(0, 0); }; });
  const k = S.st, s = BY[k], c = C.stations[k], vs = vers(k), se = SE[S.ver], p = c.prints[S.ver], idx = PILOT.indexOf(s);
  $("stNo").textContent = noLabel(s); $("stName").textContent = s.name; $("stYomi").textContent = `${s.yomi}　${s.en}`; $("stLead").textContent = c.lead;
  $("prev").disabled = idx === 0; $("next").disabled = idx === PILOT.length - 1; $("prev").onclick = () => go("#/s/" + PILOT[idx - 1].key); $("next").onclick = () => go("#/s/" + PILOT[idx + 1].key);
  // 畫
  const im = $("print"); if (im.dataset.cur !== k + "_" + S.ver) { im.style.opacity = 0; im.onload = () => { im.style.opacity = 1; }; im.dataset.cur = k + "_" + S.ver; im.src = img(k, S.ver); } im.alt = `${s.name}　${se.name}`;
  fitWrap(); hideLoupe();
  $("thumbs").innerHTML = vs.map(v => `<button class="${v === S.ver ? "on" : ""}" data-v="${v}" title="${SE[v].name}　${SE[v].artist}"><img src="${img(k, v, 1)}" alt=""><span>${SE[v].short}</span></button>`).join("");
  $("thumbs").querySelectorAll("button").forEach(b => b.onclick = () => go(`#/s/${k}/${b.dataset.v}`));
  // 標號：同一個號碼跨版本固定，換版本時滑到新位置
  const M = $("marks"); if (M.dataset.k !== k) { M.innerHTML = ""; M.dataset.k = k; }
  $("view").classList.toggle("nohs", !S.hs); $("btnHs").textContent = S.hs ? "隱藏標號" : "顯示標號";
  for (const n of Object.keys(c.elems)) {
    let b = M.querySelector(`[data-n="${n}"]`); const xy = p.hs[n];
    if (!b) { b = document.createElement("button"); b.className = "hs off"; b.dataset.n = n; b.textContent = n; if (xy) { b.style.left = xy[0] + "%"; b.style.top = xy[1] + "%"; } else { b.style.left = "50%"; b.style.top = "50%"; } b.onclick = e => { e.stopPropagation(); pick(n); }; M.appendChild(b); }
    b.setAttribute("aria-label", `${n}　${c.elems[n][0]}`); b.title = c.elems[n][0];
    requestAnimationFrame(() => { if (xy) { b.style.left = xy[0] + "%"; b.style.top = xy[1] + "%"; b.classList.remove("off"); } else b.classList.add("off"); });
  }
  // 說明
  $("vTitle").textContent = `${s.name}　${se.name}`; $("vMeta").textContent = `${se.artist}　${se.year}`;
  $("vDesc").innerHTML = `<p>${p.d}</p>`;
  $("elems").innerHTML = Object.keys(c.elems).map(n => `<li><button data-n="${n}" class="${p.hs[n] ? "" : "absent"}" ${p.hs[n] ? "" : `title="這個版本沒有畫" aria-disabled="true"`}><i>${n}</i>${c.elems[n][0]}</button></li>`).join("");
  $("elems").querySelectorAll("button:not(.absent)").forEach(b => b.onclick = () => pick(b.dataset.n));
  if (S.el && !p.hs[S.el]) S.el = null; markEl();
  $("anSub").textContent = `${s.name}的 ${vs.length} 個版本`;
  $("analysis").innerHTML = c.analysis.map(a => `<h4>${a[0]}</h4><p>${a[1]}</p>`).join("");
  // 位置
  const n = c.now, sure = { a: "確定", b: "通說", c: "存疑" };
  $("facts").innerHTML = `<dt>現在是</dt><dd>${n.place}</dd><dt>怎麼去</dt><dd>${n.access}</dd><dt>離日本橋</dt><dd>${s.i === 0 ? "這裡就是起點" : `各宿之間直線相加約 ${Math.round(s.km)} 公里（實際的路更長）`}</dd><dt>畫的是哪裡</dt><dd>${n.spot}<span class="sure ${n.sure}">${sure[n.sure]}</span></dd><dt>現在去看</dt><dd>${n.today}</dd>` +
    `<div class="links"><a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noopener">Google 地圖</a><a href="https://maps.gsi.go.jp/#15/${s.lat}/${s.lon}/" target="_blank" rel="noopener">地理院地圖</a></div><div class="note">圖釘標的是宿場（本陣一帶）的位置${s.approx ? "；這一宿兩個來源的座標差距較大，只能當約略位置" : ""}。「畫的是哪裡」的說明以保永堂版為準。</div>`;
  nowMap(s, n);
}
function markEl() {
  const c = C.stations[S.st]; $("marks").querySelectorAll(".hs").forEach(b => b.classList.toggle("on", b.dataset.n === S.el)); $("elems").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.n === S.el));
  $("elemNote").innerHTML = S.el ? `<b>${S.el}　${c.elems[S.el][0]}</b>　${c.elems[S.el][1]}<br><button class="ebtn" id="eOpen">比較各版本怎麼畫「${c.elems[S.el][0]}」</button>` : "";
  if (S.el) $("eOpen").onclick = () => openElemCmp(S.el);
}
// 點號碼：自動變成放大鏡，對準那個位置；之後跟著游標走，點畫面其他地方或按 Esc 關掉
const ZOOM = 2.6; let loupeOn = false;
function loupeAt(x, y, label) { // x,y：相對 wrap 的像素
  const w = $("wrap"), v = $("view"), L = $("loupe"), wr = w.getBoundingClientRect(), vr = v.getBoundingClientRect(), r = L.offsetWidth / 2 || 130;
  x = Math.max(0, Math.min(wr.width, x)); y = Math.max(0, Math.min(wr.height, y));
  L.style.display = "block"; const R = L.offsetWidth / 2;
  L.style.backgroundImage = `url(${img(S.st, S.ver)})`; L.style.backgroundSize = `${wr.width * ZOOM}px ${wr.height * ZOOM}px`; L.style.backgroundPosition = `${R - x * ZOOM}px ${R - y * ZOOM}px`;
  L.style.left = (wr.left - vr.left + x) + "px"; L.style.top = (wr.top - vr.top + y) + "px"; $("loupeNo").textContent = label || ""; loupeOn = true; $("wrap").style.cursor = "zoom-out";
}
function hideLoupe() { $("loupe").style.display = "none"; loupeOn = false; $("wrap").style.cursor = ""; }
function pick(n, force) {
  const c = C.stations[S.st], xy = c.prints[S.ver].hs[n]; if (!xy) return;
  if (S.el === n && !force) { S.el = null; markEl(); hideLoupe(); return; }
  S.el = n; markEl();
  if (!S.hs) { S.hs = true; $("view").classList.remove("nohs"); $("btnHs").textContent = "隱藏標號"; }
  if (narrow()) { const r = $("view").getBoundingClientRect(); if (r.top < 40 || r.bottom > innerHeight) scrollTo(0, scrollY + r.top - 56); }
  const wr = $("wrap").getBoundingClientRect(); loupeAt(wr.width * xy[0] / 100, wr.height * xy[1] / 100, `${n}　${c.elems[n][0]}`);
}
$("wrap").addEventListener("mousemove", e => { if (!loupeOn) return; const wr = $("wrap").getBoundingClientRect(); loupeAt(e.clientX - wr.left, e.clientY - wr.top, ""); });
$("wrap").addEventListener("click", e => { const wr = $("wrap").getBoundingClientRect(); if (loupeOn) { hideLoupe(); S.el = null; markEl(); } else loupeAt(e.clientX - wr.left, e.clientY - wr.top, ""); });
$("wrap").addEventListener("mouseleave", () => { if (loupeOn && !S.el) hideLoupe(); });
addEventListener("keydown", e => { if (e.key === "Escape") { if ($("ecmp").classList.contains("on")) $("ecmp").classList.remove("on"); else if ($("cmp").classList.contains("on")) $("cmp").classList.remove("on"); else { hideLoupe(); S.el = null; if (S.scr === "st") markEl(); } }
  if (S.scr === "st" && !$("cmp").classList.contains("on") && (e.key === "ArrowLeft" || e.key === "ArrowRight") && !/SELECT|INPUT/.test(document.activeElement.tagName)) { const vs = vers(S.st), i = vs.indexOf(S.ver) + (e.key === "ArrowRight" ? 1 : -1); if (vs[i]) go(`#/s/${S.st}/${vs[i]}`); } });
$("btnHs").onclick = () => { S.hs = !S.hs; $("view").classList.toggle("nohs", !S.hs); $("btnHs").textContent = S.hs ? "隱藏標號" : "顯示標號"; if (!S.hs) { hideLoupe(); S.el = null; markEl(); } };

// ── 現在的位置（Leaflet＋地理院タイル，第一次進宿場才載入）
let LMAP = null, LMK = [];
function nowMap(s, n) {
  const box = $("now");
  if (!window.L) { if (!document.getElementById("lfjs")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; document.head.appendChild(l); const j = document.createElement("script"); j.id = "lfjs"; j.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; j.onload = () => { if (S.scr === "st") nowMap(BY[S.st], C.stations[S.st].now); }; j.onerror = () => { box.innerHTML = `<p style="padding:12px;font-size:13px">地圖載不進來（需要連上網路）。可以用下面的連結打開地圖。</p>`; }; document.head.appendChild(j); } return; }
  if (!LMAP) { LMAP = L.map(box, { scrollWheelZoom: false }); L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>' }).addTo(LMAP); }
  if (LMAP._st === s.key) { setTimeout(() => LMAP.invalidateSize(), 60); return; } LMAP._st = s.key;
  LMK.forEach(m => m.remove()); LMK = [L.marker([s.lat, s.lon]).addTo(LMAP).bindPopup(`${s.name}宿`.replace("日本橋宿", "日本橋").replace("京・三条大橋宿", "三条大橋"))];
  LMAP.invalidateSize();
  if (n.pt) { LMK.push(L.circleMarker(n.pt.slice(0, 2), { radius: 8, color: "#c8432b", fillOpacity: .5 }).addTo(LMAP).bindTooltip(n.pt[2], { permanent: true, direction: "top" })); LMAP.fitBounds([[s.lat, s.lon], n.pt.slice(0, 2)], { padding: [34, 34], maxZoom: 14 }); }
  else LMAP.setView([s.lat, s.lon], 13);
  setTimeout(() => LMAP && LMAP.invalidateSize(), 80);
}

// ── 兩版比較：左右各選一個版本，標號相同
function fitCmp() { for (const X of ["A", "B"]) { const v = $("c" + X).value, z = D.sizes[S.st + "_" + v], box = $("cWrap" + X).parentNode; $("cWrap" + X).style.width = $("cWrap" + X).style.height = "40px"; const [a, b] = fitBox(box, z[0], z[1], 22); $("cWrap" + X).style.width = a + "px"; $("cWrap" + X).style.height = b + "px"; } }
function openCmp() {
  const k = S.st, c = C.stations[k], vs = vers(k), opt = sel => vs.map(v => `<option value="${v}"${v === sel ? " selected" : ""}>${SE[v].name}（${SE[v].artist}）</option>`).join("");
  $("cTitle").textContent = `${BY[k].name}　兩版比較`; $("cA").innerHTML = opt(S.ver); $("cB").innerHTML = opt(vs.find(v => v !== S.ver));
  const upd = () => { const A = $("cA").value, B = $("cB").value, both = [], onlyA = [], onlyB = [];
    for (const [X, v] of [["A", A], ["B", B]]) { $("cImg" + X).src = img(k, v); $("cCap" + X).textContent = c.prints[v].d; const w = $("cWrap" + X); w.querySelectorAll(".hs").forEach(n => n.remove());
      for (const n of Object.keys(c.prints[v].hs)) { const xy = c.prints[v].hs[n], b = document.createElement("span"); b.className = "hs"; b.textContent = n; b.title = c.elems[n][0]; b.style.left = xy[0] + "%"; b.style.top = xy[1] + "%"; w.appendChild(b); } }
    for (const n of Object.keys(c.elems)) { const a = c.prints[A].hs[n], b = c.prints[B].hs[n]; if (a && b) both.push(n); else if (a) onlyA.push(n); else if (b) onlyB.push(n); }
    const li = a => a.length ? a.map(n => `<i>${n}</i>${c.elems[n][0]}`).join("") : "　沒有";
    $("cShared").innerHTML = `<b>兩版都有</b>${li(both)}　　<b>只有左邊</b>${li(onlyA)}　　<b>只有右邊</b>${li(onlyB)}`; fitCmp(); };
  $("cA").onchange = $("cB").onchange = upd; $("cmp").classList.add("on"); upd();
}
$("btnCmp").onclick = openCmp; $("cX").onclick = () => $("cmp").classList.remove("on");

// ── 主題比較：跨宿場、跨版本，同一類東西怎麼畫
const REG = [[0, 10, "江戶～箱根"], [11, 21, "三島～岡部"], [22, 32, "藤枝～白須賀"], [33, 43, "二川～宮"], [44, 54, "桑名～京都"]];
const SKEYS = ["nihonbashi", "shinagawa", "kawasaki", "kanagawa", "hodogaya", "totsuka", "fujisawa", "hiratsuka", "oiso", "odawara", "hakone", "mishima", "numazu", "hara", "yoshiwara", "kanbara", "yui", "okitsu", "ejiri", "fuchu", "mariko", "okabe", "fujieda", "shimada", "kanaya", "nissaka", "kakegawa", "fukuroi", "mitsuke", "hamamatsu", "maisaka", "arai", "shirasuka", "futagawa", "yoshida", "goyu", "akasaka", "fujikawa", "okazaki", "chiryu", "narumi", "miya", "kuwana", "yokkaichi", "ishiyakushi", "shono", "kameyama", "seki", "sakanoshita", "tsuchiyama", "minakuchi", "ishibe", "kusatsu", "otsu", "kyoto"];
const regOf = k => { const i = SKEYS.indexOf(k); return REG.findIndex(r => i >= r[0] && i <= r[1]); };
function drawThemes() {
  const T = C.themes, th = T.themes.find(t => t.id === S.th), tx = T.text[th.id] || { sections: [], pairs: [], sum: th.desc, depth: "統計" };
  const grp = { fuji: "景", mountain: "景", sea: "景", river: "景", tree: "景", flower: "景", weather: "景", land: "景", bridge: "物", boat: "物", cross: "物", carry: "物", horse: "物", shop: "物", house: "物", castle: "物", shrine: "物", marker: "物", traveler: "人", local: "人", figure: "人" }, gn = { 景: "景物", 物: "建物與器物", 人: "人物" };
  let h = ""; for (const g of ["景", "物", "人"]) { h += `<div class="grp">${gn[g]}</div>`; for (const t of T.themes.filter(t => grp[t.id] === g)) h += `<button data-t="${t.id}" class="${t.id === S.th ? "on" : ""}">${t.name}<small>${t.n}</small></button>`; }
  $("thList").innerHTML = h; $("thList").querySelectorAll("button").forEach(b => b.onclick = () => { S.ths = "all"; S.thr = "all"; go("#/themes/" + b.dataset.t); $("thMain").scrollTop = 0; });
  $("thName").textContent = th.name; $("thBadge").textContent = tx.depth === "細看" ? "已逐張比對" : "統計為主"; $("thBadge").className = "badge" + (tx.depth === "細看" ? "" : " s"); $("thSum").textContent = tx.sum || th.desc;
  // 統計：各系列比例、各段路處數
  const order = ["hoeido", "gyosho", "reisho", "kyoka", "tate", "tsui", "sohitsu", "hokusai"], ser = order.filter(v => T.prints[v]);
  const bars = ser.map(v => { const p = Math.round(100 * (th.perSeries[v] || 0) / T.prints[v]); return `<div class="bar"><b style="font-weight:400">${SE[v].short}</b><div><i style="width:${p}%"></i></div><span>${p}%</span></div>`; }).join("");
  const rc = REG.map(() => 0); th.occ.forEach(o => rc[regOf(o[0])]++); const mx = Math.max(1, ...rc);
  const regs = REG.map((r, i) => `<div class="bar"><b style="font-weight:400">${r[2]}</b><div><i style="width:${100 * rc[i] / mx}%"></i></div><span>${rc[i]}</span></div>`).join("");
  $("thStat").innerHTML = `<div><h4>各系列有這個主題的畫（佔該系列全部的比例）</h4>${bars}</div><div><h4>各段路上標到的處數</h4>${regs}<p style="font-size:12px;color:var(--sub);margin:8px 0 0">標號是人工看圖定的，只代表這裡收的 ${Object.values(T.prints).reduce((a, b) => a + b, 0)} 張畫。</p></div>`;
  $("thText").innerHTML = tx.sections.map(s => `<section><h4>${s[0]}</h4><p>${s[1]}</p></section>`).join("");
  const cell = (o, big) => `<button class="tc" data-k="${o[0]}" data-v="${o[1]}" data-n="${o[2]}" title="${BY[o[0]].name}　${SE[o[1]].name}"><img loading="lazy" src="themes_crops/${th.id}/${o[0]}_${o[1]}_${o[2]}.jpg" alt=""><b>${short(BY[o[0]])}　${SE[o[1]].short}</b>${big ? `<span>${big}</span>` : `<span>${o[5]}</span>`}</button>`;
  const pairs = (tx.pairs || []).map(p => { const o = th.occ.find(x => x[0] === p[0] && x[1] === p[1]); return o ? cell(o, p[2]) : ""; }).join("");
  $("thPairsH").style.display = $("thPairs").style.display = pairs ? "" : "none"; $("thPairs").innerHTML = pairs;
  const dh = tx.dh; $("thDh").innerHTML = dh ? `<h3>${dh.title}</h3><p class="dhintro">${dh.intro}</p>` + dh.items.map(it => `<section class="dh"><div><h4>${it[0]}</h4><p>${it[1]}</p></div>${it[2] ? `<a href="fuji_dh/${it[2]}" target="_blank" rel="noopener"><img loading="lazy" src="fuji_dh/${it[2]}" alt="${it[0]}"></a>` : ""}</section>`).join("") + `<p class="dhlim">${dh.limits}</p>` : "";
  const vs = ["all"].concat(ser), regsB = ["all"].concat(REG.map((_, i) => i));
  $("thFilt").innerHTML = vs.map(v => `<button data-v="${v}" class="${S.ths === v ? "on" : ""}">${v === "all" ? "全部系列" : SE[v].short}</button>`).join("");
  $("thReg").innerHTML = regsB.map(r => `<button data-r="${r}" class="${String(S.thr) === String(r) ? "on" : ""}">${r === "all" ? "全線" : REG[r][2]}</button>`).join("");
  $("thFilt").querySelectorAll("button").forEach(b => b.onclick = () => { S.ths = b.dataset.v; drawThemes(); }); $("thReg").querySelectorAll("button").forEach(b => b.onclick = () => { S.thr = b.dataset.r; drawThemes(); });
  const L = th.occ.filter(o => (S.ths === "all" || o[1] === S.ths || (S.ths === "hoeido" && o[1] === "hoeido_b")) && (S.thr === "all" || regOf(o[0]) === +S.thr));
  $("thCount").textContent = `${L.length} 處　點任一張，回到那一幅畫`; $("thGrid").innerHTML = L.map(o => cell(o)).join("");
  $("themes").querySelectorAll("button.tc").forEach(b => b.onclick = () => { go(`#/s/${b.dataset.k}/${b.dataset.v}`); setTimeout(() => pick(b.dataset.n, true), 900); });
}
// ── 主題導覽
function drawTour() {
  const t = C.tours.find(x => x.id === S.tour), sl = t.slides[S.slide], s = BY[sl.st];
  $("tTitle").textContent = t.title; $("tN").textContent = `${S.slide + 1} ／ ${t.slides.length}`; const im = $("tImg"); im.style.opacity = 0; im.onload = () => im.style.opacity = 1; im.src = img(sl.st, sl.se); im.alt = `${s.name}　${SE[sl.se].name}`;
  $("tDots").innerHTML = t.slides.map((_, i) => `<i class="${i === S.slide ? "on" : ""}"></i>`).join("");
  $("tTxt").innerHTML = `${sl.cap}<small>${s.name}　${SE[sl.se].name}　${SE[sl.se].artist}　${SE[sl.se].year}</small>`;
  $("tPrev").disabled = S.slide === 0; $("tNext").textContent = S.slide === t.slides.length - 1 ? "回道中圖" : "下一張";
  $("tPrev").onclick = () => go(`#/t/${t.id}/${S.slide - 1}`); $("tNext").onclick = () => go(S.slide === t.slides.length - 1 ? "#/" : `#/t/${t.id}/${S.slide + 1}`); $("tGo").onclick = () => go(`#/s/${sl.st}/${sl.se}`);
}
// ── 圖錄
function drawGallery() {
  const all = []; for (const s of PILOT) for (const v of vers(s.key)) all.push([s, v]);
  $("gSub").textContent = `${all.length} 張。點任何一張，直接去那一宿看那個版本。`;
  $("gFilt").innerHTML = [["all", "全部"]].concat(ORDER.filter(v => all.some(a => a[1] === v) && v !== "hoeido_b").map(v => [v, SE[v].short])).map(([v, t]) => `<button data-v="${v}" class="${S.gf === v ? "on" : ""}">${t}</button>`).join("");
  $("gFilt").querySelectorAll("button").forEach(b => b.onclick = () => { S.gf = b.dataset.v; drawGallery(); });
  $("gGrid").innerHTML = all.filter(a => S.gf === "all" || a[1] === S.gf || (S.gf === "hoeido" && a[1] === "hoeido_b")).map(([s, v]) => `<button data-k="${s.key}" data-v="${v}"><img loading="lazy" src="${img(s.key, v, 1)}" alt=""><span>${short(s)}<br>${SE[v].short}</span></button>`).join("");
  $("gGrid").querySelectorAll("button").forEach(b => b.onclick = () => go(`#/s/${b.dataset.k}/${b.dataset.v}`));
}
// ── 說明與出處
function drawInfo() {
  $("iBody").innerHTML = C.info.map(x => `<section><h3>${x.h}</h3>${x.b}</section>`).join("") + `<section><h3>各系列</h3>${ORDER.map(v => `<p><b>${SE[v].name}</b>　${SE[v].artist}　${SE[v].year}<br>${SE[v].note}</p>`).join("")}</section><section><h3>圖檔出處</h3><p>全部取自 Wikimedia Commons，授權為公有領域（少數標示 CC0）。每張圖的原始頁面：</p><table><tr><th>宿</th><th>版本</th><th>出處</th></tr>` +
    D.credits.map(r => `<tr><td>${short(BY[r[1]])}</td><td>${SE[r[2]].short}</td><td><a href="${r[3]}" target="_blank" rel="noopener">${r[4]}</a></td></tr>`).join("") + `</table></section>`;
}
// ── 物件比較：同一個元素在各版本的放大圖
function openElemCmp(n) {
  const k = S.st, c = C.stations[k], vs = vers(k), W = 260;
  $("eTitle").textContent = `${BY[k].name}　${n}　${c.elems[n][0]}：各版本怎麼畫`; $("eNote").textContent = c.elems[n][1] + "　點任一張，回到那個版本。" + (vs.filter(v => !c.prints[v].hs[n]).length ? "　沒有畫這個元素的版本：" + vs.filter(v => !c.prints[v].hs[n]).map(v => SE[v].short).join("、") + "。" : "");
  const has = vs.filter(v => c.prints[v].hs[n]), miss = vs.filter(v => !c.prints[v].hs[n]);
  $("eGrid").innerHTML = has.map(v => { const xy = c.prints[v].hs[n], se = SE[v];
    return `<button class="ecard" data-v="${v}"><div class="crop" data-v="${v}" data-x="${xy[0]}" data-y="${xy[1]}"></div><b>${se.short}</b><span>${se.artist}　${se.year}</span></button>`; }).join("");
  $("eGrid").querySelectorAll("button.ecard").forEach(b => b.onclick = () => { $("ecmp").classList.remove("on"); go(`#/s/${k}/${b.dataset.v}`); setTimeout(() => pick(n, true), 700); });
  const n_ = has.length || 1, W_ = innerWidth / innerHeight, cols = narrow() ? 2 : Math.min(n_, Math.max(2, Math.ceil(Math.sqrt(n_ * W_ / 1.8))));
  $("eGrid").style.setProperty("--ec", cols); $("eGrid").style.setProperty("--er", Math.ceil(n_ / cols));
  $("ecmp").classList.add("on"); hideLoupe(); requestAnimationFrame(() => fitCrops(k));
}
function fitCrops(k) { // 每個格子依自己的長寬比取同樣比例尺的區域，不變形
  $("eGrid").querySelectorAll(".crop[data-x]").forEach(el => { const z = D.sizes[k + "_" + el.dataset.v], bw = el.clientWidth, bh = el.clientHeight; if (!bw || !bh) return;
    const wh = Math.min(z[0], z[1]) * .3, ww = wh * bw / bh, sc = bh / wh, cx = Math.max(0, Math.min(z[0] - ww, z[0] * el.dataset.x / 100 - ww / 2)), cy = Math.max(0, Math.min(z[1] - wh, z[1] * el.dataset.y / 100 - wh / 2));
    el.style.backgroundImage = `url(${img(k, el.dataset.v)})`; el.style.backgroundSize = `${z[0] * sc}px ${z[1] * sc}px`; el.style.backgroundPosition = `${-cx * sc}px ${-cy * sc}px`; });
}
addEventListener("resize", () => { if ($("ecmp").classList.contains("on")) fitCrops(S.st); });
$("eX").onclick = () => $("ecmp").classList.remove("on");

// ── 手機情境一：我在宿場現場（位置只在手機上計算）
const hav = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
let HMAP = null;
function drawHere() {
  const show = (lat, lon) => {
    const near = ST.map(s => [s, hav(lat, lon, s.lat, s.lon)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    $("hSub").textContent = near[0][1] < 3 ? `你就在${short(near[0][0])}附近。` : `離你最近的是${short(near[0][0])}，大約 ${near[0][1].toFixed(1)} 公里。`;
    $("hList").innerHTML = near.map(([s, d]) => s.key ? `<button data-k="${s.key}"><img src="${img(s.key, "hoeido", 1)}" alt=""><span><b>${noLabel(s)}　${s.name}</b>${d.toFixed(1)} 公里　${vers(s.key).length} 個版本的畫</span></button>` : `<button class="nodata" disabled><span><b>${noLabel(s)}　${s.name}</b>${d.toFixed(1)} 公里　內容製作中</span></button>`).join("");
    $("hList").querySelectorAll("button[data-k]").forEach(b => b.onclick = () => { S.mm = "site"; go("#/s/" + b.dataset.k); });
    if (window.L) { if (!HMAP) { HMAP = L.map($("hMap")); L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "地理院タイル" }).addTo(HMAP); }
      HMAP.eachLayer(l => { if (l instanceof L.CircleMarker || l instanceof L.Marker) l.remove(); }); L.circleMarker([lat, lon], { radius: 8, color: "#2f5d86", fillOpacity: .7 }).addTo(HMAP).bindTooltip("你在這裡", { permanent: true });
      near.forEach(([s]) => L.marker([s.lat, s.lon]).addTo(HMAP).bindTooltip(short(s))); HMAP.fitBounds([[lat, lon], [near[0][0].lat, near[0][0].lon]], { padding: [40, 40], maxZoom: 15 }); setTimeout(() => HMAP.invalidateSize(), 80); }
  };
  if (!window.L) { nowMap(BY.nihonbashi, C.stations.nihonbashi.now); setTimeout(() => window.L && S.scr === "here" && drawHere(), 1200); }
  if (!navigator.geolocation) { $("hSub").textContent = "這支手機無法定位。可以從最下方的宿場札直接選。"; return; }
  navigator.geolocation.getCurrentPosition(p => show(p.coords.latitude, p.coords.longitude), () => { $("hSub").textContent = "沒有取得位置（可能沒有允許定位）。可以從最下方的宿場札直接選。"; $("hList").innerHTML = ""; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}

// ── 手機情境二：我在博物館看一幅畫
function drawMuseum() {
  const all = []; for (const s of PILOT) for (const v of vers(s.key)) all.push([s, v]);
  const fs = ["all"].concat(ORDER.filter(v => v !== "hoeido_b" && all.some(a => a[1] === v)));
  $("mFilt").innerHTML = fs.map(v => `<button data-v="${v}" class="${S.mf === v ? "on" : ""}">${v === "all" ? "全部" : SE[v].short + "（" + ({ tsui: "國芳・廣重・國貞", sohitsu: "國貞＋廣重", hokusai: "北齋" }[v] || "廣重") + "）"}</button>`).join("");
  $("mFilt").querySelectorAll("button").forEach(b => b.onclick = () => { S.mf = b.dataset.v; drawMuseum(); });
  const q = ($("mQ").value || "").trim().toLowerCase();
  const hit = ([s, v]) => (S.mf === "all" || v === S.mf || (S.mf === "hoeido" && v === "hoeido_b")) && (!q || s.name.includes(q) || s.yomi.includes(q) || s.en.toLowerCase().includes(q) || String(s.i) === q);
  const list = all.filter(hit);
  $("mGrid").innerHTML = list.length ? list.map(([s, v]) => `<button data-k="${s.key}" data-v="${v}"><img loading="lazy" src="${img(s.key, v, 1)}" alt=""><span>${noLabel(s)}　${short(s)}<br>${SE[v].short}</span></button>`).join("") : `<p class="sub">找不到。這一版只做了部分宿場，其餘製作中。</p>`;
  $("mGrid").querySelectorAll("button").forEach(b => b.onclick = () => { S.mm = "art"; go(`#/s/${b.dataset.k}/${b.dataset.v}`); });
}
$("mQ").oninput = () => drawMuseum();
document.querySelectorAll("#mstart button").forEach(b => b.onclick = () => go(b.dataset.go));

route(); window.READY = true; window.APP = { S, go, vers, pick, keys: PILOT.map(s => s.key) };
