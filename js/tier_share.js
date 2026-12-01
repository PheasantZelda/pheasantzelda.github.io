// Tier表メーカー用：超短縮URL共有（DOMインデックス圧縮復元）＆ 画像付きXシェア（Web Share API + 画像コピーモーダル）
(function () {
  // 初期DOMロード時の全プール画像リスト（URL圧縮のインデックス辞書として使う）
  let initialPoolImages = [];

  function initPoolRegistry() {
    const pool = document.getElementById('nonImageArea');
    if (!pool) return;
    initialPoolImages = Array.from(pool.querySelectorAll('img.item'));
    initialPoolImages.forEach((img, idx) => {
      img.dataset.poolIdx = String(idx);
    });
  }

  function showToast(message) {
    const existing = document.querySelector('.share-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'share-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
  }

  // S〜E Tierのデフォルト背景色（URL短縮のため一致時は省略）
  const DEFAULT_ROW_BGS = [
    'linear-gradient(90deg, rgb(255, 51, 49), rgb(255, 126, 33))',
    'linear-gradient(90deg, rgb(255, 163, 0), rgb(237, 228, 4))',
    'linear-gradient(90deg, rgb(57, 246, 143), rgb(196, 225, 38))',
    'linear-gradient(90deg, rgb(55, 130, 246), rgb(28, 221, 235))',
    'linear-gradient(90deg, rgb(77, 62, 255), rgb(136, 51, 255))',
    'linear-gradient(90deg, rgb(61, 60, 60), rgb(107, 105, 110))'
  ];

  /**
   * 現在のTier表状態をコンパクトにシリアライズ
   * プール由来の画像は数値インデックスで保存し、デフォルト背景色は省略してURLを極限まで短縮する
   */
  function serializeTierState() {
    const headerElem = document.querySelector('.MUTITLE h2');
    const heading = headerElem ? headerElem.innerText.trim() : 'MU Table';
    const rows = [];

    document.querySelectorAll('.MU_table .MU_box').forEach((box, rowIdx) => {
      const titleElem = box.querySelector('.MU_title');
      const pElem = titleElem ? titleElem.querySelector('p') : null;
      const items = [];
      box.querySelectorAll('.MU_result .item, .MU_result .text_box').forEach((el) => {
        if (el.classList.contains('item')) {
          if (el.dataset.poolIdx !== undefined) {
            items.push(Number(el.dataset.poolIdx));
          } else {
            let src = el.getAttribute('src') || el.src || '';
            const idx = src.indexOf('img/');
            if (idx !== -1) src = './' + src.slice(idx);
            if (!src.startsWith('data:') && src) items.push(src);
          }
        } else if (el.classList.contains('text_box')) {
          items.push({ t: el.innerText.trim() });
        }
      });
      const rawBg = titleElem ? titleElem.style.background || '' : '';
      const bg = rawBg === DEFAULT_ROW_BGS[rowIdx] ? '' : rawBg;
      const color = titleElem ? titleElem.style.color || '' : '';
      rows.push([
        pElem ? pElem.innerText.trim() : '',
        bg,
        color,
        items
      ]);
    });

    return { v: 2, h: heading, r: rows };
  }

  function encodeState(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeState(str) {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 ? '='.repeat(4 - (base64.length % 4)) : '';
    const bin = atob(base64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function buildShareUrl() {
    const state = serializeTierState();
    const encoded = encodeState(state);
    const base = window.location.origin + window.location.pathname;
    return `${base}#tier=${encoded}`;
  }

  /**
   * URLハッシュ (#tier=...) からTier表を復元（元DOM要素をそのまま移動してクラス・イベントを維持）
   */
  function restoreFromHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#tier=')) return;
    try {
      const state = decodeState(hash.slice(6));
      if (!state || !Array.isArray(state.r) || state.r.length === 0) return;

      const headerElem = document.querySelector('.MUTITLE h2');
      if (headerElem && state.h) headerElem.innerText = state.h;
      const titleInput = document.getElementById('tier-title-input');
      if (titleInput && state.h) titleInput.value = state.h;

      const table = document.querySelector('.MU_table');
      const pool = document.getElementById('nonImageArea');
      if (!table) return;

      // まず現在テーブル内にあるアイテムがあればプールへ戻す
      table.querySelectorAll('.MU_result .item').forEach((img) => {
        if (pool) pool.appendChild(img);
      });
      table.querySelectorAll('.MU_box').forEach((b) => b.remove());

      // src検索用マップ
      const bySrc = new Map();
      initialPoolImages.forEach((img) => {
        const s = (img.getAttribute('src') || '').replace(/^\.\//, '');
        if (s && !bySrc.has(s)) bySrc.set(s, img);
      });

      state.r.forEach(([title, bg, color, items], rowIdx) => {
        const ul = document.createElement('ul');
        ul.className = 'MU_box';
        ul.setAttribute('draggable', 'true');

        const liTitle = document.createElement('li');
        liTitle.className = 'MU_title';
        const effectiveBg = bg || DEFAULT_ROW_BGS[rowIdx] || '';
        if (effectiveBg) liTitle.style.background = effectiveBg;
        if (color) liTitle.style.color = color;
        const p = document.createElement('p');
        p.contentEditable = 'plaintext-only';
        p.innerText = title || '';
        liTitle.appendChild(p);

        const liResult = document.createElement('li');
        liResult.className = 'MU_result box';

        (items || []).forEach((it) => {
          if (typeof it === 'number' && initialPoolImages[it]) {
            const origImg = initialPoolImages[it];
            origImg.style.display = '';
            liResult.appendChild(origImg);
          } else if (typeof it === 'string') {
            const norm = it.replace(/^\.\//, '');
            if (bySrc.has(norm)) {
              const origImg = bySrc.get(norm);
              origImg.style.display = '';
              liResult.appendChild(origImg);
            } else {
              const img = document.createElement('img');
              img.src = it;
              img.className = 'item initial';
              img.draggable = true;
              liResult.appendChild(img);
              if (typeof setItemDraggablePhone === 'function') {
                setItemDraggablePhone(img);
              }
            }
          } else if (it && typeof it.t === 'string') {
            const div = document.createElement('div');
            div.className = 'text_box';
            div.draggable = true;
            const tp = document.createElement('p');
            tp.className = 'text_content';
            tp.contentEditable = true;
            tp.innerText = it.t;
            div.appendChild(tp);
            liResult.appendChild(div);
          }
        });

        const liCtrl = document.createElement('li');
        liCtrl.className = 'MU_box_controls';
        liCtrl.innerHTML =
          '<button class="mu-box-settings" title="設定"><img src="img/common/gear.png" alt="設定"></button>';

        ul.appendChild(liTitle);
        ul.appendChild(liResult);
        ul.appendChild(liCtrl);
        table.appendChild(ul);
        if (typeof setMUBoxDraggable === 'function') setMUBoxDraggable([ul]);
      });

      showToast('共有されたTier表を復元しました');
    } catch (e) {
      console.error('Tier表のURL復元に失敗しました:', e);
    }
  }

  /**
   * 互換用フック（透かし帯は付与せず元Canvasをそのまま返す）
   */
  window.addSmashAnaWatermark = function (sourceCanvas) {
    return sourceCanvas;
  };

  /**
   * 現在の #canvas-box を高速にCanvasキャプチャする（対象外DOMをクローン除外して大幅高速化）
   */
  function captureTierCanvas() {
    return new Promise((resolve, reject) => {
      const canvasBox = document.querySelector('#canvas-box');
      if (!canvasBox || typeof html2canvas !== 'function') {
        return reject(new Error('キャプチャ対象またはhtml2canvasが見つかりません'));
      }

      const hideStyle = document.createElement('style');
      hideStyle.id = 'share-hide-style';
      hideStyle.innerHTML = `
        .tierlist h2::after { display: none !important; }
        .MU_box_controls { display: none !important; }
      `;
      document.head.appendChild(hideStyle);

      const origPosition = canvasBox.style.position;
      const origTop = canvasBox.style.top;
      canvasBox.style.position = 'initial';
      canvasBox.style.top = 'auto';
      const savedScrollY = window.scrollY;
      window.scrollTo(0, 0);

      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const captureScale = isMobile ? 1.25 : 1.5;

      requestAnimationFrame(() => {
        html2canvas(canvasBox, {
          useCORS: true,
          backgroundColor: '#2c2a2a',
          scale: captureScale,
          allowTaint: false,
          logging: false,
          imageTimeout: 3000,
          scrollX: 0,
          scrollY: 0,
          // 巨大なファイタプールやヘッダー・フッター・広告をクローン対象から完全除外して爆速化
          ignoreElements: (el) => {
            if (!el || !el.classList) return false;
            return (
              el.classList.contains('Fighter_Storage') ||
              el.classList.contains('header') ||
              el.classList.contains('footer') ||
              el.classList.contains('selector') ||
              el.classList.contains('tierlist-action') ||
              el.classList.contains('ad-slot-wrap') ||
              el.tagName === 'INS' ||
              el.id === 'loading'
            );
          }
        })
          .then((rawCanvas) => {
            const s = document.getElementById('share-hide-style');
            if (s) s.remove();
            canvasBox.style.position = origPosition;
            canvasBox.style.top = origTop;
            window.scrollTo(0, savedScrollY);
            resolve(window.addSmashAnaWatermark(rawCanvas));
          })
          .catch((err) => {
            const s = document.getElementById('share-hide-style');
            if (s) s.remove();
            canvasBox.style.position = origPosition;
            canvasBox.style.top = origTop;
            window.scrollTo(0, savedScrollY);
            reject(err);
          });
      });
    });
  }

  /**
   * 共通：画像付きXシェアモーダルを表示
   * スマホでもいきなりOS共有シートへ飛ばさず、直接「𝕏でシェア」からX投稿画面を開ける統一UIを表示する
   */
  window.openImageShareModal = async function ({
    title,
    canvas,
    filename,
    shareText,
    shareUrl,
    onCopyUrl
  }) {
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const file = blob ? new File([blob], filename, { type: 'image/png' }) : null;
    const canNativeFileShare =
      isMobile && file && navigator.canShare && navigator.canShare({ files: [file] });

    // 画像をクリップボードへ自動コピー試行（PC / 対応スマホブラウザ）
    let copied = false;
    if (navigator.clipboard && window.ClipboardItem && blob) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }

    const old = document.getElementById('smashana-share-modal');
    if (old) old.remove();

    const dataUrl = canvas.toDataURL('image/png');
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

    const statusMsg = copied
      ? '画像をコピーしました。下の「𝕏 でシェア」を押して、投稿欄に貼り付けて（Ctrl+V / ペースト）ポストできます。'
      : isMobile
        ? '画像を長押し保存（または「画像保存」）してから、「𝕏 でシェア」でX投稿画面に添付してください。'
        : 'ブラウザ仕様により自動コピーできませんでした。下の「画像保存」または画像を右クリックコピーしてから、X投稿画面に添付してください。';

    const overlay = document.createElement('div');
    overlay.id = 'smashana-share-modal';
    overlay.className = 'share-modal-overlay';
    overlay.innerHTML = `
      <div class="share-modal-card" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="share-modal-header">
          <div class="share-modal-title">${title}</div>
          <button type="button" class="share-modal-close" aria-label="閉じる">×</button>
        </div>
        <div class="share-modal-status ${copied ? '' : 'warn'}">${statusMsg}</div>
        <img class="share-modal-preview" src="${dataUrl}" alt="シェア用画像プレビュー">
        <div class="share-modal-actions">
          <a class="x-share-btn" href="${intentUrl}" target="_blank" rel="noopener noreferrer"><span class="x-glyph" aria-hidden="true">𝕏</span>でシェア</a>
          <button type="button" class="url-copy-btn" id="modal-download-img">画像保存</button>
          ${canNativeFileShare ? '<button type="button" class="url-copy-btn" id="modal-native-share">アプリへ画像付き共有</button>' : ''}
          ${onCopyUrl ? '<button type="button" class="url-copy-btn" id="modal-copy-url"><svg class="btn-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>URLコピー</button>' : ''}
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('.share-modal-close')) {
        overlay.remove();
      }
    });

    document.body.appendChild(overlay);

    const dlBtn = document.getElementById('modal-download-img');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('画像を保存しました');
      });
    }

    const nativeBtn = document.getElementById('modal-native-share');
    if (nativeBtn && canNativeFileShare) {
      nativeBtn.addEventListener('click', async () => {
        try {
          await navigator.share({ files: [file], text: shareText });
        } catch (_) {}
      });
    }

    const urlBtn = document.getElementById('modal-copy-url');
    if (urlBtn && onCopyUrl) {
      urlBtn.addEventListener('click', onCopyUrl);
    }
  };

  window.copyTierShareUrl = function () {
    const url = buildShareUrl();
    // 現在のアドレスバーのハッシュも更新して確認しやすくする
    try {
      window.history.replaceState(null, '', '#' + url.split('#')[1]);
    } catch (_) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => showToast('共有URLをコピーしました！'))
        .catch(() => {
          window.prompt('以下のURLをコピーして共有してください:', url);
        });
    } else {
      window.prompt('以下のURLをコピーして共有してください:', url);
    }
  };

  window.postTierToX = async function () {
    const btn = document.getElementById('tier-post-x');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '画像生成中...';
    }
    try {
      const state = serializeTierState();
      const rawTitle = state.h || 'Tier表';
      const title = rawTitle.length > 30 ? rawTitle.slice(0, 30) + '…' : rawTitle;
      // Xの140字制限に引っ掛からないよう、ポスト文には常に本番の短い固定URLを使用（画像は添付/貼り付け）
      const publicUrl = 'https://pheasantzelda.github.io/rank_creater.html';

      const shareText =
        `${title}\n\n` +
        `#スマアナ #スマブラSP #Tier表\n${publicUrl}`;

      const canvas = await captureTierCanvas();
      await window.openImageShareModal({
        title: 'Tier表を画像付きでXにシェア',
        canvas,
        filename: 'TIER-LIST.png',
        shareText,
        shareUrl: publicUrl,
        onCopyUrl: window.copyTierShareUrl
      });
    } catch (err) {
      console.error('画像付きシェアの準備に失敗しました:', err);
      alert('画像の生成に失敗しました。ページを再読み込みしてお試しください。');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initPoolRegistry();

    // タイトル入力欄（#tier-title-input）と .MUTITLE h2 を双方向同期
    const titleInput = document.getElementById('tier-title-input');
    const titleH2 = document.querySelector('.MUTITLE h2');
    if (titleInput && titleH2) {
      titleInput.addEventListener('input', () => {
        titleH2.innerText = titleInput.value;
      });
      titleH2.addEventListener('input', () => {
        titleInput.value = titleH2.innerText.trim();
      });
    }

    // select.js の初期化完了後にハッシュ復元を実行
    setTimeout(restoreFromHash, 150);
  });
})();
