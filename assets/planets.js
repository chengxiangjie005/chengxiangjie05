/* ==========================================================
   planets.js —— 行星数据（全站唯一数据源）
   ----------------------------------------------------------
   首页太阳系动画与全部详情页都从这里取数，改一处即全站生效。

   【如何新增一颗系外行星】
   1. 在 EXO 里追加一个对象（字段同 SOLAR）；
   2. 复制 mercury.html 为 proxima-b.html，把 <body data-id="..."> 改成新 id；
   3. 在 index.html 的「系外行星」区块加一个链接。

   字段说明：
     id         唯一标识，同时用作详情页文件名
     no         星球编号
     nameCn / nameEn
     type       类型标签
     mass / radius / gravity   相对地球的倍数（地球 = 1）
     method / year             发现方式 / 发现年份
     rotation   自转周期，字符串内已带「地球日」单位
     revolution 公转周期，字符串内已带「地球年」单位
     chemistry / physics       化学特征 / 物理特征
     color      配色 { base, b1, b2, b3, glow }
     orbit      仅首页用：au 半长轴(AU) / ecc 偏心率 / size 显示直径(px)
   ========================================================== */

/* 太阳系八大行星：数值来自 NASA/JPL 行星事实表 */
const SOLAR = [
  {
    id: 'mercury',
    no: '01',
    nameCn: '水星',
    nameEn: 'Mercury',
    type: '类地行星',
    mass: '0.055',
    radius: '0.383',
    gravity: '0.38',
    method: '肉眼可见（古代已知）',
    year: '史前，无明确发现者',
    rotation: '58.65 地球日',
    revolution: '0.241 地球年（87.97 地球日）',
    chemistry: '几乎无大气，仅有极稀薄的外逸层：氧、钠、氢、氦、钾。内部为铁镍核，约占半径 85%，外覆硅酸盐幔。',
    physics: '平均温度约 167 ℃（−173 ℃ 至 427 ℃）。密度 5.43 g/cm³（地球的 0.98）。有弱全球磁场，强度约为地球的 1%。表面无液态水，极区永久阴影坑内存在水冰。',
    theme: '#c8bda8',
    color: { base: '#8d8c88', b1: '#7a7975', b2: '#a3a199', b3: '#615f5b', glow: 'rgba(170,168,160,.45)' },
    orbit: { au: 0.387, ecc: 0.206, size: 8 }
  },
  {
    id: 'venus',
    no: '02',
    nameCn: '金星',
    nameEn: 'Venus',
    type: '类地行星',
    mass: '0.815',
    radius: '0.950',
    gravity: '0.91',
    method: '肉眼可见（古代已知）',
    year: '史前，无明确发现者',
    rotation: '243.02 地球日（逆向自转）',
    revolution: '0.615 地球年（224.7 地球日）',
    chemistry: '大气约 96.5% 二氧化碳、3.5% 氮气，高空有浓硫酸云层。星体为硅酸盐岩石，中心为铁镍核。',
    physics: '平均温度约 464 ℃，是太阳系最热的行星。密度 5.24 g/cm³（地球的 0.95）。无内禀磁场，仅有太阳风诱导的磁尾。表面无液态水。',
    theme: '#f0c674',
    color: { base: '#e2c68b', b1: '#d8b878', b2: '#f0dcb0', b3: '#c2a064', glow: 'rgba(240,215,160,.50)' },
    orbit: { au: 0.723, ecc: 0.007, size: 13 }
  },
  {
    id: 'earth',
    no: '03',
    nameCn: '地球',
    nameEn: 'Earth',
    type: '类地行星',
    mass: '1',
    radius: '1',
    gravity: '1',
    method: '观测基准（人类所在地）',
    year: '—',
    rotation: '0.997 地球日',
    revolution: '1.000 地球年（365.26 地球日）',
    chemistry: '大气约 78% 氮气、21% 氧气、0.93% 氩气、0.04% 二氧化碳。内部为铁镍核、硅酸盐幔，表面覆盖水圈。',
    physics: '平均温度约 15 ℃。密度 5.51 g/cm³（基准值 1）。拥有强偶极磁场。表面存在大量液态水。',
    theme: '#4c9be8',
    color: { base: '#3a76c4', b1: '#2f6bb8', b2: '#4f92d8', b3: '#2c8a63', glow: 'rgba(90,150,240,.55)' },
    orbit: { au: 1.0, ecc: 0.017, size: 14 }
  },
  {
    id: 'mars',
    no: '04',
    nameCn: '火星',
    nameEn: 'Mars',
    type: '类地行星',
    mass: '0.107',
    radius: '0.532',
    gravity: '0.38',
    method: '肉眼可见（古代已知）',
    year: '史前，无明确发现者',
    rotation: '1.026 地球日',
    revolution: '1.881 地球年（687 地球日）',
    chemistry: '大气约 95% 二氧化碳、2.8% 氮气、2% 氩气。表面富含氧化铁（赤铁矿），内部为铁、硫核。',
    physics: '平均温度约 −63 ℃。密度 3.93 g/cm³（地球的 0.71）。无全球磁场，仅地壳存在局部剩磁。表面无稳定液态水，极冠由水冰与干冰组成。',
    theme: '#ff4d4d',
    color: { base: '#b4553a', b1: '#a34c33', b2: '#cd6b48', b3: '#8a3d28', glow: 'rgba(210,110,80,.50)' },
    orbit: { au: 1.524, ecc: 0.093, size: 11 }
  },
  {
    id: 'jupiter',
    no: '05',
    nameCn: '木星',
    nameEn: 'Jupiter',
    type: '气态巨行星',
    mass: '317.8',
    radius: '11.21',
    gravity: '2.53',
    method: '肉眼可见（古代已知）',
    year: '史前，无明确发现者',
    rotation: '0.414 地球日',
    revolution: '11.86 地球年',
    chemistry: '大气约 90% 氢、10% 氦，含甲烷、氨、水。内部为金属氢，中心为岩石与冰组成的核。',
    physics: '云顶温度约 −110 ℃。密度 1.33 g/cm³（地球的 0.24）。拥有太阳系最强行星磁场，磁矩约为地球的 2 万倍。无固体表面，本体无液态水。',
    theme: '#ffa500',
    color: { base: '#c9a882', b1: '#b28f6c', b2: '#e0c6a4', b3: '#8d6b52', glow: 'rgba(230,200,165,.50)' },
    orbit: { au: 5.203, ecc: 0.049, size: 28 }
  },
  {
    id: 'saturn',
    no: '06',
    nameCn: '土星',
    nameEn: 'Saturn',
    type: '气态巨行星',
    mass: '95.2',
    radius: '9.45',
    gravity: '1.07',
    method: '肉眼可见（古代已知）',
    year: '史前，无明确发现者',
    rotation: '0.444 地球日',
    revolution: '29.46 地球年',
    chemistry: '大气约 96% 氢、3% 氦。内部为金属氢，环由水冰颗粒构成。',
    physics: '云顶温度约 −140 ℃。密度 0.69 g/cm³（地球的 0.13，是唯一密度小于水的行星）。有强磁场，磁矩约为地球的 600 倍。本体无液态水。',
    theme: '#e8cf9a',
    color: { base: '#d8c190', b1: '#c9b180', b2: '#eddcb2', b3: '#b39c6e', glow: 'rgba(240,222,180,.50)' },
    orbit: { au: 9.537, ecc: 0.057, size: 24 }
  },
  {
    id: 'uranus',
    no: '07',
    nameCn: '天王星',
    nameEn: 'Uranus',
    type: '冰巨行星',
    mass: '14.5',
    radius: '4.01',
    gravity: '0.89',
    method: '望远镜观测（威廉·赫歇尔）',
    year: '1781',
    rotation: '0.718 地球日（逆向，自转轴倾角 98°）',
    revolution: '84.01 地球年',
    chemistry: '大气约 83% 氢、15% 氦、2.3% 甲烷。内部幔层为水、氨、甲烷组成的「冰」，中心为岩石核。',
    physics: '平均温度约 −197 ℃。密度 1.27 g/cm³（地球的 0.23）。磁场较弱，且相对自转轴倾斜、偏移约 59°。无液态水。',
    theme: '#7fe3e8',
    color: { base: '#a6dbdf', b1: '#93ccd2', b2: '#c2e9ec', b3: '#7cb6bd', glow: 'rgba(170,230,235,.50)' },
    orbit: { au: 19.19, ecc: 0.046, size: 17 }
  },
  {
    id: 'neptune',
    no: '08',
    nameCn: '海王星',
    nameEn: 'Neptune',
    type: '冰巨行星',
    mass: '17.1',
    radius: '3.88',
    gravity: '1.14',
    method: '数学预测 + 望远镜确认（勒维耶／伽勒）',
    year: '1846',
    rotation: '0.671 地球日',
    revolution: '164.8 地球年',
    chemistry: '大气约 80% 氢、19% 氦、1.5% 甲烷，甲烷吸收红光使行星呈蓝色。内部为冰幔与岩石核。',
    physics: '平均温度约 −201 ℃。密度 1.64 g/cm³（地球的 0.30）。有强磁场，磁轴相对自转轴倾斜约 47°。无液态水。',
    theme: '#4169e1',
    color: { base: '#3f6fd6', b1: '#3663c2', b2: '#5a8be8', b3: '#2c50a4', glow: 'rgba(90,140,240,.55)' },
    orbit: { au: 30.07, ecc: 0.011, size: 16 }
  }
];

/* 系外行星：暂未接入首页动画，取消注释即可扩展
   （数值来自 NASA Exoplanet Archive，缺失项请写「暂无精确测量数据」） */
/*
const EXO = [
  {
    id: 'proxima-b',
    no: 'EX-01',
    nameCn: '比邻星 b',
    nameEn: 'Proxima Centauri b',
    type: '超级地球',
    mass: '≥1.27（最小质量）',
    radius: '暂无精确测量数据',
    gravity: '暂无精确测量数据',
    method: '视向速度法',
    year: '2016',
    rotation: '11.19 地球日（潮汐锁定）',
    revolution: '0.0306 地球年（11.19 地球日）',
    chemistry: '大气成分未测定；宿主为 M5.5V 红矮星，耀斑活动强。',
    physics: '平衡温度约 −39 ℃；位于宜居带，液态水可能存在但尚未证实。',
    color: { base: '#c25a4a', b1: '#ad4f41', b2: '#d9765f', b3: '#8c3c31', glow: 'rgba(220,110,90,.5)' },
    orbit: { au: 0.0485, ecc: 0.02, size: 10 }
  }
];
*/

/* 统一索引，供详情页按 id 查询 */
const PLANETS = SOLAR;
const PLANET_MAP = Object.fromEntries(PLANETS.map(p => [p.id, p]));
