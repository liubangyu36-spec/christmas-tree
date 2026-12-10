# 方案二：微信小程序 `<web-view>` 嵌入版

该目录用于将仓库根目录的圣诞树网页版直接以 `<web-view>` 嵌入微信小程序，**适合企业 / 个体工商户主体且拥有已 ICP 备案域名的小程序**。

> 如果你是**个人主体小程序**，微信平台不支持 `<web-view>`，请直接使用同仓库下的 `miniprogram-native/`（方案一：纯原生微信小程序版）。

## 使用步骤

1. **部署网页到自有已备案 HTTPS 域名**
   - 将仓库根目录的 `index.html`、`background-music.m4a`、`background-music.mp3` 部署到你自己的 HTTPS 服务器或支持绑定自定义已备案域名的静态托管（如阿里云 OSS/ESA、腾讯云 COS/EdgeOne、Vercel/Cloudflare + 备案域名等）。
   - 注意：`github.io` 无法在微信公众平台配置为业务域名。
2. **配置小程序业务域名**
   - 登录微信公众平台 `mp.weixin.qq.com` → **开发管理 → 开发设置 → 业务域名**。
   - 下载微信提供的校验文件 `MP_verify_xxxx.txt`，放到你的域名根目录并保存业务域名。
3. **修改域名配置**
   - 打开 `miniprogram-webview/config.js`，将 `BASE_WEB_URL` 改为你的实际网址。
4. **导入微信开发者工具并上传**
   - 用微信开发者工具导入 `miniprogram-webview` 目录，将 `project.config.json` 中的 `appid` 替换为你的真实小程序 AppID。
   - 点击右上角「上传」即可提交体验版或审核。
