// ==UserScript==
// @name         Ragna Survivors 繁體中文翻譯
// @namespace    https://github.com/LemonPP-tr/ragnasurvivors-zh-tw
// @downloadURL  https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @updateURL    https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @version      1.3.6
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
  let dictDispatched = false;

  // ===== import map 源頭攔截（網友方式整合，失敗退回 runtime 畫面替換）=====
  // document-start 同步插入 import map，把 /assets/i18n-*.js 導向 patch 版：
  // 翻譯模組載入後、遊戲套用前，先以字典把 en/data/ui 字串換成中文；
  // items.json 抓回來後同樣換中文。字典由下方載入流程抓 main 最新版
  // （manifest SHA-256 驗證後）經 CustomEvent 送進頁面，不固定 commit。
  // 任一步失敗（找不到檔名、patch 未命中、注入太晚）只放棄源頭攔截，
  // runtime 畫面替換照常運作，不擋遊戲。需油猴 Content Script API 選
  // 「UserScripts API Dynamic」，否則 document-start 注入可能晚於模組載入。
  function dispatchDict(dictText, onlyIfNone) {
    if (!dictText || (onlyIfNone && dictDispatched)) return;
    dictDispatched = true;
    try {
      const CE = (document.defaultView || window).CustomEvent;
      document.dispatchEvent(new CE('ragna-zhtw-dict', { detail: dictText }));
    } catch (e) { /* 送不到就靠 runtime 畫面替換 */ }
  }

  function installImportMapHook() {
    try { localStorage.setItem('ragna-survivors:lang', 'en'); } catch (e) { /* 忽略 */ }
    // 頁面橋接：window.__zh 供 patch 版 i18n 模組呼叫
    const bridge = document.createElement('script');
    bridge.textContent = `(() => {
      let dict = {};
      let resolveReady;
      const ready = new Promise((r) => { resolveReady = r; });
      setTimeout(() => resolveReady(null), 8000); // 字典太慢不擋遊戲，退回畫面替換
      document.addEventListener('ragna-zhtw-dict', (e) => {
        try { dict = JSON.parse(e.detail) || {}; } catch (err) { dict = {}; }
        resolveReady(dict);
      });
      const marks = (t) => (t.match(/\\{\\w*\\}|<[^>]*>?/g) ?? []).sort().join();
      const zh = (text) => {
        const out = Object.hasOwn(dict, text) ? dict[text] : null;
        return typeof out === 'string' && marks(out) === marks(text) ? out : text;
      };
      const walk = (node, depth) => {
        if (!node || typeof node !== 'object' || depth > 12) return;
        for (const [k, v] of Object.entries(node)) {
          if (typeof v === 'string') node[k] = zh(v);
          else walk(v, depth + 1);
        }
      };
      window.__zh = {
        ready,
        applySafe(getMods) {
          try { for (const m of getMods()) walk(m && m.default, 0); }
          catch (e) { console.warn('[Ragna 繁中] 源頭套用失敗，退回畫面替換', e); }
        },
        async items(json) {
          await ready;
          try {
            walk(json, 0);
            // 同英文不同分類：道具名依 ID 覆蓋（扁平字典放 UI/怪物/技能名）
            const byId = { 947:'硬角',1213:'大駒短劍',1214:'大駒短劍',1215:'大駒短劍',1237:'魔短劍 闇噬',1252:'卡塔勒拳刃',1253:'卡塔勒拳刃',1504:'鐵錘',1505:'鐵錘',1506:'鐵錘',1528:'聖錘 十字星',1540:'聖錘 十字星',1607:'智慧魔杖',1608:'智慧魔杖',1609:'智慧魔杖',1752:'火箭矢',1814:'秘拳套 閃光',1816:'秘拳套 閃光',1960:'瑪哪鞭子',2105:'鋼盾',2106:'鋼盾',2403:'長靴',2404:'長靴',5054:'卡滋爆米花假髮',5150:'活動帽',5226:'夢想升空竹蜻蜓',7033:'毒魔菇芽孢',13009:'古錠劍' };
            if (json && typeof json === 'object') {
              for (const [id, name] of Object.entries(byId)) {
                if (json[id] && typeof json[id].n === 'string') json[id].n = name;
              }
            }
          } catch (e) {}
          return json;
        },
      };
    })();`;
    (document.documentElement || document).appendChild(bridge);
    bridge.remove();

    const read = (url) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, false); // 必須同步，晚一步遊戲就載入原版模組
      xhr.send();
      if (xhr.status !== 200) throw new Error(url + ' HTTP ' + xhr.status);
      return xhr.responseText;
    };
    const home = read('/');
    const m = home.match(/\/assets\/i18n-[\w-]+\.js/);
    if (!m) throw new Error('首頁找不到 i18n 檔名');
    const path = m[0];
    let code = read(path);
    code = code.replaceAll('"./', '"' + location.origin + '/assets/');
    // patch 1：翻譯檔載入完、遊戲套用前換中文（精確字串優先，正則泛化備援；
    // 變數名若改版不同，applySafe 的 try/catch 會吞掉 ReferenceError 不擋遊戲）
    const exact1 = 'ce[u]?.().catch(()=>{})]);';
    if (code.includes(exact1)) {
      code = code.replace(exact1, 'ce[u]?.().catch(()=>{}),window.__zh.ready]);window.__zh.applySafe(()=>[e,t,o]);');
    } else if (/([\w$]+)\[([\w$]+)\]\?\.\(\)\.catch\(\(\)=>\{\}\)\]\);/.test(code)) {
      code = code.replace(/([\w$]+)\[([\w$]+)\]\?\.\(\)\.catch\(\(\)=>\{\}\)\]\);/,
        '$1[$2]?.().catch(()=>{}),window.__zh.ready]);window.__zh.applySafe(()=>[e,t,o]);');
    } else {
      throw new Error('patch1 未命中（i18n 結構已改版）');
    }
    // patch 2：items.json 抓回來後換中文
    const exact2 = '.then(e=>e.ok?e.json():null)';
    if (code.includes(exact2)) {
      code = code.replace(exact2, exact2 + '.then(j=>window.__zh.items(j))');
    } else if (/\.then\(([\w$]+)=>\1\.ok\?\1\.json\(\):null\)/.test(code)) {
      code = code.replace(/\.then\(([\w$]+)=>\1\.ok\?\1\.json\(\):null\)/,
        '.then($1=>$1.ok?$1.json():null).then(j=>window.__zh.items(j))');
    } else {
      console.warn('[Ragna 繁中] patch2 未命中，道具維持 runtime 攔截');
    }
    const imports = { [location.origin + path]: URL.createObjectURL(new Blob([code], { type: 'text/javascript' })) };
    // atlas patch：局內地圖原本沒啟用相機控制，右鍵拖曳不能轉視角。
    // 啟用局內地圖的原生右鍵拖曳（不改俯仰/縮放/霧色），由手殘專用
    // 「轉視角」打勾旗標 window.__zhTwCamRotate 控制；局內不開放 Q/E。
    // patch 失敗只放棄局內轉視角，不影響翻譯攔截與遊戲載入。
    try {
      const idx = home.match(/\/assets\/index-[\w-]+\.js/);
      if (!idx) throw new Error('首頁找不到 index 檔名');
      const atlasName = (read(idx[0]).match(/assets\/(atlas-[\w-]+\.js)/) || [])[1];
      if (!atlasName) throw new Error('index 找不到 atlas 檔名');
      let atlas = read('/assets/' + atlasName);
      const patches = [
        // enableControls(1) = 局內模式：只登記相機控制，不改 controls/霧色
        ['enableControls(){this.controls=!0,Pi=this,a8(),this.sky.copy(Vp),this.fog.color.copy(this.sky),this.scene.fog=this.fog}',
         'enableControls(__zhRun){this.controls=!__zhRun,this.__zhInRun=!!__zhRun,Pi=this,a8();if(!__zhRun){this.sky.copy(Vp),this.fog.color.copy(this.sky),this.scene.fog=this.fog}window.__zhTwCamYaw=this.targetYaw}'],
        // 局內地圖載入後啟用
        ['this.map=n,this.redOn=', 'this.map=n,n.enableControls(1),this.redOn='],
        // 未打勾時局內右鍵拖曳不轉
        ['window.addEventListener("pointerdown",o=>{if(!Pi||o.pointerType!=="mouse"||o.button!==2||!Uv(o))return;',
         'window.addEventListener("pointerdown",o=>{if(!Pi||o.pointerType!=="mouse"||o.button!==2||!Uv(o))return;if(Pi.__zhInRun&&window.__zhTwCamRotate===false)return;'],
        // 局內雙擊右鍵不重置視角（避免跟右鍵選單衝突）
        ['if(t-Dd<330){Pi.resetView(),Dd=0,aa=null;return}',
         'if(t-Dd<330&&!Pi.__zhInRun){Pi.resetView(),Dd=0,aa=null;return}'],
        // 局內只用右鍵拖曳，不開放 Q/E/R
        ['window.addEventListener("keydown",o=>{if(!Pi||n8(o)||o.repeat)return;',
         'window.addEventListener("keydown",o=>{if(!Pi||n8(o)||o.repeat||Pi.__zhInRun)return;'],
        // 暴露 yaw 給 runtime 自動撿物/閃躲座標補償
        ['rotateBy(t,e=!1){this.targetYaw+=t,e||(this.yaw=this.targetYaw)}',
         'rotateBy(t,e=!1){this.targetYaw+=t,e||(this.yaw=this.targetYaw),window.__zhTwCamYaw=this.targetYaw}'],
      ];
      for (const [from, to] of patches) {
        if (!atlas.includes(from)) throw new Error('atlas patch 未命中：' + from.slice(0, 40));
        atlas = atlas.replace(from, to);
      }
      atlas = atlas.replaceAll('"./', '"' + location.origin + '/assets/');
      atlas = atlas.replaceAll('"assets/', '"' + location.origin + '/assets/');
      imports[location.origin + '/assets/' + atlasName] =
        URL.createObjectURL(new Blob([atlas], { type: 'text/javascript' }));
      window.__camHook = 'ok';
    } catch (e) {
      window.__camHook = 'fallback';
      console.warn('[Ragna 繁中] 局內轉視角 patch 失敗，維持原本視角：', e && e.message);
    }
    if (document.querySelector('script[type=module][src]')) throw new Error('注入太晚，模組已載入');
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports });
    (document.head || document.documentElement).appendChild(map);
    window.__i18nHook = 'ok';
  }
  try { installImportMapHook(); }
  catch (e) {
    window.__i18nHook = 'fallback';
    console.warn('[Ragna 繁中] import map 攔截失敗，退回畫面替換：', e && e.message);
  }
  // 字典 3 秒內沒抓到最新版，先送 GM 快取字典給源頭攔截用（不擋遊戲太久）
  setTimeout(() => {
    try {
      const cache = GM_getValue('zhTwCache', null);
      if (cache && cache.dictText) dispatchDict(cache.dictText, true);
    } catch (e) { /* 無快取就等最新版或逾時退回 */ }
  }, 3000);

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
      if (cache && cache.runtime && cache.dictText) { dispatchDict(cache.dictText); inject(cache.runtime, cache.dictText); return; }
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

  // v2 分類字典合併：舊扁平字典為底，v2 各段主原文有填 zh 的補上/覆蓋。
  // 只對應主原文（ui_en/chars.other/hardcoded/templates/collected 用 key、
  // en/data/items 用 en、chars.mobs 用 name），避免葡文譯文蓋掉英文 key 的既有譯文。
  // v2 抓不到或格式壞掉就只用舊字典，翻譯成果不變差。
  function mergeDict(oldDict, v2) {
    const out = { ...oldDict };
    if (!v2 || v2._format !== 2) return out;
    const marks = (t) => (String(t).match(/\{\w*%?}|<[^>]*>?/g) ?? []).sort();
    // zh 佔位符/標記須為原文子集：葡文複數後綴佔位符（如 Folha{1}）中文不需
    // 保留，允許省略；但不得新增原文沒有的佔位符/標記。
    const marksOk = (src, zh) => {
      const pool = marks(src);
      return marks(zh).every((m) => {
        const i = pool.indexOf(m);
        if (i < 0) return false;
        pool.splice(i, 1);
        return true;
      });
    };
    const put = (src, zh) => {
      if (typeof src === 'string' && src && typeof zh === 'string' && zh
        && marksOk(src, zh) && !(src in out)) out[src] = zh;
    };
    const walk = (node, section, key) => {
      if (Array.isArray(node)) { for (const v of node) walk(v, section, key); return; }
      if (!node || typeof node !== 'object') return;
      if ('zh' in node && Object.keys(node).every((k) => ['en', 'zh', 'name'].includes(k))) {
        if (['ui_en', 'chars.other', 'hardcoded', 'templates', 'collected'].includes(section)) put(key, node.zh);
        else if (section === 'chars.mobs') put(node.name, node.zh);
        else put(node.en, node.zh);
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('_')) continue;
        walk(v, section === 'chars' && ['mobs', 'other'].includes(k) ? `chars.${k}` : section, k);
      }
    };
    for (const sec of ['en', 'ui_en', 'data', 'items', 'chars', 'hardcoded', 'templates', 'collected']) {
      if (v2[sec]) walk(v2[sec], sec, null);
    }
    return out;
  }

  (async () => {
    try {
      const manifest = JSON.parse(await fetchText('manifest.json'));
      if (manifest.schema !== 1 || !manifest.files) throw new Error('manifest schema 不符');
      const [runtime, dictText] = await Promise.all([fetchText('runtime.js'), fetchText('dict.json')]);
      await Promise.all([
        verify('runtime.js', runtime, manifest.files['runtime.js']),
        verify('dict.json', dictText, manifest.files['dict.json']),
      ]);
      let mergedText = dictText;
      try {
        if (manifest.files['dict.v2.json']) {
          const v2Text = await fetchText('dict.v2.json');
          await verify('dict.v2.json', v2Text, manifest.files['dict.v2.json']);
          mergedText = JSON.stringify(mergeDict(JSON.parse(dictText), JSON.parse(v2Text)));
        }
      } catch (e) { console.warn('[Ragna 繁中] v2 字典載入失敗，只用舊字典', e); }
      JSON.parse(mergedText); // 確認字典是合法 JSON 才注入
      dispatchDict(mergedText); // main 最新字典送給 import map 源頭攔截
      inject(runtime, mergedText);
      try { GM_setValue('zhTwCache', { runtime, dictText: mergedText, revision: manifest.revision }); }
      catch (e) { /* 快取寫入失敗（如超過儲存上限）不影響本次翻譯 */ }
    } catch (err) {
      useCache(err);
    }
  })();
})();
