/* ==========================================================
   main.js —— 首页：太阳系轨道动画（视觉升级版）
   ----------------------------------------------------------
   1. 轨道用「宽高不等的圆角环」绘制椭圆，纯 CSS，无需 SVG；
   2. 行星位置每帧改写 transform:translate3d()，只走合成层；
   3. 渲染节流到约 40fps，页面切后台自动暂停；
   4. 悬停行星 → 点亮其轨道、淡化其余轨道；
   5. 底部滑块实时调节公转速度，默认 1.0×；
   6. 公转周期用开普勒第三定律 T ∝ au^1.5 求得，再压缩到可观看时长。
   ========================================================== */
(function () {
  const stage = document.getElementById('stage');
  const layer = document.getElementById('orbitLayer');
  if (!stage || !layer || typeof PLANETS === 'undefined') return;

  /* ---------- 参数 ---------- */
  const FPS = 40;
  const YEAR_SEC = 46;          // 地球公转一圈的基准秒数（1.0× 时）
  const T_EXP = 0.42;           // 周期压缩指数
  const BASE_STAGE = 620;       // 行星直径的设计基准宽度
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AU_MIN = 0.387, AU_MAX = 30.07;

  let speed = 1;                // 全局公转速度倍率，由底部滑块控制

  /* 轨道配色：由内到外 青蓝 → 淡紫 */
  const ORBIT_TONES = [
    '143,224,255', '154,212,255', '143,208,255', '168,200,255',
    '185,194,255', '198,184,255', '207,176,255', '217,168,255'
  ];

  /* 轨道半径映射：真实 AU 跨度太大，用幂函数压缩到画面可容纳的区间 */
  function radiusRatio(au) {
    const lo = Math.pow(AU_MIN, 0.45);
    const hi = Math.pow(AU_MAX, 0.45);
    return 0.25 + 0.68 * (Math.pow(au, 0.45) - lo) / (hi - lo);
  }

  /* ---------- 构建场景 ---------- */
  let items = [];               // { el, orbit, a, b, angle, omega }
  let W = 0;

  function build() {
    W = stage.clientWidth;

    // 重建前清空（窗口缩放会触发）
    layer.querySelectorAll('.orbit, .planet').forEach(n => n.remove());
    items = [];

    PLANETS.forEach((p, i) => {
      const o = p.orbit;
      if (!o) return;

      const a = (W / 2) * radiusRatio(o.au);      // 半长轴
      const b = a * (0.64 - o.ecc * 0.4);         // 半短轴：轨道倾斜的透视感

      /* 行星直径随舞台放大，限制 0.95~1.7 倍 */
      const scale = Math.max(0.95, Math.min(1.7, W / BASE_STAGE));
      const size = Math.round(o.size * scale);

      /* 1) 轨道环：统一极细虚线，只留一层极淡的青蓝辉光 */
      const tone = ORBIT_TONES[i % ORBIT_TONES.length];
      const orbit = document.createElement('div');
      orbit.className = 'orbit';
      orbit.style.width = (a * 2).toFixed(1) + 'px';
      orbit.style.height = (b * 2).toFixed(1) + 'px';
      orbit.style.setProperty('--og', 'rgba(' + tone + ',0.30)');
      layer.appendChild(orbit);

      /* 2) 行星：<a> 元素，保留原生跳转与键盘可达性 */
      const link = document.createElement('a');
      link.className = 'planet';
      link.href = p.id + '.html';
      link.setAttribute('aria-label', p.nameCn + ' ' + p.nameEn + '：查看详情');
      link.style.setProperty('--size', size + 'px');
      link.style.setProperty('--c-base', p.color.base);
      link.style.setProperty('--c-b1', p.color.b1);
      link.style.setProperty('--c-b2', p.color.b2);
      link.style.setProperty('--c-b3', p.color.b3);
      link.style.setProperty('--c-glow', p.color.glow);
      link.style.setProperty('--spin', (5 + i * 1.6).toFixed(1) + 's');

      // 土星环：后半在球体之后，前半叠在球体之上
      const ringBack = p.id === 'saturn' ? '<span class="ring"></span>' : '';
      const ringFront = p.id === 'saturn' ? '<span class="ring ring-front"></span>' : '';

      link.innerHTML =
        ringBack +
        '<span class="orb"><span class="surface"></span></span>' +
        ringFront +
        '<span class="tip"><b>' + p.nameCn + '</b><i>' + p.nameEn + '</i></span>';

      /* 悬停 / 聚焦：点亮对应轨道，淡化其余轨道（同时也代表用户已找到目标，收走引导） */
      const on = () => {
        orbit.classList.add('is-active');
        stage.classList.add('is-hovering');
        stopGuide();
      };
      const off = () => {
        orbit.classList.remove('is-active');
        stage.classList.remove('is-hovering');
      };
      link.addEventListener('pointerenter', on);
      link.addEventListener('pointerleave', off);
      link.addEventListener('focus', on);
      link.addEventListener('blur', off);

      layer.appendChild(link);

      /* 3) 运动参数：开普勒第三定律，再压缩到可观看时长 */
      const period = Math.pow(o.au, 1.5);
      const omega = (Math.PI * 2) / (YEAR_SEC * Math.pow(period, T_EXP));

      items.push({
        el: link,
        orbit,
        a, b, size,
        angle: i * 2.35,        // 初始相位错开，避免连成一条直线
        omega
      });
    });

    render(0);
  }

  /* ---------- 逐帧渲染 ---------- */
  function render(dtSec) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      it.angle += it.omega * speed * dtSec;
      const x = it.a * Math.cos(it.angle);
      const y = it.b * Math.sin(it.angle);
      it.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    }

    /* 引导光环跟着被指引的那颗行星走 */
    if (guideEl) {
      const g = items[guideIdx];
      if (g) {
        guideEl.style.transform = 'translate3d(' +
          (g.a * Math.cos(g.angle)).toFixed(1) + 'px,' +
          (g.b * Math.sin(g.angle)).toFixed(1) + 'px,0)';
      }
    }
  }

  /* ---------- 动画循环（节流 + 后台暂停） ---------- */
  const FRAME = 1000 / FPS;
  let rafId = 0, last = 0, acc = 0;

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (!last) last = now;
    let dt = now - last;
    last = now;
    if (dt > 120) dt = 120;           // 从后台切回的跳变保护
    acc += dt;
    if (acc < FRAME) return;
    render(acc / 1000);
    acc = 0;
  }

  function start() {
    if (reduceMotion || rafId) return;
    last = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });

  /* ---------- 底部速度滑块 ---------- */
  const slider = document.getElementById('speed');
  const output = document.getElementById('speedOut');
  if (slider) {
    const sync = () => {
      speed = Number(slider.value) || 1;
      if (output) output.textContent = speed.toFixed(1) + '×';
    };
    slider.addEventListener('input', sync);
    sync();
  }

  /* ---------- 窗口尺寸变化：重建轨道（防抖） ---------- */
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 180);
  });

  /* ---------- 点击引导：光环在行星之间巡游 ---------- */
  const GUIDE_STEP = 2400;      // 每颗行星停留时长（ms）
  const GUIDE_ROUNDS = 3;       // 巡游轮数，走完自动收走
  let guideEl = null, guideIdx = 1, guideStep = 0, guideTimer = 0;

  function applyGuideSize() {
    const it = items[guideIdx];
    if (it && guideEl) guideEl.style.setProperty('--gsize', Math.max(26, it.size + 22) + 'px');
  }

  function tickGuide() {
    if (!guideEl) return;
    guideStep++;
    if (guideStep > GUIDE_ROUNDS * items.length) { stopGuide(); return; }
    /* 先淡出，再换到下一颗，避免位置瞬移太跳 */
    guideEl.style.opacity = '0';
    setTimeout(() => {
      guideIdx = (guideIdx + 1) % items.length;
      applyGuideSize();
      if (guideEl) guideEl.style.opacity = '1';
    }, 200);
  }

  function stopGuide() {
    if (guideTimer) { clearInterval(guideTimer); guideTimer = 0; }
    if (guideEl) { guideEl.remove(); guideEl = null; }
  }

  function startGuide() {
    if (reduceMotion || guideEl || items.length < 2) return;
    guideEl = document.createElement('span');
    guideEl.className = 'guide-ring';
    layer.appendChild(guideEl);
    applyGuideSize();
    render(0);                                   // 先把它摆到目标行星上
    guideTimer = setInterval(tickGuide, GUIDE_STEP);
    stage.addEventListener('pointerdown', stopGuide, { once: true });
  }

  /* ---------- 启动 ---------- */
  build();
  start();
  startGuide();
})();
