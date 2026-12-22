// Ragna Survivors 繁體中文翻譯 runtime（由載入器注入，字典來自 dict.json）
// 譯名原則：RO 台版慣用譯名優先，其次 rAthenaCN 譯名簡轉繁；
// 非 RO 名詞用遊戲既有譯法與台灣 MMO/倖存者玩家慣用語。
// 優先序：字典 > 句型 > 子字串 > 機翻備援（Google 翻譯，經載入器 GM 通道）。
(function () {
  'use strict';
  const DICT = window.__ragnaZhTwDict || {};
  // 含動態數字的句型
  const PATTERNS = [
    [/^(\d+) online$/, '$1 人在線'],
    [/^Channel (\d+) · (\d+) players online/, '頻道 $1 · $2 人在線'],
    [/^Connected to Prontera channel (\d+)\.$/, '已連接到普隆德拉頻道 $1。'],
    [/^Welcome to Prontera, (.+)!$/, '歡迎來到普隆德拉，$1！'],
    [/^Mini-boss at (.+)$/, '小 BOSS 於 $1 出現'],
    [/^Time (.+)$/, '時間 $1'],
    [/^Run level (\d+)$/, '本局等級 $1'],
    [/^Monsters (\d+)$/, '怪物 $1'],
    [/^Bosses (\d+)$/, 'BOSS $1'],
    [/^Class (.+)$/, '職業 $1'],
    [/^Stage items \((\d+)\)$/, '關卡道具（$1）'],
    [/^Lv (\d+)$/, 'Lv $1'],
    [/^Ver o perfil de (.+)$/, '查看 $1 的個人檔案'],
    [/^View (.+)'s profile$/, '查看 $1 的個人檔案'],
    [/^Chegou ao 99 em (.+)$/, '在 $1 達到 99 級'],
    [/^nível do item (\d+)$/, '道具等級 $1'],
    [/^item level (\d+)$/i, '道具等級 $1'],
    [/^Canal (\d+) · (\d+) jogador(?:es)? online/, '頻道 $1 · $2 人在線'],
    [/^頻道 (\d+) · (\d+) jogador(?:es)? 線上/, '頻道 $1 · $2 人在線'],
    [/^Você tem (\d+)$/, '你有 $1'],
    [/^Você tem (\d+) · cai a partir do nível (\d+) \(fase (\d+)\+\)$/, '你有 $1 · 自等級 $2 起掉落（階段 $3+）'],
    [/^你 tem (\d+)$/, '你有 $1'],
    [/^你 tem (\d+) · cai a partir do nível (\d+) \(fase (\d+)\+\)$/, '你有 $1 · 自等級 $2 起掉落（階段 $3+）'],
    [/^(?:Você|你) foi para o canal (\d+)\.$/, '你已前往頻道 $1。'],
    [/^entre na sala · (.+)$/, '加入房間 · $1'],
    [/^(\d+) of (\d+) tickets sold$/, '已售出 $1 / $2 張票券'],
    [/^(\d+) de (\d+) (?:tickets|bilhetes|boletos) vendidos?$/, '已售出 $1 / $2 張票券'],
    [/^(\d+) listings · (?:página|page) (\d+) (?:de|of) (\d+)$/, '$1 件上架商品 · 第 $2 / $3 頁'],
    [/^(\d+) streamers? now$/, '目前 $1 位實況主'],
    [/^(\d+) slots · ★ = (?:Saved|已保留)$/, '$1 個欄位 · ★ = 已保留'],
    [/^(\d+) (?:天|days?) VIP$/, '$1 天 VIP'],
    [/^([\d.,]+) Ragna Points$/, '$1 Ragna 點數'],
    [/^([\d.,]+) Ragna Points（僅限使用 Pix 付款）$/, '$1 Ragna 點數（僅限使用 Pix 付款）'],
  ];

  // 未翻譯字串收集：JS 動態載入或伺服器回傳的文字，字典裡沒有的先記下來，
  // 之後在主控台執行 __zhTwExport() 就能匯出清單補翻譯。
  const MISSING = new Set();
  try {
    (JSON.parse(localStorage.getItem('zhTwMissing') || '[]')).forEach((s) => MISSING.add(s));
  } catch (e) { /* ignore */ }
  let saveTimer = null;
  function collectMissing(s) {
    if (s.length < 3 || s.length > 1000) return;
    if (!/[A-Za-zÀ-ÿ]{3,}/.test(s)) return; // 至少 3 個拉丁字母，跳過純數字/符號
    if (MISSING.has(s)) return;
    MISSING.add(s);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem('zhTwMissing', JSON.stringify([...MISSING])); } catch (e) { /* ignore */ }
    }, 1000);
  }
  window.__zhTwMissing = MISSING;
  window.__zhTwExport = function () {
    const list = [...MISSING].sort();
    console.log(list.join('\n'));
    return list;
  };
  window.__zhTwClearMissing = function () {
    MISSING.clear();
    try { localStorage.removeItem('zhTwMissing'); } catch (e) { /* ignore */ }
  };

  // 子字串替換：NPC 名稱常跟稱號/等級黏在同一段文字裡，整段對不到字典，
  // 所以整段沒命中時，再把已知詞彙逐一換掉（長詞優先，詞邊界避免誤傷其他單字）。
  // 字典有數千條，用首詞索引只套用文字中實際出現的詞，避免拖慢 Canvas 繪字。
  const SUBSTRING_INDEX = new Map();
  for (const k of Object.keys(DICT)) {
    if (k.length < 4 || k.length > 60) continue;
    const first = (k.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*/) || [])[0];
    if (!first) continue;
    if (!SUBSTRING_INDEX.has(first)) SUBSTRING_INDEX.set(first, []);
    SUBSTRING_INDEX.get(first).push([
      new RegExp('(?<![A-Za-zÀ-ÿ0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ0-9])', 'g'),
      DICT[k], k.length,
    ]);
  }
  for (const rules of SUBSTRING_INDEX.values()) rules.sort((a, b) => b[2] - a[2]);

  // 機翻備援（最後手段）：字典/句型/子字串都沒處理乾淨的外文字串，
  // 排隊經載入器的 GM_xmlhttpRequest 通道送 Google 翻譯（sl=auto&tl=zh-TW），
  // 結果快取在 localStorage。字典永遠優先：之後字典補上正式翻譯，
  // translateUncached 會先命中字典，機翻快取自動被取代。
  // 不機翻：玩家名字樣式、聊天前綴、ID/路徑/URL/email、純數值、過長字串。
  const MT_CACHE_KEY = 'zhTwMtCache';
  const MT_DAILY_KEY = 'zhTwMtDaily';
  const MT_DAILY_MAX = 800; // 每日機翻字串上限，避免濫用非官方端點
  const MT_SESSION_MAX = 500;
  let mtCache = {};
  try { mtCache = JSON.parse(localStorage.getItem(MT_CACHE_KEY) || '{}') || {}; } catch (e) { mtCache = {}; }
  const mtPending = new Set();
  const mtQueue = [];
  const mtRequests = new Map();
  let mtTimer = null;
  let mtReqId = 0;
  let mtSessionCount = 0;
  let mtSaveTimer = null;
  let mtDomTimer = null;

  function mtEligible(s) {
    if (s.length < 3 || s.length > 500) return false;
    if (!/[A-Za-zÀ-ÿ]{3,}/.test(s)) return false;
    if (/https?:\/\/|www\.|@/.test(s)) return false; // URL / email
    if (/\.(png|jpg|jpeg|gif|webp|mp3|ogg|wav|json|js|css|woff2?)$/i.test(s)) return false;
    if (/^[a-z0-9]+([_-][a-z0-9]+)+$/i.test(s)) return false; // id / key
    if (/^[A-Za-z0-9+/=]{40,}$/.test(s)) return false; // base64
    if (/^[\d\s.,:%+\-/()×x]+$/i.test(s)) return false; // 純數值
    if (/^[A-Za-z0-9_]{2,20}:\s/.test(s)) return false; // 聊天前綴樣式 Name: ...
    if (/^[A-Za-z][A-Za-z0-9_.-]*$/.test(s) && /[0-9_]/.test(s)) return false; // 玩家名字樣式
    // 已大多是中文、只剩一兩個外文詞（多半專有名詞）就不機翻，避免整句被機翻改掉
    if (/[\u4e00-\u9fff]/.test(s) && (s.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).length < 2) return false;
    return true;
  }

  function mtDailyCount() {
    try {
      const d = JSON.parse(localStorage.getItem(MT_DAILY_KEY) || '{}');
      const today = new Date().toISOString().slice(0, 10);
      return d.date === today ? (d.count || 0) : 0;
    } catch (e) { return 0; }
  }
  function mtDailyAdd(n) {
    try {
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem(MT_DAILY_KEY, JSON.stringify({ date: today, count: mtDailyCount() + n }));
    } catch (e) { /* ignore */ }
  }

  function mtSaveCache() {
    clearTimeout(mtSaveTimer);
    mtSaveTimer = setTimeout(() => {
      try {
        const keys = Object.keys(mtCache);
        if (keys.length > 3000) {
          const trimmed = {};
          keys.slice(-3000).forEach((k) => { trimmed[k] = mtCache[k]; });
          mtCache = trimmed;
        }
        localStorage.setItem(MT_CACHE_KEY, JSON.stringify(mtCache));
      } catch (e) {
        // 超出配額就砍半再試一次，失敗也不影響遊戲
        try {
          const keys = Object.keys(mtCache);
          const trimmed = {};
          keys.slice(-Math.floor(keys.length / 2)).forEach((k) => { trimmed[k] = mtCache[k]; });
          mtCache = trimmed;
          localStorage.setItem(MT_CACHE_KEY, JSON.stringify(mtCache));
        } catch (e2) { /* ignore */ }
      }
    }, 1000);
  }

  function mtEnqueue(s) {
    if (mtCache[s] || mtPending.has(s)) return;
    if (mtSessionCount >= MT_SESSION_MAX) return;
    if (mtDailyCount() + mtQueue.length >= MT_DAILY_MAX) return;
    mtPending.add(s);
    mtQueue.push(s);
    clearTimeout(mtTimer);
    mtTimer = setTimeout(mtFlush, 600); // 收集一小批再送，節流
  }

  function mtFlush() {
    if (!mtQueue.length) return;
    const batch = mtQueue.splice(0, 20);
    mtSessionCount += batch.length;
    mtDailyAdd(batch.length);
    const id = ++mtReqId;
    mtRequests.set(id, batch);
    setTimeout(() => { // 載入器沒回應就放棄這批，維持原文
      if (mtRequests.delete(id)) batch.forEach((s) => mtPending.delete(s));
    }, 20000);
    try {
      document.dispatchEvent(new CustomEvent('ragna-zhtw-mt-request', {
        detail: JSON.stringify({ id, texts: batch }),
      }));
    } catch (e) {
      mtRequests.delete(id);
      batch.forEach((s) => mtPending.delete(s));
    }
    if (mtQueue.length) {
      clearTimeout(mtTimer);
      mtTimer = setTimeout(mtFlush, 800);
    }
  }

  document.addEventListener('ragna-zhtw-mt-response', (e) => {
    let payload;
    try { payload = JSON.parse(e.detail); } catch (err) { return; }
    const batch = mtRequests.get(payload.id);
    if (!batch) return;
    mtRequests.delete(payload.id);
    let changed = false;
    batch.forEach((s, i) => {
      mtPending.delete(s);
      const r = payload.results && payload.results[i];
      if (typeof r === 'string' && r && r !== s && /[\u4e00-\u9fff]/.test(r)) {
        mtCache[s] = r;
        changed = true;
      }
    });
    if (!changed) return;
    mtSaveCache();
    // 清掉相關的翻譯快取，讓畫面文字重新套用機翻結果
    for (const key of [...TRANSLATE_CACHE.keys()]) {
      if (mtCache[key.trim()]) TRANSLATE_CACHE.delete(key);
    }
    clearTimeout(mtDomTimer);
    mtDomTimer = setTimeout(() => {
      if (document.body) translateNode(document.body);
    }, 300);
  });

  // 回傳機翻快取或排入佇列；null 表示目前沒有機翻可用（先顯示原文/半翻譯）
  function mtFallback(trimmed) {
    if (mtCache[trimmed]) return mtCache[trimmed];
    if (mtEligible(trimmed)) mtEnqueue(trimmed);
    return null;
  }

  const TRANSLATE_CACHE = new Map();
  function translate(text) {
    if (typeof text !== 'string' || !text) return text;
    const cached = TRANSLATE_CACHE.get(text);
    if (cached !== undefined) return cached;
    const result = translateUncached(text);
    if (TRANSLATE_CACHE.size < 30000) TRANSLATE_CACHE.set(text, result);
    return result;
  }

  function translateUncached(text) {
    const trimmed = text.trim();
    if (DICT[trimmed]) return text.replace(trimmed, () => DICT[trimmed]);
    for (const [re, rep] of PATTERNS) {
      if (re.test(trimmed)) return text.replace(trimmed, trimmed.replace(re, rep));
    }
    const words = new Set(text.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*/g) || []);
    const candidates = [];
    for (const w of words) {
      const rules = SUBSTRING_INDEX.get(w);
      if (rules) candidates.push(...rules);
    }
    candidates.sort((a, b) => b[2] - a[2]);
    let out = text;
    const placeholders = [];
    for (const [re, rep] of candidates) {
      out = out.replace(re, () => {
        placeholders.push(rep);
        return '\uE000' + (placeholders.length - 1) + '\uE001';
      });
    }
    out = out.replace(/\uE000(\d+)\uE001/g, (m, i) => placeholders[Number(i)]);
    if (out !== text) {
      if (/[A-Za-zÀ-ÿ]{3,}/.test(out)) {
        collectMissing(trimmed);
        // 半翻譯殘留外文：機翻整句當備援（字典補上後自動取代）
        const mt = mtFallback(trimmed);
        if (mt) return text.replace(trimmed, () => mt);
      }
      return out;
    }
    collectMissing(trimmed);
    const mt = mtFallback(trimmed);
    if (mt) return text.replace(trimmed, () => mt);
    return text;
  }

  // 3) 資料攔截收集：遊戲內容（NPC、道具、技能說明等）若是動態載入的
  // JSON/API 資料，JS 檔案裡抓不到，就在資料進到遊戲時先把文字字串收集起來。
  function looksLikeText(s) {
    if (s.length < 3 || s.length > 500) return false;
    if (!/[A-Za-zÀ-ÿ]{3,}/.test(s)) return false;
    if (/^(https?:)?\/\//.test(s)) return false; // URL
    if (/^[a-z0-9]+([_-][a-z0-9]+)+$/.test(s)) return false; // id / key
    if (/\.(png|jpg|jpeg|gif|webp|mp3|ogg|wav|json|js|css|woff2?)$/i.test(s)) return false;
    if (/^[A-Za-z0-9+/=]{40,}$/.test(s)) return false; // base64
    return true;
  }
  function harvest(value, depth) {
    if (depth > 8 || value == null) return;
    if (typeof value === 'string') {
      if (looksLikeText(value) && !DICT[value.trim()]) collectMissing(value.trim());
      return;
    }
    if (Array.isArray(value)) { value.forEach((v) => harvest(v, depth + 1)); return; }
    if (typeof value === 'object') Object.values(value).forEach((v) => harvest(v, depth + 1));
  }
  function harvestText(text) {
    if (!text || text.length > 5000000) return;
    try { harvest(JSON.parse(text), 0); } catch (e) { /* 不是 JSON 就跳過 */ }
  }
  if (window.fetch && !window.fetch.__zhTwPatched) {
    const origFetch = window.fetch;
    const patched = function (...args) {
      const p = origFetch.apply(this, args);
      p.then((res) => {
        try {
          const type = (res.headers && res.headers.get('content-type')) || '';
          if (/json|text/.test(type)) res.clone().text().then(harvestText).catch(() => {});
        } catch (e) { /* ignore */ }
      }).catch(() => {});
      return p;
    };
    patched.__zhTwPatched = true;
    window.fetch = patched;
  }
  if (window.XMLHttpRequest && !XMLHttpRequest.prototype.__zhTwPatched) {
    XMLHttpRequest.prototype.__zhTwPatched = true;
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (...args) {
      this.addEventListener('load', () => {
        try {
          if (!this.responseType || this.responseType === 'text') harvestText(this.responseText);
          else if (this.responseType === 'json') harvest(this.response, 0);
        } catch (e) { /* ignore */ }
      });
      return origOpen.apply(this, args);
    };
  }

  // 1) DOM 文字替換
  function translateNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = translate(node.nodeValue);
      if (t !== node.nodeValue) node.nodeValue = t;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const attr of ['placeholder', 'title', 'aria-label']) {
      const v = node.getAttribute && node.getAttribute(attr);
      if (v) {
        const t = translate(v);
        if (t !== v) node.setAttribute(attr, t);
      }
    }
    node.childNodes.forEach(translateNode);
  }

  function downloadMissing() {
    const list = [...MISSING].sort();
    const blob = new Blob([list.join('\n')], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ragnasurvivors-untranslated.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  window.__zhTwDownload = downloadMissing;

  function startDom() {
    if (!document.body) return;
    // 左下角小按鈕：下載收集到的未翻譯清單，傳給翻譯者補齊
    const btn = document.createElement('button');
    btn.textContent = '下載未翻譯清單';
    btn.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:999999;font-size:12px;padding:4px 8px;opacity:.75;background:#222;color:#fff;border:1px solid #888;border-radius:6px;cursor:pointer';
    btn.addEventListener('click', downloadMissing);
    document.body.appendChild(btn);
    translateNode(document.body);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData') translateNode(m.target);
        m.addedNodes && m.addedNodes.forEach(translateNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // 2) Canvas 文字攔截（遊戲若用 Canvas 畫字）
  const proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (proto && !proto.__zhTwPatched) {
    proto.__zhTwPatched = true;
    const fillText = proto.fillText;
    const strokeText = proto.strokeText;
    proto.fillText = function (text, ...rest) {
      return fillText.call(this, translate(String(text)), ...rest);
    };
    proto.strokeText = function (text, ...rest) {
      return strokeText.call(this, translate(String(text)), ...rest);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDom);
  } else {
    startDom();
  }
})();
