# MAPLE_CVD 部署指南

## 一、下载说明

完整代码包位于：`/home/z/my-project/download/maple_cvd/`

请下载整个 `maple_cvd` 文件夹（或 ZIP 压缩包 `maple_cvd.zip`）。

## 二、文件结构

```
maple_cvd/
├── index.html              # 入口页面
├── manifest.json           # PWA 清单
├── sw.js                   # Service Worker（离线缓存）
├── icon-preview.html       # 图标设计预览页
├── README.md               # 项目说明
├── DEPLOY.md               # 本部署指南
├── css/
│   ├── app.css             # 主样式
│   └── components.css      # 组件样式
├── js/
│   ├── store.js            # 数据层
│   ├── ui.js               # UI 工具
│   ├── charts.js           # 图表组件
│   └── app.js              # 主应用
└── assets/
    ├── icon.svg            # 主图标（SVG）
    └── icons/
        ├── icon-design-a.svg    # 方案A 枫叶脑（主图标）
        ├── icon-design-b.svg    # 方案B 字母M
        ├── icon-design-c.svg    # 方案C 脑神经网络
        ├── icon-design-d.svg    # 方案D 脑电脉搏
        ├── icon-design-e.svg    # 方案E 极简鼠
        └── png/                  # PNG 格式图标（多尺寸）
            ├── icon-design-a-192.png
            ├── icon-design-a-512.png
            ├── icon-design-a-1024.png
            ├── icon-design-b-192.png
            ├── ...（5款×3尺寸）
            ├── favicon-32.png
            └── apple-touch-icon-180.png
```

## 三、部署到 GitHub Pages + Cloudflare

### 步骤 1：上传到 GitHub

1. 在 GitHub 创建新仓库（例如 `maple-cvd`）
2. 将 `maple_cvd` 文件夹内的**所有文件**（保持目录结构）上传到仓库根目录
   - 可以用 `git` 命令：
     ```bash
     cd maple_cvd
     git init
     git add .
     git commit -m "MAPLE_CVD v3.0.0"
     git branch -M main
     git remote add origin https://github.com/你的用户名/maple-cvd.git
     git push -u origin main
     ```
   - 或直接在 GitHub 网页拖拽上传

### 步骤 2：开启 GitHub Pages

1. 进入仓库 → Settings → Pages
2. Source 选择 `Deploy from a branch`
3. Branch 选择 `main`，文件夹选 `/ (root)`
4. 点击 Save
5. 等待 1-2 分钟，会得到地址：`https://你的用户名.github.io/maple-cvd/`

### 步骤 3：绑定 Cloudflare（可选，加速访问）

**方式 A：Cloudflare Pages（推荐）**
1. 登录 Cloudflare Dashboard → Pages → Create a project
2. 连接 GitHub 账户，选择 `maple-cvd` 仓库
3. 构建配置：
   - Framework preset: `None`
   - Build command: 留空
   - Build output directory: `/`（根目录）
4. 点击 Save and Deploy
5. 部署完成后得到 `https://maple-cvd.pages.dev/`
6. 可在 Custom domains 绑定自己的域名

**方式 B：Cloudflare CDN 加速 GitHub Pages**
1. 将你的域名 DNS 解析到 GitHub Pages（CNAME 到 `你的用户名.github.io`）
2. 在 Cloudflare 添加该域名，开启橙色云朵（代理模式）
3. SSL/TLS 设置为 Full

### 步骤 4：验证部署

访问部署地址，应看到 MAPLE_CVD 首页。在手机浏览器中：
- iOS Safari：分享 → 添加到主屏幕
- Android Chrome：菜单 → 添加到主屏幕
- 桌面 Chrome/Edge：地址栏右侧安装图标

## 四、本地运行（开发测试）

如果想在本地预览：

```bash
cd maple_cvd
# 方式1：Python
python3 -m http.server 8080
# 访问 http://localhost:8080

# 方式2：Node.js
npx serve .

# 方式3：VS Code
# 安装 Live Server 插件，右键 index.html → Open with Live Server
```

⚠️ **注意**：必须通过 HTTP 服务器访问，不能直接双击 `index.html` 打开（file:// 协议下 Service Worker 和部分功能无法工作）。

## 五、替换原有项目

如果你已有 GitHub 上的旧版本项目：

1. **备份旧版本**：
   ```bash
   git clone https://github.com/你的用户名/旧仓库.git maple_cvd_old
   ```

2. **用新版本替换**：
   ```bash
   cd maple_cvd_old
   # 删除旧文件（保留 .git）
   find . -not -path './.git/*' -not -name '.git' -delete
   # 复制新文件
   cp -r /path/to/new/maple_cvd/* .
   # 提交
   git add .
   git commit -m "Upgrade to MAPLE_CVD v3.0.0"
   git push
   ```

3. GitHub Pages / Cloudflare Pages 会自动重新部署

## 六、常见问题

**Q: 部署后图标不显示？**
A: 检查 `manifest.json` 中的图标路径是否正确。SVG 和 PNG 都已包含，路径为 `assets/icons/...`。

**Q: 添加到主屏幕后是白屏？**
A: 确保通过 HTTPS 访问（GitHub Pages 和 Cloudflare 默认 HTTPS）。清浏览器缓存后重试。

**Q: 数据存储在哪里？**
A: 所有数据存储在浏览器的 localStorage 中，不会上传服务器。换设备/换浏览器数据不互通，建议定期用"设置→数据管理→导出 JSON"备份。

**Q: 可以离线使用吗？**
A: 可以。首次加载后 Service Worker 会缓存所有资源，之后断网也能正常使用。

**Q: 如何切换 APP 图标？**
A: 设置 → 外观 → APP 图标，选择 A/B/C/D/E 任一方案，立即生效。

## 七、软著申请信息

- 软件名称：MAPLE_CVD 脑血管病动物实验管理平台
- 版本号：3.0.0
- 开发完成日期：2026-06-25
- 技术特点：PWA、离线可用、零第三方依赖、深色模式
- 代码行数：约 3200 行（JS 2400+ / CSS 700+ / HTML 100+）
