# 网页版方案 ②：云端存照片分享后端（Cloudflare Workers + KV 免费部署）

部署此接口后，你和朋友在网页版（`https://liubangyu36-spec.github.io/christmas-tree/`）上传**自己的照片**、修改**祝福语 / 署名 / 配色 / 飘雪**，点击右上角 **「分享」** 就会自动上传到云端生成短链接 `?id=xxxxxxxx` 与专属二维码。

无论发微信好友还是发朋友圈（长按保存二维码、复制链接、或直接点微信右上角 `···` 转发），**所有人点开看到的都是朋友自定义的照片与圣诞树**（云端自动保留 30 天）。

## 3 分钟免费部署步骤（无需服务器、无需备案）

### 方式 A：命令行一键部署（推荐）
1. 注册并登录免费 Cloudflare 账号：https://dash.cloudflare.com/
2. 在本目录执行：
   ```bash
   npx wrangler login
   npx wrangler kv namespace create XMAS_CARDS
   ```
3. 把命令返回的 `id` 填入 `wrangler.toml` 中的 `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`。
4. 部署 Worker：
   ```bash
   npx wrangler deploy
   ```
5. 部署成功后终端会输出你的免费接口网址，例如：
   `https://christmas-tree-cloud-share.你的账号.workers.dev`

### 方式 B：Cloudflare 网页后台粘贴部署（免命令行）
1. 登录 Cloudflare Dashboard → **Workers & Pages → KV**，新建一个命名空间 `XMAS_CARDS`。
2. 进入 **Workers & Pages → Create Worker**，把 `worker.js` 的内容完整粘贴进去并点击 **Deploy**。
3. 在该 Worker 的 **Settings → Bindings** 中添加 KV 绑定：Variable name 填 `XMAS_CARDS`，选择刚才创建的命名空间。

## 最后一步：接入网页版 `index.html`

打开仓库根目录的 `index.html`，找到第 1118 行左右的 `CLOUD_SHARE_API`：

```js
const CLOUD_SHARE_API = 'https://christmas-tree-cloud-share.你的账号.workers.dev';
```

填入你刚才拿到的 Worker 地址，提交推送到 GitHub `main` 分支即可生效！
