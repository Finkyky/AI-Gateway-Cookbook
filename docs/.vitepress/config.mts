import { defineConfig } from 'vitepress'

const base = process.env.VITEPRESS_BASE || '/'

export default defineConfig({
  base,
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: true,
  head: [
    ['meta', { name: 'theme-color', content: '#3c6ef0' }],
  ],
  themeConfig: {
    search: {
      provider: 'local',
    },
  },
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'AI 网关 Cookbook',
      description: '从统一接口到号池调度，一本写给工程师的 AI 网关实战 Cookbook',
      themeConfig: {
        nav: [
          { text: '首页', link: '/' },
          { text: '章节', link: '/chapters/chapter-01' },
          { text: '互动演示', link: '/demos' },
          { text: 'PDF 下载', link: '/download' },
          { text: '大纲', link: '/ai-gateway-textbook-outline' },
        ],
        sidebar: [
          {
            text: '第 1 篇 入门与全局观',
            items: [
              { text: '第 1 章 AI 网关到底是什么', link: '/chapters/chapter-01' },
              { text: '第 2 章 大模型调用的基础知识', link: '/chapters/chapter-02' },
              { text: '第 3 章 总体架构', link: '/chapters/chapter-03' },
              { text: '第 4 章 术语表与生态地图', link: '/chapters/chapter-04' },
            ],
          },
          {
            text: '第 2 篇 核心模块逐个讲透',
            items: [
              { text: '第 5 章 统一接入与协议转换', link: '/chapters/chapter-05' },
              { text: '第 6 章 认证、授权与多租户', link: '/chapters/chapter-06' },
              { text: '第 7 章 限流、配额与预算', link: '/chapters/chapter-07' },
              { text: '第 8 章 路由与负载均衡', link: '/chapters/chapter-08' },
              { text: '第 9 章 号池与密钥池深入', link: '/chapters/chapter-09' },
              { text: '第 10 章 缓存', link: '/chapters/chapter-10' },
              { text: '第 11 章 计费与账务', link: '/chapters/chapter-11' },
              { text: '第 12 章 可观测性与运维', link: '/chapters/chapter-12' },
              { text: '第 13 章 安全、风控与合规', link: '/chapters/chapter-13' },
              { text: '第 14 章 MCP 与 Agent 网关', link: '/chapters/chapter-14' },
              { text: '第 15 章 高可用、性能与扩展', link: '/chapters/chapter-15' },
            ],
          },
          {
            text: '第 3 篇 动手：从零到生产',
            items: [
              { text: '第 16 章 最小可用网关', link: '/chapters/chapter-16' },
              { text: '第 17 章 生产化改造', link: '/chapters/chapter-17' },
              { text: '第 18 章 部署、运维与升级', link: '/chapters/chapter-18' },
              { text: '第 19 章 测试、压测与验收', link: '/chapters/chapter-19' },
              { text: '第 20 章 源码导读', link: '/chapters/chapter-20' },
            ],
          },
          {
            text: '第 4 篇 场景、运营与展望',
            items: [
              { text: '第 21 章 选型指南', link: '/chapters/chapter-21' },
              { text: '第 22 章 实战案例合集', link: '/chapters/chapter-22' },
              { text: '第 23 章 运营后台与用户体系', link: '/chapters/chapter-23' },
              { text: '第 24 章 财务对账与成本优化', link: '/chapters/chapter-24' },
              { text: '第 25 章 故障排查手册', link: '/chapters/chapter-25' },
              { text: '第 26 章 合规、法律与伦理', link: '/chapters/chapter-26' },
              { text: '第 27 章 未来趋势', link: '/chapters/chapter-27' },
            ],
          },
          {
            text: '附录',
            items: [
              { text: '附录 A–I', link: '/appendix/' },
            ],
          },
        ],
        docFooter: {
          prev: '上一页',
          next: '下一页',
        },
        outline: {
          label: '本页目录',
          level: [2, 3],
        },
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
        langMenuLabel: '切换语言',
        notFound: {
          title: '页面找不到',
          quote: '你要找的页面走丢了。',
          linkLabel: '回到首页',
          linkText: '回到首页',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'AI Gateway Cookbook',
      description: 'From unified APIs to key pools—a practical AI gateway cookbook for engineers',
      themeConfig: {
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Chapters', link: '/en/chapters/chapter-01' },
          { text: 'Demos', link: '/en/demos' },
          { text: 'PDF', link: '/en/download' },
        ],
        sidebar: [
          {
            text: 'Part 1 · Foundations',
            items: [
              { text: 'Ch 1 · What Is an AI Gateway?', link: '/en/chapters/chapter-01' },
              { text: 'Ch 2 · Model API Basics', link: '/en/chapters/chapter-02' },
              { text: 'Ch 3 · Architecture', link: '/en/chapters/chapter-03' },
              { text: 'Ch 4 · Glossary and Ecosystem', link: '/en/chapters/chapter-04' },
            ],
          },
          {
            text: 'Part 2 · Core Modules',
            items: [
              { text: 'Ch 5 · Unified Access & Translation', link: '/en/chapters/chapter-05' },
              { text: 'Ch 6 · Auth & Multi-Tenancy', link: '/en/chapters/chapter-06' },
              { text: 'Ch 7 · Rate Limits & Budgets', link: '/en/chapters/chapter-07' },
              { text: 'Ch 8 · Routing & Load Balancing', link: '/en/chapters/chapter-08' },
              { text: 'Ch 9 · Key Pools', link: '/en/chapters/chapter-09' },
              { text: 'Ch 10 · Caching', link: '/en/chapters/chapter-10' },
              { text: 'Ch 11 · Billing & Accounting', link: '/en/chapters/chapter-11' },
              { text: 'Ch 12 · Observability', link: '/en/chapters/chapter-12' },
              { text: 'Ch 13 · Security & Compliance', link: '/en/chapters/chapter-13' },
              { text: 'Ch 14 · MCP & Agent Gateways', link: '/en/chapters/chapter-14' },
              { text: 'Ch 15 · HA, Performance & Scaling', link: '/en/chapters/chapter-15' },
            ],
          },
          {
            text: 'Part 3 · Build to Production',
            items: [
              { text: 'Ch 16 · Minimal Gateway', link: '/en/chapters/chapter-16' },
              { text: 'Ch 17 · Production Hardening', link: '/en/chapters/chapter-17' },
              { text: 'Ch 18 · Deployment & Upgrades', link: '/en/chapters/chapter-18' },
              { text: 'Ch 19 · Testing & Acceptance', link: '/en/chapters/chapter-19' },
              { text: 'Ch 20 · Source-Code Guide', link: '/en/chapters/chapter-20' },
            ],
          },
          {
            text: 'Part 4 · Scenarios & Outlook',
            items: [
              { text: 'Ch 21 · Choosing a Gateway', link: '/en/chapters/chapter-21' },
              { text: 'Ch 22 · Case Studies', link: '/en/chapters/chapter-22' },
              { text: 'Ch 23 · Ops Console & Users', link: '/en/chapters/chapter-23' },
              { text: 'Ch 24 · Reconciliation & Cost', link: '/en/chapters/chapter-24' },
              { text: 'Ch 25 · Troubleshooting', link: '/en/chapters/chapter-25' },
              { text: 'Ch 26 · Compliance & Ethics', link: '/en/chapters/chapter-26' },
              { text: 'Ch 27 · Future Trends', link: '/en/chapters/chapter-27' },
            ],
          },
          {
            text: 'Appendices',
            items: [
              { text: 'Appendices A–I', link: '/en/appendix/' },
            ],
          },
        ],
      },
    },
  },
})
