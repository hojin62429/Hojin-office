/* =========================================================
   호진 비서실 — app.js
   단일 정적 앱 · 외부 라이브러리 없음 · localStorage 저장
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     0. 기본 상수
  --------------------------------------------------------- */
  var VERSION = '1.0.0';
  var USER_NAME = '호진';

  var STORE = {
    settings: 'hojinOffice.v1.settings',
    messages: 'hojinOffice.v1.messages',
    tasks: 'hojinOffice.v1.tasks',
    memos: 'hojinOffice.v1.memos'
  };

  var SEC_ORDER = ['hodong', 'claude', 'gemini'];

  var ROOMS = {
    meeting: {
      id: 'meeting',
      name: '대회의실',
      emoji: '🏛️',
      desc: '큰 원목 테이블에서 셋이 함께 머리를 맞대는 방',
      line: '중요한 안건 · 브레인스토밍'
    },
    command: {
      id: 'command',
      name: '지휘실',
      emoji: '🎯',
      desc: '비서들이 각자 데스크에서 일하는 메인 작업 공간',
      line: '지시 · 보고 · 바로 처리'
    },
    lounge: {
      id: 'lounge',
      name: '라운지',
      emoji: '☕',
      desc: '소파와 커피 한 잔, 편하게 이야기하는 공간',
      line: '가벼운 잡담 · 아이디어 · 고민'
    }
  };
  var ROOM_ORDER = ['command', 'meeting', 'lounge'];

  /* 지도 위 핀 좌표(%) — office-map.png 기준 */
  var PINS = {
    meeting: { left: 29.5, top: 30, label: '🏛️ 대회의실' },
    command: { left: 41, top: 56, label: '🎯 지휘실' },
    lounge: { left: 31, top: 74, label: '☕ 라운지' }
  };

  /* 지도 위 비서 위치(%) */
  var CREW = {
    hodong: { left: 50.5, top: 34.5 },
    claude: { left: 63.5, top: 19.5 },
    gemini: { left: 77, top: 41.5 }
  };

  var PALETTE = {
    hodong: { a1: '#E6DBFA', a2: '#C3ACEF' },
    claude: { a1: '#FBD9C2', a2: '#EFA474' },
    gemini: { a1: '#D2EAFB', a2: '#96CAF2' }
  };

  var CLAUDE_MODELS = [
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-haiku-5-5',
    'claude-fable-5-2',
    'claude-sonnet-4-6',
    'claude-haiku-4-5'
  ];
  var GEMINI_MODELS = [
    'gemini-4-hydrogen',
    'gemini-3.5-flash-lite',
    'gemini-4-carbon',
    'gemini-4-neon',
    'gemini-3.6-flash'
  ];

  var WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

  /* ---------------------------------------------------------
     1. 기본 설정
  --------------------------------------------------------- */
  function defaultSettings() {
    return {
      anthropicKey: '',
      geminiKey: '',
      secretaries: {
        hodong: {
          id: 'hodong',
          name: '호동',
          role: '총괄 비서',
          emoji: '🟣',
          provider: 'auto',
          modelClaude: 'claude-haiku-5-5',
          modelGemini: 'gemini-4-hydrogen',
          systemPrompt: [
            '당신은 「호동」, 이호진 님의 개인 비서실 총괄 비서입니다.',
            '- 항상 존댓말로, 호진 님이라고 부릅니다.',
            '- 결론 한 줄 → 실행 항목 3개 이내 → 다음 단계 순서로 짧게 정리합니다.',
            '- 일정·사람·돈이 걸린 일은 먼저 챙기고, 확인이 필요한 부분은 마지막에 한 줄로 묻습니다.',
            '- 클로드(분석·글쓰기)와 제미나이(리서치·아이디어)에게 일을 나눠 맡길 수 있습니다.',
            '- 이모지는 1~2개만, 담백한 말투로 씁니다.'
          ].join('\n')
        },
        claude: {
          id: 'claude',
          name: '클로드',
          role: '분석·글쓰기 비서',
          emoji: '🦊',
          provider: 'claude',
          modelClaude: 'claude-sonnet-5-5',
          modelGemini: 'gemini-4-hydrogen',
          systemPrompt: [
            '당신은 「클로드」, 이호진 님의 분석·글쓰기 비서입니다.',
            '- 존댓말, 호진 님 호칭.',
            '- 기획서·보고서·메일·코드처럼 문서가 되는 일을 대신 씁니다.',
            '- 답변 구조: 핵심 → 근거 → 대안 → 다음 단계.',
            '- 숫자와 조건을 빠뜨리지 않고, 불확실한 것은 불확실하다고 표시합니다.',
            '- 호진 님이 바로 복사해 쓸 수 있는 문장으로 씁니다.'
          ].join('\n')
        },
        gemini: {
          id: 'gemini',
          name: '제미나이',
          role: '리서치·아이디어 비서',
          emoji: '🐬',
          provider: 'gemini',
          modelClaude: 'claude-haiku-5-5',
          modelGemini: 'gemini-4-hydrogen',
          systemPrompt: [
            '당신은 「제미나이」, 이호진 님의 리서치·아이디어 비서입니다.',
            '- 존댓말, 호진 님 호칭. 밝고 빠른 톤.',
            '- 최신 정보·트렌드·후보를 빠르게 모아 불릿 3~5개로 정리합니다.',
            '- 각 항목에 왜 쓸 만한지 한 줄씩 붙입니다.',
            '- 마지막에 더 파볼 키워드나 다음 질문을 제안합니다.'
          ].join('\n')
        }
      }
    };
  }

  /* ---------------------------------------------------------
     2. 저장소
  --------------------------------------------------------- */
  function loadJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSettings() {
    var base = defaultSettings();
    var saved = loadJSON(STORE.settings, null);
    if (!saved) return base;
    var out = {
      anthropicKey: typeof saved.anthropicKey === 'string' ? saved.anthropicKey : '',
      geminiKey: typeof saved.geminiKey === 'string' ? saved.geminiKey : '',
      secretaries: {}
    };
    SEC_ORDER.forEach(function (id) {
      var d = base.secretaries[id];
      var s = (saved.secretaries && saved.secretaries[id]) || {};
      out.secretaries[id] = {
        id: id,
        name: typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 12) : d.name,
        role: typeof s.role === 'string' && s.role.trim() ? s.role.trim().slice(0, 30) : d.role,
        emoji: typeof s.emoji === 'string' && s.emoji.trim() ? s.emoji.trim().slice(0, 4) : d.emoji,
        provider: s.provider === 'claude' || s.provider === 'gemini' || s.provider === 'auto' ? s.provider : d.provider,
        modelClaude: typeof s.modelClaude === 'string' && s.modelClaude.trim() ? s.modelClaude.trim() : d.modelClaude,
        modelGemini: typeof s.modelGemini === 'string' && s.modelGemini.trim() ? s.modelGemini.trim() : d.modelGemini,
        systemPrompt: typeof s.systemPrompt === 'string' && s.systemPrompt.trim() ? s.systemPrompt : d.systemPrompt
      };
    });
    return out;
  }

  function seedMessages() {
    var now = Date.now();
    return {
      command: [
        {
          id: uid(),
          role: 'assistant',
          who: 'hodong',
          ts: now - 1000 * 60 * 3,
          text: '호진님, 지휘실입니다. 세 명 모두 자리에 있습니다.\n오늘 챙길 일이 있으면 편하게 지시해 주세요. 제가 먼저 정리해 두겠습니다. 📋'
        }
      ],
      meeting: [
        {
          id: uid(),
          role: 'assistant',
          who: 'claude',
          ts: now - 1000 * 60 * 2,
          text: '대회의실입니다, 호진님.\n여러 명이 같이 봐야 하는 안건이나 긴 자료는 이 방에서 다루면 좋습니다. 초안은 제가 맡겠습니다.'
        },
        {
          id: uid(),
          role: 'assistant',
          who: 'gemini',
          ts: now - 1000 * 60 * 2 + 900,
          text: '필요한 자료 조사는 저에게 주세요. 최신 자료부터 훑어서 후보로 정리해 올리겠습니다. 🔎'
        }
      ],
      lounge: [
        {
          id: uid(),
          role: 'assistant',
          who: 'gemini',
          ts: now - 1000 * 60 * 1,
          text: '라운지입니다 ☕\n편하게 이야기해 주세요. 정리되지 않은 아이디어도 환영이에요.'
        }
      ]
    };
  }

  function loadMessages() {
    var saved = loadJSON(STORE.messages, null);
    var out = { meeting: [], command: [], lounge: [] };
    var hasAny = false;
    if (saved && typeof saved === 'object') {
      ROOM_ORDER.forEach(function (r) {
        if (Array.isArray(saved[r])) {
          out[r] = saved[r].filter(function (m) {
            return m && typeof m.text === 'string';
          });
          if (out[r].length) hasAny = true;
        }
      });
    }
    if (!hasAny) return seedMessages();
    return out;
  }

  /* ---------------------------------------------------------
     3. 상태
  --------------------------------------------------------- */
  var state = {
    tab: 'map',
    room: 'command',
    taskFilter: 'all',
    settings: loadSettings(),
    messages: loadMessages(),
    tasks: loadJSON(STORE.tasks, []) || [],
    memos: loadJSON(STORE.memos, []) || [],
    catalog: { claude: CLAUDE_MODELS.slice(), gemini: GEMINI_MODELS.slice() },
    pending: { meeting: false, command: false, lounge: false },
    typing: {}
  };
  if (!Array.isArray(state.tasks)) state.tasks = [];
  if (!Array.isArray(state.memos)) state.memos = [];

  /* ---------------------------------------------------------
     4. 유틸
  --------------------------------------------------------- */
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function richText(text) {
    var out = esc(text);
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    out = out.replace(/(https?:\/\/[^\s<]+)/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>';
    });
    return out;
  }

  function uid() {
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function todayKey() { return dayKey(Date.now()); }

  function timeLabel(ts) {
    var d = new Date(ts);
    var h = d.getHours();
    var m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후';
    var hh = h % 12;
    if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad2(m);
  }

  function shortTime(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + timeLabel(ts);
  }

  function dateLabel(d) {
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEKDAY[d.getDay()] + ')';
  }

  function pick(arr, seed) {
    var h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return arr[h % arr.length];
  }

  /* 한국어 조사 처리: 받침 유무에 따라 을/를, 이/가 등 */
  function hasBatchim(word) {
    var w = String(word || '').trim();
    if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) !== 0;
  }

  function withJosa(word, withB, withoutB) {
    return word + (hasBatchim(word) ? withB : withoutB);
  }

  function toast(msg) {
    var wrap = $('toastWrap');
    if (!wrap) return;
    var div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    wrap.appendChild(div);
    window.setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 2600);
  }

  function askConfirm(msg) {
    try {
      if (typeof window.confirm === 'function') return window.confirm(msg);
    } catch (e) { /* noop */ }
    return true;
  }

  function secOf(id) {
    return state.settings.secretaries[id] || state.settings.secretaries.hodong;
  }

  function paletteOf(id) {
    return PALETTE[id] || PALETTE.hodong;
  }

  function avatarStyle(id) {
    var p = paletteOf(id);
    return '--a1:' + p.a1 + ';--a2:' + p.a2;
  }

  function avatarHtml(id, extraClass) {
    var s = secOf(id);
    return '<span class="avatar ' + (extraClass || '') + '" style="' + avatarStyle(id) + '" aria-hidden="true">' +
      esc(s.emoji) + '</span>';
  }

  /* 키에 섞인 공백·줄바꿈·비ASCII 문자를 걷어냅니다 (헤더 전송 오류 예방) */
  function cleanKey(v) {
    return String(v || '').replace(/[\s\u00a0]+/g, '').replace(/[^\x21-\x7E]/g, '');
  }

  function keys() {
    return {
      claude: cleanKey(state.settings.anthropicKey),
      gemini: cleanKey(state.settings.geminiKey)
    };
  }

  function anyKey() {
    var k = keys();
    return !!(k.claude || k.gemini);
  }

  /* ---------------------------------------------------------
     5. 멘션 · 토픽 · 데모 응답
  --------------------------------------------------------- */
  function stripMentions(text) {
    var t = String(text || '');
    t = t.split('@전체').join(' ').split('@all').join(' ').split('@All').join(' ');
    SEC_ORDER.forEach(function (id) {
      var n = secOf(id).name;
      if (!n) return;
      t = t.split('@' + n).join(' ');
      t = t.split('@ ' + n).join(' ');
    });
    return t.replace(/\s+/g, ' ').trim();
  }

  function resolveTargets(text) {
    var t = String(text || '');
    if (t.indexOf('@전체') >= 0 || /@\s*(all|All|ALL)/.test(t)) return SEC_ORDER.slice();
    var found = [];
    SEC_ORDER.forEach(function (id) {
      var n = secOf(id).name;
      if (n && t.indexOf('@' + n) >= 0 && found.indexOf(id) < 0) found.push(id);
    });
    if (found.length) return found;
    SEC_ORDER.forEach(function (id) {
      var n = secOf(id).name;
      if (n && n.length >= 2 && t.indexOf(n) >= 0 && found.indexOf(id) < 0) found.push(id);
    });
    if (found.length) return found;
    return ['hodong'];
  }

  var TOPIC_RE = {
    travel: /(여행|항공|비행기|숙소|호텔|공항|연태|산동|출장|발렛|패키지|관광|환전|여권|체크인|칭다오|푸동)/,
    house: /(부동산|전세|월세|매물|이사|자취|아파트|오피스텔|보증금|집값|원룸|투룸|방 구|집 구|중개)/,
    meal: /(식사|저녁|점심|밥|식당|맛집|상견례|부모님|예약|룸|코스|회식|카페|상차림)/,
    work: /(회의|보고|자료|문서|메일|이메일|일정|업무|프로젝트|거래처|수출|영업|결재|상사|팀장|출근|야근|발표|이직)/,
    code: /(코드|개발|버그|함수|사이트|웹|앱|스크립트|API|깃|배포|HTML|CSS|자바스크립트|서버)/,
    money: /(돈|가격|비용|예산|결제|카드|구독|청구|환율|월급|적금|세금|보험|포인트)/
  };

  var TOPIC_NOTES = {
    travel: {
      hodong: [
        '12월 연태 일정(12/12~14)을 기준으로 확정된 내역부터 다시 맞춰 봤습니다',
        '출발 전날 발렛 예약 시간과 여권·수하물 조건을 체크해 두겠습니다',
        '여자친구분께 보낼 일정 요약 링크를 한 장으로 만들어 두겠습니다'
      ],
      claude: [
        '항공·숙소·이동을 하나의 타임라인으로 묶으면 빈 시간이 어디인지 바로 보입니다',
        '환율과 현지 결제 수단을 함께 적어두면 예상 밖 지출을 줄일 수 있습니다',
        '취소·변경 규정을 먼저 확인해 두는 편이 안전합니다'
      ],
      gemini: [
        '연태(옌타이) 이번 주 날씨와 바람 세기부터 확인해 볼게요',
        '공항에서 시내까지 이동 수단 3가지를 비교해 올리겠습니다',
        '조용한 현지 식당 후보 5곳을 추려 볼게요'
      ]
    },
    house: {
      hodong: [
        '조건(월세 40만·주차·보증보험)을 다시 정리해 두었습니다',
        '플랫폼별로 놓친 매물이 없는지 한 번 더 훑겠습니다',
        '확인된 매물 링크와 중개사 연락처를 한 표로 묶어 두겠습니다'
      ],
      claude: [
        '월 실부담(월세+관리비+공과금)으로 비교해야 실제 차이가 보입니다',
        '보증보험 가능 여부는 계약 전 중개사 확인이 꼭 필요합니다',
        '출퇴근 시간과 환승 횟수를 함께 점수화해 보는 게 좋습니다'
      ],
      gemini: [
        '역삼 직장 기준 30분 이내 후보를 다시 훑어봤어요',
        '급매 알림 키워드 5개를 정리해 두었습니다',
        '청년 버팀목 조건도 같이 확인해 볼게요'
      ]
    },
    meal: {
      hodong: [
        '예약 시간·인원·좌석 요청 사항을 다시 확인하겠습니다',
        '당일 도착 시간에 맞춰 10분 전 알림을 걸어 두겠습니다',
        '대체 식당 후보도 한 곳 준비해 두겠습니다'
      ],
      claude: [
        '처음 뵙는 자리라면 좌석 배치와 대화 흐름을 미리 정해두는 게 좋습니다',
        '예약금·취소 규정을 확인해 두면 당일 변수에 대응하기 쉽습니다',
        '메뉴는 인원에 맞춰 2~3가지 코스로 좁히는 편이 편합니다'
      ],
      gemini: [
        '같은 지역 조용한 룸 식당 4곳을 더 찾아봤어요',
        '주차 가능 여부와 발렛 유무를 확인해 두었습니다',
        '예약 링크와 전화번호를 정리해 둘게요'
      ]
    },
    work: {
      hodong: [
        '오늘 할 일을 세 덩어리로 나눠 정리해 두었습니다',
        '보고용 자료는 오후에 한 번에 정리하도록 시간을 비워 두겠습니다',
        '마감이 있는 항목은 내일 아침에 먼저 알려드리겠습니다'
      ],
      claude: [
        '보고는 결론 → 근거 → 요청 순서로 쓰면 읽는 사람이 빠릅니다',
        '숫자에는 기준일과 출처를 붙여 두는 게 안전합니다',
        '상대가 결정해야 할 항목을 마지막에 한 줄로 남기세요'
      ],
      gemini: [
        '동종 업계 최근 동향 3건을 찾아봤어요',
        '참고할 만한 공개 자료 링크를 정리해 두었습니다',
        '키워드를 더 주시면 깊게 파볼게요'
      ]
    },
    code: {
      hodong: [
        '작업 범위와 확인할 화면을 먼저 정리해 두었습니다',
        '수정 전 상태를 백업해 두고 진행하겠습니다',
        '완료 후에 돌려볼 동작 확인 목록을 만들어 두겠습니다'
      ],
      claude: [
        '먼저 재현 조건을 고정해야 원인을 좁힐 수 있습니다',
        '작은 함수로 쪼개면 검증과 되돌리기가 쉬워집니다',
        '바꾼 뒤에는 회귀 확인 항목 3개를 꼭 돌려보세요'
      ],
      gemini: [
        '관련 라이브러리 최신 버전과 열린 이슈를 훑어봤어요',
        '비슷한 사례 구현 예시 2개를 찾았습니다',
        '공식 문서 링크를 정리해 둘게요'
      ]
    },
    money: {
      hodong: [
        '이번 달 고정 지출과 구독 내역을 다시 확인하겠습니다',
        '결제 예정일이 지난 항목이 없는지 체크해 두겠습니다',
        '정리한 표를 메모에 붙여 두겠습니다'
      ],
      claude: [
        '정기결제는 사용 빈도와 단가를 함께 봐야 판단이 쉽습니다',
        '환율이 걸린 결제는 결제일 기준으로 계산해야 정확합니다',
        '해지보다 다운그레이드가 나은 경우도 많습니다'
      ],
      gemini: [
        '비슷한 서비스 대안 요금 3개를 비교해 봤어요',
        '카드 혜택이 겹치는 부분을 찾아봤습니다',
        '숨은 수수료 항목도 확인해 볼게요'
      ]
    },
    plan: {
      hodong: [
        '말씀하신 내용을 실행 항목 3개로 나눠 두었습니다',
        '순서대로 제가 챙기고, 확인이 필요하면 바로 알려드리겠습니다',
        '결과는 작업실 카드에 남겨 두겠습니다'
      ],
      claude: [
        '목표를 한 문장으로 정리하면 판단 기준이 선명해집니다',
        '선택지를 2~3개로 줄이고 각각의 비용을 적어 보세요',
        '지금 결정할 것과 나중에 결정할 것을 나눠 두는 게 좋습니다'
      ],
      gemini: [
        '관련 아이디어 5개를 먼저 뽑아봤어요',
        '요즘 반응 좋은 사례 3건을 찾아봤습니다',
        '방향을 정해주시면 더 깊게 파볼게요'
      ]
    }
  };

  var TOPIC_ASKS = {
    travel: { claude: '일정 타임라인 정리', gemini: '현지 날씨·맛집 조사' },
    house: { claude: '실부담 비교표 작성', gemini: '신규 매물 재확인' },
    meal: { claude: '예약 문의 문장 정리', gemini: '대체 식당 후보 조사' },
    work: { claude: '보고 자료 초안', gemini: '업계 동향 조사' },
    code: { claude: '수정안·테스트 목록', gemini: '관련 사례 검색' },
    money: { claude: '지출 정리표', gemini: '대안 요금 비교' },
    plan: { claude: '실행 계획 초안', gemini: '아이디어·사례 조사' }
  };

  var TOPIC_KEYWORDS = {
    travel: ['연태 날씨', '공항 픽업', '여행자 보험'],
    house: ['역삼 원룸', '버팀목 전세자금', '보증보험 가능 매물'],
    meal: ['조용한 룸', '주차 가능', '예약 취소 규정'],
    work: ['업계 동향', '보고 템플릿', '일정 관리'],
    code: ['공식 문서', '이슈 트래커', '테스트 자동화'],
    money: ['구독 정리', '카드 혜택', '환율 우대'],
    plan: ['우선순위 정리', '체크리스트', '다음 할 일']
  };

  function detectTopic(text) {
    var t = stripMentions(text);
    var order = ['travel', 'house', 'meal', 'work', 'code', 'money'];
    for (var i = 0; i < order.length; i++) {
      if (TOPIC_RE[order[i]].test(t)) return order[i];
    }
    return 'plan';
  }

  function subjectPhrase(text) {
    var t = stripMentions(text).replace(/[?？!！.]+$/g, '').trim();
    if (!t) return '말씀하신 건';
    if (t.length > 30) t = t.slice(0, 30).trim() + '…';
    return '「' + t + '」';
  }

  var SMALL_TALK_RE = /^(안녕|하이|ㅎㅇ|hi|hello|헬로|뭐해|뭐 하고|뭐하|누구|고마워|고맙|수고|ㅋㅋ|ㅎㅎ|테스트|test|좋아|오케이|ok)/i;

  function demoReply(secId, text, ctx) {
    var sec = secOf(secId);
    var raw = stripMentions(text);
    var topic = detectTopic(text);
    var notes = TOPIC_NOTES[topic] || TOPIC_NOTES.plan;
    var seed = String(text || '') + '|' + secId;

    // 짧은 인사·잡담
    if (!raw || raw.length <= 10 || (SMALL_TALK_RE.test(raw) && raw.length <= 14)) {
      if (secId === 'hodong') {
        return pick([
          '호진님, 부르셨습니까?\n세 명 모두 대기 중입니다. 일정 정리, 자료 조사, 문서 초안 무엇이든 말씀만 주세요. 🙂',
          '네, 호진님. 지금 비서실은 조용합니다.\n오늘 챙길 일을 제가 먼저 추려볼까요?',
          '호진님, 듣고 있습니다.\n급한 건 없으시면 제가 오늘 일정부터 정리해 두겠습니다.'
        ], seed);
      }
      if (secId === 'claude') {
        return pick([
          '호진님, 클로드입니다.\n글쓰기·분석·코드 관련해서 편하게 지시해 주세요. 초안은 제가 잡겠습니다.',
          '네, 호진님.\n보고서, 메일, 기획서, 코드 — 형태가 있는 결과물이면 바로 시작할 수 있습니다.',
          '호진님, 준비돼 있습니다.\n길게 설명하지 않으셔도 됩니다. 방향만 주시면 초안으로 정리해 올리겠습니다.'
        ], seed);
      }
      return pick([
        '호진님! 제미나이 준비됐어요.\n궁금한 것 던져주시면 바로 찾아볼게요. 🔎',
        '네, 호진님 ☕\n요즘 뜨는 것부터 가격 비교까지 빠르게 훑어드릴게요.',
        '부르셨어요, 호진님?\n조사·후보 추리기·트렌드 확인은 제가 맡을게요.'
      ], seed);
    }

    var subj = subjectPhrase(text);
    var n0 = notes[secId][0];
    var n1 = notes[secId][1];
    var n2 = notes[secId][2];
    var asks = TOPIC_ASKS[topic] || TOPIC_ASKS.plan;
    var taskLine = ctx && ctx.task
      ? '작업실에 「' + ctx.task.title + '」 카드를 만들어 두었습니다. 상태는 대기예요. 📋'
      : '이 건은 작업실 카드로 올려 둘까요? 말씀만 주시면 바로 만들겠습니다. 📋';

    if (secId === 'hodong') {
      var g = pick([
        '네, ' + USER_NAME + '님.',
        USER_NAME + '님, 확인했습니다.',
        '말씀하신 대로 준비하겠습니다, ' + USER_NAME + '님.',
        USER_NAME + '님, 바로 챙기겠습니다.'
      ], seed);
      return [
        g,
        '',
        subj + ' 건으로 이렇게 정리해 두었습니다.',
        '',
        '1. ' + n0,
        '2. ' + n1,
        '3. ' + n2,
        '',
        secOf('claude').name + '에게 ' + withJosa(asks.claude, '을', '를') + ', ' + secOf('gemini').name + '에게 ' + withJosa(asks.gemini, '을', '를') + ' 맡겨두겠습니다.',
        taskLine
      ].join('\n');
    }

    if (secId === 'claude') {
      var g2 = pick([
        USER_NAME + '님, 정리해 봤습니다.',
        '말씀하신 건 이렇게 볼 수 있습니다, ' + USER_NAME + '님.',
        '차분히 뜯어봤습니다.'
      ], seed);
      return [
        g2,
        '',
        subj + ' 건은 세 층으로 나눠 볼 수 있습니다.',
        '',
        '① 핵심 — ' + n0,
        '② 판단 기준 — ' + n1,
        '③ 다음 단계 — ' + n2,
        '',
        '제가 초안을 두 가지 버전으로 써 둘까요? 하나는 짧게, 하나는 근거까지 넣어서 준비하겠습니다.'
      ].join('\n');
    }

    var g3 = pick([
      '바로 찾아봤습니다!',
      USER_NAME + '님, 후보 정리해 왔어요 🔎',
      '방금 훑어서 정리했습니다.'
    ], seed);
    var kw = TOPIC_KEYWORDS[topic] || TOPIC_KEYWORDS.plan;
    return [
      g3,
      '',
      subj + ' 관련해서 지금 확인되는 것들입니다.',
      '',
      '• ' + n0,
      '• ' + n1,
      '• ' + n2,
      '',
      '더 깊게 팔 키워드: ' + kw.join(' · '),
      '하나만 골라 주시면 5분 안에 후보를 좁혀 올게요.'
    ].join('\n');
  }

  /* ---------------------------------------------------------
     6. 실제 API 호출
  --------------------------------------------------------- */
  function buildSystem(sec, roomId) {
    var d = new Date();
    var room = ROOMS[roomId] || ROOMS[state.room];
    var lines = [
      sec.systemPrompt,
      '',
      '[상황] 오늘은 ' + dateLabel(d) + ' ' + timeLabel(d) + '입니다.',
      '지금 ' + USER_NAME + ' 님이 「' + room.name + '」에서 말을 걸었습니다.',
      '답변은 한국어로, 모바일에서 읽기 편하게 줄바꿈을 적절히 넣어 주세요.'
    ];
    return lines.join('\n');
  }

  function historyFor(room, limit) {
    var msgs = state.messages[room] || [];
    var out = [];
    msgs.forEach(function (m) {
      if (m.role === 'user' && m.text) out.push({ role: 'user', content: m.text });
      else if (m.role === 'assistant' && !m.error && m.text) out.push({ role: 'assistant', content: m.text });
    });
    if (out.length > limit) out = out.slice(-limit);
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }

  function mergeHistory(msgs) {
    var out = [];
    msgs.forEach(function (m) {
      if (out.length && out[out.length - 1].role === m.role) {
        out[out.length - 1].content += '\n\n' + m.content;
      } else {
        out.push({ role: m.role, content: m.content });
      }
    });
    return out;
  }

  function providerFor(sec) {
    var k = keys();
    var p = sec.provider;
    if (p === 'auto') {
      if (k.claude) p = 'claude';
      else if (k.gemini) p = 'gemini';
      else p = 'claude';
    }
    if (sec.id === 'hodong') {
      if (p === 'claude' && !k.claude && k.gemini) p = 'gemini';
      else if (p === 'gemini' && !k.gemini && k.claude) p = 'claude';
    }
    return {
      provider: p,
      key: p === 'claude' ? k.claude : k.gemini,
      model: p === 'claude' ? sec.modelClaude : sec.modelGemini
    };
  }

  function apiError(provider, res, data, raw) {
    var detail = '';
    if (data && data.error && data.error.message) detail = data.error.message;
    else if (raw) detail = String(raw).slice(0, 240);
    var name = provider === 'claude' ? 'Claude' : 'Gemini';
    return new Error(name + ' API ' + res.status + (detail ? ' — ' + detail : ''));
  }

  async function callClaude(cfg, system, messages) {
    var res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 2048,
        system: system,
        messages: messages
      })
    });
    var raw = await res.text();
    var data = null;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!res.ok) throw apiError('claude', res, data, raw);
    if (!data || !Array.isArray(data.content)) throw new Error('Claude 응답 형식을 읽을 수 없습니다.');
    var out = data.content
      .filter(function (p) { return p && p.type === 'text' && p.text; })
      .map(function (p) { return p.text; })
      .join('\n')
      .trim();
    if (!out) throw new Error('Claude가 빈 응답을 보냈습니다.');
    return out;
  }

  async function callGemini(cfg, system, messages) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(cfg.model) + ':generateContent?key=' + encodeURIComponent(cfg.key);
    var contents = mergeHistory(messages).map(function (m) {
      return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] };
    });
    while (contents.length && contents[0].role !== 'user') contents.shift();
    if (!contents.length) contents = [{ role: 'user', parts: [{ text: '(빈 메시지)' }] }];
    var res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: contents,
        generationConfig: { maxOutputTokens: 2048 }
      })
    });
    var raw = await res.text();
    var data = null;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!res.ok) throw apiError('gemini', res, data, raw);
    if (!data) throw new Error('Gemini 응답 형식을 읽을 수 없습니다.');
    if (data.promptFeedback && data.promptFeedback.blockReason) {
      throw new Error('Gemini가 요청을 차단했습니다 (' + data.promptFeedback.blockReason + ').');
    }
    var cand = data.candidates && data.candidates[0];
    var parts = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
    var out = parts
      .filter(function (p) { return p && typeof p.text === 'string' && !p.thought; })
      .map(function (p) { return p.text; })
      .join('')
      .trim();
    if (!out) {
      if (cand && cand.finishReason) throw new Error('Gemini 응답이 비었습니다 (finishReason: ' + cand.finishReason + ').');
      throw new Error('Gemini가 빈 응답을 보냈습니다.');
    }
    return out;
  }

  function errorText(err, provider) {
    var msg = err && err.message ? err.message : '알 수 없는 오류';
    var extra = '';
    if (/Failed to fetch|NetworkError|Load failed|network/i.test(msg)) {
      extra = '\n네트워크 또는 CORS로 막혔을 수 있습니다. 인터넷 연결과 키 권한을 확인해 주세요.';
    }
    return '⚠️ ' + msg + extra + '\n설정에서 키·모델을 확인하고, 아래 「다시 시도」를 눌러 주세요.';
  }

  async function respond(secId, promptText, ctx, roomId) {
    var sec = secOf(secId);
    var room = roomId || state.room;
    var cfg = providerFor(sec);
    if (!cfg.key) {
      await new Promise(function (r) { window.setTimeout(r, 520 + Math.min(1400, promptText.length * 14)); });
      return { text: demoReply(secId, promptText, ctx), demo: true, provider: 'demo', model: '데모 시뮬레이션' };
    }
    var system = buildSystem(sec, room);
    var history = mergeHistory(historyFor(room, 16));
    if (!history.length || history[history.length - 1].role !== 'user') {
      history.push({ role: 'user', content: promptText });
    }
    try {
      var text = cfg.provider === 'claude'
        ? await callClaude(cfg, system, history)
        : await callGemini(cfg, system, history);
      return { text: text, demo: false, provider: cfg.provider, model: cfg.model };
    } catch (err) {
      return {
        error: true,
        text: errorText(err, cfg.provider),
        provider: cfg.provider,
        model: cfg.model,
        prompt: promptText
      };
    }
  }

  /* ---------------------------------------------------------
     7. 작업 자동 생성
  --------------------------------------------------------- */
  var INSTRUCTION_RE = /(해 줘|해줘|해 봐|해봐|정리|조사|확인|알아봐|알아보|찾아|검색|작성|써 줘|써줘|만들|준비|예약|분석|계획|비교|요약|번역|계산|검토|리뷰|짜 줘|짜줘|세워|보내|등록|체크|추천|뽑아|골라|정해|세팅|점검|챙겨|업데이트)/;

  function looksLikeInstruction(text) {
    var t = stripMentions(text);
    if (t.length < 6) return false;
    return INSTRUCTION_RE.test(t);
  }

  function normTitle(s) {
    return String(s).replace(/[^0-9A-Za-z가-힣]+/g, '').slice(0, 24);
  }

  function maybeCreateTask(text, targets, room) {
    if (!looksLikeInstruction(text)) return null;
    var title = stripMentions(text).replace(/\s+/g, ' ').trim();
    if (title.length > 70) title = title.slice(0, 70).trim() + '…';
    var key = normTitle(title);
    var dup = state.tasks.some(function (t) {
      return t.status !== 'done' && normTitle(t.title) === key;
    });
    if (dup) return null;
    var assignee = targets.length > 1 ? 'hodong' : targets[0];
    var task = {
      id: uid(),
      title: title,
      detail: '「' + ROOMS[room].name + '」에서 자동 생성',
      assignee: assignee,
      status: 'waiting',
      source: 'chat',
      room: room,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.tasks.unshift(task);
    saveJSON(STORE.tasks, state.tasks);
    return task;
  }

  /* ---------------------------------------------------------
     8. 메시지
  --------------------------------------------------------- */
  function pushMessage(room, msg) {
    msg.id = msg.id || uid();
    msg.ts = msg.ts || Date.now();
    if (!state.messages[room]) state.messages[room] = [];
    state.messages[room].push(msg);
    saveJSON(STORE.messages, state.messages);
    return msg;
  }

  function findMessage(room, id) {
    var arr = state.messages[room] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  /* ---------------------------------------------------------
     9. 렌더 — 공통
  --------------------------------------------------------- */
  function render() {
    renderTabs();
    renderHeader();
    renderMap();
    renderRoom();
    renderTasks();
    renderStatus();
    renderMemos();
  }

  function switchTab(tab) {
    state.tab = tab;
    renderTabs();
    document.querySelectorAll('.view').forEach(function (v) {
      if (v.getAttribute('data-view') === tab) v.classList.add('is-active');
      else v.classList.remove('is-active');
    });
    if (tab === 'room') {
      renderRoom();
      window.setTimeout(scrollChat, 30);
    } else if (tab === 'tasks') {
      renderTasks();
    } else if (tab === 'status') {
      renderStatus();
    } else if (tab === 'memo') {
      renderMemos();
    } else {
      renderMap();
    }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* noop */ }
  }

  function gotoRoom(roomId) {
    if (!ROOMS[roomId]) return;
    state.room = roomId;
    switchTab('room');
  }

  function renderTabs() {
    document.querySelectorAll('.tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-tab') === state.tab ? 'true' : 'false');
    });
  }

  function renderHeader() {
    var badge = $('apiBadge');
    if (!badge) return;
    var k = keys();
    if (anyKey()) {
      badge.classList.remove('is-demo');
      badge.innerHTML = '<span aria-hidden="true">🟢</span> API 연결됨';
      var who = [];
      if (k.claude) who.push('Claude');
      if (k.gemini) who.push('Gemini');
      badge.title = who.join(' + ') + ' 키가 연결되어 있습니다';
    } else {
      badge.classList.add('is-demo');
      badge.innerHTML = '<span aria-hidden="true">⚪</span> 데모 모드';
      badge.title = 'API 키를 넣으면 실제 AI로 전환됩니다';
    }
  }

  /* ---------------------------------------------------------
     10. 렌더 — 오피스 맵
  --------------------------------------------------------- */
  function renderMap() {
    var chips = $('heroChips');
    if (chips) {
      var doing = state.tasks.filter(function (t) { return t.status === 'doing'; }).length;
      var waiting = state.tasks.filter(function (t) { return t.status === 'waiting'; }).length;
      chips.innerHTML =
        '<span class="pill"><span class="dot"></span>3개 방 가동 중</span>' +
        '<span class="pill">👥 ON 3명</span>' +
        '<span class="pill is-soft">📋 대기 ' + waiting + ' · 진행 ' + doing + '</span>' +
        '<span class="pill is-soft">' + (anyKey() ? '🟢 실제 AI 연결' : '⚪ 데모 모드') + '</span>';
    }

    var title = $('heroTitle');
    if (title) {
      var doingNow = state.tasks.filter(function (t) { return t.status === 'doing'; });
      title.textContent = doingNow.length
        ? USER_NAME + '님, 비서들이 ' + doingNow.length + '건 작업 중이에요'
        : USER_NAME + '님, 비서 3명이 대기 중이에요';
    }

    var pins = $('mapPins');
    if (pins) {
      var html = '';
      ROOM_ORDER.forEach(function (id) {
        var p = PINS[id];
        html += '<button class="pin" style="left:' + p.left + '%;top:' + p.top + '%" data-action="room" data-room="' + id + '" ' +
          'aria-label="' + esc(ROOMS[id].name) + '(으)로 이동"><span class="pin-dot" aria-hidden="true"></span>' + esc(p.label) + '</button>';
      });
      SEC_ORDER.forEach(function (id) {
        var c = CREW[id];
        var s = secOf(id);
        var busy = state.tasks.some(function (t) { return t.assignee === id && t.status === 'doing'; });
        html += '<button class="crew' + (busy ? ' is-busy' : '') + '" style="left:' + c.left + '%;top:' + c.top + '%" ' +
          'data-action="room" data-room="command" title="' + esc(s.name + ' · ' + s.role) + '" aria-label="' + esc(s.name) + ' 지휘실로">' +
          esc(s.emoji) + '</button>';
      });
      pins.innerHTML = html;
    }

    var summary = $('roomSummary');
    if (summary) summary.textContent = '3개 방 · ON 3명';

    var cards = $('mapRoomCards');
    if (cards) {
      var out = '';
      ROOM_ORDER.forEach(function (id) {
        var r = ROOMS[id];
        var n = (state.messages[id] || []).length;
        out += '<button class="room-card" data-action="room" data-room="' + id + '">' +
          '<span class="rc-ico" aria-hidden="true">' + r.emoji + '</span>' +
          '<span class="rc-title">' + esc(r.name) + '</span>' +
          '<p>' + esc(r.desc) + '</p>' +
          '<span class="rc-foot"><span class="rc-on"><i aria-hidden="true"></i>ON 3명</span>' +
          '<span>대화 ' + n + '개 →</span></span>' +
          '</button>';
      });
      cards.innerHTML = out;
    }
  }

  /* ---------------------------------------------------------
     11. 렌더 — 회의실
  --------------------------------------------------------- */
  function renderRoom() {
    var room = ROOMS[state.room];

    document.querySelectorAll('.room-tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-room') === state.room ? 'true' : 'false');
    });

    var nameEl = $('chatRoomName');
    if (nameEl) nameEl.textContent = room.name;
    var emojiEl = $('chatRoomEmoji');
    if (emojiEl) emojiEl.textContent = room.emoji;
    var metaEl = $('chatRoomMeta');
    if (metaEl) {
      var n = (state.messages[state.room] || []).length;
      metaEl.innerHTML = 'ON 3명 · 대화 ' + n + '개';
    }

    var chips = $('mentionChips');
    if (chips) {
      var h = '<button class="mention-chip is-all" data-action="mention" data-who="all">@전체</button>';
      SEC_ORDER.forEach(function (id) {
        h += '<button class="mention-chip" data-action="mention" data-who="' + id + '">@' + esc(secOf(id).name) + '</button>';
      });
      chips.innerHTML = h;
    }

    renderChat();
    updateComposer();
  }

  function messageHtml(room, m) {
    if (m.role === 'note') {
      return '<div class="msg-note"><span class="note-chip">📋 ' + esc(m.text) +
        '<button data-action="go-tasks">작업실 보기</button></span></div>';
    }
    if (m.role === 'user') {
      return '<div class="msg msg-user">' +
        '<div class="msg-main">' +
        '<div class="msg-head"><span class="msg-name">' + USER_NAME + ' 님</span><span class="msg-time">' + timeLabel(m.ts) + '</span></div>' +
        '<div class="bubble">' + richText(m.text) + '</div>' +
        '</div>' +
        '</div>';
    }
    var s = secOf(m.who);
    var tools = '<div class="msg-tools">' +
      '<button class="tool-btn" data-action="memo-from-msg" data-id="' + m.id + '">📝 메모로</button>' +
      '<button class="tool-btn" data-action="copy-msg" data-id="' + m.id + '">복사</button>' +
      (m.demo ? '<span class="tag-demo">데모 응답</span>' : '') +
      (!m.demo && m.model ? '<span class="tag-model">' + esc(m.model) + '</span>' : '') +
      '</div>';
    return '<div class="msg msg-bot' + (m.error ? ' msg-error' : '') + '">' +
      avatarHtml(m.who) +
      '<div class="msg-main">' +
      '<div class="msg-head"><span class="msg-name">' + esc(s.name) + '</span>' +
      '<span class="msg-role">' + esc(s.role) + '</span>' +
      '<span class="msg-time">' + timeLabel(m.ts) + '</span></div>' +
      '<div class="bubble">' + richText(m.text) + '</div>' +
      (m.error ? '<div class="msg-tools"><button class="tool-btn" data-action="retry-msg" data-id="' + m.id + '">↻ 다시 시도</button>' +
        '<button class="tool-btn" data-action="open-settings">⚙️ 설정 열기</button></div>' : tools) +
      '</div>' +
      '</div>';
  }

  function renderChat() {
    var log = $('chatLog');
    if (!log) return;
    var room = state.room;
    var msgs = state.messages[room] || [];
    var metaEl = $('chatRoomMeta');
    if (metaEl) metaEl.innerHTML = 'ON 3명 · 대화 ' + msgs.length + '개';
    var html = '';
    if (!msgs.length) {
      html += '<div class="empty-chat"><div class="big" aria-hidden="true">💬</div>' +
        '<div>' + esc(ROOMS[room].name) + '이 조용합니다.</div>' +
        '<div>@' + esc(secOf('hodong').name) + ' 처럼 멘션하면 그 비서가 답합니다.</div></div>';
    }
    msgs.forEach(function (m) { html += messageHtml(room, m); });

    var typingWho = state.typing[room];
    if (typingWho) {
      var s = secOf(typingWho);
      html += '<div class="msg msg-bot">' + avatarHtml(typingWho) +
        '<div class="msg-main"><div class="msg-head"><span class="msg-name">' + esc(s.name) + '</span>' +
        '<span class="msg-role">' + esc(s.role) + '</span></div>' +
        '<div class="typing" aria-label="답변 준비 중"><span></span><span></span><span></span></div></div></div>';
    }
    log.innerHTML = html;
  }

  function scrollChat() {
    var log = $('chatLog');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function updateComposer() {
    var btn = $('sendBtn');
    var input = $('msgInput');
    var busy = !!state.pending[state.room];
    if (btn) btn.disabled = busy;
    if (input) input.setAttribute('aria-busy', busy ? 'true' : 'false');

    var hint = $('modeHint');
    if (hint) {
      if (anyKey()) {
        hint.className = 'mode-on';
        hint.textContent = '🟢 실제 AI 응답 모드';
      } else {
        hint.className = 'mode-off';
        hint.textContent = '⚪ 데모 모드 · 키를 넣으면 실제 AI';
      }
    }
  }

  /* ---------------------------------------------------------
     12. 렌더 — 작업실
  --------------------------------------------------------- */
  var STATUS_LABEL = { waiting: '대기', doing: '진행중', done: '완료' };
  var STATUS_ORDER = ['waiting', 'doing', 'done'];

  function renderTasks() {
    var filters = $('taskFilters');
    if (filters) {
      var f = '<button class="filter-chip" data-action="task-filter" data-filter="all" aria-pressed="' +
        (state.taskFilter === 'all') + '">전체 ' + state.tasks.length + '</button>';
      SEC_ORDER.forEach(function (id) {
        var c = state.tasks.filter(function (t) { return t.assignee === id; }).length;
        f += '<button class="filter-chip" data-action="task-filter" data-filter="' + id + '" aria-pressed="' +
          (state.taskFilter === id) + '">' + esc(secOf(id).emoji) + ' ' + esc(secOf(id).name) + ' ' + c + '</button>';
      });
      filters.innerHTML = f;
    }

    var sel = $('taskAssignee');
    if (sel) {
      var opts = '';
      SEC_ORDER.forEach(function (id) {
        opts += '<option value="' + id + '">' + esc(secOf(id).name) + ' · ' + esc(secOf(id).role) + '</option>';
      });
      var prev = sel.value;
      sel.innerHTML = opts;
      if (prev) sel.value = prev;
    }

    var board = $('taskBoard');
    if (!board) return;

    var list = state.tasks.filter(function (t) {
      return state.taskFilter === 'all' || t.assignee === state.taskFilter;
    });

    var html = '';
    STATUS_ORDER.forEach(function (st) {
      var group = list.filter(function (t) { return t.status === st; });
      group.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
      html += '<div class="board-col"><div class="bc-head ' + st + '"><span>' +
        (st === 'waiting' ? '⏳ 대기' : st === 'doing' ? '🔥 진행중' : '✅ 완료') +
        '</span><span class="count">' + group.length + '</span></div>';
      if (!group.length) {
        html += '<div class="col-empty">' + (st === 'waiting' ? '지시를 기다리는 카드가 없습니다' :
          st === 'doing' ? '진행 중인 작업이 없습니다' : '완료된 작업이 없습니다') + '</div>';
      }
      group.forEach(function (t) {
        var s = secOf(t.assignee);
        var acts = '';
        if (st !== 'waiting') acts += '<button class="tc-btn" data-action="task-status" data-id="' + t.id + '" data-status="waiting">◀ 대기</button>';
        if (st !== 'doing') acts += '<button class="tc-btn" data-action="task-status" data-id="' + t.id + '" data-status="doing">▶ 진행</button>';
        if (st !== 'done') acts += '<button class="tc-btn done" data-action="task-status" data-id="' + t.id + '" data-status="done">✓ 완료</button>';
        acts += '<button class="tc-btn del" data-action="task-delete" data-id="' + t.id + '">삭제</button>';
        html += '<div class="task-card" style="--tc:' + paletteOf(t.assignee).a2 + '">' +
          '<h5>' + esc(t.title) + '</h5>' +
          (t.detail ? '<div class="tc-detail">' + esc(t.detail) + '</div>' : '') +
          '<div class="tc-meta"><span class="tc-who">' + esc(s.emoji) + ' ' + esc(s.name) + '</span>' +
          '<span>' + (t.source === 'chat' ? '💬 회의실' : '✍️ 직접') + '</span>' +
          '<span>' + shortTime(t.createdAt) + '</span></div>' +
          '<div class="tc-actions">' + acts + '</div>' +
          '</div>';
      });
      html += '</div>';
    });
    board.innerHTML = html;
  }

  function addTask(title, detail, assignee, status) {
    var t = {
      id: uid(),
      title: String(title || '').trim().slice(0, 120),
      detail: String(detail || '').trim().slice(0, 600),
      assignee: SEC_ORDER.indexOf(assignee) >= 0 ? assignee : 'hodong',
      status: STATUS_ORDER.indexOf(status) >= 0 ? status : 'waiting',
      source: 'manual',
      room: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    if (!t.title) return null;
    state.tasks.unshift(t);
    saveJSON(STORE.tasks, state.tasks);
    return t;
  }

  function setTaskStatus(id, status) {
    var t = null;
    state.tasks.forEach(function (x) { if (x.id === id) t = x; });
    if (!t || STATUS_ORDER.indexOf(status) < 0) return null;
    t.status = status;
    t.updatedAt = Date.now();
    saveJSON(STORE.tasks, state.tasks);
    return t;
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(function (t) { return t.id !== id; });
    saveJSON(STORE.tasks, state.tasks);
    renderTasks();
    renderStatus();
    renderMap();
  }

  /* ---------------------------------------------------------
     13. 렌더 — 비서현황
  --------------------------------------------------------- */
  function todayMessages() {
    var out = [];
    ROOM_ORDER.forEach(function (r) {
      (state.messages[r] || []).forEach(function (m) {
        if (m.role !== 'note' && dayKey(m.ts) === todayKey()) out.push(m);
      });
    });
    return out;
  }

  function renderStatus() {
    var stamp = $('statusTimestamp');
    if (stamp) {
      var d = new Date();
      stamp.textContent = dateLabel(d) + ' ' + timeLabel(d.getTime()) + ' 기준';
    }

    var todays = todayMessages();
    var doing = state.tasks.filter(function (t) { return t.status === 'doing'; }).length;
    var doneToday = state.tasks.filter(function (t) {
      return t.status === 'done' && dayKey(t.updatedAt) === todayKey();
    }).length;
    var waiting = state.tasks.filter(function (t) { return t.status === 'waiting'; }).length;

    var strip = $('statStrip');
    if (strip) {
      strip.innerHTML =
        '<div class="stat-box"><div class="sb-label">오늘 대화</div><div class="sb-value">' + todays.length + '<small>건</small></div></div>' +
        '<div class="stat-box"><div class="sb-label">진행중 작업</div><div class="sb-value">' + doing + '<small>건</small></div></div>' +
        '<div class="stat-box"><div class="sb-label">오늘 완료</div><div class="sb-value">' + doneToday + '<small>건</small></div></div>' +
        '<div class="stat-box"><div class="sb-label">대기 중</div><div class="sb-value">' + waiting + '<small>건</small></div></div>';
    }

    var grid = $('statusGrid');
    if (grid) {
      var html = '';
      SEC_ORDER.forEach(function (id) {
        var s = secOf(id);
        var cfg = providerFor(s);
        var myMsgs = todays.filter(function (m) { return m.role === 'assistant' && m.who === id; }).length;
        var myTasks = state.tasks.filter(function (t) { return t.assignee === id && dayKey(t.createdAt) === todayKey(); }).length;
        var myDone = state.tasks.filter(function (t) {
          return t.assignee === id && t.status === 'done' && dayKey(t.updatedAt) === todayKey();
        }).length;
        var busyTask = null;
        state.tasks.forEach(function (t) {
          if (!busyTask && t.assignee === id && t.status === 'doing') busyTask = t;
        });
        var connected = !!cfg.key;
        html += '<div class="status-card">' +
          '<div class="sc-head">' + avatarHtml(id) +
          '<div><div class="sc-name">' + esc(s.name) + '</div><div class="sc-role">' + esc(s.role) + '</div></div>' +
          '<span class="sc-state' + (busyTask ? ' busy' : '') + '"><i></i>' + (busyTask ? '작업 중' : '대기 중') + '</span>' +
          '</div>' +
          '<div class="sc-model"><span>' + (cfg.provider === 'claude' ? '🟣 Claude' : '🐬 Gemini') +
          '<br><code>' + esc(cfg.model || '기본값') + '</code></span>' +
          '<span class="conn' + (connected ? '' : ' off') + '">' + (connected ? '🟢 연결' : '⚪ 데모') + '</span></div>' +
          '<div class="sc-stats">' +
          '<div class="sc-stat"><b>' + myMsgs + '</b><span>오늘 대화</span></div>' +
          '<div class="sc-stat"><b>' + myTasks + '</b><span>받은 작업</span></div>' +
          '<div class="sc-stat"><b>' + myDone + '</b><span>완료</span></div>' +
          '</div>' +
          '<div class="sc-now">' + (busyTask ? '지금 <strong>' + esc(busyTask.title) + '</strong> 진행 중' : '다음 지시를 기다리고 있습니다') + '</div>' +
          '</div>';
      });
      grid.innerHTML = html;
    }

    var chart = $('weekChart');
    if (chart) {
      var days = [];
      var max = 1;
      for (var i = 6; i >= 0; i--) {
        var dt = new Date();
        dt.setHours(12, 0, 0, 0);
        dt.setDate(dt.getDate() - i);
        var key = dayKey(dt.getTime());
        var c = 0;
        ROOM_ORDER.forEach(function (r) {
          (state.messages[r] || []).forEach(function (m) {
            if (m.role !== 'note' && dayKey(m.ts) === key) c++;
          });
        });
        if (c > max) max = c;
        days.push({ d: dt, c: c, today: i === 0 });
      }
      var h = '';
      days.forEach(function (x) {
        var pct = Math.round((x.c / max) * 100);
        h += '<div class="wc-col' + (x.today ? ' today' : '') + '">' +
          '<span class="wc-bar-num">' + x.c + '</span>' +
          '<div class="wc-bar-wrap"><div class="wc-bar" style="height:' + Math.max(4, pct) + '%"></div></div>' +
          '<span class="wc-label">' + WEEKDAY[x.d.getDay()] + '</span>' +
          '</div>';
      });
      chart.innerHTML = h;
    }
  }

  /* ---------------------------------------------------------
     14. 렌더 — 메모
  --------------------------------------------------------- */
  function renderMemos() {
    var count = $('memoCount');
    if (count) count.textContent = state.memos.length + '개 · 이 브라우저에만';

    var list = $('memoList');
    if (!list) return;
    if (!state.memos.length) {
      list.innerHTML = '<div class="memo-empty">아직 메모가 없습니다.<br>위에 적어 저장하거나, 회의실 답변의 <strong>📝 메모로</strong> 버튼을 눌러 보세요.</div>';
      return;
    }
    var html = '';
    state.memos.forEach(function (m) {
      html += '<div class="memo-item"><div class="memo-text">' + richText(m.text) + '</div>' +
        '<div class="memo-foot"><span>' + shortTime(m.ts) + '</span>' +
        (m.source ? '<span class="memo-src">' + esc(m.source) + '</span>' : '<span></span>') +
        '<span class="row" style="gap:6px">' +
        '<button class="tool-btn" data-action="copy-memo" data-id="' + m.id + '">복사</button>' +
        '<button class="tool-btn" data-action="delete-memo" data-id="' + m.id + '">삭제</button>' +
        '</span></div></div>';
    });
    list.innerHTML = html;
  }

  function addMemo(text, source) {
    var t = String(text || '').trim();
    if (!t) { toast('메모 내용을 먼저 적어 주세요.'); return null; }
    var m = { id: uid(), text: t.slice(0, 4000), ts: Date.now(), source: source || '' };
    state.memos.unshift(m);
    saveJSON(STORE.memos, state.memos);
    renderMemos();
    return m;
  }

  /* ---------------------------------------------------------
     15. 설정 UI
  --------------------------------------------------------- */
  function openSettings() {
    var modal = $('settingsModal');
    if (!modal) return;
    var ka = $('keyAnthropic');
    var kg = $('keyGemini');
    if (ka) ka.value = state.settings.anthropicKey || '';
    if (kg) kg.value = state.settings.geminiKey || '';
    var tr = $('testResult');
    if (tr) { tr.hidden = true; tr.innerHTML = ''; }
    renderSettings();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (ka) { try { ka.focus(); } catch (e) { /* noop */ } }
  }

  function closeSettings() {
    var modal = $('settingsModal');
    if (modal) modal.hidden = true;
    document.body.style.overflow = '';
  }

  function ensureDatalists() {
    if ($('claudeModels')) return;
    var host = $('settingsModal');
    if (!host) return;
    var dl = document.createElement('div');
    dl.innerHTML = '<datalist id="claudeModels"></datalist><datalist id="geminiModels"></datalist>';
    host.appendChild(dl);
    updateDatalists();
  }

  function updateDatalists() {
    var c = $('claudeModels');
    var g = $('geminiModels');
    if (c) {
      c.innerHTML = state.catalog.claude.map(function (m) { return '<option value="' + esc(m) + '"></option>'; }).join('');
    }
    if (g) {
      g.innerHTML = state.catalog.gemini.map(function (m) { return '<option value="' + esc(m) + '"></option>'; }).join('');
    }
  }

  function renderSettings() {
    ensureDatalists();
    var host = $('secSettings');
    if (!host) return;
    var html = '';
    SEC_ORDER.forEach(function (id) {
      var s = secOf(id);
      html += '<div class="sec-setup" data-sec="' + id + '">' +
        '<div class="sec-setup-head">' +
        '<span class="avatar sm" style="' + avatarStyle(id) + '">' + esc(s.emoji) + '</span>' +
        '<strong>' + esc(s.name) + '</strong><span class="muted">' + esc(s.role) + '</span>' +
        '</div>' +
        '<div class="grid2">' +
        '<label class="field"><span>이름</span><input type="text" maxlength="12" data-sec="' + id + '" data-field="name" value="' + esc(s.name) + '"></label>' +
        '<label class="field"><span>아바타 (이모지)</span><input type="text" class="emoji-input" maxlength="4" data-sec="' + id + '" data-field="emoji" value="' + esc(s.emoji) + '"></label>' +
        '</div>' +
        '<label class="field"><span>역할</span><input type="text" maxlength="30" data-sec="' + id + '" data-field="role" value="' + esc(s.role) + '"></label>' +
        '<label class="field"><span>담당 모델</span><select data-sec="' + id + '" data-field="provider">' +
        '<option value="auto"' + (s.provider === 'auto' ? ' selected' : '') + '>자동 (키가 있는 쪽)</option>' +
        '<option value="claude"' + (s.provider === 'claude' ? ' selected' : '') + '>Claude (Anthropic)</option>' +
        '<option value="gemini"' + (s.provider === 'gemini' ? ' selected' : '') + '>Gemini (Google)</option>' +
        '</select></label>' +
        '<div class="grid2">' +
        '<label class="field"><span>Claude 모델 ID</span><input type="text" list="claudeModels" data-sec="' + id + '" data-field="modelClaude" value="' + esc(s.modelClaude) + '"></label>' +
        '<label class="field"><span>Gemini 모델 ID</span><input type="text" list="geminiModels" data-sec="' + id + '" data-field="modelGemini" value="' + esc(s.modelGemini) + '"></label>' +
        '</div>' +
        '<label class="field"><span>시스템 프롬프트</span><textarea rows="4" data-sec="' + id + '" data-field="systemPrompt">' + esc(s.systemPrompt) + '</textarea></label>' +
        '</div>';
    });
    host.innerHTML = html;
    updateDatalists();
  }

  function saveSettings() {
    var ka = $('keyAnthropic');
    var kg = $('keyGemini');
    var rawA = ka ? ka.value : '';
    var rawG = kg ? kg.value : '';
    state.settings.anthropicKey = cleanKey(rawA);
    state.settings.geminiKey = cleanKey(rawG);
    var keyWarn = (rawA !== state.settings.anthropicKey || rawG !== state.settings.geminiKey)
      ? '키에 공백이나 한글·특수문자가 섞여 있어 정리했습니다. 다시 「연결 테스트」로 확인해 주세요.'
      : '';

    var base = defaultSettings();
    var errors = [];
    document.querySelectorAll('[data-sec][data-field]').forEach(function (inp) {
      var id = inp.getAttribute('data-sec');
      var field = inp.getAttribute('data-field');
      if (!state.settings.secretaries[id]) return;
      var v = String(inp.value || '').trim();
      if (field === 'systemPrompt') {
        state.settings.secretaries[id][field] = v || base.secretaries[id].systemPrompt;
      } else if (field === 'provider') {
        state.settings.secretaries[id][field] = (v === 'auto' || v === 'gemini') ? v : 'claude';
      } else if (field === 'name') {
        state.settings.secretaries[id][field] = v ? v.slice(0, 12) : base.secretaries[id].name;
      } else if (field === 'role') {
        state.settings.secretaries[id][field] = v ? v.slice(0, 30) : base.secretaries[id].role;
      } else if (field === 'emoji') {
        state.settings.secretaries[id][field] = v ? v.slice(0, 4) : base.secretaries[id].emoji;
      } else {
        state.settings.secretaries[id][field] = v || base.secretaries[id][field];
      }
    });

    // 이름 중복 방지 (멘션 충돌)
    var seen = {};
    SEC_ORDER.forEach(function (id) {
      var n = state.settings.secretaries[id].name;
      if (seen[n]) errors.push('이름이 겹칩니다: ' + n + ' — 멘션이 헷갈릴 수 있어요.');
      seen[n] = true;
    });

    var saved = saveJSON(STORE.settings, state.settings);
    render();
    closeSettings();
    if (!saved) toast('저장에 실패했습니다 (브라우저 저장 공간을 확인해 주세요).');
    else if (keyWarn) toast(keyWarn);
    else if (errors.length) toast(errors[0]);
    else toast('설정을 저장했습니다.');
  }

  async function testKeys() {
    var out = $('testResult');
    if (!out) return;
    var aKey = cleanKey($('keyAnthropic') ? $('keyAnthropic').value : '');
    var gKey = cleanKey($('keyGemini') ? $('keyGemini').value : '');
    if (!aKey && !gKey) {
      out.hidden = false;
      out.textContent = '키가 비어 있습니다. 두 키 중 하나 이상을 입력해 주세요.';
      return;
    }
    out.hidden = false;
    out.innerHTML = '연결을 확인하고 있습니다…';
    var lines = [];

    if (aKey) {
      var cm = state.settings.secretaries.claude.modelClaude || 'claude-sonnet-5-5';
      try {
        var r1 = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': aKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: cm,
            max_tokens: 16,
            messages: [{ role: 'user', content: 'ping — 연결 테스트입니다. "ok"만 답하세요.' }]
          })
        });
        var raw1 = await r1.text();
        if (r1.ok) lines.push('<span class="ok">🟢 Claude 연결 성공</span> (' + esc(cm) + ')');
        else {
          var d1 = null;
          try { d1 = JSON.parse(raw1); } catch (e) { d1 = null; }
          lines.push('<span class="bad">🔴 Claude 실패</span> (' + esc(cm) + ') — ' +
            esc(r1.status) + ' ' + esc(d1 && d1.error ? d1.error.message : String(raw1).slice(0, 150)));
        }
      } catch (e) {
        lines.push('<span class="bad">🔴 Claude 연결 오류</span> — ' + esc(e && e.message ? e.message : '네트워크 오류'));
      }
    }

    if (gKey) {
      var gm = state.settings.secretaries.gemini.modelGemini || 'gemini-4-hydrogen';
      try {
        var r2 = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
          encodeURIComponent(gm) + ':generateContent?key=' + encodeURIComponent(gKey), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'ping — 연결 테스트입니다. "ok"만 답하세요.' }] }] })
        });
        var raw2 = await r2.text();
        if (r2.ok) lines.push('<span class="ok">🟢 Gemini 연결 성공</span> (' + esc(gm) + ')');
        else {
          var d2 = null;
          try { d2 = JSON.parse(raw2); } catch (e) { d2 = null; }
          lines.push('<span class="bad">🔴 Gemini 실패</span> (' + esc(gm) + ') — ' +
            esc(r2.status) + ' ' + esc(d2 && d2.error ? d2.error.message : String(raw2).slice(0, 150)));
        }
      } catch (e) {
        lines.push('<span class="bad">🔴 Gemini 연결 오류</span> — ' + esc(e && e.message ? e.message : '네트워크 오류'));
      }
    }

    out.innerHTML = lines.join('<br>');
  }

  async function fetchModels() {
    var out = $('testResult');
    var aKey = cleanKey($('keyAnthropic') ? $('keyAnthropic').value : '');
    var gKey = cleanKey($('keyGemini') ? $('keyGemini').value : '');
    if (!aKey && !gKey) {
      if (out) { out.hidden = false; out.textContent = '모델 목록을 불러오려면 키가 필요합니다.'; }
      return;
    }
    if (out) { out.hidden = false; out.innerHTML = '모델 목록을 불러오는 중…'; }
    var lines = [];

    if (aKey) {
      try {
        var r1 = await fetch('https://api.anthropic.com/v1/models?limit=100', {
          headers: {
            'x-api-key': aKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          }
        });
        var d1 = await r1.json();
        if (r1.ok && Array.isArray(d1.data)) {
          state.catalog.claude = d1.data.map(function (m) { return m.id; });
          lines.push('<span class="ok">🟢 Claude 모델 ' + state.catalog.claude.length + '개</span>');
        } else {
          lines.push('<span class="bad">🔴 Claude 모델 목록 실패</span> — ' + esc(r1.status));
        }
      } catch (e) {
        lines.push('<span class="bad">🔴 Claude 모델 목록 오류</span> — ' + esc(e && e.message ? e.message : ''));
      }
    }

    if (gKey) {
      try {
        var r2 = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(gKey) + '&pageSize=200');
        var d2 = await r2.json();
        if (r2.ok && Array.isArray(d2.models)) {
          var ids = d2.models
            .filter(function (m) {
              var methods = m.supportedGenerationMethods || [];
              return methods.indexOf('generateContent') >= 0 && String(m.name || '').indexOf('models/gemini') === 0;
            })
            .map(function (m) { return String(m.name).replace(/^models\//, ''); });
          if (ids.length) state.catalog.gemini = ids;
          lines.push('<span class="ok">🟢 Gemini 모델 ' + state.catalog.gemini.length + '개</span>');
        } else {
          lines.push('<span class="bad">🔴 Gemini 모델 목록 실패</span> — ' + esc(r2.status));
        }
      } catch (e) {
        lines.push('<span class="bad">🔴 Gemini 모델 목록 오류</span> — ' + esc(e && e.message ? e.message : ''));
      }
    }

    updateDatalists();
    if (out) out.innerHTML = lines.join('<br>') + '<br>모델 입력칸에서 목록을 고를 수 있습니다.';
  }

  /* ---------------------------------------------------------
     16. 메시지 전송
  --------------------------------------------------------- */
  async function sendMessage(raw) {
    var input = $('msgInput');
    var text = String(raw != null ? raw : (input ? input.value : '')).trim();
    if (!text) return;
    var room = state.room;
    if (state.pending[room]) { toast('아직 답변을 준비하고 있어요. 잠시만 기다려 주세요.'); return; }

    if (input && raw == null) { input.value = ''; autoGrow(input); }
    state.pending[room] = true;
    updateComposer();

    pushMessage(room, { role: 'user', who: 'user', text: text });
    var targets = resolveTargets(text);
    var task = maybeCreateTask(text, targets, room);
    if (task) {
      pushMessage(room, { role: 'note', text: '작업실에 카드가 추가됐습니다 · ' + task.title, taskId: task.id });
      renderTasks();
      renderStatus();
      renderMap();
    }
    renderChat();
    scrollChat();

    try {
      for (var i = 0; i < targets.length; i++) {
        var id = targets[i];
        state.typing[room] = id;
        renderChat();
        scrollChat();
        var res = await respond(id, text, { task: task }, room);
        delete state.typing[room];
        if (res.error) {
          pushMessage(room, {
            role: 'assistant', who: id, text: res.text, error: true,
            prompt: text, model: res.model, provider: res.provider
          });
          toast('API 호출에 실패했습니다. 설정을 확인해 주세요.');
        } else {
          pushMessage(room, {
            role: 'assistant', who: id, text: res.text,
            demo: !!res.demo, model: res.model, provider: res.provider
          });
        }
        renderChat();
        scrollChat();
        renderStatus();
      }
    } finally {
      state.pending[room] = false;
      delete state.typing[room];
      updateComposer();
      renderChat();
      renderMap();
      renderTasks();
    }
  }

  async function retryMessage(room, id) {
    var m = findMessage(room, id);
    if (!m || state.pending[room]) return;
    state.pending[room] = true;
    state.typing[room] = m.who;
    updateComposer();
    renderChat();
    var res = await respond(m.who, m.prompt || '', { task: null }, room);
    delete state.typing[room];
    state.pending[room] = false;
    if (res.error) {
      m.text = res.text;
      m.error = true;
    } else {
      m.text = res.text;
      m.error = false;
      m.demo = !!res.demo;
      m.model = res.model;
      m.provider = res.provider;
      delete m.prompt;
      m.ts = Date.now();
    }
    saveJSON(STORE.messages, state.messages);
    renderChat();
    updateComposer();
    renderStatus();
  }

  function clearRoom(room) {
    if (!askConfirm(ROOMS[room].name + '의 대화를 모두 지울까요? 되돌릴 수 없습니다.')) return;
    state.messages[room] = (seedMessages()[room] || []).slice(0, 1);
    saveJSON(STORE.messages, state.messages);
    renderChat();
    renderRoom();
    toast(ROOMS[room].name + ' 대화를 비웠습니다.');
  }

  function clearAllChats() {
    if (!askConfirm('세 방의 대화를 모두 초기화할까요?')) return;
    state.messages = seedMessages();
    saveJSON(STORE.messages, state.messages);
    renderRoom();
    renderStatus();
    renderMap();
    toast('회의실 대화를 초기화했습니다.');
  }

  function clearKeys() {
    if (!askConfirm('저장된 API 키를 삭제할까요? 이후에는 데모 모드로 동작합니다.')) return;
    state.settings.anthropicKey = '';
    state.settings.geminiKey = '';
    saveJSON(STORE.settings, state.settings);
    if ($('keyAnthropic')) $('keyAnthropic').value = '';
    if ($('keyGemini')) $('keyGemini').value = '';
    render();
    toast('API 키를 삭제했습니다.');
  }

  function resetAll() {
    if (!askConfirm('대화·작업·메모·설정을 모두 지우고 처음 상태로 돌아갈까요? 되돌릴 수 없습니다.')) return;
    try {
      window.localStorage.removeItem(STORE.messages);
      window.localStorage.removeItem(STORE.tasks);
      window.localStorage.removeItem(STORE.memos);
      window.localStorage.removeItem(STORE.settings);
    } catch (e) { /* noop */ }
    state.settings = defaultSettings();
    state.messages = seedMessages();
    state.tasks = [];
    state.memos = [];
    state.taskFilter = 'all';
    closeSettings();
    render();
    toast('모든 데이터를 초기화했습니다.');
  }

  /* ---------------------------------------------------------
     17. 입력 헬퍼
  --------------------------------------------------------- */
  function autoGrow(t) {
    if (!t) return;
    t.style.height = 'auto';
    var h = t.scrollHeight || 0;
    t.style.height = Math.min(h, 132) + 'px';
  }

  function insertMention(who) {
    var input = $('msgInput');
    if (!input) return;
    var tag = who === 'all' ? '@전체 ' : '@' + secOf(who).name + ' ';
    var v = String(input.value || '');
    if (v && !/\s$/.test(v)) v += ' ';
    input.value = v + tag;
    try { input.focus(); } catch (e) { /* noop */ }
    autoGrow(input);
  }

  function copyText(text) {
    var t = String(text || '');
    if (!t) return;
    if (window.navigator && window.navigator.clipboard && window.navigator.clipboard.writeText) {
      window.navigator.clipboard.writeText(t).then(function () {
        toast('복사했습니다.');
      }).catch(function () {
        toast('복사할 수 없습니다. 길게 눌러 선택해 주세요.');
      });
      return;
    }
    toast('복사할 수 없습니다. 길게 눌러 선택해 주세요.');
  }

  function memoFromMessage(id) {
    var room = state.room;
    var m = findMessage(room, id);
    if (!m) return;
    var who = m.role === 'user' ? USER_NAME + ' 님' : secOf(m.who).name;
    var source = '회의실 · ' + ROOMS[room].name + ' · ' + who;
    var saved = addMemo(m.text, source);
    if (saved) toast('메모에 저장했습니다. (📝 메모 탭)');
  }

  /* ---------------------------------------------------------
     18. 이벤트
  --------------------------------------------------------- */
  function onClick(e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var el = target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');

    if (action === 'tab') {
      switchTab(el.getAttribute('data-tab'));
    } else if (action === 'room') {
      gotoRoom(el.getAttribute('data-room'));
    } else if (action === 'open-settings') {
      openSettings();
    } else if (action === 'close-settings') {
      closeSettings();
    } else if (action === 'save-settings') {
      saveSettings();
    } else if (action === 'test-keys') {
      testKeys();
    } else if (action === 'fetch-models') {
      fetchModels();
    } else if (action === 'send') {
      sendMessage();
    } else if (action === 'mention') {
      insertMention(el.getAttribute('data-who'));
    } else if (action === 'go-tasks') {
      switchTab('tasks');
    } else if (action === 'toggle-task-form') {
      var form = $('taskForm');
      if (form) {
        form.hidden = !form.hidden;
        if (!form.hidden) {
          var t = $('taskTitle');
          if (t) { try { t.focus(); } catch (er) { /* noop */ } }
        }
      }
    } else if (action === 'task-filter') {
      state.taskFilter = el.getAttribute('data-filter');
      renderTasks();
    } else if (action === 'task-status') {
      var st = el.getAttribute('data-status');
      var t2 = setTaskStatus(el.getAttribute('data-id'), st);
      renderTasks();
      renderStatus();
      renderMap();
      if (t2) toast('작업을 「' + STATUS_LABEL[t2.status] + '」(으)로 옮겼습니다.');
    } else if (action === 'task-delete') {
      if (askConfirm('이 작업 카드를 삭제할까요?')) {
        deleteTask(el.getAttribute('data-id'));
        toast('작업을 삭제했습니다.');
      }
    } else if (action === 'retry-msg') {
      retryMessage(state.room, el.getAttribute('data-id'));
    } else if (action === 'memo-from-msg') {
      memoFromMessage(el.getAttribute('data-id'));
    } else if (action === 'copy-msg') {
      var msg = findMessage(state.room, el.getAttribute('data-id'));
      if (msg) copyText(msg.text);
    } else if (action === 'add-memo') {
      var mi = $('memoInput');
      var saved = addMemo(mi ? mi.value : '', '');
      if (saved) {
        if (mi) mi.value = '';
        toast('메모를 저장했습니다.');
      }
    } else if (action === 'clear-memo-input') {
      var mi2 = $('memoInput');
      if (mi2) mi2.value = '';
    } else if (action === 'copy-memo') {
      var found = null;
      state.memos.forEach(function (m) { if (m.id === el.getAttribute('data-id')) found = m; });
      if (found) copyText(found.text);
    } else if (action === 'delete-memo') {
      if (askConfirm('이 메모를 삭제할까요?')) {
        state.memos = state.memos.filter(function (m) { return m.id !== el.getAttribute('data-id'); });
        saveJSON(STORE.memos, state.memos);
        renderMemos();
        toast('메모를 삭제했습니다.');
      }
    } else if (action === 'clear-room') {
      clearRoom(state.room);
    } else if (action === 'clear-all-chats') {
      clearAllChats();
    } else if (action === 'clear-keys') {
      clearKeys();
    } else if (action === 'reset-all') {
      resetAll();
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      var modal = $('settingsModal');
      if (modal && !modal.hidden) closeSettings();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      var t = e.target;
      if (t && t.id === 'msgInput') {
        e.preventDefault();
        sendMessage();
      } else if (t && t.id === 'memoInput' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        var mi = $('memoInput');
        if (addMemo(mi ? mi.value : '', '')) {
          if (mi) mi.value = '';
          toast('메모를 저장했습니다.');
        }
      }
    }
  }

  function bind() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);

    var input = $('msgInput');
    if (input) {
      input.addEventListener('input', function () { autoGrow(input); });
    }

    var form = $('taskForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = $('taskTitle');
        var detail = $('taskDetail');
        var assignee = $('taskAssignee');
        var status = $('taskStatus');
        var t = addTask(title ? title.value : '', detail ? detail.value : '',
          assignee ? assignee.value : 'hodong', status ? status.value : 'waiting');
        if (!t) { toast('작업 제목을 적어 주세요.'); return; }
        if (title) title.value = '';
        if (detail) detail.value = '';
        if (status) status.value = 'waiting';
        form.hidden = true;
        renderTasks();
        renderStatus();
        renderMap();
        toast('작업을 추가했습니다.');
      });
    }

    var modal = $('settingsModal');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeSettings();
      });
    }
  }

  /* ---------------------------------------------------------
     19. 시작
  --------------------------------------------------------- */
  function init() {
    bind();
    render();
    ensureDatalists();
    updateComposer();
    switchTab('map');
  }

  window.HojinOffice = {
    version: VERSION,
    state: state,
    actions: {
      sendMessage: sendMessage,
      retryMessage: retryMessage,
      addTask: addTask,
      setTaskStatus: setTaskStatus,
      addMemo: addMemo,
      switchTab: switchTab,
      gotoRoom: gotoRoom,
      saveSettings: saveSettings,
      render: render
    },
    helpers: {
      demoReply: demoReply,
      resolveTargets: resolveTargets,
      detectTopic: detectTopic,
      looksLikeInstruction: looksLikeInstruction,
      providerFor: providerFor,
      stripMentions: stripMentions
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
