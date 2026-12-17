# 发布前后怎么检查 SEO

## 本地与持续集成

在仓库根目录运行 `npm run build` 和 `npm run check:seo`。模拟当前 GitHub Pages 项目站点时，先在 PowerShell 里设置 `$env:VITEPRESS_BASE='/AI-Gateway-Cookbook/'`。部署工作流自动执行这两项检查。

- 章节的 `title` 和一级标题供目录、正文和 PDF 使用；`seoTitle` 和 `description` 用于搜索与分享。修改首页标题后，用 `npm run cards` 重建七张 1200 × 630 分享图，需要 Chrome 或 Edge。
- `docs/[page].paths.ts` 从 `docs/.vitepress/discovery/` 读取案例与导读。每个语言版本有 `/topics`、`/glossary`、`/choose` 和 25 个 `/tools/<工具名>`。正文链接和站点地图指向工具页，原 `/demos/*.html?lang=...` 继续供嵌入和旧书签使用，不单独索引。
- 首页、目录、章节、工具页均有静态链接。新增工具时同步更新语言文案、`links.ts` 的章节对应表和 `scripts/check-seo.mjs` 的数量断言。`npm run check:demos` 验证实际交互。
- `lastmod` 使用 Git 历史，没有可信时间时省略。部署使用完整检出，避免把每次构建时间当成内容更新时间。

## 域名与 robots.txt

默认站点是 `https://finkyky.github.io/AI-Gateway-Cookbook/`。项目仓库只能发布子目录；根路径 `/robots.txt` 由用户站点 `Finkyky/finkyky.github.io` 管理。如果继续使用项目域名，在用户站点根目录的 robots.txt **保留原有规则**，追加一行 `Sitemap: https://finkyky.github.io/AI-Gateway-Cookbook/sitemap.xml`。没有该文件时可参考 `docs/public/robots.txt`。不要用项目构建覆盖用户站点。

使用独立域名时，先在 GitHub 验证域名归属并配置 Pages 自定义域名和 DNS。确认域名由自己控制后，把仓库 Actions 变量 `BOOK_DOMAIN` 设为主机名（不带协议和路径）。在本机也可用同名环境变量试构建。站点将使用根路径，生成 `CNAME` 和根目录 `robots.txt`，并同步切换规范链接、分享图、站点地图、IndexNow 和新生成的 PDF 链接。变量不会购买域名或修改 DNS。检查 HTTPS 和旧链接跳转，再提交新站点地图。回退时同步恢复 Pages 设置和变量。

## Google Search Console

网站验证标签不等于账号授权。用有站点权限的账号在 Search Console 的“站点地图”中提交 `sitemap.xml`，在“网页索引”中查看收录和排除原因。也可启用 Search Console API，在本地通过 OAuth 提供短期环境变量 `GSC_ACCESS_TOKEN`，不要提交到仓库或粘贴到聊天中。默认资源为站点 URL 前缀（含尾部 `/`）；使用已验证的其他资源时设置 `GSC_PROPERTY`，例如 `sc-domain:example.org`。

| 命令 | 作用 |
|---|---|
| `npm run seo:google` | 只读。列出线上 Sitemap 状态、28 天内有点击的主要查询和页面数据，抽查首页、各语言第 8 章和路由工具页。 |
| `npm run seo:google -- --submit` | 确认新版已上线后，显式提交线上站点地图，再读取报告。 |
| `npm run seo:google -- --all` | 对线上站点地图内每个 URL 做索引检查，每页消耗一次检查配额。 |

只读使用 `https://www.googleapis.com/auth/webmasters.readonly`，提交使用 `https://www.googleapis.com/auth/webmasters`。按网站实际验证范围选择资源。查询结果区分展示、点击、点击率和平均排名；默认只显示前 25 行，不能相加当作全站总量。网址检查显示 Google 记录的索引状态，不是实时抓取，也不会请求强制收录。发布前后对照同一语言、同一页面和等长时间段，优先检查有展示但点击少的查询。IndexNow 成功不能替代 Google 的记录。
