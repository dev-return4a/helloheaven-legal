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
  /** 상태 → { blocks: { 이름: html }, inline: { 이름: 글자 } }. 모든 문자열은 이스케이프. */
  function render(st, now) {
    var o = st.odds, C = o.cells, T = o.tiers, B = {}, I = {};
    var cp = function (c) { return pct(c * 100 / C); };
    var tierCells = function (i) { return T[i].cells; };
    var myth = tierCells(4);
    // 기준 안내
    var at = kst(st.at), src = st.source === 'live'
      ? '게시 버전 v' + esc(st.v) + (at ? ' · ' + at + ' (한국 시각) 기준' : '') + (st.fresh ? '' : ' · 저장된 사본')
      : '앱 기본값(운영에서 바꾼 확률 없음)' + (at ? ' · ' + at + ' (한국 시각) 확인' : '') + (st.fresh ? '' : ' · 저장된 사본');
    B.meta = '<p class="odds-src">확률 표 기준: <strong>' + src + '</strong> — ' + (st.source === 'live' ? '게임 안 확률 표와 같은 게시 버전이에요.' : '게임 안 확률 표와 같은 값이에요.') + '</p>';
    // 1. 보물 뽑기
    var tierRows = []; for (var t = 4; t >= 0; t--) tierRows.push([esc(T[t].name), n0(T[t].cells) + '칸', cp(T[t].cells)]);
    tierRows.push(['합계', n0(C) + '칸', pct(100)]);
    B['t-tiers'] = table(['등급', '칸 수', '확률(새 판 첫 뽑기)'], tierRows);
    var pr = [[esc(T[4].name), "그 판의 신화 보상(아래 '신화 보상 순서')", n0(myth) + '칸', cp(myth)]];
    for (t = 3; t >= 0; t--) T[t].prizes.forEach(function (p) { var c = num(p.cells) ? p.cells : 0; pr.push([esc(T[t].name), esc(p.name), n0(c) + '칸', cp(c)]); });
    B['t-prizes'] = table(['등급', '보상', '칸 수', '확률(새 판 첫 뽑기)'], pr);
    B['t-ladder'] = table(['판', '신화 보상'], T[4].prizes.map(function (p, i) { return [(i + 1) + '번째 판', esc(String(p.name || '').replace(/^\s*\d+\s*판\s*신화\s*·\s*/, ''))]; }));
    I.ladder = String(T[4].prizes.length);
    var rem = [C, C * 3 / 4, C / 2, C / 4, C / 8, C / 16, 2, 1].map(Math.round).filter(function (r, i, a) { return r >= myth && r >= 1 && a.indexOf(r) === i; });
    if (myth > 0) B['t-myth'] = table(['이 판에서 몇 번째 뽑기', '남은 칸', '신화 확률'], rem.map(function (r) { return [(C - r + 1) + '번째', n0(r) + '칸', pct(Math.min(1, myth / r) * 100)]; }));
    I.mythBy = String(C - myth + 1); I.ticketDia = n0(o.ticketDia || 0); I.sealDia = n0(o.sealDia || 0);
    // 2. 선택 뽑기
    var desc = function (i) {
      if (i >= 2) return '내가 고른 ' + T[i].name + ' 보상 ' + T[i].cells + '개' + (T[i].cells > 1 ? '가 1칸씩(각 ' + cp(1) + ')' : '');
      return T[i].prizes.map(function (p) { return p.name + (T[i].prizes.length > 1 ? ' ' + p.cells + '칸(' + cp(p.cells || 0) + ')' : ''); }).join(' · ');
    };
    var sb = []; for (t = 4; t >= 0; t--) sb.push([esc(T[t].name), n0(T[t].cells) + '칸', cp(T[t].cells), esc(desc(t))]);
    sb.push(['합계', n0(C) + '칸', pct(100), '']);
    B['s-board'] = table(['등급', '칸 수', '확률(새 판 첫 뽑기)', '들어 있는 보상'], sb);
    var candTable = function (g) {   // g = { myth:[], legend:[], hero:[] }
      return table(['등급', '고르는 수', '후보'], [[4, 'myth'], [3, 'legend'], [2, 'hero']].map(function (x) {
        var l = g[x[1]] || []; return [esc(T[x[0]].name), l.length + '개 중 ' + T[x[0]].cells + '개', esc(l.join(' · '))];
      }));
    };
    if (st.source === 'live' && Array.isArray(o.selSets) && o.selSets.length) {   // 게시된 전체 세트 → 오늘 날짜로 이번 세트(게임 Account.SelSetIndex 와 같은 규칙: 기간 세트 → 운영 고정 → 매달 차례)
      var ss = o.selSets, nowMs = now == null ? Date.now() : +now, ci = -1;
      ss.forEach(function (x, i) { if (ci < 0 && x.start && x.end && nowMs >= Date.parse(x.start) && nowMs < Date.parse(x.end)) ci = i; });
      if (ci < 0 && typeof o.selFixed === 'number' && o.selFixed >= 0 && o.selFixed < ss.length && !ss[o.selFixed].start) ci = o.selFixed;
      if (ci < 0) { var alw = []; ss.forEach(function (x, i) { if (!x.start) alw.push(i); }); if (alw.length) ci = alw[selIndex(now, alw.length)]; }
      B['s-cands'] = ss.map(function (x, i) { return '<p><strong>' + esc(x.name) + '</strong>' + (i === ci ? ' (지금 후보)' : x.start ? ' (기간 한정)' : '') + '</p>' + candTable(x); }).join('\n');
    } else if (st.source === 'live' && o.sel && Array.isArray(o.sel.candidates)) {
      var g = { myth: [], legend: [], hero: [] }, key = { '신화': 'myth', '전설': 'legend', '영웅': 'hero' };
      o.sel.candidates.forEach(function (c) { var m = String(c).match(/^\s*(신화|전설|영웅)\s*·\s*(.*)$/); if (m) g[key[m[1]]].push(m[2]); });
      B['s-cands'] = '<p><strong>' + esc(o.sel.name || '이번 후보') + '</strong> (이 게시 버전의 후보)</p>' + candTable(g);
    } else {
      var sets = o.selSets || DEFAULT.selSets, cur = selIndex(now, sets.length);
      B['s-cands'] = sets.map(function (s, i) { return '<p><strong>' + esc(s.name) + '</strong>' + (i === cur ? ' (이번 달)' : '') + '</p>' + candTable(s); }).join('\n');
    }
    // 3. 장신구 뽑기
    var A = o.accessory, sum = 0; A.forEach(function (a) { sum += a.pct; });
    B['a-grade'] = table(['등급', '가중치(합계 10,000)', '확률'], A.map(function (a) { return [esc(a.name), n0(a.pct * 100), pct(a.pct)]; }).concat([['합계', n0(sum * 100), pct(sum)]]));
    B['a-item'] = table(['등급', '등급 확률', '장신구 1종당 확률(등급 확률 ÷ 28)'], A.map(function (a) { return [esc(a.name), pct(a.pct), pct(a.pct / 28, 4)]; }));
    var ten = A.map(function (a, i) { return [esc(a.name), pct(i === 0 ? 0 : i === 1 ? a.pct + A[0].pct : a.pct)]; });
    ten.push(['합계', pct(sum)]);
    B['a-ten'] = table(['등급', '10번째 확률(앞의 9개가 모두 일반일 때)'], ten);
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

  var api = { DEFAULT: DEFAULT, TIER: TIER, valid: valid, fromBundle: fromBundle, fromSnapshot: fromSnapshot, selIndex: selIndex, render: render, fill: fill, sync: sync, defaultSnapshot: defaultSnapshot, kst: kst };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HHOdds = api;

  // ── 브라우저: 미리 그려 둔 표를 실시간 → 사본 순으로 새로 칠함(둘 다 안 되면 그대로 둠) ──
  if (typeof document === 'undefined' || !document.querySelector('[data-odds]')) return;
  var CFG = root.HH_ODDS || {};
  function apply(st) {
    var r = render(st, Date.now());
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
    return fetch('odds.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(fromSnapshot).catch(function () { return null; });
  }).then(function (st) { if (st) apply(st); });
})(typeof window !== 'undefined' ? window : this);
