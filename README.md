# 环日志 · 太阳系八大行星科普可视化

**环日志（Ring Log）** 是一个纯静态的太阳系科普站点：首页用椭圆轨道动画展示八大行星公转，点击任意星体进入详情页，查看来自 NASA/JPL 行星事实表的公开数据。

## 特性

- **轨道动画**：行星按开普勒第三定律 `T ∝ a^1.5` 的公转周期运动，周期压缩到可观看时长；渲染节流到约 40fps，切到后台自动暂停
- **点击引导**：光环在行星间巡游，提示「星体可以点」，用户一交互即收走
- **速度调节**：底部滑块 0.3×–2.5× 实时改变公转速度
- **星空背景**：三层星点 + 星尘 + 流星，全部由单个 `<canvas>` 绘制，限帧 30fps
- **详情页**：主题色随行星切换，数字从 0 滚动到真实值
- **无外部依赖**：所有样式与脚本均在本地，不依赖任何 CDN（仅字体走 Google Fonts，断网自动回退系统字体）
- **无障碍**：支持键盘 Tab 聚焦、`prefers-reduced-motion`（减弱动效）

## 目录结构

```
solar-system/
├── index.html            首页：太阳系轨道动画
├── mercury.html          水星详情
├── venus.html            金星详情
├── earth.html            地球详情
├── mars.html             火星详情
├── jupiter.html          木星详情
├── saturn.html           土星详情
├── uranus.html           天王星详情
├── neptune.html          海王星详情
└── assets/
    ├── planets.js        行星数据（全站唯一数据源）
    ├── main.js           首页动画 + 点击引导
    ├── detail.js         详情页渲染
    ├── space.js          星空背景画布
    └── style.css         全站样式
```

## 本地运行

纯静态页面，直接双击 `index.html` 即可；也可以起一个本地服务：

```bash
# Python 3
python -m http.server 8080

# 或 Node.js
npx serve .
```

然后访问 <http://localhost:8080>。

## 新增行星

1. 在 `assets/planets.js` 的 `SOLAR` 数组里追加一个对象（字段含义见文件头注释）；
2. 复制任意 `xxx.html` 为新的详情页，把 `<body data-id="...">` 改成新 id；
3. 若是系外行星，还需要在 `index.html` 里加一个入口链接。

## 数据来源

NASA/JPL 行星事实表（Planetary Fact Sheet，2024 版），数值为四舍五入后的公开测量值；质量、半径、表面重力均以地球为 1 的相对值。