export const DEFAULT_CREATION_MODE = 'menu'
export const STORAGE_KEYS = Object.freeze({
  mode: 'ai-menu-creation-mode',
  brief: 'ai-menu-creative-brief',
  dishes: 'ai-menu-dishes',
  template: 'ai-menu-selected-template',
  outputSize: 'ai-menu-output-size',
  job: 'ai-menu-generate-job',
  shop: 'ai-menu-shop-profile',
  uploads: 'ai-menu-upload-draft',
})

export const OUTPUT_SIZE_PRESETS = Object.freeze([
  {
    id: '1:1',
    label: '1:1',
    description: '方形主图',
    width: 1242,
    height: 1242,
  },
  {
    id: '3:4',
    label: '3:4',
    description: '竖版海报',
    width: 1242,
    height: 1656,
  },
  {
    id: '16:9',
    label: '16:9',
    description: '横版宣传',
    width: 1920,
    height: 1080,
  },
  {
    id: 'custom',
    label: '自定义',
    description: '自由尺寸',
    width: 1242,
    height: 1656,
  },
])

export const DEFAULT_OUTPUT_SIZE_BY_MODE = Object.freeze({
  menu: '3:4',
  takeaway: '1:1',
  poster: '3:4',
})

export const getDefaultOutputSize = (mode) => {
  const presetId =
    DEFAULT_OUTPUT_SIZE_BY_MODE[mode] ||
    DEFAULT_OUTPUT_SIZE_BY_MODE[DEFAULT_CREATION_MODE]
  const preset = OUTPUT_SIZE_PRESETS.find((item) => item.id === presetId)

  return { ...preset }
}

export const isValidOutputSizeSelection = (outputSize) =>
  Boolean(
    outputSize?.id &&
      Number(outputSize.width) > 0 &&
      Number(outputSize.height) > 0,
  )

export const CREATION_MODES = {
  menu: {
    key: 'menu',
    name: '菜单生成',
    home: {
      description: '3–20 道菜生成整套菜单',
      action: '开始制作',
      icon: '🍽️',
      badge: '热门',
      tone: 'orange',
    },
    steps: ['上传照片', '编辑菜品', '生成菜单'],
    upload: {
      title: '菜单生成 · 上传照片',
      introTitle: '上传清晰的菜品照片',
      description: '请上传 3–20 张照片，每张照片尽量只展示一道菜',
      imageLabel: '菜品照片',
      addTitle: '添加菜品照片',
      min: 3,
      max: 20,
      action: '开始 AI 识别',
      busyAction: 'AI 识别中...',
      readyText: '照片数量已满足要求，可以开始识别',
      tipsTitle: '这样拍，AI 识别更准确',
      tips: [
        '光线充足，避免过暗或强烈反光',
        '完整拍到菜品，尽量使用俯拍或 45° 角',
        '每张照片尽量只展示一道菜',
      ],
    },
    edit: {
      title: '编辑菜品信息',
      aiTitle: 'AI 已识别菜品',
      aiDescription: '可随时添加照片、更换图片，并修改标题与菜品文案',
      sectionTitle: '菜品信息',
      sectionDescription: '点照片可更换或删除，点文字即可修改',
      addAction: '添加菜品',
      countSuffix: '道',
      nameLabel: '菜品名称',
      namePlaceholder: '请输入菜品名称',
      sellingPointLabel: '菜品卖点',
      sellingPointPlaceholder: '用一句话描述菜品特色',
      templateTitle: '选择菜单风格',
      currentStyleLabel: '当前菜单风格',
      invalidMessage: '请完善菜单标题、菜品名称和价格',
      defaultTemplate: 'warm-feast',
      briefFields: [
        { key: 'headline', label: '菜单标题', placeholder: '如：一席好味', maxLength: 12 },
        { key: 'subtitle', label: '菜单副标题', placeholder: '如：围坐一桌 · 热气上桌', maxLength: 18 },
      ],
      templates: [
        { id: 'warm-feast', tone: 'warm-feast', name: '暖阳家宴', description: '温馨生活感', badge: '热门' },
        { id: 'oriental', tone: 'oriental', name: '东方晨宴', description: '清雅暖光', badge: '精选' },
        { id: 'minimal', tone: 'minimal', name: '奶油留白', description: '轻盈高级', badge: '高级' },
        { id: 'garden-lunch', tone: 'sage', name: '花园午餐', description: '清新自然风', badge: '上新' },
        { id: 'peach-bistro', tone: 'peach', name: '蜜桃小馆', description: '柔暖甜美感', badge: '上新' },
        { id: 'handmade-market', tone: 'cocoa', name: '手作食集', description: '质朴手作感', badge: '人气' },
      ],
    },
    generate: {
      title: 'AI 正在生成菜单',
      progressLabel: 'AI 菜单排版中',
      stages: [
        { title: '分析菜品内容', description: '识别色彩、构图与菜品卖点' },
        { title: '构建温馨场景', description: '用暖光与餐桌故事营造用餐氛围' },
        { title: '智能排版设计', description: '生成标题、价格与菜品布局' },
        { title: '高清细节优化', description: '提升图片质感并检查版面' },
      ],
    },
    result: {
      title: '你的菜单已生成',
      description: '高清菜单已准备好，快分享给顾客吧',
      brandSubtitle: '今日主厨推荐',
      edition: "CHEF'S SELECTION",
      eyebrow: 'SIGNATURE MENU',
      defaultHeadline: '一席好味',
      defaultSubtitle: '围坐一桌 · 热气上桌',
      regenerateDescription: '返回上一步可增删菜品照片，修改菜名、价格和标题',
      shareTitle: '我用 AI菜单大师 做了一张新菜单',
    },
  },
  takeaway: {
    key: 'takeaway',
    name: '外卖主图',
    home: {
      description: '1–3 张图生成高点击主图',
      action: '制作主图',
      icon: '🥡',
      tone: 'yellow',
    },
    steps: ['上传素材', '提炼卖点', '生成主图'],
    upload: {
      title: '外卖主图 · 上传素材',
      introTitle: '上传主打菜品照片',
      description: '上传 1–3 张清晰照片，AI 将强化食欲感与点击吸引力',
      imageLabel: '主图素材',
      addTitle: '添加主图素材',
      min: 1,
      max: 3,
      action: '开始 AI 优化',
      busyAction: 'AI 分析中...',
      readyText: '素材已满足要求，可以开始优化',
      tipsTitle: '高点击主图拍摄建议',
      tips: [
        '主体居中，保留足够的文字排版空间',
        '优先使用 45° 角或近景展示食材质感',
        '避免杂乱桌面、餐具和无关人物入镜',
      ],
    },
    edit: {
      title: '优化主图内容',
      aiTitle: 'AI 已提炼主图卖点',
      aiDescription: '可添加素材、更换图片，并修改标题与卖点',
      sectionTitle: '商品信息',
      sectionDescription: '点照片可更换或删除，点文字即可修改',
      addAction: '添加素材',
      countSuffix: '项',
      nameLabel: '商品名称',
      namePlaceholder: '请输入商品名称',
      sellingPointLabel: '核心卖点',
      sellingPointPlaceholder: '如：慢火煨制，软糯入味',
      templateTitle: '选择主图风格',
      currentStyleLabel: '当前主图风格',
      invalidMessage: '请完善商品名称、价格和主图标题',
      defaultTemplate: 'takeaway-impact',
      briefFields: [
        { key: 'headline', label: '主图标题', placeholder: '如：今日必点招牌菜', maxLength: 18 },
        { key: 'subtitle', label: '辅助文案', placeholder: '如：现点现做 · 到店同款', maxLength: 26 },
      ],
      templates: [
        { id: 'takeaway-impact', tone: 'warm-feast', name: '奶油食欲', description: '暖亮高点击', badge: '热门' },
        { id: 'takeaway-clean', tone: 'minimal', name: '晴窗清爽', description: '自然生活感', badge: '精选' },
        { id: 'takeaway-premium', tone: 'oriental', name: '暖光质感', description: '轻奢餐饮感', badge: '高级' },
        { id: 'brunch-energy', tone: 'sunny', name: '元气早午餐', description: '明亮元气感', badge: '上新' },
        { id: 'fresh-light-meal', tone: 'sage', name: '清新轻食', description: '低负担清爽感', badge: '上新' },
        { id: 'hot-ranking', tone: 'peach', name: '热卖红榜', description: '醒目促成交', badge: '人气' },
      ],
    },
    generate: {
      title: 'AI 正在生成主图',
      progressLabel: 'AI 主图优化中',
      stages: [
        { title: '分析菜品主体', description: '识别菜品轮廓、色彩与质感' },
        { title: '营造生活场景', description: '用窗边暖光讲述新鲜送达的故事' },
        { title: '生成主图文案', description: '组合标题、卖点与价格信息' },
        { title: '适配平台尺寸', description: '检查安全区并输出高清主图' },
      ],
    },
    result: {
      title: '你的外卖主图已生成',
      description: '高清主图已准备好，可直接用于外卖平台',
      brandSubtitle: '人气单品',
      edition: 'TAKEAWAY HERO',
      eyebrow: 'BEST SELLER',
      defaultHeadline: '今日必点',
      defaultSubtitle: '刚刚送到 · 这一口正冒着热气',
      regenerateDescription: '返回上一步可增删主图素材，修改商品名、价格和标题',
      shareTitle: '我用 AI菜单大师 做了一张外卖主图',
    },
  },
  poster: {
    key: 'poster',
    name: '促销海报',
    home: {
      description: '活动主题与优惠海报独立生成',
      action: '设计海报',
      icon: '📣',
      tone: 'red',
    },
    steps: ['上传素材', '设置活动', '生成海报'],
    upload: {
      title: '促销海报 · 上传素材',
      introTitle: '上传活动菜品照片',
      description: '上传 1–3 张主推菜品照片，用于设计促销活动海报',
      imageLabel: '海报素材',
      addTitle: '添加海报素材',
      min: 1,
      max: 3,
      action: '识别并设置活动',
      busyAction: 'AI 分析中...',
      readyText: '素材已满足要求，识别后即可设置活动',
      tipsTitle: '促销海报拍摄建议',
      tips: [
        '选择本次活动最有吸引力的主推菜品',
        '保留简洁背景，方便叠加活动文案',
        '同组照片保持光线与拍摄角度一致',
      ],
    },
    edit: {
      title: '设置海报内容',
      aiTitle: 'AI 已整理海报素材',
      aiDescription: '可添加素材、更换图片，并修改活动文案',
      sectionTitle: '活动菜品',
      sectionDescription: '点照片可更换或删除，点文字即可修改',
      addAction: '添加素材',
      countSuffix: '项',
      nameLabel: '菜品名称',
      namePlaceholder: '请输入活动菜品名称',
      sellingPointLabel: '促销卖点',
      sellingPointPlaceholder: '如：限时特价，售完即止',
      templateTitle: '选择海报风格',
      currentStyleLabel: '当前海报风格',
      invalidMessage: '请完善活动主题、菜品名称和价格',
      defaultTemplate: 'poster-festival',
      briefFields: [
        {
          key: 'headline',
          label: '活动主题',
          placeholder: '如：开业钜惠',
          maxLength: 8,
          lengthHint: '建议 4–8 字，确保主标题完整显示',
        },
        {
          key: 'subtitle',
          label: '促销说明',
          placeholder: '如：全场菜品 8.8 折',
          maxLength: 14,
          lengthHint: '最多 14 字，突出一条核心优惠',
        },
      ],
      templates: [
        { id: 'poster-festival', tone: 'warm-feast', name: '日落欢聚', description: '温暖吸睛', badge: '热门' },
        { id: 'poster-oriental', tone: 'oriental', name: '东方暖宴', description: '雅致节庆', badge: '精选' },
        { id: 'poster-minimal', tone: 'minimal', name: '奶油轻奢', description: '明亮有质感', badge: '高级' },
        { id: 'weekend-tipsy', tone: 'peach', name: '周末微醺', description: '轻松约会氛围', badge: '上新' },
        { id: 'spring-launch', tone: 'sage', name: '春日上新', description: '清新新品发布', badge: '上新' },
        { id: 'afternoon-dessert', tone: 'cocoa', name: '午后甜品', description: '柔和精致感', badge: '人气' },
      ],
    },
    generate: {
      title: 'AI 正在生成海报',
      progressLabel: 'AI 海报设计中',
      stages: [
        { title: '分析活动素材', description: '提取菜品主体与促销信息' },
        { title: '构建故事场景', description: '用暖光、人物与氛围强化活动记忆' },
        { title: '编排促销信息', description: '突出活动标题、价格与卖点' },
        { title: '高清细节优化', description: '检查层级并输出分享尺寸' },
      ],
    },
    result: {
      title: '你的促销海报已生成',
      description: '高清海报已准备好，快分享活动吧',
      brandSubtitle: '限时活动',
      edition: 'PROMOTION',
      eyebrow: 'LIMITED OFFER',
      defaultHeadline: '限时钜惠',
      defaultSubtitle: '日落相聚 · 今晚一起碰杯',
      regenerateDescription: '返回上一步可增删海报素材，修改活动主题和菜品文案',
      shareTitle: '我用 AI菜单大师 做了一张促销海报',
    },
  },
}

export const getCreationModeConfig = (mode) =>
  CREATION_MODES[mode] || CREATION_MODES[DEFAULT_CREATION_MODE]

export const getNextTemplateId = (mode, currentId) => {
  const templates = getCreationModeConfig(mode).edit.templates
  const currentIndex = templates.findIndex((item) => item.id === currentId)
  const nextIndex = (currentIndex < 0 ? 0 : currentIndex + 1) % templates.length
  return templates[nextIndex].id
}
