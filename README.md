# AI 菜单大师

基于 `uni-app + Vue 3 + uview-plus` 的餐饮视觉生成应用，支持菜单、外卖主图和促销海报。

## 本地运行

```bash
cp .env.example .env
npm install
```

启动 API：

```bash
npm run dev:api
```

另开一个终端启动前端：

```bash
npm run dev:h5
```

H5 默认使用本地 Express API。微信小程序配置 `VITE_WECHAT_CLOUD_ENV` 后，会自动切换到微信云开发；未配置时仍使用 HTTP API。

## 真实闭环

当前 API 已接通：

- 图片上传与压缩
- 菜品图片识别
- 异步生成任务与状态轮询
- 生成失败、取消和重试
- 1:1、3:4、16:9、自定义尺寸高清 PNG 合成
- 结果下载、分享和换一版

菜品照片会先经过视觉模型审核。非菜品、主体不清晰或置信度不足的照片会被拒绝并提示重新拍摄；未配置视觉模型时默认停止识别，避免任意图片进入生成流程。

## 低成本微信方案

小程序生产环境采用：

- 微信云开发：云存储、云函数，不需要自建 HTTPS API 域名。
- 千问 `qwen3-vl-flash`：只做菜品识别，可利用账号免费额度。
- `sharp`：使用用户上传的原图完成菜单、主图和海报排版，不调用付费文生图。
- 云存储 JSON：保存轻量任务状态，不要求额外创建数据库集合。

云函数模式支持 `1:1`、`3:4`、`16:9` 和自定义尺寸，单边限制为 `300–2048 px`，用于控制免费云函数的内存消耗。本地 Node API 仍支持单边最高 `4096 px`。

为避免额外队列和常驻服务费用，云开发版本在一次云函数调用内同步完成排版，适合 MVP 和低并发使用；本地 Node API 继续使用异步任务轮询。需要大并发、可中断后台生成时，应升级为云托管加任务队列。

## AI 服务配置

服务端支持 OpenAI 兼容接口：

- `AI_API_BASE_URL`：API 根地址
- `AI_API_KEY`：仅配置在服务端
- `AI_VISION_MODEL`：支持图片输入的视觉模型
- `AI_IMAGE_MODEL`：可选，支持 `/images/generations` 的图片模型
- `AI_LOCAL_FALLBACK=false`：生产环境建议关闭本地识别降级
- `AI_ALLOW_UNVERIFIED_IMAGES=false`：默认禁止未验证照片，仅本地演示时可显式开启

本地 H5 也可以直接配置 `DASHSCOPE_API_KEY` 与 `DASHSCOPE_VISION_MODEL=qwen3-vl-flash`，复用低成本千问视觉检测，无需再填写 `AI_API_KEY`。

不要把 AI 密钥写入 `VITE_` 环境变量或小程序前端代码。

## 微信小程序部署

### 云开发低成本部署

1. 在 `src/manifest.json` 填入小程序 AppID。
2. 在微信开发者工具开通云开发并创建环境。
3. 复制 `.env.example` 为 `.env`，设置：

```bash
VITE_WECHAT_CLOUD_ENV=你的云环境ID
VITE_WECHAT_CLOUD_FUNCTION=ai-menu-api
```

4. 构建小程序：

```bash
npm run build:mp-weixin
```

5. 使用微信开发者工具打开项目根目录，将 `project.config.example.json` 复制为 `project.config.json` 并替换 AppID。
6. 在开发者工具中右键 `cloudfunctions/ai-menu-api`，选择“上传并部署：云端安装依赖”。
7. 将云函数运行时设为 Node.js `18.17+`，超时设置为 `60` 秒，并在云函数环境变量中配置：

```bash
DASHSCOPE_API_KEY=你的百炼API Key
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
DASHSCOPE_VISION_MODEL=qwen3-vl-flash
```

8. 在云存储“权限设置”中选择自定义安全规则，粘贴 `cloudbase-storage-rules.json` 的内容，只允许用户读写自己的上传图片。

没有 `DASHSCOPE_API_KEY` 时会停止菜品识别并提示配置，防止非菜品照片被直接用于生成。

### 自建 Node API 部署

需要：

1. 将 `server/` 部署到具有 HTTPS 域名的 Node.js 服务。
2. 将 `.env` 中的 `PUBLIC_BASE_URL` 和 `VITE_API_BASE_URL` 改为线上域名。
3. 在微信公众平台配置 request、uploadFile、downloadFile 合法域名。
4. 配置 AI 服务密钥并设置 `AI_LOCAL_FALLBACK=false`。
