const { PALETTES, THEME_CODE_TO_KEY, THEME_KEY_TO_CODE } = require('./palettes');

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function utf8ToBytes(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let cp = str.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      cp = ((cp - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
    }
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return out;
}

function bytesToUtf8(bytes) {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++];
    if (b0 < 0x80) out += String.fromCharCode(b0);
    else if ((b0 & 0xe0) === 0xc0) {
      const b1 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b0 & 0x1f) << 6) | b1);
    } else if ((b0 & 0xf0) === 0xe0) {
      const b1 = bytes[i++] & 0x3f;
      const b2 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b0 & 0x0f) << 12) | (b1 << 6) | b2);
    } else {
      const b1 = bytes[i++] & 0x3f;
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      let cp = ((b0 & 0x07) << 18) | (b1 << 12) | (b2 << 6) | b3;
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

function encodeBase64Url(str) {
  const bytes = utf8ToBytes(str);
  let res = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    res += B64_CHARS[b0 >> 2];
    res += B64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    if (has1) res += B64_CHARS[((b1 & 15) << 2) | (b2 >> 6)];
    if (has2) res += B64_CHARS[b2 & 63];
  }
  return res;
}

function decodeBase64Url(input) {
  const clean = String(input || '').replace(/[^A-Za-z0-9\-_]/g, '');
  const bytes = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_CHARS.indexOf(clean[i]);
    const c1 = B64_CHARS.indexOf(clean[i + 1]);
    const c2 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : -1;
    const c3 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : -1;
    if (c0 < 0 || c1 < 0) break;
    bytes.push((c0 << 2) | (c1 >> 4));
    if (c2 >= 0) bytes.push(((c1 & 15) << 4) | (c2 >> 2));
    if (c3 >= 0) bytes.push(((c2 & 3) << 6) | c3);
  }
  return bytesToUtf8(bytes);
}

function encodeSharePayload(msg, from, themeKey) {
  const parts = [
    (msg || 'Merry Christmas').trim().slice(0, 36),
    (from || '').trim().slice(0, 16),
    THEME_KEY_TO_CODE[themeKey] || '',
    '1'
  ];
  while (parts.length > 0 && parts[parts.length - 1] === '') parts.pop();
  if (parts.length === 1 && parts[0] === 'Merry Christmas') return '';
  return encodeBase64Url(parts.join('\n'));
}

function decodeSharePayload(s) {
  try {
    const raw = decodeBase64Url(s);
    const parts = raw.split('\n');
    const theme = THEME_CODE_TO_KEY[parts[2] || ''] || 'pinkgold';
    return {
      msg: (parts[0] || '').trim().slice(0, 36) || 'Merry Christmas',
      from: (parts[1] || '').trim().slice(0, 16),
      theme: PALETTES[theme] ? theme : 'pinkgold'
    };
  } catch (_) {
    return null;
  }
}

function randomId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Save custom tree card (greeting + theme + photos) to WeChat CloudBase for Moments / friend sharing
async function saveCardToCloud({ msg, from, theme, photos }) {
  if (!wx.cloud) throw new Error('CloudBase not initialized');
  const uploadedPhotos = [];
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    let fileID = p.fileID || '';
    if (!fileID && p.url) {
      if (p.url.startsWith('cloud://')) {
        fileID = p.url;
      } else {
        const ext = (p.url.match(/\.([a-zA-Z0-9]+)$/) || ['', 'jpg'])[1];
        const cloudPath = `christmas-cards/${randomId()}-${i}.${ext}`;
        const up = await wx.cloud.uploadFile({
          cloudPath,
          filePath: p.url
        });
        fileID = up.fileID;
      }
    }
    if (fileID) {
      uploadedPhotos.push({
        id: p.id || `p_${i}`,
        fileID,
        caption: (p.caption || '').slice(0, 40)
      });
    }
  }

  const db = wx.cloud.database();
  const res = await db.collection('christmas_cards').add({
    data: {
      msg: (msg || 'Merry Christmas').trim().slice(0, 36),
      from: (from || '').trim().slice(0, 16),
      theme: PALETTES[theme] ? theme : 'pinkgold',
      photos: uploadedPhotos,
      createdAt: Date.now()
    }
  });
  return { cardId: res._id, uploadedPhotos };
}

async function loadCardFromCloud(cardId) {
  if (!wx.cloud || !cardId) return null;
  const db = wx.cloud.database();
  const res = await db.collection('christmas_cards').doc(cardId).get();
  if (!res || !res.data) return null;
  const doc = res.data;
  const photos = Array.isArray(doc.photos)
    ? doc.photos.map((p, idx) => ({
        id: p.id || `cloud_${idx}`,
        url: p.fileID || p.url || '',
        fileID: p.fileID || '',
        caption: p.caption || ''
      })).filter((p) => p.url)
    : [];
  return {
    msg: doc.msg || 'Merry Christmas',
    from: doc.from || '',
    theme: PALETTES[doc.theme] ? doc.theme : 'pinkgold',
    photos
  };
}

module.exports = {
  encodeSharePayload,
  decodeSharePayload,
  saveCardToCloud,
  loadCardFromCloud
};
