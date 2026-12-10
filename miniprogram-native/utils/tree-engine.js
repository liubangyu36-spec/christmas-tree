const { PALETTES } = require('./palettes');

const PARTICLE_COUNT = 52000;
const DEFAULT_CAM_DIST = 6.60;
const MIN_CAM_DIST = 3.30;
const MAX_CAM_DIST = 13.20;
const TARGET_Y = 0.32;
const STAR_WORLD_Y = 2.48;
const GIFT_FLOOR_Y = -1.86;
const INTRO_OPEN_TIME = 1.66;
const INTRO_APEX_TIME = 2.84;
const INTRO_SPIRAL_START = 2.98;
const INTRO_SPIRAL_END = 5.58;
const INTRO_TOTAL_TIME = 6.20;

const COUPLE_FLOOR_Y = -1.78;
const COUPLE_ANCHOR_ANG = 1.84;
const COUPLE_SIN = Math.sin(COUPLE_ANCHOR_ANG);
const COUPLE_COS = Math.cos(COUPLE_ANCHOR_ANG);

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function randGauss() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function coupleLocalToWorld(lx, ly, lz) {
  return {
    wx: lx * COUPLE_COS + lz * COUPLE_SIN,
    wy: COUPLE_FLOOR_Y + ly,
    wz: -lx * COUPLE_SIN + lz * COUPLE_COS
  };
}

function createTreeParticles() {
  const posTree = new Float32Array(PARTICLE_COUNT * 3);
  const posGalaxy = new Float32Array(PARTICLE_COUNT * 3);
  const aMeta = new Float32Array(PARTICLE_COUNT * 4);
  const aExtra = new Float32Array(PARTICLE_COUNT * 4);

  let idx = 0;
  function pushParticle(tx, ty, tz, size, alpha, role, shape, normH, groupKind, twinkleSpeed) {
    if (idx >= PARTICLE_COUNT) return;
    const i3 = idx * 3;
    const i4 = idx * 4;
    posTree[i3] = tx;
    posTree[i3 + 1] = ty;
    posTree[i3 + 2] = tz;

    const arm = idx % 3;
    const gt = Math.pow(Math.random(), 0.65);
    const gRad = 0.8 + gt * 8.4;
    const gAng = (arm * Math.PI * 2) / 3 + gt * 4.4 + (Math.random() - 0.5) * (0.55 + gt * 0.6);
    const gySpread = randGauss() * (1.25 * (1 - gt * 0.45));
    const gx0 = Math.cos(gAng) * gRad;
    const gz0 = Math.sin(gAng) * gRad;
    const tilt = 0.38;
    posGalaxy[i3] = gx0;
    posGalaxy[i3 + 1] = 0.25 + gySpread * Math.cos(tilt) - gz0 * Math.sin(tilt) * 0.42;
    posGalaxy[i3 + 2] = gySpread * Math.sin(tilt) + gz0 * Math.cos(tilt);

    aMeta[i4] = size;
    aMeta[i4 + 1] = alpha;
    aMeta[i4 + 2] = Math.random() * Math.PI * 2;
    aMeta[i4 + 3] = twinkleSpeed;

    aExtra[i4] = role;
    aExtra[i4 + 1] = shape;
    aExtra[i4 + 2] = normH;
    aExtra[i4 + 3] = groupKind;
    idx++;
  }

  const floorY = -1.86;
  const treeBottomY = -0.98;
  const treeTopY = 2.08;
  const treeSpanY = treeTopY - treeBottomY;
  const numTiers = 7;

  function macroRadius(h) {
    const clamped = clamp01(h);
    return 1.90 * Math.pow(1 - clamped, 0.84) + 0.085 * Math.sin(clamped * Math.PI);
  }
  function tierBranchCount(tierIdx) {
    return Math.max(5, Math.round(11 - tierIdx * 0.85));
  }
  function tierPhase(tierIdx) {
    return tierIdx * 2.399963;
  }
  function evaluateCanopy(h, theta) {
    const clamped = Math.max(0, Math.min(0.9999, h));
    const tierPos = clamped * numTiers;
    const tierIdx = Math.min(numTiers - 1, Math.floor(tierPos));
    const f = tierPos - tierIdx;
    const baseMacro = macroRadius(clamped);
    const tierFlare = 0.58 + 0.56 * Math.pow(1 - f, 1.38);
    const branches = tierBranchCount(tierIdx);
    const phase = tierPhase(tierIdx);
    const boughWave = 0.5 + 0.5 * Math.cos((theta - phase) * branches);
    const lobeScale = 0.78 + 0.26 * Math.pow(boughWave, 1.25);
    const outerR = baseMacro * tierFlare * lobeScale;
    return { outerR, tierIdx, f, boughWave };
  }

  // 1A. 7-Tier Pine Canopy (17,500)
  for (let i = 0; i < 17500; i++) {
    const u = Math.random();
    const h = 1 - Math.pow(1 - u, 0.54);
    const theta = Math.random() * Math.PI * 2;
    const { outerR, f, boughWave } = evaluateCanopy(h, theta);
    const radialPos = 0.28 + 0.72 * Math.pow(Math.random(), 0.44);
    const r = Math.max(0.03, outerR * radialPos + randGauss() * 0.03);
    const droopY = -0.24 * Math.pow(radialPos, 1.45) * (1 - h * 0.55) * (0.48 + 0.52 * (1 - f));
    const y = treeBottomY + h * treeSpanY + droopY + randGauss() * 0.026;
    const isRim = radialPos > 0.84 && f < 0.28 && boughWave > 0.36;
    const isShadow = f > 0.68 || radialPos < 0.50;
    let role, alpha, size;
    if (isRim) {
      role = Math.random() < 0.56 ? 0 : 1;
      alpha = 0.38 + Math.random() * 0.28;
      size = 1.45 + Math.random() * 1.15;
    } else if (isShadow) {
      role = Math.random() < 0.55 ? 8 : 2;
      alpha = 0.16 + Math.random() * 0.14;
      size = 1.25 + Math.random() * 0.95;
    } else if (radialPos > 0.70) {
      role = Math.random() < 0.74 ? 1 : (Math.random() < 0.90 ? 0 : 2);
      alpha = 0.28 + Math.random() * 0.24;
      size = 1.35 + Math.random() * 1.10;
    } else {
      role = Math.random() < 0.62 ? 2 : 1;
      alpha = 0.18 + Math.random() * 0.16;
      size = 1.25 + Math.random() * 1.00;
    }
    if (h > 0.84) alpha *= (1.0 - (h - 0.84) * 1.15);
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, size, alpha, role, 0, h, 0, 1.1 + Math.random() * 2.2);
  }

  // 1B. Radiating Drooping Pine Boughs (6,200)
  for (let i = 0; i < 6200; i++) {
    const uTier = Math.pow(Math.random(), 0.76);
    const tierIdx = Math.min(numTiers - 1, Math.floor(uTier * numTiers));
    const branches = tierBranchCount(tierIdx);
    const branchIdx = i % branches;
    const baseAng = tierPhase(tierIdx) + (branchIdx / branches) * Math.PI * 2;
    const hTierBase = (tierIdx + 0.04) / numTiers;
    const hTierTop = Math.min(0.98, (tierIdx + 0.60) / numTiers);
    const s = Math.pow(Math.random(), 0.64);
    const hLocal = hTierTop - s * (hTierTop - hTierBase);
    const maxR = macroRadius(hTierBase) * 1.14 * 1.04;
    const rCore = 0.10 + s * (maxR - 0.10);
    const fanSpread = (0.14 * Math.sin(s * Math.PI * 0.92) + 0.022) * (1 - tierIdx * 0.08);
    const sideSign = Math.random() < 0.5 ? -1 : 1;
    const twigOffset = sideSign * Math.pow(Math.random(), 0.85) * fanSpread;
    const theta = baseAng + twigOffset / Math.max(0.25, rCore) + randGauss() * 0.024;
    const droop = -0.26 * Math.pow(s, 1.50) * (1 - hTierBase * 0.52) + (s > 0.86 ? (s - 0.86) * 0.16 : 0);
    const y = treeBottomY + hLocal * treeSpanY + droop + randGauss() * 0.022;
    const r = rCore + Math.abs(twigOffset) * 0.24 + randGauss() * 0.020;
    const isTip = s > 0.72;
    const role = isTip ? (Math.random() < 0.60 ? 0 : 1) : (Math.random() < 0.72 ? 1 : 2);
    const alpha = isTip ? (0.36 + Math.random() * 0.26) : (0.22 + Math.random() * 0.20);
    const size = isTip ? (1.40 + Math.random() * 1.05) : (1.25 + Math.random() * 0.95);
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, size, alpha, role, 0, hLocal, 0, 1.2 + Math.random() * 2.2);
  }

  // 2. Glowing Tree Trunk & Flared Root Base (1,500)
  const trunkBottomY = floorY;
  const trunkTopY = -0.74;
  const trunkSpan = trunkTopY - trunkBottomY;
  for (let i = 0; i < 1500; i++) {
    const t = Math.random();
    const y = trunkBottomY + t * trunkSpan;
    const theta = Math.random() * Math.PI * 2;
    const rootFlare = 0.14 * Math.pow(1 - t, 3.0);
    const barkFlute = 1.0 + 0.08 * Math.cos(theta * 7 + t * 2.2);
    const trunkOuterR = (0.165 + (1 - t) * 0.058 + rootFlare) * barkFlute;
    const shellBias = Math.random() < 0.72 ? (0.76 + 0.24 * Math.random()) : Math.sqrt(Math.random());
    const r = trunkOuterR * shellBias;
    const isRootHighlight = t < 0.16 && shellBias > 0.80 && Math.random() < 0.45;
    const role = isRootHighlight ? 3 : 7;
    const topFade = t > 0.78 ? (1 - (t - 0.78) / 0.22) * 0.62 + 0.38 : 1.0;
    const alpha = (0.32 + Math.random() * 0.26) * topFade;
    pushParticle(Math.cos(theta) * r, y + randGauss() * 0.015, Math.sin(theta) * r, 1.35 + Math.random() * 1.00, alpha, role, 0, 0.02, 0, 0.9 + Math.random() * 1.6);
  }

  // 3. Champagne-Gold Spiral Swag Garland (6,600)
  const garlandTurns = 4.45;
  for (let i = 0; i < 6600; i++) {
    const u = Math.random();
    const h = 0.03 + (1 - Math.pow(1 - u, 0.58)) * 0.91;
    const theta = h * garlandTurns * Math.PI * 2 + randGauss() * 0.04;
    const { outerR, tierIdx, f } = evaluateCanopy(h, theta);
    const branches = tierBranchCount(tierIdx);
    const phase = tierPhase(tierIdx);
    const swag = -0.062 * Math.pow(Math.abs(Math.sin(((theta - phase) * branches) * 0.5)), 1.4) * (1 - h * 0.5);
    const droopY = -0.22 * (1 - h * 0.55) * (0.48 + 0.52 * (1 - f));
    const bandThick = 0.042 * (1 - 0.36 * h);
    const r = outerR + 0.065 + randGauss() * bandThick;
    const y = treeBottomY + h * treeSpanY + droopY + swag + randGauss() * bandThick;
    const p = Math.random();
    const role = p < 0.84 ? 3 : (p < 0.95 ? 0 : 6);
    let alpha = 0.32 + Math.random() * 0.28;
    if (h > 0.80) alpha *= (1.0 - (h - 0.80) * 1.15);
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, 1.30 + Math.random() * 1.10, alpha, role, p > 0.94 ? 1 : 0, h, 0, 1.5 + Math.random() * 2.6);
  }

  // 4. Golden Apex Teardrop Curl (650)
  for (let i = 0; i < 650; i++) {
    const s = Math.random();
    const strand = i % 2;
    const y = treeTopY - 0.06 + s * 0.45;
    const loopEnvelope = Math.sin(s * Math.PI) * 0.15 * (1 - 0.25 * s);
    const theta = s * Math.PI * 2.2 + strand * Math.PI + randGauss() * 0.05;
    const r = loopEnvelope + Math.abs(randGauss()) * 0.016;
    pushParticle(Math.cos(theta) * r, y + randGauss() * 0.014, Math.sin(theta) * r, 1.45 + Math.random() * 1.10, 0.36 + Math.random() * 0.26, 3, i % 12 === 0 ? 1 : 0, 0.96 + s * 0.04, 1, 2.0 + Math.random() * 2.8);
  }

  // 5. 56 Hanging Ornament Baubles (896)
  const baubleCount = 56;
  const ptsPerBauble = 16;
  for (let b = 0; b < baubleCount; b++) {
    const frac = (b + 0.5) / baubleCount;
    const h = 0.04 + (1 - Math.pow(1 - frac, 0.58)) * 0.82;
    const theta = b * 2.399963 + (Math.random() - 0.5) * 0.22;
    const { outerR, f } = evaluateCanopy(h, theta);
    const droopY = -0.23 * (1 - h * 0.58) * (0.50 + 0.50 * (1 - f));
    const cx = Math.cos(theta) * (outerR * 0.98);
    const cy = treeBottomY + h * treeSpanY + droopY - 0.055;
    const cz = Math.sin(theta) * (outerR * 0.98);
    const baubleRole = b % 3 === 0 ? 3 : (b % 3 === 1 ? 0 : 1);
    const baubleR = 0.068 * (1 - h * 0.24);
    for (let k = 0; k < ptsPerBauble; k++) {
      if (k === 0) {
        pushParticle(cx, cy + baubleR * 0.22, cz, 3.6 + Math.random() * 1.4, 0.68, 6, 1, h, 0, 1.8 + Math.random() * 2.2);
      } else {
        const uS = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const sq = Math.sqrt(Math.max(0, 1 - uS * uS));
        const rad = baubleR * (0.72 + 0.28 * Math.random());
        pushParticle(cx + Math.cos(phi) * sq * rad, cy + uS * rad, cz + Math.sin(phi) * sq * rad, 1.75 + Math.random() * 0.95, 0.36 + Math.random() * 0.18, baubleRole, 0, h, 0, 1.4 + Math.random() * 1.8);
      }
    }
  }

  // 6. Fairy Lights (1,454)
  for (let i = 0; i < 1454; i++) {
    const u = Math.random();
    const h = 0.03 + (1 - Math.pow(1 - u, 0.58)) * 0.91;
    const theta = Math.random() * Math.PI * 2;
    const { outerR, f } = evaluateCanopy(h, theta);
    const droopY = -0.22 * (1 - h * 0.58) * (0.50 + 0.50 * (1 - f));
    const r = outerR * (0.76 + 0.28 * Math.random());
    const y = treeBottomY + h * treeSpanY + droopY + randGauss() * 0.05;
    const isHero = i < 40;
    const role = isHero ? (i % 2 === 0 ? 3 : 6) : (Math.random() < 0.48 ? 6 : (Math.random() < 0.78 ? 3 : 0));
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, isHero ? (3.8 + Math.random() * 2.0) : (2.1 + Math.random() * 2.0), isHero ? (0.56 + Math.random() * 0.20) : (0.32 + Math.random() * 0.26), role, isHero || i % 4 === 0 ? 1 : 0, h, 0, 2.0 + Math.random() * 3.4);
  }

  // 7. Concentric Golden & Rose-Mist Galaxy Ripple Floor (remaining ~17,200)
  const numRings = 10;
  for (let i = 0; i < 13200; i++) {
    const ringF = Math.pow(Math.random(), 0.70) * numRings;
    const ringIdx = Math.min(numRings - 1, Math.floor(ringF));
    const ringBaseR = 1.94 + ringIdx * 0.68 + ringIdx * ringIdx * 0.035;
    const theta = Math.random() * Math.PI * 2;
    const rippleWave = 0.14 * Math.sin(theta * 2.0 + ringIdx * 0.8) + 0.07 * Math.cos(theta * 3.0 - ringIdx * 0.5);
    const ringSigma = 0.105 + ringIdx * 0.020;
    const r = Math.max(1.56, ringBaseR + rippleWave + randGauss() * ringSigma);
    const y = floorY + randGauss() * (0.04 + ringIdx * 0.008);
    const pinkBand = Math.sin(theta * 1.5 - r * 0.72) > 0.56;
    const isGold = pinkBand ? (Math.random() < 0.48) : (Math.random() < 0.85);
    const isSparkle = Math.random() < 0.07;
    const role = isSparkle ? 6 : (isGold ? 4 : 5);
    const edgeFade = Math.max(0.28, 1 - Math.max(0, (r - 7.6) / 5.8));
    const alpha = (isSparkle ? 0.85 : (0.40 + Math.random() * 0.48)) * edgeFade;
    const size = isSparkle ? (3.1 + Math.random() * 2.2) : (1.55 + Math.random() * 1.75);
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, size, alpha, role, isSparkle ? 1 : 0, 0.0, 2, 1.0 + Math.random() * 2.5);
  }

  let innerPoolCount = 0;
  while (idx < PARTICLE_COUNT) {
    const isRootPool = innerPoolCount < 900;
    if (isRootPool) innerPoolCount++;
    const theta = Math.random() * Math.PI * 2;
    const r = isRootPool ? (0.20 + Math.pow(Math.random(), 0.75) * 1.38) : (1.44 + Math.pow(Math.random(), 0.74) * 11.8);
    const y = floorY + randGauss() * (isRootPool ? 0.035 : 0.10);
    const role = isRootPool ? (Math.random() < 0.65 ? 4 : 5) : (Math.random() < 0.76 ? 4 : (Math.random() < 0.90 ? 5 : 6));
    const edgeFade = isRootPool ? (0.55 + 0.45 * (1 - r / 1.6)) : Math.max(0.22, 1 - Math.max(0, (r - 8.2) / 6.0));
    pushParticle(Math.cos(theta) * r, y, Math.sin(theta) * r, isRootPool ? (1.35 + Math.random() * 1.35) : (1.45 + Math.random() * 1.75), (isRootPool ? (0.20 + Math.random() * 0.24) : (0.28 + Math.random() * 0.40)) * edgeFade, role, 0, 0.0, 2, 0.9 + Math.random() * 2.2);
  }

  return { posTree, posGalaxy, aMeta, aExtra, macroRadius };
}

function buildNightSkyStars() {
  let sd = 91823;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const arr = [];
  for (let i = 0; i < 52; i++) {
    let ux = rnd();
    const uy = 0.04 + Math.pow(rnd(), 1.35) * 0.46;
    if (Math.abs(ux - 0.5) < 0.14 && uy > 0.16) {
      ux = ux < 0.5 ? (0.04 + rnd() * 0.28) : (0.68 + rnd() * 0.28);
    }
    arr.push({
      ux, uy,
      r: i < 10 ? (1.35 + rnd() * 0.95) : (0.65 + rnd() * 0.95),
      a: i < 10 ? (0.58 + rnd() * 0.34) : (0.24 + rnd() * 0.42),
      ph: rnd() * Math.PI * 2,
      tw: 1.1 + rnd() * 2.4,
      isCross: i < 8,
      warm: rnd() < 0.45
    });
  }
  return arr;
}

function buildCoupleModel() {
  let sd = 73319;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const parts = [
    // Person 1 (left, leaning back against trunk looking up at stars)
    { kind: 'cap', p: 1, a: [-0.21, 0.06, 0.42], b: [-0.25, 0.22, 0.63], r0: 0.056, r1: 0.048, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.25, 0.22, 0.63], b: [-0.23, 0.045, 0.76], r0: 0.044, r1: 0.036, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.23, 0.04, 0.76], b: [-0.23, 0.04, 0.83], r0: 0.038, r1: 0.034, role: 'boot' },
    { kind: 'cap', p: 1, a: [-0.11, 0.06, 0.42], b: [-0.10, 0.12, 0.65], r0: 0.054, r1: 0.045, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.10, 0.12, 0.65], b: [-0.08, 0.045, 0.80], r0: 0.042, r1: 0.035, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.08, 0.04, 0.80], b: [-0.07, 0.04, 0.87], r0: 0.036, r1: 0.032, role: 'boot' },
    { kind: 'cap', p: 1, a: [-0.17, 0.07, 0.40], b: [-0.16, 0.22, 0.32], r0: 0.106, r1: 0.095, role: 'coat' },
    { kind: 'cap', p: 1, a: [-0.16, 0.21, 0.32], b: [-0.155, 0.36, 0.25], r0: 0.095, r1: 0.086, role: 'coat' },
    { kind: 'cap', p: 1, a: [-0.24, 0.34, 0.26], b: [-0.28, 0.22, 0.44], r0: 0.038, r1: 0.032, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.28, 0.22, 0.44], b: [-0.24, 0.24, 0.61], r0: 0.031, r1: 0.026, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.07, 0.33, 0.26], b: [-0.05, 0.21, 0.36], r0: 0.036, r1: 0.030, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.05, 0.21, 0.36], b: [-0.01, 0.16, 0.47], r0: 0.029, r1: 0.025, role: 'body' },
    { kind: 'cap', p: 1, a: [-0.20, 0.388, 0.27], b: [-0.11, 0.388, 0.27], r0: 0.044, r1: 0.044, role: 'scarf' },
    { kind: 'scarfTail', p: 1, pts: [[-0.19, 0.37, 0.31], [-0.23, 0.29, 0.37], [-0.26, 0.20, 0.40]], r0: 0.030, r1: 0.020, swaySign: -1 },
    { kind: 'head', p: 1, c: [-0.155, 0.498, 0.278], r: 0.093, chin: [-0.15, 0.482, 0.365], crown: [-0.16, 0.580, 0.228], beanie: false },

    // Person 2 (right, snuggled close, beanie pom-pom, arm pointing up at stars)
    { kind: 'cap', p: 2, a: [0.10, 0.055, 0.43], b: [0.11, 0.18, 0.63], r0: 0.050, r1: 0.042, role: 'body' },
    { kind: 'cap', p: 2, a: [0.11, 0.18, 0.63], b: [0.13, 0.042, 0.76], r0: 0.040, r1: 0.032, role: 'body' },
    { kind: 'cap', p: 2, a: [0.13, 0.038, 0.76], b: [0.14, 0.038, 0.82], r0: 0.034, r1: 0.030, role: 'boot' },
    { kind: 'cap', p: 2, a: [0.19, 0.055, 0.42], b: [0.22, 0.16, 0.61], r0: 0.050, r1: 0.042, role: 'body' },
    { kind: 'cap', p: 2, a: [0.22, 0.16, 0.61], b: [0.23, 0.042, 0.74], r0: 0.040, r1: 0.032, role: 'body' },
    { kind: 'cap', p: 2, a: [0.23, 0.038, 0.74], b: [0.24, 0.038, 0.80], r0: 0.034, r1: 0.030, role: 'boot' },
    { kind: 'cap', p: 2, a: [0.145, 0.065, 0.41], b: [0.12, 0.20, 0.33], r0: 0.098, r1: 0.088, role: 'coat' },
    { kind: 'cap', p: 2, a: [0.12, 0.19, 0.33], b: [0.095, 0.33, 0.27], r0: 0.088, r1: 0.078, role: 'coat' },
    { kind: 'cap', p: 2, a: [0.025, 0.31, 0.28], b: [0.03, 0.20, 0.38], r0: 0.033, r1: 0.028, role: 'body' },
    { kind: 'cap', p: 2, a: [0.03, 0.20, 0.38], b: [0.00, 0.16, 0.47], r0: 0.027, r1: 0.024, role: 'body' },
    { kind: 'cap', p: 2, a: [0.17, 0.31, 0.29], b: [0.265, 0.365, 0.40], r0: 0.033, r1: 0.027, role: 'body' },
    { kind: 'cap', p: 2, a: [0.265, 0.365, 0.40], b: [0.355, 0.54, 0.48], r0: 0.026, r1: 0.020, role: 'point' },
    { kind: 'cap', p: 2, a: [0.045, 0.362, 0.29], b: [0.14, 0.358, 0.29], r0: 0.040, r1: 0.040, role: 'scarf' },
    { kind: 'scarfTail', p: 2, pts: [[0.14, 0.345, 0.31], [0.20, 0.26, 0.34], [0.25, 0.18, 0.36]], r0: 0.028, r1: 0.018, swaySign: 1 },
    { kind: 'head', p: 2, c: [0.075, 0.458, 0.295], r: 0.085, chin: [0.078, 0.445, 0.376], crown: [0.060, 0.546, 0.242], beanie: true }
  ];

  const dots = [];
  const addDot = (x, y, z, col, sz, al, sway) => {
    const ang = rnd() * Math.PI * 2;
    dots.push({
      x, y, z, col, sz, al, sway: sway || 0,
      ph: rnd() * Math.PI * 2,
      tw: 1.8 + rnd() * 2.8,
      dx: Math.cos(ang) * (0.45 + rnd() * 1.1),
      dy: 0.45 + rnd() * 1.35,
      dz: Math.sin(ang) * (0.45 + rnd() * 1.1)
    });
  };

  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i];
    if (pt.kind === 'cap') {
      const col = pt.role === 'scarf' ? 1 : (pt.role === 'point' ? 2 : 0);
      const cnt = pt.role === 'coat' ? 16 : (pt.role === 'scarf' ? 14 : (pt.role === 'boot' ? 5 : 8));
      const al = pt.role === 'scarf' ? 0.94 : (pt.role === 'point' ? 0.90 : 0.72);
      for (let k = 0; k < cnt; k++) {
        const t = (k + rnd() * 0.7) / cnt;
        const cx = pt.a[0] + (pt.b[0] - pt.a[0]) * t;
        const cy = pt.a[1] + (pt.b[1] - pt.a[1]) * t;
        const cz = pt.a[2] + (pt.b[2] - pt.a[2]) * t;
        const rad = (pt.r0 + (pt.r1 - pt.r0) * t) * (0.86 + rnd() * 0.20);
        const phi = rnd() * Math.PI * 2;
        addDot(cx + Math.cos(phi) * rad, cy + (rnd() - 0.4) * rad * 0.4, cz + Math.sin(phi) * rad, k % 9 === 0 ? 3 : col, k % 9 === 0 ? 1.25 : 0.85, al, 0);
      }
    } else if (pt.kind === 'scarfTail') {
      for (let s = 0; s < pt.pts.length - 1; s++) {
        const p0 = pt.pts[s];
        const p1 = pt.pts[s + 1];
        for (let j = 0; j < 7; j++) {
          const u = j / 7;
          addDot(
            p0[0] + (p1[0] - p0[0]) * u,
            p0[1] + (p1[1] - p0[1]) * u,
            p0[2] + (p1[2] - p0[2]) * u,
            j === 5 ? 3 : 1, j === 5 ? 1.25 : 0.95, 0.92,
            ((s + u) / (pt.pts.length - 1)) * pt.swaySign
          );
        }
      }
    } else if (pt.kind === 'head') {
      for (let k = 0; k < 28; k++) {
        const u = rnd() * 2 - 1;
        const phi = rnd() * Math.PI * 2;
        const sq = Math.sqrt(Math.max(0, 1 - u * u));
        const isCrown = u > 0.25;
        addDot(
          pt.c[0] + Math.cos(phi) * sq * pt.r * 1.03,
          pt.c[1] + u * pt.r * 1.05,
          pt.c[2] + Math.sin(phi) * sq * pt.r * 1.03,
          isCrown ? (k % 5 === 0 ? 3 : 2) : 0, isCrown ? 0.98 : 0.76, isCrown ? 0.90 : 0.58, 0
        );
      }
      if (pt.beanie) addDot(pt.crown[0], pt.crown[1] + 0.014, pt.crown[2], 3, 1.35, 0.95, 0);
    }
  }
  addDot(-0.005, 0.16, 0.475, 3, 1.55, 0.96, 0);
  addDot(0.36, 0.55, 0.49, 3, 1.60, 0.98, 0);

  const wishMotes = [];
  for (let i = 0; i < 10; i++) {
    wishMotes.push({
      lx: -0.22 + rnd() * 0.56,
      lz: 0.28 + rnd() * 0.32,
      baseY: 0.44 + rnd() * 0.18,
      spanY: 0.48 + rnd() * 0.48,
      speed: 0.16 + rnd() * 0.14,
      ph: rnd() * Math.PI * 2,
      col: i % 3 === 0 ? 1 : (i % 3 === 1 ? 0 : 3),
      sz: 0.75 + rnd() * 0.55
    });
  }
  return { parts, dots, wishMotes };
}

function buildOrnamentClouds() {
  let sd = 42421;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const pushPt = (arr, x, y, c, s, a) => arr.push({ x, y, c, s, a, ph: rnd() * Math.PI * 2, tw: 2.2 + rnd() * 2.8 });

  // 0: Bell
  const bell = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = -0.64 + t * 1.18;
    const hw = 0.18 + 0.14 * Math.sin(t * Math.PI * 0.86) + 0.50 * Math.pow(t, 2.2);
    pushPt(bell, -hw, y, i % 5 === 0 ? 3 : 0, 1.0, 0.95);
    pushPt(bell, hw, y, i % 5 === 2 ? 3 : 0, 1.0, 0.95);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    pushPt(bell, Math.cos(a) * 0.80, 0.54 + Math.sin(a) * 0.14, i % 4 === 0 ? 3 : 0, 0.95, 0.88);
  }
  pushPt(bell, 0, -0.70, 1, 1.2, 0.95);
  pushPt(bell, 0, 0.74, 3, 1.4, 1.0);

  // 1: Candy cane
  const cane = [];
  for (let i = 0; i <= 14; i++) {
    const ang = Math.PI * 1.15 - (i / 14) * Math.PI * 1.15;
    pushPt(cane, -0.08 + Math.cos(ang) * 0.36, -0.34 - Math.sin(ang) * 0.38, i % 2 === 0 ? 2 : 1, 1.0, 0.95);
  }
  for (let i = 1; i <= 14; i++) {
    pushPt(cane, 0.28, -0.34 + (i / 14) * 1.18, i % 2 === 0 ? 2 : 1, 1.0, 0.95);
  }
  pushPt(cane, 0.28, -0.08, 3, 1.35, 1.0);

  // 2: Stocking
  const stocking = [];
  for (let i = 0; i < 14; i++) {
    pushPt(stocking, -0.24 + (i % 7) * 0.11, -0.78 + Math.floor(i / 7) * 0.11, 2, 1.0, 0.96);
  }
  const boot = [
    [0.40, -0.48], [0.38, -0.10], [0.35, 0.28], [0.24, 0.58], [0.02, 0.70],
    [-0.36, 0.78], [-0.72, 0.62], [-0.68, 0.38], [-0.36, 0.24], [-0.20, 0.08], [-0.19, -0.48]
  ];
  for (let s = 0; s < boot.length - 1; s++) {
    for (let j = 0; j < 3; j++) {
      const u = j / 3;
      const px = boot[s][0] + (boot[s + 1][0] - boot[s][0]) * u;
      const py = boot[s][1] + (boot[s + 1][1] - boot[s][1]) * u;
      pushPt(stocking, px, py, (s === 3 || s === 6) ? 0 : 1, 0.98, 0.95);
    }
  }
  pushPt(stocking, -0.58, 0.54, 3, 1.35, 1.0);
  return [bell, cane, stocking];
}

function buildGiftBoxParticles() {
  const pts = [];
  const addPt = (x, y, z, isLid, kind) => {
    const ang = Math.atan2(z, x) + (Math.random() - 0.5) * 0.8;
    const out = isLid ? (0.85 + Math.random() * 1.4) : (0.35 + Math.random() * 0.8);
    pts.push({
      x, y, z, isLid, kind,
      ph: Math.random() * Math.PI * 2,
      svx: Math.cos(ang) * out,
      svy: isLid ? (1.15 + Math.random() * 1.2) : (0.25 + Math.random() * 0.7),
      svz: Math.sin(ang) * out
    });
  };
  const h = 0.78;
  const corners = [
    [-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h],
    [-h, 1.12, -h], [h, 1.12, -h], [h, 1.12, h], [-h, 1.12, h]
  ];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  edges.forEach(([a, b]) => {
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      addPt(
        corners[a][0] + (corners[b][0] - corners[a][0]) * t,
        corners[a][1] + (corners[b][1] - corners[a][1]) * t,
        corners[a][2] + (corners[b][2] - corners[a][2]) * t,
        a >= 4 && b >= 4, i % 5 === 0 ? 2 : 0
      );
    }
  });
  // Golden ribbon cross & bow on top
  for (let i = 0; i < 36; i++) {
    const t = -h + (i / 35) * h * 2;
    addPt(t, 1.16, 0, true, 1);
    addPt(0, 1.16, t, true, 1);
    const y = (i / 35) * 1.12;
    addPt(0, y, h + 0.02, false, 1);
    addPt(0, y, -h - 0.02, false, 1);
    addPt(h + 0.02, y, 0, false, 1);
    addPt(-h - 0.02, y, 0, false, 1);
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    addPt(Math.cos(a) * 0.36, 1.32 + Math.abs(Math.sin(a * 2)) * 0.20, Math.sin(a) * 0.14, true, 1);
  }
  return pts;
}

class ChristmasTreeEngine {
  constructor({ glCanvas, fxCanvas, width, height, dpr, callbacks }) {
    this.glCanvas = glCanvas;
    this.fxCanvas = fxCanvas;
    this.width = width;
    this.height = height;
    this.dpr = Math.min(dpr || 2, 2);
    this.callbacks = callbacks || {};

    this.themeKey = 'pinkgold';
    this.greetingText = 'Merry Christmas';
    this.greetingFrom = '';
    this.showSnow = true;
    this.showGreeting = true;
    this.showPhotos = true;
    this.scattered = false;
    this.photos = [];

    this.rotY = 0.56;
    this.rotX = 0.20;
    this.targetRotX = 0.20;
    this.velY = 0;
    this.camDist = DEFAULT_CAM_DIST;
    this.targetCamDist = DEFAULT_CAM_DIST;
    this.morphProgress = 0;
    this.wishWaveProgress = -1;
    this.wishWaveIntensity = 0;

    this.introActive = true;
    this.introElapsed = 0;
    this.giftWaitElapsed = 0;
    this.introRevealH = 1.20;
    this.introFloorReveal = 0.36;
    this.introStarVis = 0;
    this.greetingRevealed = false;
    this.greetingProg = 0;

    this.isDragging = false;
    this.lastStarScreen = { x: -999, y: -999, r: 22, visible: false };
    this.lastGiftScreen = { x: -999, y: -999, r: 72, visible: false };
    this.coupleHitRect = null;
    this.photoHitRects = [];

    this.coupleGlowPulse = 0;
    this.coupleHearts = [];
    this.skyMeteors = [];
    this.nextMeteorIn = 4.5;
    this.sparks = [];
    this.fwSparks = [];
    this.cometTrail = [];

    this.nightStars = buildNightSkyStars();
    this.coupleModel = buildCoupleModel();
    this.ornamentClouds = buildOrnamentClouds();
    this.giftParticles = buildGiftBoxParticles();
    this.snowflakes = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 2.2,
      vy: 0.04 + Math.random() * 0.08,
      vx: (Math.random() - 0.5) * 0.02,
      ph: Math.random() * Math.PI * 2,
      a: 0.30 + Math.random() * 0.55
    }));

    const data = createTreeParticles();
    this.particleData = data;
    this.gl = null;
    this.glState = null;
    this.fxCtx = fxCanvas.getContext('2d');
    this.rafId = null;
    this.destroyed = false;
    this.lastTime = Date.now();
    this.elapsed = 0;

    this.initCanvases();
    this.initWebGL();
  }

  initCanvases() {
    this.glCanvas.width = Math.max(1, Math.round(this.width * this.dpr));
    this.glCanvas.height = Math.max(1, Math.round(this.height * this.dpr));
    this.fxCanvas.width = Math.max(1, Math.round(this.width * this.dpr));
    this.fxCanvas.height = Math.max(1, Math.round(this.height * this.dpr));
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  initWebGL() {
    const gl = this.glCanvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: false,
      premultipliedAlpha: false
    });
    if (!gl) return;
    this.gl = gl;
    gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);

    const maxPtSize = Math.min(72.0, (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) || [1, 48])[1] || 48.0);
    const vsSource = `
      precision highp float;
      attribute vec3 aPosTree;
      attribute vec3 aPosGalaxy;
      attribute vec4 aMeta;
      attribute vec4 aExtra;
      uniform float uTime, uMorph, uRevealH, uFloorReveal, uRotY, uRotX, uAspect, uDpr, uFovScale, uCamDist, uTargetY, uWishProg, uWishAmp, uMaxPt;
      uniform vec3 uPalette[9];
      varying vec3 vColor;
      varying float vAlpha;
      varying float vShape;
      float easeInOut(float x) {
        return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) * 0.5;
      }
      vec3 pickColor(float role) {
        int idx = int(role + 0.5);
        if (idx == 0) return uPalette[0];
        if (idx == 1) return uPalette[1];
        if (idx == 2) return uPalette[2];
        if (idx == 3) return uPalette[3];
        if (idx == 4) return uPalette[4];
        if (idx == 5) return uPalette[5];
        if (idx == 6) return uPalette[6];
        if (idx == 7) return uPalette[7];
        return uPalette[8];
      }
      void main() {
        float size = aMeta.x, baseAlpha = aMeta.y, phase = aMeta.z, twSpeed = aMeta.w;
        float role = aExtra.x, shape = aExtra.y, normH = aExtra.z, groupKind = aExtra.w;
        vec3 p = aPosTree;
        float revealAlpha = 1.0;
        float revealGoldMix = 0.0;
        if (groupKind > 1.5 && groupKind < 2.5) {
          float r = length(p.xz);
          float floorAngle = -uTime * 0.055;
          float cf = cos(floorAngle), sf = sin(floorAngle);
          p.xz = vec2(p.x * cf - p.z * sf, p.x * sf + p.z * cf);
          p.y += sin(r * 2.1 - uTime * 1.05 + phase * 0.2) * 0.045;
          if (uFloorReveal < 0.999) {
            float maxFloorR = mix(2.5, 13.8, uFloorReveal);
            float ringMask = smoothstep(maxFloorR + 1.5, maxFloorR - 1.2, r);
            revealAlpha = mix(0.16, 1.0, uFloorReveal) * (0.32 + 0.68 * ringMask);
          }
        } else {
          p.xz *= (1.0 + sin(uTime * 1.15 + normH * 4.0) * 0.006);
          if (uRevealH > -0.90) {
            float threshold = uRevealH - fract(phase * 1.73) * 0.08;
            float localR = clamp((normH - threshold) / 0.18, 0.0, 1.0);
            if (localR <= 0.001) {
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
              gl_PointSize = 0.0; vAlpha = 0.0; vColor = vec3(0.0); vShape = 0.0;
              return;
            }
            float e = 1.0 - pow(1.0 - localR, 3.0);
            float swirlAng = (1.0 - e) * 1.35;
            float csR = cos(swirlAng), ssR = sin(swirlAng);
            p.xz = vec2(p.x * csR - p.z * ssR, p.x * ssR + p.z * csR) * mix(0.68, 1.0, e);
            p.y += (1.0 - e) * 0.14;
            revealAlpha = smoothstep(0.0, 0.24, localR);
            revealGoldMix = (1.0 - e) * 0.72;
          }
        }
        if (uMorph > 0.001) {
          float delay = (groupKind < 1.5) ? (normH * 0.24 + fract(phase) * 0.12) : (0.10 + fract(phase) * 0.18);
          float e = easeInOut(clamp((uMorph - delay) / (1.0 - delay), 0.0, 1.0));
          vec3 mixed = mix(p, aPosGalaxy, e);
          float swirl = sin(e * 3.14159265) * (groupKind < 1.5 ? 2.1 : 1.05) * (fract(phase * 3.1) > 0.5 ? 1.0 : -1.0);
          float cs = cos(swirl), ss = sin(swirl);
          p = vec3(mixed.x * cs - mixed.z * ss, mixed.y, mixed.x * ss + mixed.z * cs);
        }
        float cx = cos(uRotX), sx = sin(uRotX);
        float cys = cos(uRotY), sys = sin(uRotY);
        vec3 centered = vec3(p.x, p.y - uTargetY, p.z);
        float rx = centered.x * cys - centered.z * sys;
        float rz0 = centered.x * sys + centered.z * cys;
        float ry = centered.y * cx - rz0 * sx;
        float rz = centered.y * sx + rz0 * cx;
        float viewZ = uCamDist - rz;
        if (viewZ < 0.8) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0; vAlpha = 0.0; vColor = vec3(0.0); vShape = 0.0;
          return;
        }
        gl_Position = vec4((rx * uFovScale / uAspect) / viewZ, (ry * uFovScale) / viewZ, 0.0, 1.0);
        float tw = 0.68 + 0.32 * sin(uTime * twSpeed + phase);
        float waveBoost = 0.0;
        if (uWishAmp > 0.001 && groupKind < 1.5) {
          float dWave = abs(normH - uWishProg);
          if (dWave < 0.18) waveBoost = (1.0 - dWave / 0.18) * uWishAmp;
        }
        float isFloor = step(1.5, groupKind);
        float perspScale = mix(8.8 / viewZ, 8.8 / (pow(viewZ, 0.78) * pow(6.6, 0.22)), isFloor);
        gl_PointSize = clamp(size * perspScale * uDpr * (1.0 + waveBoost * 0.35 + revealGoldMix * 0.30), 1.3 * uDpr, uMaxPt);
        vec3 col = mix(pickColor(role), vec3(1.0, 0.92, 0.65), revealGoldMix);
        col = mix(col, vec3(1.0, 0.96, 0.88), waveBoost * 0.32);
        float treeShade = (groupKind < 1.5) ? (smoothstep(-1.7, 1.35, rz) * 0.44 + 0.56) : 1.0;
        float rawA = baseAlpha * tw * treeShade * 1.42;
        vColor = col;
        vAlpha = clamp((rawA / (1.0 + rawA * 0.24) + waveBoost * 0.20) * revealAlpha, 0.0, 0.92);
        vShape = shape;
      }
    `;
    const fsSource = `
      precision mediump float;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vShape;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float mask = 0.0;
        vec3 finalCol = vColor;
        if (vShape > 0.5) {
          float core = smoothstep(0.44, 0.04, d);
          float halo = exp(-d * 4.2) * 0.54;
          float spikeH = exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 5.2);
          float spikeV = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 5.2);
          mask = clamp(core * 0.82 + halo + (spikeH + spikeV) * 0.56, 0.0, 1.0);
          finalCol = mix(vColor, vec3(1.0), core * 0.58);
        } else {
          float core = smoothstep(0.50, 0.14, d);
          float tight = exp(-d * 4.2);
          mask = clamp(core * 0.72 + tight * 0.44, 0.0, 1.0);
          finalCol = mix(vColor, vec3(1.0, 0.95, 0.98), tight * 0.12);
        }
        gl_FragColor = vec4(finalCol, vAlpha * mask);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const bindBuf = (arr, name, comps) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
    };
    bindBuf(this.particleData.posTree, 'aPosTree', 3);
    bindBuf(this.particleData.posGalaxy, 'aPosGalaxy', 3);
    bindBuf(this.particleData.aMeta, 'aMeta', 4);
    bindBuf(this.particleData.aExtra, 'aExtra', 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);

    this.glState = {
      prog, maxPtSize,
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uMorph: gl.getUniformLocation(prog, 'uMorph'),
      uRevealH: gl.getUniformLocation(prog, 'uRevealH'),
      uFloorReveal: gl.getUniformLocation(prog, 'uFloorReveal'),
      uRotY: gl.getUniformLocation(prog, 'uRotY'),
      uRotX: gl.getUniformLocation(prog, 'uRotX'),
      uAspect: gl.getUniformLocation(prog, 'uAspect'),
      uDpr: gl.getUniformLocation(prog, 'uDpr'),
      uFovScale: gl.getUniformLocation(prog, 'uFovScale'),
      uCamDist: gl.getUniformLocation(prog, 'uCamDist'),
      uTargetY: gl.getUniformLocation(prog, 'uTargetY'),
      uWishProg: gl.getUniformLocation(prog, 'uWishProg'),
      uWishAmp: gl.getUniformLocation(prog, 'uWishAmp'),
      uMaxPt: gl.getUniformLocation(prog, 'uMaxPt'),
      uPalette: gl.getUniformLocation(prog, 'uPalette')
    };
    this.uploadPalette();
  }

  uploadPalette() {
    if (!this.gl || !this.glState) return;
    const pal = (PALETTES[this.themeKey] || PALETTES.pinkgold).colors;
    const flat = new Float32Array(27);
    for (let i = 0; i < 9; i++) {
      flat[i * 3] = pal[i][0];
      flat[i * 3 + 1] = pal[i][1];
      flat[i * 3 + 2] = pal[i][2];
    }
    this.gl.useProgram(this.glState.prog);
    this.gl.uniform3fv(this.glState.uPalette, flat);
  }

  getFovScale(aspect) {
    return aspect < 0.85 ? 2.46 * Math.max(0.66, aspect / 0.66) : 2.46;
  }

  projectWorld(wx, wy, wz) {
    const aspect = this.width / Math.max(1, this.height);
    const fovScale = this.getFovScale(aspect);
    const cys = Math.cos(this.rotY);
    const sys = Math.sin(this.rotY);
    const cx = Math.cos(this.rotX);
    const sx = Math.sin(this.rotX);
    const y0 = wy - TARGET_Y;
    const rx = wx * cys - wz * sys;
    const rz0 = wx * sys + wz * cys;
    const ry = y0 * cx - rz0 * sx;
    const rz = y0 * sx + rz0 * cx;
    const viewZ = this.camDist - rz;
    if (viewZ < 0.8) return null;
    return {
      x: (((rx * fovScale / aspect) / viewZ) * 0.5 + 0.5) * this.width,
      y: (0.5 - ((ry * fovScale) / viewZ) * 0.5) * this.height,
      scale: DEFAULT_CAM_DIST / viewZ,
      pxPerUnit: (fovScale * this.height * 0.5) / viewZ,
      rx, ry, rz, viewZ
    };
  }

  setTheme(key) {
    if (!PALETTES[key]) return;
    this.themeKey = key;
    this.uploadPalette();
    if (!this.introActive) {
      this.wishWaveProgress = 0;
      this.wishWaveIntensity = 0.45;
    }
  }

  setGreeting(msg, from) {
    this.greetingText = (msg || 'Merry Christmas').trim().slice(0, 36);
    if (from !== undefined) this.greetingFrom = String(from || '').trim().slice(0, 16);
  }

  setPhotos(list) {
    this.photos = Array.isArray(list) ? list : [];
  }

  toggleSnow() {
    this.showSnow = !this.showSnow;
    return this.showSnow;
  }

  toggleMorph() {
    if (this.introActive) {
      this.introActive = false;
      this.introRevealH = -1.0;
      this.introFloorReveal = 1.0;
      this.introStarVis = 1.0;
      this.greetingRevealed = true;
      this.greetingProg = 1;
      this.callbacks.onGiftOpened && this.callbacks.onGiftOpened();
    }
    this.scattered = !this.scattered;
    if (!this.scattered) {
      this.wishWaveProgress = 0;
      this.wishWaveIntensity = 0.5;
    }
    return this.scattered;
  }

  replayGiftIntro() {
    this.scattered = false;
    this.morphProgress = 0;
    this.introActive = true;
    this.introElapsed = 0;
    this.giftWaitElapsed = 0;
    this.introRevealH = 1.20;
    this.introFloorReveal = 0.36;
    this.introStarVis = 0;
    this.greetingRevealed = false;
    this.greetingProg = 0;
    this.cometTrail = [];
    this.callbacks.onGiftReady && this.callbacks.onGiftReady();
  }

  openGiftNow() {
    if (!this.introActive || this.introElapsed >= INTRO_OPEN_TIME) return false;
    this.introElapsed = INTRO_OPEN_TIME;
    this.lastGiftScreen.visible = false;
    this.spawnBurst(this.width * 0.5, this.height * 0.65, 28);
    this.callbacks.onGiftOpened && this.callbacks.onGiftOpened();
    return true;
  }

  dragRotate(dx, dy) {
    this.isDragging = true;
    this.rotY -= dx * 0.0072;
    this.velY = -dx * 0.0072;
    this.targetRotX = Math.max(0.06, Math.min(0.72, this.targetRotX + dy * 0.0044));
  }

  endDrag() {
    this.isDragging = false;
  }

  zoomByRatio(ratio) {
    this.targetCamDist = Math.max(MIN_CAM_DIST, Math.min(MAX_CAM_DIST, this.targetCamDist * ratio));
  }

  spawnShootingStar(fromCouple) {
    const goRight = Math.random() < 0.65;
    const sx = fromCouple
      ? this.width * (goRight ? (0.18 + Math.random() * 0.24) : (0.58 + Math.random() * 0.24))
      : this.width * (goRight ? (0.08 + Math.random() * 0.36) : (0.56 + Math.random() * 0.36));
    const sy = this.height * (0.08 + Math.random() * 0.16);
    const ang = goRight ? (0.26 + Math.random() * 0.22) : (Math.PI - 0.26 - Math.random() * 0.22);
    const spd = Math.min(this.width, this.height) * (0.62 + Math.random() * 0.22);
    this.skyMeteors.push({
      x: sx, y: sy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      len: Math.max(48, Math.min(120, this.width * 0.18)),
      life: 0,
      maxLife: 0.95 + Math.random() * 0.40
    });
  }

  spawnBurst(x, y, count) {
    const pal = PALETTES[this.themeKey] || PALETTES.pinkgold;
    const cols = pal.fireworks;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = 34 + Math.random() * 96;
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        life: 1.0,
        decay: 0.95 + Math.random() * 0.65,
        size: 1.6 + Math.random() * 2.2,
        color: cols[i % cols.length]
      });
    }
  }

  launchStarFireworks() {
    const pal = PALETTES[this.themeKey] || PALETTES.pinkgold;
    this.wishWaveProgress = 0;
    this.wishWaveIntensity = 0.72;
    const centers = [
      [this.width * 0.28, this.height * 0.24],
      [this.width * 0.72, this.height * 0.22],
      [this.width * 0.50, this.height * 0.17]
    ];
    centers.forEach(([cx, cy]) => {
      for (let i = 0; i < 36; i++) {
        const a = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.14;
        const spd = 48 + Math.random() * 125;
        this.fwSparks.push({
          x: cx, y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 1.0,
          decay: 0.68 + Math.random() * 0.45,
          size: 1.8 + Math.random() * 2.3,
          color: pal.fireworks[i % pal.fireworks.length]
        });
      }
    });
  }

  handleTap(x, y) {
    if (this.lastGiftScreen.visible) {
      const dx = x - this.lastGiftScreen.x;
      const dy = y - this.lastGiftScreen.y;
      if (dx * dx + dy * dy <= this.lastGiftScreen.r * this.lastGiftScreen.r * 1.4) {
        this.openGiftNow();
        return { kind: 'gift' };
      }
    }
    if (this.lastStarScreen.visible) {
      const dx = x - this.lastStarScreen.x;
      const dy = y - this.lastStarScreen.y;
      if (dx * dx + dy * dy <= Math.pow(this.lastStarScreen.r * 2.1, 2)) {
        this.launchStarFireworks();
        return { kind: 'star' };
      }
    }
    for (let i = this.photoHitRects.length - 1; i >= 0; i--) {
      const hr = this.photoHitRects[i];
      if (Math.abs(x - hr.cx) <= hr.rx && Math.abs(y - hr.cy) <= hr.ry) {
        this.spawnBurst(hr.cx, hr.cy, 22);
        this.callbacks.onOpenPhoto && this.callbacks.onOpenPhoto(hr.idx);
        return { kind: 'photo', idx: hr.idx };
      }
    }
    if (this.coupleHitRect) {
      const hr = this.coupleHitRect;
      if (Math.abs(x - hr.cx) <= hr.rx && Math.abs(y - hr.cy) <= hr.ry) {
        this.coupleGlowPulse = 1.0;
        this.spawnBurst(x, y, 22);
        this.spawnShootingStar(true);
        this.coupleHearts.push({
          lx: -0.02 + (Math.random() - 0.5) * 0.08,
          ly: 0.62,
          lz: 0.34,
          life: 0,
          maxLife: 3.0
        });
        return { kind: 'couple' };
      }
    }
    if (!this.introActive) {
      this.wishWaveProgress = 0;
      this.wishWaveIntensity = 0.55;
      this.spawnBurst(x, y, 18);
      return { kind: 'wish' };
    }
    return { kind: 'none' };
  }

  drawGlowDot(ctx, x, y, r, rgbaCore, rgbaEdge) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgbaCore);
    g.addColorStop(0.38, rgbaEdge);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  updateIntro(dt) {
    if (!this.introActive) return null;
    if (this.introElapsed < INTRO_OPEN_TIME) {
      this.giftWaitElapsed += dt;
      this.introRevealH = 1.20;
      this.introFloorReveal = 0.36;
      this.introStarVis = 0;
      return { opening: false, time: this.giftWaitElapsed };
    }
    this.introElapsed += dt;
    const t = this.introElapsed;
    const openAge = t - INTRO_OPEN_TIME;

    if (t < INTRO_APEX_TIME) {
      const p = clamp01((t - INTRO_OPEN_TIME) / (INTRO_APEX_TIME - INTRO_OPEN_TIME));
      const cy = GIFT_FLOOR_Y + 0.9 + (STAR_WORLD_Y - (GIFT_FLOOR_Y + 0.9)) * Math.pow(p, 0.82);
      const ang = p * Math.PI * 2.4;
      const rad = (1 - p) * 0.32;
      this.cometTrail.push({ wx: Math.cos(ang) * rad, wy: cy, wz: Math.sin(ang) * rad, life: 1.0 });
    } else if (t <= INTRO_SPIRAL_END) {
      const p = clamp01((t - INTRO_SPIRAL_START) / (INTRO_SPIRAL_END - INTRO_SPIRAL_START));
      this.introStarVis = smoothstep(INTRO_APEX_TIME - 0.1, INTRO_APEX_TIME + 0.35, t);
      this.introRevealH = 1.15 - p * 2.15;
      this.introFloorReveal = 0.36 + p * 0.64;
      const h = 1 - p;
      const r = this.particleData.macroRadius(h) + 0.20;
      const ang = p * Math.PI * 6.5;
      const wy = -0.98 + h * 3.06;
      this.cometTrail.push({ wx: Math.cos(ang) * r, wy, wz: Math.sin(ang) * r, life: 1.0 });
    } else {
      this.introStarVis = 1.0;
      this.introRevealH = -1.0;
      this.introFloorReveal = 1.0;
      this.greetingRevealed = true;
    }

    for (let i = this.cometTrail.length - 1; i >= 0; i--) {
      this.cometTrail[i].life -= dt * 1.9;
      if (this.cometTrail[i].life <= 0) this.cometTrail.splice(i, 1);
    }

    if (t >= INTRO_TOTAL_TIME) {
      this.introActive = false;
      this.introRevealH = -1.0;
      this.introFloorReveal = 1.0;
      this.introStarVis = 1.0;
      this.greetingRevealed = true;
    }
    return openAge < 1.55 ? { opening: true, time: openAge } : null;
  }

  drawGiftBox(ctx, pose, palette) {
    const center = this.projectWorld(0, GIFT_FLOOR_Y + 0.56, 0);
    if (!center) return;
    this.lastGiftScreen = {
      x: center.x,
      y: center.y,
      r: Math.max(54, 72 * center.scale),
      visible: !pose.opening
    };
    if (!pose.opening && this.callbacks.onGiftPosition) {
      this.callbacks.onGiftPosition(center.x, center.y + this.lastGiftScreen.r * 1.15);
    }

    const shake = !pose.opening
      ? Math.sin(pose.time * 9.0) * Math.max(0, Math.sin(pose.time * 2.6)) * 0.10
      : 0;
    const lidLift = pose.opening ? clamp01(pose.time / 0.85) : 0;
    const fade = pose.opening ? Math.max(0, 1 - smoothstep(0.35, 1.35, pose.time)) : 1;
    if (fade <= 0.02) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.giftParticles.length; i++) {
      const p = this.giftParticles[i];
      let lx = p.x;
      let ly = p.y;
      let lz = p.z;
      if (shake) {
        const cs = Math.cos(shake);
        const sn = Math.sin(shake);
        const nx = lx * cs - ly * sn;
        const ny = lx * sn + ly * cs;
        lx = nx; ly = ny;
      }
      if (pose.opening) {
        const spread = p.isLid ? lidLift : smoothstep(0.25, 1.35, pose.time);
        lx += p.svx * spread;
        ly += p.svy * spread + (p.isLid ? lidLift * 0.5 : 0);
        lz += p.svz * spread;
      }
      const pr = this.projectWorld(lx, GIFT_FLOOR_Y + ly, lz);
      if (!pr) continue;
      const tw = 0.65 + 0.35 * Math.sin(this.elapsed * 3.2 + p.ph);
      const col = p.kind === 1
        ? `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${(0.92 * fade * tw).toFixed(3)})`
        : (p.kind === 2
          ? `rgba(255,255,255,${(0.95 * fade * tw).toFixed(3)})`
          : `rgba(${palette.accentRgb[0]},${palette.accentRgb[1]},${palette.accentRgb[2]},${(0.84 * fade * tw).toFixed(3)})`);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, Math.max(1.5, 2.6 * pr.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawNightSky(ctx, dt, palette) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.nightStars.length; i++) {
      const s = this.nightStars[i];
      const tw = 0.48 + 0.52 * Math.sin(this.elapsed * s.tw + s.ph);
      const x = s.ux * this.width;
      const y = s.uy * this.height;
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = s.warm ? palette.starEdge : '#f6f9ff';
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.isCross) {
        const arm = s.r * (2.5 + tw * 1.6);
        ctx.strokeStyle = palette.starCore;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }
    if (!this.introActive) {
      this.nextMeteorIn -= dt;
      if (this.nextMeteorIn <= 0 && this.skyMeteors.length < 2) {
        this.spawnShootingStar(false);
        this.nextMeteorIn = 9.0 + Math.random() * 5.5;
      }
    }
    for (let i = this.skyMeteors.length - 1; i >= 0; i--) {
      const m = this.skyMeteors[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const prog = m.life / m.maxLife;
      if (prog >= 1) { this.skyMeteors.splice(i, 1); continue; }
      const fade = Math.sin(prog * Math.PI);
      const spd = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / spd) * m.len * (0.45 + 0.55 * fade);
      const ty = m.y - (m.vy / spd) * m.len * (0.45 + 0.55 * fade);
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, `rgba(255,254,245,${(0.92 * fade).toFixed(3)})`);
      g.addColorStop(0.3, `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${(0.50 * fade).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawStargazerCouple(ctx, dt, palette, curRevealH) {
    this.coupleHitRect = null;
    if (this.coupleGlowPulse > 0) this.coupleGlowPulse = Math.max(0, this.coupleGlowPulse - dt * 1.15);

    const revealA = this.introActive ? clamp01((0.26 - curRevealH) / 0.28) : 1.0;
    const vis = revealA * clamp01(1 - this.morphProgress * 1.55);
    if (vis <= 0.02) return;

    const cW = coupleLocalToWorld(0, 0.26, 0.42);
    const cProj = this.projectWorld(cW.wx, cW.wy, cW.wz);
    if (!cProj) return;
    const isFront = cProj.rz >= -0.18;
    const depthAlpha = isFront ? 1.0 : Math.max(0.36, 0.36 + ((cProj.rz + 0.95) / 0.77) * 0.64);
    const totalAlpha = Math.min(1, vis * depthAlpha);
    if (totalAlpha <= 0.04) return;

    const breath1 = Math.sin(this.elapsed * 1.55) * 0.006;
    const breath2 = Math.sin(this.elapsed * 1.55 + 0.85) * 0.005;
    const gazeNod = Math.sin(this.elapsed * 0.85) * 0.008;
    const windWave = Math.sin(this.elapsed * 2.15) * 0.028;
    const boost = this.coupleGlowPulse * 0.45;

    const projLocal = (lx, ly, lz, pIdx) => {
      const b = pIdx === 1 ? breath1 : (pIdx === 2 ? breath2 : 0);
      const w = coupleLocalToWorld(lx, ly + b, lz);
      return this.projectWorld(w.wx, w.wy, w.wz);
    };

    // Ground glow cushion
    const baseProj = projLocal(0, 0.015, 0.52, 0);
    if (baseProj) {
      const poolR = Math.max(16, baseProj.pxPerUnit * 0.52);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pg = ctx.createRadialGradient(baseProj.x, baseProj.y, poolR * 0.06, baseProj.x, baseProj.y, poolR);
      pg.addColorStop(0, `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${(0.24 * totalAlpha * (1 + boost)).toFixed(3)})`);
      pg.addColorStop(0.6, `${palette.scarfRgba}${(0.12 * totalAlpha).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(baseProj.x, baseProj.y, poolR * 1.18, poolR * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const drawList = [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const track = (x, y, pad) => {
      if (x - pad < minX) minX = x - pad;
      if (x + pad > maxX) maxX = x + pad;
      if (y - pad < minY) minY = y - pad;
      if (y + pad > maxY) maxY = y + pad;
    };

    for (let i = 0; i < this.coupleModel.parts.length; i++) {
      const pt = this.coupleModel.parts[i];
      if (pt.kind === 'cap') {
        const pa = projLocal(pt.a[0], pt.a[1], pt.a[2], pt.p);
        const pb = projLocal(pt.b[0], pt.b[1], pt.b[2], pt.p);
        if (!pa || !pb) continue;
        const ra = Math.max(1.8, pt.r0 * pa.pxPerUnit);
        const rb = Math.max(1.6, pt.r1 * pb.pxPerUnit);
        track(pa.x, pa.y, ra);
        track(pb.x, pb.y, rb);
        drawList.push({ kind: 'cap', viewZ: (pa.viewZ + pb.viewZ) * 0.5, pa, pb, ra, rb, role: pt.role });
      } else if (pt.kind === 'scarfTail') {
        const p0 = projLocal(pt.pts[0][0], pt.pts[0][1], pt.pts[0][2], pt.p);
        const p1 = projLocal(pt.pts[1][0] + windWave * 0.55 * pt.swaySign, pt.pts[1][1], pt.pts[1][2] + Math.abs(windWave) * 0.35, pt.p);
        const p2 = projLocal(pt.pts[2][0] + windWave * 1.15 * pt.swaySign, pt.pts[2][1], pt.pts[2][2] + Math.abs(windWave) * 0.65, pt.p);
        if (!p0 || !p1 || !p2) continue;
        drawList.push({ kind: 'scarfTail', viewZ: (p0.viewZ + p1.viewZ + p2.viewZ) / 3, p0, p1, p2, r0: Math.max(1.5, pt.r0 * p0.pxPerUnit) });
      } else if (pt.kind === 'head') {
        const pc = projLocal(pt.c[0], pt.c[1] + gazeNod, pt.c[2], pt.p);
        const pChin = projLocal(pt.chin[0], pt.chin[1] + gazeNod * 1.2, pt.chin[2], pt.p);
        const pCrown = projLocal(pt.crown[0], pt.crown[1] + gazeNod * 0.5, pt.crown[2], pt.p);
        if (!pc || !pChin || !pCrown) continue;
        const rPx = Math.max(3.2, pt.r * pc.pxPerUnit);
        track(pc.x, pc.y, rPx * 1.3);
        drawList.push({ kind: 'head', viewZ: pc.viewZ - 0.01, pc, pChin, pCrown, rPx, beanie: pt.beanie });
      }
    }
    drawList.sort((a, b) => b.viewZ - a.viewZ);

    // Seamless 3-pass silhouette
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < drawList.length; i++) {
      const it = drawList[i];
      if (it.kind === 'cap' && it.role !== 'scarf') {
        ctx.strokeStyle = `${palette.rimRgba}${(0.44 * totalAlpha * (1 + boost)).toFixed(3)})`;
        ctx.lineWidth = it.ra + it.rb + 2.8;
        ctx.beginPath(); ctx.moveTo(it.pa.x, it.pa.y); ctx.lineTo(it.pb.x, it.pb.y); ctx.stroke();
      } else if (it.kind === 'head') {
        const g = ctx.createRadialGradient(it.pc.x, it.pc.y - it.rPx * 0.2, it.rPx * 0.4, it.pc.x, it.pc.y, it.rPx * 1.45);
        g.addColorStop(0, `${palette.rimRgba}${(0.46 * totalAlpha * (1 + boost)).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(it.pc.x, it.pc.y, it.rPx * 1.45, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < drawList.length; i++) {
      const it = drawList[i];
      if (it.kind === 'cap' && it.role !== 'scarf') {
        ctx.strokeStyle = `rgba(11,5,22,${(0.88 * totalAlpha).toFixed(3)})`;
        ctx.lineWidth = it.ra + it.rb + 0.4;
        ctx.beginPath(); ctx.moveTo(it.pa.x, it.pa.y); ctx.lineTo(it.pb.x, it.pb.y); ctx.stroke();
      } else if (it.kind === 'head') {
        ctx.fillStyle = `rgba(12,6,24,${(0.90 * totalAlpha).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(it.pChin.x, it.pChin.y, it.rPx * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(it.pc.x, it.pc.y, it.rPx, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < drawList.length; i++) {
      const it = drawList[i];
      if (it.kind === 'cap' && it.role === 'scarf') {
        ctx.strokeStyle = `${palette.scarfRgba}${(0.88 * totalAlpha).toFixed(3)})`;
        ctx.lineWidth = (it.ra + it.rb) * 0.95;
        ctx.beginPath(); ctx.moveTo(it.pa.x, it.pa.y); ctx.lineTo(it.pb.x, it.pb.y); ctx.stroke();
      } else if (it.kind === 'scarfTail') {
        ctx.strokeStyle = `${palette.scarfRgba}${(0.82 * totalAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(2.0, it.r0 * 1.48);
        ctx.beginPath(); ctx.moveTo(it.p0.x, it.p0.y); ctx.quadraticCurveTo(it.p1.x, it.p1.y, it.p2.x, it.p2.y); ctx.stroke();
      } else if (it.kind === 'head') {
        ctx.strokeStyle = `${palette.rimRgba}${(0.72 * totalAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, it.rPx * 0.14);
        ctx.beginPath(); ctx.arc(it.pc.x, it.pc.y, it.rPx * 0.96, -Math.PI * 0.92, -Math.PI * 0.08); ctx.stroke();
        if (it.beanie) {
          ctx.fillStyle = `rgba(255,248,240,${(0.88 * totalAlpha).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(it.pCrown.x, it.pCrown.y, Math.max(2.0, it.rPx * 0.30), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();

    // Stardust rim particles + rising wish motes + rising hearts
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const scatter = this.morphProgress * 1.25;
    for (let i = 0; i < this.coupleModel.dots.length; i++) {
      const d = this.coupleModel.dots[i];
      const w = coupleLocalToWorld(
        d.x + (d.sway ? windWave * d.sway : 0) + d.dx * scatter,
        d.y + (d.x < 0 ? breath1 : breath2) + d.dy * scatter,
        d.z + d.dz * scatter
      );
      const pr = this.projectWorld(w.wx, w.wy, w.wz);
      if (!pr) continue;
      const tw = 0.65 + 0.35 * Math.sin(this.elapsed * d.tw + d.ph);
      const a = Math.min(1, totalAlpha * d.al * tw * (1 + boost * 0.5));
      if (a <= 0.04) continue;
      ctx.fillStyle = d.col === 1
        ? `${palette.scarfRgba}${a.toFixed(3)})`
        : (d.col === 3
          ? `rgba(255,254,244,${a.toFixed(3)})`
          : `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${a.toFixed(3)})`);
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, Math.max(1.0, d.sz * 1.55 * pr.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < this.coupleModel.wishMotes.length; i++) {
      const m = this.coupleModel.wishMotes[i];
      const cyc = ((this.elapsed * m.speed + m.ph) % 1 + 1) % 1;
      const w = coupleLocalToWorld(m.lx + Math.sin(this.elapsed * 1.4 + m.ph * 5) * 0.035, m.baseY + cyc * m.spanY, m.lz);
      const pr = this.projectWorld(w.wx, w.wy, w.wz);
      if (!pr) continue;
      const fade = Math.sin(cyc * Math.PI);
      ctx.fillStyle = m.col === 1
        ? `${palette.scarfRgba}${(0.75 * totalAlpha * fade).toFixed(3)})`
        : `rgba(255,242,200,${(0.75 * totalAlpha * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, Math.max(1.1, m.sz * 1.7 * pr.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.coupleHearts.length - 1; i >= 0; i--) {
      const h = this.coupleHearts[i];
      h.life += dt;
      const prog = h.life / h.maxLife;
      if (prog >= 1) { this.coupleHearts.splice(i, 1); continue; }
      const fade = Math.sin(prog * Math.PI);
      const w = coupleLocalToWorld(h.lx + Math.sin(prog * 4.5) * 0.05, h.ly + prog * 0.92, h.lz + 0.08);
      const pr = this.projectWorld(w.wx, w.wy, w.wz);
      if (!pr) continue;
      const hr = Math.max(10, 19 * pr.scale * (0.65 + 0.50 * Math.sin(prog * Math.PI * 0.7)));
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) / 16;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
        ctx.fillStyle = k % 4 === 0
          ? `rgba(255,254,240,${(0.95 * fade).toFixed(3)})`
          : `${palette.scarfRgba}${(0.95 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pr.x + hx * hr, pr.y + hy * hr, Math.max(1.8, 2.8 * pr.scale), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    if (totalAlpha > 0.55 && isFinite(minX) && isFinite(maxX)) {
      this.coupleHitRect = {
        cx: (minX + maxX) * 0.5,
        cy: (minY + maxY) * 0.5,
        rx: Math.max(28, (maxX - minX) * 0.5 + 14),
        ry: Math.max(26, (maxY - minY) * 0.5 + 14)
      };
    }
  }

  drawHangingPhotos(ctx, palette, curRevealH) {
    this.photoHitRects = [];
    if (!this.showPhotos || this.photos.length === 0) return;
    const total = this.photos.length;
    const items = [];
    for (let i = 0; i < total; i++) {
      const frac = (i + 0.5) / total;
      const h = 0.14 + frac * 0.66;
      const ang = i * 2.399963 + 0.35;
      const r = this.particleData.macroRadius(h) * 1.04;
      const wy = -0.98 + h * 3.06 - 0.12 * (1 - h * 0.5);
      const revealA = (this.introActive && curRevealH > -0.90) ? clamp01((h - curRevealH) / 0.16) : 1.0;
      if (revealA <= 0.03) continue;
      const pr = this.projectWorld(Math.cos(ang) * r, wy, Math.sin(ang) * r);
      if (!pr) continue;
      items.push({ idx: i, pr, revealA, phase: i * 1.3 });
    }
    items.sort((a, b) => b.pr.viewZ - a.pr.viewZ);

    const uiScale = Math.max(0.85, Math.min(1.20, Math.min(this.width, this.height) / 560));
    for (let k = 0; k < items.length; k++) {
      const { idx, pr, revealA, phase } = items[k];
      const isFront = pr.rz >= -0.25;
      const depthA = isFront ? 1.0 : Math.max(0.32, 0.34 + ((pr.rz + 1.8) / 1.55) * 0.54);
      const totalA = Math.min(1, revealA * depthA * (1 - this.morphProgress * 0.25));
      if (totalA <= 0.04) continue;
      const ornR = Math.max(7.5, Math.min(30, 15 * uiScale * pr.scale));
      const cy = ornR * 0.85;
      const sway = Math.sin(this.elapsed * 1.65 + phase) * 0.08;
      const cloud = this.ornamentClouds[idx % 3];

      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(sway);

      const bg = ctx.createRadialGradient(0, cy, ornR * 0.1, 0, cy, ornR * 1.35);
      bg.addColorStop(0, `rgba(6,2,12,${(0.45 * totalA).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(6,2,12,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, cy, ornR * 1.35, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = palette.starEdge;
      ctx.globalAlpha = totalA * 0.8;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -ornR * 0.45); ctx.lineTo(0, cy - ornR * 0.8); ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < cloud.length; j++) {
        const pt = cloud[j];
        const tw = 0.68 + 0.32 * Math.sin(this.elapsed * pt.tw + pt.ph);
        const a = Math.min(1, totalA * pt.a * tw);
        ctx.fillStyle = pt.c === 1
          ? `${palette.scarfRgba}${a.toFixed(3)})`
          : (pt.c === 2 || pt.c === 3
            ? `rgba(255,252,248,${a.toFixed(3)})`
            : `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${a.toFixed(3)})`);
        ctx.beginPath();
        ctx.arc(pt.x * ornR, cy + pt.y * ornR, Math.max(1.2, ornR * 0.12 * pt.s), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (revealA > 0.65 && depthA > 0.42) {
        this.photoHitRects.push({
          idx,
          cx: pr.x,
          cy: pr.y + cy,
          rx: Math.max(22, ornR * 1.5),
          ry: Math.max(22, ornR * 1.5)
        });
      }
    }
  }

  drawTopperStar(ctx, palette) {
    const starProj = this.projectWorld(0, STAR_WORLD_Y, 0);
    const starIntro = this.introActive ? this.introStarVis : 1.0;
    const vis = Math.max(0, 1 - this.morphProgress * 1.35) * starIntro;
    if (!starProj || vis <= 0.01) {
      this.lastStarScreen.visible = false;
      return;
    }
    const rOuter = Math.max(13, Math.min(22, this.height * 0.032)) * starProj.scale;
    const rInner = rOuter * 0.44;
    this.lastStarScreen = { x: starProj.x, y: starProj.y, r: rOuter, visible: starIntro > 0.75 };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.drawGlowDot(
      ctx,
      starProj.x,
      starProj.y,
      rOuter * 3.1,
      `rgba(255,254,244,${(0.75 * vis).toFixed(3)})`,
      `rgba(${palette.starHalo[0]},${palette.starHalo[1]},${palette.starHalo[2]},${(0.32 * vis).toFixed(3)})`
    );
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? rOuter : rInner;
      const sx = starProj.x + Math.cos(ang) * r;
      const sy = starProj.y + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = palette.starCore;
    ctx.globalAlpha = vis;
    ctx.fill();
    ctx.restore();
  }

  drawSnowAndSparks(ctx, dt) {
    ctx.save();
    if (this.showSnow) {
      for (let i = 0; i < this.snowflakes.length; i++) {
        const f = this.snowflakes[i];
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(this.elapsed * 0.9 + f.ph) * 0.012) * dt;
        if (f.y > 1.04) { f.y = -0.04; f.x = Math.random(); }
        if (f.x < -0.04) f.x = 1.04;
        if (f.x > 1.04) f.x = -0.04;
        ctx.fillStyle = `rgba(255,250,255,${f.a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x * this.width, f.y * this.height, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.cometTrail.length - 1; i >= 0; i--) {
      const c = this.cometTrail[i];
      const pr = this.projectWorld(c.wx, c.wy, c.wz);
      if (!pr) continue;
      this.drawGlowDot(ctx, pr.x, pr.y, Math.max(4, 10 * pr.scale * c.life), `rgba(255,254,244,${c.life.toFixed(3)})`, `rgba(255,220,140,${(0.55 * c.life).toFixed(3)})`);
    }

    const stepSparks = (arr, grav) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const sp = arr[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += grav * dt;
        sp.vx *= Math.pow(0.32, dt);
        sp.life -= sp.decay * dt;
        if (sp.life <= 0) { arr.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.4 + sp.life * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    };
    stepSparks(this.sparks, 84);
    stepSparks(this.fwSparks, 72);
    ctx.restore();
  }

  drawGreeting(ctx, dt, palette) {
    if (!this.showGreeting || !this.greetingRevealed) return;
    this.greetingProg = Math.min(1, this.greetingProg + dt * 0.9);
    const text = (this.greetingText || 'Merry Christmas').trim();
    if (!text) return;

    const alpha = smoothstep(0, 1, this.greetingProg);
    const fontSize = Math.max(20, Math.min(34, Math.round(this.width * 0.072)));
    const yPos = Math.max(92, this.height * 0.145);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = alpha * 0.94;
    ctx.font = `italic 600 ${fontSize}px Georgia, "PingFang SC", serif`;
    ctx.shadowColor = palette.textGlowOuter;
    ctx.shadowBlur = 16;
    ctx.fillStyle = palette.textCore;
    ctx.fillText(text, this.width * 0.5, yPos);

    if (this.greetingFrom) {
      const sigSize = Math.max(12, Math.round(fontSize * 0.48));
      ctx.font = `400 ${sigSize}px "PingFang SC", Georgia, serif`;
      ctx.fillStyle = palette.starEdge;
      ctx.fillText(`—— ${this.greetingFrom}`, this.width * 0.5, yPos + fontSize * 0.95);
    }
    ctx.restore();
  }

  renderFrame() {
    if (this.destroyed) return;
    const now = Date.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const palette = PALETTES[this.themeKey] || PALETTES.pinkgold;
    const giftPose = this.updateIntro(dt);

    if (!this.isDragging) {
      const autoSpin = (this.introActive && this.introElapsed < INTRO_OPEN_TIME) ? 0.055 : 0.15;
      this.rotY += autoSpin * dt + this.velY;
      this.velY *= Math.pow(0.05, dt);
      if (Math.abs(this.velY) < 0.00005) this.velY = 0;
    }
    this.rotX += (this.targetRotX - this.rotX) * Math.min(1, dt * 6.5);
    this.camDist += (this.targetCamDist - this.camDist) * Math.min(1, dt * 8.5);

    const targetMorph = this.scattered ? 1 : 0;
    this.morphProgress += (targetMorph - this.morphProgress) * Math.min(1, dt * 2.2);
    if (Math.abs(targetMorph - this.morphProgress) < 0.001) this.morphProgress = targetMorph;

    if (this.wishWaveProgress >= 0) {
      this.wishWaveProgress += dt * 0.78;
      if (this.wishWaveProgress > 1.32) {
        this.wishWaveProgress = -1;
        this.wishWaveIntensity = 0;
      }
    }

    const curRevealH = this.introActive ? this.introRevealH : -1.0;
    const curFloorReveal = this.introActive ? this.introFloorReveal : 1.0;

    if (this.gl && this.glState) {
      const gl = this.gl;
      const st = this.glState;
      const aspect = this.width / Math.max(1, this.height);
      gl.clearColor(palette.bg[0], palette.bg[1], palette.bg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(st.prog);
      gl.uniform1f(st.uTime, this.elapsed);
      gl.uniform1f(st.uMorph, this.morphProgress);
      gl.uniform1f(st.uRevealH, curRevealH);
      gl.uniform1f(st.uFloorReveal, curFloorReveal);
      gl.uniform1f(st.uRotY, this.rotY);
      gl.uniform1f(st.uRotX, this.rotX);
      gl.uniform1f(st.uAspect, aspect);
      gl.uniform1f(st.uDpr, this.dpr);
      gl.uniform1f(st.uFovScale, this.getFovScale(aspect));
      gl.uniform1f(st.uCamDist, this.camDist);
      gl.uniform1f(st.uTargetY, TARGET_Y);
      gl.uniform1f(st.uWishProg, this.wishWaveProgress);
      gl.uniform1f(st.uWishAmp, this.wishWaveIntensity);
      gl.uniform1f(st.uMaxPt, st.maxPtSize);
      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
    }

    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawNightSky(ctx, dt, palette);
    this.drawStargazerCouple(ctx, dt, palette, curRevealH);
    this.drawHangingPhotos(ctx, palette, curRevealH);
    if (giftPose) this.drawGiftBox(ctx, giftPose, palette);
    else this.lastGiftScreen.visible = false;
    this.drawTopperStar(ctx, palette);
    this.drawSnowAndSparks(ctx, dt);
    this.drawGreeting(ctx, dt, palette);

    this.rafId = this.glCanvas.requestAnimationFrame(() => this.renderFrame());
  }

  start() {
    if (this.destroyed) return;
    this.lastTime = Date.now();
    this.rafId = this.glCanvas.requestAnimationFrame(() => this.renderFrame());
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId && this.glCanvas && this.glCanvas.cancelAnimationFrame) {
      this.glCanvas.cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
  }
}

module.exports = { ChristmasTreeEngine };
