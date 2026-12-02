// JBC 台中站 1213：JBC 場地裁判「今天的重點」精簡卡（12/2 賽事主辦：每次登入直接顯示、內容精簡、一個手機畫面內）
// 工作人員專區（index.html／app.js）和計分系統裁判頁（score/judge.html）共用這一份。要改內容只改下面 JUDGE_BRIEF。
// 連結路徑以 staff-site 資料夾為準（這支檔案自己算出網站根目錄，score/ 底下用也對）。
window.JUDGE_BRIEF = {
  title: "JBC 場地裁判・今天的重點",
  items: [
    "地圖整天<b>正面朝上</b>，不翻面。",
    "每次計分（基礎題、神秘題、啟蒙／探索）都要<b>請小朋友按「我們確認」</b>才算送出。",
    "<b>主持人廣播後</b>才拆神秘題信封。",
    "隨機擺放由裁判<b>用手擺</b>；距離、高度裁判自己量。",
    "頒獎看隊伍上的「<b>✔ 發證書</b>」：過關隊交證書 → 帶到頒獎背景領獎牌 → 裁判幫隊伍拍照。沒過的「只領獎牌」也一起去領獎牌。",
    "全部人<b>下午 16:30–17:00 簽退</b>（只做上午也等到下午）。",
  ],
  links: [
    ["看完整裁判手冊（PDF）", "judge-handbook.pdf"],
    ["看今年題目（要登入）", "tasks.html"],
  ],
  closeText: "我知道了",
};

(function () {
  "use strict";
  const me = document.currentScript && document.currentScript.src;
  const base = me ? me.replace(/[^/]*$/, "") : "";
  const CSS = ".jbrief{position:fixed;inset:0;z-index:30;background:rgba(10,20,35,.78);display:flex;align-items:center;justify-content:center;padding:10px}" +
    ".jbrief .jb-box{background:#fff;color:#1d2733;border-radius:14px;width:100%;max-width:440px;max-height:96vh;overflow:auto;padding:14px 16px 12px;font-family:'Microsoft JhengHei','PingFang TC','Noto Sans TC',sans-serif;line-height:1.5}" +
    ".jbrief h2{margin:0 26px 6px 0;font-size:19px;color:#12355b}" +
    ".jbrief ol{margin:0;padding-left:22px;font-size:15.5px}.jbrief li{margin:5px 0}.jbrief b{color:#b42a22}" +
    ".jbrief .jb-links{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 0 4px;font-size:15px}.jbrief .jb-links a{color:#2f6bd8;font-weight:700}" +
    ".jbrief .jb-ok{display:block;width:100%;margin-top:8px;font:inherit;font-weight:700;font-size:17px;padding:11px;border:0;border-radius:10px;background:#12355b;color:#fff;cursor:pointer}" +
    ".jbrief .jb-x{position:absolute;right:10px;top:8px;background:none;border:0;font-size:26px;line-height:1;color:#5e6b78;cursor:pointer;padding:4px 8px}" +
    ".jbrief .jb-in{position:relative}";
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SEEN = "jbc1213-judge-brief-seen";
  // show({ once: true })：同一個分頁只自動跳一次（重新整理、從題目頁回來不再跳）；不帶 once＝每次都跳（按「登入」時）
  function show(opt) {
    opt = opt || {};
    try { if (opt.once && sessionStorage.getItem(SEEN)) return; sessionStorage.setItem(SEEN, "1"); } catch (e) {}
    const B = window.JUDGE_BRIEF;
    if (!document.getElementById("jbriefCss")) { const s = document.createElement("style"); s.id = "jbriefCss"; s.textContent = CSS; document.head.appendChild(s); }
    const old = document.getElementById("jbrief"); if (old) old.remove();
    const el = document.createElement("div");
    el.id = "jbrief"; el.className = "jbrief"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", B.title);
    el.innerHTML = '<div class="jb-box jb-in"><button type="button" class="jb-x" aria-label="關閉">×</button><h2>' + esc(B.title) + "</h2><ol>" +
      B.items.map((t) => "<li>" + t + "</li>").join("") + '</ol><div class="jb-links">' +
      B.links.map(([t, href]) => '<a href="' + esc(base + href) + '" target="_blank" rel="noopener">' + esc(t) + " →</a>").join("") +
      '</div><button type="button" class="jb-ok">' + esc(B.closeText) + "</button></div>";
    document.body.appendChild(el);
    const close = () => el.remove();
    el.querySelector(".jb-x").onclick = close;
    el.querySelector(".jb-ok").onclick = close;
    el.addEventListener("click", (e) => { if (e.target === el) close(); });
  }
  window.JUDGE_BRIEF.show = show;
})();
