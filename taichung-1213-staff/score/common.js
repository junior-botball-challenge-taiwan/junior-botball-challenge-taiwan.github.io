// JBC 台中站 1213 即時計分：共用畫面元件（即時成績、裁判頁、計分台共用）
window.JBC_UI = (function () {
  "use strict";
  const R = window.JBC_RULES, D = window.JBC_DATA;
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const hhmm = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const hhmmss = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  const f2 = (x) => (x == null || isNaN(x) ? "" : Number(x).toFixed(2));
  const SESS = { am: "上午", pm: "下午" };
  const KIND = { mys: "新秀／進階／高手", task: "啟蒙／探索", sumo: "遙控相撲", line: "循線競速" };
  const BOUT_OPTS = [["R", "紅勝", "r"], ["B", "藍勝", "b"], ["TR", "時間到・紅較輕", "r"], ["TB", "時間到・藍較輕", "b"], ["T0", "時間到・一樣重", "g"]];
  const BOUT_SHORT = { R: "紅", B: "藍", TR: "紅輕", TB: "藍輕", T0: "同重", XR: "紅(缺)", XB: "藍(缺)" };
  const bcls = (v) => ({ R: "r", TR: "r", XR: "r", B: "b", TB: "b", XB: "b" }[v] || "g");

  // ---------- 隊伍顯示 ----------
  const team = (id) => R.teamById(D, id);
  function teamHTML(id, o) {
    const t = team(id);
    if (!id) return '<span class="mute">（待產生）</span>';
    return '<b class="code">' + esc(id) + "</b> " + (t ? '<span class="tn">' + esc(t.name) + "</span>" + (o && o.unit ? " " + whoHTML(t) : "") : "");
  }
  // 12/8 理事長：隊名後面依序顯示 單位・教練・隊員（只放姓名）；人名不斷行、名字之間與長單位名可以換行（手機不撐破表格）
  function whoHTML(t) {
    const nm = (s) => '<span class="nm">' + esc(s) + "</span>";
    const list = (label, a) => (a.length ? '<span class="nm">' + label + " " + esc(a[0]) + "</span>" + a.slice(1).map((x) => "、" + nm(x)).join("") : "");
    const seg = [t.unit ? '<span class="u">' + esc(t.unit) + "</span>" : "", list("教練", String(t.coach || "").split("、").filter(Boolean)), list("隊員", t.members || [])].filter(Boolean);
    return '<small class="unit who">' + seg.join('<span class="sep">・</span>') + "</small>";
  }
  const teamText = (id) => { const t = team(id); return esc(id || "—") + (t ? " " + esc(t.name) : ""); };
  const groupsBy = (pred) => D.order.filter((gk) => pred(D.groups[gk]));
  const rankCell = (r) => (r.rank != null ? r.rank + (r.tie ? '<small class="mute">並列</small>' : "") : '<span class="mute">—</span>');

  // ====================== 顯示：排名表 ======================
  function mysTableHTML(st, gk, o) {
    o = o || {};
    const cfg = R.cfgOf(st), rk = R.mysRanking(D, st, gk);
    const aw = o.admin ? awardMap(st, gk) : {};
    return '<table class="tbl"><thead><tr><th>名次</th><th>隊伍</th><th>基礎題</th><th>神秘題有效成績（高→低）</th>' + (o.admin ? "<th>獎項</th>" : "") + "</tr></thead><tbody>" +
      rk.rows.map((r) => "<tr" + (o.me === r.id ? ' class="me"' : "") + (r.absent ? ' class="mute"' : "") + "><td class='rk'>" + rankCell(r) + "</td><td>" + teamHTML(r.id, { unit: o.unit }) +
        (r.absent ? ' <span class="tag">缺賽</span>' : "") + "</td><td>" + (r.basics >= 2 ? '<span class="tag ok">2/2 未來工程師</span>' : '<span class="tag">' + r.basics + "/2</span>") + "</td><td class='scores'>" +
        (r.scores.length ? r.scores.map((s, i) => (i === 0 ? "<b>" + s + "</b>" : s)).join("、") : '<span class="mute">—</span>') + (r.tries > r.scores.length ? ' <small class="mute">（另 ' + (r.tries - r.scores.length) + " 次 0 分）</small>" : "") + "</td>" +
        (o.admin ? "<td>" + (aw[r.id] || "") + "</td>" : "") + "</tr>").join("") + "</tbody></table>" +
      '<p class="note">滿分 ' + cfg.mmax + " 分。排名只看神秘題：先比最高分的次數，再比次高分的次數，逐級比；全部相同才並列，下一名順延。</p>";
  }
  function taskTableHTML(st, gk, o) {
    o = o || {};
    const n = D.groups[gk].tasks || 1, rows = R.taskTable(D, st, gk);
    const tc = (t) => (t.tries.length ? t.tries.map((x) => '<i class="chip ' + (x === "S" ? "ok" : "g") + '">' + (x === "S" ? "成功" : "失敗") + "</i>").join("") : '<span class="mute">—</span>');
    return '<table class="tbl"><thead><tr><th>隊伍</th>' + Array.from({ length: n }, (_, i) => "<th>第 " + (i + 1) + " 題</th>").join("") + "<th>證書</th></tr></thead><tbody>" +
      rows.map((r) => "<tr" + (o.me === r.id ? ' class="me"' : "") + "><td>" + teamHTML(r.id, { unit: o.unit }) + (r.absent ? ' <span class="tag">缺賽</span>' : "") + "</td>" + r.tasks.map((t) => "<td>" + tc(t) + "</td>").join("") +
        "<td>" + (r.absent ? "" : r.future ? '<span class="tag ok">未來工程師</span>' : r.started ? '<span class="tag">探索工程師</span>' : '<span class="mute">未挑戰</span>') + "</td></tr>").join("") +
      '</tbody></table><p class="note">每題 2 次機會，任一次成功就算完成；完成全部題目＝未來工程師，否則探索工程師。本組不排名。</p>';
  }
  function sumoStandingsHTML(st, gk, o) {
    o = o || {};
    const s = R.sumoStandings(D, st, gk);
    return '<table class="tbl"><thead><tr><th>名次</th><th>隊伍</th><th class="num">積分</th><th class="num">勝-和-敗</th><th class="num">已賽</th>' + (o.admin ? '<th class="num">重量</th>' : "") + "</tr></thead><tbody>" +
      s.rows.map((r) => "<tr" + (o.me === r.id ? ' class="me"' : "") + "><td class='rk'>" + r.rank + "</td><td>" + teamHTML(r.id, { unit: o.unit }) +
        (r.absent ? ' <span class="tag">缺賽</span>' : r.tie ? (o.admin ? ' <span class="tag warn">同分・待秤重</span>' : ' <span class="tag">並列</span>') : "") + "</td><td class='num'><b>" + r.pts + "</b></td><td class='num'>" + r.w + "-" + r.d + "-" + r.l +
        "</td><td class='num mute'>" + r.played + "/" + r.total + "</td>" + (o.admin ? "<td class='num'>" + (r.weight ? r.weight + " g" : "") + "</td>" : "") + "</tr>").join("") + "</tbody></table>" +
      '<p class="note">' + (!s.drawn ? "還沒輸入對戰隊伍" : s.done ? "預賽已完成" : "預賽進行中 " + s.played + " / " + s.total + " 場") + "。預賽每輪三回合全打，每贏一回合 1 分（時間到判重量輕者贏、同重平手 0 分），積分＝贏的回合總數；勝-和-敗＝每輪回合數比較。同分先比同分隊伍之間的對戰積分，再比重量（輕者在前）。前 4 名進決賽（三戰兩勝）。</p>";
  }
  function scheduleHTML(st, gk, o) {
    o = o || {};
    const ms = R.schedule(D, st, gk).filter((m) => !o.me || m[2] === o.me || m[3] === o.me);
    const drawn = R.drawDone(D, st, gk);
    const side = (id, lot) => (id ? teamText(id) : '<span class="mute">籤 ' + lot + "</span>");   // 固定對戰（fixedDraw）一律顯示隊伍
    const rounds = Array.from(new Set(ms.map((m) => m[0]))).sort((a, b) => a - b);
    const html = rounds.map((rd) => '<div class="rblock"><p class="rhead">第 ' + rd + " 輪</p>" + ms.filter((m) => m[0] === rd).map((m) => {
      const x = R.matchInfo(st, gk, m), p = R.tally(x.r);
      const win = x.out === "R" ? "R" : x.out === "B" ? "B" : "";
      return '<div class="mrow' + (x.done ? " done" : "") + '"><div class="mh"><span>' + m[1] + " 號台</span>" + (x.forfeit ? '<span class="tag">缺賽</span>' : x.done ? '<span class="tag ok">已完成</span>' : "") + "</div>" +
        '<div class="mt"><span class="tm r' + (win === "R" ? " win" : "") + '">' + side(m[2], m[4]) + '</span><b class="sc">' + (x.r.length ? p.red + " : " + p.blue : "vs") + '</b><span class="tm b' + (win === "B" ? " win" : "") + '">' + side(m[3], m[5]) + "</span></div></div>";
    }).join("") + "</div>").join("") || '<p class="mute">沒有對戰</p>';
    return (drawn ? "" : '<div class="banner">對戰當天抽籤：抽完籤才知道各籤號是哪一隊（下面先列籤號對戰）</div>') + html;
  }
  // 抽籤結果表（籤號 → 隊伍）
  function drawTableHTML(st, gk) {
    const lots = R.drawOf(st, gk, D), n = D.groups[gk].lots;
    return '<table class="tbl"><thead><tr><th class="rk">籤號</th><th>隊伍</th></tr></thead><tbody>' + Array.from({ length: n }, (_, i) => i + 1).map((k) =>
      "<tr><td class='rk'>" + k + "</td><td>" + (lots[String(k)] ? teamHTML(lots[String(k)], { unit: true }) : '<span class="mute">—</span>') + "</td></tr>").join("") + "</tbody></table>";
  }
  function finalsHTML(st, gk) {
    const F = R.finals(D, st, gk);
    const card = (slot) => {
      const x = F[slot];
      const side = (id, label, cls) => '<div class="fs ' + cls + (x.winner && x.winner === id ? " win" : "") + (x.loser && x.loser === id ? " lose" : "") + '">' + (id ? teamHTML(id) : '<span class="mute">' + esc(label) + "</span>") + "</div>";
      const chips = x.rounds.map((v) => '<i class="chip ' + bcls(v) + '">' + BOUT_SHORT[v] + "</i>").join("");
      return '<div class="final"><div class="fh"><b>' + R.FINAL_NAME[slot] + '</b><span class="mute small">' + x.arena + " 號台</span></div>" + side(x.red, x.labels[0], "red") +
        '<div class="frow"><span class="score">' + x.r + " : " + x.b + "</span>" + chips + (x.draw ? '<span class="tag warn">平手・加賽</span>' : "") + "</div>" + side(x.blue, x.labels[1], "blue") + "</div>";
    };
    return (F.cutTie ? '<div class="banner">預賽第 4、5 名同分還沒分出來（請秤重），決賽暫不配對</div>' : "") +
      '<div class="finals">' + card("SF1") + card("SF2") + card("F") + card("P3") + '</div><p class="note">三戰兩勝；準決賽勝方打冠亞軍戰、敗方打季殿軍戰（第 3、4 名）。</p>';
  }
  function sumoRankHTML(st, gk, o) {
    o = o || {};
    const rk = R.sumoRanking(D, st, gk), aw = o.admin ? awardMap(st, gk) : {};
    return '<table class="tbl"><thead><tr><th>總名次</th><th>隊伍</th><th>依據</th>' + (o.admin ? "<th>獎項</th>" : "") + "</tr></thead><tbody>" +
      (rk.done ? "" : '<tr><td class="rk">1–4</td><td colspan="' + (o.admin ? 3 : 2) + '" class="mute">決賽結束後產生</td></tr>') +
      rk.rows.map((r) => "<tr><td class='rk'>" + rankCell(r) + "</td><td>" + teamHTML(r.id, { unit: o.unit }) + "</td><td class='mute small'>" + r.src + "</td>" + (o.admin ? "<td>" + (aw[r.id] || "") + "</td>" : "") + "</tr>").join("") + "</tbody></table>";
  }
  function lineTry(e) {
    if (!e) return '<span class="mute">—</span>';
    if (e.done) return f2(e.final) + " 秒 <small class='mute'>差 " + f2(e.diffs[0]) + "</small>";
    return e.laps + " 圈 <small class='mute'>未完成</small>";
  }
  function lineTableHTML(st, gk, o) {
    o = o || {};
    const lr = R.lineRanking(D, st, gk), cfg = R.cfgOf(st), aw = o.admin ? awardMap(st, gk) : {};
    return '<table class="tbl"><thead><tr><th>名次</th><th>隊伍</th>' + Array.from({ length: cfg.lineTries }, (_, i) => "<th>第 " + (i + 1) + " 次</th>").join("") + (o.admin ? "<th>獎項</th>" : "") + "</tr></thead><tbody>" +
      lr.rows.map((r) => "<tr" + (o.me === r.id ? ' class="me"' : "") + "><td class='rk'>" + rankCell(r) + "</td><td>" + teamHTML(r.id, { unit: o.unit }) + (r.absent ? ' <span class="tag">缺賽</span>' : "") + "</td>" +
        r.tries.map((e) => "<td>" + lineTry(e) + "</td>").join("") + (o.admin ? "<td>" + (aw[r.id] || "") + "</td>" : "") + "</tr>").join("") + "</tbody></table>";
  }
  function lineTargetHTML(st, inner) {           // 公開頁只顯示計分台「公布」後存的 lineset；裁判／計分台（inner）直接看內定 3×20
    const set = inner ? R.lineSetOf(st) : (st.lineset || {}).payload;
    return set ? '<p class="target">' + set.laps + " 圈 × " + set.sec + " 秒 ＝ 目標 <b>" + f2(set.laps * set.sec) + "</b> 秒</p>" : '<p class="target mute">現場抽籤後公布圈數與每圈秒數</p>';
  }
  function awardMap(st, gk) {
    const m = {};
    R.groupAwards(D, st, gk).forEach((a) => { m[a.id] = (m[a.id] ? m[a.id] + "<br>" : "") + '<span class="tag ' + (a.kind === "edu" || a.kind === "rank" ? "ok" : a.kind === "win" ? "warn" : "") + '">' + esc((a.kind === "edu" ? "教育局 " : "聯盟 ") + a.title) + "</span>"; });
    return m;
  }
  // 一組的完整檢視（公開頁、計分台共用）
  function groupHTML(st, gk, o) {
    o = o || {};
    const g = D.groups[gk];
    const head = "<h2>" + esc(g.name) + ' <span class="mute small">' + SESS[g.session] + "・" + D.teams[gk].length + " 隊" + (g.noEdu ? "・只發聯盟獎狀" : "") + "</span></h2>";
    if (g.kind === "mys") return head + mysTableHTML(st, gk, o);
    if (g.kind === "task") return head + taskTableHTML(st, gk, o);
    if (g.kind === "line") return head + lineTargetHTML(st, o.admin) + lineTableHTML(st, gk, o) + '<p class="note">最終圈累計秒數最接近目標者勝，同差距再比次終圈…；沒跑完依完成圈數排在後面；150 秒上限。每隊取最好的一次。</p>';
    const sub = o.sub || "rank";
    return head + (sub === "rank" ? "<h3>總名次</h3>" + sumoRankHTML(st, gk, o) + "<h3>預賽積分</h3>" + sumoStandingsHTML(st, gk, o)
      : sub === "final" ? finalsHTML(st, gk) : sub === "draw" ? drawTableHTML(st, gk) : scheduleHTML(st, gk, o));
  }

  // ====================== 計時器（5 分鐘挑戰、30 秒相撲…）======================
  const TM = {};                      // key → 結束時間
  // 倒數和還沒送出的勾選存在手機裡，重新整理、分頁被關掉再開都不會不見（11/27 賽事主辦）
  const KEEP = "jbc1213-keep" + (/[?&]demo=1/.test(location.search) ? "-demo" : "");
  let keepLast = "";
  try { const k = JSON.parse(localStorage.getItem(KEEP) || "{}"); Object.assign(TM, k.tm || {}); keepLast = localStorage.getItem(KEEP) || ""; } catch (e) {}
  Object.keys(TM).forEach((k) => { if (!k.endsWith("#beeped") && TM[k] < Date.now() - 3600 * 1000) { delete TM[k]; delete TM[k + "#beeped"]; } });
  function keepSave() {
    try { const s = JSON.stringify({ tm: TM, my: MY }); if (s !== keepLast) { localStorage.setItem(KEEP, s); keepLast = s; } } catch (e) {}
  }
  const tmLabel = (k) => { const p = k.split(":"); if (p[0] !== "mys" && p[0] !== "task") return ""; const t = team(p[1]); return p[1] + (t && t.name ? " " + t.name : ""); };
  let actx = null;
  function beep(times) {
    try { if (navigator.vibrate) navigator.vibrate(times > 1 ? [300, 150, 300] : 400); } catch (e) {}
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < (times || 1); i++) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
        const t0 = actx.currentTime + i * 0.35;
        g.gain.setValueAtTime(0.3, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        o.start(t0); o.stop(t0 + 0.3);
      }
    } catch (e) {}
  }
  const mmss = (sec) => { const s = Math.max(0, Math.ceil(sec)); return Math.floor(s / 60) + ":" + pad(s % 60); };
  function timerHTML(key, sec, label) {
    const end = TM[key];
    const left = end ? (end - Date.now()) / 1000 : null;
    return '<div class="timer"><span class="cd' + (left != null && left <= 0 ? " late" : "") + '" data-cd="' + esc(key) + '">' + (left == null ? mmss(sec) : left > 0 ? mmss(left) : "時間到") + "</span>" +
      (end ? '<button type="button" class="ghost small" data-act="cd-stop" data-k="' + esc(key) + '">停止</button>' : '<button type="button" class="ghost small" data-act="cd" data-k="' + esc(key) + '" data-sec="' + sec + '">▶ ' + esc(label || "開始計時") + "</button>") + "</div>";
  }
  setInterval(() => {
    document.querySelectorAll("[data-cd]").forEach((el) => {
      const end = TM[el.dataset.cd]; if (!end) return;
      const left = (end - Date.now()) / 1000;
      el.textContent = left > 0 ? mmss(left) : "時間到";
      el.classList.toggle("late", left <= 0);
    });
    Object.keys(TM).forEach((k) => {
      if (k.endsWith("#beeped") || !TM[k] || TM[k] > Date.now() || TM[k + "#beeped"]) return;
      TM[k + "#beeped"] = 1; beep(3);
      const who = tmLabel(k); if (who) toast("⏰ " + who + " 時間到", false);
    });
    keepSave();
  }, 250);

  // ====================== 裁判輸入：JBC 一隊的卡片 ======================
  const MY = {};                      // 隊號 → 神秘題輸入中的 {s, c:[], edit:key}
  try { Object.assign(MY, JSON.parse(localStorage.getItem(KEEP) || "{}").my || {}); } catch (e) {}
  function nextMysKey(st, id, prefix) {
    let n = 0;
    R.mysAttempts(st, id).forEach((a) => { const t = a.key.split(":")[2].split("."); if (t[0] === prefix) n = Math.max(n, Number(t[1]) || 0); });
    return "mys:" + id + ":" + prefix + "." + (n + 1);
  }
  // 12/2 賽事主辦：頒獎時裁判看這個標記交證書（2 題基礎題都過／啟蒙探索全部成功＝發證書，其他只領獎牌）
  function certTagHTML(st, id) {
    const c = R.certPass(D, st, id);
    return c === "cert" ? '<span class="cert yes">✔ 發證書</span>' : c === "medal" ? '<span class="cert no">只領獎牌</span>' : c === "absent" ? '<span class="cert no">缺賽</span>' : "";
  }
  // 12/2 賽事主辦：每筆紀錄的「小朋友已確認」標記；舊資料沒有 ok 欄＝未確認（計分台輸入的不用確認）
  function okTagHTML(key, rec) {
    if (!rec || !R.needsConfirm(key, rec)) return "";
    const t = R.confirmedAt(rec);
    if (t) return '<span class="tag ok">✓ 小朋友已確認 ' + hhmm(t) + "</span>";
    return rec.src === "admin" ? '<span class="tag">計分台輸入</span>' : '<span class="tag warn">小朋友未確認</span>';
  }
  const okAgainHTML = (key, rec, o) => (!o.admin && rec && R.needsConfirm(key, rec) && !R.confirmedAt(rec) && rec.src !== "admin"
    ? '<button type="button" class="ghost small" data-act="ok-again" data-key="' + esc(key) + '">請小朋友確認</button>' : "");
  function jbcCardHTML(st, id, o) {
    o = o || {};
    const t = team(id), gk = R.gkOf(id), g = D.groups[gk], cfg = R.cfgOf(st);
    let h = '<div class="card team" data-team="' + id + '"><div class="fh"><b>' + teamHTML(id) + '</b><span class="tag">' + esc(g.name) + "</span>" + certTagHTML(st, id) + "</div>" +
      '<p class="mute small" style="margin:2px 0 6px">' + esc(t.unit) + "・" + t.n + " 人" + (R.isAbsent(st, id) ? '　<span class="tag err">計分台已設為缺賽</span>' : "") + "</p>";
    if (g.kind === "task") return h + taskEditHTML(st, id, g, o) + "</div>";
    // ① 基礎題
    const nb = R.basicDone(st, id);
    h += '<p class="steph"><b>①</b>基礎變化題（前 30 分鐘只能做這 2 題）</p><div class="pick">' + [1, 2].map((k) => {
      const rec = st["basic:" + id + ":" + k], p = (rec && rec.payload) || {};
      return p.done ? '<button type="button" class="confirm done" data-act="b-undo" data-k="' + k + '">✓ 基礎題 ' + k + " 完成<small>" + hhmm(p.at || rec.time) + (rec.pending ? "・待上傳" : "") + "（按這裡取消）</small></button>"
        : '<button type="button" class="confirm" data-act="b-done" data-k="' + k + '">基礎題 ' + k + "<small>裁判見證完成，按這裡</small></button>";
    }).join("") + "</div>";
    const bok = [1, 2].map((k) => { const key = "basic:" + id + ":" + k, rec = st[key]; return rec && R.needsConfirm(key, rec) ? '<span class="okrow">基礎題 ' + k + "：" + okTagHTML(key, rec) + okAgainHTML(key, rec, o) + "</span>" : ""; }).join("");
    if (bok) h += '<p class="oks">' + bok + "</p>";
    h += '<p class="note">' + (nb >= 2 ? "✓ 2 題都完成＝未來工程師" : "完成 " + nb + " 題（2 題都完成＝未來工程師，0–1 題＝探索工程師）") + "</p>";
    // ② 神秘題
    const sheet = R.mysSheet(gk);
    h += '<p class="steph"><b>②</b>' + (sheet ? esc(sheet.name) + "（滿分 100 分；5 分鐘內可跑好幾趟，每一趟各送一筆）" : "神秘題（滿分 " + cfg.mmax + " 分，每次 5 分鐘、不限次數）") + "</p>";
    const at = R.mysAttempts(st, id);
    if (at.length) h += '<div class="allm">' + at.map((a, i) => '<div class="lrow att' + (a.p.void ? " void" : "") + '"><span class="rnd">第 ' + (i + 1) + ' 趟</span><span class="lt"><b class="big">' + esc(a.p.s) + "</b> 分" +
      (sheet ? ' <small class="mute">' + (a.p.f ? "犯規" : R.mysGotLabel(gk, a.p) || "沒有得分項目") + (a.p.u ? "・被拿起" : "") + "</small>" : "") +
      (a.p.void ? ' <span class="tag">已作廢</span>' : "") + (st[a.key].pending ? ' <span class="tag warn">待上傳</span>' : "") + " " + okTagHTML(a.key, st[a.key]) + '</span><small class="mute">' + hhmm(a.p.at || a.time) + " " + esc(a.by || "") + "</small>" +
      (o.admin || canEditMys(a.key, o) ? '<button type="button" class="ghost small" data-act="m-edit" data-key="' + a.key + '">修改</button><button type="button" class="ghost small" data-act="m-void" data-key="' + a.key + '">' + (a.p.void ? "恢復" : "作廢") + "</button>" : "") +
      (o.admin || canEditMys(a.key, o) ? okAgainHTML(a.key, st[a.key], o) : "") + "</div>").join("") + "</div>";
    const open = R.mysOpen(cfg, g.session, o.now || new Date());
    const my = MY[id];
    if (!o.admin && nb < 2 && !(my && my.edit)) h += '<div class="banner">要先完成 2 題基礎題，才能挑戰神秘題（目前 ' + nb + " / 2）</div>";
    else if (!o.admin && !open && !(my && my.edit)) { const m = R.mysOpenMin(cfg, g.session); h += '<div class="banner">神秘題 ' + pad(Math.floor(m / 60)) + ":" + pad(m % 60) + " 開放（比賽開始 " + cfg.gate + " 分鐘內只能做基礎題）</div>"; }
    else {
      const d = my || { s: "", c: [] };
      const n = d.edit ? at.findIndex((a) => a.key === d.edit) + 1 : at.length + 1;
      if (sheet) {
        const x = R.mysCalc(gk, d.c, d);
        h += '<div class="mysin">' + timerHTML("mys:" + id, 300, "開始 5 分鐘（第一次按啟動時按）") +
          '<p class="note">勾「你看到完成」的項目就好，前後條件系統會自動套用。⏱＝過程中發生就馬上勾。</p><div class="items">' +
          x.rows.map((r) => r.auto
            ? '<div class="mi auto' + (r.got ? " got" : "") + '"><span class="mk">' + (r.got ? "✓" : "—") + "</span><span>" + esc(r.t) + ' <small class="mute">自動判定・' + r.p + " 分</small>" + (r.why ? '<small class="why">✘ 不給：' + esc(r.why) + "</small>" : "") + "</span></div>"
            : '<label class="mi' + (r.got ? " got" : r.on ? " no" : "") + '"><input type="checkbox" data-act="m-item" data-i="' + r.i + '"' + (r.on ? " checked" : "") + "><span>" + (r.live ? "⏱ " : "") + esc(r.t) +
              ' <small class="mute">' + r.p + " 分</small>" + (r.why ? '<small class="why">✘ 不給：' + esc(r.why) + "</small>" : "") + "</span></label>").join("") +
          "</div>" +
          '<div class="items flags"><label class="mi flag' + (d.u ? " no" : "") + '"><input type="checkbox" data-act="m-u"' + (d.u ? " checked" : "") + "><span>機器人被隊員拿起／抓回才結束（停住、回啟動區、停車庫的項目不給）</span></label>" +
          '<label class="mi flag' + (d.f ? " no" : "") + '"><input type="checkbox" data-act="m-f"' + (d.f ? " checked" : "") + "><span>犯規：隊員碰到道具、搖桌子、故意留零件 → 這趟 0 分</span></label></div>" +
          '<p class="mysum">' + (d.edit ? "修改第 " + n + " 趟" : "第 " + n + " 趟") + '：<b class="big">' + x.s + "</b> 分</p>" +
          '<div class="foot">' + (d.edit || d.c.length || d.u || d.f ? '<button type="button" class="ghost small" data-act="m-cancel">清除重來</button>' : "") +
          '<button type="button" data-act="m-send">' + (d.edit ? "送出修改" : "送出第 " + n + " 趟成績") + "</button></div></div>";
      } else
      h += '<div class="mysin">' + timerHTML("mys:" + id, 300, "開始 5 分鐘") +
        (cfg.items.length ? '<div class="items">' + cfg.items.map((x, i) => '<label class="check"><input type="checkbox" data-act="m-item" data-i="' + i + '"' + (d.c.indexOf(i) >= 0 ? " checked" : "") + "> " + esc(x.t) + ' <small class="mute">' + x.p + " 分</small></label>").join("") + "</div>" : "") +
        '<label class="lbl inline">' + (d.edit ? "修改第 " + n + " 次的分數" : "第 " + n + " 次挑戰的分數") + '<input type="number" inputmode="decimal" min="0" max="' + cfg.mmax + '" step="any" data-act="m-s" value="' + esc(d.s) + '" placeholder="0–' + cfg.mmax + '"></label>' +
        '<div class="foot">' + (d.edit || d.s !== "" ? '<button type="button" class="ghost small" data-act="m-cancel">取消</button>' : "") + '<button type="button" data-act="m-send"' + (d.s === "" ? " disabled" : "") + ">" + (d.edit ? "送出修改" : "送出第 " + n + " 次成績") + "</button></div></div>";
    }
    const rk = R.mysRanking(D, st, gk).rows.find((r) => r.id === id);
    if (rk && rk.scores.length) h += '<p class="note">有效成績：' + rk.scores.join("、") + "　目前本組第 " + rk.rank + " 名" + (rk.tie ? "（並列）" : "") + "</p>";
    return h + "</div>";
  }
  const canEditMys = (key, o) => o.station && key.split(":")[2].split(".")[0] === (o.station === "SUB" ? "SUB" : o.station);
  function taskEditHTML(st, id, g, o) {
    o = o || {};
    const n = g.tasks || 1, sec = g.full.indexOf("探索") >= 0 ? 240 : 600;
    let h = '<p class="steph"><b>①</b>每題 2 次機會，每次 ' + sec / 60 + " 分鐘" + (sec === 600 ? "（含組裝）" : "（不含組裝）") + "</p>" + timerHTML("task:" + id, sec, "開始 " + sec / 60 + " 分鐘");
    for (let k = 1; k <= n; k++) {
      const x = R.taskOf(st, id, k), rec = st["task:" + id + ":" + k];
      h += '<div class="rd task" data-k="' + k + '"><span class="rl">第 ' + k + " 題" + (x.ok ? ' <span class="tag ok">完成</span>' : x.used >= 2 ? ' <span class="tag">2 次都沒成功</span>' : "") + (rec && rec.pending ? ' <span class="tag warn">待上傳</span>' : "") + "</span>";
      for (let i = 0; i < 2; i++) {
        if (i === 1 && x.tries[0] !== "F") break;
        const v = x.tries[i];
        h += '<div class="trow"><span class="mute">第 ' + (i + 1) + " 次</span>" + (v ? '<i class="chip ' + (v === "S" ? "ok" : "g") + '">' + (v === "S" ? "成功" : "失敗") + "</i>"
          : '<button type="button" class="opt ok" data-act="t-set" data-k="' + k + '" data-v="S">成功</button><button type="button" class="opt" data-act="t-set" data-k="' + k + '" data-v="F">失敗</button>') + "</div>";
      }
      if (x.used) h += '<p class="oks">' + okTagHTML("task:" + id + ":" + k, rec) + okAgainHTML("task:" + id + ":" + k, rec, o) + "</p>";
      if (x.used) h += '<button type="button" class="ghost small" data-act="t-reset" data-k="' + k + '">這題按錯了，重新輸入</button>';
      h += "</div>";
    }
    const row = R.taskTable(D, st, R.gkOf(id)).find((r) => r.id === id);
    return h + '<p class="note">' + (row.future ? "✓ 全部完成＝未來工程師" : "完成 " + row.okN + " / " + n + " 題（全部完成＝未來工程師，否則探索工程師）") + "</p>";
  }

  // ====================== 裁判輸入：相撲台 ======================
  const drafts = {};                  // key → 還沒送出的局數
  const SU = { focus: null, showAll: false };
  function boutRows(key, d, isFinal) {
    const opts = isFinal ? BOUT_OPTS.slice(0, 4) : BOUT_OPTS;
    return [0, 1, 2].map((i) => {
      const before = d.slice(0, i), dis = (i > 0 && !d[i - 1]) || (isFinal && R.boDone(before));   // 11/7：預賽三回合全打，不會先鎖；決賽三戰兩勝
      return '<div class="rd"><span class="rl">第 ' + (i + 1) + ' 局</span><div class="opts' + (isFinal ? " four" : "") + '">' + opts.map(([v, l, c]) =>
        '<button type="button" class="opt ' + c + (d[i] === v ? " on" : "") + '" data-act="bout" data-i="' + i + '" data-v="' + v + '"' + (dis && d[i] !== v ? " disabled" : "") + ">" + l + "</button>").join("") + "</div></div>";
    }).join("");
  }
  // 一場（預賽或決賽）的輸入卡
  function boutCard(st, key, red, blue, title, sub, isFinal, o) {
    o = o || {};
    const rec = st[key], saved = rec && rec.payload ? (isFinal ? rec.payload.rounds : rec.payload.r) || [] : [];
    const d = (drafts[key] || saved).slice();
    const dirty = key in drafts;
    const p = R.tally(d), done = isFinal ? R.boDone(d) : R.rrDone(d);
    let h = '<div class="card now" data-key="' + key + '"><div class="nowh"><b>' + esc(title) + "</b><span>" + esc(sub) + "</span></div>";
    if (!red || !blue) return h + '<p class="note">對戰隊伍尚未產生（預賽結束、名次確定後自動配對）。</p></div>';
    h += '<div class="vs big"><div class="side red"><small>紅方</small>' + teamHTML(red) + '</div><div class="pts">' + p.red + " : " + p.blue + '</div><div class="side blue"><small>藍方</small>' + teamHTML(blue) + "</div></div>" +
      '<div class="foot" style="justify-content:flex-start"><span class="mute small">' + (isFinal ? "時間到雙方都在場上：當場秤重，輕者勝（不用輸入重量）" : "三回合都要打；每贏一回合 1 分；時間到雙方都在場上才當場秤重，輕者贏、同重平手 0 分（不用輸入重量）") + '</span></div>' +
      timerHTML(key, 30, "開始 30 秒") + boutRows(key, d, isFinal) +
      '<div class="pick"><button type="button" class="ghost" data-act="forfeit" data-v="XB">紅方缺賽／逾時<small>判藍勝 ' + (isFinal ? "2:0" : "3:0") + '</small></button><button type="button" class="ghost" data-act="forfeit" data-v="XR">藍方缺賽／逾時<small>判紅勝 ' + (isFinal ? "2:0" : "3:0") + '</small></button></div>' +
      '<div class="foot"><span class="mute small">' + (rec ? esc(rec.by) + " " + hhmm(rec.time) + (rec.pending ? "・待上傳" : "") : (isFinal ? "三戰兩勝" : "三回合全打")) + "</span>" +
      (o.admin && rec ? '<button type="button" class="ghost small" data-act="bout-clear">清除</button>' : "") +
      (dirty ? '<button type="button" class="ghost small" data-act="bout-undo">取消</button>' : "") +
      '<button type="button" data-act="bout-send"' + (dirty && (done || o.admin) ? "" : " disabled") + ">" + (done ? "送出（" + (isFinal ? (p.red > p.blue ? "紅勝" : p.blue > p.red ? "藍勝" : "平手") + " " + p.red + ":" + p.blue : "紅 " + p.red + " 分：藍 " + p.blue + " 分") + "）" : (isFinal ? "還沒分出勝負" : "三回合還沒打完")) + "</button></div>";
    return h + "</div>";
  }
  function arenaHTML(st, sess, arena, o) {
    o = o || {};
    const gk = D.arenas[sess][arena];
    if (!gk) return '<div class="banner">這個台' + SESS[sess] + "沒有比賽</div>";
    const g = D.groups[gk], q = R.arenaQueue(D, st, gk, arena);
    if (!R.drawDone(D, st, gk)) return "<h2>" + arena + " 號台・" + esc(g.name) + '</h2><div class="banner err">計分台還沒輸入完「' + esc(g.name) + '」的抽籤結果，輸入完這裡才會出現對戰隊伍（約 15–25 秒自動更新）。</div>' +
      '<p class="note">本台對戰（籤號）：' + q.all.map((m) => "第 " + m[0] + " 輪 籤 " + m[4] + " vs 籤 " + m[5]).join("、") + "</p>";
    let h = "<h2>" + arena + " 號台・" + esc(g.name) + ' <span class="mute small">預賽 ' + q.done + "/" + q.total + "</span></h2>";
    // 決賽（這一台是該組的決賽台，且對戰已產生）
    const F = R.finals(D, st, gk);
    const fins = ["SF1", "SF2", "P3", "F"].filter((k) => Number(F[k].arena) === arena);
    const curFin = fins.find((k) => SU.focus === "final:" + gk + ":" + k) || fins.find((k) => F[k].red && F[k].blue && !F[k].winner);
    if (curFin) h += boutCard(st, "final:" + gk + ":" + curFin, F[curFin].red, F[curFin].blue, "決賽｜" + R.FINAL_NAME[curFin], g.name, true, o);
    const focus = q.all.find((m) => R.matchKey(gk, m) === SU.focus);
    const cur = focus || q.now;
    if (!curFin) {
      if (cur) h += boutCard(st, R.matchKey(gk, cur), cur[2], cur[3], focus && R.matchInfo(st, gk, focus).done ? "修改成績" : "現在比賽", "第 " + cur[0] + " 輪・" + arena + " 號台", false, o);
      else h += '<div class="banner okb">本台預賽全部完成 ✓' + (fins.length ? "　決賽在這一台，隊伍產生後會出現在這裡" : "") + "</div>";
      const nx = q.all.filter((m) => !R.matchInfo(st, gk, m).done && m !== cur)[0];
      if (nx) h += '<div class="nextcall"><b>下一場（先請他們準備）</b>第 ' + nx[0] + ' 輪：<span class="r">紅 ' + teamText(nx[2]) + '</span>　vs　<span class="b">藍 ' + teamText(nx[3]) + "</span></div>";
    }
    const list = q.all.map((m) => {
      const key = R.matchKey(gk, m), x = R.matchInfo(st, gk, m), p = R.tally(x.r), rec = st[key];
      return '<div class="lrow' + (x.done ? " done" : "") + '"><span class="rnd">第 ' + m[0] + ' 輪</span><span class="lt"><span class="r">紅 ' + teamText(m[2]) + '</span><span class="b">藍 ' + teamText(m[3]) + "</span></span>" +
        '<span class="res">' + (x.done ? "<b>" + p.red + ":" + p.blue + "</b>" + (x.forfeit ? '<small class="warn">缺賽</small>' : "") : "") + "</span>" +
        (x.done && !x.forfeit ? (rec && rec.src === "admin" && !o.admin ? '<small class="mute">計分台已改</small>' : '<button type="button" class="ghost small" data-act="su-edit" data-key="' + key + '">修改</button>') : "") + "</div>";
    }).join("") + fins.filter((k) => F[k].winner).map((k) => '<div class="lrow done"><span class="rnd">' + R.FINAL_NAME[k] + '</span><span class="lt"><span class="r">紅 ' + teamText(F[k].red) + '</span><span class="b">藍 ' + teamText(F[k].blue) + '</span></span><span class="res"><b>' + F[k].r + ":" + F[k].b + "</b></span>" +
      '<button type="button" class="ghost small" data-act="su-edit" data-key="final:' + gk + ":" + k + '">修改</button></div>').join("");
    h += '<button type="button" class="ghost wide" data-act="su-all">' + (SU.showAll ? "▲ 收起" : "▼ 看本台全部對戰（" + q.done + " / " + q.total + " 完成）") + "</button>" + (SU.showAll ? '<div class="allm">' + list + "</div>" : "");
    return h;
  }

  // ====================== 裁判輸入：循線（碼錶＋手動修改）======================
  const LE = { team: "", att: 1, t: [], done: false, run: false, t0: 0, dirty: false };
  function leLoad(st) {
    const p = (st["line:" + LE.team + ":" + LE.att] || {}).payload;
    LE.t = p ? p.t.slice() : []; LE.done = p ? !!p.done : false; LE.dirty = false;
  }
  function lineEditorHTML(st, o) {
    o = o || {};
    const set = R.lineSetOf(st), cfg = R.cfgOf(st);
    const n = set ? set.laps : 5;
    let h = '<div class="card editor">' + (set ? lineTargetHTML(st, true) : '<p class="target warn">計分台尚未設定圈數與秒數（可以先計時）</p>') +
      '<div class="tgrid">' + groupsBy((g) => g.kind === "line").map((gk) => '<p class="tglabel">' + esc(D.groups[gk].name) + "</p>" + D.teams[gk].map((t) => {
        const k = Array.from({ length: cfg.lineTries }, (_, i) => i + 1).filter((a) => st["line:" + t.id + ":" + a]).length;
        return '<button type="button" class="tbtn' + (LE.team === t.id ? " on" : "") + (k >= cfg.lineTries ? " full" : "") + '" data-act="le-pick" data-v="' + t.id + '"><b class="code">' + esc(t.id) + "</b> " + esc(t.name) + "<small>" + (k ? "已跑 " + k + " 次" : "尚未出賽") + "</small></button>";
      }).join("")).join("") + "</div>";
    if (!LE.team) return h + '<p class="note">點上面的隊伍開始計時。</p></div>';
    const ev = set && LE.t.length ? R.lineEval(set, { t: LE.t, done: LE.done }) : null;
    h += '<h3>' + teamHTML(LE.team) + '</h3><div class="seg">' + Array.from({ length: cfg.lineTries }, (_, i) => i + 1).map((a) => '<button type="button" class="' + (LE.att === a ? "on" : "") + '" data-act="le-att" data-v="' + a + '">第 ' + a + " 次" + (st["line:" + LE.team + ":" + a] ? " ✓" : "") + "</button>").join("") + "</div>" +
      '<div class="watch"><span class="lw-time">' + f2(LE.t.length ? LE.t[LE.t.length - 1] : 0) + '</span><small>秒</small></div><div class="btnrow">' +
      '<button type="button" class="big go" data-act="le-self">' + (st["line:" + LE.team + ":" + LE.att] ? "重跑第 " + LE.att + " 次：手機交給選手" : "手機交給選手（選手自己按碼表）") + "</button>" +
      '<button type="button" class="prac" data-act="le-prac">練習一次（不計成績）</button></div>' +
      '<p class="note">選手自己按「開始」、每圈過線自己按；開始 3 秒後秒數模糊，最後一圈按完才顯示全部秒數，裁判按「停在終點線上／沒停」送出。選手想先試按就按「練習一次」：流程一樣但不上傳、不影響正式成績。下面的格子只在要更正時手動改。</p>' +
      '<div class="laps">' + Array.from({ length: n }, (_, i) => {
        const v = LE.t[i], diff = set && v ? Math.abs(v - (i + 1) * set.sec) : null;
        return '<label class="lap"><span>第 ' + (i + 1) + ' 圈</span><input type="number" inputmode="decimal" step="0.01" min="0" data-act="le-t" data-k="' + i + '" value="' + (v ? f2(v) : "0.00") + '" placeholder="累計秒"><small class="mute">' + (diff != null ? "差 " + f2(diff) : v ? "" : "沒記到") + "</small></label>";
      }).join("") + "</div>" +
      // 12/10 賽事主辦：「有沒有停在終點線上」改成裁判按大卡片，不用打勾
      '<p class="lrask2">最後一圈有沒有停在終點線上？（裁判按）</p><div class="ldone">' +
      '<button type="button" class="ld-ok' + (LE.done ? " on" : "") + '" data-act="le-done" data-v="1">停在終點線上<small>完成</small></button>' +
      '<button type="button" class="ld-ng' + (LE.done ? "" : " on") + '" data-act="le-done" data-v="0">沒停在終點線上<small>未完成</small></button></div>' +
      (ev ? '<p class="eval">' + (ev.done ? "完成 " + ev.laps + " 圈，最終 " + f2(ev.final) + " 秒（差 " + f2(ev.diffs[0]) + "）" : "未完成：完成 " + ev.laps + " 圈") + "</p>" : "") +
      '<p class="note">秒數記到小數第 2 位；中間圈車頭碰到終點線就記，最後一圈要停在終點線上；超過 ' + R.LINE_MAX_SEC + " 秒的圈不算。</p>" +
      '<div class="foot"><button type="button" class="ghost small" data-act="le-clear">清空重來</button><button type="button" data-act="le-send">送出第 ' + LE.att + " 次成績</button></div></div>";
    return h;
  }
  // 12/10 賽事主辦：循線改由選手自己按碼表（避免裁判手按誤差被質疑）。全螢幕：選手按「開始」→ 3 秒後秒數模糊 → 每圈過線選手按大按鈕（秒數也模糊）
  // → 最後一圈按完才顯示全部秒數並直接送出（不用再按確認）。1 秒內連按不接受；按錯有「重來」。
  const LR = { el: null, ctx: null, phase: "", last: 0, lock: null, msg: "", msgOk: true, sent: "", sentOk: true, mt: 0, enableAt: 0 };
  const LR_BLUR_MS = 3000, LR_GAP_MS = 1000;
  const lrNow = () => (LE.run ? (performance.now() - LE.t0) / 1000 : 0);
  // 12/10 賽事主辦：循線所有按鈕按下後 1 秒內不接受下一下（連點時第二下會點到換畫面後的新按鈕）。
  // 選手計時畫面全部按鈕＋裁判循線畫面（data-act="le-…"）共用同一個 1 秒保護；跳出確認框關掉後也重新算 1 秒。
  let tapUntil = 0, tapT = 0;
  function tapArm() {
    tapUntil = performance.now() + LR_GAP_MS; document.body.classList.add("tapguard");
    clearTimeout(tapT); tapT = setTimeout(() => document.body.classList.remove("tapguard"), LR_GAP_MS);
  }
  const tapBlocked = () => performance.now() < tapUntil;
  const ask = (m) => { const r = confirm(m); tapArm(); return r; };
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!b || !(b.closest("#lineRun") || /^le-/.test(b.dataset.act || ""))) return;
    if (tapBlocked()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    tapArm();
  }, true);
  // practice＝練習模式（12/10 賽事主辦）：流程跟正式一樣，但不上傳；關掉時把裁判畫面原本的秒數還原
  function lrOpen(ctx, practice) {
    LR.ctx = ctx; LR.phase = "ready"; LR.last = 0; LR.sent = ""; LR.msg = "";
    LR.practice = !!practice; LR.keep = practice ? { t: LE.t.slice(), done: LE.done, dirty: LE.dirty } : null;
    LE.t = []; LE.done = false; LE.run = false;
    const el = LR.el = document.createElement("div");
    el.id = "lineRun"; el.className = "lrun"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "循線選手計時");
    document.body.appendChild(el);
    el.addEventListener("pointerdown", lrDown);
    el.addEventListener("click", lrClick);
    el.addEventListener("contextmenu", (e) => e.preventDefault());   // 長按不要跳選單
    lrDraw();
  }
  function lrDraw() {
    if (!LR.el) return;
    const st = LR.ctx.state(), set = R.lineSetOf(st), n = set ? set.laps : 5, t = team(LE.team), end = LR.phase === "end", run = LR.phase === "run";
    const blur = run && lrNow() * 1000 >= LR_BLUR_MS, judge = LR.phase === "judge", shown = end || judge;
    const ev = shown && set ? R.lineEval(set, { t: LE.t, done: judge ? true : LE.done }) : null;
    const last = LE.t.length === n - 1;
    let h = '<div class="lrbox' + (LR.practice ? " prac" : "") + '">' + (LR.practice ? '<p class="lrprac">練習中・不計成績</p>' : "") +
      '<p class="lrteam"><b>' + esc(LE.team) + "</b>" + esc(t ? t.name : "") + "<small>" + (LR.practice ? "練習" : "第 " + LE.att + " 次") + "</small></p>" +
      (set ? '<p class="lrtarget">' + set.laps + " 圈 × " + set.sec + " 秒＝目標 " + f2(set.laps * set.sec) + " 秒</p>" : "") +
      '<div class="lrclock' + (blur ? " blur" : "") + '"><span class="lr-time">' + f2(shown ? (LE.t.length ? LE.t[LE.t.length - 1] : 0) : lrNow()) + "</span><small>秒</small></div>" +
      '<div class="lrlaps">' + Array.from({ length: n }, (_, i) => {
        const v = LE.t[i];
        return '<div class="lrlap' + (v ? " got" : "") + '"><span>第 ' + (i + 1) + ' 圈</span><b' + (v && !shown ? ' class="blur"' : "") + ">" + (v ? f2(v) : shown ? "0.00" : "—") + "</b><small>" +
          (shown && v && set ? "差 " + f2(Math.abs(v - (i + 1) * set.sec)) : v ? "已記錄" : shown ? "沒記到" : "") + "</small></div>";
      }).join("") + "</div>";
    if (LR.phase === "ready") {
      h += (LR.msg ? '<p class="lrmsg ' + (LR.msgOk ? "ok" : "err") + '">' + esc(LR.msg) + "</p>" : "") +
        '<p class="lrhint">車放在起點，選手準備好就按「開始」。<br>開始 3 秒後秒數會模糊，跑完最後一圈才會顯示。</p>' +
        '<button type="button" class="lrbig" data-lr="tap">開始</button>' +
        '<div class="lrsub"><button type="button" data-lr="close">取消，回裁判畫面</button></div>';
    } else if (run) {
      h += '<p class="lrmsg ' + (LR.msgOk ? "ok" : "err") + '">' + esc(LR.msg || (last ? "最後一圈：車停在終點線上再按" : "車頭碰到終點線就按")) + "</p>" +
        '<button type="button" class="lrbig' + (last ? " last" : "") + '" data-lr="tap">' + (last ? "最後一圈<br>停在終點線" : "第 " + (LE.t.length + 1) + " 圈<br>過線") + "</button>" +
        '<div class="lrsub"><button type="button" data-lr="redo">按錯了，重來</button><button type="button" class="warn" data-lr="quit">沒跑完，結束</button></div>';
    } else if (judge) {
      // 12/10 賽事主辦：最後一圈有沒有停在終點線上，由裁判按大卡片判定（不用打勾）
      h += '<div class="lrres">' + (ev && ev.laps ? "跑完 " + n + " 圈，最終 " + f2(ev.final) + " 秒" : "跑完 " + n + " 圈") + "</div>" +
        '<p class="lrask">裁判判定：有沒有停在終點線上？</p>' +
        '<div class="lrjudge"><button type="button" class="lrok wait" data-lr="on">停在終點線上<small>完成</small></button>' +
        '<button type="button" class="lrng wait" data-lr="off">沒停在終點線上<small>未完成</small></button></div>' +
        '<div class="lrsub"><button type="button" class="wait" data-lr="redo">最後一圈按錯了，重來</button></div>';
    } else {
      h += '<div class="lrres">' + (ev ? (ev.done ? "完成 " + ev.laps + " 圈，最終 " + f2(ev.final) + " 秒<br>差 " + f2(ev.diffs[0]) + " 秒" : "未完成：完成 " + ev.laps + " 圈") : "完成 " + LE.t.length + " 圈") + "</div>" +
        '<p class="lrmsg ' + (LR.sentOk ? "ok" : "err") + '">' + esc(LR.sent) + "</p>" +
        (LR.practice ? '<div class="lrsub"><button type="button" class="wait" data-lr="again">再練習一次</button><button type="button" class="done wait" data-lr="close">結束練習，手機還給裁判</button></div>'
          : '<div class="lrsub"><button type="button" class="done wait" data-lr="close">完成，手機還給裁判</button></div>');
    }
    LR.el.innerHTML = h + "</div>";
    // 最後一下的手指不要直接點到下一個按鈕：判定卡片、「完成」出現後 1 秒才能按
    const wait = LR.enableAt - performance.now();
    if (wait > 0) {
      LR.el.querySelectorAll(".wait").forEach((b) => { b.disabled = true; });
      setTimeout(() => { if (LR.el) LR.el.querySelectorAll(".wait").forEach((b) => { b.disabled = false; }); }, wait);
    }
  }
  function lrFlash(msg, ok) {
    LR.msg = msg; LR.msgOk = ok; lrDraw();
    clearTimeout(LR.mt); LR.mt = setTimeout(() => { LR.msg = ""; lrDraw(); }, 1500);
  }
  function lrWake(on) {
    try {
      if (on && navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => { LR.lock = l; }).catch(() => {});
      else if (!on && LR.lock) { LR.lock.release(); LR.lock = null; }
    } catch (e) { /* 舊瀏覽器沒有螢幕常亮，照樣能計時 */ }
  }
  // 大按鈕用 pointerdown：手指一碰到就記時間，不等放開
  function lrDown(e) {
    const b = e.target.closest('[data-lr="tap"]');
    if (!b) return;
    e.preventDefault();
    const now = performance.now();
    if (tapBlocked()) { lrFlash(LR.phase === "run" ? "1 秒內連按不算，等車真的過線再按" : "1 秒內連按不算，請再按一次", false); return; }
    tapArm(); LR.last = now;
    if (LR.phase === "ready") { LE.t0 = now; LE.run = true; LE.dirty = true; LR.phase = "run"; lrWake(true); lrDraw(); return; }
    if (LR.phase !== "run") return;
    const set = R.lineSetOf(LR.ctx.state()), n = set ? set.laps : 5;
    LE.t.push(Math.round((now - LE.t0) / 10) / 100);
    if (LE.t.length >= n) lrStop();   // 最後一圈 → 顯示全部秒數，等裁判按「停在終點線上／沒停」
    else lrFlash("第 " + LE.t.length + " 圈 已記錄", true);
  }
  function lrClick(e) {
    const b = e.target.closest("[data-lr]");
    if (!b || b.disabled) return;
    const a = b.dataset.lr;
    if (a === "redo") {
      if (!ask("重來會清掉這次已記的圈數，車回到起點重新開始，確定？")) return;
      LE.t = []; LE.run = false; LE.done = false; LR.phase = "ready"; LR.last = performance.now(); tapArm(); lrWake(false); clearTimeout(LR.mt); LR.msg = ""; lrDraw();
    } else if (a === "again") {   // 練習：直接再來一次（不用確認）
      LE.t = []; LE.run = false; LE.done = false; LR.phase = "ready"; LR.sent = ""; clearTimeout(LR.mt); LR.msg = ""; lrDraw();
    } else if (a === "quit") {
      if (!ask(LR.practice ? "練習的車沒跑完，就這樣結束這次練習？" : "車沒跑完，就這樣結束？\n會送出目前完成的 " + LE.t.length + " 圈（未完成）" + (LE.t.length ? "" : "，秒數記 0"))) return;
      lrStop(); lrSend(false);
    } else if (a === "on" || a === "off") {
      lrSend(a === "on");
    } else if (a === "close") {
      const wasEnd = LR.phase === "end";
      lrWake(false); clearTimeout(LR.mt); LR.el.remove(); LR.el = null; LR.phase = ""; LE.run = false;
      if (LR.practice) { LE.t = LR.keep.t; LE.done = LR.keep.done; LE.dirty = LR.keep.dirty; LR.practice = false; LR.keep = null; }   // 練習完：裁判畫面回到練習前的樣子
      else if (!wasEnd) leLoad(LR.ctx.state());   // 還沒開始就取消：畫面回到原本的成績
      LR.ctx.render();
    }
  }
  function lrStop() {   // 停錶：跑完最後一圈 → 裁判判定畫面
    LE.run = false; lrWake(false); clearTimeout(LR.mt); LR.msg = "";
    LR.phase = "judge"; LR.enableAt = performance.now() + LR_GAP_MS; lrDraw();
  }
  // 送出：沒記到的圈＝0 秒（rules.lineEval 只算 > 0 的圈，0 圈也可以送，記成未完成）
  function lrSend(done) {
    LE.done = done; LR.phase = "end"; LR.enableAt = performance.now() + LR_GAP_MS;
    if (LR.practice) { LR.sentOk = true; LR.sent = "這是練習，成績不上傳"; lrDraw(); return; }
    const t = LE.t.filter((x) => x > 0), key = "line:" + LE.team + ":" + LE.att, ctx = LR.ctx;
    LR.sentOk = true; LR.sent = "上傳中…";
    lrDraw();
    ctx.save([{ key, payload: { t, done, self: true, at: new Date().toISOString() } }]).then((r) => {
      if (r && r.ok) LE.dirty = false;
      LR.sentOk = !!(r && r.ok); LR.sent = r && r.ok ? "成績" + (r.message || "已送出") + " ✓" : "沒有送出：" + ((r && r.message) || "請找裁判");
      lrDraw();
    }, () => { LR.sentOk = false; LR.sent = "沒有送出，請找裁判"; lrDraw(); });
  }
  setInterval(() => {
    if (!LR.el || !LE.run) return;
    const tm = LR.el.querySelector(".lr-time"), ck = LR.el.querySelector(".lrclock");
    if (tm) tm.textContent = f2(lrNow());
    if (ck && lrNow() * 1000 >= LR_BLUR_MS) ck.classList.add("blur");
  }, 50);
  window.addEventListener("beforeunload", (e) => { if (LE.run || LR.phase === "judge") { e.preventDefault(); e.returnValue = ""; } });

  // ====================== 事件 ======================
  // ctx：{ state(), save(items) → Promise<{ok, message}>, render(), toast(msg, ok), admin, station() }
  function bindEditors(root, ctx) {
    const after = (p, fn) => p.then((r) => { if (r && r.ok && fn) fn(); toast(r.message, r.ok); ctx.render(); return r; });
    const stationId = () => (ctx.admin ? "ADM" : ctx.station ? ctx.station() : "SUB");
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b || b.tagName === "INPUT" || b.tagName === "SELECT") return;
      const act = b.dataset.act, st = ctx.state();
      const tc = b.closest("[data-team]"), id = tc && tc.dataset.team;
      const kc = b.closest("[data-key]"), key = kc && kc.dataset.key;
      // 計時
      if (act === "cd") { TM[b.dataset.k] = Date.now() + Number(b.dataset.sec) * 1000; delete TM[b.dataset.k + "#beeped"]; beep(1); ctx.render(); return; }
      if (act === "cd-stop") { delete TM[b.dataset.k]; delete TM[b.dataset.k + "#beeped"]; ctx.render(); return; }
      // 基礎題
      if (act === "b-done") {
        const t = team(id), k = b.dataset.k;
        if (ctx.admin) {
          if (!confirm(id + " " + t.name + "\n基礎題 " + k + " 完成（裁判見證）？")) return;
          after(ctx.save([{ key: "basic:" + id + ":" + k, payload: { done: true, at: new Date().toISOString() } }]));
          return;
        }
        // 12/2 賽事主辦：裁判按完成 → 小朋友看大字畫面按「我們確認」才送出
        kidConfirm({ id, what: "基礎變化題 第 " + k + " 題", result: "完成 ✓" }).then((yes) => {
          if (!yes) { toast("沒有送出：請裁判跟小朋友確認後再按一次", false); return; }
          const now = new Date().toISOString();
          after(ctx.save([{ key: "basic:" + id + ":" + k, payload: { done: true, at: now, ok: now } }]));
        });
        return;
      }
      // 12/2 賽事主辦：之前沒確認到的紀錄（舊資料、斷網時輸入的）補請小朋友確認
      if (act === "ok-again") {
        const rec = st[key]; if (!rec) return;
        const parts = key.split(":"), p = rec.payload || {}, kind = parts[0];
        const info = kind === "basic" ? { id: parts[1], what: "基礎變化題 第 " + parts[2] + " 題", result: "完成 ✓" }
          : kind === "task" ? { id: parts[1], what: "第 " + parts[2] + " 題", result: (p.t || []).map((v, i) => "第 " + (i + 1) + " 次 " + (v === "S" ? "成功" : "失敗")).join("、") }
          : { id: parts[1], what: "神秘題 第 " + (R.mysAttempts(st, parts[1]).findIndex((a) => a.key === key) + 1) + " 趟", result: p.s + " 分" };
        kidConfirm(info).then((yes) => {
          if (!yes) { toast("沒有確認：請裁判跟小朋友核對，必要時修改", false); return; }
          const cur = ctx.state()[key]; if (!cur) return;
          after(ctx.save([{ key, payload: Object.assign({}, cur.payload, { ok: new Date().toISOString() }) }]));
        });
        return;
      }
      if (act === "b-undo") {
        if (!confirm("取消 " + id + " 基礎題 " + b.dataset.k + " 的完成紀錄？")) return;
        after(ctx.save([{ key: "basic:" + id + ":" + b.dataset.k, payload: { done: false } }]));
        return;
      }
      // 神秘題
      if (act === "m-edit") { const a = st[b.dataset.key].payload; MY[id] = { s: String(a.s), c: (a.c || []).slice(), u: !!a.u, f: !!a.f, edit: b.dataset.key }; ctx.render(); return; }
      if (act === "m-void") {
        const a = st[b.dataset.key].payload;
        if (!confirm(a.void ? "恢復這次成績（" + a.s + " 分）？" : "作廢這次成績（" + a.s + " 分）？作廢後不列入排名。")) return;
        after(ctx.save([{ key: b.dataset.key, payload: Object.assign({}, a, { void: !a.void }) }]));
        return;
      }
      if (act === "m-cancel") { delete MY[id]; ctx.render(); return; }
      if (act === "m-send") {
        const gk = R.gkOf(id), sheet = R.mysSheet(gk);
        const d = sheet ? (MY[id] = Object.assign({ s: "", c: [] }, MY[id])) : MY[id], cfg = R.cfgOf(st);
        const x = sheet ? R.mysCalc(gk, d.c, d) : null;
        const s = x ? x.s : Number(d && d.s);
        if (!x && (!d || d.s === "" || !(s >= 0 && s <= cfg.mmax))) { toast("分數要在 0–" + cfg.mmax + " 之間", false); return; }
        const old = d.edit ? st[d.edit].payload : null;
        const detail = x ? "\n" + (d.f ? "犯規，這趟 0 分" : x.rows.map((r) => (r.got ? "✓ " : "✘ ") + r.t.slice(0, 18) + (r.got ? "　+" + r.p : "")).join("\n")) + (d.u ? "\n（被拿起結束）" : "") : "";
        const payload = { s, at: old ? old.at || new Date().toISOString() : new Date().toISOString() };
        if (x) { payload.c = d.c.slice(); if (d.u) payload.u = true; if (d.f) payload.f = true; }
        else if (d.c.length) payload.c = d.c.slice();
        if (old && old.void) payload.void = true;
        const go = () => {
          const k = d.edit || nextMysKey(ctx.state(), id, stationId());
          if (!sheet) delete TM["mys:" + id];   // 有評分表：5 分鐘內可以再跑一趟，計時不重設（11/26 賽事主辦）
          after(ctx.save([{ key: k, payload }]), () => { delete MY[id]; });
        };
        if (ctx.admin) { if (confirm(id + " " + team(id).name + "\n神秘題 " + s + " 分" + detail + "\n\n確定送出？")) go(); return; }
        // 12/2 賽事主辦：沒有紙本簽名了，小朋友看大字畫面按「我們確認」才送出；「有問題」回到裁判輸入畫面（勾選的項目保留）
        const n = d.edit ? R.mysAttempts(st, id).findIndex((a) => a.key === d.edit) + 1 : R.mysAttempts(st, id).length + 1;
        kidConfirm({ id, what: (sheet ? sheet.name : "神秘題") + (d.edit ? "（修改第 " + n + " 趟）" : " 第 " + n + " 趟"), result: s + " 分", detail: detail.trim() }).then((yes) => {
          if (!yes) { toast("回到輸入畫面，請裁判修正後再送出", false); ctx.render(); return; }
          payload.ok = new Date().toISOString();
          go();
        });
        return;
      }
      // 啟蒙／探索
      if (act === "t-set") {
        const k = b.dataset.k, x = R.taskOf(st, id, k), v = b.dataset.v, res = v === "S" ? "成功" : "失敗";
        if (ctx.admin) {
          if (!confirm(id + " 第 " + k + " 題 第 " + (x.used + 1) + " 次：" + res + "？")) return;
          after(ctx.save([{ key: "task:" + id + ":" + k, payload: { t: x.tries.concat(v) } }]));
          return;
        }
        // 12/2 賽事主辦：小朋友按「我們確認」才送出
        kidConfirm({ id, what: "第 " + k + " 題 第 " + (x.used + 1) + " 次", result: res + (v === "S" ? " ✓" : "") }).then((yes) => {
          if (!yes) { toast("沒有送出：請裁判跟小朋友確認後再按一次", false); return; }
          if (R.taskOf(ctx.state(), id, k).used !== x.used) { toast("這題的紀錄剛更新過，請看畫面再按一次", false); ctx.render(); return; }
          after(ctx.save([{ key: "task:" + id + ":" + k, payload: { t: x.tries.concat(v), ok: new Date().toISOString() } }]));
        });
        return;
      }
      if (act === "t-reset") {
        if (!confirm("清掉 " + id + " 第 " + b.dataset.k + " 題的紀錄，重新輸入？")) return;
        after(ctx.save([{ key: "task:" + id + ":" + b.dataset.k, payload: { t: [] } }]));
        return;
      }
      // 相撲
      if (act === "su-all") { SU.showAll = !SU.showAll; ctx.render(); return; }
      if (act === "su-edit") { SU.focus = b.dataset.key; SU.showAll = false; delete drafts[SU.focus]; ctx.render(); window.scrollTo(0, 0); return; }
      if (act === "bout" || act === "forfeit") {
        const isFinal = key.startsWith("final:"), rec = st[key];
        let d = (drafts[key] || (rec && rec.payload ? (isFinal ? rec.payload.rounds : rec.payload.r) || [] : [])).slice();
        if (act === "forfeit") d = isFinal ? [b.dataset.v, b.dataset.v] : [b.dataset.v, b.dataset.v, b.dataset.v];   // 11/7：預賽缺賽判 3:0
        else { const i = Number(b.dataset.i); if (d[i] === b.dataset.v) d.length = i; else { d[i] = b.dataset.v; d.length = i + 1; } }
        while (isFinal && d.length > 1 && R.boDone(d.slice(0, d.length - 1))) d.pop();
        drafts[key] = d; ctx.render(); return;
      }
      if (act === "bout-undo") { delete drafts[key]; if (SU.focus === key) SU.focus = null; ctx.render(); return; }
      if (act === "bout-clear") { if (confirm("清除這場成績？")) after(ctx.save([{ key, payload: null }]), () => { delete drafts[key]; }); return; }
      if (act === "bout-send") {
        const d = drafts[key], isFinal = key.startsWith("final:"), p = R.tally(d);
        if (!confirm("紅 " + p.red + " : " + p.blue + " 藍\n雙方選手確認後按「確定」送出")) return;
        const payload = isFinal ? (ctx.admin ? Object.assign({}, (st[key] || {}).payload, { rounds: d, adminRounds: true }) : { rounds: d }) : { r: d };
        delete TM[key];
        after(ctx.save([{ key, payload }]), () => { delete drafts[key]; if (SU.focus === key) SU.focus = null; });
        return;
      }
      // 循線
      if (act === "le-pick") {
        if (LE.dirty && !confirm("目前的秒數還沒送出，確定換隊伍？")) return;
        LE.team = b.dataset.v; LE.run = false;
        const cfg = R.cfgOf(st);
        LE.att = 1; for (let a = 1; a <= cfg.lineTries; a++) if (!st["line:" + LE.team + ":" + a]) { LE.att = a; break; }
        leLoad(st); ctx.render(); return;
      }
      if (act === "le-att") { LE.att = Number(b.dataset.v); leLoad(st); ctx.render(); return; }
      if (act === "le-self") {
        if (st["line:" + LE.team + ":" + LE.att] && !ask(LE.team + " 第 " + LE.att + " 次已經有成績，重跑會蓋掉，確定？")) return;
        if (LE.dirty && LE.t.length && !ask("畫面上還有沒送出的秒數，交給選手重跑會清掉，確定？")) return;
        lrOpen(ctx); return;
      }
      if (act === "le-prac") { lrOpen(ctx, true); return; }
      if (act === "le-done") { LE.done = b.dataset.v === "1"; LE.dirty = true; ctx.render(); return; }
      if (act === "le-clear") { LE.t = []; LE.done = false; LE.run = false; LE.dirty = true; ctx.render(); return; }
      if (act === "le-send") {
        const set = R.lineSetOf(st), max = set ? set.laps : 5;
        const t = LE.t.filter((x) => x > 0).slice(0, max).map((x) => Math.round(x * 100) / 100);
        const done = LE.done && t.length >= max;   // 圈數不足就算未完成（跟 rules.lineEval 一致）
        if (!ask(LE.team + " 第 " + LE.att + " 次：" + (t.length ? t.join("、") + " 秒" : "0 圈（秒數 0）") + (done ? "（停在終點線上，完成）" : "（未完成）") + "\n選手確認後按「確定」送出")) return;
        after(ctx.save([{ key: "line:" + LE.team + ":" + LE.att, payload: { t, done } }]), () => { LE.dirty = false; });
      }
    });
    root.addEventListener("input", (e) => {
      const el = e.target, act = el.dataset && el.dataset.act;
      const tc = el.closest("[data-team]"), id = tc && tc.dataset.team;
      if (act === "m-s") { MY[id] = Object.assign({ s: "", c: [] }, MY[id], { s: el.value }); const btn = tc.querySelector('[data-act="m-send"]'); if (btn) btn.disabled = el.value === ""; }
    });
    root.addEventListener("change", (e) => {
      const el = e.target, act = el.dataset && el.dataset.act, st = ctx.state();
      const tc = el.closest("[data-team]"), id = tc && tc.dataset.team;
      if (act === "m-item") {
        const cfg = R.cfgOf(st), d = MY[id] = Object.assign({ s: "", c: [] }, MY[id]);
        const i = Number(el.dataset.i);
        d.c = el.checked ? Array.from(new Set(d.c.concat(i))).sort((a, b) => a - b) : d.c.filter((x) => x !== i);
        const x = R.mysCalc(R.gkOf(id), d.c, d);
        d.s = x ? String(x.s) : String(Math.max(0, Math.min(cfg.mmax, d.c.reduce((s, k) => s + (Number((cfg.items[k] || {}).p) || 0), 0))));
        ctx.render();
      } else if (act === "m-u" || act === "m-f") {
        const d = MY[id] = Object.assign({ s: "", c: [] }, MY[id]);
        d[act === "m-u" ? "u" : "f"] = el.checked;
        const x = R.mysCalc(R.gkOf(id), d.c, d);
        d.s = x ? String(x.s) : d.s;
        ctx.render();
      } else if (act === "le-t") {
        LE.t[Number(el.dataset.k)] = el.value === "" ? 0 : Number(el.value);
        while (LE.t.length && !(LE.t[LE.t.length - 1] > 0)) LE.t.pop();
        LE.dirty = true; ctx.render();
      }
    });
  }
  // 正在輸入（游標在輸入框、碼錶在跑、有沒送出的局數）時，背景更新不要重畫
  const busy = (root) => LE.run || !!document.getElementById("lineRun") || !!document.getElementById("kidOk") || Object.keys(drafts).length > 0 || Object.keys(MY).some((k) => MY[k] && (MY[k].s !== "" || MY[k].edit)) ||
    (document.activeElement && root.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));

  // 12/2 賽事主辦：小朋友確認畫面（取代紙本計分表簽名）。info：{id, what, result, detail}；回傳 Promise<boolean>
  // 按鈕先停 0.6 秒才能按，避免裁判按「送出」的那一下直接點到「我們確認」
  function kidConfirm(info) {
    return new Promise((resolve) => {
      const old = document.getElementById("kidOk");
      if (old) old.remove();
      const t = team(info.id), el = document.createElement("div");
      el.id = "kidOk"; el.className = "kidok"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "請小朋友確認成績");
      el.innerHTML = '<div class="kidbox"><p class="kidh">請小朋友看清楚，對了再按</p>' +
        '<p class="kidteam"><b>' + esc(info.id) + "</b>" + esc(t ? t.name : "") + "</p>" +
        '<p class="kidwhat">' + esc(info.what) + "</p>" +
        '<p class="kidres">' + esc(info.result) + "</p>" +
        (info.detail ? '<p class="kiddetail">' + esc(info.detail).replace(/\n/g, "<br>") + "</p>" : "") +
        '<button type="button" class="kidyes" disabled>我們確認</button><button type="button" class="kidno" disabled>有問題，找裁判</button></div>';
      document.body.appendChild(el);
      const done = (v) => { el.remove(); resolve(v); };
      el.querySelector(".kidyes").onclick = () => done(true);
      el.querySelector(".kidno").onclick = () => done(false);
      setTimeout(() => el.querySelectorAll("button").forEach((x) => { x.disabled = false; }), 600);
    });
  }
  function toast(msg, ok) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
    el.textContent = msg || (ok ? "完成" : "失敗");
    el.className = "show " + (ok ? "ok" : "err");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.className = ""; }, ok ? 2200 : 4500);
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  return { esc, pad, hhmm, hhmmss, f2, SESS, KIND, team, teamHTML, teamText, groupsBy, mysTableHTML, taskTableHTML, sumoStandingsHTML, scheduleHTML, finalsHTML, sumoRankHTML,
    lineTableHTML, lineTargetHTML, groupHTML, drawTableHTML, awardMap, timerHTML, jbcCardHTML, arenaHTML, boutCard, lineEditorHTML, bindEditors, busy, toast, download, kidConfirm, certTagHTML, okTagHTML, drafts, MY, LE, SU, TM };
})();
