# BotHub 官网（bothub-site）

BotHub 官方网站与文档站，基于 Nuxt 4 + Docus 静态预渲染构建，部署于 [https://bothub.bookab.info](https://bothub.bookab.info)（同时同步发布到 GitHub Pages）。

## 常用命令

```bash
npm ci
npm run dev       # 本地开发服务（http://localhost:8090，/v1 自动代理至 bothub-api）
npm test          # 运行行为与路由回归测试
npm run generate  # 静态预渲染输出到 .output/public
```

## 目录说明

- `pages/`：模型广场（`/models`）、模型服务状态（`/status`）以及前往 BotHub Web 的充值/密钥跳转页（`/pay`、`/account`）。
- `components/`、`composables/`、`utils/`：官网首页、模型广场、下载源优选、自助删号表单与统一 Cloud API 请求解析。
- `content/zh/`、`content/en/`：中英文 FAQ、macOS 安装指南、隐私政策、账号删除说明与开发者 API 文档。
- `deployment/`：静态路由 Nginx 配置与部署约定，详见 [deployment/README.md](deployment/README.md)。
- `tests/`：路由规范化、下载策略、Cloud API 地址解析与模型活动价格展示单元测试。

## 环境变量

- `NUXT_APP_BASE_URL`：站点路径前缀，主站为 `/`，GitHub Pages 为 `/bothub-site/`。
- `NUXT_PUBLIC_CLOUD_API_BASE_URL`：可选覆盖浏览器端 Cloud API 根地址；主站默认留空走同源 `/v1/...` 代理，服务端预渲染走 `https://bothub-api.bookab.info`。
- `NUXT_PUBLIC_WEB_APP_URL`：BotHub 网页版地址，默认 `https://bothub-app.bookab.info`。
