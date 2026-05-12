# pj_demo — 手机号+验证码登录与提交申请示例

快速说明：本示例使用 Netlify Functions 提供后端逻辑（`netlify/functions`），并在本地以调试模式回显验证码。部署到 Netlify 时请设置环境变量：

- `TENCENT_SECRET_ID` 与 `TENCENT_SECRET_KEY`（可选，未设置则为测试模式）
- `NETLIFY_SERVER_SECRET`（用于签发 session token）

运行与部署建议：

1. 安装依赖：

```bash
npm install
```

2. 本地调试：使用 `netlify dev` 或 `ntl`（需安装 Netlify CLI），函数将返回测试验证码。

3. 部署到 Netlify：将整个仓库部署并在 Netlify 项目中配置环境变量。
