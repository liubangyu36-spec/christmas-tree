// 可选：如果你开通了微信云开发（CloudBase），把云环境 ID 填在这里，
// 朋友上传的照片就能自动存到云端，转发给好友或朋友圈后所有人都能看到朋友的照片。
// 留空时依然可正常使用本地上传与文字/主题分享。
const CLOUD_ENV_ID = '';

App({
  globalData: {
    cloudEnabled: false,
    cloudEnvId: CLOUD_ENV_ID
  },

  onLaunch() {
    if (wx.setInnerAudioOption) {
      // 允许 iPhone 静音键打开时依然播放背景音乐
      wx.setInnerAudioOption({
        obeyMuteSwitch: false,
        mixWithOther: false
      });
    }

    if (CLOUD_ENV_ID && wx.cloud) {
      try {
        wx.cloud.init({
          env: CLOUD_ENV_ID,
          traceUser: true
        });
        this.globalData.cloudEnabled = true;
      } catch (err) {
        console.warn('CloudBase init skipped:', err);
      }
    }
  }
});
