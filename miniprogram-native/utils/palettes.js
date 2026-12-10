// Curated 3D Galaxy Palettes matching the web Christmas tree
// Color roles: 0=frostedTip, 1=midBranch, 2=deepBranch, 3=goldAccent, 4=floorGold, 5=floorPink, 6=sparkleWhite, 7=warmTrunk, 8=shadowCore
const PALETTES = {
  pinkgold: {
    key: 'pinkgold',
    label: '粉金星河',
    bg: [0.004, 0.002, 0.006],
    textCore: '#fff3fa',
    textGlowOuter: 'rgba(236, 148, 208, 0.85)',
    textGlowInner: 'rgba(255, 204, 236, 0.95)',
    starCore: '#fffef5',
    starEdge: '#ffe07a',
    starHalo: [255, 224, 134],
    accentRgb: [255, 118, 190],
    rimRgba: 'rgba(255, 218, 178,',
    scarfRgba: 'rgba(255, 134, 198,',
    fireworks: ['#ffd6ee', '#ffe699', '#ff9fd2', '#fff8e8', '#fbc2eb'],
    colors: [
      [1.00, 0.96, 0.99],
      [1.00, 0.78, 0.92],
      [1.00, 0.64, 0.86],
      [1.00, 0.92, 0.58],
      [1.00, 0.91, 0.56],
      [1.00, 0.78, 0.92],
      [1.00, 1.00, 0.98],
      [0.98, 0.74, 0.48],
      [0.92, 0.56, 0.78]
    ]
  },
  emeraldgold: {
    key: 'emeraldgold',
    label: '鎏金暖松',
    bg: [0.004, 0.009, 0.009],
    textCore: '#fffbeb',
    textGlowOuter: 'rgba(245, 196, 98, 0.82)',
    textGlowInner: 'rgba(255, 232, 168, 0.95)',
    starCore: '#fffef2',
    starEdge: '#ffd866',
    starHalo: [255, 214, 110],
    accentRgb: [255, 86, 108],
    rimRgba: 'rgba(255, 224, 134,',
    scarfRgba: 'rgba(255, 96, 122,',
    fireworks: ['#ffe382', '#64f4a8', '#ff7b92', '#fff7d6', '#ffb86c'],
    colors: [
      [0.93, 1.00, 0.94],
      [0.36, 0.92, 0.62],
      [0.20, 0.72, 0.46],
      [1.00, 0.90, 0.52],
      [0.88, 0.80, 0.46],
      [0.52, 0.92, 0.72],
      [1.00, 0.98, 0.93],
      [0.84, 0.56, 0.32],
      [0.14, 0.52, 0.34]
    ]
  },
  icegalaxy: {
    key: 'icegalaxy',
    label: '冰蓝星海',
    bg: [0.004, 0.008, 0.016],
    textCore: '#f4fbff',
    textGlowOuter: 'rgba(116, 206, 255, 0.85)',
    textGlowInner: 'rgba(196, 238, 255, 0.95)',
    starCore: '#ffffff',
    starEdge: '#b8ecff',
    starHalo: [165, 232, 255],
    accentRgb: [118, 214, 255],
    rimRgba: 'rgba(186, 232, 255,',
    scarfRgba: 'rgba(130, 214, 255,',
    fireworks: ['#bae6fd', '#ffffff', '#fde68a', '#7dd3fc', '#99f6e4'],
    colors: [
      [0.98, 1.00, 1.00],
      [0.66, 0.90, 1.00],
      [0.44, 0.72, 0.98],
      [1.00, 0.94, 0.72],
      [0.80, 0.93, 1.00],
      [1.00, 0.90, 0.68],
      [1.00, 1.00, 1.00],
      [0.74, 0.66, 0.62],
      [0.28, 0.52, 0.82]
    ]
  }
};

const THEME_CODE_TO_KEY = { '': 'pinkgold', p: 'pinkgold', e: 'emeraldgold', i: 'icegalaxy' };
const THEME_KEY_TO_CODE = { pinkgold: '', emeraldgold: 'e', icegalaxy: 'i' };

module.exports = {
  PALETTES,
  THEME_CODE_TO_KEY,
  THEME_KEY_TO_CODE
};
