/* ==========================================================
   detail.js —— 行星详情页（HUD 全息风格）
   ----------------------------------------------------------
   设计要点：
   1. 不再使用大块实心面板，改为「左侧巨型行星 + 右侧悬浮数据」两栏；
   2. 数据块由极小的灰暗标签 + 巨大的发光数字组成，只靠细线与留白分隔；
   3. 每颗行星从 planets.js 读取 theme 主题色，用于辉光、细线、背景光晕；
   4. 页面加载时数字从 0 滚动到真实值（尊重 reduce-motion 设置）。

   新增行星：只需在 planets.js 里加 theme 字段，本文件无需改动。
   ========================================================== */
(function () {
  const id = document.body.dataset.id;
  const p = (typeof PLANET_MAP !== 'undefined') && PLANET_MAP[id];
  const app = document.getElementById('app');
  if (!app) return;

  if (!p) {
    app.innerHTML =
      '<div class="detail-wrap" style="padding-top:96px">' +
        '<p class="field-value">未找到编号为「' + id + '」的行星数据。</p>' +
        '<p><a class="back-link" href="index.html">← 返回首页</a></p>' +
      '</div>';
    return;
  }

  document.title = p.nameCn + ' ' + p.nameEn + ' · 行星科普';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 工具：hex → rgba，用于主题色透明变体 ---------- */
  function rgba(hex, alpha) {
    let h = String(hex || '#7fd8ff').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  const theme = p.theme || '#7fd8ff';

  /* ---------- 工具：拆出「前缀 + 数字 + 后缀」，兼容 ≥1.27 / 317.8 / 0.055 ---------- */
  function parseNum(v) {
    const m = String(v).match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    const dec = (m[2].split('.')[1] || '').length;
    return { pre: m[1], num: parseFloat(m[2]), dec: dec, suf: m[3] };
  }

  /* ---------- 数字滚动：0 → 目标值，easeOutCubic ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.num);
    const dec = parseInt(el.dataset.dec, 10) || 0;
    const pre = el.dataset.pre || '';
    const suf = el.dataset.suf || '';

    if (reduceMotion || isNaN(target)) {
      el.textContent = pre + target.toFixed(dec) + suf;
      return;
    }

    const dur = 900;
    const t0 = performance.now();
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);          // 先快后慢
      el.textContent = pre + (target * e).toFixed(dec) + suf;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = pre + target.toFixed(dec) + suf;
    }
    requestAnimationFrame(step);
  }

  /* ---------- 三个核心对比数值 ---------- */
  const stats = [
    { k: '质量', v: p.mass },
    { k: '半径', v: p.radius },
    { k: '表面重力', v: p.gravity }
  ];

  const statsHtml = stats.map(s => {
    const n = parseNum(s.v);
    // 有数字时才挂 data-* 让 JS 做滚动，否则直接显示原文
    const attr = n
      ? ` data-num="${n.num}" data-dec="${n.dec}" data-pre="${n.pre}" data-suf="${n.suf}"`
      : '';
    const shown = n ? n.pre + '0' + n.suf : s.v;
    return `<div class="dp-stat">
        <span class="dp-stat-k">${s.k}</span>
        <span class="dp-stat-v"${attr}>${shown}</span>
        <span class="dp-stat-u">地球 = 1</span>
      </div>`;
  }).join('');

  /* ---------- 六个文本字段 ---------- */
  const rows = [
    ['发现方式', p.method],
    ['发现年份', p.year],
    ['自转周期', p.rotation],
    ['公转周期', p.revolution],
    ['化学特征', p.chemistry],
    ['物理特征', p.physics]
  ];

  const rowsHtml = rows.map((r, i) =>
    `<div class="dp-row" style="animation-delay:${(0.30 + i * 0.06).toFixed(2)}s">
        <span class="dp-k">${r[0]}</span>
        <span class="dp-v">${r[1]}</span>
      </div>`
  ).join('');

  /* ---------- 主视觉：土星环前后分段，其余行星只有球体 ---------- */
  const ringBack = p.id === 'saturn' ? '<span class="ring"></span>' : '';
  const ringFront = p.id === 'saturn' ? '<span class="ring ring-front"></span>' : '';

  app.innerHTML = `
    <div class="hud tl fade-up d1"><div class="panel"><b>SOLAR SYSTEM</b><br />OBJECT / ${p.no}</div></div>
    <div class="hud br fade-up d2"><div class="panel">${p.type}<br />DATA SHEET</div></div>

    <div class="dp" style="--theme:${theme};--theme-soft:${rgba(theme, 0.20)};--theme-line:${rgba(theme, 0.55)}">
      <div class="dp-aurora" aria-hidden="true"></div>

      <div class="dp-back">
        <a class="back-link" href="index.html">← 返回太阳系</a>
      </div>

      <main class="dp-grid">
        <section class="dp-visual">
          <div class="dp-orbwrap" style="--c-base:${p.color.base};--c-b1:${p.color.b1};--c-b2:${p.color.b2};--c-b3:${p.color.b3};--c-glow:${rgba(theme, 0.55)};--spin:18s">
            ${ringBack}
            <span class="orb orb-lg"><span class="surface"></span></span>
            ${ringFront}
          </div>
          <p class="dp-visual-cap">${p.nameEn} / NO.${p.no}</p>
        </section>

        <section class="dp-info">
          <p class="dp-no">NO. ${p.no} — ${p.type}</p>
          <h1 class="dp-title">${p.nameCn}<span>${p.nameEn}</span></h1>

          <div class="dp-stats">${statsHtml}</div>
          <div class="dp-fields">${rowsHtml}</div>

          <p class="dp-source">
            数据来源：NASA/JPL 行星事实表（Planetary Fact Sheet）；数值为四舍五入后的公开测量值。
            标注「暂无精确测量数据」的项表示目前缺乏可靠测量结果。
          </p>
        </section>
      </main>
    </div>`;

  /* ---------- 启动数字滚动：逐个错开，避免同时跳动 ---------- */
  document.querySelectorAll('.dp-stat-v[data-num]').forEach((el, i) => {
    if (reduceMotion) { countUp(el); return; }
    setTimeout(() => countUp(el), 260 + i * 130);
  });
})();
