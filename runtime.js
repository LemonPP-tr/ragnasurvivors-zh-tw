// Ragna Survivors 繁體中文翻譯 runtime（由載入器注入，字典來自 dict.json）
// 譯名原則：RO 台版慣用譯名優先，其次 rAthenaCN 譯名簡轉繁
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
      if (/[A-Za-zÀ-ÿ]{3,}/.test(out)) collectMissing(trimmed);
      return out;
    }
    collectMissing(trimmed);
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
