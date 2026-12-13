/* ==========================================================
   space.js —— 宇宙背景画布
   ----------------------------------------------------------
   一个 <canvas> 内完成四件事，避免上百个 DOM 节点：
     1. 远景星层：一次性烘焙成图片，逐帧只做一次 drawImage；
     2. 中景 / 近景星层：逐帧绘制，各自相位缓慢闪烁；
     3. 星尘粒子：少量缓慢漂移的柔光点；
     4. 流星：随机间隔斜向划过并渐隐。

   性能策略：
     - 背景整体限帧 30fps（行星动画另有 40fps 循环，互不影响）；
     - 页面切到后台自动暂停；
     - DPR 上限 2，避免高分屏过度绘制；
     - 仅在窗口尺寸变化时重建星星，重建带防抖。
   ========================================================== */
(function () {
  const canvas = document.getElementById('space');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FPS = 30;
  const FRAME = 1000 / FPS;

  let W = 0, H = 0, DPR = 1;
  let farCanvas = null;        // 远景层烘焙图
  let midStars = [];
  let nearStars = [];
  let dust = [];
  let meteors = [];

  /* 星点色温：冷白、淡蓝为主，少量暖白点缀 */
  const TONES = ['255,255,255', '204,226,255', '168,198,255', '255,240,214'];

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  /* ---------- 初始化 / 重建 ---------- */
  function build() {
    const area = W * H;

    /* 远景：小而暗，烘焙一次 */
    const farCount = Math.min(320, Math.round(area / 5200));
    farCanvas = document.createElement('canvas');
    farCanvas.width = Math.max(1, Math.round(W * DPR));
    farCanvas.height = Math.max(1, Math.round(H * DPR));
    const fctx = farCanvas.getContext('2d');
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    for (let i = 0; i < farCount; i++) {
      fctx.beginPath();
      fctx.arc(rand(0, W), rand(0, H), rand(0.3, 0.75), 0, Math.PI * 2);
      fctx.fillStyle = `rgba(${pick(TONES)},${rand(0.12, 0.40).toFixed(3)})`;
      fctx.fill();
    }

    /* 中景：常规大小，逐帧闪烁 */
    midStars = [];
    const midCount = Math.min(120, Math.round(area / 14000));
    for (let i = 0; i < midCount; i++) {
      midStars.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.6, 1.15),
        a: rand(0.30, 0.62),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.35, 0.95),
        tone: pick(TONES)
      });
    }

    /* 近景：大而亮，数量很少，带柔光 */
    nearStars = [];
    const nearCount = Math.max(10, Math.round(area / 120000));
    for (let i = 0; i < nearCount; i++) {
      nearStars.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(1.1, 1.9),
        a: rand(0.55, 0.95),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.25, 0.6),
        tone: pick(TONES)
      });
    }

    /* 星尘：缓慢漂移 */
    dust = [];
    const dustCount = Math.min(34, Math.round(area / 38000));
    for (let i = 0; i < dustCount; i++) {
      dust.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(1.2, 3.4),
        a: rand(0.05, 0.16),
        vx: rand(-0.06, 0.06),
        vy: rand(-0.10, -0.02),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.15, 0.45),
        tone: pick(TONES)
      });
    }

    meteors = [];
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
  }

  /* ---------- 流星 ---------- */
  function spawnMeteor() {
    const fromLeft = Math.random() > 0.5;
    const speed = rand(520, 900);                      // px/秒
    const angle = fromLeft ? rand(0.42, 0.72) : Math.PI - rand(0.42, 0.72);
    meteors.push({
      x: fromLeft ? rand(-80, W * 0.5) : rand(W * 0.5, W + 80),
      y: rand(-40, H * 0.35),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: rand(90, 190),
      life: 0,
      ttl: rand(0.85, 1.25)
    });
  }

  /* ---------- 绘制一帧 ---------- */
  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    /* 远景：整层亮度极缓慢起伏 */
    if (farCanvas) {
      ctx.globalAlpha = 0.78 + 0.22 * Math.sin(t * 0.35);
      ctx.drawImage(farCanvas, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    /* 中景 */
    for (let i = 0; i < midStars.length; i++) {
      const s = midStars[i];
      const tw = reduceMotion ? 1 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tone},${(s.a * tw).toFixed(3)})`;
      ctx.fill();
    }

    /* 近景：亮星 + 柔光 */
    for (let i = 0; i < nearStars.length; i++) {
      const s = nearStars[i];
      const tw = reduceMotion ? 1 : 0.6 + 0.4 * Math.sin(t * s.speed + s.phase);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5);
      g.addColorStop(0, `rgba(${s.tone},${(s.a * tw).toFixed(3)})`);
      g.addColorStop(0.35, `rgba(${s.tone},${(s.a * tw * 0.28).toFixed(3)})`);
      g.addColorStop(1, `rgba(${s.tone},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 星尘：缓慢漂移，越界回绕 */
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      d.x += d.vx;
      d.y += d.vy;
      if (d.y < -10) { d.y = H + 10; d.x = rand(0, W); }
      if (d.x < -10) d.x = W + 10;
      if (d.x > W + 10) d.x = -10;

      const pulse = reduceMotion ? 1 : 0.5 + 0.5 * Math.sin(t * d.speed + d.phase);
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 3);
      g.addColorStop(0, `rgba(${d.tone},${(d.a * pulse).toFixed(3)})`);
      g.addColorStop(1, `rgba(${d.tone},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 流星：渐隐的斜线 */
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += 1 / FPS;
      m.x += m.vx / FPS;
      m.y += m.vy / FPS;

      const p = m.life / m.ttl;
      if (p >= 1) { meteors.splice(i, 1); continue; }

      const alpha = Math.sin(p * Math.PI) * 0.85;    // 淡入再淡出
      const norm = Math.hypot(m.vx, m.vy);
      const tx = m.x - (m.vx / norm) * m.len;
      const ty = m.y - (m.vy / norm) * m.len;

      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, `rgba(220,240,255,${alpha.toFixed(3)})`);
      g.addColorStop(0.4, `rgba(160,210,255,${(alpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, 'rgba(120,170,255,0)');

      ctx.strokeStyle = g;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }

  /* ---------- 主循环 ---------- */
  let rafId = 0, last = 0, acc = 0, elapsed = 0, nextMeteor = 0;

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (!last) last = now;
    const dt = Math.min(now - last, 200);
    last = now;
    acc += dt;
    if (acc < FRAME) return;

    elapsed += acc / 1000;
    acc = 0;

    if (!reduceMotion) {
      nextMeteor -= 1 / FPS;
      if (nextMeteor <= 0) {
        spawnMeteor();
        nextMeteor = rand(5, 13);      // 平均 5~13 秒一颗，克制不喧闹
      }
    }

    draw(elapsed);
  }

  function start() {
    if (rafId) return;
    last = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  /* ---------- 事件 ---------- */
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 180);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });

  resize();
  if (reduceMotion) { draw(0); } else { start(); }
})();
