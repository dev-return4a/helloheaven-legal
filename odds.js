// 헬로 헤븐 확률 정보 표(2026-12-07): 게임 안 확률 표와 같은 게시 버전(운영 데이터 gacha 의 _odds)으로 홈페이지 표를 그림.
// 순서: 1) 실시간 — 브라우저가 Supabase 공개(anon) 키로 RPC live_bundle() 을 직접 읽음(게시본만)
//       2) 사본 — 같은 폴더 odds.json(빌드 때 · 30분마다 GitHub Actions 가 새로 만든 정적 사본)
//       3) 빌드 때 미리 그려 둔 표(=빌드 시점 사본, 자바스크립트가 꺼져 있어도 보임)
// 운영 데이터가 아직 없으면(gacha 키 없음) 앱 기본값(DEFAULT, 예전 odds.md 의 값 = Core 기본 설정)을 씀.
// 순수 함수(HHOdds.*)는 빌드(build.js) · 사본 갱신(tools/odds-sync.mjs) · node 시험(Site/test/odds_test.mjs)이 같이 씀.
(function (root) {
  var TIER = ['일반', '희귀', '영웅', '전설', '신화'];
  var P = function (name, cells) { return { name: name, cells: cells }; };
  /** 앱 기본값(Core Live.GachaCfg 기본 · AcDrawOdds 기본과 같음). _odds 형식 + selSets(기본 선택 후보 3묶음, 매달 차례로). */
  var DEFAULT = {
    version: 0, cells: 64,
    tiers: [
      { name: '일반', cells: 40, prizes: [P('마물 카드 1장 또는 2장', 40)] },
      { name: '희귀', cells: 17, prizes: [P('마물 카드 3장', 6), P('금화 1,000', 6), P('권속 조각 10개', 5)] },
      { name: '영웅', cells: 4, prizes: [P('권능의 파편 5개', 1), P('마물 카드 5장', 1), P('금화 5,000', 1), P('권속 조각 30개', 1)] },
      { name: '전설', cells: 2, prizes: [P('다이아 300', 1), P('전용 장비 조각 5개', 1)] },
      { name: '신화', cells: 1, prizes: [{ name: '1판 신화 · 전용 장비 조각 10개' }, { name: '2판 신화 · 권능의 파편 15개' }, { name: '3판 신화 · 권속 조각 60개' }, { name: '4판 신화 · 다이아 500' }, { name: '5판 신화 · 권능의 파편 30개' }] }
    ],
    ticketDia: 100, sealDia: 300,
    selSets: [
      { name: '묶음 A', myth: ['전용 장비 조각 10개', '권능의 파편 15개', '권속 조각 60개', '다이아 500', '권능의 파편 30개'],
        legend: ['다이아 300', '전용 장비 조각 5개', '권능의 파편 10개', '권속 조각 40개', '마물 카드 10장', '금화 15,000'],
        hero: ['권능의 파편 5개', '마물 카드 5장', '금화 5,000', '권속 조각 30개', '전용 장비 조각 3개', '다이아 100', '권능의 파편 8개', '금화 8,000'] },
      { name: '묶음 B', myth: ['전용 장비 조각 12개', '권능의 파편 20개', '권속 조각 80개', '다이아 600', '권능의 파편 25개'],
        legend: ['다이아 350', '전용 장비 조각 6개', '권능의 파편 12개', '권속 조각 45개', '마물 카드 12장', '금화 20,000'],
        hero: ['권능의 파편 6개', '마물 카드 6장', '금화 6,000', '권속 조각 35개', '전용 장비 조각 4개', '다이아 120', '권능의 파편 7개', '금화 10,000'] },
      { name: '묶음 C', myth: ['권속 조각 100개', '전용 장비 조각 15개', '다이아 700', '권능의 파편 18개', '권능의 파편 35개'],
        legend: ['다이아 250', '전용 장비 조각 8개', '권능의 파편 9개', '권속 조각 50개', '마물 카드 15장', '금화 25,000'],
        hero: ['권능의 파편 4개', '마물 카드 8장', '금화 7,000', '권속 조각 25개', '전용 장비 조각 3개', '다이아 150', '권능의 파편 10개', '금화 5,000'] }
    ],
    accessory: [{ name: '일반', pct: 60 }, { name: '희귀', pct: 28 }, { name: '영웅', pct: 9 }, { name: '전설', pct: 2.7 }, { name: '신화', pct: 0.3 }]
  };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(x) { return typeof x === 'number' && isFinite(x); }
  function pct(x, d) { return (Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d)).toFixed(d == null ? 2 : d) + '%'; }
  function n0(x) { return Math.round(x).toLocaleString('en-US'); }
  /** 한국 시각 "2026.12.07 13:30" */
  function kst(iso) { var t = new Date(iso); if (!iso || isNaN(t)) return ''; var s = new Date(t.getTime() + 9 * 3600000).toISOString(); return s.slice(0, 10).replace(/-/g, '.') + ' ' + s.slice(11, 16); }

  /** _odds 모양 확인(게임 Live.GachaOddsJson 형식). 틀리면 그리지 않음(사본 · 기본값으로). */
  function valid(o) {
    if (!o || typeof o !== 'object' || !num(o.cells) || o.cells <= 0 || !Array.isArray(o.tiers) || o.tiers.length !== 5) return false;
    var sum = 0;
    for (var i = 0; i < 5; i++) { var t = o.tiers[i]; if (!t || typeof t.name !== 'string' || !num(t.cells) || t.cells < 0 || !Array.isArray(t.prizes)) return false; sum += t.cells; }
    if (sum !== o.cells) return false;
    if (!Array.isArray(o.accessory) || o.accessory.length !== 5) return false;
    for (var j = 0; j < 5; j++) if (!o.accessory[j] || !num(o.accessory[j].pct)) return false;
    return true;
  }
  /** live_bundle() 결과 → { source, v, odds } · null(못 씀: 예전 사본 유지). gacha 키 없음 = 운영 변경 없음 = 앱 기본값. */
  function fromBundle(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
    if (!b.gacha) return { source: 'default', v: 0, odds: DEFAULT };
    var o = b.gacha.data && b.gacha.data._odds;
    if (!valid(o)) return null;
    return { source: 'live', v: num(b.gacha.v) ? b.gacha.v : (num(o.version) ? o.version : 0), odds: o };
  }
  /** 사본 odds.json 확인 */
  function fromSnapshot(s) {
    if (!s || typeof s !== 'object' || !valid(s.odds)) return null;
    return { source: s.source === 'live' ? 'live' : 'default', v: num(s.v) ? s.v : 0, odds: s.odds, at: s.at || '' };
  }
  /** 기본 선택 후보: 한국 시각 매달 1일에 묶음이 차례로(Core Account.SelSetIndex 와 같은 식, 2026년 12월 = 묶음 A). */
  function selIndex(now, count) { var k = new Date((now == null ? Date.now() : +now) + 9 * 3600000); return ((k.getUTCFullYear() * 12 + k.getUTCMonth() + 1) % count + count) % count; }

  function table(head, rows) {
    return '<div class="tbl"><table><thead><tr>' + head.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  // 언어별 글(2026-12-14 영어 · 일본어 쪽): 표 머리 · 단위 · 안내 글 · 등급 이름(번역본은 순서 = 일반 → 신화로 붙임) · 보상 이름.
  // 보상 이름은 서버 데이터가 한국어라 아는 꼴(마물 카드 3장 · 금화 ×1,000 · 묶음 A …)만 번역하고, 모르는 이름은 원문 그대로 둠. ko 는 예전과 같은 결과.
  var LT = {
    ko: { tier: null, cell: function (n) { return n + '칸'; }, total: '합계',
      srcLive: function (v, at, fresh) { return '게시 버전 v' + v + (at ? ' · ' + at + ' (한국 시각) 기준' : '') + (fresh ? '' : ' · 저장된 사본'); },
      srcDef: function (at, fresh) { return '앱 기본값(운영에서 바꾼 확률 없음)' + (at ? ' · ' + at + ' (한국 시각) 확인' : '') + (fresh ? '' : ' · 저장된 사본'); },
      meta: '확률 표 기준: ', metaLive: '게임 안 확률 표와 같은 게시 버전이에요.', metaDef: '게임 안 확률 표와 같은 값이에요.',
      hTiers: ['등급', '칸 수', '확률(새 판 첫 뽑기)'], hPrizes: ['등급', '보상', '칸 수', '확률(새 판 첫 뽑기)'],
      mythRow: "그 판의 신화 보상(아래 '신화 보상 순서')", hLadder: ['판', '신화 보상'], board: function (i) { return i + '번째 판'; },
      hMyth: ['이 판에서 몇 번째 뽑기', '남은 칸', '신화 확률'], nth: function (i) { return i + '번째'; },
      picked: function (tier, n, each) { return '내가 고른 ' + tier + ' 보상 ' + n + '개' + (n > 1 ? '가 1칸씩(각 ' + each + ')' : ''); },
      prizeCells: function (name, c, p) { return name + ' ' + c + '칸(' + p + ')'; },
      hBoard: ['등급', '칸 수', '확률(새 판 첫 뽑기)', '들어 있는 보상'], hCand: ['등급', '고르는 수', '후보'], choose: function (n, of) { return of + '개 중 ' + n + '개'; },
      now: ' (지금 후보)', limited: ' (기간 한정)', month: ' (이번 달)', thisVer: ' (이 게시 버전의 후보)', curName: '이번 후보',
      hGrade: ['등급', '가중치(합계 10,000)', '확률'], hItem: ['등급', '등급 확률', '장신구 1종당 확률(등급 확률 ÷ 28)'], hTen: ['등급', '10번째 확률(앞의 9개가 모두 일반일 때)'] },
    en: { tier: ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'], cell: function (n) { return n + (n === '1' ? ' tile' : ' tiles'); }, total: 'Total',
      srcLive: function (v, at, fresh) { return 'Published version v' + v + (at ? ' · as of ' + at + ' (KST)' : '') + (fresh ? '' : ' · saved copy'); },
      srcDef: function (at, fresh) { return 'App defaults (no live rate changes)' + (at ? ' · checked ' + at + ' (KST)' : '') + (fresh ? '' : ' · saved copy'); },
      meta: 'Rate table source: ', metaLive: 'the same published version as the in-game rate table.', metaDef: 'the same values as the in-game rate table.',
      hTiers: ['Grade', 'Tiles', 'Rate (first draw on a new board)'], hPrizes: ['Grade', 'Reward', 'Tiles', 'Rate (first draw on a new board)'],
      mythRow: "That board's Mythic reward (see \u201cMythic reward order\u201d below)", hLadder: ['Board', 'Mythic reward'], board: function (i) { return 'Board ' + i; },
      hMyth: ['Draw # on this board', 'Tiles left', 'Mythic chance'], nth: function (i) { return 'Draw ' + i; },
      picked: function (tier, n, each) { return n > 1 ? 'The ' + n + ' ' + tier + ' rewards you chose, 1 tile each (' + each + ' each)' : 'The ' + tier + ' reward you chose'; },
      prizeCells: function (name, c, p) { return name + ': ' + c + (c === 1 ? ' tile' : ' tiles') + ' (' + p + ')'; },
      hBoard: ['Grade', 'Tiles', 'Rate (first draw on a new board)', 'Rewards'], hCand: ['Grade', 'Picks', 'Candidates'], choose: function (n, of) { return n + ' of ' + of; },
      now: ' (current)', limited: ' (limited time)', month: ' (this month)', thisVer: ' (candidates in this published version)', curName: 'Current candidates',
      hGrade: ['Grade', 'Weight (total 10,000)', 'Rate'], hItem: ['Grade', 'Grade rate', 'Rate per Accessory (grade rate ÷ 28)'], hTen: ['Grade', '10th item rate (when the first 9 are all Common)'],
      items: { '마물 카드': 'Monster Card', '금화': 'Gold', '다이아': 'Diamonds', '권속 조각': 'Familiar Shard', '권능의 파편': 'Power Fragment', '전용 장비 조각': 'Exclusive Gear Shard',
        '보물 뽑기권': 'Treasure Ticket', '선택 뽑기권': 'Pick Ticket', '보물 선택권': 'Treasure Pick', '행동력': 'Stamina', '축제 토큰': 'Festival Token' }, set: 'Set ' },
    ja: { tier: ['コモン', 'レア', 'エピック', 'レジェンド', 'ミシック'], cell: function (n) { return n + 'マス'; }, total: '合計',
      srcLive: function (v, at, fresh) { return '公開バージョン v' + v + (at ? ' · ' + at + '（韓国時間）時点' : '') + (fresh ? '' : ' · 保存済みコピー'); },
      srcDef: function (at, fresh) { return 'アプリの初期値（運営による確率変更なし）' + (at ? ' · ' + at + '（韓国時間）確認' : '') + (fresh ? '' : ' · 保存済みコピー'); },
      meta: '確率表の基準：', metaLive: 'ゲーム内の確率表と同じ公開バージョンです。', metaDef: 'ゲーム内の確率表と同じ値です。',
      hTiers: ['等級', 'マス数', '確率（新しい盤の最初の抽選）'], hPrizes: ['等級', '報酬', 'マス数', '確率（新しい盤の最初の抽選）'],
      mythRow: 'その盤のミシック報酬（下記「ミシック報酬の順番」）', hLadder: ['盤', 'ミシック報酬'], board: function (i) { return i + '枚目の盤'; },
      hMyth: ['この盤で何回目の抽選', '残りマス', 'ミシック確率'], nth: function (i) { return i + '回目'; },
      picked: function (tier, n, each) { return '自分で選んだ' + tier + '報酬' + n + 'つ' + (n > 1 ? '（1マスずつ、各' + each + '）' : ''); },
      prizeCells: function (name, c, p) { return name + ' ' + c + 'マス（' + p + '）'; },
      hBoard: ['等級', 'マス数', '確率（新しい盤の最初の抽選）', '報酬内容'], hCand: ['等級', '選ぶ数', '候補'], choose: function (n, of) { return of + '個中' + n + '個'; },
      now: '（現在の候補）', limited: '（期間限定）', month: '（今月）', thisVer: '（この公開バージョンの候補）', curName: '今回の候補',
      hGrade: ['等級', '重み（合計10,000）', '確率'], hItem: ['等級', '等級の確率', 'アクセサリー1種あたりの確率（等級の確率 ÷ 28）'], hTen: ['等級', '10個目の確率（最初の9個がすべてコモンのとき）'],
      items: { '마물 카드': '魔物カード', '금화': 'ゴールド', '다이아': 'ダイヤ', '권속 조각': '眷属のかけら', '권능의 파편': '権能の欠片', '전용 장비 조각': '専用装備のかけら',
        '보물 뽑기권': '秘宝チケット', '선택 뽑기권': '選択チケット', '보물 선택권': '秘宝選択券', '행동력': 'スタミナ', '축제 토큰': 'フェストークン' }, set: 'セット' }
  };
  /** 보상 이름 번역(ko 는 그대로): '마물 카드 1장 또는 2장' · '마물 카드 ×1~2' · '금화 1,000' · '권속 조각 10개' · '다이아 ×300' · '묶음 A'. 모르는 꼴 = 원문. */
  function trName(s, lang) {
    var L = LT[lang]; s = String(s == null ? '' : s).trim();
    if (!L || !L.items) return s;
    var m = s.match(/^(?:묶음|세트)\s*([A-Za-z0-9]+)$/); if (m) return L.set + m[1];
    m = s.match(/^(.+?)\s*(?:×\s*)?([\d,]+)\s*(?:장|개)?\s*(?:또는|~|-)\s*([\d,]+)\s*(?:장|개)?$/);
    if (m && L.items[m[1]]) return L.items[m[1]] + ' ×' + m[2] + '–' + m[3];
    m = s.match(/^(.+?)\s*(?:×\s*)?([\d,]+)\s*(?:장|개)?$/);
    if (m && L.items[m[1]]) return L.items[m[1]] + ' ×' + m[2];
    return s;
  }
  /** 상태 → { blocks: { 이름: html }, inline: { 이름: 글자 } }. 모든 문자열은 이스케이프. lang = 'ko'(기본) · 'en' · 'ja'. */
  function render(st, now, lang) {
    lang = LT[lang] ? lang : 'ko';
    var L = LT[lang], o = st.odds, C = o.cells, T = o.tiers, B = {}, I = {};
    var cp = function (c) { return pct(c * 100 / C); };
    var tierCells = function (i) { return T[i].cells; };
    var tn = function (i) { return L.tier ? L.tier[i] : T[i].name; };           // 등급 이름(번역본은 순서로)
    var an = function (i) { return L.tier ? L.tier[i] : o.accessory[i].name; };  // 장신구 등급 이름
    var nm = function (s) { return trName(s, lang); };
    var myth = tierCells(4);
    // 기준 안내
    var at = kst(st.at), src = st.source === 'live' ? L.srcLive(esc(st.v), at, st.fresh) : L.srcDef(at, st.fresh);
    B.meta = '<p class="odds-src">' + L.meta + '<strong>' + src + '</strong> — ' + (st.source === 'live' ? L.metaLive : L.metaDef) + '</p>';
    // 1. 보물 뽑기
    var tierRows = []; for (var t = 4; t >= 0; t--) tierRows.push([esc(tn(t)), L.cell(n0(T[t].cells)), cp(T[t].cells)]);
    tierRows.push([L.total, L.cell(n0(C)), pct(100)]);
    B['t-tiers'] = table(L.hTiers, tierRows);
    var pr = [[esc(tn(4)), esc(L.mythRow), L.cell(n0(myth)), cp(myth)]];
    for (t = 3; t >= 0; t--) (function (t) { T[t].prizes.forEach(function (p) { var c = num(p.cells) ? p.cells : 0; pr.push([esc(tn(t)), esc(nm(p.name)), L.cell(n0(c)), cp(c)]); }); })(t);
    B['t-prizes'] = table(L.hPrizes, pr);
    B['t-ladder'] = table(L.hLadder, T[4].prizes.map(function (p, i) { return [L.board(i + 1), esc(nm(String(p.name || '').replace(/^\s*\d+\s*판\s*신화\s*·\s*/, '')))]; }));
    I.ladder = String(T[4].prizes.length);
    var rem = [C, C * 3 / 4, C / 2, C / 4, C / 8, C / 16, 2, 1].map(Math.round).filter(function (r, i, a) { return r >= myth && r >= 1 && a.indexOf(r) === i; });
    if (myth > 0) B['t-myth'] = table(L.hMyth, rem.map(function (r) { return [L.nth(C - r + 1), L.cell(n0(r)), pct(Math.min(1, myth / r) * 100)]; }));
    I.mythBy = String(C - myth + 1); I.ticketDia = n0(o.ticketDia || 0); I.sealDia = n0(o.sealDia || 0);
    // 2. 선택 뽑기
    var desc = function (i) {
      if (i >= 2) return L.picked(tn(i), T[i].cells, cp(1));
      return T[i].prizes.map(function (p) { return T[i].prizes.length > 1 ? L.prizeCells(nm(p.name), p.cells, cp(p.cells || 0)) : nm(p.name); }).join(' · ');
    };
    var sb = []; for (t = 4; t >= 0; t--) sb.push([esc(tn(t)), L.cell(n0(T[t].cells)), cp(T[t].cells), esc(desc(t))]);
    sb.push([L.total, L.cell(n0(C)), pct(100), '']);
    B['s-board'] = table(L.hBoard, sb);
    var candTable = function (g) {   // g = { myth:[], legend:[], hero:[] }
      return table(L.hCand, [[4, 'myth'], [3, 'legend'], [2, 'hero']].map(function (x) {
        var l = g[x[1]] || []; return [esc(tn(x[0])), L.choose(T[x[0]].cells, l.length), esc(l.map(nm).join(' · '))];
      }));
    };
    if (st.source === 'live' && Array.isArray(o.selSets) && o.selSets.length) {   // 게시된 전체 세트 → 오늘 날짜로 이번 세트(게임 Account.SelSetIndex 와 같은 규칙: 기간 세트 → 운영 고정 → 매달 차례)
      var ss = o.selSets, nowMs = now == null ? Date.now() : +now, ci = -1;
      ss.forEach(function (x, i) { if (ci < 0 && x.start && x.end && nowMs >= Date.parse(x.start) && nowMs < Date.parse(x.end)) ci = i; });
      if (ci < 0 && typeof o.selFixed === 'number' && o.selFixed >= 0 && o.selFixed < ss.length && !ss[o.selFixed].start) ci = o.selFixed;
      if (ci < 0) { var alw = []; ss.forEach(function (x, i) { if (!x.start) alw.push(i); }); if (alw.length) ci = alw[selIndex(now, alw.length)]; }
      B['s-cands'] = ss.map(function (x, i) { return '<p><strong>' + esc(nm(x.name)) + '</strong>' + (i === ci ? L.now : x.start ? L.limited : '') + '</p>' + candTable(x); }).join('\n');
    } else if (st.source === 'live' && o.sel && Array.isArray(o.sel.candidates)) {
      var g = { myth: [], legend: [], hero: [] }, key = { '신화': 'myth', '전설': 'legend', '영웅': 'hero' };
      o.sel.candidates.forEach(function (c) { var m = String(c).match(/^\s*(신화|전설|영웅)\s*·\s*(.*)$/); if (m) g[key[m[1]]].push(m[2]); });
      B['s-cands'] = '<p><strong>' + esc(o.sel.name ? nm(o.sel.name) : L.curName) + '</strong>' + L.thisVer + '</p>' + candTable(g);
    } else {
      var sets = o.selSets || DEFAULT.selSets, cur = selIndex(now, sets.length);
      B['s-cands'] = sets.map(function (s, i) { return '<p><strong>' + esc(nm(s.name)) + '</strong>' + (i === cur ? L.month : '') + '</p>' + candTable(s); }).join('\n');
    }
    // 3. 장신구 뽑기
    var A = o.accessory, sum = 0; A.forEach(function (a) { sum += a.pct; });
    B['a-grade'] = table(L.hGrade, A.map(function (a, i) { return [esc(an(i)), n0(a.pct * 100), pct(a.pct)]; }).concat([[L.total, n0(sum * 100), pct(sum)]]));
    B['a-item'] = table(L.hItem, A.map(function (a, i) { return [esc(an(i)), pct(a.pct), pct(a.pct / 28, 4)]; }));
    var ten = A.map(function (a, i) { return [esc(an(i)), pct(i === 0 ? 0 : i === 1 ? a.pct + A[0].pct : a.pct)]; });
    ten.push([L.total, pct(sum)]);
    B['a-ten'] = table(L.hTen, ten);
    I.acCommon = pct(A[0].pct).replace(/\.00%$/, '%'); I.acAllCommon9 = pct(Math.pow(A[0].pct / 100, 9) * 100);
    return { blocks: B, inline: I };
  }
  /** odds.md 의 '::odds 이름' 줄 · '{{o:이름}}' 자리를 빌드 때 채움(md 변환 뒤 html 에 적용). */
  function fill(html, r) {
    return html.replace(/<p>::odds ([\w-]+)<\/p>/g, function (m, n) { return '<div class="odds-live" data-odds="' + n + '">' + (r.blocks[n] || '') + '</div>'; })
      .replace(/\{\{o:(\w+)\}\}/g, function (m, n) { return '<span data-o="' + n + '">' + esc(r.inline[n] == null ? '' : r.inline[n]) + '</span>'; });
  }
  /** 사본 갱신(30분마다): live_bundle 을 읽어 odds.json 을 새로 만듦. 못 읽음 · 형식 이상 → 예전 사본 유지(snap null).
   *  바뀐 것(출처 · 버전 · 표)이 없으면 snap null(커밋 안 함). 네트워크 없이 시험하려고 fetch 를 받음. */
  function sync(opt) {
    var prev = fromSnapshot(opt.prev), iso = new Date(opt.now == null ? Date.now() : +opt.now).toISOString();
    return opt.fetch(opt.url + '/rest/v1/rpc/live_bundle', { method: 'POST', headers: { apikey: opt.key, Authorization: 'Bearer ' + opt.key, 'Content-Type': 'application/json' }, body: '{}' }).then(function (r) {
      if (!r.ok) return { snap: null, msg: '확률 사본: 읽기 실패 ' + r.status + ' (예전 사본 유지)' };
      return r.json().then(function (b) {
        var st = fromBundle(b);
        if (!st) return { snap: null, msg: '확률 사본: 게시 데이터에 공개 확률(_odds)이 없거나 형식이 다름 (예전 사본 유지)' };
        if (prev && prev.source === st.source && prev.v === st.v && JSON.stringify(prev.odds) === JSON.stringify(st.odds)) return { snap: null, msg: '확률 사본: 바뀐 것 없음' };
        return { snap: { at: iso, source: st.source, v: st.v, odds: st.odds }, msg: '확률 사본: ' + (st.source === 'live' ? '게시 버전 v' + st.v : '앱 기본값') + ' 저장' };
      });
    }, function (e) { return { snap: null, msg: '확률 사본: 연결 실패 ' + (e && e.message || e) + ' (예전 사본 유지)' }; });
  }
  function defaultSnapshot(now) { return { at: new Date(now == null ? Date.now() : +now).toISOString(), source: 'default', v: 0, odds: DEFAULT }; }

  var api = { DEFAULT: DEFAULT, TIER: TIER, LT: LT, trName: trName, valid: valid, fromBundle: fromBundle, fromSnapshot: fromSnapshot, selIndex: selIndex, render: render, fill: fill, sync: sync, defaultSnapshot: defaultSnapshot, kst: kst };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HHOdds = api;

  // ── 브라우저: 미리 그려 둔 표를 실시간 → 사본 순으로 새로 칠함(둘 다 안 되면 그대로 둠) ──
  if (typeof document === 'undefined' || !document.querySelector('[data-odds]')) return;
  var CFG = root.HH_ODDS || {};
  function apply(st) {
    var r = render(st, Date.now(), CFG.lang);
    Array.prototype.forEach.call(document.querySelectorAll('[data-odds]'), function (e) { var h = r.blocks[e.getAttribute('data-odds')]; if (h != null) e.innerHTML = h; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-o]'), function (e) { var v = r.inline[e.getAttribute('data-o')]; if (v != null) e.textContent = v; });
  }
  var live = Promise.resolve(null);
  if (CFG.url && CFG.key) {
    var ctl = root.AbortController ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 6000);
    live = fetch(CFG.url + '/rest/v1/rpc/live_bundle', { method: 'POST', headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key, 'Content-Type': 'application/json' }, body: '{}', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; }).then(fromBundle).catch(function () { return null; });
  }
  live.then(function (st) {
    if (st) { st.fresh = true; st.at = new Date().toISOString(); return st; }
    return fetch((CFG.base || '') + 'odds.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(fromSnapshot).catch(function () { return null; });
  }).then(function (st) { if (st) apply(st); });
})(typeof window !== 'undefined' ? window : this);
