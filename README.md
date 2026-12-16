# AI Gateway Cookbook

一本面向工程师的 AI 网关 Cookbook（中文名：AI 网关 Cookbook：从统一接口到号池调度），覆盖统一接入、协议转换、认证、限流、路由、号池调度、计费、可观测性与合规。使用 VitePress 构建为静态网站，可直接部署到 GitHub Pages。

- 中文首页：`docs/index.md`
- English home：`docs/en/index.md`
- 完整大纲：`docs/ai-gateway-textbook-outline.md`

## 本地运行

需要 Node.js 20 或更高版本：

```bash
npm install
npm run dev
```

默认打开 `http://localhost:5173`。

构建生产版本：

```bash
npm run build
npm run preview
```

> 如果 PowerShell 提示禁止运行 `npm.ps1`，改用 `npm.cmd`：`npm.cmd install`、`npm.cmd run dev`。

生成中英文 PDF（输出到 `docs/public/downloads/`，需要本机安装 Chrome 或 Edge；也可以用 `CHROME_PATH` 指定浏览器路径）：

```bash
npm run pdf
```

PDF 里的演示链接默认指向 `https://finkyky.github.io/AI-Gateway-Cookbook`；换域名或用户名时重新生成即可，例如 PowerShell：

```powershell
$env:SITE_URL = "https://your-name.github.io/AI-Gateway-Cookbook"
npm run pdf
```

## PDF 下载

- 中文版：`docs/public/downloads/ai-gateway-cookbook-zh.pdf`
- 英文版：`docs/public/downloads/ai-gateway-cookbook-en.pdf`

站点导航和首页也提供了 PDF 下载入口（`/download` 和 `/en/download`）。

## 项目结构

```
docs/
  .vitepress/           # VitePress 配置、主题与 DemoFrame 组件
  index.md              # 中文首页
  chapters/             # 中文章节
  demos.md              # 中文演示索引
  en/
    index.md            # English home
    chapters/           # English chapters
    demos.md            # English demo index
  public/demos/         # 纯 HTML/CSS/JS 互动演示（两个语言共用）
  ai-gateway-textbook-outline.md
.github/workflows/deploy.yml
```

## 写作约定

- **每章从一个具体场景或问题开头**：用故事、事故、对话或一个反常识的问题抓住读者，不用“一句话说清 / 本章目标”当固定模板。
- **先讲人话，再上术语**：能用一段话讲清楚就不堆清单；确实需要罗列时再用表格或短列表。
- **标题像人说话**：少用“概述、背景、核心要点、本章小结”这种套话，多写具体问题或判断。
- **结尾自然收束**：不强制每章都是“本章要点 + 思考题”，可以叫“留几个问题”“收个尾”“再多想一步”。
- **少一点 AI 腔**：避免“赋能、抓手、闭环、深入浅出、核心在于、总而言之”之类的空话，避免排比句和过度对仗。
- **难度标签**：[基础] / [进阶] / [深入] 可按需保留，但不阻断主线阅读。
- **中英同步**：新增章节时同时创建 `docs/chapters/chapter-XX.md` 和 `docs/en/chapters/chapter-XX.md`，并同时在 `docs/.vitepress/config.mts` 的侧边栏里登记。演示页两个语言共用，通过页面内的语言按钮切换。
- **演示嵌入**：把独立 HTML 放到 `docs/public/demos/`，在 Markdown 里使用：

  ```md
  <DemoFrame src="/demos/gateway-journey.html" title="演示名称" height="700px" />
  ```

- **代码块**：请求示例用 ```json 或 ```bash，流式数据用 ```text。
- **合规内容**：涉及号池、订阅转 API、账号共享等主题，必须同时写清法律与服务条款边界。

## 部署到 GitHub Pages 前需要准备

1. **GitHub 仓库名**：本项目可作为项目站点（`https://<user>.github.io/<repo>/`）或用户站点（`https://<user>.github.io/`）发布；`deploy.yml` 会自动计算 base 路径。如果使用自定义域名，记得在 GitHub Pages 设置里配置并添加 `CNAME`。
2. **启用 GitHub Pages**：仓库 Settings → Pages → Source 选择 GitHub Actions。
3. **提交 lockfile**：首次执行 `npm install` 后把 `package-lock.json` 一并提交，CI 使用 `npm ci`。
4. **确认内容许可**：建议代码示例使用 MIT，书籍正文选择一个明确的知识共享许可（例如 CC BY-NC-SA 4.0），并在仓库里补 `LICENSE` / 版权说明。
5. **可选增强**：后续可以接 Giscus 评论、Plausible/GA 统计、自定义域名和站点搜索（当前已开启 VitePress 本地搜索）。
6. **README 和封面图**：准备仓库简介、封面/社交预览图（`docs/public/og.jpg`）以及每章的英文副标题。

## 当前进度

- [x] 工程脚手架与中英双语路由
- [x] 第 1～27 章（中/英双语）
- [x] 附录 A–I（中/英双语）
- [x] 互动演示：请求旅程、协议适配器、号池调度器
- [ ] 更多互动演示（缓存、计费、可观测性等）
- [ ] 配图、博客样式页面、可选评论系统（Giscus）
