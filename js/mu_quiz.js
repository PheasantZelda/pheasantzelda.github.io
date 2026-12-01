// 相性表推理ゲーム「誰の相性表？」メインスクリプト
(function () {
  const MAX_GUESSES = 5;
  const MAX_HINT_LEVEL = 4;

  // MATCHUP_DATA 内の番号順ファイタ一覧（計82体）
  const FIGHTER_KEYS = [
    'マリオ', 'ドンキーコング', 'リンク', 'サムス_ダークサムス', 'ヨッシー',
    'カービィ', 'フォックス', 'ピカチュウ', 'ルイージ', 'ネス',
    'キャプテン・ファルコン', 'プリン', 'ピーチ_デイジー', 'クッパ', 'アイスクライマー',
    'シーク', 'ゼルダ', 'ドクターマリオ', 'ピチュー', 'ファルコ',
    'マルス', 'ルキナ', 'こどもリンク', 'ガノンドロフ', 'ミュウツー',
    'ロイ', 'クロム', 'Mr.ゲーム&ウォッチ', 'メタナイト', 'ピット_ブラックピット',
    'ゼロスーツサムス', 'ワリオ', 'スネーク', 'アイク', 'ポケモントレーナー',
    'ディディーコング', 'リュカ', 'ソニック', 'デデデ', 'ピクミン＆オリマー',
    'ルカリオ', 'ロボット', 'トゥーンリンク', 'ウルフ', 'むらびと',
    'ロックマン', 'Wii Fit トレーナー', 'ロゼッタ＆チコ', 'リトルマック', 'ゲッコウガ',
    '格闘Mii', '剣術Mii', '射撃Mii', 'パルテナ', 'パックマン',
    'ルフレ', 'シュルク', 'クッパJr.', 'ダックハント', 'リュウ',
    'ケン', 'クラウド', 'カムイ', 'ベヨネッタ', 'インクリング',
    'リドリー', 'シモン_リヒター', 'キングクルール', 'しずえ', 'ガオガエン',
    'パックンフラワー', 'ジョーカー', '勇者', 'バンジョー＆カズーイ', 'テリー',
    'ベレトス', 'ミェンミェン', 'スティーブ', 'セフィロス', 'ホムヒカ',
    'カズヤ', 'ソラ'
  ];

  // 略称・ひらがな検索用辞書
  const EXTRA_KW = {
    ドンキーコング: 'どんきー dk',
    サムス_ダークサムス: 'さむす だーくさむす だむす ダムス',
    'キャプテン・ファルコン': 'cf ファルコン',
    ピーチ_デイジー: 'ぴーち でいじー',
    アイスクライマー: 'あいくら アイクラ',
    ドクターマリオ: 'どくまり ドクマリ',
    ガノンドロフ: 'がのん ガノン',
    'Mr.ゲーム&ウォッチ': 'げっち ゲッチ gw g&w げーむあんどわっち',
    ピット_ブラックピット: 'ぴっと ぶらぴ ブラピ ブラックピット',
    ゼロスーツサムス: 'ぜろさむ ゼロサム zss',
    ポケモントレーナー: 'ぽけとれ ポケトレ ゼニガメ フシギソウ リザードン',
    ディディーコング: 'でぃでぃー',
    'ピクミン＆オリマー': 'ぴくおり ピクオリ オリマー',
    ロボット: 'ろぼ ロボ rob',
    トゥーンリンク: 'とぅーん',
    'Wii Fit トレーナー': 'wii fit ふぃっとれ フィットレ',
    'ロゼッタ＆チコ': 'ろぜちこ ロゼチコ',
    リトルマック: 'まっく マック',
    格闘Mii: 'かくとうみー',
    剣術Mii: 'けんじゅつみー',
    射撃Mii: 'しゃげきみー',
    'クッパJr.': 'くっぱじゅにあ パジュニ',
    シモン_リヒター: 'しもん りひたー',
    キングクルール: 'きんくる キンクル クルール',
    ガオガエン: 'がおがえん ガエン',
    パックンフラワー: 'ぱっくん パックン',
    'バンジョー＆カズーイ': 'ばんかず バンカズ',
    ベレトス: 'べれと べれす ベレト ベレス',
    ミェンミェン: 'めん 麺 メンメン',
    スティーブ: 'すてぃーぶ マイクラ',
    ホムヒカ: 'ほむら ひかり ホムラ ヒカリ'
  };

  function displayName(key) {
    return key.replace('_', ' / ');
  }

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s\u3000・／\/_&＆.-]+/g, '');
  }

  function getImage(key) {
    if (typeof FIGHTER_IMAGES !== 'undefined' && FIGHTER_IMAGES[key]) {
      return FIGHTER_IMAGES[key];
    }
    return './img/common/icon-192x192.png';
  }

  function getPage(key) {
    if (typeof FIGHTER_PAGES !== 'undefined' && FIGHTER_PAGES[key]) {
      return FIGHTER_PAGES[key];
    }
    return './fighter.html';
  }

  function getFighterEraHint(idx) {
    if (idx < 24) return 'ファイタ番号 No.01〜26（64・DX参戦組）';
    if (idx < 53) return 'ファイタ番号 No.27〜56（X・for前半参戦組）';
    return 'ファイタ番号 No.57〜86（for後半・SP・DLC参戦組）';
  }

  // JST日付文字列（YYYY-MM-DD）と通算問題番号
  function getJstDateInfo() {
    const now = new Date();
    const jst = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000);
    const y = jst.getFullYear();
    const m = String(jst.getMonth() + 1).padStart(2, '0');
    const d = String(jst.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const epoch = Date.UTC(2026, 10, 1); // 2026-11-01 基準
    const cur = Date.UTC(y, jst.getMonth(), jst.getDate());
    const dayNum = Math.max(1, Math.floor((cur - epoch) / 86400000) + 1);
    return { dateStr, label: `${y}/${Number(m)}/${Number(d)}`, dayNum };
  }

  // 決定論的ハッシュで日替わり正解を決定（前日と被らないシャッフル）
  function pickDailyFighter(dateStr, pool) {
    let h = 2166136261;
    for (let i = 0; i < dateStr.length; i++) {
      h ^= dateStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % pool.length;
    return pool[idx];
  }

  // フリーモード問題の簡易難読化コード（?q=... 用、ネタバレ防止）
  function encodeQuizCode(fighterIdx, rateTier) {
    const payload = `${(fighterIdx + 37) * 13}:${rateTier}`;
    return btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeQuizCode(code) {
    try {
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
      const raw = atob(b64 + pad);
      const [numStr, rate] = raw.split(':');
      const idx = Number(numStr) / 13 - 37;
      if (Number.isInteger(idx) && idx >= 0 && idx < FIGHTER_KEYS.length) {
        return { idx, rate: rate || '1500-2702' };
      }
    } catch (_) {}
    return null;
  }

  function showToast(msg, variant) {
    const old = document.querySelector('.share-toast');
    if (old) old.remove();
    const d = document.createElement('div');
    d.className = 'share-toast' + (variant ? ' ' + variant : '');
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2500);
  }

  document.addEventListener('DOMContentLoaded', async function () {
    if (typeof MATCHUP_DATA === 'undefined') return;

    const tierCache = { '1500-2702': MATCHUP_DATA };
    let currentRate = '1500-2702';
    let currentData = MATCHUP_DATA;

    let mode = 'daily'; // 'daily' | 'free'
    let answerKey = '';
    let answerAnalysis = null;
    let hintLevel = 1; // 1..4
    let guesses = []; // [{ key, isCorrect, vsAnswerWr }]
    let finished = false;
    let won = false;
    let selectedCandidate = '';

    // DOM要素
    const modeDailyBtn = document.getElementById('mode-daily-btn');
    const modeFreeBtn = document.getElementById('mode-free-btn');
    const rateWrap = document.getElementById('muq-rate-wrap');
    const rateSelect = document.getElementById('muq-rate-select');
    const streakEl = document.getElementById('muq-streak');
    const totalEl = document.getElementById('muq-total');
    const rankBadgeEl = document.getElementById('muq-rank-badge');
    const attemptsEl = document.getElementById('muq-attempts');
    const hintBtn = document.getElementById('muq-hint-btn');
    const giveupBtn = document.getElementById('muq-giveup-btn');
    const nextFreeBtn = document.getElementById('muq-next-free-btn');
    const advListEl = document.getElementById('muq-adv-list');
    const disListEl = document.getElementById('muq-dis-list');
    const extraMetaEl = document.getElementById('muq-extra-meta');
    const historyEl = document.getElementById('muq-history');
    const feedbackBanner = document.getElementById('muq-feedback-banner');
    const resultPanel = document.getElementById('muq-result-panel');
    const resultBadge = document.getElementById('muq-result-badge');
    const answerImg = document.getElementById('muq-answer-img');
    const answerName = document.getElementById('muq-answer-name');
    const charaLink = document.getElementById('muq-chara-link');
    const postXBtn = document.getElementById('muq-post-x-btn');
    const shareUrlBtn = document.getElementById('muq-share-url-btn');
    const playFreeBtn = document.getElementById('muq-play-free-btn');
    const answerBarEl = document.getElementById('muq-answer-bar');
    const answerSlotEl = document.getElementById('muq-answer-slot');
    const answerSlotImg = document.getElementById('muq-answer-slot-img');
    const answerMainLabel = document.getElementById('muq-answer-main-label');
    const answerSubLabel = document.getElementById('muq-answer-sub-label');
    const openSheetBtn = document.getElementById('muq-open-sheet-btn');
    const mainSubmitBtn = document.getElementById('muq-main-submit-btn');
    const sheetBackdrop = document.getElementById('muq-sheet-backdrop');
    const sheetEl = document.getElementById('muq-sheet');
    const sheetClose = document.getElementById('muq-sheet-close');
    const submitBtn = document.getElementById('muq-submit-btn');
    const fighterGrid = document.getElementById('muq-fighter-grid');

    function openSheet() {
      if (finished) return;
      sheetBackdrop.classList.add('open');
      sheetEl.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function closeSheet() {
      sheetBackdrop.classList.remove('open');
      sheetEl.classList.remove('open');
      document.body.style.overflow = '';
    }

    function syncAnswerUI() {
      if (finished) {
        answerBarEl.style.display = 'none';
        return;
      }
      answerBarEl.style.display = 'flex';
      if (selectedCandidate) {
        const name = displayName(selectedCandidate);
        answerBarEl.classList.remove('is-waiting');
        answerBarEl.classList.add('is-ready');
        answerSlotImg.src = getImage(selectedCandidate);
        answerSlotImg.alt = name;
        answerSlotEl.classList.add('has-fighter');
        answerMainLabel.textContent = name;
        answerSubLabel.textContent = 'タップして別のファイタに変更';
        mainSubmitBtn.textContent = '回答する';
        submitBtn.disabled = false;
        submitBtn.textContent = `「${name}」で回答する`;
      } else {
        answerBarEl.classList.remove('is-ready');
        answerBarEl.classList.add('is-waiting');
        answerSlotEl.classList.remove('has-fighter');
        answerMainLabel.textContent = 'ファイタを選択する';
        answerSubLabel.textContent = 'タップしてアイコン一覧（全82体）から選択';
        mainSubmitBtn.textContent = '選ぶ';
        submitBtn.disabled = true;
        submitBtn.textContent = 'アイコンを選択してください';
      }
    }

    function selectCandidate(key) {
      if (!key || !currentData[key]) return;
      selectedCandidate = key;
      syncAnswerUI();
      fighterGrid.querySelectorAll('.muq-f-btn').forEach((b) => {
        b.classList.toggle('selected', b.getAttribute('data-key') === key);
      });
    }

    const validPool = FIGHTER_KEYS.filter((k) => currentData[k]);

    function getRankLabel() {
      const cost = Math.max(hintLevel - 1, guesses.filter((g) => !g.isCorrect).length);
      if (cost === 0) return 'S';
      if (cost === 1) return 'A';
      if (cost === 2) return 'B';
      return 'C';
    }

    function analyzeFighter(key, dataObj) {
      const mu = dataObj[key] || {};
      const entries = [];
      let totalBattles = 0;
      let weightedWins = 0;

      Object.keys(mu).forEach((opp) => {
        if (opp === key) return;
        const b = mu[opp].battles || 0;
        const wr = mu[opp].win_rate;
        if (typeof wr !== 'number') return;
        totalBattles += b;
        weightedWins += (b * wr) / 100;
        if (b >= 50) {
          entries.push({ opp, battles: b, wr });
        }
      });

      // 万一50戦以上が少ないレート帯の場合は全件対象
      const list = entries.length >= 12
        ? entries
        : Object.keys(mu)
            .filter((opp) => opp !== key && typeof mu[opp].win_rate === 'number')
            .map((opp) => ({ opp, battles: mu[opp].battles || 0, wr: mu[opp].win_rate }));

      const adv = list.slice().sort((a, b) => b.wr - a.wr).slice(0, 5);
      const dis = list.slice().sort((a, b) => a.wr - b.wr).slice(0, 5);

      const overallWr = totalBattles > 0 ? (weightedWins / totalBattles) * 100 : 50.0;
      const fIdx = FIGHTER_KEYS.indexOf(key);

      return {
        adv,
        dis,
        totalBattles,
        overallWr,
        eraHint: getFighterEraHint(fIdx >= 0 ? fIdx : 0)
      };
    }

    async function loadRateDataset(tier) {
      if (tierCache[tier]) {
        currentData = tierCache[tier];
        return;
      }
      try {
        const res = await fetch(`./js/data/matchup_data_${tier}.json`);
        if (res.ok) {
          tierCache[tier] = await res.json();
          currentData = tierCache[tier];
        }
      } catch (e) {
        console.error('レート帯データの読み込みに失敗しました:', e);
      }
    }

    function loadStatsDisplay() {
      const streak = Number(localStorage.getItem('muQuiz_streak') || '0');
      const total = Number(localStorage.getItem('muQuiz_total') || '0');
      streakEl.textContent = streak;
      totalEl.textContent = total;
    }

    function saveDailyState() {
      if (mode !== 'daily') return;
      const { dateStr } = getJstDateInfo();
      localStorage.setItem(
        'muQuiz_daily_' + dateStr,
        JSON.stringify({
          answerKey,
          hintLevel,
          guesses,
          finished,
          won
        })
      );
    }

    function recordWinStats(isWin) {
      if (isWin) {
        const total = Number(localStorage.getItem('muQuiz_total') || '0') + 1;
        localStorage.setItem('muQuiz_total', String(total));
      }
      if (mode === 'daily') {
        const { dateStr } = getJstDateInfo();
        const lastDate = localStorage.getItem('muQuiz_lastDailyDate');
        if (lastDate !== dateStr) {
          let streak = Number(localStorage.getItem('muQuiz_streak') || '0');
          if (isWin) {
            // 前日判定
            const prev = new Date(dateStr + 'T00:00:00Z');
            prev.setUTCDate(prev.getUTCDate() - 1);
            const yStr = prev.toISOString().slice(0, 10);
            streak = lastDate === yStr ? streak + 1 : 1;
          } else {
            streak = 0;
          }
          localStorage.setItem('muQuiz_streak', String(streak));
          localStorage.setItem('muQuiz_lastDailyDate', dateStr);
        }
      }
      loadStatsDisplay();
    }

    function buildFighterButtons() {
      fighterGrid.innerHTML = '';
      const guessedSet = new Set(guesses.map((g) => g.key));

      FIGHTER_KEYS.forEach((key) => {
        if (!currentData[key]) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'muq-f-btn' + (selectedCandidate === key ? ' selected' : '');
        btn.setAttribute('data-key', key);
        btn.title = displayName(key);
        btn.disabled = finished || guessedSet.has(key);

        const img = document.createElement('img');
        img.src = getImage(key);
        img.alt = displayName(key);
        img.loading = 'lazy';

        btn.appendChild(img);
        btn.addEventListener('click', () => {
          selectCandidate(key);
        });
        fighterGrid.appendChild(btn);
      });
    }

    function isSlotUnlocked(idx) {
      if (finished) return true;
      if (idx === 0) return true; // Step 1: 1位のみ
      if (idx <= 2) return hintLevel >= 2; // Step 2: 2〜3位
      return hintLevel >= 3; // Step 3: 4〜5位
    }

    function renderBoard() {
      const renderSide = (container, items, labelPrefix) => {
        container.innerHTML = '';
        items.forEach((it, idx) => {
          const unlocked = isSlotUnlocked(idx);
          const div = document.createElement('div');
          if (!unlocked) {
            const reqHint = idx <= 2 ? 2 : 3;
            div.className = 'muq-slot locked';
            div.textContent = `${idx + 1}位（ヒント${reqHint}で解放）`;
          } else {
            div.className = 'muq-slot';
            div.innerHTML = `
              <div class="muq-slot-left">
                <span class="muq-slot-rank">${idx + 1}位</span>
                <img class="muq-slot-img" src="${getImage(it.opp)}" alt="${displayName(it.opp)}">
                <span class="muq-slot-name">${displayName(it.opp)}</span>
              </div>
              <span class="muq-slot-wr">${it.wr.toFixed(1)}%</span>
            `;
          }
          container.appendChild(div);
        });
      };

      renderSide(advListEl, answerAnalysis.adv, '有利');
      renderSide(disListEl, answerAnalysis.dis, '不利');

      // 追加ヒント（ヒント4）
      if (finished || hintLevel >= 4) {
        extraMetaEl.className = 'muq-extra-box';
        extraMetaEl.innerHTML =
          `<div class="muq-extra-label">統計＆参戦時期ヒント（ヒント4）</div>` +
          `<div class="muq-extra-val">全体勝率 ${answerAnalysis.overallWr.toFixed(1)}% / ${answerAnalysis.eraHint}</div>`;
      } else {
        extraMetaEl.className = 'muq-extra-box locked';
        extraMetaEl.textContent = 'ヒント4で解放：全体勝率・ファイタ番号帯（参戦時期）';
      }

      // ステータスバー更新
      const remain = Math.max(0, MAX_GUESSES - guesses.length);
      attemptsEl.textContent = `残り回答: ${remain} / ${MAX_GUESSES}`;
      if (finished) {
        rankBadgeEl.textContent = won ? `${getRankLabel()}ランク クリア！` : 'ゲーム終了';
        hintBtn.disabled = true;
        giveupBtn.disabled = true;
        nextFreeBtn.style.display = mode === 'free' ? 'inline-block' : 'none';
      } else {
        rankBadgeEl.textContent = `現在 ${getRankLabel()}ランク挑戦中`;
        hintBtn.disabled = hintLevel >= MAX_HINT_LEVEL;
        hintBtn.textContent =
          hintLevel >= MAX_HINT_LEVEL
            ? '全ヒント解放済み'
            : `次のヒントを開く (${hintLevel}/${MAX_HINT_LEVEL})`;
        giveupBtn.disabled = false;
        nextFreeBtn.style.display = 'none';
      }

      // 予想履歴描画
      historyEl.innerHTML = guesses
        .map((g, i) => {
          const isLatest = i === guesses.length - 1;
          if (g.isCorrect) {
            return `
              <div class="muq-guess-row correct${isLatest ? ' is-latest' : ''}">
                <div class="muq-guess-left">
                  <span class="muq-guess-status correct">◎ 正解</span>
                  <img src="${getImage(g.key)}" alt="">
                  <span class="muq-guess-name">${i + 1}回目: ${displayName(g.key)}</span>
                </div>
                <div class="muq-guess-feedback"><strong>正解！</strong></div>
              </div>
            `;
          }
          const wrText =
            typeof g.vsWr === 'number'
              ? `正解ファイタから見て 対${displayName(g.key)} 勝率は <strong>${g.vsWr.toFixed(1)}%</strong>`
              : '対戦データなし';
          return `
            <div class="muq-guess-row${isLatest ? ' is-latest' : ''}">
              <div class="muq-guess-left">
                <span class="muq-guess-status wrong">✕ 不正解</span>
                <img src="${getImage(g.key)}" alt="">
                <span class="muq-guess-name">${i + 1}回目: ${displayName(g.key)}</span>
              </div>
              <div class="muq-guess-feedback">${wrText}</div>
            </div>
          `;
        })
        .join('');

      // 直前の誤答フィードバックバナー表示
      const lastGuess = guesses[guesses.length - 1];
      if (feedbackBanner) {
        if (!finished && lastGuess && !lastGuess.isCorrect) {
          const hintMsg = hintLevel <= MAX_HINT_LEVEL ? `ヒント${hintLevel}まで解放中` : '';
          feedbackBanner.className = 'muq-feedback-banner is-wrong';
          feedbackBanner.innerHTML =
            `<span class="muq-feedback-icon" aria-hidden="true">✕</span>` +
            `<span>不正解！「${displayName(lastGuess.key)}」ではありません（残り回答 ${remain}回 / ${hintMsg}）</span>`;
        } else {
          feedbackBanner.className = 'muq-feedback-banner';
          feedbackBanner.innerHTML = '';
        }
      }

      // 結果パネル表示
      if (finished) {
        resultPanel.style.display = 'block';
        resultBadge.className = 'muq-result-badge ' + (won ? 'win' : 'lose');
        resultBadge.textContent = won
          ? `${getRankLabel()}ランク クリア！（${guesses.length}回目で正解）`
          : '残念… ギブアップ / 回数切れ';
        answerImg.src = getImage(answerKey);
        answerName.textContent = displayName(answerKey);
        charaLink.href = getPage(answerKey);
        charaLink.textContent = `${displayName(answerKey)} の詳細統計・相性表を見る →`;
        playFreeBtn.textContent =
          mode === 'daily' ? 'フリー練習で続けて遊ぶ' : '次の問題に挑戦する';
        closeSheet();
      } else {
        resultPanel.style.display = 'none';
      }

      syncAnswerUI();
      buildFighterButtons();
    }

    function handleGuess(candidateKey) {
      if (finished || !candidateKey) return;
      closeSheet();
      const isCorrect = candidateKey === answerKey;
      const vsEntry =
        currentData[answerKey] && currentData[answerKey][candidateKey]
          ? currentData[answerKey][candidateKey].win_rate
          : null;

      guesses.push({ key: candidateKey, isCorrect, vsWr: vsEntry });
      selectedCandidate = '';

      if (isCorrect) {
        won = true;
        finished = true;
        recordWinStats(true);
      } else if (guesses.length >= MAX_GUESSES) {
        won = false;
        finished = true;
        recordWinStats(false);
      } else {
        // 不正解時は自動的にヒントを1段階進めて推理しやすくする
        if (hintLevel < MAX_HINT_LEVEL) hintLevel++;
      }

      saveDailyState();
      renderBoard();

      // 回答後の視認性フィードバック（トースト＆スクロール）
      if (finished) {
        if (!isCorrect) {
          showToast(`✕ 不正解… 正解は「${displayName(answerKey)}」でした`, 'is-wrong');
        }
        resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        const remainNow = MAX_GUESSES - guesses.length;
        showToast(`✕ 不正解！「${displayName(candidateKey)}」ではありません（残り${remainNow}回）`, 'is-wrong');
        if (feedbackBanner) {
          feedbackBanner.classList.remove('is-wrong');
          void feedbackBanner.offsetWidth;
          feedbackBanner.classList.add('is-wrong');
        }
      }
    }

    function startDailyGame() {
      mode = 'daily';
      modeDailyBtn.classList.add('active');
      modeFreeBtn.classList.remove('active');
      rateWrap.style.display = 'none';
      currentRate = '1500-2702';
      currentData = tierCache['1500-2702'];

      // クエリパラメータをクリア
      if (window.location.search) {
        try {
          window.history.replaceState(null, '', window.location.pathname);
        } catch (_) {}
      }

      const { dateStr } = getJstDateInfo();
      const savedRaw = localStorage.getItem('muQuiz_daily_' + dateStr);
      if (savedRaw) {
        try {
          const saved = JSON.parse(savedRaw);
          if (saved && saved.answerKey && currentData[saved.answerKey]) {
            answerKey = saved.answerKey;
            hintLevel = saved.hintLevel || 1;
            guesses = saved.guesses || [];
            finished = !!saved.finished;
            won = !!saved.won;
            answerAnalysis = analyzeFighter(answerKey, currentData);
            renderBoard();
            return;
          }
        } catch (_) {}
      }

      answerKey = pickDailyFighter(dateStr, validPool);
      answerAnalysis = analyzeFighter(answerKey, currentData);
      hintLevel = 1;
      guesses = [];
      finished = false;
      won = false;
      selectedCandidate = '';
      renderBoard();
    }

    async function startFreeGame(forcedIdx, forcedRate) {
      mode = 'free';
      modeFreeBtn.classList.add('active');
      modeDailyBtn.classList.remove('active');
      rateWrap.style.display = 'flex';

      if (forcedRate && rateSelect) {
        rateSelect.value = forcedRate;
        currentRate = forcedRate;
      } else if (rateSelect) {
        currentRate = rateSelect.value;
      }
      await loadRateDataset(currentRate);

      const pool = FIGHTER_KEYS.filter((k) => currentData[k]);
      if (typeof forcedIdx === 'number' && FIGHTER_KEYS[forcedIdx] && currentData[FIGHTER_KEYS[forcedIdx]]) {
        answerKey = FIGHTER_KEYS[forcedIdx];
      } else {
        const candidates = pool.filter((k) => k !== answerKey);
        answerKey = candidates[Math.floor(Math.random() * candidates.length)];
        if (window.location.search) {
          try {
            window.history.replaceState(null, '', window.location.pathname);
          } catch (_) {}
        }
      }

      answerAnalysis = analyzeFighter(answerKey, currentData);
      hintLevel = 1;
      guesses = [];
      finished = false;
      won = false;
      selectedCandidate = '';
      renderBoard();
    }

    function buildShareUrl(useCurrentOrigin) {
      const base = useCurrentOrigin
        ? window.location.origin + window.location.pathname
        : 'https://pheasantzelda.github.io/mu_quiz.html';
      if (mode === 'free') {
        const idx = FIGHTER_KEYS.indexOf(answerKey);
        if (idx >= 0) {
          return `${base}?q=${encodeQuizCode(idx, currentRate)}`;
        }
      }
      return base;
    }

    function buildShareText() {
      const boxes = guesses
        .map((g) => (g.isCorrect ? '🟩' : '🟥'))
        .join('');
      const header =
        mode === 'daily'
          ? `【スマアナ 誰の相性表？】今日の1問 (${ getJstDateInfo().label })`
          : `【スマアナ 誰の相性表？】フリー問題`;
      const resultLine = won
        ? `${getRankLabel()}ランククリア！（${guesses.length}/${MAX_GUESSES}回・ヒント${hintLevel}）`
        : `ギブアップ / 未クリア（ヒント${hintLevel}）`;
      const url = buildShareUrl(false);
      return `${header}\n${resultLine}\n${boxes}\n\n#スマアナ #スマブラSP\n${url}`;
    }

    function loadImgSafe(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }

    // ネタバレなし（正解ファイタは「？」で伏せて出題相性ヒントと成績だけ見せる）1200x630カード生成
    async function generateQuizShareCanvas() {
      const W = 1200;
      const H = 630;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#181a1b');
      bg.addColorStop(1, '#25292d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#e7412b';
      ctx.fillRect(0, 0, W, 8);

      // タイトル＆モード
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('スマアナ「誰の相性表？」', 52, 68);

      const subTitle =
        mode === 'daily'
          ? `今日の1問 (${getJstDateInfo().label})`
          : `フリー問題 (${currentRate})`;
      ctx.fillStyle = '#bbbbbb';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(subTitle, W - 52, 64);
      ctx.textAlign = 'left';

      // クリア成績ボックス（ネタバレ防止のため正解キャラ名は出さない）
      ctx.fillStyle = won ? '#193629' : '#382020';
      ctx.fillRect(52, 98, W - 104, 118);
      ctx.fillStyle = won ? '#2ecc71' : '#e74c3c';
      ctx.fillRect(52, 98, 10, 118);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      const statusTitle = won
        ? `${getRankLabel()}ランク クリア！ （${guesses.length}/${MAX_GUESSES}回目で正解）`
        : '挑戦失敗… この相性表は誰だ？';
      ctx.fillText(statusTitle, 84, 150);

      const stepIcons = guesses.map((g) => (g.isCorrect ? '■ 正解' : '× 不正解')).join('   ');
      ctx.fillStyle = '#dddddd';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`使用ヒント: ${hintLevel}/${MAX_HINT_LEVEL}段階   |   履歴: ${stepIcons || 'ギブアップ'}`, 84, 192);

      // 出題された最有利1位・最不利1位をカードに描画（「これ誰かわかる？」と興味を引く）
      const topAdv = answerAnalysis.adv[0];
      const topDis = answerAnalysis.dis[0];
      const [advImg, disImg] = await Promise.all([
        topAdv ? loadImgSafe(getImage(topAdv.opp)) : Promise.resolve(null),
        topDis ? loadImgSafe(getImage(topDis.opp)) : Promise.resolve(null)
      ]);

      ctx.fillStyle = '#bbbbbb';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('出題ヒント（一部公開）：この相性を持つファイタは誰？', 52, 266);

      // 左：有利1位カード
      ctx.fillStyle = '#23282b';
      ctx.fillRect(52, 290, 528, 250);
      ctx.fillStyle = '#2ecc71';
      ctx.fillRect(52, 290, 528, 6);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('最も有利な相手 1位', 78, 336);
      if (topAdv) {
        if (advImg) ctx.drawImage(advImg, 78, 364, 120, 120);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(displayName(topAdv.opp), 222, 415);
        ctx.fillStyle = '#4cd964';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(`勝率 ${topAdv.wr.toFixed(1)}%`, 222, 466);
      }

      // 右：不利1位カード
      ctx.fillStyle = '#23282b';
      ctx.fillRect(620, 290, 528, 250);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(620, 290, 528, 6);
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('最も不利な相手 1位', 646, 336);
      if (topDis) {
        if (disImg) ctx.drawImage(disImg, 646, 364, 120, 120);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(displayName(topDis.opp), 790, 415);
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(`勝率 ${topDis.wr.toFixed(1)}%`, 790, 466);
      }

      return canvas;
    }

    // イベント登録
    submitBtn.addEventListener('click', () => handleGuess(selectedCandidate));
    mainSubmitBtn.addEventListener('click', () => {
      if (selectedCandidate) handleGuess(selectedCandidate);
      else openSheet();
    });
    openSheetBtn.addEventListener('click', openSheet);
    sheetBackdrop.addEventListener('click', closeSheet);
    sheetClose.addEventListener('click', closeSheet);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sheetEl.classList.contains('open')) closeSheet();
    });

    hintBtn.addEventListener('click', () => {
      if (finished || hintLevel >= MAX_HINT_LEVEL) return;
      hintLevel++;
      saveDailyState();
      renderBoard();
    });

    giveupBtn.addEventListener('click', () => {
      if (finished) return;
      won = false;
      finished = true;
      recordWinStats(false);
      saveDailyState();
      renderBoard();
      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    modeDailyBtn.addEventListener('click', () => startDailyGame());
    modeFreeBtn.addEventListener('click', () => startFreeGame());
    nextFreeBtn.addEventListener('click', () => startFreeGame());
    playFreeBtn.addEventListener('click', () => startFreeGame());

    if (rateSelect) {
      rateSelect.addEventListener('change', () => {
        if (mode === 'free') startFreeGame();
      });
    }

    shareUrlBtn.addEventListener('click', () => {
      const url = buildShareUrl(true);
      try {
        const u = new URL(url);
        window.history.replaceState(null, '', u.pathname + u.search);
      } catch (_) {}
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(url)
          .then(() => showToast('問題URLをコピーしました！'))
          .catch(() => window.prompt('以下のURLをコピーしてください:', url));
      } else {
        window.prompt('以下のURLをコピーしてください:', url);
      }
    });

    postXBtn.addEventListener('click', async () => {
      const origHtml = postXBtn.innerHTML;
      postXBtn.disabled = true;
      postXBtn.textContent = '画像生成中...';
      try {
        const canvas = await generateQuizShareCanvas();
        const shareText = buildShareText();
        if (typeof window.openImageShareModal === 'function') {
          await window.openImageShareModal({
            title: '推理結果を画像付きでXにシェア（ネタバレなし）',
            canvas,
            filename: 'MU-QUIZ.png',
            shareText,
            shareUrl: buildShareUrl(false),
            onCopyUrl: () => shareUrlBtn.click()
          });
        }
      } catch (e) {
        console.error('シェア画像の生成に失敗しました:', e);
      } finally {
        postXBtn.disabled = false;
        postXBtn.innerHTML = origHtml;
      }
    });

    // 初期化（?q=... があればそのフリー問題を直接出題）
    loadStatsDisplay();
    const params = new URLSearchParams(window.location.search);
    const qCode = params.get('q');
    if (qCode) {
      const decoded = decodeQuizCode(qCode);
      if (decoded) {
        await startFreeGame(decoded.idx, decoded.rate);
        return;
      }
    }
    startDailyGame();
  });
})();
