"use strict";
// 東海道五十三次 互動光碟。資料在 data.js（window.DATA）：stations、base、content、sizes、credits
const D = window.DATA, C = D.content, $ = id => document.getElementById(id), el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const ST = D.stations, BY = Object.fromEntries(ST.filter(s => s.key).map(s => [s.key, s])), PILOT = ST.filter(s => s.key), SE = C.series, ORDER = ["hoeido", "hoeido_b", "gyosho", "reisho", "kyoka", "tate", "tsui", "sohitsu", "hokusai"];
const vers = k => ORDER.filter(s => D.sizes[k + "_" + s]), img = (k, s, t) => `img/${t ? "t/" : ""}${k}_${s}.jpg`;
let S = { scr: "map", mode: "trip", st: null, ver: "hoeido", tab: 0, hs: true, loupe: false, tour: null, slide: 0, gf: "all" }, seen = {};
try { seen = JSON.parse(localStorage.getItem("tokaido53_seen") || "{}"); } catch (e) {}
const saveSeen = () => { try { localStorage.setItem("tokaido53_seen", JSON.stringify(seen)); } catch (e) {} };
const noLabel = s => s.i === 0 ? "起點" : s.i === 54 ? "終點" : `第 ${s.i} 宿`;

// ── 舞台縮放：桌機固定 1280×800 等比縮放；窄螢幕改直式排列
function fit() { const m = innerWidth < 900; document.body.classList.toggle("m", m); const st = $("stage"); if (m) { st.style.transform = ""; return; } const k = Math.min(innerWidth / 1296, innerHeight / 816); st.style.transform = `scale(${k}) translate(-50%,-50%)`; }
addEventListener("resize", fit);

// ── 路由
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() { const p = location.hash.replace(/^#\/?/, "").split("/"); $("cmp").classList.remove("on");
  if (p[0] === "s" && BY[p[1]]) { S.scr = "st"; S.st = p[1]; S.ver = vers(S.st).includes(p[2]) ? p[2] : "hoeido"; seen[S.st] = 1; saveSeen(); }
  else if (p[0] === "t" && C.tours.find(t => t.id === p[1])) { S.scr = "tour"; S.tour = p[1]; S.slide = Math.max(0, Math.min(+p[2] || 0, C.tours.find(t => t.id === p[1]).slides.length - 1)); }
  else if (["gallery", "diary", "info"].includes(p[0])) S.scr = p[0]; else { S.scr = "map"; if (p[0] === "art") S.mode = "art"; else if (p[0] === "trip") S.mode = "trip"; }
  render(); }
addEventListener("hashchange", route);

// ── 道中圖
const LON0 = 135.45, LAT1 = 35.95, KX = 306 * Math.cos(35 * Math.PI / 180), KY = 306, px = (lon, lat) => [(lon - LON0) * KX + 30, (LAT1 - lat) * KY + 6];
function drawMap() {
  const path = r => "M" + r.map(p => px(p[0], p[1]).map(v => v.toFixed(1)).join(",")).join("L") + "Z";
  let h = `<defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc3d8"/><stop offset=".55" stop-color="#3f7cac"/><stop offset="1" stop-color="#1f4e79"/></linearGradient></defs><rect class="sea" x="0" y="0" width="1280" height="470"/>`;
  h += D.base.land.map(r => `<path class="land" d="${path(r)}"/>`).join("") + D.base.lakes.map(r => `<path class="lake" d="${path(r)}"/>`).join("");
  const f = px(138.7274, 35.3606); h += `<path class="fuji" d="M${f[0] - 22},${f[1] + 12} L${f[0] - 5},${f[1] - 12} L${f[0] + 5},${f[1] - 12} L${f[0] + 22},${f[1] + 12}Z"/><text class="geo" x="${f[0] - 18}" y="${f[1] + 27}">富士山</text>`;
  for (const [t, lo, la] of [["琵琶湖", 136.02, 35.33], ["伊勢灣", 136.72, 34.72], ["駿河灣", 138.58, 34.82], ["相模灣", 139.42, 35.1], ["遠州灘", 137.75, 34.52], ["太平洋", 139.2, 34.62]]) { const q = px(lo, la); h += `<text class="geo" x="${q[0]}" y="${q[1]}">${t}</text>`; }
  h += `<path class="road" d="M${ST.map(s => px(s.lon, s.lat).map(v => v.toFixed(1)).join(",")).join("L")}"/>`;
  for (const s of ST) if (!s.key) { const q = px(s.lon, s.lat); h += `<circle class="dot" cx="${q[0]}" cy="${q[1]}" r="4.2" data-tip="${noLabel(s)}　${s.name}（${s.yomi}）　製作中"/>`; }
  const UP = { nihonbashi: 1, hakone: 1, hara: 0, kanbara: 1, yui: 0, mariko: 1, shimada: 0, goyu: 1, shono: 1, kyoto: 1 };
  for (const s of PILOT) { const q = px(s.lon, s.lat), up = UP[s.key], n = s.name.replace("京・三条大橋", "京").length, w = 24, hh = n * 17 + 8, by = up ? q[1] - 26 - hh : q[1] + 26, bx = q[0] - w / 2;
    h += `<g class="pin${seen[s.key] ? " seen" : ""}" tabindex="0" role="link" aria-label="${s.name}" data-k="${s.key}" data-tip="${noLabel(s)}　${s.name}（${s.yomi}）"><line x1="${q[0]}" y1="${q[1]}" x2="${q[0]}" y2="${up ? by + hh : by}"/><rect x="${bx}" y="${by}" width="${w}" height="${hh}" rx="3"/>` +
      [...s.name.replace("京・三条大橋", "京")].map((ch, i) => `<text x="${q[0]}" y="${by + 19 + i * 17}" text-anchor="middle">${ch}</text>`).join("") + `<circle cx="${q[0]}" cy="${q[1]}" r="9.5"/></g>`; }
  const R = $("route"); R.innerHTML = h;
  R.querySelectorAll(".pin").forEach(g => { g.onclick = () => go("#/s/" + g.dataset.k); g.onkeydown = e => { if (e.key === "Enter") g.onclick(); }; });
  R.querySelectorAll("[data-tip]").forEach(n => { n.onmousemove = e => { const t = $("tip"), b = $("stage").getBoundingClientRect(), k = b.width / $("stage").offsetWidth; t.textContent = n.dataset.tip; t.style.display = "block"; t.style.left = ((e.clientX - b.left) / k + 14) + "px"; t.style.top = ((e.clientY - b.top) / k - 30) + "px"; }; n.onmouseleave = () => $("tip").style.display = "none"; });
  $("strip").innerHTML = PILOT.map(s => `<button data-k="${s.key}"><img src="${img(s.key, "hoeido", 1)}" alt=""><b>${s.name.replace("・三条大橋", "")}</b><span>${C.stations[s.key].sub}</span></button>`).join("");
  $("strip").querySelectorAll("button").forEach(b => b.onclick = () => go("#/s/" + b.dataset.k));
  $("tours").innerHTML = C.tours.map(t => `<button data-t="${t.id}"><b>${t.title}</b><span>${t.intro}</span><i>${t.slides.length} 張圖</i></button>`).join("");
  $("tours").querySelectorAll("button").forEach(b => b.onclick = () => go("#/t/" + b.dataset.t + "/0"));
}

// ── 宿場畫面
function drawStation() {
  const k = S.st, s = BY[k], c = C.stations[k], vs = vers(k), se = SE[S.ver], idx = PILOT.indexOf(s);
  $("stNo").textContent = noLabel(s); $("stName").textContent = s.name; $("stYomi").textContent = `${s.yomi}　${s.en}`; $("stLead").textContent = c.lead;
  $("prev").disabled = idx === 0; $("next").disabled = idx === PILOT.length - 1; $("prev").onclick = () => go("#/s/" + PILOT[idx - 1].key); $("next").onclick = () => go("#/s/" + PILOT[idx + 1].key);
  const im = $("print"); im.style.opacity = 0; im.onload = () => { im.style.opacity = 1; placeHs(); }; im.src = img(k, S.ver); im.alt = `${s.name}　${se.name}`;
  $("vTitle").textContent = se.name; $("vMeta").textContent = `${se.artist}　${se.year}`; $("vNote").textContent = (c.vers && c.vers[S.ver]) || se.note;
  $("bub").style.display = "none"; $("btnHs").classList.toggle("on", S.hs); $("btnHs").textContent = S.hs ? "隱藏看點" : "顯示看點"; $("btnHs").style.visibility = S.ver === "hoeido" && c.hot.length ? "visible" : "hidden"; $("btnLoupe").classList.toggle("on", S.loupe);
  document.querySelectorAll("#side .tabs button").forEach((b, i) => { b.classList.toggle("on", i === S.tab); b.onclick = () => { S.tab = i; drawStation(); }; }); document.querySelectorAll("#side .pane").forEach((p, i) => p.classList.toggle("on", i === S.tab));
  $("p0").innerHTML = c.body.map(p => `<p>${p}</p>`).join("") + (c.hot.length ? `<h3>畫裡的看點</h3>` + c.hot.map((h, i) => `<p><b style="color:var(--shu)">${i + 1}</b>　<b>${h.t}</b>：${h.d}</p>`).join("") : "");
  $("p1").innerHTML = `<p class="note" style="font-size:13px;color:var(--sub)">同一個地方，${vs.length} 個版本。點一張換上去看。</p><button class="cmpbtn" id="openCmp">把兩個版本疊起來比</button>` + vs.map(v => `<button class="ver${v === S.ver ? " on" : ""}" data-v="${v}"><img src="${img(k, v, 1)}" alt=""><span><b>${SE[v].name}</b><span>${SE[v].artist}　${SE[v].year}</span></span></button>`).join("");
  $("p1").querySelectorAll(".ver").forEach(b => b.onclick = () => go(`#/s/${k}/${b.dataset.v}`)); $("openCmp").onclick = () => openCmp(S.ver, vs.find(v => v !== S.ver));
  const n = c.now, sure = { a: "確定", b: "通說", c: "存疑" };
  $("p2").innerHTML = `<div id="now"></div><dl class="facts"><dt>現在是</dt><dd>${n.place}</dd><dt>怎麼去</dt><dd>${n.access}</dd><dt>離日本橋</dt><dd>${s.i === 0 ? "這裡就是起點" : `各宿之間直線相加約 ${Math.round(s.km)} 公里（實際的路更長）`}</dd><dt>畫的是哪裡</dt><dd>${n.spot}<span class="sure ${n.sure}">${sure[n.sure]}</span></dd><dt>現在去看</dt><dd>${n.today}</dd></dl>` +
    `<div class="links"><a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noopener">在 Google 地圖打開</a><a href="https://maps.gsi.go.jp/#15/${s.lat}/${s.lon}/" target="_blank" rel="noopener">地理院地圖</a></div><p style="font-size:12px;color:var(--sub);margin-top:6px">圖釘標的是宿場（本陣一帶）的位置${s.approx ? "，這一宿的座標兩個來源差距較大，只能當約略位置" : ""}。</p>`;
  if (S.tab === 2) nowMap(s, n);
}
function placeHs() { const k = S.st, c = C.stations[k], w = $("wrap"); w.querySelectorAll(".hs").forEach(n => n.remove()); if (S.ver !== "hoeido" || !S.hs) return;
  c.hot.forEach((h, i) => { const b = el(`<button class="hs" style="left:${h.x}%;top:${h.y}%" aria-label="看點 ${i + 1}：${h.t}">${i + 1}</button>`); b.onclick = e => { e.stopPropagation(); w.querySelectorAll(".hs").forEach(n => n.classList.remove("on")); b.classList.add("on"); const bb = $("bub"); bb.innerHTML = `<b>${i + 1}　${h.t}</b>${h.d}`; bb.style.display = "block"; }; w.appendChild(b); }); }
let LMAP = null, LMK = null;
function nowMap(s, n) { const box = $("now"); if (!window.L) { if (!document.getElementById("lfjs")) { const l = el(`<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">`); document.head.appendChild(l); const j = document.createElement("script"); j.id = "lfjs"; j.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; j.onload = () => { if (S.scr === "st" && S.tab === 2) nowMap(BY[S.st], C.stations[S.st].now); }; j.onerror = () => { box.innerHTML = `<p style="padding:12px;font-size:13px">地圖載不進來（需要連上網路）。可以用下面的連結打開地圖。</p>`; }; document.head.appendChild(j); } return; }
  if (LMAP) { LMAP.remove(); LMAP = null; } LMAP = L.map(box, { scrollWheelZoom: false }).setView([s.lat, s.lon], 13);
  L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>' }).addTo(LMAP);
  L.marker([s.lat, s.lon]).addTo(LMAP).bindPopup(`${s.name}宿`.replace("日本橋宿", "日本橋").replace("京・三条大橋宿", "三条大橋"));
  if (n.pt) L.circleMarker(n.pt.slice(0, 2), { radius: 8, color: "#c8432b", fillOpacity: .5 }).addTo(LMAP).bindTooltip(n.pt[2], { permanent: true, direction: "top" }), LMAP.fitBounds([[s.lat, s.lon], n.pt.slice(0, 2)], { padding: [40, 40], maxZoom: 14 });
  setTimeout(() => LMAP && LMAP.invalidateSize(), 60); }
$("btnHs").onclick = () => { S.hs = !S.hs; $("btnHs").classList.toggle("on", S.hs); $("btnHs").textContent = S.hs ? "隱藏看點" : "顯示看點"; $("bub").style.display = "none"; placeHs(); };
$("btnLoupe").onclick = () => { S.loupe = !S.loupe; $("btnLoupe").classList.toggle("on", S.loupe); if (!S.loupe) $("loupe").style.display = "none"; };
$("view").addEventListener("mousemove", e => { if (!S.loupe) return; const im = $("print"), r = im.getBoundingClientRect(), lp = $("loupe"), vb = $("view").getBoundingClientRect(), k = vb.width / $("view").offsetWidth, x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) { lp.style.display = "none"; return; } const Z = 2.4, w = im.offsetWidth * Z, h = im.offsetHeight * Z; lp.style.display = "block"; lp.style.left = ((e.clientX - vb.left) / k - 105 - 8) + "px"; lp.style.top = ((e.clientY - vb.top) / k - 105 - 8) + "px";
  lp.style.backgroundImage = `url(${im.src})`; lp.style.backgroundSize = `${w}px ${h}px`; lp.style.backgroundPosition = `${-(x * w - 105)}px ${-(y * h - 105)}px`; });
$("view").addEventListener("mouseleave", () => $("loupe").style.display = "none"); $("view").addEventListener("click", () => { $("bub").style.display = "none"; $("wrap").querySelectorAll(".hs").forEach(n => n.classList.remove("on")); });

// ── 版本對照：兩張疊在一起，拖中間的線
function openCmp(a, b) { const k = S.st, vs = vers(k), opt = v => vs.map(x => `<option value="${x}"${x === v ? " selected" : ""}>${SE[x].name}（${SE[x].artist}）</option>`).join("");
  $("cA").innerHTML = opt(a); $("cB").innerHTML = opt(b); const upd = () => { const A = $("cA").value, B = $("cB").value; $("cImgA").src = img(k, A); $("cImgB").src = img(k, B); $("cCapA").innerHTML = `<b>左：${SE[A].name}</b>　${SE[A].artist}　${SE[A].year}<br>${(C.stations[k].vers || {})[A] || SE[A].note}`; $("cCapB").innerHTML = `<b>右：${SE[B].name}</b>　${SE[B].artist}　${SE[B].year}<br>${(C.stations[k].vers || {})[B] || SE[B].note}`; };
  $("cA").onchange = $("cB").onchange = upd; upd(); const sl = v => { $("cImgB").style.clipPath = `inset(0 0 0 ${v}%)`; $("cBar").style.left = v + "%"; }; $("cRange").value = 50; sl(50); $("cRange").oninput = e => sl(e.target.value); $("cmp").classList.add("on"); }
$("cX").onclick = () => $("cmp").classList.remove("on");

// ── 主題導覽
function drawTour() { const t = C.tours.find(x => x.id === S.tour), sl = t.slides[S.slide], s = BY[sl.st];
  $("tTitle").textContent = t.title; $("tN").textContent = `${S.slide + 1} ／ ${t.slides.length}`; $("tImg").src = img(sl.st, sl.se); $("tImg").alt = `${s.name}　${SE[sl.se].name}`;
  $("tTxt").innerHTML = sl.cap + `<small>${s.name}　${SE[sl.se].name}　${SE[sl.se].artist}　${SE[sl.se].year}</small>`; $("tDots").innerHTML = t.slides.map((_, i) => `<i class="${i === S.slide ? "on" : ""}"></i>`).join("");
  $("tPrev").disabled = S.slide === 0; $("tPrev").onclick = () => go(`#/t/${t.id}/${S.slide - 1}`); $("tNext").textContent = S.slide === t.slides.length - 1 ? "回道中圖" : "下一張"; $("tNext").onclick = () => S.slide === t.slides.length - 1 ? go("#/art") : go(`#/t/${t.id}/${S.slide + 1}`); $("tGo").onclick = () => go(`#/s/${sl.st}/${sl.se}`); }

// ── 圖錄、旅日記、說明
function drawGallery() { const all = PILOT.flatMap(s => vers(s.key).map(v => [s, v])), f = S.gf, list = all.filter(([s, v]) => f === "all" || v === f || (f === "hoeido" && v === "hoeido_b"));
  $("gFilt").innerHTML = [["all", "全部"], ...ORDER.filter(v => v !== "hoeido_b").map(v => [v, SE[v].short])].map(([v, n]) => `<button class="${v === f ? "on" : ""}" data-v="${v}">${n}</button>`).join(""); $("gFilt").querySelectorAll("button").forEach(b => b.onclick = () => { S.gf = b.dataset.v; drawGallery(); });
  $("gSub").textContent = `${list.length} 張。點任何一張，直接去那一宿看那個版本。`; $("gGrid").innerHTML = list.map(([s, v]) => `<button data-k="${s.key}" data-v="${v}"><img loading="lazy" src="${img(s.key, v, 1)}" alt=""><span>${s.name.replace("・三条大橋", "")}<br>${SE[v].short}</span></button>`).join("");
  $("gGrid").querySelectorAll("button").forEach(b => b.onclick = () => go(`#/s/${b.dataset.k}/${b.dataset.v}`)); }
function drawDiary() { const n = PILOT.filter(s => seen[s.key]).length; $("dSub").textContent = n === 0 ? "還沒出發。點任何一宿就上路。" : n === PILOT.length ? "十宿都走過了。從日本橋到三条大橋，當年的人要走大約兩個星期。" : `走過 ${n} 宿，還有 ${PILOT.length - n} 宿沒去。`;
  $("dGrid").innerHTML = PILOT.map(s => `<button class="${seen[s.key] ? "seen" : ""}" data-k="${s.key}">${seen[s.key] ? `<i class="seal">済</i>` : ""}<b>${s.name.replace("・三条大橋", "")}</b><span>${noLabel(s)}<br>${C.stations[s.key].sub}</span></button>`).join(""); $("dGrid").querySelectorAll("button").forEach(b => b.onclick = () => go("#/s/" + b.dataset.k)); }
function drawInfo() { $("iBody").innerHTML = C.info.map(x => `<section><h3>${x.h}</h3>${x.b}</section>`).join("") + `<section><h3>圖檔出處</h3><p>全部取自 Wikimedia Commons，授權為公有領域。每張圖的原始頁面：</p><table><tr><th>宿</th><th>版本</th><th>出處</th></tr>` +
  D.credits.map(r => `<tr><td>${BY[r[1]].name.replace("・三条大橋", "")}</td><td>${SE[r[2]].short}</td><td><a href="${r[3]}" target="_blank" rel="noopener">${r[4]}</a></td></tr>`).join("") + `</table></section>`; }

// ── 畫面切換
function render() { document.querySelectorAll(".scr").forEach(n => n.classList.toggle("on", n.id === S.scr)); $("map").classList.toggle("art", S.mode === "art");
  document.querySelectorAll("#bar [data-go]").forEach(b => b.classList.toggle("on", b.dataset.go === S.scr)); $("mTrip").classList.toggle("on", S.mode === "trip"); $("mArt").classList.toggle("on", S.mode === "art");
  $("where").textContent = S.scr === "st" ? `${BY[S.st].name}　${SE[S.ver].short}` : S.scr === "tour" ? C.tours.find(t => t.id === S.tour).title : "";
  $("mapLead").textContent = S.mode === "trip" ? C.leadTrip : C.leadArt;
  if (S.scr === "map") drawMap(); else if (S.scr === "st") drawStation(); else if (S.scr === "tour") drawTour(); else if (S.scr === "gallery") drawGallery(); else if (S.scr === "diary") drawDiary(); else if (S.scr === "info") drawInfo();
  if (document.body.classList.contains("m")) scrollTo(0, 0); }
document.querySelectorAll("#bar [data-go]").forEach(b => b.onclick = () => go(b.dataset.go === "map" ? (S.mode === "art" ? "#/art" : "#/trip") : "#/" + b.dataset.go));
$("mTrip").onclick = () => { S.mode = "trip"; go("#/trip"); }; $("mArt").onclick = () => { S.mode = "art"; go("#/art"); };
addEventListener("keydown", e => { if (e.key === "Escape") { if ($("cmp").classList.contains("on")) $("cmp").classList.remove("on"); else if (S.scr !== "map") go(S.mode === "art" ? "#/art" : "#/trip"); }
  if (S.scr === "st" && !$("cmp").classList.contains("on") && !/INPUT|SELECT/.test(document.activeElement.tagName)) { const vs = vers(S.st), i = vs.indexOf(S.ver); if (e.key === "ArrowRight" && i < vs.length - 1) go(`#/s/${S.st}/${vs[i + 1]}`); if (e.key === "ArrowLeft" && i > 0) go(`#/s/${S.st}/${vs[i - 1]}`); }
  if (S.scr === "tour") { if (e.key === "ArrowRight") $("tNext").click(); if (e.key === "ArrowLeft" && S.slide > 0) $("tPrev").click(); } });
fit(); route(); window.READY = true; window.APP = { S, go, vers };
