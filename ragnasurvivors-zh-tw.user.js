// ==UserScript==
// @name         Ragna Survivors 繁體中文翻譯
// @namespace    https://github.com/LemonPP-tr/ragnasurvivors-zh-tw
// @downloadURL  https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @updateURL    https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/ragnasurvivors-zh-tw.user.js
// @version      1.3.81
// @description  Ragna Survivors（RO 同人遊戲）繁體中文翻譯（載入器：字典與 runtime 從 GitHub 抓取，更新翻譯不用重裝；字典沒翻到的字串收集進未翻譯清單）
// @author       米米
// @match        https://ragnasurvivors.online/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/LemonPP-tr/ragnasurvivors-zh-tw/main/';
  let injected = false;
  let dictDispatched = false;
  let lastDispatchedText = null; // round131:同一份字典不重送,bridge 不重複 parse 約5MB
  // GM 快取只讀一次：快取含約 5MB 字典字串，反覆 GM_getValue 會重複
  // 反序列化卡 document-start（round100）。後續 syncDict/dispatch/注入共用。
  let cacheObj = null;
  try { cacheObj = GM_getValue('zhTwCache', null); } catch (e) { cacheObj = null; }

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
    if (dictText === lastDispatchedText) return; // 同一份不重送(新版文字不同仍會送)
    dictDispatched = true;
    lastDispatchedText = dictText;
    try {
      const CE = (document.defaultView || window).CustomEvent;
      document.dispatchEvent(new CE('ragna-zhtw-dict', { detail: dictText }));
    } catch (e) { /* 送不到就靠 runtime 畫面替換 */ }
  }

  function installImportMapHook() {
    const hookStarted = Date.now();
    // URL ?lang= 優先於 localStorage（遊戲 ae() 先看 URL）：非 en 時改寫為 en，
    // 否則 ?lang=pt/es 連結會整站葡/西文、ui_en 翻譯器不啟動
    try {
      const u = new URL(location.href);
      const lang = u.searchParams.get('lang');
      if (lang && lang !== 'en') {
        u.searchParams.set('lang', 'en');
        history.replaceState(null, '', u.toString());
      }
    } catch (e) { /* 改寫失敗仍靠下方 localStorage 與 runtime 畫面替換 */ }
    try { localStorage.setItem('ragna-survivors:lang', 'en'); } catch (e) { /* 忽略 */ }
    // 載入 watchdog 降級層級（同分頁 session 內）：i18n=只攔翻譯主要文本
    // 4 來源（en/data/ui 語言檔 + items.json）、none=不攔。
    // round145 使用者決定：本體 9 檔（main/atlas/atlaswin/charsheet/
    // account/chars/tabgate/uidialog/index）不再源頭攔截，硬編文字
    // 交給 runtime 畫面替換；舊 session 的 full 值一律視同 i18n。
    let hookLevel = 'i18n';
    try { hookLevel = sessionStorage.getItem('zhTwHookLevel') === 'none' ? 'none' : 'i18n'; } catch (e) { /* 忽略 */ }
    window.__zhTwHookLevel = hookLevel;
    if (hookLevel === 'none') { window.__i18nHook = 'fallback'; window.__bodyHook = 'fallback'; return; }
    // 注入太晚（Firefox Tampermonkey 常見）：模組 script 已在 DOM 代表載入
    // 已開始，import map 插了也會被瀏覽器拒絕；直接退回畫面替換，
    // 不要先同步抓 i18n 白白卡住載入
    if (document.querySelector('script[type=module][src]')) {
      window.__i18nHook = 'fallback'; window.__bodyHook = 'fallback';
      console.warn('[Ragna 繁中] import map 攔截失敗，退回畫面替換：注入太晚，模組已載入');
      return;
    }
    // patch 版模組開頭防護：橋接 script 若被擋/太晚，__zh.t 退回原文不讓模組崩掉卡載入
    const ZH_GUARD = 'window.__zh??={t:s=>s,ready:Promise.resolve(null),applySafe(){},items:async j=>j};\n';
    // 頁面橋接：window.__zh 供 patch 版 i18n/本體模組呼叫。
    // 橋接函式以 toString 注入頁面，不可用模板字串包程式碼：模板字串
    // 會把 regex 的 \d \s 吃成 d s、\n 變真換行塞進 regex，造成
    // unterminated regex、bridge 整段語法錯誤（round73 加 t() 後即如此，
    // 源頭攔截靠 ZH_GUARD 空轉、只剩畫面替換，Firefox 主控台才看得到）
    function bridgeMain() {
      let dict = {};
      let dictReady = false; // 就緒旗標：t() 熱路徑不可用 Object.keys(dict) 判斷（4.5 萬鍵每次建陣列會凍結畫面）
      let resolveReady;
      const ready = new Promise((r) => { resolveReady = r; });
      setTimeout(() => resolveReady(null), 1500); // round109:字典太慢不擋遊戲載入,退回畫面替換(有快取時字典立即送達,不受影響)
      document.addEventListener('ragna-zhtw-dict', (e) => {
        try { dict = JSON.parse(e.detail) || {}; } catch (err) { dict = {}; }
        dictReady = Object.keys(dict).length > 0;
        resolveReady(dict);
      });
      const marks = (t) => (String(t).match(/\{\w*%?}|<[^>]*>?/g) ?? []).sort();
      // 佔位符/標籤子集判定（與 mergeDict 一致）：zh 可省略原文佔位符
      // （葡文複數後綴 {1} 中文不需保留），不可新增原文沒有的
      const marksOk = (src, out) => {
        const pool = marks(src);
        return marks(out).every((m) => {
          const i = pool.indexOf(m);
          if (i < 0) return false;
          pool.splice(i, 1);
          return true;
        });
      };
      const zh = (text) => {
        if (typeof text !== 'string') return text;
        // 精確命中優先（保留首尾空格的片段條目），其次 trim 比對並保留外圍空白
        if (Object.hasOwn(dict, text)) {
          const out = dict[text];
          return typeof out === 'string' && marksOk(text, out) ? out : text;
        }
        const key = text.trim();
        if (key && Object.hasOwn(dict, key)) {
          const out = dict[key];
          if (typeof out === 'string' && marksOk(key, out)) {
            return text.replace(key, () => out);
          }
        }
        return text;
      };
      // round109:循環參照防護。無 visited 時循環物件在 depth 12 內指數
      // 膨脹,applySafe/items walk 會凍結主執行緒、遊戲卡載入畫面。
      const walk = (node, depth, seen, budget) => {
        if (!node || typeof node !== 'object' || depth > 12) return;
        seen = seen || new WeakSet(); budget = budget || { n: 300000 };
        if (seen.has(node) || budget.n-- <= 0) return;
        seen.add(node);
        for (const [k, v] of Object.entries(node)) {
          if (typeof v === 'string') node[k] = zh(v);
          else walk(v, depth + 1, seen, budget);
        }
      };

      // 本體 JS 字面量執行期翻譯：精確/數字範本/HTML 節點/分段/獲得公告
      const tCache = new Map();
      const itemZh = (raw) => {
        let t = String(raw).trim(), suffix = '';
        const rar = t.match(/^(.+?)\s*\[(Lendário|Rara|Raro|Épico|Comum|Legendary|Rare|Epic|Common)\]$/i);
        if (rar) { suffix = ' [' + ({ 'lendário': '傳說', 'rara': '稀有', 'raro': '稀有', 'épico': '史詩', 'comum': '普通', 'legendary': '傳說', 'rare': '稀有', 'epic': '史詩', 'common': '普通' }[rar[2].toLowerCase()] || rar[2]) + ']'; t = rar[1].trim(); }
        let out = dict[t];
        if (!out) {
          const c = t.match(/^Carta (.+)$/), h = t.match(/^Chapéu d[aeo] (.+)$/), o = t.match(/^Ovo d[aeo] (.+)$/);
          if (c) out = dict['Carta ' + c[1]] || (dict[c[1]] ? dict[c[1]] + '卡片' : null);
          else if (h) out = dict[h[1]] ? dict[h[1]] + '帽子' : null;
          else if (o) out = dict[o[1]] ? dict[o[1]] + '寵物蛋' : null;
        }
        return (out || t) + suffix;
      };
      // round138:首領喊話組裝句(charsheet shout:`${name}: ${skill}!`,
      // Pixi 文字 DOM 替換碰不到)。name 是 name: 內部欄位不源頭翻、
      // skill 字面量在範本 ${} 內掃描器跳過,整串在這裡翻:名字查字典、
      // 技能用專表(Eclipse 喊話是技能「日蝕」,字典 Eclipse 是怪物
      // 藍瘋兔,分類不可混;Sombras 喊話是影分身)。名字/技能任一未知
      // 原樣返回,不誤吞玩家名或「Elite: 怪物名!」公告。
      const SHOUT_SKILL = {
        'Salto da Tormenta': '風暴跳躍', 'Mergulho': '俯衝', 'Salto Sombrio': '暗影跳躍',
        'Salto Glacial': '冰霜跳躍', 'Salto Pesado': '沉重跳躍', 'Queda Flamejante': '烈焰墜落',
        'Pulo em Cadeia': '連鎖跳躍', 'Pulos de Assombração': '幽魂跳躍',
        'Salto do Cavaleiro': '騎士跳躍', 'Salto de Lava': '熔岩跳躍', 'Pisão': '重踏',
        'Salto Lunar': '月之跳躍', 'Rasante': '掠擊', 'Investida Glacial': '冰霜衝鋒',
        'Investida em Zigue-zague': '之字形衝鋒', 'Investida': '衝鋒', 'Corrida de Lava': '熔岩奔跑',
        'Gancho Sombrio': '暗影之鉤', 'Linguada': '舌擊', 'Correntes': '鎖鏈', 'Grilhão': '鐐銬',
        'Talismã': '護符', 'Passo Sombrio': '暗影步伐', 'Passo Pálido': '蒼白步伐',
        'Chamado Lunar': '月之呼喚', 'Chuva de Brasas': '火燼之雨', 'Corrupção Total': '全面腐化',
        'Cortina de Fumaça': '煙幕', 'Eclipse': '日蝕', 'Golpe Giratório': '旋轉斬擊',
        'Ilusões': '幻象', 'Lambida': '長舌舔擊', 'Marca do Cavaleiro': '騎士印記',
        'Mergulho no Lodo': '泥沼俯衝', 'Muralha de Mandrágoras': '曼陀羅魔花牆',
        'Nova Ígnea': '烈焰新星', 'Revoada': '蝠群飛襲', 'Rugido': '咆哮', 'Sombras': '影分身',
        'Teleporte': '瞬間移動', 'Tempestade de Raios': '雷爆術', 'Uivo': '嚎叫', 'Vendaval': '狂風',
        'Voo': '飛行', 'Tremor': '震動', 'Pisão Sísmico': '地震踐踏',
        'Chamado da Ninhada': '巢群呼喚', 'Despertar dos Mortos': '死者崛起',
        'Sopro Necrótico': '死靈吐息', 'Sopro de Lava': '熔岩吐息', 'Coração Exposto': '心臟暴露',
      };
      const shoutZh = (text) => {
        const enr = text.match(/^(.+?) ficou furioso!$/);
        if (enr && dict[enr[1].trim()]) return dict[enr[1].trim()] + ' 憤怒了！';
        const m = text.match(/^(.+?): (.+?)(!!?)$/);
        if (!m) return null;
        const name = m[1].trim();
        if (['Elite', 'Campeão do Ato', 'Ninhada do Dragão', 'Ruínas do Laboratório'].includes(name)) return null;
        let skill = m[2].trim(), triple = false;
        if (skill.endsWith(' Triplo')) { triple = true; skill = skill.slice(0, -7); }
        const nameOut = dict[name] || (/^[\u4e00-\u9fff]/.test(name) ? name : null);
        if (!nameOut || !SHOUT_SKILL[skill]) return null;
        return nameOut + '：' + SHOUT_SKILL[skill] + (triple ? '・三連' : '') + (m[3] === '!!' ? '！！' : '！');
      };
      const t = (text) => {
        if (typeof text !== 'string' || !text) return text;
        if (tCache.has(text)) return tCache.get(text);
        if (!dictReady) return text; // 字典未到：不快取，之後呼叫再翻
        let out = zh(text);
        if (out === text) {
          const shout = shoutZh(text);
          if (shout) out = shout;
        }
        if (out === text) {
          const ann = text.match(/^(.+?) (?:conseguiu|ganhou|pegou|recebeu|obteve|conquistou|achou|encontrou|dropou) (.+?) em (.+?)[!。]?$/);
          if (ann) out = ann[1] + ' 在' + (dict[ann[3].trim()] || ann[3]) + '獲得了' + itemZh(ann[2]) + '！';
        }
        if (out === text && /\d/.test(text)) {
          const nums = [];
          const key = text.replace(/[+-]?[\d][\d.,]*/g, (n) => '{' + (nums.push(n) - 1) + '}');
          if (dict[key]) out = dict[key].replace(/\{(\d+)\}/g, (m, i) => nums[+i] ?? m);
        }
        if (out === text && text.includes('<')) {
          out = text
            .replace(/>([^<]+)</g, (m, inner) => '>' + zh(inner) + '<')
            .replace(/\b(title|aria-label|placeholder)="([^"]+)"/g, (m, a, v) => a + '="' + zh(v) + '"');
        }
        if (out === text && /(?:\s·\s|\s\|\s|\n)/.test(text)) {
          const parts = text.split(/(\s·\s|\s\|\s|\n)/);
          const mapped = parts.map((x) => zh(x));
          if (mapped.join('') !== text) out = mapped.join('');
        }
        if (tCache.size < 30000) tCache.set(text, out);
        return out;
      };
      window.__zh = {
        ready,
        t,
        applySafe(getMods) {
          try { for (const m of getMods()) walk(m && m.default, 0); }
          catch (e) { console.warn('[Ragna 繁中] 源頭套用失敗，退回畫面替換', e); }
        },
        async items(json) {
          // items.json 不等字典太久：2 秒未到先回原文，畫面替換補翻，
          // 不讓依賴道具資料的畫面（抽獎/市場）卡在載入中（round100）
          await Promise.race([ready, new Promise((r) => setTimeout(r, 1000))]); // round109:道具檔不等字典卡載入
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
    }
    const bridge = document.createElement('script');
    bridge.textContent = '(' + bridgeMain.toString() + ')();';
    (document.documentElement || document).appendChild(bridge);
    bridge.remove();

    const read = (url) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, false); // 必須同步，晚一步遊戲就載入原版模組
      xhr.send();
      if (xhr.status !== 200) throw new Error(url + ' HTTP ' + xhr.status);
      // 抓到 HTML（驗證頁/錯誤頁）不可當 JS patch，否則 blob 模組語法錯誤卡載入
      if (/\.js($|\?)/.test(url) && xhr.responseText.trimStart().startsWith('<')) {
        throw new Error(url + ' 回傳 HTML 非 JS');
      }
      return xhr.responseText;
    };
    // round109:同步 XHR 無法設逾時,少抓一次就少一個卡點。i18n 檔名
    // 快取在 localStorage,命中就跳過同步抓首頁;檔名改版抓不到(404)
    // 再退回抓首頁找新檔名。兩次都失敗就拋錯退回畫面替換,不卡載入。
    let path = null, code = null, home = '';
    try { path = localStorage.getItem('zhTwI18nPath') || null; } catch (e) { path = null; }
    if (path && /^\/assets\/i18n-[\w-]+\.js$/.test(path)) {
      try { code = read(path); } catch (e) { code = null; path = null; }
    }
    if (!code) {
      home = read('/');
      const m = home.match(/\/assets\/i18n-[\w-]+\.js/);
      if (!m) throw new Error('首頁找不到 i18n 檔名');
      path = m[0];
      code = read(path);
      try { localStorage.setItem('zhTwI18nPath', path); } catch (e) { /* 忽略 */ }
    }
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
    // round145 使用者決定:只攔截翻譯主要文本 4 來源——en(英文語言
    // 檔)、data(data_en 遊戲資料語言檔)、ui(ui_en 介面語言檔)由
    // 上方 patch1 applySafe 涵蓋,items.json(道具資料檔)由 patch2
    // 涵蓋;本體 9 檔(main/atlas/atlaswin/charsheet/account/chars/
    // tabgate/uidialog/index)不攔截,patchOn 空集合停用本體 patch,
    // 硬編文字交給 runtime 畫面替換。舊勾選鍵與本體檔名快取清除。
    const BODY_NAMES = ['main', 'atlas', 'atlaswin', 'charsheet', 'account', 'chars', 'tabgate', 'uidialog', 'index'];
    const patchOff = new Set();
    const patchOn = new Set();
    try {
      localStorage.removeItem('zhTwPatchOn');
      localStorage.removeItem('zhTwPatchOff');
      localStorage.removeItem('zhTwPatchCharsheet');
      localStorage.removeItem('zhTwBodyPaths');
    } catch (e) { /* 忽略 */ }
    window.__zhTwPatchOff = [...patchOff];
    window.__zhTwPatchOn = [...patchOn];
    const imports = {};
    let i18nOk = false;
    try {
      if (!patchOff.has('i18n')) {
        imports[location.origin + path] = URL.createObjectURL(new Blob([ZH_GUARD + code], { type: 'text/javascript' }));
        i18nOk = true;
      }
    } catch (e) { /* i18n 失敗不擋本體攔截 */ }

    // ===== 本體 JS 源頭攔截（main/atlas/atlaswin/charsheet/account/chars/tabgate/uidialog/index）=====
    // 葡文硬編在本體模組：載入前同步抓原檔，把人話字面量換中文（有 GM 快取字典時
    // 直接代入譯文；沒有就包 window.__zh.t，字典到齊後函式執行時翻），再以
    // import map 導向 patch 版。任一檔失敗只跳過該檔，遊戲照常載入原版。
    let syncDict = {};
    // round145:本體不 patch(patchOn 空集合),syncDict 不解析快取字典。
    try {
      if (patchOn.size && cacheObj && cacheObj.dictText) syncDict = JSON.parse(cacheObj.dictText) || {};
    } catch (e) { syncDict = {}; }
    const PT_WORDS = new Set('de da do das dos em no na nos nas para com sem por pelo pela ao aos um uma que ou se não você seu sua este esta isso já só mais muito quando onde como também são está pode novo nova fechar abrir voltar comprar vender entrar sair jogar conta personagem itens nível dano vida ataque defesa velocidade'.split(' '));
    const PT_LABELS = new Set(['FECHAR', 'VOLTAR', 'ABRIR', 'NOVO', 'COMPRAR', 'VENDER', 'JOGAR', 'ENTRAR', 'SAIR', 'CONFIRMAR', 'CANCELAR', 'Fechar', 'Voltar', 'Abrir', 'Comprar', 'Vender', 'Jogar', 'Entrar', 'Sair', 'Confirmar', 'Cancelar']);
    function isHumanText(v) {
      const t = v.trim();
      if (t.length < 3 || !/[A-Za-zÀ-ÿ]/.test(t)) return false;
      if (/^([.#\[]|\/|https?:|data:|blob:)/.test(t)) return false;
      if (/\.(js|css|png|jpg|jpeg|gif|svg|webp|mp3|ogg|wav|json|html?|woff2?|ttf|tga|bmp|dds|webmanifest|atlas|skel)(\?|$)/i.test(t)) return false;
      if (/^(uniform|varying|attribute|precision|#define|#include|gl_|void main|@media|@keyframes)/.test(t)) return false;
      // round105 危險字面量類別（charsheet 實測翻壞開窗）：i18n 鍵
      // (item.t.all/pet.lv.cd)、事件名/localStorage 鍵(ragna:vida-start、
      // ragna-survivors:)、CSS 宣告/cssText、url() 一律不源頭翻
      if (/^[a-z][\w]*(\.[a-z][\w]*)+$/.test(t)) return false; // dotted i18n key
      if (/^[a-z][\w-]*:[\w:-]*$/.test(t)) return false; // 事件名/儲存鍵
      if (/^url\(/i.test(t)) return false;
      if (/^[a-z-]+\s*:[^;]+;/.test(t)) return false; // CSS 宣告串
      if (/^[a-z]+([A-Z][a-z]+)+$/.test(t)) return false; // camelCase 程式詞
      if (/^[a-z0-9]+([-_][a-z0-9]+)+$/.test(t)) return false; // kebab/snake id/class
      if (/^[\w-]+(\s+[\w-]+)*$/.test(t) && t === t.toLowerCase() && !syncDict[t]) return false; // classname/關鍵字
      const words = t.match(/[A-Za-zÀ-ÿ]+/g) || [];
      if (words.length === 1) {
        return PT_LABELS.has(t) || (/[À-ÿ]/.test(t) && /^[A-ZÀ-Þ]/.test(t)) || (!!syncDict[t] && /^[A-ZÀ-Þ]/.test(t));
      }
      if (t.includes('<') && t.includes('>')) return />[^<]*[A-Za-zÀ-ÿ]/.test(t) || /\b(title|aria-label|placeholder)=/.test(t);
      if (/^[.#][\w-]+(\s*[>+~]\s*[.#\w-]+)+$/.test(t)) return false; // selector
      if (/^[\w-]+\s*:\s*[^;]+;?$/.test(t) && !words.some((w) => PT_WORDS.has(w.toLowerCase()))) return false; // CSS 宣告
      return /[À-ÿ]/.test(t) || words.some((w) => PT_WORDS.has(w.toLowerCase()))
        || words.filter((w) => /^[A-Z]/.test(w)).length >= 2 || /[.!?…:;]/.test(t);
    }
    function unescapeLit(raw) {
      return raw.slice(1, -1).replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (m, e) => {
        if (e[0] === 'u') return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
        if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
        return { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' }[e] ?? e;
      });
    }
    // 範本字面量掃描：巢狀 ${} 內的字串/範本/regex 都要跳過，
    // 否則 regex 內的引號（如 /[\\"]/）會讓掃描器誤判範本未結束而吞掉整檔
    function scanTemplate(src, start) {
      let j = start + 1, statics = '', cur = '';
      const n = src.length;
      const skipString = (k) => {
        const q = src[k]; k++;
        while (k < n) { if (src[k] === '\\') { k += 2; continue; } if (src[k] === q || src[k] === '\n') return k + 1; k++; }
        return k;
      };
      const skipRegex = (k) => {
        k++; let inClass = false;
        while (k < n) {
          if (src[k] === '\\') { k += 2; continue; }
          if (src[k] === '[') inClass = true;
          else if (src[k] === ']') inClass = false;
          else if (src[k] === '/' && !inClass) { k++; break; }
          else if (src[k] === '\n') break;
          k++;
        }
        while (k < n && /[a-z]/i.test(src[k])) k++;
        return k;
      };
      while (j < n) {
        const c = src[j];
        if (c === '\\') { cur += src[j + 1] || ''; j += 2; continue; }
        if (c === '`') { statics += cur; return { end: j + 1, statics }; }
        if (c === '$' && src[j + 1] === '{') {
          statics += cur + ' '; cur = ''; j += 2;
          let depth = 1, prevSig = '{';
          while (j < n && depth > 0) {
            const d = src[j];
            if (d === '"' || d === "'") { j = skipString(j); prevSig = 'x'; continue; }
            if (d === '`') { j = scanTemplate(src, j).end; prevSig = 'x'; continue; }
            if (d === '/' && src[j + 1] === '/') { const e = src.indexOf('\n', j); j = e < 0 ? n : e; continue; }
            if (d === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? n : e + 2; continue; }
            if (d === '/' && !/[\w$)\]}]/.test(prevSig)) { j = skipRegex(j); prevSig = 'x'; continue; }
            if (d === '{') depth++;
            else if (d === '}') depth--;
            if (!/\s/.test(d)) prevSig = d;
            j++;
          }
          continue;
        }
        cur += c; j++;
      }
      statics += cur;
      return { end: j, statics };
    }
    // round100 效能版：輸出改片段拼接（不逐 token 字串相加）、字元判斷改
    // charCode、isHumanText/譯文結果快取。邏輯與舊版逐字等價（測試比對
    // 線上 9 檔輸出完全相同），同步阻塞時間大幅下降，不卡遊戲載入。
    const humanCache = new Map();
    function patchModuleCode(src) {
      const parts = [];
      let segStart = 0, i = 0, wrapped = 0, substituted = 0;
      let prev = { type: 'start', value: '' };
      let prev2 = prev; // 前前 token:辨認 name:"..." 身份欄位
      // round102 NPC 身份名:遊戲 main 用 e.name==="Mercador" 等比對決定
      // 商人/卡普拉/鐵匠/守衛/寵物照護員的專用流程。比對字面量被
      // skipContext 保護留葡文,但 atlas 的 name:"Mercador" 被源頭翻成
      // 商人,兩邊永遠不相等 -> 商人只剩一般對話 lines[0]+繼續按鈕。
      // 身份名源頭不翻(內部比對一致),顯示時 runtime DOM/Canvas 照翻。
      const NPC_IDENTITY = new Set(['Mercador', 'Kafra', 'Ferreiro',
        'Guarda de Prontera', 'Cuidadora de Pets']);
      // round104 內部欄位/列舉值保護:使用者實測不開 Dynamic 正常、
      // 開了抽獎/販售/C 卡。patch 把資料表內部值源頭翻壞是同型元兇:
      // chars 怪物表 "race":"Demon"/"element":"Fire"/"size":"Medium"
      // 等列舉值被代入中文,與 JSON 資料(loot/items 的 t:"Card" 等)
      // 及未 patch 查表鍵對不上,開窗 render 查表/篩選例外或無限。
      // 身份/列舉欄位值源頭不翻,顯示時 runtime DOM/Canvas 照翻。
      const INTERNAL_KEYS = new Set(['id', 'key', 'name', 'n', 'sprite',
        'action', 'element', 'race', 'size', 'ele', 'type', 't', 'slot',
        'kind', 'rar', 'rarity', 'fx', 'icon', 'job', 'class', 'weaponType',
        'armorType', 'category', 'cat', 'row', 'pool', 'state', 'mode']);
      const ENUM_VALUES = new Set(['Demon', 'Dark', 'Undead', 'Fire',
        'Brute', 'Demihuman', 'Demi-Human', 'Formless', 'Water', 'Earth',
        'Wind', 'Neutral', 'Insect', 'Dragon', 'Fish', 'Plant', 'Holy',
        'Ghost', 'Angel', 'Poison', 'Shadow', 'Medium', 'Large', 'Small',
        'Neutro', 'Água', 'Terra', 'Fogo', 'Vento', 'Veneno', 'Sagrado',
        'Sombrio', 'Fantasma', 'Morto-vivo', 'Card', 'Weapon', 'Armor',
        'Healing', 'Usable', 'Delayconsume', 'Etc', 'Ammo', 'Petarmor',
        'Petegg', 'Song', 'Currency', 'Relic', 'Common', 'Rare', 'Epic',
        'Legendary', 'Comum', 'Raro', 'Rara', 'Épico', 'Lendário']);
      let lastIdent = '';
      const callStack = [];
      const DANGER_CALLS = patchModuleCode.danger || (patchModuleCode.danger = new Set(['includes', 'indexOf', 'lastIndexOf', 'startsWith', 'endsWith',
        'split', 'replace', 'replaceAll', 'match', 'matchAll', 'search', 'test', 'exec',
        'addEventListener', 'removeEventListener', 'querySelector', 'querySelectorAll',
        'getElementById', 'getElementsByClassName', 'closest', 'matches',
        'getItem', 'setItem', 'removeItem', 'has', 'get', 'set', 'delete', 'add', 'remove',
        'toggle', 'contains', 'setAttribute', 'getAttribute', 'removeAttribute',
        'postMessage', 'fetch', 'sendBeacon']));
      const n = src.length;
      const isIdentStart = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36;
      const isIdentChar = (c) => isIdentStart(c) || (c >= 48 && c <= 57);
      const peekNext = (j) => { while (j < n && src.charCodeAt(j) <= 32) j++; return src.slice(j, j + 3); };
      const skipContext = (end, val) => {
        const next = peekNext(end);
        if (prev.type === 'ident' && ['from', 'import', 'case', 'export'].includes(prev.value)) return true;
        if (prev.value === '.' || prev.value === '?.') return true;
        if (prev.value === '[' && next[0] === ']') return true;
        if (next[0] === ':' && (prev.value === '{' || prev.value === ',')) return true;
        if (prev.value === ':' && prev2.type === 'ident' && prev2.value === 'name'
          && val && NPC_IDENTITY.has(val)) return true; // NPC 身份名不源頭翻
        // 內部欄位值不翻:name:"..."/"race":"Demon"/element:"Fire" 等,
        // 鍵可能是 ident 或字串字面量(JSON 式資料表)
        if (prev.value === ':' && INTERNAL_KEYS.has(prev2.lit ?? prev2.value)) return true;
        if (val && ENUM_VALUES.has(val)) return true; // 列舉值任何位置不翻
        if (/^(===|!==|==|!=)/.test(next)) return true;
        if (['===', '!==', '==', '!='].includes(prev.value)) return true;
        if ((prev.value === '(' || prev.value === ',') && DANGER_CALLS.has(callStack[callStack.length - 1])) return true;
        return false;
      };
      const human = (val) => {
        let h = humanCache.get(val);
        if (h === undefined) { h = isHumanText(val); if (humanCache.size < 60000) humanCache.set(val, h); }
        return h;
      };
      while (i < n) {
        const c = src[i], c2 = src[i + 1] || '';
        if (c === '/' && c2 === '/') { const j = src.indexOf('\n', i); i = j < 0 ? n : j; continue; }
        if (c === '/' && c2 === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
        const regexOk = !(prev.type === 'number' || prev.type === 'literal'
          || (prev.type === 'ident' && !['return', 'typeof', 'case', 'delete', 'void', 'in', 'of', 'new', 'throw', 'else', 'do', 'yield', 'await'].includes(prev.value))
          || [')', ']', '}', '++', '--'].includes(prev.value));
        if (c === '/' && regexOk) {
          let j = i + 1, inClass = false;
          while (j < n) {
            if (src[j] === '\\') { j += 2; continue; }
            if (src[j] === '[') inClass = true;
            else if (src[j] === ']') inClass = false;
            else if (src[j] === '/' && !inClass) break;
            else if (src[j] === '\n') break;
            j++;
          }
          j++; while (j < n && /[a-z]/i.test(src[j])) j++;
          prev2 = prev; prev = { type: 'literal', value: 'regex' }; i = j; continue;
        }
        if (c === '"' || c === "'") {
          let j = i + 1;
          while (j < n) { if (src[j] === '\\') { j += 2; continue; } if (src[j] === c || src[j] === '\n') break; j++; }
          const raw = src.slice(i, j + 1), end = j + 1;
          const val = raw.includes('\\') ? unescapeLit(raw) : raw.slice(1, -1);
          if (!skipContext(end, val) && human(val)) {
            const zhv = syncDict[val] || syncDict[val.trim()];
            parts.push(src.slice(segStart, i));
            if (typeof zhv === 'string' && zhv && zhv !== val) { parts.push(JSON.stringify(zhv)); substituted++; }
            // round106:包裹前加空格。minified 原碼 return`...` 無空格,
            // 直接接 window 會變 returnwindow 識別字,執行到該行就
            // ReferenceError(構築視窗 mo 渲染即此型,按了不跳視窗)。
            else { parts.push(' window.__zh.t(' + raw + ')'); wrapped++; }
            segStart = end;
          }
          prev2 = prev; prev = { type: 'literal', value: 'string', lit: val }; i = end; continue;
        }
        if (c === '`') {
          const tpl = scanTemplate(src, i);
          const end = tpl.end;
          // round138:喊話範本靜態段只有「: !」/「: !!」無字母,human 判否
          // 整串不包 __zh.t,組裝後 Pixi 喊話漏葡文;此形狀強制包,bridge
          // shoutZh 只翻已知首領名+喊話技能,其餘原樣返回不誤吞。
          const shoutTpl = /^\s*:\s*!+\s*$/.test(tpl.statics);
          if (!skipContext(end) && (human(tpl.statics) || shoutTpl) && !/^[a-z][\w]*(\.[a-z][\w]*)+\.?\s*$/.test(tpl.statics.trim())) {
            parts.push(src.slice(segStart, i), ' window.__zh.t(' + src.slice(i, end) + ')'); // round106 同上,防 returnwindow
            wrapped++; segStart = end;
          }
          prev2 = prev; prev = { type: 'literal', value: 'template' }; i = end; continue;
        }
        const code = src.charCodeAt(i);
        if (isIdentStart(code)) {
          let j = i + 1; while (j < n && isIdentChar(src.charCodeAt(j))) j++;
          const word = src.slice(i, j); prev2 = prev; prev = { type: 'ident', value: word }; lastIdent = word; i = j; continue;
        }
        if (code >= 48 && code <= 57) {
          let j = i + 1; while (j < n && (isIdentChar(src.charCodeAt(j)) || src[j] === '.')) j++;
          prev2 = prev; prev = { type: 'number', value: 'num' }; i = j; continue;
        }
        if (code <= 32) { i++; continue; }
        const tri = src.slice(i, i + 3), duo = src.slice(i, i + 2);
        const punct = ['===', '!==', '...'].includes(tri) ? tri
          : ['==', '!=', '=>', '?.', '++', '--', '&&', '||', '??', '+=', '-=', '*=', '/=', '<=', '>='].includes(duo) ? duo : c;
        prev2 = prev; prev = { type: 'punct', value: punct }; i += punct.length;
        if (punct === '(') callStack.push(lastIdent);
        else if (punct === ')') callStack.pop();
      }
      parts.push(src.slice(segStart));
      return { code: parts.join(''), wrapped, substituted };
    }
    // round145:本體不 patch,以下探索/patch 區塊因 patchOn 空集合
    // 永不執行(保留程式碼供日後需要時重開)。檔名探索:快取 zhTwBodyPaths
    // 命中直接用;未命中抓首頁+index,atlaswin 只出現在 atlas 的
    // mapDeps,找不到再抓 atlas 補探索。任一檔失敗只跳過該檔。
    try { localStorage.removeItem('zhTwAtlasPath'); } catch (e) { /* 忽略 */ }
    const patched = [];
    if (patchOn.size && hookLevel !== 'i18n') {
      try {
        let bodyPaths = {};
        try { bodyPaths = JSON.parse(localStorage.getItem('zhTwBodyPaths') || '{}') || {}; } catch (e) { bodyPaths = {}; }
        const findFile = (prefix, text) => {
          const m = text.match(new RegExp('(?:/)?assets/(' + prefix + '-[\\w-]+\\.js)'));
          return m ? '/assets/' + m[1] : null;
        };
        let discovery = home;
        const needDiscovery = [...patchOn].some((n) => !bodyPaths[n]);
        if (needDiscovery) {
          if (!discovery) discovery = read('/');
          const indexPath = bodyPaths.index || findFile('index', discovery);
          if (indexPath) { bodyPaths.index = indexPath; try { discovery += read(indexPath); } catch (e) { /* 只用首頁 */ } }
          for (const n of BODY_NAMES) { const p = findFile(n, discovery); if (p) bodyPaths[n] = p; }
          if ([...patchOn].some((n) => !bodyPaths[n]) && bodyPaths.atlas) {
            try {
              discovery += read(bodyPaths.atlas);
              for (const n of BODY_NAMES) { const p = findFile(n, discovery); if (p) bodyPaths[n] = p; }
            } catch (e) { /* 探索失敗就跳過找不到的檔 */ }
          }
          try { localStorage.setItem('zhTwBodyPaths', JSON.stringify(bodyPaths)); } catch (e) { /* 忽略 */ }
        }
        for (const prefix of BODY_NAMES) {
          if (!patchOn.has(prefix)) continue;
          // 同步抓檔總時限:慢網路不白卡載入,逾時跳過剩餘本體檔
          if (Date.now() - hookStarted > 2500) {
            console.warn('[Ragna 繁中] 本體攔截同步抓檔逾時,跳過 ' + prefix + ' 之後檔案');
            break;
          }
          const filePath = bodyPaths[prefix];
          if (!filePath) { console.warn('[Ragna 繁中] 本體攔截找不到 ' + prefix + ' 檔名'); continue; }
          try {
            let body;
            try { body = read(filePath); }
            catch (e) { // 檔名改版:清快取,下次重新整理重新探索
              delete bodyPaths[prefix];
              try { localStorage.setItem('zhTwBodyPaths', JSON.stringify(bodyPaths)); } catch (e2) { /* 忽略 */ }
              throw e;
            }
            body = body.replaceAll('"./', '"' + location.origin + '/assets/');
            const r = patchModuleCode(body);
            imports[location.origin + filePath] = URL.createObjectURL(new Blob([ZH_GUARD + r.code], { type: 'text/javascript' }));
            patched.push(prefix + ':' + r.substituted + '+' + r.wrapped);
          } catch (e) { console.warn('[Ragna 繁中] 本體攔截跳過 ' + prefix, e && e.message); }
        }
      } catch (e) { console.warn('[Ragna 繁中] 本體攔截探索失敗', e && e.message); }
    }
    window.__bodyHook = patched.length ? patched.join(',') : 'off';
    if (!Object.keys(imports).length) throw new Error('i18n 語言檔攔截失敗');
    if (document.querySelector('script[type=module][src]')) throw new Error('注入太晚，模組已載入');
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports });
    (document.head || document.documentElement).appendChild(map);
    window.__i18nHook = i18nOk ? 'ok' : 'fallback';
  }
  try { installImportMapHook(); }
  catch (e) {
    window.__i18nHook = 'fallback';
    console.warn('[Ragna 繁中] import map 攔截失敗，退回畫面替換：', e && e.message);
  }
  // 載入 watchdog（round109 進度感知版，見下）：攔截若讓遊戲卡在載入
  // 畫面，連續無進度就降級為不攔截重載一次，保證遊戲進得去；
  // 翻譯退回畫面替換。載入成功就清降級狀態。
  (function loadingWatchdog() {
    const level = window.__zhTwHookLevel || 'i18n';
    if (level === 'none') return;
    // round109:舊版等 45 秒、full->i18n->none 降兩次重載;round145
    // 本體不攔截,只剩 i18n 一層,卡住直接降到不攔截。
    // 改為進度感知:載入畫面文字/進度有變化就重置計時(慢網路不誤殺),
    // 連續 15 秒毫無進度才直接降到 none 重載一次,保證進得去原版。
    let lastSig = null, lastChange = Date.now();
    // round131:分頁凍結/裝置睡眠回前景時重置計時,避免 interval 停跑後
    // 第一 tick 因距 lastChange>15秒誤降級重載
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') lastChange = Date.now();
    });
    const timer = setInterval(() => {
      const loading = document.getElementById('loading');
      const title = document.getElementById('title');
      const shown = (el) => !!el && !el.classList.contains('hidden')
        && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      if (shown(title) || (loading && !shown(loading))) {
        clearInterval(timer);
        try { sessionStorage.removeItem('zhTwHookLevel'); sessionStorage.removeItem('zhTwWatchdogReloads'); } catch (e) { /* 忽略 */ }
        return;
      }
      if (!loading || !shown(loading)) return; // 載入元素還沒出現,不計時
      if (document.visibilityState !== 'visible') { lastChange = Date.now(); return; } // 背景分頁不誤判
      const sig = (loading.textContent || '').trim().slice(0, 200);
      if (sig !== lastSig) { lastSig = sig; lastChange = Date.now(); return; }
      if (Date.now() - lastChange < 15000) return;
      clearInterval(timer);
      try {
        const reloads = Number(sessionStorage.getItem('zhTwWatchdogReloads') || 0);
        if (reloads >= 1) return; // 只降級重載一次,避免重載迴圈
        sessionStorage.setItem('zhTwWatchdogReloads', String(reloads + 1));
        sessionStorage.setItem('zhTwHookLevel', 'none');
      } catch (e) { return; }
      console.warn('[Ragna 繁中] 載入 15 秒無進度,降級為不攔截重載');
      location.reload();
    }, 1000);
  })();
  // 立刻送 GM 快取字典給源頭攔截：bridge ready 不必等 GitHub 下載，
  // i18n applySafe 不會卡在 ready 逾時；最新版抓到後會再 dispatch 覆蓋。
  // 沒開內容腳本 API 動態時 bridge 可能不存在，dispatch 無人接收也無害，
  // runtime 畫面替換照常運作。
  try {
    if (cacheObj && cacheObj.dictText) dispatchDict(cacheObj.dictText, true);
  } catch (e) { /* 無快取就等最新版或逾時退回 */ }

  function inject(runtime, dictText) {
    if (injected) return;
    injected = true;
    const s = document.createElement('script');
    s.textContent = 'window.__ragnaZhTwDict=' + dictText + ';\n' + runtime;
    (document.documentElement || document).appendChild(s);
    s.remove();
  }

  function fetchText(name, timeoutMs) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: BASE + name + '?t=' + Date.now(),
        timeout: timeoutMs || 8000, // 卡住就 reject 走 useCache，不讓 runtime 永不注入（round100 由 15 秒縮短）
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
      if (cacheObj && cacheObj.runtime && cacheObj.dictText) { dispatchDict(cacheObj.dictText); inject(cacheObj.runtime, cacheObj.dictText); return; }
    } catch (e) { /* 快取讀取失敗就維持原文 */ }
    console.error('[Ragna 繁中] 無可用快取，本次維持原文');
  }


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
      // round131:存在檢查前移,marksOk 正則只跑真正要補的條目
      if (typeof src === 'string' && src && !(src in out)
        && typeof zh === 'string' && zh && marksOk(src, zh)) out[src] = zh;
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
      // round100 快取競速：有快取時 manifest 只等 1.2 秒。GitHub 慢/卡住時
      // 先注入快取 runtime+字典讓遊戲照常跑，線上檢查轉背景：抓到新版只
      // 更新快取與源頭字典，本次不重注入，下次載入生效。注入不再被
      // manifest 下載綁住（舊版最長等 15 秒，畫面像卡載入）。
      const hasCache = !!(cacheObj && cacheObj.runtime && cacheObj.dictText);
      let manifestText = null;
      if (hasCache) {
        // round131:manifest 只發一次請求,競速輸了就共用同一個 promise
        // 轉背景等,不重發第二次
        const manifestPromise = fetchText('manifest.json').catch(() => null);
        manifestText = await Promise.race([
          manifestPromise,
          new Promise((r) => setTimeout(() => r(null), 1200)),
        ]);
        if (!manifestText) {
          dispatchDict(cacheObj.dictText);
          inject(cacheObj.runtime, cacheObj.dictText);
          manifestText = await manifestPromise;
          if (!manifestText) return; // 背景檢查失敗，本次快取照常運作
        }
      } else {
        manifestText = await fetchText('manifest.json');
      }
      const manifest = JSON.parse(manifestText);
      if (manifest.schema !== 1 || !manifest.files) throw new Error('manifest schema 不符');
      // round144 熱更新：同 revision 不再直接用快取，改比對 manifest 的
      // runtime/dict SHA-256。舊版只看 revision，1.3.8 熱更新補的公告
      // 字典永遠抓不到，F5 還是舊字典半翻。hash 相同才用快取；
      // hash 不同（同版號熱更新）往下抓新檔，本次 F5 就生效
      // （manifest 慢到已先注入快取時，新檔更新快取、下次載入生效）。
      if (hasCache && cacheObj.revision === manifest.revision) {
        let sameFiles = false;
        try {
          const wantRuntime = manifest.files['runtime.js']?.sha256;
          const wantDict = manifest.files['dict.json']?.sha256;
          const wantV2 = manifest.files['dict.v2.json']?.sha256 || null;
          const known = cacheObj.hashes || {};
          const haveRuntime = known.runtime || await sha256(cacheObj.runtime);
          const haveDict = known.dict || await sha256(cacheObj.dictText);
          sameFiles = !!wantRuntime && !!wantDict
            && haveRuntime === wantRuntime && haveDict === wantDict
            && (known.v2 || null) === wantV2;
        } catch (e) { sameFiles = false; }
        if (sameFiles) {
          if (!injected) { dispatchDict(cacheObj.dictText); inject(cacheObj.runtime, cacheObj.dictText); }
          return;
        }
      }
      const v2Promise = manifest.files['dict.v2.json']
        ? fetchText('dict.v2.json').catch(() => null) : Promise.resolve(null);
      const [runtime, dictText, v2Text] = await Promise.all(
        [fetchText('runtime.js'), fetchText('dict.json'), v2Promise]);
      await Promise.all([
        verify('runtime.js', runtime, manifest.files['runtime.js']),
        verify('dict.json', dictText, manifest.files['dict.json']),
      ]);
      let mergedText = dictText;
      try {
        if (v2Text) {
          await verify('dict.v2.json', v2Text, manifest.files['dict.v2.json']);
          mergedText = JSON.stringify(mergeDict(JSON.parse(dictText), JSON.parse(v2Text)));
        }
      } catch (e) { console.warn('[Ragna 繁中] v2 字典載入失敗，只用舊字典', e); }
      // round131:合併路徑 mergedText 是 stringify 產物必合法,不重 parse 約5MB;
      // 無 v2 路徑保留驗證。manifest 未列 dict.v2.json 時不抓 v2
      // (v2 獨有 650 條已併入 dict.json,首次/更新下載少約 6.3MB)。
      if (mergedText === dictText) JSON.parse(mergedText);
      dispatchDict(mergedText); // main 最新字典送給 import map 源頭攔截
      inject(runtime, mergedText); // 已注入快取時 inject 自動跳過，新版下次載入生效
      // 快取寫入延後，避免 5MB 序列化卡住載入當下
      const writeCache = () => {
        try {
          cacheObj = {
            runtime, dictText: mergedText, revision: manifest.revision,
            // round144:存 manifest hash,下次同版號熱更新比對用,不必重算約5MB
            hashes: {
              runtime: manifest.files['runtime.js']?.sha256,
              dict: manifest.files['dict.json']?.sha256,
              v2: manifest.files['dict.v2.json']?.sha256 || null,
            },
          };
          GM_setValue('zhTwCache', cacheObj);
        }
        catch (e) { /* 快取寫入失敗（如超過儲存上限）不影響本次翻譯 */ }
      };
      // round131:約5MB 序列化延到閒置,不落在載入/局內當下
      if (window.requestIdleCallback) requestIdleCallback(writeCache, { timeout: 10000 });
      else setTimeout(writeCache, 3000);
    } catch (err) {
      useCache(err);
    }
  })();
})();
