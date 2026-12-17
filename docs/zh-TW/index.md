---
layout: home
title: "AI 閘道器實作指南：從模型串接到上線維運"
description: "請求要交給哪個模型？逾時能不能重試？帳單怎麼核對？透過 27 章、25 個互動工具與 6 個程式實驗，學習建置和維護 AI 閘道器。"
hero:
  name: AI 閘道器 Cookbook
  text: 從統一介面到號池排程
  tagline: "請求要交給哪個模型？逾時能不能重試？帳單怎麼核對？透過 27 章、25 個互動工具與 6 個程式實驗，學習建置和維護 AI 閘道器。"
  image:
    src: /brand/mascot.svg
    alt: 小關，AI Gateway Cookbook 機器人助教
  actions:
    - theme: brand
      text: 開始閱讀
      link: /zh-TW/chapters/chapter-01
    - theme: alt
      text: 新手指引
      link: /zh-TW/guide
    - theme: alt
      text: 互動演示
      link: /zh-TW/demos
    - theme: alt
      text: 下載 PDF
      link: /zh-TW/download
features:
  - title: 由總到分
    details: 先建立全域性架構圖，再逐個拆開路由、限流、號池、計費、觀測等模組。
  - title: 小白能看懂
    details: 先打比方、再上術語，每個核心概念都配可執行的配置或程式碼。
  - title: 老手有收穫
    details: 包含真實專案的原始碼導讀、效能邊界、計費一致性和故障演練。
  - title: 互動演示
    details: 用純 HTML/CSS/JS 做視覺化流程，引數和場景可以現場切換。
  - title: 多語言
    details: 簡體中文、English、繁體中文、日本語、한국어、Español、Português (Brasil) 七種語言同步維護；每章都有對應的多語言互動示範。
  - title: 面向 GitHub 寫作
    details: 每章都是 Markdown，VitePress 構建為靜態網站，可直接託管到 GitHub Pages。
---

<GuideAssistant compact />

## 本書目前在做什麼

這本 Cookbook 圍繞一個核心問題展開：**當一個團隊手裡有一堆模型供應商、一堆 API Key、一堆呼叫需求時，閘道器該怎麼設計、怎麼落地、怎麼算清賬。**

如果你剛開始接觸，建議先讀第 1 章，再開啟互動演示；如果你已經是後端工程師，可以直接從第 2 章和後續的號池、計費章節切入。
