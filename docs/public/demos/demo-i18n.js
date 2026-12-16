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
      eyebrow: '互動示範 · 第 9 章預告', title: '號池排程器', strategyLabel: '策略', stRR: '輪詢', stW: '加權隨機', stLU: '最少使用', stH: '健康優先',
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
      eyebrow: 'インタラクティブデモ · 第 9 章予告', title: 'キープールスケジューラー', strategyLabel: '戦略', stRR: 'ラウンドロビン', stW: '重み付きランダム', stLU: '最少使用', stH: '健康優先',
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
      eyebrow: '인터랙티브 데모 · 제9장 예고', title: '키 풀 스케줄러', strategyLabel: '전략', stRR: '라운드 로빈', stW: '가중 랜덤', stLU: '최소 사용', stH: '건강 우선',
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
      eyebrow: 'Demo interactiva · avance del capítulo 9', title: 'Programador de pool de claves', strategyLabel: 'Estrategia', stRR: 'Round robin', stW: 'Aleatorio ponderado', stLU: 'Menos usada', stH: 'Salud primero',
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
      eyebrow: 'Demo interativa · prévia do capítulo 9', title: 'Escalonador de pool de chaves', strategyLabel: 'Estratégia', stRR: 'Round robin', stW: 'Aleatório ponderado', stLU: 'Menos usada', stH: 'Saúde primeiro',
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
