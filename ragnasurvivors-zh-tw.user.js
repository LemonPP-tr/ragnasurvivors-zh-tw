// ==UserScript==
// @name         Ragna Survivors 繁體中文翻譯
// @namespace    https://github.com/LemonPP-tr/ragnasurvivors-zh-tw
// @downloadURL  https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @updateURL    https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @version      1.0.32
// @description  Ragna Survivors（RO 同人遊戲）繁體中文翻譯（載入器：字典與 runtime 從 GitHub 抓取，更新翻譯不用重裝；字典沒翻到的字串以 Google 機翻備援）
// @author       米米
// @match        https://ragnasurvivors.online/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      raw.githubusercontent.com
// @connect      translate.googleapis.com
// ==/UserScript==

(function () {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/';
  let injected = false;

  function inject(runtime, dictText) {
    if (injected) return;
    injected = true;
    const s = document.createElement('script');
    s.textContent = 'window.__ragnaZhTwDict=' + dictText + ';\n' + runtime;
    (document.documentElement || document).appendChild(s);
    s.remove();
  }

  function fetchText(name) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: BASE + name + '?t=' + Date.now(),
        onload: (r) => (r.status === 200 ? resolve(r.responseText) : reject(new Error(name + ' HTTP ' + r.status))),
        onerror: () => reject(new Error(name + ' 網路錯誤')),
        ontimeout: () => reject(new Error(name + ' 逾時')),
      });
    });
  }

  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function verify(name, text, meta) {
    if (!meta || typeof meta.sha256 !== 'string') throw new Error(name + ' manifest 缺少 sha256');
    if ((await sha256(text)) !== meta.sha256) throw new Error(name + ' SHA-256 驗證失敗');
  }

  function useCache(err) {
    console.error('[Ragna 繁中] 從 GitHub 載入失敗，改用本地快取：', err);
    try {
      const cache = GM_getValue('zhTwCache', null);
      if (cache && cache.runtime && cache.dictText) { inject(cache.runtime, cache.dictText); return; }
    } catch (e) { /* 快取讀取失敗就維持原文 */ }
    console.error('[Ragna 繁中] 無可用快取，本次維持原文');
  }


  // 機翻備援通道：runtime 在頁面 context 無法跨域 fetch Google 翻譯，
  // 改由載入器用 GM_xmlhttpRequest 代打，經 CustomEvent 橋接回傳。
  // 節流：同時最多 3 個請求、每個完成後間隔 250ms；失敗回 null 維持原文。
  let mtActive = 0;
  const mtJobQueue = [];
  function gmTranslate(text) {
    return new Promise((resolve) => {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-TW&dt=t&q='
        + encodeURIComponent(text);
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 10000,
        onload: (r) => {
          try {
            if (r.status !== 200) return resolve(null);
            const data = JSON.parse(r.responseText);
            const out = (data[0] || []).map((seg) => seg[0] || '').join('');
            resolve(out || null);
          } catch (e) { resolve(null); }
        },
        onerror: () => resolve(null),
        ontimeout: () => resolve(null),
      });
    });
  }
  function mtPump() {
    while (mtActive < 3 && mtJobQueue.length) {
      const job = mtJobQueue.shift();
      mtActive++;
      gmTranslate(job.text).then((r) => {
        mtActive--;
        job.resolve(r);
        setTimeout(mtPump, 250);
      });
    }
  }
  function mtFetch(text) {
    return new Promise((resolve) => {
      mtJobQueue.push({ text, resolve });
      mtPump();
    });
  }
  document.addEventListener('ragna-zhtw-mt-request', (e) => {
    let payload;
    try { payload = JSON.parse(e.detail); } catch (err) { return; }
    const texts = Array.isArray(payload.texts) ? payload.texts.slice(0, 20) : [];
    Promise.all(texts.map((t) => (typeof t === 'string' && t.length <= 500 ? mtFetch(t) : Promise.resolve(null))))
      .then((results) => {
        try {
          const CE = (document.defaultView || window).CustomEvent;
          document.dispatchEvent(new CE('ragna-zhtw-mt-response', {
            detail: JSON.stringify({ id: payload.id, results }),
          }));
        } catch (err) { /* 回傳失敗就維持原文 */ }
      });
  });

  (async () => {
    try {
      const manifest = JSON.parse(await fetchText('manifest.json'));
      if (manifest.schema !== 1 || !manifest.files) throw new Error('manifest schema 不符');
      const [runtime, dictText] = await Promise.all([fetchText('runtime.js'), fetchText('dict.json')]);
      await Promise.all([
        verify('runtime.js', runtime, manifest.files['runtime.js']),
        verify('dict.json', dictText, manifest.files['dict.json']),
      ]);
      JSON.parse(dictText); // 確認字典是合法 JSON 才注入
      inject(runtime, dictText);
      try { GM_setValue('zhTwCache', { runtime, dictText, revision: manifest.revision }); }
      catch (e) { /* 快取寫入失敗（如超過儲存上限）不影響本次翻譯 */ }
    } catch (err) {
      useCache(err);
    }
  })();
})();
