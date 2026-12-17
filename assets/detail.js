/* ==========================================================
   detail.js —— 太阳 / 行星详情页
   ----------------------------------------------------------
   页面结构（自上而下）：
     1. 顶部：返回太阳系 + 面包屑（太阳系 / 土星）
     2. 左栏主视觉（实拍影像 + 独立图注）／右栏身份卡
     3. 三个核心数字（带单位与解释）+ 高亮对比卡
     4. 关键数据列表（距离、周期、温度、卫星、成分…）
     5. 趣味问答卡（有 qa 字段时显示）
     6. 科学趣味寓言
     7. 上一颗 / 下一颗
     8. 数据来源页脚（正常文档流，不再贴底）
     9. 「观测历史」折叠区：发现方式与年份放到这里，不占首屏黄金位

   土星有 imgWide（带光环宽幅实拍），主页与详情页共用同一张，
   避免「主页清晰、详情页发糊」的不一致。
   ========================================================== */
(function () {
  const id = document.body.dataset.id;
  const p = (typeof PLANET_MAP !== 'undefined') && PLANET_MAP[id];
  const app = document.getElementById('app');
  if (!app) return;

  if (!p) {
    app.innerHTML =
      '<div class="detail-wrap" style="padding-top:96px">' +
        '<p class="field-value">未找到编号为「' + id + '」的数据。</p>' +
        '<p><a class="back-link" href="index.html">← 返回首页</a></p>' +
      '</div>';
    return;
  }

  document.title = p.nameCn + ' ' + p.nameEn + ' · 环日志';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 工具：hex → rgba ---------- */
  function rgba(hex, alpha) {
    let h = String(hex || '#7fd8ff').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  const theme = p.theme || '#7fd8ff';
  const isStar = p.no === 'STAR';
  const hasImg = !!p.img;

  /* ---------- 工具：拆出「前缀 + 数字 + 后缀」 ---------- */
  function parseNum(v) {
    const m = String(v).match(/^([^\d]*)(\d+(?:,\d{3})*(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    const raw = m[2].replace(/,/g, '');
    const dec = (raw.split('.')[1] || '').length;
    const grouped = m[2].indexOf(',') >= 0 || /^\d{5,}$/.test(m[2]);
    return { pre: m[1], num: parseFloat(raw), dec: dec, suf: m[3], grouped: grouped };
  }

  function format(n, dec, grouped) {
    if (grouped) return n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return n.toFixed(dec);
  }

  /* ---------- 数字滚动 ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.num);
    const dec = parseInt(el.dataset.dec, 10) || 0;
    const pre = el.dataset.pre || '';
    const suf = el.dataset.suf || '';
    const grouped = el.dataset.grouped === '1';

    if (reduceMotion || isNaN(target)) {
      el.textContent = pre + format(target, dec, grouped) + suf;
      return;
    }

    const dur = 1100;
    const t0 = performance.now();
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = pre + format(target * e, dec, grouped) + suf;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = pre + format(target, dec, grouped) + suf;
    }
    requestAnimationFrame(step);
  }

  /* ---------- 三个核心对比数值（带单位与解释） ---------- */
  const stats = p.statAbs || [
    { k: '质量', v: p.mass, u: '倍地球质量（地球 = 1）' },
    { k: '半径', v: p.radius, u: '倍地球半径（地球 = 1）' },
    { k: '表面重力', v: p.gravity, u: '倍地球重力（地球 = 1）' }
  ];

  const statsHtml = stats.map(s => {
    const n = p.statAbs ? null : parseNum(s.v);
    const attr = n
      ? ' data-num="' + n.num + '" data-dec="' + n.dec + '" data-pre="' + n.pre + '" data-suf="' + n.suf + '"' +
        (n.grouped ? ' data-grouped="1"' : '')
      : '';
    const shown = n ? n.pre + format(0, n.dec, n.grouped) + n.suf : s.v;
    const finalLen = n ? (n.pre + format(n.num, n.dec, n.grouped) + n.suf).length : String(s.v).length;
    const wide = finalLen >= 5 ? ' is-wide' : '';
    return '<div class="dp-stat">' +
        '<span class="dp-stat-k">' + s.k + '</span>' +
        '<span class="dp-stat-v' + wide + '"' + attr + '>' + shown + '</span>' +
        '<span class="dp-stat-u">' + s.u + '</span>' +
      '</div>';
  }).join('');

  /* ---------- 高亮对比卡：把最强的科普钩子从长段落里拎出来 ---------- */
  const hook = p.hook
    ? '<aside class="dp-hook">' +
        '<p class="dp-hook-k">KEY FACT · 关键对比</p>' +
        '<p class="dp-hook-v">' + p.hook.t + '</p>' +
        '<p class="dp-hook-n">' + p.hook.n + '</p>' +
      '</aside>'
    : '';

  /* ---------- 关键数据列表：真正决定「这颗星是什么」的几项 ---------- */
  const rows = [
    ['距太阳平均距离', p.dist],
    ['公转周期', p.revolution],
    ['自转周期', p.rotation],
    ['温度', p.temp],
    [p.ringLabel || '光环跨度', p.ringSpan],
    ['已知卫星', p.moons],
    ['大气成分', p.atmos],
    ['内部结构', p.inside],
    ['磁场', p.field],
    ['特殊现象', p.special]
  ].filter(r => r[1]);

  const rowsHtml = rows.map((r, i) =>
    '<div class="dp-row" style="animation-delay:' + (0.24 + i * 0.05).toFixed(2) + 's">' +
        '<span class="dp-k">' + r[0] + '</span>' +
        '<span class="dp-v">' + r[1] + '</span>' +
      '</div>'
  ).join('');

  /* ---------- 观测历史：发现方式 / 年份收进折叠区 ---------- */
  const history = (p.method || p.year)
    ? '<details class="dp-history">' +
        '<summary>观测历史<span>发现方式与年份</span></summary>' +
        '<div class="dp-history-body">' +
          (p.method ? '<div class="dp-row"><span class="dp-k">发现方式</span><span class="dp-v">' + p.method + '</span></div>' : '') +
          (p.year ? '<div class="dp-row"><span class="dp-k">发现年份</span><span class="dp-v">' + p.year + '</span></div>' : '') +
        '</div>' +
      '</details>'
    : '';

  /* ---------- 趣味问答卡 ---------- */
  const qa = p.qa
    ? '<aside class="dp-qa">' +
        '<p class="dp-qa-k">Q &amp; A · 一个问题</p>' +
        '<p class="dp-qa-q">' + p.qa.q + '</p>' +
        '<p class="dp-qa-a">' + p.qa.a + '</p>' +
      '</aside>'
    : '';

  /* ---------- 科学趣味寓言 ---------- */
  const fable = p.fable
    ? '<section class="dp-fable">' +
        '<p class="dp-fable-k">SCIENCE FABLE · 科学趣味寓言</p>' +
        '<h2 class="dp-fable-t">《' + p.fable.t + '》</h2>' +
        '<p class="dp-fable-p">' + p.fable.p + '</p>' +
      '</section>'
    : '';

  /* ---------- 主视觉：土星用「球体 + 三维光环」模型，其余用自转球体 ---------- */
  let visualHtml;
  if (p.ringModel) {
    visualHtml =
      '<div class="dp-orbwrap dp-ringwrap">' +
        '<span class="sat-model dp-sat">' +
          '<span class="ring-plane ring-back" aria-hidden="true"></span>' +
          '<span class="orb sat-ball"><span class="shade"></span></span>' +
          '<span class="ring-plane ring-front" aria-hidden="true"></span>' +
        '</span>' +
      '</div>';
  } else if (p.imgWide) {
    visualHtml =
      '<figure class="dp-figure">' +
        '<img class="dp-wide" src="' + p.imgWide + '" alt="' + p.nameCn + '与光环实拍影像" loading="eager" />' +
      '</figure>';
  } else {
    const orbClass = 'orb orb-lg' + (hasImg ? ' has-photo' : '');
    const orbVars =
      '--c-base:' + p.color.base + ';--c-b1:' + p.color.b1 + ';--c-b2:' + p.color.b2 +
      ';--c-b3:' + p.color.b3 + ';--c-glow:' + rgba(theme, 0.42) + ';--spin:18s';
    const texHtml = hasImg
      ? '<span class="tex" style="background-image:url(' + p.img + ');--texT:16s"></span>'
      : '';
    visualHtml =
      '<div class="dp-orbwrap">' +
        '<span class="' + orbClass + '" style="' + orbVars + '">' +
          texHtml + '<span class="surface"></span><span class="shade"></span>' +
        '</span>' +
      '</div>';
  }

  const credit = p.credit ? '<p class="dp-credit">' + p.credit + '</p>' : '';

  /* ---------- 上一颗 / 下一颗 ---------- */
  const list = (typeof ALL_BODIES !== 'undefined' && ALL_BODIES.length) ? ALL_BODIES : [p];
  const idx = list.findIndex(b => b.id === p.id);
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];
  const pager =
    '<nav class="dp-pager" aria-label="相邻天体">' +
      '<a class="dp-pager-item is-prev" href="' + prev.id + '.html">' +
        '<span class="dp-pager-k">← 上一颗</span>' +
        '<span class="dp-pager-n">' + prev.nameCn + '</span>' +
      '</a>' +
      '<a class="dp-pager-item is-home" href="index.html">返回太阳系</a>' +
      '<a class="dp-pager-item is-next" href="' + next.id + '.html">' +
        '<span class="dp-pager-k">下一颗 →</span>' +
        '<span class="dp-pager-n">' + next.nameCn + '</span>' +
      '</a>' +
    '</nav>';

  app.innerHTML =
    '<div class="dp" style="--theme:' + theme + ';--theme-soft:' + rgba(theme, 0.20) + ';--theme-line:' + rgba(theme, 0.55) + '">' +
      '<div class="dp-aurora" aria-hidden="true"></div>' +

      '<div class="dp-topbar">' +
        '<a class="back-link" href="index.html">← 返回太阳系</a>' +
        '<p class="dp-crumb"><a href="index.html">环日志</a><span>/</span>太阳系<span>/</span>' + p.nameCn + '</p>' +
      '</div>' +

      '<main class="dp-grid">' +
        '<section class="dp-visual">' +
          visualHtml +
          '<div class="dp-visual-meta">' +
            '<p class="dp-visual-cap">' + p.nameEn + ' / ' + (isStar ? 'STAR' : 'NO.' + p.no) + '</p>' +
            credit +
          '</div>' +
        '</section>' +

        '<section class="dp-info">' +
          '<p class="dp-no">' + (isStar ? 'STAR — ' : 'NO. ' + p.no + ' — ') + p.type + '</p>' +
          '<h1 class="dp-title">' + p.nameCn + '<span>' + p.nameEn + '</span></h1>' +
          (p.tagline ? '<p class="dp-tagline">' + p.tagline + '</p>' : '') +

          '<div class="dp-stats">' + statsHtml + '</div>' +
          hook +

          '<div class="dp-fields">' + rowsHtml + '</div>' +
          history +
          qa +
          fable +
        '</section>' +
      '</main>' +

      pager +

      '<footer class="dp-foot">' +
        '<p>数据来源：NASA / JPL 行星事实表（Planetary Fact Sheet）、NASA Sun Fact Sheet 与 NASA 各探测器公开资料；' +
        '数值为四舍五入后的公开测量值，对比数值均以地球为 1。卫星数量随新发现持续增加，已注明统计年份。</p>' +
      '</footer>' +
    '</div>';

  /* ---------- 启动数字滚动 ---------- */
  document.querySelectorAll('.dp-stat-v[data-num]').forEach((el, i) => {
    if (reduceMotion) { countUp(el); return; }
    setTimeout(() => countUp(el), 260 + i * 130);
  });
})();