// パラメータクイズ「誰のパラメータグラフ？」メインスクリプト
(function () {
  const MAX_GUESSES = 5;
  const MAX_HINT_LEVEL = 4;

  // 略称・ひらがな検索用辞書（ポケトレ3体・ホムラ/ヒカリ含む）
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
    ゼニガメ: 'ぜにがめ ぽけとれ ポケトレ ポケモントレーナー',
    フシギソウ: 'ふしぎそう ぽけとれ ポケトレ ポケモントレーナー',
    リザードン: 'りざーどん ぽけとれ ポケトレ ポケモントレーナー',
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
    ホムラ: 'ほむら ほむひか ホムヒカ',
    ヒカリ: 'ひかり ほむひか ホムヒカ'
  };

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s\u3000・／\/_&＆.-]+/g, '');
  }

  function getFighterEraHint(no) {
    if (no <= 26) return 'ファイタ番号 No.01〜26（64・DX参戦組）';
    if (no <= 56) return 'ファイタ番号 No.27〜56（X・for前半参戦組）';
    return 'ファイタ番号 No.57〜86（for後半・SP・DLC参戦組）';
  }

  function formatStatValue(val, statMeta) {
    return `${val}${statMeta.unit || ''}`;
  }

  // JST日付文字列（YYYY-MM-DD）
  function getJstDateInfo() {
    const now = new Date();
    const jst = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000);
    const y = jst.getFullYear();
    const m = String(jst.getMonth() + 1).padStart(2, '0');
    const d = String(jst.getDate()).padStart(2, '0');
    return { dateStr: `${y}-${m}-${d}`, label: `${y}/${Number(m)}/${Number(d)}` };
  }

  // MUクイズと別シードで決定論的に日替わり正解を決定
  function pickDailyFighter(dateStr, pool) {
    const seed = 'paramQuiz:' + dateStr;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return pool[Math.abs(h) % pool.length];
  }

  // フリー問題用の簡易難読化コード（?q=...）
  function encodeQuizCode(fighterIdx) {
    const payload = `p:${(fighterIdx + 41) * 17}`;
    return btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeQuizCode(code, maxLen) {
    try {
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
      const raw = atob(b64 + pad);
      const [prefix, numStr] = raw.split(':');
      if (prefix !== 'p') return null;
      const idx = Number(numStr) / 17 - 41;
      if (Number.isInteger(idx) && idx >= 0 && idx < maxLen) {
        return idx;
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

  document.addEventListener('DOMContentLoaded', function () {
    // ローディング画面を閉じる
    const loadingEl = document.getElementById('loading');
    if (loadingEl) loadingEl.classList.add('loaded');

    if (typeof PARAMETER_FIGHTERS === 'undefined' || typeof PARAMETER_STATS === 'undefined') {
      return;
    }

    const fighters = PARAMETER_FIGHTERS;
    const statsMeta = PARAMETER_STATS;
    const totalFighters = fighters.length;
    const fighterByKey = Object.fromEntries(fighters.map((f) => [f.key, f]));
    const statById = Object.fromEntries(statsMeta.map((s) => [s.id, s]));
    const radarStats = statsMeta.filter((s) => s.radar);
    const nonRadarStats = statsMeta.filter((s) => !s.radar);

    let mode = 'daily'; // 'daily' | 'free'
    let answerFighter = null;
    let answerAnalysis = null;
    let hintLevel = 1; // 1..4
    let guesses = []; // [{ key, isCorrect }]
    let finished = false;
    let won = false;
    let selectedCandidate = '';
    let compareKey = ''; // レーダーチャートに重ねて比較中のファイタkey

    // DOM要素
    const modeDailyBtn = document.getElementById('mode-daily-btn');
    const modeFreeBtn = document.getElementById('mode-free-btn');
    const streakEl = document.getElementById('pq-streak');
    const totalEl = document.getElementById('pq-total');
    const rankBadgeEl = document.getElementById('pq-rank-badge');
    const attemptsEl = document.getElementById('pq-attempts');
    const hintBtn = document.getElementById('pq-hint-btn');
    const giveupBtn = document.getElementById('pq-giveup-btn');
    const nextFreeBtn = document.getElementById('pq-next-free-btn');
    const radarWrapEl = document.getElementById('pq-radar-wrap');
    const compareLegendEl = document.getElementById('pq-compare-legend');
    const compareNameEl = document.getElementById('pq-compare-name');
    const compareClearBtn = document.getElementById('pq-compare-clear');
    const topListEl = document.getElementById('pq-top-list');
    const lowListEl = document.getElementById('pq-low-list');
    const extraDetailEl = document.getElementById('pq-extra-detail');
    const extraMetaEl = document.getElementById('pq-extra-meta');
    const historyEl = document.getElementById('pq-history');
    const feedbackBanner = document.getElementById('pq-feedback-banner');
    const resultPanel = document.getElementById('pq-result-panel');
    const resultBadge = document.getElementById('pq-result-badge');
    const answerImg = document.getElementById('pq-answer-img');
    const answerName = document.getElementById('pq-answer-name');
    const charaLink = document.getElementById('pq-chara-link');
    const postXBtn = document.getElementById('pq-post-x-btn');
    const shareUrlBtn = document.getElementById('pq-share-url-btn');
    const playFreeBtn = document.getElementById('pq-play-free-btn');
    const answerBarEl = document.getElementById('pq-answer-bar');
    const answerSlotEl = document.getElementById('pq-answer-slot');
    const answerSlotImg = document.getElementById('pq-answer-slot-img');
    const answerMainLabel = document.getElementById('pq-answer-main-label');
    const answerSubLabel = document.getElementById('pq-answer-sub-label');
    const openSheetBtn = document.getElementById('pq-open-sheet-btn');
    const mainSubmitBtn = document.getElementById('pq-main-submit-btn');
    const sheetBackdrop = document.getElementById('pq-sheet-backdrop');
    const sheetEl = document.getElementById('pq-sheet');
    const sheetClose = document.getElementById('pq-sheet-close');
    const submitBtn = document.getElementById('pq-submit-btn');
    const fighterGrid = document.getElementById('pq-fighter-grid');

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
      const cand = selectedCandidate ? fighterByKey[selectedCandidate] : null;
      if (cand) {
        answerBarEl.classList.remove('is-waiting');
        answerBarEl.classList.add('is-ready');
        answerSlotImg.src = cand.img;
        answerSlotImg.alt = cand.name;
        answerSlotEl.classList.add('has-fighter');
        answerMainLabel.textContent = cand.name;
        answerSubLabel.textContent = 'タップして別のファイタに変更';
        mainSubmitBtn.textContent = '回答する';
        submitBtn.disabled = false;
        submitBtn.textContent = `「${cand.name}」で回答する`;
      } else {
        answerBarEl.classList.remove('is-ready');
        answerBarEl.classList.add('is-waiting');
        answerSlotEl.classList.remove('has-fighter');
        answerMainLabel.textContent = 'ファイタを選択する';
        answerSubLabel.textContent = 'タップしてアイコン一覧（全85体）から選択';
        mainSubmitBtn.textContent = '選ぶ';
        submitBtn.disabled = true;
        submitBtn.textContent = 'アイコンを選択してください';
      }
    }

    function selectCandidate(key) {
      if (!fighterByKey[key]) return;
      selectedCandidate = key;
      syncAnswerUI();
      fighterGrid.querySelectorAll('.muq-f-btn').forEach((b) => {
        b.classList.toggle('selected', b.getAttribute('data-key') === key);
      });
    }

    function getRankLabel() {
      const cost = Math.max(hintLevel - 1, guesses.filter((g) => !g.isCorrect).length);
      if (cost === 0) return 'S';
      if (cost === 1) return 'A';
      if (cost === 2) return 'B';
      return 'C';
    }

    function analyzeFighter(f) {
      const allEntries = statsMeta.map((s) => ({
        meta: s,
        v: f.stats[s.id].v,
        r: f.stats[s.id].r,
        p: f.stats[s.id].p
      }));
      // 上位TOP3（順位が小さい順、同率ならレーダー項目優先）
      const top3 = allEntries
        .slice()
        .sort((a, b) => a.r - b.r || (b.meta.radar ? 1 : 0) - (a.meta.radar ? 1 : 0))
        .slice(0, 3);
      // 下位TOP3（順位が大きい順、同率ならパーセンタイルが低い順）
      const low3 = allEntries
        .slice()
        .sort((a, b) => b.r - a.r || a.p - b.p)
        .slice(0, 3);

      const avgRank = allEntries.reduce((sum, e) => sum + e.r, 0) / allEntries.length;
      const rank1Count = allEntries.filter((e) => e.r === 1).length;
      const top10Count = allEntries.filter((e) => e.r <= 10).length;

      return {
        top3,
        low3,
        avgRank,
        rank1Count,
        top10Count,
        eraHint: getFighterEraHint(f.no)
      };
    }

    function loadStatsDisplay() {
      streakEl.textContent = Number(localStorage.getItem('paramQuiz_streak') || '0');
      totalEl.textContent = Number(localStorage.getItem('paramQuiz_total') || '0');
    }

    function saveDailyState() {
      if (mode !== 'daily' || !answerFighter) return;
      const { dateStr } = getJstDateInfo();
      localStorage.setItem(
        'paramQuiz_daily_' + dateStr,
        JSON.stringify({
          answerKey: answerFighter.key,
          hintLevel,
          guesses,
          finished,
          won
        })
      );
    }

    function recordWinStats(isWin) {
      if (isWin) {
        const total = Number(localStorage.getItem('paramQuiz_total') || '0') + 1;
        localStorage.setItem('paramQuiz_total', String(total));
      }
      if (mode === 'daily') {
        const { dateStr } = getJstDateInfo();
        const lastDate = localStorage.getItem('paramQuiz_lastDailyDate');
        if (lastDate !== dateStr) {
          let streak = Number(localStorage.getItem('paramQuiz_streak') || '0');
          if (isWin) {
            const prev = new Date(dateStr + 'T00:00:00Z');
            prev.setUTCDate(prev.getUTCDate() - 1);
            const yStr = prev.toISOString().slice(0, 10);
            streak = lastDate === yStr ? streak + 1 : 1;
          } else {
            streak = 0;
          }
          localStorage.setItem('paramQuiz_streak', String(streak));
          localStorage.setItem('paramQuiz_lastDailyDate', dateStr);
        }
      }
      loadStatsDisplay();
    }

    // 8軸レーダーチャートSVG生成
    function renderRadarSvg() {
      const cx = 270;
      const cy = 205;
      const R = 118;
      const n = radarStats.length;
      const showValues = finished || hintLevel >= 2;
      const cmpFighter = compareKey ? fighterByKey[compareKey] : null;

      const angleOf = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const pt = (i, ratio) => {
        const a = angleOf(i);
        return [cx + R * ratio * Math.cos(a), cy + R * ratio * Math.sin(a)];
      };

      let svg = `<svg class="pq-radar-svg" viewBox="0 0 540 410" role="img" aria-label="ファイタ8軸パラメータグラフ">`;

      // 背景グリッド（25%, 50%, 75%, 100%）
      [0.25, 0.5, 0.75, 1.0].forEach((lv) => {
        const pts = radarStats
          .map((_, i) => pt(i, lv).map((v) => v.toFixed(1)).join(','))
          .join(' ');
        svg += `<polygon points="${pts}" fill="${lv === 1 ? 'rgba(255,255,255,0.04)' : 'none'}" stroke="${lv === 0.5 ? '#6d757d' : '#4a5158'}" stroke-width="${lv === 1 ? 1.6 : 1.1}" />`;
      });

      // スポーク線
      radarStats.forEach((_, i) => {
        const [x2, y2] = pt(i, 1);
        svg += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#4a5158" stroke-width="1.1" />`;
      });

      // 比較ファイタのポリゴン（誤答キャラ重ね合わせ）
      if (cmpFighter) {
        const cmpPts = radarStats
          .map((s, i) => pt(i, cmpFighter.stats[s.id].p / 100).map((v) => v.toFixed(1)).join(','))
          .join(' ');
        svg += `<polygon points="${cmpPts}" fill="rgba(56, 217, 255, 0.16)" stroke="#38d9ff" stroke-width="2" stroke-dasharray="5 4" />`;
      }

      // 出題ファイタのポリゴン
      const ansPts = radarStats
        .map((s, i) => pt(i, answerFighter.stats[s.id].p / 100).map((v) => v.toFixed(1)).join(','))
        .join(' ');
      svg += `<polygon points="${ansPts}" fill="rgba(231, 65, 43, 0.38)" stroke="#ff6b4a" stroke-width="2.6" />`;

      // 各頂点ドット＆ラベル
      radarStats.forEach((s, i) => {
        const st = answerFighter.stats[s.id];
        const [px, py] = pt(i, st.p / 100);
        svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.2" fill="#ff6b4a" stroke="#fff" stroke-width="1.2" />`;

        const a = angleOf(i);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const labelR = R + 32;
        let lx = cx + labelR * cos;
        let ly = cy + labelR * sin;
        let anchor = 'middle';
        if (cos > 0.25) {
          anchor = 'start';
          lx = cx + (R + 18) * cos;
        } else if (cos < -0.25) {
          anchor = 'end';
          lx = cx + (R + 18) * cos;
        }
        if (sin < -0.8) ly -= 6;
        if (sin > 0.8) ly += 4;

        let rankColor = '#e2e6ea';
        if (st.r === 1) rankColor = '#f1c40f';
        else if (st.r <= 10) rankColor = '#4cd964';
        else if (st.r >= totalFighters - 9) rankColor = '#ff7675';

        svg += `<text x="${lx.toFixed(1)}" y="${(ly - 6).toFixed(1)}" text-anchor="${anchor}" fill="#e6eaee" font-size="13.5" font-weight="bold">${s.short}</text>`;
        const rankText = showValues ? `${st.r}位 (${formatStatValue(st.v, s)})` : `${st.r}位`;
        svg += `<text x="${lx.toFixed(1)}" y="${(ly + 13).toFixed(1)}" text-anchor="${anchor}" fill="${rankColor}" font-size="15" font-weight="bold">${rankText}</text>`;
      });

      svg += `</svg>`;
      radarWrapEl.innerHTML = svg;

      if (cmpFighter) {
        compareLegendEl.style.display = 'inline-flex';
        compareNameEl.textContent = cmpFighter.name;
      } else {
        compareLegendEl.style.display = 'none';
      }
    }

    function renderHighlightList(container, items, isTop) {
      const showValues = finished || hintLevel >= 2;
      container.innerHTML = '';
      items.forEach((it, idx) => {
        const unlocked = finished || idx === 0 || hintLevel >= 2;
        const div = document.createElement('div');
        if (!unlocked) {
          div.className = 'pq-stat-row locked';
          div.textContent = `${isTop ? '上位' : '下位'}${idx + 1}位（ヒント2で解放）`;
        } else {
          div.className = 'pq-stat-row';
          let rankCls = 'pq-stat-rank';
          if (it.r === 1) rankCls += ' rank-gold';
          else if (it.r <= 10) rankCls += ' rank-top';
          else if (it.r >= totalFighters - 9) rankCls += ' rank-low';

          const valHtml = showValues
            ? `<span class="pq-stat-val">${formatStatValue(it.v, it.meta)}</span>`
            : `<span class="pq-stat-val">数値: ヒント2</span>`;

          div.innerHTML = `
            <div class="pq-stat-top">
              <span class="pq-stat-name">${it.meta.name}</span>
              <div class="pq-stat-right">
                ${valHtml}
                <span class="${rankCls}">${it.r}位</span>
              </div>
            </div>
            <div class="pq-stat-bar-bg">
              <div class="pq-stat-bar-fill" style="width:${Math.max(8, Math.min(100, it.p))}%"></div>
            </div>
          `;
        }
        container.appendChild(div);
      });
    }

    function buildComparePills(guessFighter) {
      const keys = [
        { id: 'weight', label: '体重', hi: '重い', lo: '軽い' },
        { id: 'run_speed', label: 'ダッシュ', hi: '速い', lo: '遅い' },
        { id: 'air_speed', label: '空中横移動', hi: '速い', lo: '遅い' },
        { id: 'fall_speed', label: '落下', hi: '速い', lo: '遅い' }
      ];
      return keys
        .map((k) => {
          const av = answerFighter.stats[k.id].v;
          const gv = guessFighter.stats[k.id].v;
          if (av === gv) {
            return `<span class="pq-cmp-pill same">${k.label}: ＝同じ</span>`;
          }
          if (av > gv) {
            return `<span class="pq-cmp-pill up">${k.label}: ↑もっと${k.hi}</span>`;
          }
          return `<span class="pq-cmp-pill down">${k.label}: ↓もっと${k.lo}</span>`;
        })
        .join('');
    }

    function buildFighterButtons() {
      fighterGrid.innerHTML = '';
      const guessedSet = new Set(guesses.map((g) => g.key));

      fighters.forEach((f) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'muq-f-btn' + (selectedCandidate === f.key ? ' selected' : '');
        btn.setAttribute('data-key', f.key);
        btn.title = f.name;
        btn.disabled = finished || guessedSet.has(f.key);

        const img = document.createElement('img');
        img.src = f.img;
        img.alt = f.name;
        img.loading = 'lazy';

        btn.appendChild(img);
        btn.addEventListener('click', () => {
          selectCandidate(f.key);
        });
        fighterGrid.appendChild(btn);
      });
    }

    function renderBoard() {
      renderRadarSvg();
      renderHighlightList(topListEl, answerAnalysis.top3, true);
      renderHighlightList(lowListEl, answerAnalysis.low3, false);

      // ヒント3：残り14項目の詳細パラメータ
      if (finished || hintLevel >= 3) {
        extraDetailEl.className = 'muq-extra-box';
        const chips = nonRadarStats
          .map((s) => {
            const st = answerFighter.stats[s.id];
            let rCls = 'pq-detail-chip-rank';
            if (st.r <= 10) rCls += ' is-top';
            else if (st.r >= totalFighters - 9) rCls += ' is-low';
            return `
              <div class="pq-detail-chip">
                <span class="pq-detail-chip-name">${s.name}</span>
                <div class="pq-detail-chip-val">
                  <span>${formatStatValue(st.v, s)}</span>
                  <span class="${rCls}">${st.r}位</span>
                </div>
              </div>
            `;
          })
          .join('');
        extraDetailEl.innerHTML =
          `<div class="muq-extra-label">その他14項目の詳細パラメータ（ヒント3）</div>` +
          `<div class="pq-detail-grid">${chips}</div>`;
      } else {
        extraDetailEl.className = 'muq-extra-box locked';
        extraDetailEl.textContent =
          'ヒント3で解放：その他14項目の詳細パラメータ順位＆数値（その場掴み発生・ダッシュ初速度・最大歩行速度・空中加速・地上抵抗など）';
      }

      // ヒント4：参戦時期＆平均順位
      if (finished || hintLevel >= 4) {
        extraMetaEl.className = 'muq-extra-box';
        const crownText =
          answerAnalysis.rank1Count > 0 ? ` / 1位獲得項目 ${answerAnalysis.rank1Count}個` : '';
        extraMetaEl.innerHTML =
          `<div class="muq-extra-label">参戦時期＆総合パラメータ傾向（ヒント4）</div>` +
          `<div class="muq-extra-val">${answerAnalysis.eraHint} / 全22項目 平均${answerAnalysis.avgRank.toFixed(1)}位（TOP10入り ${answerAnalysis.top10Count}項目${crownText}）</div>`;
      } else {
        extraMetaEl.className = 'muq-extra-box locked';
        extraMetaEl.textContent = 'ヒント4で解放：ファイタ番号帯（参戦時期）・全22項目平均順位';
      }

      // ステータス更新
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
          const gf = fighterByKey[g.key];
          if (!gf) return '';
          const isLatest = i === guesses.length - 1;
          if (g.isCorrect) {
            return `
              <div class="pq-guess-row correct${isLatest ? ' is-latest' : ''}">
                <div class="muq-guess-left">
                  <span class="pq-guess-status correct">◎ 正解</span>
                  <img src="${gf.img}" alt="">
                  <span class="muq-guess-name">${i + 1}回目: ${gf.name}</span>
                </div>
                <div class="muq-guess-feedback"><strong>正解！</strong></div>
              </div>
            `;
          }
          const isCmp = compareKey === g.key;
          return `
            <div class="pq-guess-row${isCmp ? ' comparing' : ''}${isLatest ? ' is-latest' : ''}">
              <div class="muq-guess-left">
                <span class="pq-guess-status wrong">✕ 不正解</span>
                <img src="${gf.img}" alt="">
                <span class="muq-guess-name">${i + 1}回目: ${gf.name}</span>
              </div>
              <div class="pq-guess-badges">
                ${buildComparePills(gf)}
                <button type="button" class="pq-cmp-btn${isCmp ? ' active' : ''}" data-cmp-key="${g.key}">
                  ${isCmp ? '比較中' : 'グラフ比較'}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      // 直前の誤答フィードバックバナー表示
      const lastGuess = guesses[guesses.length - 1];
      if (!finished && lastGuess && !lastGuess.isCorrect && fighterByKey[lastGuess.key]) {
        const gf = fighterByKey[lastGuess.key];
        const hintMsg = hintLevel <= MAX_HINT_LEVEL ? `ヒント${hintLevel}まで解放中` : '';
        feedbackBanner.className = 'pq-feedback-banner is-wrong';
        feedbackBanner.innerHTML =
          `<span class="pq-feedback-icon" aria-hidden="true">✕</span>` +
          `<span>不正解！「${gf.name}」ではありません（残り回答 ${remain}回 / ${hintMsg}・グラフに比較表示中）</span>`;
      } else {
        feedbackBanner.className = 'pq-feedback-banner';
        feedbackBanner.innerHTML = '';
      }

      historyEl.querySelectorAll('.pq-cmp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-cmp-key');
          compareKey = compareKey === k ? '' : k;
          renderBoard();
        });
      });

      // 結果パネル
      if (finished) {
        resultPanel.style.display = 'block';
        resultBadge.className = 'muq-result-badge ' + (won ? 'win' : 'lose');
        resultBadge.textContent = won
          ? `${getRankLabel()}ランク クリア！（${guesses.length}回目で正解）`
          : '残念… ギブアップ / 回数切れ';
        answerImg.src = answerFighter.img;
        answerName.textContent = answerFighter.name;
        charaLink.href = answerFighter.page;
        charaLink.textContent = `${answerFighter.name} の詳細統計ページを見る →`;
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
      if (finished || !candidateKey || !fighterByKey[candidateKey]) return;
      closeSheet();
      const isCorrect = candidateKey === answerFighter.key;
      guesses.push({ key: candidateKey, isCorrect });
      selectedCandidate = '';

      if (isCorrect) {
        won = true;
        finished = true;
        compareKey = '';
        recordWinStats(true);
      } else if (guesses.length >= MAX_GUESSES) {
        won = false;
        finished = true;
        compareKey = candidateKey;
        recordWinStats(false);
      } else {
        compareKey = candidateKey;
        if (hintLevel < MAX_HINT_LEVEL) hintLevel++;
      }

      saveDailyState();
      renderBoard();

      // 回答後の視認性フィードバック（トースト＆スクロール）
      const gf = fighterByKey[candidateKey];
      if (finished) {
        if (!isCorrect) {
          showToast(`✕ 不正解… 正解は「${answerFighter.name}」でした`, 'is-wrong');
        }
        resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        const remainNow = MAX_GUESSES - guesses.length;
        showToast(`✕ 不正解！「${gf.name}」ではありません（残り${remainNow}回）`, 'is-wrong');
        // アニメーション再発火
        feedbackBanner.classList.remove('is-wrong');
        void feedbackBanner.offsetWidth;
        feedbackBanner.classList.add('is-wrong');
      }
    }

    function startDailyGame() {
      mode = 'daily';
      modeDailyBtn.classList.add('active');
      modeFreeBtn.classList.remove('active');
      if (window.location.search) {
        try {
          window.history.replaceState(null, '', window.location.pathname);
        } catch (_) {}
      }

      const { dateStr } = getJstDateInfo();
      const savedRaw = localStorage.getItem('paramQuiz_daily_' + dateStr);
      if (savedRaw) {
        try {
          const saved = JSON.parse(savedRaw);
          if (saved && saved.answerKey && fighterByKey[saved.answerKey]) {
            answerFighter = fighterByKey[saved.answerKey];
            answerAnalysis = analyzeFighter(answerFighter);
            hintLevel = saved.hintLevel || 1;
            guesses = saved.guesses || [];
            finished = !!saved.finished;
            won = !!saved.won;
            const lastWrong = guesses.slice().reverse().find((g) => !g.isCorrect);
            compareKey = !won && lastWrong ? lastWrong.key : '';
            renderBoard();
            return;
          }
        } catch (_) {}
      }

      answerFighter = pickDailyFighter(dateStr, fighters);
      answerAnalysis = analyzeFighter(answerFighter);
      hintLevel = 1;
      guesses = [];
      finished = false;
      won = false;
      selectedCandidate = '';
      compareKey = '';
      renderBoard();
    }

    function startFreeGame(forcedIdx) {
      mode = 'free';
      modeFreeBtn.classList.add('active');
      modeDailyBtn.classList.remove('active');

      if (typeof forcedIdx === 'number' && fighters[forcedIdx]) {
        answerFighter = fighters[forcedIdx];
      } else {
        const candidates = fighters.filter((f) => !answerFighter || f.key !== answerFighter.key);
        answerFighter = candidates[Math.floor(Math.random() * candidates.length)];
        if (window.location.search) {
          try {
            window.history.replaceState(null, '', window.location.pathname);
          } catch (_) {}
        }
      }

      answerAnalysis = analyzeFighter(answerFighter);
      hintLevel = 1;
      guesses = [];
      finished = false;
      won = false;
      selectedCandidate = '';
      compareKey = '';
      renderBoard();
    }

    function buildShareUrl(useCurrentOrigin) {
      const base = useCurrentOrigin
        ? window.location.origin + window.location.pathname
        : 'https://pheasantzelda.github.io/parameter_quiz.html';
      if (mode === 'free' && answerFighter) {
        const idx = fighters.findIndex((f) => f.key === answerFighter.key);
        if (idx >= 0) return `${base}?q=${encodeQuizCode(idx)}`;
      }
      return base;
    }

    function buildShareText() {
      const boxes = guesses.map((g) => (g.isCorrect ? '🟩' : '🟥')).join('');
      const header =
        mode === 'daily'
          ? `【スマアナ パラメータクイズ】今日の1問 (${getJstDateInfo().label})`
          : `【スマアナ パラメータクイズ】フリー問題`;
      const resultLine = won
        ? `${getRankLabel()}ランククリア！（${guesses.length}/${MAX_GUESSES}回・ヒント${hintLevel}）`
        : `ギブアップ / 未クリア（ヒント${hintLevel}）`;
      const top1 = answerAnalysis.top3[0];
      const teaser = top1 ? `ヒント：${top1.meta.name} ${top1.r}位` : '';
      const url = buildShareUrl(false);
      return `${header}\n${resultLine}\n${boxes}\n${teaser}\n\n#スマアナ #スマブラSP\n${url}`;
    }

    // ネタバレなし（正解ファイタは伏せて8軸レーダーチャート＆成績を描画）1200x630シェアカード生成
    function generateShareCanvas() {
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

      // ヘッダー
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('スマアナ「パラメータクイズ」', 48, 62);

      const subTitle =
        mode === 'daily'
          ? `今日の1問 (${getJstDateInfo().label})`
          : 'フリー問題（誰のパラメータ？）';
      ctx.fillStyle = '#bbbbbb';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(subTitle, W - 48, 60);
      ctx.textAlign = 'left';

      // 左側：8軸レーダーチャート描画
      const cx = 325;
      const cy = 360;
      const R = 152;
      const n = radarStats.length;
      const angleOf = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

      [0.25, 0.5, 0.75, 1.0].forEach((lv) => {
        ctx.beginPath();
        radarStats.forEach((_, i) => {
          const a = angleOf(i);
          const x = cx + R * lv * Math.cos(a);
          const y = cy + R * lv * Math.sin(a);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.strokeStyle = lv === 0.5 ? '#5c6268' : '#3a3f44';
        ctx.lineWidth = lv === 1 ? 2 : 1.2;
        ctx.stroke();
      });

      radarStats.forEach((_, i) => {
        const a = angleOf(i);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a));
        ctx.strokeStyle = '#3a3f44';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // 正解ポリゴン
      ctx.beginPath();
      radarStats.forEach((s, i) => {
        const a = angleOf(i);
        const ratio = answerFighter.stats[s.id].p / 100;
        const x = cx + R * ratio * Math.cos(a);
        const y = cy + R * ratio * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(231, 65, 43, 0.42)';
      ctx.fill();
      ctx.strokeStyle = '#ff6b4a';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // 頂点ドット＆ラベル
      radarStats.forEach((s, i) => {
        const st = answerFighter.stats[s.id];
        const a = angleOf(i);
        const ratio = st.p / 100;
        const px = cx + R * ratio * Math.cos(a);
        const py = cy + R * ratio * Math.sin(a);

        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff6b4a';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const cos = Math.cos(a);
        const sin = Math.sin(a);
        let lx = cx + (R + 40) * cos;
        let ly = cy + (R + 40) * sin;
        ctx.textAlign = cos > 0.25 ? 'left' : cos < -0.25 ? 'right' : 'center';
        if (cos > 0.25) lx = cx + (R + 22) * cos;
        if (cos < -0.25) lx = cx + (R + 22) * cos;
        if (sin < -0.8) ly -= 6;
        if (sin > 0.8) ly += 8;

        ctx.fillStyle = '#cccccc';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText(s.short, lx, ly - 4);

        ctx.fillStyle =
          st.r === 1 ? '#f1c40f' : st.r <= 10 ? '#4cd964' : st.r >= totalFighters - 9 ? '#ff7675' : '#ffffff';
        ctx.font = 'bold 19px sans-serif';
        ctx.fillText(`${st.r}位`, lx, ly + 19);
      });
      ctx.textAlign = 'left';

      // 右側：成績カード＆特徴パラメータ
      const rx = 625;
      const rw = 527;

      ctx.fillStyle = won ? '#193629' : '#382020';
      ctx.fillRect(rx, 108, rw, 140);
      ctx.fillStyle = won ? '#2ecc71' : '#e74c3c';
      ctx.fillRect(rx, 108, 10, 140);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      const statusTitle = won
        ? `${getRankLabel()}ランク クリア！`
        : '挑戦失敗… 誰かわかる？';
      ctx.fillText(statusTitle, rx + 28, 162);

      const attemptText = won
        ? `${guesses.length}/${MAX_GUESSES}回目で正解  |  使用ヒント ${hintLevel}/${MAX_HINT_LEVEL}`
        : `使用ヒント ${hintLevel}/${MAX_HINT_LEVEL}  |  このグラフは誰だ？`;
      ctx.fillStyle = '#dddddd';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(attemptText, rx + 28, 202);

      const stepIcons = guesses.map((g) => (g.isCorrect ? '■ 正解' : '×')).join('  ');
      ctx.fillStyle = '#aaaaaa';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`履歴: ${stepIcons || 'ギブアップ'}`, rx + 28, 232);

      // 特徴パラメータ（上位1位・下位1位をネタバレなしで公開）
      ctx.fillStyle = '#bbbbbb';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText('特徴パラメータ（一部公開）：このファイタは誰？', rx, 298);

      const drawCard = (y, accent, label, item) => {
        ctx.fillStyle = '#23282b';
        ctx.fillRect(rx, y, rw, 122);
        ctx.fillStyle = accent;
        ctx.fillRect(rx, y, rw, 6);
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(label, rx + 24, y + 40);
        if (item) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText(item.meta.name, rx + 24, y + 88);
          ctx.fillStyle = item.r === 1 ? '#f1c40f' : accent;
          ctx.font = 'bold 34px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(`${item.r}位 / ${totalFighters}体`, rx + rw - 24, y + 88);
          ctx.textAlign = 'left';
        }
      };

      drawCard(318, '#2ecc71', '得意パラメータ 1位', answerAnalysis.top3[0]);
      drawCard(458, '#e74c3c', '苦手パラメータ 1位', answerAnalysis.low3[0]);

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

    compareClearBtn.addEventListener('click', () => {
      compareKey = '';
      renderBoard();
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
    });

    modeDailyBtn.addEventListener('click', () => startDailyGame());
    modeFreeBtn.addEventListener('click', () => startFreeGame());
    nextFreeBtn.addEventListener('click', () => startFreeGame());
    playFreeBtn.addEventListener('click', () => startFreeGame());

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
        const canvas = generateShareCanvas();
        const shareText = buildShareText();
        if (typeof window.openImageShareModal === 'function') {
          await window.openImageShareModal({
            title: '推理結果を画像付きでXにシェア（ネタバレなし）',
            canvas,
            filename: 'PARAMETER-QUIZ.png',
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
      const idx = decodeQuizCode(qCode, fighters.length);
      if (idx !== null) {
        startFreeGame(idx);
        return;
      }
    }
    startDailyGame();
  });
})();
