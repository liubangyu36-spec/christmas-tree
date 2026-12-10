const { ChristmasTreeEngine } = require('../../utils/tree-engine');
const { PALETTES } = require('../../utils/palettes');
const { encodeSharePayload, decodeSharePayload, saveCardToCloud, loadCardFromCloud } = require('../../utils/share-codec');

const LOCAL_PHOTO_KEY = 'xmas_mp_photos_v1';
const MAX_PHOTOS = 12;

Page({
  data: {
    topBarTop: 94,
    showOpenGiftBtn: true,
    giftBtnX: 180,
    giftBtnY: 460,
    musicPlaying: false,
    toolsVisible: false,
    greetingEditorOpen: false,
    photoModalOpen: false,
    shareModalOpen: false,
    lightboxIndex: -1,
    themeKey: 'pinkgold',
    greetingText: 'Merry Christmas',
    greetingFrom: '',
    showSnow: true,
    scattered: false,
    photos: [],
    cloudEnabled: false,
    syncingCloud: false,
    sharedCardId: '',
    cloudSyncStatus: ''
  },

  onLoad(options) {
    const app = getApp();
    const cloudEnabled = Boolean(app && app.globalData && app.globalData.cloudEnabled);
    const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    let topBarTop = (sys.statusBarHeight || 24) + 52;
    try {
      if (wx.getMenuButtonBoundingClientRect) {
        const cap = wx.getMenuButtonBoundingClientRect();
        if (cap && cap.bottom) topBarTop = cap.bottom + 10;
      }
    } catch (_) {}

    const initPatch = {
      topBarTop,
      cloudEnabled,
      giftBtnX: Math.round((sys.windowWidth || 375) * 0.5),
      giftBtnY: Math.round((sys.windowHeight || 667) * 0.72)
    };

    if (options && options.s) {
      const decoded = decodeSharePayload(options.s);
      if (decoded) {
        initPatch.greetingText = decoded.msg;
        initPatch.greetingFrom = decoded.from;
        initPatch.themeKey = decoded.theme;
      }
    } else if (options) {
      if (options.msg) initPatch.greetingText = decodeURIComponent(options.msg).slice(0, 36);
      if (options.from) initPatch.greetingFrom = decodeURIComponent(options.from).slice(0, 16);
      if (options.theme && PALETTES[options.theme]) initPatch.themeKey = options.theme;
    }

    if (options && options.cardId) {
      initPatch.sharedCardId = options.cardId;
    } else {
      try {
        const cached = wx.getStorageSync(LOCAL_PHOTO_KEY);
        if (Array.isArray(cached) && cached.length > 0) {
          initPatch.photos = cached.slice(0, MAX_PHOTOS);
        }
      } catch (_) {}
    }

    this.setData(initPatch);

    if (wx.showShareMenu) {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline']
      });
    }

    this.initAudio();

    if (options && options.cardId && cloudEnabled) {
      this.fetchSharedCloudCard(options.cardId);
    }
  },

  onReady() {
    this.initCanvases();
  },

  onUnload() {
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
    if (this.audio) {
      this.audio.stop();
      this.audio.destroy();
      this.audio = null;
    }
  },

  onHide() {
    if (this.audio && this.data.musicPlaying) {
      this.audio.pause();
    }
  },

  initAudio() {
    const audio = wx.createInnerAudioContext();
    audio.src = '/assets/background-music.m4a';
    audio.loop = true;
    audio.obeyMuteSwitch = false;
    audio.onPlay(() => this.setData({ musicPlaying: true }));
    audio.onPause(() => this.setData({ musicPlaying: false }));
    audio.onStop(() => this.setData({ musicPlaying: false }));
    audio.onError(() => {
      this.setData({ musicPlaying: false });
      wx.showToast({ title: '音乐加载失败，请重试', icon: 'none' });
    });
    this.audio = audio;
  },

  initCanvases() {
    const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const width = sys.windowWidth || 375;
    const height = sys.windowHeight || 667;
    const dpr = Math.min(sys.pixelRatio || 2, 2);

    const query = wx.createSelectorQuery();
    query.select('#gl-canvas').node();
    query.select('#fx-canvas').node();
    query.exec((res) => {
      if (!res || !res[0] || !res[0].node || !res[1] || !res[1].node) return;
      const glCanvas = res[0].node;
      const fxCanvas = res[1].node;
      const engine = new ChristmasTreeEngine({
        glCanvas,
        fxCanvas,
        width,
        height,
        dpr,
        callbacks: {
          onGiftPosition: (gx, gy) => {
            if (this.data.showOpenGiftBtn && (Math.abs(gx - this.data.giftBtnX) > 4 || Math.abs(gy - this.data.giftBtnY) > 4)) {
              this.setData({ giftBtnX: Math.round(gx), giftBtnY: Math.round(gy) });
            }
          },
          onGiftOpened: () => {
            this.setData({ showOpenGiftBtn: false });
            this.startMusicIfIdle();
          },
          onGiftReady: () => {
            this.setData({ showOpenGiftBtn: true });
          },
          onOpenPhoto: (idx) => {
            if (idx >= 0 && idx < this.data.photos.length) {
              this.setData({ lightboxIndex: idx });
            }
          }
        }
      });
      engine.setTheme(this.data.themeKey);
      engine.setGreeting(this.data.greetingText, this.data.greetingFrom);
      engine.setPhotos(this.data.photos);
      engine.start();
      this.engine = engine;
    });
  },

  async fetchSharedCloudCard(cardId) {
    try {
      const card = await loadCardFromCloud(cardId);
      if (!card) return;
      this.setData({
        greetingText: card.msg,
        greetingFrom: card.from,
        themeKey: card.theme,
        photos: card.photos
      });
      if (this.engine) {
        this.engine.setTheme(card.theme);
        this.engine.setGreeting(card.msg, card.from);
        this.engine.setPhotos(card.photos);
      }
    } catch (err) {
      console.warn('Load cloud card failed:', err);
    }
  },

  startMusicIfIdle() {
    if (this.audio && !this.data.musicPlaying) {
      this.audio.play();
    }
  },

  onOpenGiftTap() {
    this.startMusicIfIdle();
    if (this.engine) this.engine.openGiftNow();
    this.setData({ showOpenGiftBtn: false });
  },

  onToggleMusic() {
    if (!this.audio) return;
    if (this.data.musicPlaying) this.audio.pause();
    else this.audio.play();
  },

  onToggleTools() {
    this.setData({
      toolsVisible: !this.data.toolsVisible,
      greetingEditorOpen: false
    });
  },

  onSelectTheme(e) {
    const key = e.currentTarget.dataset.theme;
    if (!PALETTES[key]) return;
    this.setData({ themeKey: key, sharedCardId: '' });
    if (this.engine) this.engine.setTheme(key);
  },

  onReplayGift() {
    if (this.engine) this.engine.replayGiftIntro();
  },

  onToggleSnow() {
    const next = this.engine ? this.engine.toggleSnow() : !this.data.showSnow;
    this.setData({ showSnow: next });
  },

  onToggleMorph() {
    const next = this.engine ? this.engine.toggleMorph() : !this.data.scattered;
    this.setData({ scattered: next });
  },

  onToggleGreetingEditor() {
    this.setData({ greetingEditorOpen: !this.data.greetingEditorOpen });
  },

  onCloseGreetingEditor() {
    this.setData({ greetingEditorOpen: false });
  },

  onGreetingInput(e) {
    const val = (e.detail.value || '').slice(0, 36);
    this.setData({ greetingText: val, sharedCardId: '' });
    if (this.engine) this.engine.setGreeting(val, this.data.greetingFrom);
  },

  onFromInput(e) {
    const val = (e.detail.value || '').slice(0, 16);
    this.setData({ greetingFrom: val, sharedCardId: '' });
    if (this.engine) this.engine.setGreeting(this.data.greetingText, val);
  },

  onOpenPhotoModal() {
    this.setData({ photoModalOpen: true });
  },

  onClosePhotoModal() {
    this.setData({ photoModalOpen: false });
  },

  saveLocalPhotos(list) {
    try {
      wx.setStorageSync(LOCAL_PHOTO_KEY, list);
    } catch (_) {}
  },

  onChoosePhotos() {
    const remain = Math.max(0, MAX_PHOTOS - this.data.photos.length);
    if (remain <= 0) {
      wx.showToast({ title: `最多可挂 ${MAX_PHOTOS} 张照片`, icon: 'none' });
      return;
    }
    wx.chooseMedia({
      count: Math.min(9, remain),
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const files = (res && res.tempFiles) || [];
        const added = files.map((f, idx) => ({
          id: `p_${Date.now()}_${idx}`,
          url: f.tempFilePath,
          fileID: '',
          caption: ''
        }));
        const next = this.data.photos.concat(added).slice(0, MAX_PHOTOS);
        this.setData({ photos: next, sharedCardId: '', cloudSyncStatus: '' });
        this.saveLocalPhotos(next);
        if (this.engine) this.engine.setPhotos(next);
      }
    });
  },

  onDeletePhoto(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.photos.filter((_, i) => i !== idx);
    this.setData({ photos: next, sharedCardId: '', cloudSyncStatus: '' });
    this.saveLocalPhotos(next);
    if (this.engine) this.engine.setPhotos(next);
  },

  onClearPhotos() {
    this.setData({ photos: [], sharedCardId: '', cloudSyncStatus: '' });
    this.saveLocalPhotos([]);
    if (this.engine) this.engine.setPhotos([]);
  },

  onPhotoCaptionInput(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.photos.slice();
    if (!next[idx]) return;
    next[idx] = Object.assign({}, next[idx], { caption: (e.detail.value || '').slice(0, 40) });
    this.setData({ photos: next, sharedCardId: '' });
    this.saveLocalPhotos(next);
    if (this.engine) this.engine.setPhotos(next);
  },

  onPreviewPhoto(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    this.setData({ photoModalOpen: false, lightboxIndex: idx });
  },

  onCloseLightbox() {
    this.setData({ lightboxIndex: -1 });
  },

  onPrevPhoto() {
    const n = this.data.photos.length;
    if (n <= 1) return;
    this.setData({ lightboxIndex: (this.data.lightboxIndex - 1 + n) % n });
  },

  onNextPhoto() {
    const n = this.data.photos.length;
    if (n <= 1) return;
    this.setData({ lightboxIndex: (this.data.lightboxIndex + 1) % n });
  },

  onOpenShareModal() {
    this.setData({ shareModalOpen: true });
    if (this.data.cloudEnabled && this.data.photos.length > 0 && !this.data.sharedCardId) {
      this.onSyncPhotosToCloud();
    }
  },

  onCloseShareModal() {
    this.setData({ shareModalOpen: false });
  },

  async onSyncPhotosToCloud() {
    if (!this.data.cloudEnabled || this.data.syncingCloud) return;
    this.setData({ syncingCloud: true, cloudSyncStatus: '正在把你的照片与祝福同步到云端…' });
    try {
      const { cardId, uploadedPhotos } = await saveCardToCloud({
        msg: this.data.greetingText,
        from: this.data.greetingFrom,
        theme: this.data.themeKey,
        photos: this.data.photos
      });
      const merged = this.data.photos.map((p, idx) => {
        const up = uploadedPhotos[idx];
        return up ? Object.assign({}, p, { fileID: up.fileID }) : p;
      });
      this.setData({
        photos: merged,
        sharedCardId: cardId,
        syncingCloud: false,
        cloudSyncStatus: '已同步到云端！现在转发给好友或分享到朋友圈，对方打开就是你上传的照片和祝福。'
      });
      this.saveLocalPhotos(merged);
    } catch (err) {
      console.warn('Cloud sync failed:', err);
      this.setData({
        syncingCloud: false,
        cloudSyncStatus: '云端同步失败（请确认已创建 christmas_cards 数据库集合）。仍可分享祝福语与主题。'
      });
    }
  },

  // Touch handlers: 1-finger drag rotate, 2-finger pinch zoom, tap interactions
  onTouchStart(e) {
    const touches = e.touches || [];
    if (touches.length === 1) {
      const t = touches[0];
      this.touchState = {
        mode: 'drag',
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        moved: false
      };
    } else if (touches.length >= 2) {
      const dist = Math.hypot(touches[1].clientX - touches[0].clientX, touches[1].clientY - touches[0].clientY);
      this.touchState = { mode: 'pinch', lastDist: dist, moved: true };
    }
  },

  onTouchMove(e) {
    const touches = e.touches || [];
    if (!this.touchState || !this.engine) return;
    if (touches.length >= 2) {
      const dist = Math.hypot(touches[1].clientX - touches[0].clientX, touches[1].clientY - touches[0].clientY);
      if (this.touchState.mode === 'pinch' && this.touchState.lastDist > 10 && dist > 10) {
        this.engine.zoomByRatio(this.touchState.lastDist / dist);
      }
      this.touchState.mode = 'pinch';
      this.touchState.lastDist = dist;
      this.touchState.moved = true;
      return;
    }
    if (this.touchState.mode === 'drag' && touches.length === 1) {
      const t = touches[0];
      const dx = t.clientX - this.touchState.lastX;
      const dy = t.clientY - this.touchState.lastY;
      if (Math.hypot(t.clientX - this.touchState.startX, t.clientY - this.touchState.startY) > 6) {
        this.touchState.moved = true;
      }
      this.engine.dragRotate(dx, dy);
      this.touchState.lastX = t.clientX;
      this.touchState.lastY = t.clientY;
    }
  },

  onTouchEnd() {
    if (this.engine) this.engine.endDrag();
    if (this.touchState && this.touchState.mode === 'drag' && !this.touchState.moved && this.engine) {
      const res = this.engine.handleTap(this.touchState.startX, this.touchState.startY);
      if (res && res.kind !== 'none') this.startMusicIfIdle();
    }
    this.touchState = null;
  },

  onTouchCancel() {
    if (this.engine) this.engine.endDrag();
    this.touchState = null;
  },

  noop() {},

  buildShareQuery() {
    if (this.data.sharedCardId) {
      return `cardId=${encodeURIComponent(this.data.sharedCardId)}`;
    }
    const packed = encodeSharePayload(this.data.greetingText, this.data.greetingFrom, this.data.themeKey);
    return packed ? `s=${encodeURIComponent(packed)}` : '';
  },

  buildShareTitle() {
    const msg = (this.data.greetingText || 'Merry Christmas').trim();
    const from = (this.data.greetingFrom || '').trim();
    return from ? `🎄 ${msg} · 来自${from}` : `🎄 ${msg}`;
  },

  onShareAppMessage() {
    const q = this.buildShareQuery();
    return {
      title: this.buildShareTitle(),
      path: q ? `/pages/index/index?${q}` : '/pages/index/index'
    };
  },

  onShareTimeline() {
    return {
      title: this.buildShareTitle(),
      query: this.buildShareQuery()
    };
  }
});
