# Changelog

## v1.8.0 (2026-12-18)

- Added a topic index, a glossary and a guide to choosing an AI gateway in seven languages. Each of the 25 demos now has its own page in every language.
- Updated chapter titles and descriptions, linked translations and kept standalone demo embeds out of search results.
- Added checks for the sitemap and page metadata, optional Search Console checks and support for a custom domain.
- Refreshed all seven share cards and PDF editions. Each PDF links to tools in the reader's language.

## v1.7.1 (2026-12-17)

- Rewrote Chapter 8's HiRoute section in all seven languages. A duplicate charge investigation shows when a stronger model helps and when switching alone cannot fix a missing record.
- Matched the walkthrough to the interactive demo, added a runnable comparison of two tables, and refreshed all seven PDFs.

## v1.7.0 (2026-12-17)

- Added a guided exercise in seven languages to all 25 demos, direct links to six labs, responsive embedded frames and narrow-screen layouts.
- Added a HiRoute group-selection simulator, adjustable semantic cache thresholds, billing replay and balance checks in integer microdollars, and a monthly cost breakdown. Reset now stops pending metrics updates.
- Expanded exercise hints and lab instructions across all editions, corrected README links, and rebuilt the seven PDFs with clickable, language-specific demo URLs.
- Enabled VitePress dead-link checks for site pages, checked repository README paths separately, and added `npm run check:demos` for headless browser checks.

## v1.6.0 (2026-12-17)

- SEO overhaul: per-page JSON-LD (`Book`, `WebSite`, `WebPage`, chapter `TechArticle`, `BreadcrumbList`), consistent `en-US` + `x-default` hreflang in HTML and sitemap, per-page robots directives allowing large image previews, article Open Graph metadata, and richer homepage/guide descriptions.
- Added meta description, canonical link, Open Graph/Twitter cards, and `WebPage`/`LearningResource`/`BreadcrumbList` JSON-LD to all 25 standalone interactive demo pages; sitemap now includes those demo URLs.
- Added `npm run check:seo` to validate canonical, hreflang, robots, OG, JSON-LD, sitemap coverage, and IndexNow key at deploy time; wired into the deploy workflow.
- Added IndexNow key file, `submit:indexnow` script, and workflow triggered after Pages deployment; deployment build now accepts optional `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` repository secrets for verification meta tags.

## v1.5.0 (2026-12-17)

- Expanded Chapter 8 in all 7 languages with a deep dive into HiRoute: stage-level model routing, the three-question decision model, threshold and low-score protection boundaries, pure local heuristic rules, deterministic planning and group ranking, `ContextHold`, pre-commit failure relay, cache-aware switching boundaries, trust presets, public experiments, and a source-reading map.
- Added the sixth hands-on lab, `labs/model-routing/`, with 13 automated tests (35 lab checks total) reproducing HiRoute-style group selection, low-score protection, relevance suppression, pure heuristic rules, and candidate relay; `npm run test:labs` and the README lab tables now include it.
- Added hands-on pointers in the Chapter 8 deep dive and updated the root/English READMEs and `labs/README.md` to describe six labs.

## v1.4.0 (2026-12-17)

- Added the AI Gateway Cookbook logo and Xiao Guan, a robot guide mascot.
- Added localized getting-started pages in all 7 languages with a deterministic local guide: choose a goal or enter a keyword to get a recommended chapter path and matching demos.
- Added the guide to the homepage hero, navigation, and README; refreshed the social preview image with the new brand assets.
- Expanded Chapter 22 with five shipped product cases: Cloudflare AI Gateway, Vercel AI Gateway, OpenRouter, Alibaba Cloud AI Gateway, and Tencent Cloud AI Gateway.
- Added five runnable labs (`labs/`) and hands-on sections in Chapters 5, 7, 9, 11, and 16 across all 7 languages; `npm run test:labs` now runs 22 automated checks.

## v1.3.0 (2026-12-16)

- Added 22 new interactive demos (25 total) and embedded a matching demo in every chapter across all 7 language editions; `check:i18n` now verifies per-chapter demo coverage and demo files.
- Added shared demo kit (`demo-kit.css` / `demo-kit.js`) and complete chapter-by-chapter demo catalogs on all demo index pages.
- Fixed the README stats table separator so it renders as a 4-column table on GitHub.
- Updated README/homepage copy to reflect 25 multilingual demos and per-chapter coverage.

## v1.2.0 (2026-12-16)

- Added Spanish (`docs/es/`) and Brazilian Portuguese (`docs/pt-BR/`) editions — 27 chapters + appendices each; 7 languages total.
- Added VitePress locales, localized home/demo/download pages, and localized READMEs for the new editions.
- All 3 interactive demos now support matching languages across all 7 editions and auto-select the page language when embedded.
- Demo improvements: copy-JSON button in protocol adapter, exhausted key-pool scenario in request journey, and health-first strategy in key-pool scheduler.
- PDF releases now include all seven language editions; `check:i18n` covers all seven.

## v1.1.0 (2026-12-16)

- Added three new full editions: Traditional Chinese (`docs/zh-TW/`), Japanese (`docs/ja/`), and Korean (`docs/ko/`) — 27 chapters + appendices each.
- Added VitePress locales and navigation for all five languages.
- Added localized home, demo, download pages, and README files.
- Added `npm run check:i18n` coverage for five languages.
- PDF releases now include all five language editions.

## v1.0.0 (2026-12-16)

- First public release of *AI Gateway Cookbook*.
- 27 Chinese chapters and 27 English chapters, plus appendices A–I in both languages.
- 3 interactive HTML/CSS/JS demos: request journey, protocol adapter, and key-pool scheduler.
- Chinese and English PDF editions distributed through GitHub Releases and the download page.
- VitePress reading site with bilingual locale switch, sidebar, search, dark mode, and GitHub Pages deployment workflow.
- Bilingual consistency check and automated PDF release workflow.
