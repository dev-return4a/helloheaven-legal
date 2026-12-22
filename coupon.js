// 헬로 헤븐 공식 홈페이지 — 무료 이벤트 쿠폰 등록(2026-12-15, 서버 = Server/api/coupon_web.js · 0060). 의존성 없음.
// 1단계: 플레이어 코드 + 쿠폰 코드 → POST {API}/coupon/web/start → 응답은 늘 같음(플레이어 · 쿠폰이 맞을 때만 게임 우편으로 6자리 인증번호, 10분)
// 2단계: 인증번호 → POST {API}/coupon/web/verify → r 0 받음(보상 = 게임 우편) · 2 이미 받음 · 3 선착순 끝 · 1 지금 받을 수 없음 · invalid(left) · 429
// 표(ticket)는 이 쪽 메모리에만 둠(주소 · 저장소 · 쿠키에 남기지 않음). 쿠키 · 인증 머리말 없이 보냄(credentials: 'omit').
// 무료 이벤트 쿠폰 전용 — 결제 · 유료 상품 · 앱 밖 구매 안내 없음. Android · iOS 모두 같은 게임 우편으로 받음.
// 순수 함수(HHCoupon.*)는 node 로 시험할 수 있음(Site/build.js 가 글자(TX)로 기본 화면을 그림).
(function (root) {
  var PLAYER_RX = /^[0-9A-Za-z]{6,12}$/, CODE_RX = /^[A-Z0-9]{4,20}$/, OTP_RX = /^[0-9]{6}$/;
  var TX = {
    ko: { title: '쿠폰 등록',
      lead: '무료 이벤트 쿠폰 전용 등록 화면이에요. 공지 · 이벤트에서 안내한 무료 쿠폰 중 웹 등록이 열린 쿠폰만 등록할 수 있어요.',
      mailNote: '보상은 게임 우편함으로 보내 드려요(Android · iOS 모두 같은 게임 우편).',
      player: '플레이어 코드', playerHint: '게임 안 프로필(설정 > 계정 위쪽 프로필 줄)이나 친구 창의 ‘내 코드’에서 확인할 수 있어요.',
      code: '쿠폰 코드', send: '인증번호 받기',
      sent: '조건이 맞으면 게임 우편함으로 6자리 인증번호를 보냈어요. 10분 안에 아래에 입력해 주세요.',
      sentHint: '우편이 오지 않으면 플레이어 코드 · 쿠폰 코드를 다시 확인해 주세요(이미 받은 쿠폰 · 등록할 수 없는 쿠폰이면 우편이 가지 않아요).',
      otp: '인증번호(6자리)', redeem: '쿠폰 등록', restart: '처음부터 다시',
      r0: '쿠폰을 등록했어요. 게임 우편함에서 보상을 받아 주세요.', r2: '이미 받은 쿠폰이에요.', r3: '선착순 수량이 모두 끝난 쿠폰이에요.',
      r1: '지금은 받을 수 없는 쿠폰이에요. 등록 기간과 대상을 확인해 주세요.',
      invalid: function (n) { return '인증번호가 맞지 않거나 만료됐어요. (남은 횟수 ' + n + '번)'; },
      expired: '인증번호가 만료됐거나 입력 횟수를 넘었어요. 처음부터 다시 해 주세요.',
      busy: '요청이 많아요. 잠시 뒤 다시 해 주세요.', bad: '입력한 코드 형식을 확인해 주세요.',
      badPlayer: '플레이어 코드는 영문 · 숫자 6~12자예요.', badCode: '대문자와 숫자를 공백 없이 정확히 입력해 주세요.', badOtp: '인증번호 6자리 숫자를 넣어 주세요.',
      off: '지금은 쿠폰 등록을 쓸 수 없어요(점검 중이거나 준비 중). 잠시 뒤 다시 해 주세요.', net: '연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요.',
      wait: '보내는 중…', soon: '공식 홈페이지 쿠폰 등록은 준비 중이에요.',
      rules: ['계정마다 같은 쿠폰은 한 번만 받을 수 있어요.', '인증번호는 10분 동안, 5번까지 입력할 수 있어요.', '요청하지 않은 인증번호 우편을 받았다면 무시해 주세요. 인증번호는 누구에게도 알려 주지 마세요.'],
      noscript: '쿠폰을 등록하려면 자바스크립트를 켜 주세요.', link: '무료 이벤트 쿠폰은 공식 홈페이지 [쿠폰 등록](coupon.html) 화면에서도 등록할 수 있어요(웹 등록이 열린 쿠폰만 · 보상은 게임 우편).' },
    en: { title: 'Redeem a Coupon',
      lead: 'This page is only for free event coupons. You can redeem free coupons announced in our news and events if web redemption is open for them.',
      mailNote: 'Rewards are sent to your in-game mailbox (the same game mail on both Android and iOS).',
      player: 'Player code', playerHint: 'You can find it on your in-game profile (the profile row at the top of Settings > Account) or as “My Code” in the Friends window.',
      code: 'Coupon code', send: 'Get verification code',
      sent: 'If the details match, a 6-digit verification code has been sent to your in-game mailbox. Enter it below within 10 minutes.',
      sentHint: 'If no mail arrives, please check your player code and coupon code (no mail is sent for coupons you have already redeemed or that cannot be redeemed).',
      otp: 'Verification code (6 digits)', redeem: 'Redeem', restart: 'Start over',
      r0: 'Your coupon has been redeemed. Please collect your reward from the in-game mailbox.', r2: 'You have already redeemed this coupon.', r3: 'This first-come, first-served coupon has run out.',
      r1: 'This coupon cannot be redeemed right now. Please check its period and eligibility.',
      invalid: function (n) { return 'The verification code is incorrect or has expired. (' + n + ' tries left)'; },
      expired: 'The verification code has expired or too many attempts were made. Please start over.',
      busy: 'Too many requests. Please try again in a little while.', bad: 'Please check the format of the codes you entered.',
      badPlayer: 'Player codes are 6 to 12 letters or numbers.', badCode: 'Enter the code exactly as shown, using uppercase letters and digits without spaces.', badOtp: 'Please enter the 6-digit verification code.',
      off: 'Coupon redemption is not available right now (maintenance or not yet open). Please try again later.', net: 'Connection problem. Please try again in a little while.',
      wait: 'Sending…', soon: 'Coupon redemption on the official website is coming soon.',
      rules: ['Each account can redeem the same coupon only once.', 'The verification code is valid for 10 minutes and can be entered up to 5 times.', 'If you received a verification mail you did not request, please ignore it. Never share your verification code with anyone.'],
      noscript: 'Please turn on JavaScript to redeem a coupon.', link: 'Free event coupons can also be redeemed on the official website’s [Redeem a Coupon](coupon.html) page (only coupons open for web redemption; rewards arrive as in-game mail).' },
    ja: { title: 'クーポン登録',
      lead: '無料イベントクーポン専用の登録ページです。お知らせ・イベントでご案内した無料クーポンのうち、Web登録が可能なクーポンのみ登録できます。',
      mailNote: '報酬はゲーム内のメールボックスにお送りします（Android・iOSとも同じゲーム内メール）。',
      player: 'プレイヤーコード', playerHint: 'ゲーム内のプロフィール（設定 > アカウント上部のプロフィール欄）またはフレンド画面の「マイコード」で確認できます。',
      code: 'クーポンコード', send: '認証番号を受け取る',
      sent: '条件に合う場合、ゲーム内のメールボックスに6桁の認証番号をお送りしました。10分以内に下に入力してください。',
      sentHint: 'メールが届かない場合は、プレイヤーコード・クーポンコードをご確認ください（受け取り済みのクーポンや登録できないクーポンの場合はメールが届きません）。',
      otp: '認証番号（6桁）', redeem: 'クーポンを登録', restart: '最初からやり直す',
      r0: 'クーポンを登録しました。ゲーム内のメールボックスから報酬を受け取ってください。', r2: 'すでに受け取ったクーポンです。', r3: '先着順の受付が終了したクーポンです。',
      r1: '現在は受け取れないクーポンです。登録期間と対象をご確認ください。',
      invalid: function (n) { return '認証番号が正しくないか、有効期限が切れています。（残り' + n + '回）'; },
      expired: '認証番号の有効期限が切れたか、入力回数の上限を超えました。最初からやり直してください。',
      busy: 'リクエストが集中しています。しばらくしてからもう一度お試しください。', bad: '入力したコードの形式をご確認ください。',
      badPlayer: 'プレイヤーコードは英数字6～12文字です。', badCode: '半角英大文字と数字を空白なしで正確に入力してください。', badOtp: '6桁の認証番号を入力してください。',
      off: '現在クーポン登録はご利用いただけません（メンテナンス中または準備中）。しばらくしてからお試しください。', net: '接続が不安定です。しばらくしてからもう一度お試しください。',
      wait: '送信中…', soon: '公式サイトでのクーポン登録は準備中です。',
      rules: ['同じクーポンは1アカウントにつき1回のみ受け取れます。', '認証番号の有効期限は10分で、入力は5回までです。', '心当たりのない認証番号メールが届いた場合は無視してください。認証番号は誰にも教えないでください。'],
      noscript: 'クーポンを登録するには JavaScript を有効にしてください。', link: '無料イベントクーポンは、公式サイトの[クーポン登録](coupon.html)ページでも登録できます（Web登録が可能なクーポンのみ・報酬はゲーム内メール）。' }
  };
  function tx(lang) { return TX[lang] || TX.ko; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /** 플레이어 코드만 정리하고 쿠폰 코드는 입력값 그대로 검사한다. */
  function norm(player, code) { return { player: String(player == null ? '' : player).replace(/[\s-]+/g, ''), code: typeof code === 'string' ? code : '' }; }
  /** 1단계 입력 확인 → null(통과) 또는 문구 키. */
  function check1(player, code) { var n = norm(player, code); return !PLAYER_RX.test(n.player) ? 'badPlayer' : !CODE_RX.test(n.code) ? 'badCode' : null; }
  function cleanOtp(otp) { return String(otp == null ? '' : otp).replace(/\D+/g, ''); }
  function apiBase(api) { var a = String(api || '').trim().replace(/\/+$/, ''); return /^https?:\/\/[^\s]+$/.test(a) ? a : ''; }
  function post(url, body) { return { url: url, init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', mode: 'cors' } }; }
  function startReq(api, player, code) { var n = norm(player, code); return post(apiBase(api) + '/coupon/web/start', { player: n.player, code: n.code }); }
  function verifyReq(api, ticket, otp) { return post(apiBase(api) + '/coupon/web/verify', { ticket: String(ticket || ''), otp: cleanOtp(otp) }); }
  /** 서버 응답 → { text, kind: 'ok'|'err', step: 1(처음부터)|2(인증번호 다시)|0(끝) , ticket? }. step = 'start' | 'verify'. status 0 = 연결 실패. */
  function result(step, status, body, lang) {
    var X = tx(lang); body = body || {};
    if (status === 429) return { text: X.busy, kind: 'err', step: step === 'start' ? 1 : 2 };
    if (status === 400) return { text: X.bad, kind: 'err', step: step === 'start' ? 1 : 2 };
    if (status === 503 || status === 404 || status === 403) return { text: X.off, kind: 'err', step: step === 'start' ? 1 : 2 };
    if (status !== 200) return { text: X.net, kind: 'err', step: step === 'start' ? 1 : 2 };
    if (step === 'start') return body.ok && typeof body.ticket === 'string' ? { text: X.sent, kind: 'ok', step: 2, ticket: body.ticket, ttl: body.ttl || 600 } : { text: X.net, kind: 'err', step: 1 };
    if (body.ok && typeof body.r === 'number') {
      if (body.r === 0) return { text: X.r0, kind: 'ok', step: 0 };
      if (body.r === 2) return { text: X.r2, kind: 'err', step: 0 };
      if (body.r === 3) return { text: X.r3, kind: 'err', step: 0 };
      return { text: X.r1, kind: 'err', step: 0 };
    }
    if (body.error === 'invalid') { var left = Math.max(0, Number(body.left) || 0); return left > 0 ? { text: X.invalid(left), kind: 'err', step: 2 } : { text: X.expired, kind: 'err', step: 1 }; }
    return { text: X.net, kind: 'err', step: 2 };
  }
  /** 기본 화면(빌드 때 그림 — 자바스크립트 없이도 안내는 보임). on = API 주소가 있음. */
  function catalog(lang) {
    var words = {
      ko:['출시 환영','스튜디오 선물','','기한 없음','12월 31일까지','다이아','보물 뽑기권','금화','행동력','선택','선택됨','쿠폰 선택','게임 우편으로 인증하고 보상을 받으세요.','인증번호는 1분 간격으로 요청할 수 있어요.'],
      en:['Welcome gift','Studio gift','','No expiry','Through Dec 31','Diamonds','Treasure tickets','Gold','Energy','Select','Selected','Choose a coupon','Verify your code and collect rewards in your game mailbox.','Wait one minute between code requests.'],
      ja:['リリース記念','スタジオギフト','','期限なし','12月31日まで','ダイヤ','宝物ガチャ券','金貨','行動力','選択','選択中','クーポンを選択','ゲーム内メールで認証して報酬を受け取れます。','認証番号の再送には1分間お待ちください。']
    }[lang || 'ko'];
    var items = [['WELCOME2026',300,5],['RETURNJ','3,000',30,5]];
    function reward(i,n) {
      return '<span><img width="26" height="26" src="img/'+['meta_diamond','meta_ticket','ui_coin','meta_stamina'][i]+'.webp" alt="'+words[5+i]+'" title="'+words[5+i]+'">'+n+'</span>';
    }
    return '<p class="cpw-lead">'+words[12]+' '+words[13]+'</p><div class="coupons" role="group" aria-label="'+words[11]+'">'+items.map(function(row,i){
      var k=i===1?2:0;
      var cards=row[3]?'<span class="all-races">'+({ko:'마물 카드 7종 각 5장',en:'5 cards per monster type (7 types)',ja:'魔物カード全7種 各5枚'}[lang||'ko'])+'</span>':'';
      return '<button type="button" class="voucher" data-code="'+row[0]+'" aria-pressed="false"><span class="gift-title">'+words[i]+'</span><b>'+row[0]+'</b><span class="loot">'+reward(k,row[1])+reward(k+1,row[2])+'</span>'+cards+'<small>'+words[3]+'</small><span class="pick">'+words[9]+'</span><span class="picked">✓ '+words[10]+'</span></button>';
    }).join('')+'</div>';
  }
  function markup(lang, on) {
    var X = tx(lang), dis = on ? '' : ' disabled';
    return '<h1>' + esc(X.title) + '</h1>' +
      (on ? catalog(lang) : '<p class="cpw-lead">'+esc(X.lead)+'</p>') +
      (on ? '' : '<p class="cpw-msg cpw-soon" role="status">' + esc(X.soon) + '</p>') +
      '<form id="cpw-f1" class="cpw-form" novalidate>' +
        '<label for="cpw-player">' + esc(X.player) + '</label><input id="cpw-player" name="player" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16"' + dis + '>' +
        '<p class="cpw-hint">' + esc(X.playerHint) + '</p>' +
        '<label for="cpw-code">' + esc(X.code) + '</label><input id="cpw-code" name="code" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24"' + dis + '>' +
        '<div id="copy-area" hidden><button type="button" id="copy-code">'+({ko:'코드 복사',en:'Copy code',ja:'コードをコピー'}[lang||'ko'])+'</button><span role="status" id="copy-status"></span></div>' +
        '<p class="cpw-btns"><button class="btn" type="submit"' + dis + '>' + esc(X.send) + '</button></p>' +
      '</form>' +
      '<form id="cpw-f2" class="cpw-form" novalidate hidden>' +
        '<p class="cpw-sent">' + esc(X.sent) + '</p><p class="cpw-hint">' + esc(X.sentHint) + '</p>' +
        '<label for="cpw-otp">' + esc(X.otp) + '</label><input id="cpw-otp" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}">' +
        '<p class="cpw-btns"><button class="btn" type="submit">' + esc(X.redeem) + '</button> <button class="btn btn-ghost" type="button" id="cpw-restart">' + esc(X.restart) + '</button></p>' +
      '</form>' +
      '<p id="cpw-msg" class="cpw-msg" role="status" aria-live="polite" hidden></p>' +
      '<p class="cpw-btns" id="cpw-again" hidden><button class="btn btn-ghost" type="button">' + esc(X.restart) + '</button></p>' +
      '<ul class="cpw-rules">' + X.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<noscript><p>' + esc(X.noscript) + '</p></noscript>';
  }
  var api = { TX: TX, norm: norm, check1: check1, cleanOtp: cleanOtp, apiBase: apiBase, startReq: startReq, verifyReq: verifyReq, result: result, markup: markup, PLAYER_RX: PLAYER_RX, CODE_RX: CODE_RX, OTP_RX: OTP_RX };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HHCoupon = api;

  // ── 브라우저 ──
  if (typeof document === 'undefined') return;
  var CFG = root.HH_COUPON || {}, BASE = apiBase(CFG.api), X = tx(CFG.lang);
  var f1 = document.getElementById('cpw-f1'), f2 = document.getElementById('cpw-f2'), msg = document.getElementById('cpw-msg'), again = document.getElementById('cpw-again');
  if (!f1 || !f2 || !msg) return;
  if (!BASE) { Array.prototype.forEach.call(f1.querySelectorAll('input,button'), function (e) { e.disabled = true; }); return; }
  var ticket = null, busy = false;
  var list = document.querySelector && document.querySelector('.coupons');
  if (list) {
    var copyArea=document.getElementById('copy-area'), copyStatus=document.getElementById('copy-status');
    document.getElementById('copy-code').addEventListener('click',async function(){
      var value=f1.code.value;
      if(!CODE_RX.test(value))return;
      try {
        await navigator.clipboard.writeText(value);
        copyStatus.textContent=({ko:'복사했어요',en:'Copied',ja:'コピーしました'})[CFG.lang||'ko'];
      } catch (e) {
        f1.code.select();
        copyStatus.textContent=({ko:'선택한 코드를 복사하세요',en:'Copy the selected text',ja:'選択したコードをコピーしてください'})[CFG.lang||'ko'];
      }
    });
    var cards = list.querySelectorAll('.voucher');
    function sync() {
      var code = norm('', f1.code.value).code;
      copyArea.hidden=!CODE_RX.test(code);
      copyStatus.textContent='';
      cards.forEach(function(card) {
        card.setAttribute('aria-pressed',String(code === card.dataset.code));
      });
    }
    sync();
    f1.code.addEventListener('input', sync);
    cards.forEach(function(card) {
      card.addEventListener('click', function() {
        if (busy || f1.hidden) return;
        f1.code.value = card.dataset.code;
        sync(); say('', '');
        (f1.player.value ? f1.code : f1.player).focus();
        f1.scrollIntoView({block:'center'});
      });
    });
  }
  function say(t, kind) { msg.textContent = t || ''; msg.hidden = !t; msg.className = 'cpw-msg' + (kind ? ' cpw-' + kind : ''); }
  function show(step) {   // 1 = 처음 · 2 = 인증번호 · 0 = 끝(결과만)
    if (list) list.hidden = step !== 1;
    f1.hidden = step !== 1; f2.hidden = step !== 2; if (again) again.hidden = step !== 0;
    if (step !== 2) { ticket = null; f2.otp.value = ''; }
    if (step === 1) f1.player.focus(); else if (step === 2) f2.otp.focus();
  }
  function send(req) {
    var ctl = root.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
    if (ctl) req.init.signal = ctl.signal;
    return fetch(req.url, req.init).then(function (r) { return r.json().catch(function () { return null; }).then(function (b) { return { status: r.status, body: b }; }); }, function () { return { status: 0, body: null }; })
      .then(function (x) { clearTimeout(tm); return x; });
  }
  function lock(form, on) { busy = on; Array.prototype.forEach.call(form.querySelectorAll('button'), function (b) { b.disabled = on; }); }
  f1.addEventListener('submit', function (ev) {
    ev.preventDefault(); if (busy) return;
    var bad = check1(f1.player.value, f1.code.value); if (bad) { say(X[bad], 'err'); return; }
    lock(f1, true); say(X.wait, '');
    send(startReq(BASE, f1.player.value, f1.code.value)).then(function (x) {
      lock(f1, false); var r = result('start', x.status, x.body, CFG.lang);
      if (r.ticket) { show(2); ticket = r.ticket; say('', ''); } else say(r.text, r.kind);
    });
  });
  f2.addEventListener('submit', function (ev) {
    ev.preventDefault(); if (busy || !ticket) return;
    var otp = cleanOtp(f2.otp.value); if (!OTP_RX.test(otp)) { say(X.badOtp, 'err'); return; }
    lock(f2, true); say(X.wait, '');
    send(verifyReq(BASE, ticket, otp)).then(function (x) {
      lock(f2, false); var r = result('verify', x.status, x.body, CFG.lang);
      if (r.step !== 2) show(r.step); else { f2.otp.value = ''; f2.otp.focus(); }
      say(r.text, r.kind);
    });
  });
  document.getElementById('cpw-restart').addEventListener('click', function () { show(1); say('', ''); });
  if (again) again.querySelector('button').addEventListener('click', function () { show(1); say('', ''); });
})(typeof window !== 'undefined' ? window : this);
