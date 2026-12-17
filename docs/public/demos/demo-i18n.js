(function () {
  const LANGS = [
    { code: 'zh', label: '中文', htmlLang: 'zh-CN' },
    { code: 'en', label: 'EN', htmlLang: 'en' },
    { code: 'zh-TW', label: '繁中', htmlLang: 'zh-TW' },
    { code: 'ja', label: '日本語', htmlLang: 'ja' },
    { code: 'ko', label: '한국어', htmlLang: 'ko' },
    { code: 'es', label: 'ES', htmlLang: 'es' },
    { code: 'pt-BR', label: 'PT', htmlLang: 'pt-BR' },
  ];

  window.DEMO_LANGS = LANGS;
  const exercises = {
    'gateway-journey': {
      zh: '比较正常请求和 429，哪一步开始不同？',
      en: 'Compare a normal request with a 429. Where do the paths diverge?',
      'zh-TW': '比較正常請求和 429，哪一步開始不同？',
      ja: '正常時と 429 で、どの段階から経路が変わりますか？',
      ko: '정상 요청과 429의 경로가 어디서 달라지나요?',
      es: 'Compara una petición normal con un 429. ¿Dónde cambia la ruta?',
      'pt-BR': 'Compare uma requisição normal com um 429. Onde o caminho muda?',
    },
    'protocol-adapter': {
      zh: '改写系统提示词，切换四个标签，找到保存它的字段。',
      en: 'Edit the system prompt. Find its field in each of the four tabs.',
      'zh-TW': '改寫系統提示詞，切換四個分頁，找出儲存它的欄位。',
      ja: 'システム指示を変え、4つのタブで格納先を探しましょう。',
      ko: '시스템 지시를 바꾸고 네 탭에서 해당 필드를 찾으세요.',
      es: 'Edita la instrucción del sistema y localiza su campo en las cuatro pestañas.',
      'pt-BR': 'Edite a instrução do sistema e localize o campo nas quatro abas.',
    },
    'architecture-map': {
      zh: '先发布配置，再模拟 Redis 故障并发送请求。流程停在哪一步？',
      en: 'Publish a change, simulate a Redis outage and send a request. Where does it stop?',
      'zh-TW': '先發布設定，再模擬 Redis 故障並傳送請求。流程停在哪一步？',
      ja: '設定を公開し、Redis 障害時にリクエストを送るとどこで止まりますか？',
      ko: '설정 배포 후 Redis 장애 상태로 요청을 보내세요. 어디서 멈추나요?',
      es: 'Publica un cambio, simula un fallo de Redis y envía una petición. ¿Dónde se detiene?',
      'pt-BR': 'Publique uma alteração, simule uma falha do Redis e envie uma requisição. Onde ela para?',
    },
    'ecosystem-map': {
      zh: '分别选代理和托管服务，各找一个项目，比较谁负责运维。',
      en: 'Pick a proxy and a hosted service. Who operates each one?',
      'zh-TW': '各選一個代理和託管服務，比較誰負責維運。',
      ja: 'プロキシとホスト型を1つずつ選び、運用者を比べましょう。',
      ko: '프록시와 호스팅 서비스를 하나씩 골라 운영 주체를 비교하세요.',
      es: 'Elige un proxy y un servicio gestionado. ¿Quién opera cada uno?',
      'pt-BR': 'Escolha um proxy e um serviço gerenciado. Quem opera cada um?',
    },
    'auth-rbac': {
      zh: '查看一次正常请求的结果，哪些信息属于租户？',
      en: 'Review a successful request. Which details belong to the tenant?',
      'zh-TW': '查看一次正常請求的結果，哪些資訊屬於租戶？',
      ja: '正常なリクエストでテナントに属する情報を探しましょう。',
      ko: '정상 요청에서 테넌트에 속한 정보를 찾아보세요.',
      es: 'Revisa una petición correcta. ¿Qué datos corresponden al inquilino?',
      'pt-BR': 'Examine uma requisição bem-sucedida. Quais dados pertencem ao locatário?',
    },
    'rate-limit': {
      zh: '连发 8 次，重置后用长上下文再试。为什么通过数从 5 变成 2？',
      en: 'Send eight requests. Reset and repeat with long context. Why do passes drop from five to two?',
      'zh-TW': '連發 8 次，重設後用長上下文再試。為何通過數從 5 變成 2？',
      ja: '8連続送信し、リセット後に長文で再実行。成功が5件から2件になる理由は？',
      ko: '8회 전송 후 초기화하고 긴 문맥으로 반복하세요. 왜 5건에서 2건으로 줄까요?',
      es: 'Envía ocho peticiones, reinicia y repite con contexto largo. ¿Por qué pasan dos en vez de cinco?',
      'pt-BR': 'Envie oito requisições, reinicie e repita com contexto longo. Por que passam duas em vez de cinco?',
    },
    'routing': {
      zh: '切到 HiRoute，依次点三个预设。哪一个 0.499 让请求回到常规组？',
      en: 'In HiRoute, try the three presets. Which 0.499 sends the request back to the regular group?',
      'zh-TW': '切到 HiRoute，依序點三個預設。哪個 0.499 讓請求回到常規組？',
      ja: 'HiRoute の3例を試し、どの 0.499 で通常グループに戻るか確認しましょう。',
      ko: 'HiRoute 예시 세 개 중 어떤 0.499가 일반 그룹으로 되돌리나요?',
      es: 'Prueba los tres ejemplos de HiRoute. ¿Qué 0,499 devuelve la petición al grupo normal?',
      'pt-BR': 'Teste os três exemplos do HiRoute. Qual 0,499 devolve a requisição ao grupo normal?',
    },
    'key-pool': {
      zh: '在正常场景下比较轮询和加权随机，各发 8 次，记录分布。',
      en: 'In the normal scenario, compare eight round-robin picks with eight weighted draws.',
      'zh-TW': '在正常情境比較輪詢和加權隨機，各發 8 次，記錄分布。',
      ja: '正常時にラウンドロビンと重み付き抽選を各8回試し、分布を比べましょう。',
      ko: '정상 상태에서 순환 방식과 가중 무작위 방식을 8회씩 비교하세요.',
      es: 'En condiciones normales, compara ocho turnos rotativos con ocho sorteos ponderados.',
      'pt-BR': 'No cenário normal, compare oito seleções em rodízio com oito sorteios ponderados.',
    },
    'cache': {
      zh: '依次问两种说法，再换一种缓存模式重复。比较回源次数。',
      en: 'Ask both versions in order. Switch modes and repeat. Compare upstream calls.',
      'zh-TW': '依序問兩種說法，切換快取模式後重試，比較回源次數。',
      ja: '2通りの質問を順に送り、モードごとの上流呼び出し回数を比べましょう。',
      ko: '두 표현을 차례로 묻고 모드를 바꿔 반복하세요. 호출 횟수를 비교하세요.',
      es: 'Prueba las dos frases en orden y repite en otro modo. Compara las llamadas al proveedor.',
      'pt-BR': 'Teste as duas frases em ordem e repita em outro modo. Compare as chamadas ao provedor.',
    },
    'billing': {
      zh: '按默认值执行，再重放两次。用预扣减退款，核对净扣款是否仍为 $0.008400。',
      en: 'Run the defaults, then replay twice. Is the reserve minus the refund still $0.008400?',
      'zh-TW': '按預設值執行，再重播兩次。預扣減退款是否仍為 $0.008400？',
      ja: '初期値で実行して2回再精算。確保額から返金を引くと $0.008400 のままですか？',
      ko: '기본값으로 실행하고 두 번 재실행하세요. 선차감액에서 환불액을 빼면 여전히 $0.008400인가요?',
      es: 'Ejecuta los valores iniciales y repite la liquidación dos veces. ¿La reserva menos el reembolso sigue siendo $0.008400?',
      'pt-BR': 'Execute com os valores iniciais e repita a liquidação duas vezes. A reserva menos o reembolso continua em $0.008400?',
    },
    'observability': {
      zh: '先跑正常流量，再让上游变慢。成功率不变时，P99 怎么变？',
      en: 'Run normal traffic, then a slow upstream. What happens to P99 at the same success rate?',
      'zh-TW': '先跑正常流量，再讓上游變慢。成功率不變時，P99 怎麼變？',
      ja: '正常時と上流遅延時で、成功率が同じでも P99 はどう変わりますか？',
      ko: '정상 요청 후 느린 업스트림을 선택하세요. 성공률이 같아도 P99는 어떻게 변하나요?',
      es: 'Prueba tráfico normal y después un proveedor lento. ¿Qué pasa con P99 si la tasa de éxito no cambia?',
      'pt-BR': 'Teste tráfego normal e depois um provedor lento. Como muda o P99 com a mesma taxa de sucesso?',
    },
    'security-ssrf': {
      zh: '查看脱敏后的示例日志，哪些信息还能用来排查问题？',
      en: 'Read the redacted sample log. What remains useful for diagnosis?',
      'zh-TW': '查看遮罩後的範例日誌，哪些資訊仍可用來排查問題？',
      ja: 'マスク後のログで調査に役立つ情報は何ですか？',
      ko: '마스킹된 로그에서 진단에 도움이 되는 정보는 무엇인가요?',
      es: '¿Qué datos del registro anonimizado siguen siendo útiles para el diagnóstico?',
      'pt-BR': 'Quais dados do registro mascarado ainda ajudam no diagnóstico?',
    },
    'mcp-tools': {
      zh: '观察只读角色调用文档搜索时留下的审计记录。',
      en: 'Inspect the audit trail for a document search by the read-only role.',
      'zh-TW': '觀察唯讀角色搜尋文件時留下的稽核紀錄。',
      ja: '閲覧専用ロールによる文書検索の監査記録を確認しましょう。',
      ko: '읽기 전용 역할의 문서 검색 감사 기록을 확인하세요.',
      es: 'Examina la auditoría de una búsqueda de documentos con el rol de solo lectura.',
      'pt-BR': 'Confira a auditoria de uma busca de documentos com o perfil de leitura.',
    },
    'streaming-lab': {
      zh: '只改变代理缓冲开关，比较两次的首字时间和总耗时。',
      en: 'Change only proxy buffering. Compare first-token time and total duration.',
      'zh-TW': '只改代理緩衝開關，比較首字時間和總耗時。',
      ja: 'バッファリングだけを切り替え、初回トークン時間と総時間を比べましょう。',
      ko: '프록시 버퍼링만 바꾸고 첫 토큰 시간과 총 시간을 비교하세요.',
      es: 'Cambia solo el búfer del proxy. Compara el tiempo al primer token y la duración total.',
      'pt-BR': 'Altere apenas o buffer do proxy. Compare o tempo até o primeiro token e a duração total.',
    },
    'minimal-gateway': {
      zh: '同一路径分别打开、关闭流式响应，比较返回格式。',
      en: 'Keep the path fixed. Compare the response formats with streaming on and off.',
      'zh-TW': '同一路徑分別開啟、關閉串流回應，比較回傳格式。',
      ja: '同じパスでストリーミングの有無による応答形式の違いを比べましょう。',
      ko: '같은 경로에서 스트리밍을 켜고 끄며 응답 형식을 비교하세요.',
      es: 'Sin cambiar la ruta, compara las respuestas con y sin streaming.',
      'pt-BR': 'Na mesma rota, compare as respostas com e sem streaming.',
    },
    'production-checklist': {
      zh: '逐项勾选到下一个阶段，还有哪些上线条件没有满足？',
      en: 'Check items until the stage changes. Which launch requirements are still missing?',
      'zh-TW': '逐項勾選到下一階段，還有哪些上線條件未滿足？',
      ja: '次の段階まで項目を選び、未達の公開条件を確認しましょう。',
      ko: '단계가 바뀔 때까지 선택하세요. 남은 출시 조건은 무엇인가요?',
      es: 'Marca elementos hasta cambiar de etapa. ¿Qué falta para el lanzamiento?',
      'pt-BR': 'Marque itens até mudar de etapa. O que falta para o lançamento?',
    },
    'test-matrix': {
      zh: '先跑基线，再只勾选缓冲缺陷。预测哪一列会出现 4 个失败。',
      en: 'Run a baseline. Enable only buffering. Predict which column will show four failures.',
      'zh-TW': '先跑基準，再只勾選緩衝缺陷。預測哪一欄會出現 4 個失敗。',
      ja: '基準を測り、バッファリングだけを有効にするとどの列で4件失敗しますか？',
      ko: '기준 테스트 후 버퍼링만 켜세요. 어느 열에서 4건이 실패할까요?',
      es: 'Ejecuta la prueba base y activa solo el búfer. ¿Qué columna tendrá cuatro fallos?',
      'pt-BR': 'Execute a linha de base e ative só o buffer. Qual coluna terá quatro falhas?',
    },
    'source-map': {
      zh: '选两个项目，跟踪同一请求阶段，比较对应的模块名称。',
      en: 'Pick two projects and compare the modules for the same request stage.',
      'zh-TW': '選兩個專案，追蹤同一請求階段，比較對應模組。',
      ja: '2つのプロジェクトで同じ処理段階のモジュールを比べましょう。',
      ko: '두 프로젝트에서 같은 요청 단계의 모듈을 비교하세요.',
      es: 'Compara los módulos de dos proyectos en la misma etapa de la petición.',
      'pt-BR': 'Compare os módulos de dois projetos na mesma etapa da requisição.',
    },
    'selection-scorecard': {
      zh: '把可控性权重从 1 拉到 5，哪种方案的分数变化最大？',
      en: 'Move control from 1 to 5. Which score changes the most?',
      'zh-TW': '把可控性權重從 1 拉到 5，哪種方案的分數變化最大？',
      ja: '制御性の重みを1から5に変えると、どの案の点数が最も変わりますか？',
      ko: '제어 가중치를 1에서 5로 올리면 어느 점수가 가장 많이 바뀌나요?',
      es: 'Sube el peso del control de 1 a 5. ¿Qué puntuación cambia más?',
      'pt-BR': 'Aumente o peso do controle de 1 para 5. Qual pontuação muda mais?',
    },
    'case-studies': {
      zh: '比较企业内部入口和多租户 SaaS。租户信息在哪些环节需要保留？',
      en: 'Compare internal access with SaaS. Which stages need tenant context?',
      'zh-TW': '比較企業內部入口和多租戶 SaaS。哪些階段需保留租戶資訊？',
      ja: '社内利用と SaaS を比べ、テナント情報が必要な段階を探しましょう。',
      ko: '사내 서비스와 SaaS를 비교하세요. 어느 단계에 테넌트 정보가 필요한가요?',
      es: 'Compara el acceso interno con SaaS. ¿Qué etapas necesitan datos del inquilino?',
      'pt-BR': 'Compare o acesso interno com SaaS. Quais etapas exigem o contexto do locatário?',
    },
    'ops-console': {
      zh: '连续点两次支付回调。对照余额和订单状态，确认只入账一次。',
      en: 'Click the payment callback twice. Verify one credit against the order status and balance.',
      'zh-TW': '連點兩次付款回呼。對照餘額和訂單狀態，確認只入帳一次。',
      ja: '決済通知を2回実行し、残高と注文状態から入金が1回だけか確認しましょう。',
      ko: '결제 콜백을 두 번 눌러 잔액과 주문 상태에서 한 번만 입금됐는지 확인하세요.',
      es: 'Ejecuta dos veces la notificación de pago. Comprueba en el pedido y el saldo que solo se acredita una vez.',
      'pt-BR': 'Acione duas vezes a notificação de pagamento. Confira no pedido e no saldo se houve só um crédito.',
    },
    'cost-calculator': {
      zh: '保持用量不变，提高缓存命中率。为什么输出费用没有打折？',
      en: 'Raise the cache hit rate without changing usage. Why is output not discounted?',
      'zh-TW': '保持用量不變，提高快取命中率。為何輸出費用沒有打折？',
      ja: '使用量を変えずヒット率を上げます。出力費用が割引されないのはなぜですか？',
      ko: '사용량은 그대로 두고 캐시 적중률을 높이세요. 왜 출력 비용은 그대로인가요?',
      es: 'Sube los aciertos de caché sin cambiar el consumo. ¿Por qué no se descuenta la salida?',
      'pt-BR': 'Aumente os acertos de cache sem mudar o consumo. Por que a saída não tem desconto?',
    },
    'troubleshooter': {
      zh: '选一个故障现象，写下第一项要查的证据，再看可能的根因。',
      en: 'Choose a symptom and name the first evidence to check before reading the causes.',
      'zh-TW': '選一個故障現象，寫下第一項要查的證據，再看可能的根因。',
      ja: '症状を選び、原因を見る前に最初に確認する証拠を書きましょう。',
      ko: '증상을 고르고 원인을 읽기 전에 먼저 확인할 근거를 적으세요.',
      es: 'Elige un síntoma y anota qué comprobarías primero antes de leer las causas.',
      'pt-BR': 'Escolha um sintoma e anote o que verificaria primeiro antes de ler as causas.',
    },
    'compliance-check': {
      zh: '选一个情境，说出判断前还需要确认的授权信息。',
      en: 'Choose a scenario. What permission would you need to confirm first?',
      'zh-TW': '選一個情境，說明判斷前還要確認的授權資訊。',
      ja: '例を選び、判断の前に確認したい許諾を挙げましょう。',
      ko: '상황을 고르고 먼저 확인할 승인 사항을 적으세요.',
      es: 'Elige un caso. ¿Qué permiso debes confirmar primero?',
      'pt-BR': 'Escolha um caso. Que permissão precisa confirmar primeiro?',
    },
    'trend-radar': {
      zh: '拖动年份，找出一项变色的能力。它是情景假设，不是实测数据。',
      en: 'Move the year and find a feature that changes color. This is a scenario, not measured data.',
      'zh-TW': '拖動年份，找出一項變色的能力。這是情境假設，不是實測資料。',
      ja: '年を変え、色が変わる機能を探しましょう。実測値ではなく仮説です。',
      ko: '연도를 바꿔 색이 변하는 기능을 찾아보세요. 실측값이 아닌 가정입니다.',
      es: 'Cambia el año y busca una función que cambie de color. Es una hipótesis, no una medición.',
      'pt-BR': 'Mude o ano e encontre um recurso que muda de cor. É uma hipótese, não uma medição.',
    },
  };
  const labs = {
    'protocol-adapter': 'protocol-adapter', 'rate-limit': 'rate-limit', routing: 'model-routing',
    'key-pool': 'key-pool', billing: 'billing', 'minimal-gateway': 'minimal-gateway',
  };
  const demoId = location.pathname.split('/').pop().replace(/\.html$/, '');
  const exercise = document.createElement('aside');
  exercise.className = 'demo-exercise';
  const prompt = document.createElement('span');
  exercise.append(prompt);
  if (labs[demoId]) {
    const link = document.createElement('a');
    link.href = `https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/${labs[demoId]}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = `labs/${labs[demoId]} ↗`;
    exercise.append(link);
  }
  if (exercises[demoId]) document.querySelector('header.top').after(exercise);
  window.demoShowExercise = function (lang) {
    prompt.textContent = exercises[demoId]?.[lang] || '';
  };

  window.demoLangFromCode = function (raw) {
    const value = String(raw || '').toLowerCase();
    const order = [
      ['zh-tw', 'zh-TW'],
      ['pt', 'pt-BR'],
      ['es', 'es'],
      ['ja', 'ja'],
      ['ko', 'ko'],
      ['zh', 'zh'],
      ['en', 'en'],
    ];
    for (const [prefix, code] of order) {
      if (value.startsWith(prefix)) return code;
    }
    return 'zh';
  };
  window.demoInitialLang = function () {
    const query = new URLSearchParams(window.location.search).get('lang');
    return window.demoLangFromCode(query || 'zh');
  };
  window.demoRenderLangButtons = function (activeLang) {
    const seg = document.getElementById('langSeg');
    if (!seg) return;
    seg.innerHTML = LANGS.map((item) =>
      `<button data-setlang="${item.code}"${item.code === activeLang ? ' class="active"' : ''}>${item.label}</button>`,
    ).join('');
  };

  const gatewayJourney = {
    'zh-TW': {
      eyebrow: '互動示範 · 第 1 章', title: '一個請求的閘道器之旅',
      scenarioLabel: '情境', scN: '正常請求', scR: '碰到 429 限流', scA: 'Key 失效', scU: '上游 5xx', scK: 'Key 池耗盡',
      send: '發送請求', sendBusy: '處理中…', reset: '重設', logTitle: '即時日誌', stateTitle: '閘道器狀態',
      responseLabel: '模型回覆', responsePlaceholder: '點擊「發送請求」，看看閘道器怎麼一步步處理。',
      responseText: 'AI 閘道器是應用與模型供應商之間的統一控制層：負責驗證、限流、選擇渠道與 Key、轉換協定，再把請求安全地送到模型，並記錄用量與費用。',
      user: '使用者', model: '模型', channel: '目前渠道', key: '目前 Key', tokens: 'Token 用量', cost: '費用', keysTitle: '號池中的 Key', empty: '—',
      stages: { client: '用戶端', auth: '權杖驗證', limit: '限流配額', route: '選擇渠道', key: '號池選 Key', convert: '協定轉換', upstream: '上游模型', billing: '計費與日誌' },
      stageMark: { idle: '·', active: '…', done: '✓', error: '!' },
      keyStatus: { active: '可用', cooling: '冷卻中', disabled: '已停用' },
      channelStatus: { healthy: '正常', degraded: '已降級' },
      channels: { chA: '主力渠道 A', chB: '備用渠道 B' },
      logs: {
        logStart: '收到請求：POST /v1/chat/completions，model = {model}',
        logAuth: '權杖驗證通過：使用者 alice，額度充足',
        logLimit: '限流檢查通過：RPM、TPM 均未超限',
        logRoute: '選擇渠道：{channel}', logKey: '號池選中 Key：{key}',
        logConvert: '協定轉換完成：統一請求 → 上游格式', logUpstream: '呼叫上游模型 {model}…',
        log429: '{key} 回傳 429（限流），標記為冷卻，準備重試',
        log401: '{key} 回傳 401/403（憑證失效），已停用，準備更換 Key',
        log503: '{channel} 上游回傳 5xx，渠道降級，切換到備用渠道',
        logRetry: '開始第 {n} 次嘗試：重新選擇可用渠道與 Key', logSuccess: '上游呼叫成功，開始串流回傳',
        logBilling: '計費結算：輸入 {in} tokens + 輸出 {out} tokens ≈ {cost}',
        logDone: '請求完成，日誌與指標已記錄', logNoKey: '號池中沒有可用 Key，回傳 503', logAllExhausted: '可用渠道都不可用，請求失敗',
      },
    },
    ja: {
      eyebrow: 'インタラクティブデモ · 第 1 章', title: 'ゲートウェイを通過する 1 リクエストの旅',
      scenarioLabel: 'シナリオ', scN: '正常', scR: '429 レート制限', scA: 'キー無効', scU: '上流 5xx', scK: 'キープール枯渇',
      send: 'リクエスト送信', sendBusy: '処理中…', reset: 'リセット', logTitle: 'リアルタイムログ', stateTitle: 'ゲートウェイ状態',
      responseLabel: 'モデルの応答', responsePlaceholder: '「リクエスト送信」を押すと、ゲートウェイの処理を順に確認できます。',
      responseText: 'AI ゲートウェイはアプリケーションとモデルプロバイダーの間の統一制御層です。認証、レート制限、チャネルとキーの選択、プロトコル変換を行い、リクエストを安全にモデルへ届け、使用量と費用を記録します。',
      user: 'ユーザー', model: 'モデル', channel: '現在のチャネル', key: '現在のキー', tokens: 'トークン使用量', cost: '費用', keysTitle: 'プール内のキー', empty: '—',
      stages: { client: 'クライアント', auth: 'トークン認証', limit: 'レート制限', route: 'チャネル選択', key: 'キー選択', convert: 'プロトコル変換', upstream: '上流モデル', billing: '課金・ログ' },
      stageMark: { idle: '·', active: '…', done: '✓', error: '!' },
      keyStatus: { active: '利用可', cooling: 'クールダウン', disabled: '無効' },
      channelStatus: { healthy: '正常', degraded: '縮退' },
      channels: { chA: 'メインチャネル A', chB: '予備チャネル B' },
      logs: {
        logStart: 'リクエスト受信：POST /v1/chat/completions、model = {model}',
        logAuth: 'トークン検証 OK：ユーザー alice、残高十分', logLimit: 'レート制限 OK：RPM・TPM とも上限内',
        logRoute: 'チャネル選択：{channel}', logKey: 'キープール選択：{key}',
        logConvert: 'プロトコル変換完了：統一リクエスト → 上流形式', logUpstream: '上流モデル {model} を呼び出し…',
        log429: '{key} が 429（レート制限）を返却。クールダウンとしてリトライ準備',
        log401: '{key} が 401/403（認証エラー）を返却。無効化して別キーへ',
        log503: '{channel} の上流が 5xx を返却。チャネルを縮退し予備へ切替',
        logRetry: '第 {n} 回の試行を開始：利用可能なチャネルとキーを再選択',
        logSuccess: '上流呼び出し成功。ストリーミングを開始',
        logBilling: '課金精算：入力 {in} tokens + 出力 {out} tokens ≈ {cost}',
        logDone: 'リクエスト完了。ログと指標を記録', logNoKey: '利用可能なキーがなく 503 を返却', logAllExhausted: '利用可能なチャネルもなく失敗',
      },
    },
    ko: {
      eyebrow: '인터랙티브 데모 · 제1장', title: '게이트웨이를 통과하는 요청의 여정',
      scenarioLabel: '시나리오', scN: '정상', scR: '429 속도 제한', scA: '키 무효', scU: '업스트림 5xx', scK: '키 풀 소진',
      send: '요청 보내기', sendBusy: '처리 중…', reset: '초기화', logTitle: '실시간 로그', stateTitle: '게이트웨이 상태',
      responseLabel: '모델 응답', responsePlaceholder: '“요청 보내기”를 눌러 게이트웨이의 처리 과정을 확인하세요.',
      responseText: 'AI 게이트웨이는 애플리케이션과 모델 공급사 사이의 통합 제어 계층입니다. 인증, 속도 제한, 채널과 키 선택, 프로토콜 변환을 담당하고 요청을 모델로 안전하게 전달하며 사용량과 비용을 기록합니다.',
      user: '사용자', model: '모델', channel: '현재 채널', key: '현재 키', tokens: '토큰 사용량', cost: '비용', keysTitle: '풀의 키', empty: '—',
      stages: { client: '클라이언트', auth: '토큰 인증', limit: '속도 제한', route: '채널 선택', key: '키 선택', convert: '프로토콜 변환', upstream: '업스트림 모델', billing: '과금·로그' },
      stageMark: { idle: '·', active: '…', done: '✓', error: '!' },
      keyStatus: { active: '사용 가능', cooling: '쿨다운', disabled: '비활성' },
      channelStatus: { healthy: '정상', degraded: '저하' },
      channels: { chA: '메인 채널 A', chB: '예비 채널 B' },
      logs: {
        logStart: '요청 수신: POST /v1/chat/completions, model = {model}',
        logAuth: '토큰 검증 통과: 사용자 alice, 잔액 충분', logLimit: '속도 제한 통과: RPM·TPM 모두 정상',
        logRoute: '채널 선택: {channel}', logKey: '키 풀 선택: {key}',
        logConvert: '프로토콜 변환 완료: 통합 요청 → 업스트림 형식', logUpstream: '업스트림 모델 {model} 호출…',
        log429: '{key}가 429(속도 제한) 반환. 쿨다운 처리 후 재시도 준비',
        log401: '{key}가 401/403(자격 오류) 반환. 비활성화 후 다른 키로 전환',
        log503: '{channel} 업스트림이 5xx 반환. 채널 저하 후 예비로 전환',
        logRetry: '제 {n}차 시도 시작: 사용 가능한 채널과 키 재선택',
        logSuccess: '업스트림 호출 성공. 스트리밍 시작',
        logBilling: '과금 정산: 입력 {in} tokens + 출력 {out} tokens ≈ {cost}',
        logDone: '요청 완료. 로그와 지표 기록', logNoKey: '사용 가능한 키가 없어 503 반환', logAllExhausted: '사용 가능한 채널도 없어 실패',
      },
    },
    es: {
      eyebrow: 'Demo interactiva · Capítulo 1', title: 'El viaje de una petición por el gateway',
      scenarioLabel: 'Escenario', scN: 'Normal', scR: 'Límite 429', scA: 'Clave inválida', scU: '5xx upstream', scK: 'Pool agotado',
      send: 'Enviar petición', sendBusy: 'Procesando…', reset: 'Reiniciar', logTitle: 'Log en vivo', stateTitle: 'Estado del gateway',
      responseLabel: 'Respuesta del modelo', responsePlaceholder: 'Pulsa «Enviar petición» y observa cómo lo procesa el gateway paso a paso.',
      responseText: 'Un gateway de IA es la capa de control unificada entre aplicaciones y proveedores de modelos: autentica, limita, elige canal y clave, adapta protocolos, reenvía de forma segura y registra uso y coste.',
      user: 'Usuario', model: 'Modelo', channel: 'Canal actual', key: 'Clave actual', tokens: 'Tokens', cost: 'Coste', keysTitle: 'Claves del pool', empty: '—',
      stages: { client: 'Cliente', auth: 'Auth token', limit: 'Límite', route: 'Elegir canal', key: 'Elegir clave', convert: 'Adaptar protocolo', upstream: 'Upstream', billing: 'Cobro y logs' },
      stageMark: { idle: '·', active: '…', done: '✓', error: '!' },
      keyStatus: { active: 'activa', cooling: 'enfriando', disabled: 'desactivada' },
      channelStatus: { healthy: 'sano', degraded: 'degradado' },
      channels: { chA: 'Canal principal A', chB: 'Canal de respaldo B' },
      logs: {
        logStart: 'Petición recibida: POST /v1/chat/completions, model = {model}',
        logAuth: 'Token verificado: usuario alice, cuota suficiente', logLimit: 'Límites OK: RPM y TPM dentro de rango',
        logRoute: 'Canal elegido: {channel}', logKey: 'Clave del pool: {key}',
        logConvert: 'Traducción de protocolo lista: petición unificada → formato upstream', logUpstream: 'Llamando al modelo upstream {model}…',
        log429: '{key} devolvió 429 (límite); en enfriamiento, preparando reintento',
        log401: '{key} devolvió 401/403 (credencial inválida); desactivada, probando otra',
        log503: '{channel} upstream devolvió 5xx; canal degradado, cambiando al respaldo',
        logRetry: 'Inicio del intento #{n}: eligiendo de nuevo canal y clave disponibles',
        logSuccess: 'Llamada upstream correcta, iniciando streaming',
        logBilling: 'Cobro liquidado: {in} tokens entrada + {out} tokens salida ≈ {cost}',
        logDone: 'Petición completa; logs y métricas registrados', logNoKey: 'No quedan claves activas en el pool; devolviendo 503', logAllExhausted: 'Sin canales disponibles; petición fallida',
      },
    },
    'pt-BR': {
      eyebrow: 'Demo interativa · Capítulo 1', title: 'A jornada de uma requisição pelo gateway',
      scenarioLabel: 'Cenário', scN: 'Normal', scR: 'Limite 429', scA: 'Chave inválida', scU: '5xx upstream', scK: 'Pool esgotado',
      send: 'Enviar requisição', sendBusy: 'Processando…', reset: 'Redefinir', logTitle: 'Log ao vivo', stateTitle: 'Estado do gateway',
      responseLabel: 'Resposta do modelo', responsePlaceholder: 'Clique em “Enviar requisição” e veja o gateway processando passo a passo.',
      responseText: 'Um gateway de IA é a camada de controle unificada entre aplicações e provedores de modelos: autentica, limita, escolhe canal e chave, adapta protocolos, repassa com segurança e registra uso e custo.',
      user: 'Usuário', model: 'Modelo', channel: 'Canal atual', key: 'Chave atual', tokens: 'Tokens', cost: 'Custo', keysTitle: 'Chaves no pool', empty: '—',
      stages: { client: 'Cliente', auth: 'Auth token', limit: 'Limite', route: 'Escolher canal', key: 'Escolher chave', convert: 'Adaptar protocolo', upstream: 'Upstream', billing: 'Cobrança e logs' },
      stageMark: { idle: '·', active: '…', done: '✓', error: '!' },
      keyStatus: { active: 'ativa', cooling: 'resfriando', disabled: 'desativada' },
      channelStatus: { healthy: 'saudável', degraded: 'degradado' },
      channels: { chA: 'Canal principal A', chB: 'Canal reserva B' },
      logs: {
        logStart: 'Requisição recebida: POST /v1/chat/completions, model = {model}',
        logAuth: 'Token verificado: usuário alice, cota suficiente', logLimit: 'Limites OK: RPM e TPM dentro do previsto',
        logRoute: 'Canal selecionado: {channel}', logKey: 'Chave do pool: {key}',
        logConvert: 'Tradução de protocolo pronta: requisição unificada → formato upstream', logUpstream: 'Chamando modelo upstream {model}…',
        log429: '{key} retornou 429 (limite); em resfriamento, preparando retry',
        log401: '{key} retornou 401/403 (credencial inválida); desativada, tentando outra',
        log503: '{channel} upstream retornou 5xx; canal degradado, trocando para reserva',
        logRetry: 'Início da tentativa #{n}: escolhendo canal e chave disponíveis novamente',
        logSuccess: 'Chamada upstream bem-sucedida, iniciando streaming',
        logBilling: 'Cobrança liquidada: {in} tokens entrada + {out} tokens saída ≈ {cost}',
        logDone: 'Requisição concluída; logs e métricas registrados', logNoKey: 'Nenhuma chave ativa no pool; retornando 503', logAllExhausted: 'Nenhum canal disponível; requisição falhou',
      },
    },
  };

  const keyPool = {
    'zh-TW': {
      eyebrow: '互動示範 · 第 9 章', title: '號池排程器', strategyLabel: '策略', stRR: '輪詢', stW: '加權隨機', stLU: '最少使用', stH: '健康優先',
      scenarioLabel: '故障', scN: '正常', scR: '首個 Key 回傳 429', scA: '首個 Key 回傳 401', sendOne: '發送 1 個請求', sendEight: '連續發 8 個', reset: '重設', historyTitle: '排程紀錄',
      total: '請求數', successes: '成功', failures: '失敗', retries: '重試', used: '已用', successesShort: '成功', failuresShort: '失敗', weight: '權重',
      idleHint: '點擊「發送 1 個請求」或「連續發 8 個」，觀察閘道器如何挑選 Key。',
      status: { active: '可用', cooling: '冷卻中', disabled: '已停用', exhausted: '額度用盡' },
      strategies: {
        'round-robin': '輪詢：按順序依次選擇可用 Key，用完一圈再回到開頭。',
        'weighted': '加權隨機：按權重抽籤，權重高的 Key 被選中的機率更大。',
        'least-used': '最少使用：優先選目前已用次數最少的 Key，讓負載更均勻。',
        'health-first': '健康優先：優先選擇失敗次數最少的 Key，其次看已用次數。',
      },
      results: { ok: '成功', rate: '429 · 冷卻', auth: '401 · 停用', 'no-key': '無可用 Key', failed: '重試耗盡' },
      messages: {
        ok: '請求成功：{key} 完成呼叫（已用 {used}/{limit}）',
        rate: '{key} 回傳 429，標記為冷卻，自動改用下一個 Key 重試',
        auth: '{key} 回傳 401，已停用，自動改用下一個 Key 重試',
        noKey: '號池中沒有可用 Key，回傳 503', failed: '連續重試仍然失敗，回傳 503',
      },
      channels: { chA: '渠道 A', chB: '渠道 B' }, historyEmpty: '還沒有排程紀錄。',
    },
    ja: {
      eyebrow: 'インタラクティブデモ · 第 9 章', title: 'キープールスケジューラー', strategyLabel: '戦略', stRR: 'ラウンドロビン', stW: '重み付きランダム', stLU: '最少使用', stH: '健康優先',
      scenarioLabel: '障害', scN: '正常', scR: '最初のキーが 429', scA: '最初のキーが 401', sendOne: '1 リクエスト送信', sendEight: '8 回連続送信', reset: 'リセット', historyTitle: 'スケジュール履歴',
      total: 'リクエスト', successes: '成功', failures: '失敗', retries: 'リトライ', used: '使用', successesShort: '成功', failuresShort: '失敗', weight: '重み',
      idleHint: '「1 リクエスト送信」または「8 回連続送信」を押して、キーの選ばれ方を見てみよう。',
      status: { active: '利用可', cooling: 'クールダウン', disabled: '無効', exhausted: '上限到達' },
      strategies: {
        'round-robin': 'ラウンドロビン：利用可能なキーを順に選び、一巡したら先頭へ戻る。',
        'weighted': '重み付きランダム：重みで抽選し、重みが大きいキーほど選ばれやすい。',
        'least-used': '最少使用：使用回数が最も少ないキーを優先し、負荷を均す。',
        'health-first': '健康優先：失敗回数が少ないキーを優先し、同じなら使用回数が少ない方。',
      },
      results: { ok: '成功', rate: '429 · 冷却', auth: '401 · 無効', 'no-key': '利用可能なキーなし', failed: 'リトライ上限' },
      messages: {
        ok: '成功：{key} が応答（使用 {used}/{limit}）',
        rate: '{key} が 429 を返却し冷却へ。次のキーで再試行',
        auth: '{key} が 401 を返却し無効化。次のキーで再試行',
        noKey: 'プールに利用可能なキーがなく 503 を返却', failed: 'リトライしても失敗し 503 を返却',
      },
      channels: { chA: 'チャネル A', chB: 'チャネル B' }, historyEmpty: 'まだ履歴はありません。',
    },
    ko: {
      eyebrow: '인터랙티브 데모 · 제9장', title: '키 풀 스케줄러', strategyLabel: '전략', stRR: '라운드 로빈', stW: '가중 랜덤', stLU: '최소 사용', stH: '건강 우선',
      scenarioLabel: '장애', scN: '정상', scR: '첫 키가 429 반환', scA: '첫 키가 401 반환', sendOne: '요청 1개 보내기', sendEight: '8개 연속 보내기', reset: '초기화', historyTitle: '스케줄 기록',
      total: '요청 수', successes: '성공', failures: '실패', retries: '재시도', used: '사용', successesShort: '성공', failuresShort: '실패', weight: '가중치',
      idleHint: '“요청 1개 보내기” 또는 “8개 연속 보내기”를 눌러 키 선택을 관찰하세요.',
      status: { active: '사용 가능', cooling: '쿨다운', disabled: '비활성', exhausted: '할당량 소진' },
      strategies: {
        'round-robin': '라운드 로빈: 사용 가능한 키를 순서대로 고르고 한 바퀴 돌면 처음으로 돌아간다.',
        'weighted': '가중 랜덤: 가중치로 추첨하며 가중치가 큰 키가 더 자주 선택된다.',
        'least-used': '최소 사용: 현재 사용 횟수가 가장 적은 키를 우선해 부하를 고르게 한다.',
        'health-first': '건강 우선: 실패 횟수가 적은 키를 우선하고, 같으면 사용 횟수가 적은 키를 고른다.',
      },
      results: { ok: '성공', rate: '429 · 쿨다운', auth: '401 · 비활성', 'no-key': '사용 가능한 키 없음', failed: '재시도 소진' },
      messages: {
        ok: '성공: {key} 호출 완료 (사용 {used}/{limit})',
        rate: '{key}가 429 반환, 쿨다운으로 표시하고 다음 키로 재시도',
        auth: '{key}가 401 반환, 비활성화하고 다음 키로 재시도',
        noKey: '풀에 사용 가능한 키가 없어 503 반환', failed: '재시도에도 실패해 503 반환',
      },
      channels: { chA: '채널 A', chB: '채널 B' }, historyEmpty: '아직 스케줄 기록이 없습니다.',
    },
    es: {
      eyebrow: 'Demo interactiva · Capítulo 9', title: 'Programador de pool de claves', strategyLabel: 'Estrategia', stRR: 'Round robin', stW: 'Aleatorio ponderado', stLU: 'Menos usada', stH: 'Salud primero',
      scenarioLabel: 'Fallo', scN: 'Normal', scR: 'La primera clave da 429', scA: 'La primera clave da 401', sendOne: 'Enviar 1 petición', sendEight: 'Enviar 8 seguidas', reset: 'Reiniciar', historyTitle: 'Historial de asignación',
      total: 'Peticiones', successes: 'Éxito', failures: 'Fallos', retries: 'Reintentos', used: 'usada', successesShort: 'ok', failuresShort: 'err', weight: 'peso',
      idleHint: 'Pulsa «Enviar 1 petición» o «Enviar 8 seguidas» y observa cómo se elige cada clave.',
      status: { active: 'activa', cooling: 'enfriando', disabled: 'desactivada', exhausted: 'agotada' },
      strategies: {
        'round-robin': 'Round robin: elige la siguiente clave disponible en orden y vuelve al inicio.',
        'weighted': 'Aleatorio ponderado: sortea por peso; más peso, más probabilidad.',
        'least-used': 'Menos usada: prefiere la clave con menos peticiones para equilibrar carga.',
        'health-first': 'Salud primero: prefiere la clave con menos fallos y, a igualdad, menos usada.',
      },
      results: { ok: 'ok', rate: '429 · enfriada', auth: '401 · desactivada', 'no-key': 'sin clave', failed: 'reintentos agotados' },
      messages: {
        ok: 'Petición correcta vía {key} ({used}/{limit} usada)',
        rate: '{key} devolvió 429, marcada en enfriamiento; probando la siguiente',
        auth: '{key} devolvió 401, desactivada; probando la siguiente',
        noKey: 'No hay claves activas en el pool; devolviendo 503', failed: 'Reintentos agotados; devolviendo 503',
      },
      channels: { chA: 'Canal A', chB: 'Canal B' }, historyEmpty: 'Aún no hay historial.',
    },
    'pt-BR': {
      eyebrow: 'Demo interativa · Capítulo 9', title: 'Escalonador de pool de chaves', strategyLabel: 'Estratégia', stRR: 'Round robin', stW: 'Aleatório ponderado', stLU: 'Menos usada', stH: 'Saúde primeiro',
      scenarioLabel: 'Falha', scN: 'Normal', scR: 'Primeira chave retorna 429', scA: 'Primeira chave retorna 401', sendOne: 'Enviar 1 requisição', sendEight: 'Enviar 8 seguidas', reset: 'Redefinir', historyTitle: 'Histórico de escalonamento',
      total: 'Requisições', successes: 'Sucesso', failures: 'Falhas', retries: 'Retentativas', used: 'usada', successesShort: 'ok', failuresShort: 'err', weight: 'peso',
      idleHint: 'Clique em “Enviar 1 requisição” ou “Enviar 8 seguidas” e veja como cada chave é escolhida.',
      status: { active: 'ativa', cooling: 'resfriando', disabled: 'desativada', exhausted: 'esgotada' },
      strategies: {
        'round-robin': 'Round robin: escolhe a próxima chave disponível em ordem e volta ao início.',
        'weighted': 'Aleatório ponderado: sorteia por peso; mais peso, mais chance.',
        'least-used': 'Menos usada: prefere a chave com menos requisições para equilibrar a carga.',
        'health-first': 'Saúde primeiro: prefere a chave com menos falhas e, no empate, menos usada.',
      },
      results: { ok: 'ok', rate: '429 · resfriada', auth: '401 · desativada', 'no-key': 'sem chave', failed: 'retentativas esgotadas' },
      messages: {
        ok: 'Requisição ok via {key} ({used}/{limit} usada)',
        rate: '{key} retornou 429, marcada em resfriamento; tentando a próxima',
        auth: '{key} retornou 401, desativada; tentando a próxima',
        noKey: 'Nenhuma chave ativa no pool; retornando 503', failed: 'Retentativas esgotadas; retornando 503',
      },
      channels: { chA: 'Canal A', chB: 'Canal B' }, historyEmpty: 'Ainda não há histórico.',
    },
  };

  const protocolAdapter = {
    defaults: {
      'zh-TW': { system: '你是一個簡潔的助手。', prompt: '用一句話解釋什麼是 AI 閘道器。' },
      ja: { system: '簡潔なアシスタントです。', prompt: 'AI ゲートウェイを一文で説明して。' },
      ko: { system: '간결한 도우미입니다.', prompt: 'AI 게이트웨이를 한 문장으로 설명해 줘.' },
      es: { system: 'Eres un asistente conciso.', prompt: 'Explica qué es un gateway de IA en una frase.' },
      'pt-BR': { system: 'Você é um assistente conciso.', prompt: 'Explique o que é um gateway de IA em uma frase.' },
    },
    ui: {
      'zh-TW': { eyebrow: '互動示範 · 第 2 章', title: '同一句話，多種協定', systemLabel: '系統提示詞', promptLabel: '使用者問題', hint: '修改上面的內容，右側請求體會即時變化。', streamTitle: '串流回應（SSE）片段', copyLabel: '複製 JSON', copiedLabel: '已複製' },
      ja: { eyebrow: 'インタラクティブデモ · 第 2 章', title: '同じ一文を複数プロトコルで', systemLabel: 'システム指示', promptLabel: 'ユーザーの質問', hint: '上の入力を変えると、右のリクエストボディが即時に更新されます。', streamTitle: 'ストリーミング応答（SSE）の断片', copyLabel: 'JSON をコピー', copiedLabel: 'コピー済み' },
      ko: { eyebrow: '인터랙티브 데모 · 제2장', title: '같은 문장을 여러 프로토콜로', systemLabel: '시스템 지시', promptLabel: '사용자 질문', hint: '위 입력을 바꾸면 오른쪽 요청 본문이 즉시 업데이트됩니다.', streamTitle: '스트리밍 응답(SSE) 조각', copyLabel: 'JSON 복사', copiedLabel: '복사됨' },
      es: { eyebrow: 'Demo interactiva · Capítulo 2', title: 'Una frase, varios protocolos', systemLabel: 'System prompt', promptLabel: 'Pregunta del usuario', hint: 'Edita las entradas y el cuerpo de la petición se actualiza en vivo.', streamTitle: 'Fragmento de streaming (SSE)', copyLabel: 'Copiar JSON', copiedLabel: 'Copiado' },
      'pt-BR': { eyebrow: 'Demo interativa · Capítulo 2', title: 'Uma frase, vários protocolos', systemLabel: 'System prompt', promptLabel: 'Pergunta do usuário', hint: 'Edite as entradas e o corpo da requisição atualiza ao vivo.', streamTitle: 'Trecho de streaming (SSE)', copyLabel: 'Copiar JSON', copiedLabel: 'Copiado' },
    },
    notes: {
      'openai-chat': {
        'zh-TW': ['system 作為一則訊息放在 messages 陣列裡。', 'stream: true 開啟 SSE 串流回傳。', '最大輸出長度欄位是 max_tokens（新版介面也支援 max_completion_tokens）。'],
        ja: ['system は messages 配列内の 1 メッセージとして渡します。', 'stream: true で SSE ストリーミングを有効にします。', '最大出力長は max_tokens（新しい API は max_completion_tokens も対応）。'],
        ko: ['system은 messages 배열 안의 메시지 하나로 넣습니다.', 'stream: true로 SSE 스트리밍을 켭니다.', '최대 출력 길이 필드는 max_tokens입니다(최신 API는 max_completion_tokens도 지원).'],
        es: ['El system prompt va como un mensaje dentro de messages.', 'stream: true activa SSE.', 'El límite de salida es max_tokens (las APIs nuevas también aceptan max_completion_tokens).'],
        'pt-BR': ['O system prompt vai como uma mensagem dentro de messages.', 'stream: true ativa SSE.', 'O limite de saída é max_tokens (APIs novas também aceitam max_completion_tokens).'],
      },
      'openai-responses': {
        'zh-TW': ['系統指令放在頂層 instructions 欄位。', '對話內容用 input，可以是字串或訊息陣列。', '串流事件通常帶 event 名稱，區分文字增量與結束事件。'],
        ja: ['システム指示は最上位の instructions フィールドに置きます。', '会話内容は input へ。文字列でもメッセージ配列でも構いません。', 'ストリーミングイベントは event 名でテキスト増分と完了を区別します。'],
        ko: ['시스템 지시는 최상위 instructions 필드에 둡니다.', '대화 내용은 input에 넣으며 문자열이나 메시지 배열 모두 가능합니다.', '스트리밍 이벤트는 보통 event 이름으로 텍스트 델타와 완료를 구분합니다.'],
        es: ['Las instrucciones de sistema van en el campo superior instructions.', 'El contenido va en input, como string o array de mensajes.', 'Los eventos de streaming suelen llevar nombre event para distinguir deltas y cierre.'],
        'pt-BR': ['As instruções de sistema ficam no campo superior instructions.', 'O conteúdo vai em input, como string ou lista de mensagens.', 'Eventos de streaming geralmente trazem nome event para separar deltas e conclusão.'],
      },
      anthropic: {
        'zh-TW': ['system 是頂層欄位，不要放進 messages 陣列。', 'max_tokens 是必填參數。', '驗證放在 x-api-key 標頭，並帶上 anthropic-version。', '串流事件類型很多：message_start、content_block_delta、message_stop 等。'],
        ja: ['system は最上位フィールドで、messages 配列には入れません。', 'max_tokens は必須です。', '認証は x-api-key ヘッダーと anthropic-version を併用します。', 'ストリーミングには message_start、content_block_delta、message_stop など多くのイベントがあります。'],
        ko: ['system은 최상위 필드이며 messages 배열에 넣지 않습니다.', 'max_tokens는 필수입니다.', '인증은 x-api-key 헤더와 anthropic-version을 함께 보냅니다.', '스트리밍에는 message_start, content_block_delta, message_stop 등 다양한 이벤트가 있습니다.'],
        es: ['system es un campo superior; no lo metas en messages.', 'max_tokens es obligatorio.', 'La auth usa x-api-key junto con anthropic-version.', 'El streaming tiene muchos eventos: message_start, content_block_delta, message_stop, etc.'],
        'pt-BR': ['system é um campo de topo; não coloque em messages.', 'max_tokens é obrigatório.', 'A auth usa x-api-key junto com anthropic-version.', 'O streaming tem muitos eventos: message_start, content_block_delta, message_stop, etc.'],
      },
      gemini: {
        'zh-TW': ['系統提示詞放在 systemInstruction 裡。', '串流由 URL 的 :streamGenerateContent 決定，SSE 需要 alt=sse。', '生成參數放在 generationConfig 中，欄位名是 camelCase。'],
        ja: ['システム指示は systemInstruction に置きます。', 'ストリーミングは URL の :streamGenerateContent で選び、SSE には alt=sse を付けます。', '生成パラメータは generationConfig にあり、フィールドは camelCase です。'],
        ko: ['시스템 지시는 systemInstruction에 둡니다.', '스트리밍은 URL의 :streamGenerateContent로 정하며 SSE에는 alt=sse를 붙입니다.', '생성 파라미터는 generationConfig에 있고 필드명은 camelCase입니다.'],
        es: ['El system prompt vive en systemInstruction.', 'El streaming lo elige :streamGenerateContent en la URL; para SSE añade alt=sse.', 'Los parámetros de generación van en generationConfig y usan camelCase.'],
        'pt-BR': ['O system prompt fica em systemInstruction.', 'O streaming é escolhido por :streamGenerateContent na URL; para SSE adicione alt=sse.', 'Os parâmetros de geração ficam em generationConfig e usam camelCase.'],
      },
    },
  };

  window.DEMO_I18N = { gatewayJourney, keyPool, protocolAdapter };
})();
