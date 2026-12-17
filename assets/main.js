/* ==========================================================
   main.js —— 首页：太阳系轨道动画（可读性版本）
   ----------------------------------------------------------
   相比上一版新增：
   1. 每颗行星带常驻名称标签（内圈两颗默认收起，悬停展开），
      标签会自动左右翻转，并用一条引线连到球体，避免压住别的行星；
   2. 悬停/聚焦：球体放大 1.12 + 高亮环 + 浮出「名称 + 一句话」卡片；
   3. 底部行星导航条：小头像 + 名称，点击直达详情页，悬停同步高亮轨道；
   4. 控制栏：播放/暂停、公转速度、名称开关、重置视角；
   5. 轨道加一层缓慢旋转的虚线，暗示公转方向；
   6. 渲染仍节流到约 40fps，页面切后台自动暂停。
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

  /* 一句话简介：悬停卡片里用，避免和详情页的长文案重复 */
  const DESC = {
    mercury: '最小、跑得最快',
    venus: '最热的行星',
    earth: '唯一已知生命家园',
    mars: '红色沙漠星球',
    jupiter: '太阳系最大行星',
    saturn: '光环之王',
    uranus: '躺着自转',
    neptune: '风速最快的冰巨星'
  };

  /* 内圈两颗默认收起名称，避免挤在一起 */
  const INNER = { mercury: true, venus: true };

  let speed = 1;
  let playing = true;
  let labelsOn = true;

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
  let items = [];               // { el, orbit, a, b, angle0, angle, omega, id }
  let W = 0;

  function build() {
    W = stage.clientWidth;

    layer.querySelectorAll('.orbit, .planet, .orbit-flow').forEach(n => n.remove());
    items = [];

    PLANETS.forEach((p, i) => {
      const o = p.orbit;
      if (!o) return;

      const a = (W / 2) * radiusRatio(o.au);
      const b = a * (0.64 - o.ecc * 0.4);

      const scale = Math.max(0.95, Math.min(1.7, W / BASE_STAGE));
      const size = Math.round(o.size * scale);

      /* 1) 轨道：静态虚线（CSS 里还叠了一层缓慢旋转的虚线，暗示方向） */
      const tone = ORBIT_TONES[i % ORBIT_TONES.length];
      const orbit = document.createElement('div');
      orbit.className = 'orbit';
      orbit.style.width = (a * 2).toFixed(1) + 'px';
      orbit.style.height = (b * 2).toFixed(1) + 'px';
      orbit.style.setProperty('--og', 'rgba(' + tone + ',0.30)');
      orbit.style.setProperty('--flow-dur', (26 + i * 8) + 's');
      layer.appendChild(orbit);

      /* 2) 行星本体 */
      const link = document.createElement('a');
      link.className = 'planet' + (INNER[p.id] ? ' is-inner' : '');
      link.href = p.id + '.html';
      link.dataset.id = p.id;
      link.setAttribute('aria-label', p.nameCn + ' ' + p.nameEn + '：' + (DESC[p.id] || '') + '，查看详情');
      link.style.setProperty('--size', size + 'px');
      link.style.setProperty('--c-base', p.color.base);
      link.style.setProperty('--c-b1', p.color.b1);
      link.style.setProperty('--c-b2', p.color.b2);
      link.style.setProperty('--c-b3', p.color.b3);
      link.style.setProperty('--c-glow', p.color.glow);
      link.style.setProperty('--spin', (5 + i * 1.6).toFixed(1) + 's');

      /* 土星：球体 + 三维光环（环分前后两层，球压住后半环、前半环压住球），
         整颗球带环一起绕竖直轴缓慢转，看起来就是自转带动光环 */
      const isRing = !!p.ringModel;
      if (isRing) link.classList.add('has-ring');

      const ringBack = isRing ? '<span class="ring-plane ring-back" aria-hidden="true"></span>' : '';
      const ringFront = isRing ? '<span class="ring-plane ring-front" aria-hidden="true"></span>' : '';
      const ballCls = 'orb' + (isRing ? ' sat-ball' : '');

      link.innerHTML =
        '<span class="sat-model">' +
          ringBack +
          '<span class="' + ballCls + '"><span class="tex"></span><span class="surface"></span><span class="shade"></span></span>' +
          ringFront +
        '</span>' +
        '<span class="halo" aria-hidden="true"></span>' +
        '<span class="plabel"><b>' + p.nameCn + '</b></span>' +
        '<span class="tip">' +
          '<b>' + p.nameCn + '</b>' +
          '<i>' + p.nameEn + '</i>' +
          (DESC[p.id] ? '<em>' + DESC[p.id] + '</em>' : '') +
        '</span>';

      /* 球体贴实拍图：图片放大后缓慢横移，圆形裁剪让边缘始终不露空 = 自转
         土星不走贴图（它的球面用 CSS 云带渲染，见 .sat-ball） */
      if (p.img && !p.ringModel) {
        const orbEl = link.querySelector('.orb');
        const texEl = link.querySelector('.tex');
        if (orbEl && texEl) {
          orbEl.classList.add('has-photo');
          texEl.style.backgroundImage = 'url(' + p.img + ')';
          /* 转一圈 13~25 秒，按行星序号错开，避免八颗同频 */
          texEl.style.setProperty('--texT', (7 + i * 0.9).toFixed(1) + 's');
        }
      }

      /* 悬停 / 聚焦：点亮对应轨道，淡化其余轨道 */
      const on = () => {
        orbit.classList.add('is-active');
        stage.classList.add('is-hovering');
        link.classList.add('is-hot');
        stopGuide();
      };
      const off = () => {
        orbit.classList.remove('is-active');
        stage.classList.remove('is-hovering');
        link.classList.remove('is-hot');
      };
      link.addEventListener('pointerenter', on);
      link.addEventListener('pointerleave', off);
      link.addEventListener('focus', on);
      link.addEventListener('blur', off);

      layer.appendChild(link);

      /* 3) 运动参数：开普勒第三定律，再压缩到可观看时长 */
      const period = Math.pow(o.au, 1.5);
      const omega = (Math.PI * 2) / (YEAR_SEC * Math.pow(period, T_EXP));
      const angle0 = i * 2.35;      // 初始相位错开，避免连成一条直线

      items.push({
        el: link,
        orbit,
        a, b, size,
        angle0,
        angle: angle0,
        omega,
        id: p.id
      });
    });

    render(0);
    syncNav();
  }

  /* 标签左右翻转 + 上下错位：
     右半圈把名字放到左边，避免飞出舞台；
     行星跑到轨道上半部时名字朝上、下半部朝下，减少和邻近行星的名字叠在一起。 */
  function placeLabel(it, x, y) {
    const right = x >= 0;
    if (it.el.classList.contains('flip') !== right) {
      it.el.classList.toggle('flip', right);
    }
    const above = y < 0;
    if (it.el.classList.contains('lbl-up') !== above) {
      it.el.classList.toggle('lbl-up', above);
      it.el.classList.toggle('lbl-down', !above);
    }
  }

  /* ---------- 逐帧渲染 ---------- */
  function render(dtSec) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (playing) it.angle += it.omega * speed * dtSec;
      const x = it.a * Math.cos(it.angle);
      const y = it.b * Math.sin(it.angle);
      it.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      placeLabel(it, x, y);
    }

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
    if (dt > 120) dt = 120;
    acc += dt;
    if (acc < FRAME) return;
    render(acc / 1000);
    acc = 0;
  }

  /* 公转是本站的核心内容，不随「减少动态效果」偏好停止；
     该偏好只用于关闭装饰性动画（引导光环、数字滚动）。 */
  function start() {
    if (rafId) return;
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
  /* 从 bfcache / 后台恢复时再兜一次，避免循环被浏览器冻结后再也不动 */
  window.addEventListener('pageshow', () => { if (!document.hidden) start(); });
  window.addEventListener('focus', () => { if (!document.hidden) start(); });

  /* ---------- 控制栏：播放/暂停 · 速度 · 名称 · 重置 ---------- */
  const slider = document.getElementById('speed');
  const output = document.getElementById('speedOut');
  const playBtn = document.getElementById('playBtn');
  const labelBtn = document.getElementById('labelBtn');
  const resetBtn = document.getElementById('resetBtn');

  if (slider) {
    const sync = () => {
      speed = Number(slider.value) || 1;
      if (output) output.textContent = speed.toFixed(1) + '×';
    };
    slider.addEventListener('input', sync);
    sync();
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.setAttribute('aria-pressed', String(!playing));
      const lbl = playBtn.querySelector('.lbl');
      const ico = playBtn.querySelector('.ico');
      if (lbl) lbl.textContent = playing ? '暂停' : '播放';
      if (ico) ico.textContent = playing ? '❚❚' : '▶';
      stage.classList.toggle('is-paused', !playing);
      if (!playing) stopGuide();
    });
  }

  if (labelBtn) {
    labelBtn.setAttribute('aria-pressed', 'true');
    labelBtn.addEventListener('click', () => {
      labelsOn = !labelsOn;
      document.body.classList.toggle('hide-labels', !labelsOn);
      labelBtn.setAttribute('aria-pressed', String(labelsOn));
      labelBtn.textContent = '名称 ' + (labelsOn ? '开' : '关');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      items.forEach(it => { it.angle = it.angle0; });
      if (slider) { slider.value = '1'; speed = 1; if (output) output.textContent = '1.0×'; }
      if (!playing && playBtn) playBtn.click();
      render(0);
    });
  }

  /* ---------- 底部行星导航条 ---------- */
  const nav = document.getElementById('planetNav');

  function syncNav() {
    if (!nav || typeof ALL_BODIES === 'undefined') return;
    nav.innerHTML = ALL_BODIES.map(b => {
      const dot = b.img
        ? '<span class="nav-orb" style="background-image:url(' + b.img + ')"></span>'
        : '<span class="nav-orb"></span>';
      return '<a class="nav-item" href="' + b.id + '.html" data-id="' + b.id + '">' +
        dot + '<span class="nav-name">' + b.nameCn + '</span></a>';
    }).join('');

    nav.querySelectorAll('.nav-item').forEach(a => {
      const id = a.dataset.id;
      const it = items.find(x => x.id === id);
      const hoverOn = () => {
        if (!it) return;
        it.orbit.classList.add('is-active');
        stage.classList.add('is-hovering');
        it.el.classList.add('is-hot');
      };
      const hoverOff = () => {
        if (!it) return;
        it.orbit.classList.remove('is-active');
        stage.classList.remove('is-hovering');
        it.el.classList.remove('is-hot');
      };
      a.addEventListener('pointerenter', hoverOn);
      a.addEventListener('pointerleave', hoverOff);
      a.addEventListener('focus', hoverOn);
      a.addEventListener('blur', hoverOff);
    });
  }

  /* ---------- 窗口尺寸变化：重建（防抖） ---------- */
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 180);
  });

  /* ---------- 点击引导：光环在行星之间巡游 ---------- */
  const GUIDE_STEP = 2400;
  const GUIDE_ROUNDS = 3;
  let guideEl = null, guideIdx = 1, guideStep = 0, guideTimer = 0;

  function applyGuideSize() {
    const it = items[guideIdx];
    if (it && guideEl) guideEl.style.setProperty('--gsize', Math.max(26, it.size + 22) + 'px');
  }

  function tickGuide() {
    if (!guideEl) return;
    guideStep++;
    if (guideStep > GUIDE_ROUNDS * items.length) { stopGuide(); return; }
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
    render(0);
    guideTimer = setInterval(tickGuide, GUIDE_STEP);
    stage.addEventListener('pointerdown', stopGuide, { once: true });
  }

  /* ---------- 启动 ---------- */
  build();
  start();
  startGuide();
})();
