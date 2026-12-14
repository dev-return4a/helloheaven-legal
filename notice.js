// 헬로 헤븐 공지사항(2026-12-07 공지 통합): 관리자 화면에서 올린 같은 공지(서버 news 표)를 그대로 보여 줌. 로그인 없이 열람.
// 1) 실시간: Supabase 공개 읽기(게시 · 기간 안 · 게시 위치 '홈페이지'만 — DB 정책이 임시 저장 · 예약 전 · 게시 종료 글을 막음). 게임 진행 API(Cloud Run)와 따로 동작.
//    실시간 읽기가 되면 그 결과만 씀(사본과 섞지 않음 — 서버에서 사라진 글은 바로 안 보임).
// 2) 대비: 같은 폴더의 notices.json(빌드 때 · 30분마다 자동으로 새로 만든 정적 사본) — 서버가 멈춰도 마지막으로 게시된 공지는 보임.
//    사본을 쓸 때도 기간(starts_at · ends_at)을 브라우저가 다시 확인 — 게시 기간이 끝난 글 · 아직 시작 전인 글은 거름(2026-12-07 캐시 노출 점검).
// 순수 함수(HHNotice.*)는 node 시험(Site/test/notice_cache_test.mjs)과 사본 갱신(tools/notices-sync.mjs)이 같이 씀.
(function (root) {
  var CAT = { general: '일반 공지', maint: '시스템 점검', update: '업데이트', event: '이벤트', urgent: '긴급 공지' };
  // 서버 · 사본 공통 읽기 칸(starts_at · ends_at 은 사본에서 기간을 다시 거르는 데 필요)
  var SELECT = 'id,title,body,image,link_url,category,pinned,created_at,starts_at,ends_at,updated_at,lang,platform';
  var QUERY = '/rest/v1/news?select=' + SELECT + '&kind=eq.notice&places=cs.%7Bsite%7D&order=pinned.desc,sort.asc,created_at.desc&limit=200';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function link(s) { return esc(s).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>'); }
  function when(n) { return n.starts_at || n.created_at || ''; }
  function day(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; d = new Date(d.getTime() + 9 * 3600000); return d.toISOString().slice(0, 10).replace(/-/g, '.'); }
  function ms(iso) { if (iso == null || iso === '') return null; var t = new Date(iso).getTime(); return isNaN(t) ? NaN : t; }
  /** 지금 보여도 되는 글인가: 시작 전(starts_at > now) · 끝남(ends_at <= now) · 날짜를 못 읽음 → 안 보임. 서버 정책(news_read)과 같은 기준. */
  function visible(n, now) {
    if (!n || typeof n !== 'object') return false;
    var t = now == null ? Date.now() : +now, s = ms(n.starts_at), e = ms(n.ends_at);
    if (s !== null && !(s <= t)) return false;
    if (e !== null && !(e > t)) return false;
    return true;
  }
  /** 사본 { at, rows } (또는 옛 형식 = 배열)에서 지금 보일 글만. */
  function fromSnapshot(snap, now) {
    var rows = snap && (Array.isArray(snap) ? snap : snap.rows);
    return (Array.isArray(rows) ? rows : []).filter(function (n) { return visible(n, now); });
  }
  /** 실시간 결과(배열이면 그것만) → 아니면 사본. 실시간에도 같은 기간 확인을 한 번 더(서버 시각과 어긋나도 안전한 쪽). */
  function choose(liveRows, snap, now) {
    if (Array.isArray(liveRows)) return { rows: liveRows.filter(function (n) { return visible(n, now); }), live: true };
    return { rows: fromSnapshot(snap, now), live: false, at: snap && !Array.isArray(snap) ? snap.at : '' };
  }
  /** 사본 갱신(30분마다): 서버 결과로 사본을 통째로 바꿈(사라진 글 제거). 서버를 못 읽으면 예전 사본에서 기간이 끝난 글만 빼서 유지.
   *  돌려줌: { snap: 새 사본 또는 null(안 바꿈), msg }. 네트워크 없이 시험하려고 fetch 를 받음. */
  function sync(opt) {
    var prev = opt.prev || null, now = opt.now == null ? Date.now() : +opt.now, iso = new Date(now).toISOString();
    var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    var keepPrev = function (why) {
      if (!prev) return { snap: null, msg: '공지 사본: ' + why + ' (사본 없음)' };
      var rows = Array.isArray(prev) ? prev : (prev.rows || []), kept = rows.filter(function (n) { return visible(n, now); });
      if (kept.length === rows.length && !Array.isArray(prev)) return { snap: null, msg: '공지 사본: ' + why + ' (예전 사본 유지)' };
      return { snap: { at: Array.isArray(prev) ? iso : prev.at || iso, rows: kept }, msg: '공지 사본: ' + why + ' — 기간 끝난 ' + (rows.length - kept.length) + '건만 뺌' };
    };
    return opt.fetch(opt.url + QUERY, { headers: { apikey: opt.key, Authorization: 'Bearer ' + opt.key } }).then(function (r) {
      if (!r.ok) return keepPrev('읽기 실패 ' + r.status);
      return r.json().then(function (rows) {
        if (!Array.isArray(rows)) return keepPrev('응답 형식 이상');
        rows = rows.filter(function (n) { return visible(n, now); });
        if (prev && !Array.isArray(prev) && same(prev.rows, rows)) return { snap: null, msg: '공지 사본: 바뀐 것 없음' };
        return { snap: { at: iso, rows: rows }, msg: '공지 사본: ' + rows.length + '건 저장' };
      });
    }, function (e) { return keepPrev('연결 실패 ' + (e && e.message || e)); });
  }
  // 언어별 글(2026-12-14 영어 · 일본어 쪽): 공지는 news.lang 이 그 쪽 언어인 글만 보여 줌(관리자에서 언어별로 올림). 번역 글이 없으면 한국어 공지로 가는 길을 둠.
  var TX = {
    ko: { cat: CAT, title: '공지사항', all: '전체', pin: '고정', empty: '등록된 공지가 없어요.', gone: '없거나 게시가 끝난 공지예요.', back: '목록으로',
      posted: '게시일 ', written: ' · 작성일 ', link: '관련 링크 보기', site: '헬로 헤븐 공지사항',
      note: function (at) { return '지금은 저장된 공지를 보여 드리고 있어요' + (at ? '(' + at + ' 기준)' : '') + '.'; } },
    en: { cat: { general: 'Notice', maint: 'Maintenance', update: 'Update', event: 'Event', urgent: 'Urgent' }, title: 'News', all: 'All', pin: 'Pinned',
      empty: 'No news in English yet.', ko: 'See the latest news in Korean', gone: 'This notice does not exist or is no longer posted.', back: 'Back to list',
      posted: 'Posted ', written: ' · Written ', link: 'Open related link', site: 'Hello Heaven News',
      note: function (at) { return 'Showing saved news' + (at ? ' (as of ' + at + ')' : '') + '.'; } },
    ja: { cat: { general: 'お知らせ', maint: 'メンテナンス', update: 'アップデート', event: 'イベント', urgent: '緊急' }, title: 'お知らせ', all: 'すべて', pin: '固定',
      empty: '日本語のお知らせはまだありません。', ko: '最新のお知らせ（韓国語）を見る', gone: 'このお知らせは存在しないか、掲載が終了しました。', back: '一覧に戻る',
      posted: '掲載日 ', written: ' · 作成日 ', link: '関連リンクを開く', site: 'ハローヘブン お知らせ',
      note: function (at) { return '現在は保存済みのお知らせを表示しています' + (at ? '（' + at + '時点）' : '') + '。'; } }
  };
  function list(rows, cat, lang) {
    var X = TX[lang] || TX.ko, C = X.cat;
    var tabs = '<div class="ntabs"><a href="notice.html"' + (!cat ? ' class="on"' : '') + '>' + X.all + '</a>' + Object.keys(C).map(function (k) { return '<a href="notice.html?cat=' + k + '"' + (cat === k ? ' class="on"' : '') + '>' + C[k] + '</a>'; }).join('') + '</div>';
    var rs = rows.filter(function (n) { return !cat || n.category === cat; });
    var items = rs.length ? rs.map(function (n) {
      return '<a class="nrow' + (n.pinned ? ' pin' : '') + '" href="notice.html?id=' + encodeURIComponent(n.id) + '"><span class="ncat c-' + esc(n.category || 'general') + '">' + esc(C[n.category] || C.general) + '</span>' +
        '<span class="nt">' + (n.pinned ? '<b class="npin">' + X.pin + '</b> ' : '') + esc(n.title) + '</span><span class="nd">' + day(when(n)) + '</span></a>';
    }).join('') : '<p class="nempty">' + X.empty + (X.ko && !rows.length ? ' <a href="../notice.html" lang="ko" hreflang="ko">' + X.ko + '</a>' : '') + '</p>';
    return '<h1>' + X.title + '</h1>' + tabs + '<div class="nlist">' + items + '</div>';
  }
  function view(n, lang) {
    var X = TX[lang] || TX.ko, C = X.cat;
    if (!n) return '<h1>' + X.title + '</h1><p class="nempty">' + X.gone + '</p><p><a class="btn" href="notice.html">' + X.back + '</a></p>';
    var meta = '<p class="nmeta"><span class="ncat c-' + esc(n.category || 'general') + '">' + esc(C[n.category] || C.general) + '</span> ' + X.posted + day(when(n)) + (n.created_at && day(n.created_at) !== day(when(n)) ? X.written + day(n.created_at) : '') + '</p>';
    var img = n.image && /^https:\/\//.test(n.image) ? '<p><img class="nimg" src="' + esc(n.image) + '" alt="" loading="lazy" onerror="this.parentNode.remove()"></p>' : '';
    var body = esc(n.body || '').split(/\r?\n/).map(function (l) { return l ? link(l) : ''; }).join('<br>');
    var lk = n.link_url && /^https:\/\//.test(n.link_url) ? '<p><a class="btn" href="' + esc(n.link_url) + '" target="_blank" rel="noopener">' + X.link + '</a></p>' : '';
    return '<h1 class="ntitle">' + esc(n.title) + '</h1>' + meta + img + '<div class="nbody">' + body + '</div>' + lk + '<p><a class="btn line" href="notice.html">' + X.back + '</a></p>';
  }
  /** 화면 전체(순수): 고른 결과 → { html, title, note }. lang = 'ko'(기본) · 'en' · 'ja' — 그 언어(news.lang)의 글만. */
  function page(res, id, cat, lang) {
    lang = TX[lang] ? lang : 'ko'; var X = TX[lang];
    var rows = (res.rows || []).filter(function (n) { return (n.lang || 'ko') === lang; });
    var one = id ? rows.filter(function (n) { return String(n.id) === String(id); })[0] : null;
    return {
      html: id ? view(one, lang) : list(rows, X.cat[cat] ? cat : '', lang),
      title: one ? one.title + ' | ' + X.site : '',
      note: res.live ? '' : X.note(res.at ? day(res.at) : '')
    };
  }
  var api = { CAT: CAT, TX: TX, SELECT: SELECT, QUERY: QUERY, visible: visible, fromSnapshot: fromSnapshot, choose: choose, sync: sync, list: list, view: view, page: page, day: day };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HHNotice = api;

  // ── 브라우저 ──
  if (typeof document === 'undefined') return;
  var box = document.getElementById('notice-box') || document.getElementById('notice-app'); if (!box) return;   // notice-box = 언어 전환 줄 아래 칸(2026-12-14)
  var CFG = root.HH_NOTICE || {};
  var live = Promise.resolve(null);
  if (CFG.url && CFG.key) {
    var ctl = root.AbortController ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 6000);
    live = fetch(CFG.url + QUERY, { headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  live.then(function (rows) {
    if (Array.isArray(rows)) return choose(rows, null);
    return fetch((CFG.base || '') + 'notices.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (s) { return choose(null, s); });
  }).then(function (res) {
    var qs = new URLSearchParams(location.search), p = page(res, qs.get('id'), qs.get('cat'), CFG.lang);
    box.innerHTML = p.html; if (p.title) document.title = p.title;
    if (p.note) { var e = document.createElement('p'); e.className = 'nnote'; e.textContent = p.note; box.appendChild(e); }
  });
})(typeof window !== 'undefined' ? window : this);
