import type { ExperimentMode, OpticsState } from './types';

export type GuideTabId = 'concepts' | 'optics' | 'rules';

export interface CoreConceptCard {
  id: string;
  symbol: string;
  name: string;
  accentClass: string;
  plainDefinition: string;
  everydayAnalogy: string;
  inAppLookFor: string;
}

export interface ImageTypeComparisonItem {
  id: 'real' | 'virtual';
  title: string;
  badge: string;
  accentBorder: string;
  howFormed: string;
  screenTest: string;
  orientationRule: string;
  examples: string;
  demoLabel: string;
  demoPatch: Partial<OpticsState>;
}

export interface OpticalDeviceGuide {
  mode: ExperimentMode;
  name: string;
  shapeTag: string;
  opticalEffect: string;
  physicsPrinciple: string;
  whyItHappens: string;
  imageSummary: string;
  applications: string;
  demoPatch: Partial<OpticsState>;
}

export const CORE_CONCEPTS: CoreConceptCard[] = [
  {
    id: 'u',
    symbol: 'u',
    name: '物距（Object Distance）',
    accentClass: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    plainDefinition: '发光物体到透镜光心（或平面镜面、小孔）中心的水平距离。',
    everydayAnalogy: '就像拍照时「被拍的人站得离手机镜头有多远」。',
    inAppLookFor: '看光具座标尺：左侧蜡烛/字母 F 到正中央 0 cm 镜片的距离。',
  },
  {
    id: 'v',
    symbol: 'v',
    name: '像距（Image Distance）',
    accentClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    plainDefinition: '所成清晰的像到透镜光心（或镜面、小孔）中心的水平距离。',
    everydayAnalogy: '就像放电影时「投影仪到幕布之间、画面最不模糊的距离」。',
    inAppLookFor: '成实像时，光屏移到 v 处最清晰；成虚像时，虚像就悬浮在距镜片 v 处。',
  },
  {
    id: 'f',
    symbol: 'f',
    name: '焦距（Focal Length）',
    accentClass: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
    plainDefinition: '平行于主光轴的光经过透镜后，会聚点（或反向发散点）F 到光心 O 的距离。',
    everydayAnalogy: '拿放大镜对太阳聚光烤纸时，光斑缩到最小最亮那一点离镜片有多远。',
    inAppLookFor: '看导轨上橙色 F / 2F 标牌；调小焦距 f，镜片折光越强、标牌越靠近中央。',
  },
  {
    id: 'axis',
    symbol: 'O',
    name: '主光轴与光心 O',
    accentClass: 'text-slate-200 border-slate-600/60 bg-slate-800/70',
    plainDefinition: '穿过镜片正中心并垂直于镜面的水平基准线叫主光轴，正中心点叫光心 O。',
    everydayAnalogy: '把光心 O 想象成镜片的「免偏折通道」——任何穿过 O 点的光线都直接走直线。',
    inAppLookFor: '场景中贯穿左右的那条细灰水平线就是主光轴，蓝色光线永远直线穿过中央 O 点。',
  },
];

export const IMAGE_TYPE_COMPARISON: ImageTypeComparisonItem[] = [
  {
    id: 'real',
    title: '实像（Real Image）',
    badge: '真实光线会聚',
    accentBorder: 'border-emerald-500/45 bg-emerald-950/25',
    howFormed: '物体发出的真实光线，经折射或穿孔后在空间中「真的相交」会聚成亮点（看场景里的彩色实线交点）。',
    screenTest: '能用光屏/白纸承接：把纸板放到交点处，就能直接看到清晰画面。',
    orientationRule: '初中常见实像（凸透镜实像、小孔成像）全都是「倒立」的（顶部黄点跑到底部）。',
    examples: '照相机底片上的像、投影仪幕布上的像、树荫下的太阳光斑。',
    demoLabel: '演示凸透镜实像',
    demoPatch: {
      mode: 'convex',
      focalLength: 12,
      objectDistance: 30,
      screenDistance: 20,
      halfLensCovered: false,
      showRays: true,
      dualPointRays: true,
    },
  },
  {
    id: 'virtual',
    title: '虚像（Virtual Image）',
    badge: '反向延长线相交',
    accentBorder: 'border-sky-500/45 bg-sky-950/25',
    howFormed: '出射光线其实是散开的，根本没有真正相交；人眼习惯认为光走直线，沿「虚线反向延长」在脑海里拼出的像。',
    screenTest: '不能用光屏承接：在虚像位置放纸板什么也接不到，必须用眼睛逆着光线看。',
    orientationRule: '初中常见虚像（放大镜、凹透镜、平面镜）全都是「正立」的（黄点仍在粉点上方）。',
    examples: '穿衣镜里的人像、放大镜看小字、近视镜里看到的缩小景物。',
    demoLabel: '演示放大镜虚像',
    demoPatch: {
      mode: 'convex',
      focalLength: 14,
      objectDistance: 9,
      screenDistance: 24,
      halfLensCovered: false,
      showRays: true,
      dualPointRays: true,
    },
  },
];

export const OPTICAL_DEVICE_GUIDES: OpticalDeviceGuide[] = [
  {
    mode: 'convex',
    name: '凸透镜',
    shapeTag: '中间厚 · 边缘薄',
    opticalEffect: '对光线有「会聚」作用',
    physicsPrinciple: '光的折射（光线向更厚的中间偏折）',
    whyItHappens:
      '凸透镜就像一个「把散开光线往中间拉拢」的搬运工。物体较远（u > f）时，入射光线张角不大，透镜能轻松把它们拉到右侧相交成倒立实像；物体越靠近焦点，入射光越发散，透镜越吃力，交点就被推得越远（物近像远像变大）。一旦物体走进焦点以内（u < f），入射光张角实在太大，透镜拉不拢了，只能让出射光稍微收窄但仍发散，于是眼睛逆着延长线看到同侧正立、放大的虚像。',
    imageSummary: 'u > 2f 倒立缩小实像；u = 2f 倒立等大实像；f < u < 2f 倒立放大实像；u = f 不成像；u < f 正立放大虚像。',
    applications: '照相机、投影仪、放大镜、远视眼镜（老花镜）',
    demoPatch: {
      mode: 'convex',
      focalLength: 12,
      objectDistance: 18,
      screenDistance: 36,
      halfLensCovered: false,
      showRays: true,
      dualPointRays: true,
    },
  },
  {
    mode: 'concave',
    name: '凹透镜',
    shapeTag: '中间薄 · 边缘厚',
    opticalEffect: '对光线有「发散」作用',
    physicsPrinciple: '光的折射（光线向更厚的边缘偏折）',
    whyItHappens:
      '凹透镜不管物体放在哪里，都会把射来的光线进一步往外「推开」。向外散开的光线在右侧永远不可能相交，所以绝对成不了实像；把散开的光线沿虚线往左倒推，它们总会相交在物体与透镜之间（焦距 f 以内），因此像比原物体更靠近镜片、高度也必然更小，而且上下不颠倒。',
    imageSummary: '无论物距 u 多大，永远只成「正立、缩小的虚像」，且像距总小于焦距（v < f）。',
    applications: '近视眼镜、防盗门猫眼',
    demoPatch: {
      mode: 'concave',
      focalLength: 14,
      objectDistance: 26,
      showRays: true,
      dualPointRays: true,
    },
  },
  {
    mode: 'mirror',
    name: '平面镜',
    shapeTag: '平整反射镜面',
    opticalEffect: '按「对称角度」反射光线',
    physicsPrinciple: '光的反射（反射角 = 入射角）',
    whyItHappens:
      '平面镜既不把光线拉拢、也不把光线推散，只是像打台球撞库边一样，让每条光线按完全相同的角度弹回。因为入射与反射关于镜面严格对称，把进入人眼的反射光线向镜后延长，它们一定精准交在镜后等距离、等高度的对称点上，所以物和像大小完全一致、上下正立（仅左右视觉相反）。',
    imageSummary: '永远成「正立、等大的虚像」，物像到镜面距离相等（v = u），物像连线垂直于镜面。',
    applications: '穿衣镜、潜望镜、牙医检查口镜',
    demoPatch: {
      mode: 'mirror',
      objectDistance: 18,
      showRays: true,
      dualPointRays: true,
    },
  },
  {
    mode: 'pinhole',
    name: '小孔成像',
    shapeTag: '不透明挡板开微孔',
    opticalEffect: '筛选「沿直线穿孔」的光线',
    physicsPrinciple: '光在同种均匀介质中沿直线传播',
    whyItHappens:
      '这里完全没有折射也没有反射！蜡烛顶部发出的光只有瞄准小孔的那一小束能直直穿过，落到光屏下方；蜡烛底部的光直穿小孔落到光屏上方，所以必然上下颠倒成倒立实像。孔越大会有越宽的光束同时穿过，在光屏上叠成模糊光斑（更亮但更糊）；像的大小只取决于光屏距与物距的比值（v / u），与小孔形状无关。',
    imageSummary: '永远成「倒立实像」；v < u 缩小、v = u 等大、v > u 放大；孔越小越清晰但越暗。',
    applications: '树荫下的圆形太阳光斑、针孔相机',
    demoPatch: {
      mode: 'pinhole',
      objectDistance: 20,
      screenDistance: 30,
      pinholeDiameter: 2,
      showRays: true,
    },
  },
];
