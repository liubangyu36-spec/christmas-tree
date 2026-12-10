const { BASE_WEB_URL } = require('../../config');

function buildQueryFromOptions(options) {
  const keys = ['s', 'msg', 'from', 'theme', 'clean'];
  const pairs = [];
  keys.forEach((key) => {
    if (options && options[key] !== undefined && options[key] !== '') {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(options[key])}`);
    }
  });
  return pairs.join('&');
}

Page({
  data: {
    webUrl: '',
    loadError: false,
    shareTitle: '🎄 送你一棵星河粒子圣诞树',
    shareQuery: ''
  },

  onLoad(options) {
    const query = buildQueryFromOptions(options);
    const sep = BASE_WEB_URL.includes('?') ? '&' : '?';
    const webUrl = query ? `${BASE_WEB_URL}${sep}${query}` : BASE_WEB_URL;
    this.setData({
      webUrl,
      shareQuery: query
    });
    if (wx.showShareMenu) {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline']
      });
    }
  },

  onWebMessage(e) {
    const list = (e && e.detail && e.detail.data) || [];
    const latest = list[list.length - 1];
    if (!latest || typeof latest !== 'object') return;
    const patch = {};
    if (latest.title) patch.shareTitle = String(latest.title).slice(0, 48);
    if (typeof latest.query === 'string') patch.shareQuery = latest.query;
    if (Object.keys(patch).length > 0) this.setData(patch);
  },

  onWebError() {
    this.setData({ loadError: true });
  },

  onShareAppMessage(options) {
    let query = this.data.shareQuery;
    if (options && options.webViewUrl) {
      const qIdx = options.webViewUrl.indexOf('?');
      if (qIdx >= 0) query = options.webViewUrl.slice(qIdx + 1);
    }
    return {
      title: this.data.shareTitle,
      path: query ? `/pages/index/index?${query}` : '/pages/index/index'
    };
  },

  onShareTimeline() {
    return {
      title: this.data.shareTitle,
      query: this.data.shareQuery
    };
  }
});
