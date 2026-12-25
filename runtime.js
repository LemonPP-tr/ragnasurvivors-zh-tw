// Ragna Survivors 繁體中文翻譯 runtime（由載入器注入，字典來自 dict.json）
// 譯名原則：RO 台版慣用譯名優先，其次 rAthenaCN 譯名簡轉繁；
// 非 RO 名詞用遊戲既有譯法與台灣 MMO/倖存者玩家慣用語。
// 優先序：字典 > 句型 > 子字串。不使用任何外部翻譯服務（round87 使用者要求整個撤掉）：
// 字典沒翻到的只收集進未翻譯清單等正式補譯；聊天玩家內容維持原文不翻，
// 聊天系統公告照常字典/句型翻譯。
(function () {
  'use strict';
  // 字典相容：舊扁平格式直接用；v2 分類格式（_format:2）攤平主原文→zh。
  const DICT = (() => {
    const raw = window.__ragnaZhTwDict || {};
    if (raw._format !== 2) return raw;
    const out = {};
    const walk = (node, section, key) => {
      if (Array.isArray(node)) { for (const v of node) walk(v, section, key); return; }
      if (!node || typeof node !== 'object') return;
      if ('zh' in node && Object.keys(node).every((k) => ['en', 'zh', 'name'].includes(k))) {
        const src = ['ui_en', 'chars.other', 'hardcoded', 'templates', 'collected'].includes(section) ? key
          : section === 'chars.mobs' ? node.name : node.en;
        if (src && node.zh && !(src in out)) out[src] = node.zh;
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (!k.startsWith('_')) walk(v, section === 'chars' && ['mobs', 'other'].includes(k) ? `chars.${k}` : section, k);
      }
    };
    for (const sec of ['en', 'ui_en', 'data', 'items', 'chars', 'hardcoded', 'templates', 'collected']) {
      if (raw[sec]) walk(raw[sec], sec, null);
    }
    return out;
  })();
  // 葡文常用詞/標籤詞表（round72）：玩家名保護與未翻譯收集的判讀依據。
  // 單詞/Title Case/冒號標籤/全大寫標題只要含葡文常用詞就不是玩家名，
  // 放行收集；無葡文詞的名字樣式維持不翻、不收集。
  const PT_LABELS = new Set(['dano', 'classe', 'raridade', 'nível', 'nivel', 'ataque', 'defesa',
    'velocidade', 'duração', 'duracao', 'custo', 'preço', 'preco', 'quantidade', 'recompensa',
    'missão', 'missões', 'missao', 'missoes', 'personagem', 'conta', 'loja', 'mercado',
    'armazém', 'armazem', 'equipamento', 'equipamentos', 'tipo', 'elemento', 'raça', 'raca',
    'tamanho', 'peso', 'efeito', 'descrição', 'descricao', 'nome', 'data', 'tempo', 'restante',
    'total', 'bônus', 'bonus', 'chance', 'crítico', 'critico', 'precisão', 'precisao', 'esquiva',
    'cura', 'vida', 'experiência', 'experiencia', 'mapa', 'comum', 'primeira', 'primeiro',
    'canção', 'cancao', 'novo', 'nova', 'fechar', 'voltar', 'abrir', 'comprar', 'vender',
    'entrar', 'sair', 'confirmar', 'cancelar', 'aceitar', 'recusar', 'raro', 'rara', 'épico',
    'epico', 'lendário', 'lendario', 'chefe', 'monstro', 'monstros', 'carta', 'cartas']);
  const PT_COMMON = new Set([...PT_LABELS,
    'sim', 'não', 'nao', 'hoje', 'amanhã', 'amanha', 'ontem', 'dia', 'dias', 'semana', 'segundo',
    'segundos', 'minuto', 'minutos', 'hora', 'horas', 'você', 'voce', 'seu', 'sua', 'seus', 'suas',
    'meu', 'minha', 'nosso', 'nossa', 'todos', 'todas', 'todo', 'toda', 'cada', 'mais', 'menos',
    'muito', 'muita', 'pouco', 'pouca', 'grande', 'pequeno', 'pequena', 'forte', 'fraco', 'rápido',
    'rapido', 'lento', 'alto', 'alta', 'baixo', 'baixa', 'cheio', 'cheia', 'vazio', 'vazia',
    'disponível', 'disponivel', 'indisponível', 'indisponivel', 'bloqueado', 'bloqueada',
    'liberado', 'liberada', 'concluído', 'concluido', 'concluída', 'concluida', 'pendente',
    'ativo', 'ativa', 'inativo', 'equipado', 'equipada', 'vinculado', 'vinculada', 'negociável',
    'negociavel', 'guardado', 'guardada', 'obtido', 'obtida', 'ganhou', 'perdeu', 'venceu',
    'derrotou', 'chegou', 'saiu', 'entrou', 'convidou', 'aceitou', 'recusou', 'guilda', 'grupo',
    'amigos', 'amigo', 'amiga', 'jogador', 'jogadores', 'chefes', 'pedra', 'pedras', 'ouro',
    'moedas', 'moeda', 'prata', 'bronze', 'madeira', 'ferro', 'fogo', 'gelo', 'terra', 'vento',
    'água', 'agua', 'sombra', 'veneno', 'sagrado', 'sombrio', 'fantasma', 'dragão', 'dragao',
    'anjo', 'demônio', 'demonio', 'inseto', 'planta', 'peixe', 'bruto', 'amorfo', 'humanoide',
    'cidade', 'campo', 'floresta', 'deserto', 'caverna', 'torre', 'castelo', 'vila', 'praia',
    'montanha', 'vulcão', 'vulcao', 'neve', 'chuva', 'estrela', 'coração', 'coracao', 'alma',
    'espírito', 'espirito', 'corpo', 'arma', 'armas', 'escudo', 'armadura', 'capacete', 'botas',
    'luvas', 'anel', 'amuleto', 'poção', 'pocao', 'elixir', 'pergaminho', 'chave', 'baú', 'bau',
    'caixa', 'sacola', 'mochila', 'bolsa', 'ovo', 'ovos', 'mascote', 'habilidade', 'habilidades',
    'talento', 'talentos', 'atributo', 'atributos', 'força', 'forca', 'agilidade', 'vitalidade',
    'inteligência', 'inteligencia', 'destreza', 'sorte', 'magia', 'mágico', 'magico', 'físico',
    'fisico', 'distância', 'distancia', 'alcance', 'área', 'area', 'alvo', 'alvos', 'inimigo',
    'inimigos', 'aliado', 'aliados', 'equipe', 'batalha', 'guerra', 'vitória', 'vitoria',
    'derrota', 'empate', 'torneio', 'arena', 'jogo', 'jogos', 'partida', 'partidas', 'expedição',
    'expedicao', 'aventura', 'tesouro', 'tesouros', 'prêmio', 'premio', 'prêmios', 'premios',
    'níveis', 'niveis', 'pontos', 'ponto', 'banco', 'vendedor', 'comprador', 'anúncio', 'anuncio',
    'troca', 'trocas', 'venda', 'vendas', 'compra', 'compras', 'oferta', 'ofertas', 'saldo']);
  const PT_FUNC = new Set(['ao', 'aos', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'se', 'ou', 'já',
    'só', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'com', 'sem', 'por',
    'pelo', 'pela', 'para', 'que', 'e', 'a', 'o']);
  function ptTokens(s) {
    return String(s).match(/[A-Za-zÀ-ÿ]+/g) || [];
  }
  function hasPtWord(s) {
    return ptTokens(s).some((w) => PT_COMMON.has(w.toLowerCase()));
  }
  // 強葡文殘留：小寫/全大寫/帶重音的葡文詞 1 個即算；Title Case 需 2 個
  // 或標籤詞，避免把玩家名（如 Forte Silva）誤判成葡文殘留。
  function hasStrongPtResidue(s) {
    let titleCount = 0;
    for (const w of ptTokens(s)) {
      const lw = w.toLowerCase();
      if (lw.length >= 2 && PT_FUNC.has(lw) && w === lw) return true;
      if (!PT_COMMON.has(lw)) continue;
      if (w === lw || w === w.toUpperCase() || /[ãõçáéíóúâêôà]/i.test(w)) return true;
      if (PT_LABELS.has(lw)) return true;
      titleCount++;
    }
    return titleCount >= 2;
  }
  // 名稱佔位符句型共用：道具/歌曲/禮包/職業/地點名查字典，查不到原樣保留；
  // 玩家名/公會名/配裝名等使用者自訂名不走這裡，句型直接原樣捕捉保留。
  function nameZh(s) {
    const t = String(s).trim();
    if (DICT[t]) return DICT[t];
    const bare = t.replace(/^(?:the|a|an)\s+/i, '');
    if (bare !== t && DICT[bare]) return DICT[bare];
    if (t.includes(', ')) {
      const parts = t.split(', ');
      if (parts.every((p) => DICT[p.trim()] || DICT[p.trim().replace(/^(?:the|a|an)\s+/i, '')])) {
        return parts.map((p) => nameZh(p)).join('、');
      }
    }
    // 查不到的捕捉值若像葡文詞彙，收集進未翻譯清單（不再當已翻默默放行）；
    // 無葡文詞者可能是玩家/公會名，不收集。collectMissing 定義在後方，
    // 函式宣告提升、呼叫時已初始化完成。
    if (hasStrongPtResidue(t) && typeof collectMissing === 'function') {
      try { collectMissing(t); } catch (e) { /* 初始化期忽略 */ }
    }
    return t;
  }
  // 日期/時間/時長佔位符：框架翻譯，值本身保留，只換單位與月份/星期寫法
  function durZh(s) {
    const t = String(s).trim();
    if (DICT[t]) return DICT[t];
    const MONTHS = { January: '1月', February: '2月', March: '3月', April: '4月', May: '5月', June: '6月', July: '7月', August: '8月', September: '9月', October: '10月', November: '11月', December: '12月', Jan: '1月', Feb: '2月', Mar: '3月', Apr: '4月', Jun: '6月', Jul: '7月', Aug: '8月', Sep: '9月', Sept: '9月', Oct: '10月', Nov: '11月', Dec: '12月' };
    const DAYS = { Monday: '星期一', Tuesday: '星期二', Wednesday: '星期三', Thursday: '星期四', Friday: '星期五', Saturday: '星期六', Sunday: '星期日', Mon: '星期一', Tue: '星期二', Wed: '星期三', Thu: '星期四', Fri: '星期五', Sat: '星期六', Sun: '星期日' };
    const UNITS = { week: '週', day: '天', hour: '小時', minute: '分鐘', second: '秒' };
    return t
      .replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b/g, (m) => MONTHS[m])
      .replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g, (m) => DAYS[m])
      .replace(/(\d+)\s*(weeks?|days?|hours?|minutes?|seconds?)\b/g, (m, n, u) => n + ' ' + UNITS[u.replace(/s$/, '')])
      .replace(/(\d+)\s*h\b/g, '$1 小時')
      .replace(/(\d+)\s*min\b/g, '$1 分鐘')
      .replace(/(\d+)\s*s\b/g, '$1 秒');
  }

  // ===== 道具/卡片說明組裝句（en.js item.* 範本 + main.js 硬編葡文後綴）=====
  // 根源：說明不是 items.json 靜態文字，而是範本填入屬性/種族/職業/道具名
  // 後組裝；整串對不到字典就被子字串拆成半翻譯。以下先把組裝零件
  // （屬性、種族、目標、職業、部位）精確對照，再以命名佔位符範本整串比對。
  const ELE_ZH = { Neutral: '無', Water: '水', Earth: '地', Fire: '火', Wind: '風', Poison: '毒', Holy: '聖', Shadow: '暗', Dark: '暗', Ghost: '念', Undead: '不死',
    Neutro: '無', 'Água': '水', Terra: '地', Fogo: '火', Vento: '風', Veneno: '毒', Sagrado: '聖', Sombrio: '暗', Fantasma: '念', 'Morto-vivo': '不死',
    '無': '無', '無屬性': '無', '水': '水', '地': '地', '火': '火', '風': '風', '毒': '毒', '聖': '聖', '神聖': '聖', '暗': '暗', '暗影': '暗', '黑暗': '暗', '念': '念', '幽靈': '念', '不死': '不死', '不死族': '不死' };
  const RACE_ZH = { Formless: '不定形', Undead: '不死', Brute: '野獸', Plant: '植物', Insect: '昆蟲', Fish: '魚貝', Demon: '惡魔', 'Demi-Human': '人形', DemiHuman: '人形', Angel: '天使', Dragon: '龍',
    Amorfo: '不定形', 'Morto-vivo': '不死', Bruto: '野獸', Planta: '植物', Inseto: '昆蟲', Peixe: '魚貝', 'Demônio': '惡魔', Humanoide: '人形', Anjo: '天使', 'Dragão': '龍',
    '不定形': '不定形', '不死': '不死', '野獸': '野獸', '植物': '植物', '昆蟲': '昆蟲', '魚貝': '魚貝', '魚類': '魚貝', '惡魔': '惡魔', '人形': '人形', '天使': '天使', '龍': '龍', '龍族': '龍' };
  const CLASS_ZH = { Novice: '初心者', Swordman: '劍士', Swordsman: '劍士', Mage: '法師', Archer: '弓箭手', Acolyte: '服事', Merchant: '商人', Thief: '盜賊', Knight: '騎士', Crusader: '十字軍', Wizard: '巫師', Sage: '賢者', Hunter: '獵人', Bard: '吟遊詩人', Dancer: '舞孃', Priest: '祭司', Monk: '武僧', Blacksmith: '鐵匠', Alchemist: '煉金術師', Assassin: '刺客', Rogue: '流氓', 'Super Novice': '超級初心者', Ninja: '忍者', Gunslinger: '槍手', Taekwon: '跆拳道', Occultist: '秘術師', Necromancer: '死靈法師' };
  const SLOT_ZH = { 'Upper headgear': '上頭飾', 'Middle headgear': '中頭飾', 'Lower headgear': '下頭飾', Armor: '鎧甲', Garment: '披肩', Shoes: '鞋子', Weapon: '武器', Shield: '盾牌', Accessory: '飾品',
    '上頭飾': '上頭飾', '中頭飾': '中頭飾', '下頭飾': '下頭飾', '鎧甲': '鎧甲', '披肩': '披肩', '鞋子': '鞋子', '武器': '武器', '盾牌': '盾牌', '飾品': '飾品' };
  // 歌曲提示標籤行（chars.js song-tip 組裝：職業 · 技能 · 機制 [· Primeira Canção]，
  // 零件全是葡文硬編，字典逐段對不到就半翻譯）：職業/技能/機制精確對照。
  // 機制標籤只在這行語境成立（Anel=圓環非戒指、Coral=合唱、Nota marcada=標記音符），
  // 不進扁平字典子字串，避免道具/怪物同名誤譯。
  const SONG_JOB_ZH = { Espadachim: '劍士', Mago: '法師', Arqueiro: '弓箭手', 'Noviço': '服事', Mercador: '商人', Gatuno: '盜賊',
    Cavaleiro: '騎士', Bruxo: '巫師', 'Caçador': '獵人', Sacerdote: '祭司', Ferreiro: '鐵匠', 'Mercenário': '刺客' };
  const SONG_SKILL_ZH = { 'Golpe Fulminante': '狂擊', 'Lanças de Fogo': '火箭術', 'Ataque: Arco': '攻擊：弓',
    'Luz Divina': '神聖之光', Mammonita: '金錢攻擊', Envenenar: '施毒' };
  const SONG_MECH_ZH = { Onda: '波浪', 'Vácuo': '吸引', 'Nota marcada': '標記音符', 'Órbita': '環繞', Eco: '回音',
    'Fúria': '狂怒', Teleguiada: '追蹤', Corrente: '連鎖', 'Estilhaço': '碎裂', 'Área no chão': '地面範圍',
    'Divisão': '分裂', Ricochete: '彈跳', 'Eco fantasma': '幽靈回音', Anel: '圓環', Coral: '合唱', Palco: '舞台',
    'Sentença': '宣判', Juros: '利息', Rolagem: '滾動', Crescendo: '漸強', Vampiro: '吸血' };
  // 目標短語：all monsters / Fire element monsters / Dragon race monsters /
  // bosses / small monsters / Orcs / 已半翻譯的中文版，統一成精確寫法
  function targetZh(s) {
    const t = String(s).trim();
    if (/^(all monsters|所有怪物|全部怪物)$/i.test(t)) return '所有怪物';
    if (/^(bosses|首領|頭目)$/i.test(t)) return '首領';
    if (/^(normal monsters|普通怪物|一般怪物)$/i.test(t)) return '一般怪物';
    if (/^(that monster|該怪物)$/i.test(t)) return '該怪物';
    let m = t.match(/^(.+?) element monsters$/i) || t.match(/^(.+?)屬性怪物$/);
    if (m && ELE_ZH[m[1].trim()]) return ELE_ZH[m[1].trim()] + '屬性怪物';
    m = t.match(/^(.+?) race monsters$/i) || t.match(/^(.+?)種族怪物$/) || t.match(/^(.+?)族怪物$/);
    if (m && RACE_ZH[m[1].trim()]) return RACE_ZH[m[1].trim()] + '種族怪物';
    m = t.match(/^(small|medium|large) monsters$/i);
    if (m) return ({ small: '小型', medium: '中型', large: '大型' }[m[1].toLowerCase()]) + '怪物';
    m = t.match(/^(小型|中型|大型)怪物$/);
    if (m) return t;
    const GROUP = { Orcs: '獸人系怪物', Goblins: '哥布林系怪物', Kobolds: '狗頭人系怪物', Golems: '魔像系怪物' };
    if (GROUP[t]) return GROUP[t];
    if (ELE_ZH[t]) return ELE_ZH[t] + '屬性怪物';
    if (RACE_ZH[t]) return RACE_ZH[t] + '種族怪物';
    return nameZh(t);
  }
  function classListZh(s) {
    return String(s).split(/\s*,\s*|\s+(?:or|ou|and|e)\s+/).map((c) => CLASS_ZH[c.trim()] || nameZh(c.trim())).join('、');
  }
  function slotListZh(s) {
    return String(s).split(/\s*,\s*|\s+or\s+/).map((c) => SLOT_ZH[c.trim()] || nameZh(c.trim())).join('、');
  }
  let captureDepth = 0;
  // 效果片段（套裝/觸發後半段）：逐段精確翻譯，查不到保留原文片段
  function effectZh(s) {
    const t = String(s).trim();
    if (DICT[t]) return DICT[t];
    const seg = (x) => {
      const y = x.trim();
      if (DICT[y]) return DICT[y];
      let m = y.match(/^([+-][\d.,]+)% contact damage from (.+)$/i)
        || y.match(/^(?:承受)?來自(.+?)的(?:接觸傷害|傷害) ([+-][\d.,]+)%$/);
      if (m) {
        const pct = /%/.test(m[1]) ? m[1] : m[2];
        const tgt = /%/.test(m[1]) ? m[2] : m[1];
        return '承受來自' + targetZh(tgt) + '的傷害 ' + pct + '%';
      }
      m = y.match(/^([+-][\d.,]+)% (SP Recovery|Magnus Exorcismus damage|MATK|HP|SP|DEF|MDEF|ATK|DEX|STR|INT|AGI|VIT|LUK)$/);
      if (m) return ({ 'SP Recovery': 'SP 回復', 'Magnus Exorcismus damage': '光耀之堂傷害' }[m[2]] || m[2]) + ' ' + m[1] + '%';
      m = y.match(/^([+-][\d.,]+) (HP|SP|DEF|MDEF|ATK|MATK|DEX|STR|INT|AGI|VIT|LUK)$/);
      if (m) return m[2] + ' ' + m[1];
      m = y.match(/^Class (.+?): (.+)$/);
      if (m) return '職業為' + classListZh(m[1]) + '時：' + effectZh(m[2]);
      m = y.match(/^職業 (.+?): (.+)$/);
      if (m) return '職業為' + classListZh(m[1]) + '時：' + effectZh(m[2]);
      m = y.match(/^-\(weapon refine ÷ 2\)% Cooldown$/i) || y.match(/^-\(武器精煉 ÷ 2\)% 冷卻時間$/);
      if (m) return '冷卻時間 -(武器精煉值 ÷ 2)%';
      m = y.match(/^Reflects \((\d+) \+ (?:refine|精煉) × ([\d.,]+)\)% of contact damage$/i);
      if (m) return '反射承受傷害的 (' + m[1] + ' + 精煉值 × ' + m[2] + ')%';
      m = y.match(/^Reflects ([\d.,]+)% of contact damage$/i);
      if (m) return '反射承受傷害的 ' + m[1] + '%';
      m = y.match(/^([+-][\d.,]+)% (.+?) damage$/);
      if (m && !/^(physical|magic)$/i.test(m[2])) return nameZh(m[2]) + '傷害 ' + m[1] + '%';
      m = y.match(/^([+-][\d.,]+)% (.+?) [Cc]ooldown$/);
      if (m) return nameZh(m[2]) + '冷卻時間 ' + m[1] + '%';
      m = y.match(/^([+-][\d.,]+)% SP cost of skills$/i);
      if (m) return '技能 SP 消耗 ' + m[1] + '%';
      if (/^area$/i.test(y)) return '範圍攻擊';
      m = y.match(/^(.+?) element$/i);
      if (m && ELE_ZH[m[1].trim()]) return ELE_ZH[m[1].trim()] + '屬性';
      m = y.match(/^([\d.,]+)% of the attack damage$/i);
      if (m) return '造成攻擊傷害的 ' + m[1] + '%';
      m = y.match(/^heals ([\d.,]+)% of max HP$/i);
      if (m) return '回復最大 HP 的 ' + m[1] + '%';
      if (/^stuns; does not work on bosses$/i.test(y)) return '暈眩目標；對首領無效';
      if (/^slows the monsters around$/i.test(y)) return '緩速周圍怪物';
      if (/^freezes; bosses do not freeze$/i.test(y)) return '冰凍目標；首領不會被冰凍';
      m = y.match(/^([+-][\d.,]+)% (physical|magic) damage$/i);
      if (m) return (m[2].toLowerCase() === 'physical' ? '物理傷害' : '魔法傷害') + ' ' + m[1] + '%';
      // 效果段本身是組裝句（對目標傷害/承受傷害等）：遞迴整串比對，避免半翻譯
      if (captureDepth < 3 && /[A-Za-zÀ-ÿ]{3,}/.test(y) && typeof translate === 'function') {
        captureDepth++;
        try { const r = assembledLookup(y); if (r && r !== y) return r; } finally { captureDepth--; }
      }
      return y;
    };
    // 以逗號切段，但括號內的逗號不切
    const parts = [];
    let depth = 0, cur = '';
    for (const ch of t) {
      if (ch === '(' || ch === '（') depth++;
      if (ch === ')' || ch === '）') depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    if (cur) parts.push(cur);
    return parts.map(seg).join('、');
  }
  // 命名佔位符範本整串比對：字典 {v}/{t}/{e}/{s} 等範本（en.js item.* 組裝句）
  // 以範本字面詞建索引，組裝後的整串直接命中，不再退回子字串半翻譯。
  const NAMED_TEMPLATES = (() => {
    const idx = new Map();
    for (const [k, v] of Object.entries(DICT)) {
      if (!/\{[a-z]+%?\}/.test(k) || typeof v !== 'string') continue;
      const names = [];
      const reSrc = k.split(/(\{[a-z]+%?\})/).map((part) => {
        const mm = part.match(/^\{([a-z]+%?)\}$/);
        if (mm) {
          names.push(mm[1]);
          // 數值佔位符只捕捉數字/公式，避免 {v} 貪婪吞掉整段組裝句
          if (['v', 'v%', 'n', 'lv', 'z', 'r', 'a', 'h'].includes(mm[1])) return '([+-]?[\\d.,]+|\\([^)]*\\))';
          if (['t', 'x', 'e', 'j'].includes(mm[1])) return '([^,:;]+?)';
          return '(.+?)';
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      const entry = { k, v, names, re: new RegExp('^' + reSrc + '$') };
      const words = new Set((k.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).map((w) => w.toLowerCase()));
      for (const w of words) {
        if (!idx.has(w)) idx.set(w, []);
        idx.get(w).push(entry);
      }
    }
    for (const arr of idx.values()) arr.sort((a, b) => b.k.length - a.k.length);
    return idx;
  })();
  const ASSEMBLED_CACHE = new Map();
  function assembledLookup(t) {
    if (ASSEMBLED_CACHE.has(t)) return ASSEMBLED_CACHE.get(t);
    let r = null;
    if (DICT[t]) r = DICT[t];
    if (!r && typeof templateLookup === 'function') r = templateLookup(t);
    if (!r) r = namedTemplateLookup(t);
    if (!r && typeof generalTemplateLookup === 'function') r = generalTemplateLookup(t);
    if (!r && typeof PATTERNS !== 'undefined') {
      for (const [re, rep] of PATTERNS) {
        if (re.test(t)) { r = t.replace(re, rep); break; }
      }
    }
    if (ASSEMBLED_CACHE.size < 20000) ASSEMBLED_CACHE.set(t, r);
    return r;
  }
  function captureZh(name, val) {
    const t = String(val).trim();
    if (/^[+-]?[\d.,]+%?$/.test(t)) return t;
    if (name === 't' || name === 'x') {
      const r = targetZh(t);
      if (r !== t || !/[A-Za-zÀ-ÿ]{3,}/.test(t)) return r;
    }
    if (name === 'e') return ELE_ZH[t] || nameZh(t);
    if (name === 'j') return classListZh(t);
    if (name === 'l' || name === 'fx') {
      const r = effectZh(t);
      if (!/[A-Za-zÀ-ÿ]{3,}/.test(r.replace(/\b(STR|AGI|VIT|INT|DEX|LUK|HP|SP|ATK|MATK|DEF|MDEF|EXP|MVP|Lv|NPC|VIP)\b/g, ''))) return r;
    }
    // 巢狀組裝：捕捉值本身是另一句組裝句（效果/條件/套裝段），遞迴整串比對
    if (captureDepth < 3 && /[A-Za-zÀ-ÿ]{3,}/.test(t) && typeof translate === 'function') {
      captureDepth++;
      try {
        const r = assembledLookup(t);
        if (r && r !== t) return r;
      } finally { captureDepth--; }
    }
    return nameZh(t);
  }
  function namedTemplateLookup(trimmed) {
    const words = new Set((trimmed.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).map((w) => w.toLowerCase()));
    if (!words.size) return null;
    const seen = new Set();
    const cand = [];
    for (const w of words) {
      for (const e of NAMED_TEMPLATES.get(w) || []) {
        if (!seen.has(e)) { seen.add(e); cand.push(e); }
      }
    }
    cand.sort((a, b) => b.k.length - a.k.length);
    for (const e of cand) {
      const m = trimmed.match(e.re);
      if (!m) continue;
      const vals = {};
      e.names.forEach((n, i) => { if (!(n in vals)) vals[n] = captureZh(n, m[i + 1]); });
      let ok = true;
      const out = e.v.replace(/\{([a-z]+%?)\}/g, (mm, n) => {
        if (!(n in vals)) { ok = false; return mm; }
        return vals[n];
      });
      if (ok) return out;
    }
    return null;
  }

  // 通用數字範本整串比對（範本半翻譯全面稽核）：字典 {0}{1} 範本以字面
  // 框架建 regex，字面數字原樣比對（不被數字正規化吃掉造成編號錯位）、
  // 佔位符捕捉實際代入值（數字/名稱/複數後綴/可選子句，空值也可）。
  // 捕捉值：數字原樣、名稱查字典、組裝句遞迴、玩家名/公會名/搜尋詞查不到原樣保留。
  const GENERAL_TEMPLATES = (() => {
    const idx = new Map();
    for (const [k, v] of Object.entries(DICT)) {
      if (!/\{\d+\}/.test(k) || typeof v !== 'string') continue;
      if (k.includes('<') || k.includes('{{')) continue; // HTML 模板/雙括號不走文字節點
      const key = k.trim();
      if (!/[A-Za-zÀ-ÿ\u4e00-\u9fff]{2,}/.test(key.replace(/\{\d+\}/g, ''))) continue;
      const names = [];
      const reSrc = key.split(/(\{\d+\})/).map((part) => {
        const mm = part.match(/^\{(\d+)\}$/);
        if (mm) { names.push(mm[1]); return '(.*?)'; }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      let re;
      try { re = new RegExp('^' + reSrc + '$'); } catch (e) { continue; }
      const entry = { k: key, v, names, re };
      const words = new Set((key.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).map((w) => w.toLowerCase()));
      if (!words.size) continue;
      for (const w of words) {
        if (!idx.has(w)) idx.set(w, []);
        idx.get(w).push(entry);
      }
    }
    for (const arr of idx.values()) arr.sort((a, b) => b.k.length - a.k.length);
    return idx;
  })();
  function generalCaptureZh(val) {
    const t = String(val);
    if (!t.trim()) return t;
    if (/^[+-]?[\d.,:%/\s-]+$/.test(t.trim())) return t;
    if (/^(s|es|a|o|as|os)$/.test(t.trim())) return ''; // 葡/英複數性別後綴，中文不需要
    const trimmed = t.trim();
    if (DICT[trimmed]) return t.replace(trimmed, () => DICT[trimmed]);
    if (captureDepth < 3 && /[A-Za-zÀ-ÿ]{3,}/.test(trimmed)) {
      captureDepth++;
      try {
        const r = assembledLookup(trimmed);
        if (r && r !== trimmed) return t.replace(trimmed, () => r);
      } finally { captureDepth--; }
    }
    const nz = nameZh(trimmed);
    return nz !== trimmed ? t.replace(trimmed, () => nz) : t;
  }
  function generalTemplateLookup(trimmed) {
    const words = new Set((trimmed.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).map((w) => w.toLowerCase()));
    if (!words.size) return null;
    const seen = new Set();
    const cand = [];
    for (const w of words) {
      for (const e of GENERAL_TEMPLATES.get(w) || []) {
        if (!seen.has(e)) { seen.add(e); cand.push(e); }
      }
    }
    cand.sort((a, b) => b.k.length - a.k.length);
    for (const e of cand) {
      const m = trimmed.match(e.re);
      if (!m) continue;
      const vals = {};
      let badCapture = false;
      e.names.forEach((n, i) => {
        if (n in vals) return;
        const rawCap = m[i + 1];
        const zhCap = generalCaptureZh(rawCap);
        vals[n] = zhCap;
        // 捕捉到整段未翻外文框架（{0}{1}% de dano{2} 吞掉尾巴）不算命中，
        // 讓更精確的命名範本/句型接手；玩家名/公會名/搜尋詞短詞原樣保留不受影響
        const foreignWords = (rawCap.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).length;
        if (zhCap === rawCap && foreignWords >= 3 && !rawCap.includes('<')) badCapture = true;
      });
      if (badCapture) continue;
      let ok = true;
      const out = e.v.replace(/\{+(\d+)\}+/g, (mm, n) => {
        if (!(n in vals)) { ok = false; return mm; }
        return vals[n];
      });
      if (ok) return out;
    }
    return null;
  }


  // 玩家獲得公告（聊天室/全域公告，伺服器組裝葡文）：卡片/裝備/道具/寵物蛋
  // 葡文名全對到 twRO（字典整名優先，稀有度/精煉拆開再組回），玩家名不動。
  function announceItemZh(raw) {
    let t = String(raw).trim();
    let prefix = '', suffix = '';
    const refine = t.match(/^(\+\d+)\s+(.+)$/);
    if (refine) { prefix = refine[1] + ' '; t = refine[2]; }
    const rar = t.match(/^(.+?)\s*\[(Lendário|Lendaria|Rara|Raro|Épico|Epico|Comum|Legendary|Rare|Epic|Common|Mítico|Mitico)\]$/i);
    if (rar) {
      const R = { 'lendário': '傳說', 'lendaria': '傳說', 'rara': '稀有', 'raro': '稀有', 'épico': '史詩', 'epico': '史詩', 'comum': '普通', 'legendary': '傳說', 'rare': '稀有', 'epic': '史詩', 'common': '普通', 'mítico': '神話', 'mitico': '神話' };
      suffix = ' [' + (R[rar[2].toLowerCase()] || rar[2]) + ']'; t = rar[1].trim();
    }
    let out = DICT[t];
    if (!out) {
      const carta = t.match(/^Carta (.+)$/);
      const chapeu = t.match(/^Chapéu d[aeo] (.+)$/);
      const ovo = t.match(/^Ovo d[aeo] (.+)$/);
      if (carta) out = DICT['Carta ' + carta[1]] || (DICT[carta[1]] ? DICT[carta[1]] + '卡片' : null);
      else if (chapeu) out = DICT[t] || (DICT[chapeu[1]] ? DICT[chapeu[1]] + '帽子' : null);
      else if (ovo) out = DICT[t] || (DICT[ovo[1]] ? DICT[ovo[1]] + '寵物蛋' : null);
    }
    if (!out) {
      // 裝備名 + 屬性/後綴（Espada de Fogo 類）：最長字典前綴 + 後段字典
      const words = t.split(' ');
      for (let n = words.length - 1; n >= 1 && !out; n--) {
        const head = words.slice(0, n).join(' '), tail = words.slice(n).join(' ');
        if (DICT[head] && DICT[tail]) out = DICT[head] + DICT[tail];
        else if (DICT[head] && /^(de|da|do|das|dos) /.test(tail) && DICT[tail.replace(/^(de|da|do|das|dos) /, '')]) {
          out = DICT[tail.replace(/^(de|da|do|das|dos) /, '')] + DICT[head];
        }
      }
    }
    if (!out) out = nameZh(t);
    return prefix + out + suffix;
  }
  function announcePlaceZh(raw) {
    const t = String(raw).trim().replace(/[!。.]$/, '');
    return DICT[t] || nameZh(t
      .replace(/Vulcão Corrompido de Thor/g, '腐化托爾火山')
      .replace(/Campos Corrompidos de Niflheim/g, '腐化尼芙菲姆原野')
      .replace(/Campos de Niflheim/g, '尼芙菲姆原野')
      .replace(/Campos de Prontera/g, '普隆德拉原野')
      .replace(/Floresta de Payon/g, '斐揚森林')
      .replace(/Floresta do Pé Grande/g, '大腳熊森林')
      .replace(/Caverna de Payon/g, '斐揚洞窟')
      .replace(/Cavaleiros de Glast Heim/g, '克雷斯特漢姆騎士')
      .replace(/Vulcão de Thor/g, '托爾火山')
      .replace(/Templo de Odin/g, '奧丁神殿')
      .replace(/Abismo Corrompido/g, '腐化深淵')
      .replace(/Núcleo de Juperos/g, '朱佩羅斯核心')
      .replace(/Torre sem Fim/g, '無限塔')
      .replace(/Atlas do Cristal/g, '水晶地圖集'));
  }

  // Double XP 時段改顯示台灣時間（round88）：巴西利亞 UTC-3 → 台灣 UTC+8，快 11 小時。
  // 01–03→12–14、09–11→20–22、13–15→00–02、20–22→07–09。
  function dxpTaiwanTime(hhmm) {
    const m = String(hhmm).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return hhmm;
    const h = (parseInt(m[1], 10) + 11) % 24;
    return String(h).padStart(2, '0') + ':' + m[2];
  }
  // 動態結束時間的 Double XP 公告：字典範本會原樣填巴西時間，必須先攔截換算。
  function dxpEventZh(t) {
    let m = t.match(/^(?:\[Evento\]\s*)?⚡ (?:Double XP|雙倍 EXP) começou! Até as (\d{1,2}:\d{2}) a EXP vale o dobro: vincule o Discord e entre numa sala de voz do (?:Double XP|雙倍 EXP)[.。]$/);
    if (m) return (t.startsWith('[Evento]') ? '[活動] ' : '') + '⚡ 雙倍 EXP 開始了！到台灣時間 ' + dxpTaiwanTime(m[1]) + ' 為止 EXP 雙倍：綁定 Discord 並加入雙倍 EXP 語音房間。';
    m = t.match(/^(?:\[Evento\]\s*)?⚡ (?:Double XP|雙倍 EXP) ativo até as (\d{1,2}:\d{2}) \(faltam (\d+) min\)! Entre numa sala de voz do Discord e ganhe EXP em dobro[.。]$/);
    if (m) return (t.startsWith('[Evento]') ? '[活動] ' : '') + '⚡ 雙倍 EXP 進行中，到台灣時間 ' + dxpTaiwanTime(m[1]) + ' 為止（還剩 ' + m[2] + ' 分鐘）！加入 Discord 語音房間，獲得雙倍 EXP。';
    return null;
  }
  // dxp 卡片時段小標籤（chips）：只換 .dxp-card/.dxp-wins 內的四個時段，
  // 不影響其他畫面的時間顯示。
  const DXP_CHIP_ZH = {
    '01:00–03:00': '12:00–14:00', '09:00–11:00': '20:00–22:00',
    '13:00–15:00': '00:00–02:00', '20:00–22:00': '07:00–09:00',
    '01:00-03:00': '12:00–14:00', '09:00-11:00': '20:00–22:00',
    '13:00-15:00': '00:00–02:00', '20:00-22:00': '07:00–09:00',
  };
  // round137：客製保護——Double XP 時段一律顯示台灣時間
  // 00:00–02:00／07:00–09:00／12:00–14:00／20:00–22:00（UTC+8），
  // 不可被批次翻譯覆蓋回巴西利亞時間。chips 是純數字文字，舊版
  // translateNode 在 chip 檢查前就因「無拉丁字母」提早返回，從未換算，
  // 畫面顯示 01/09/13/20 卻註明台灣時間。換算後再依台灣時間排序。
  // 注意 20:00–22:00 同時是巴西利亞原文（→07）與換算結果（09→20），
  // 用 dataset 標記已換算值，避免重掃時二次換算。
  const DXP_CHIP_ORDER = ['00:00–02:00', '07:00–09:00', '12:00–14:00', '20:00–22:00'];
  function dxpChipText(el) { return ((el && el.textContent) || '').trim(); }
  function dxpConvertChip(el) {
    if (!el || !el.dataset) return null;
    const cur = dxpChipText(el);
    if (el.dataset.zhTwDxp === cur && DXP_CHIP_ORDER.includes(cur)) return cur;
    const zh = DXP_CHIP_ZH[cur];
    if (!zh) return DXP_CHIP_ORDER.includes(cur) ? cur : null;
    let done = false;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim() === cur) {
        n.nodeValue = n.nodeValue.replace(cur, zh);
        done = true;
        break;
      }
    }
    if (!done && el.childElementCount === 0) el.textContent = zh;
    el.dataset.zhTwDxp = zh;
    return zh;
  }
  function dxpFixWins(wins) {
    if (!wins || !wins.children) return;
    const kids = [...wins.children];
    const chips = kids.filter((el) => DXP_CHIP_ZH[dxpChipText(el)]
      || DXP_CHIP_ORDER.includes(dxpChipText(el)));
    chips.forEach(dxpConvertChip);
    // 只在容器全是時段標籤時排序，不搬動其他內容；已排序不動 DOM，
    // MutationObserver 重掃不會無限迴圈。
    if (chips.length < 2 || chips.length !== kids.length) return;
    const sorted = [...chips].sort((a, b) =>
      DXP_CHIP_ORDER.indexOf(dxpChipText(a)) - DXP_CHIP_ORDER.indexOf(dxpChipText(b)));
    if (sorted.every((el, i) => el === kids[i])) return;
    sorted.forEach((el) => wins.appendChild(el));
  }

  // round131：二轉職業選擇名（Knight ou Crusader）：ui_en 只換職業名、
  // 連接詞 ou 留下，nameZh 整串查不到。只在職業語境用，不改 nameZh
  // 全域行為（避免含 or 的專名/玩家名被拆）。
  function classChoiceZh(s) {
    return String(s).trim().split(/\s+(?:ou|or)\s+/)
      .map((p) => CLASS_ZH[p.trim()] || nameZh(p.trim())).join(' 或 ');
  }


  // round138：首領喊話組裝句（charsheet shout:`${name}: ${skill}!`，Pixi
  // 文字）。源頭由 loader bridge shoutZh 同表翻譯；這裡供無 Dynamic 時
  // DOM/toast 畫面替換。Eclipse 喊話是技能「日蝕」，字典 Eclipse 是
  // 怪物藍瘋兔，分類不可混，故技能專表優先於字典。名字/技能任一未知
  // 原樣返回，不誤吞玩家名與「Elite: 怪物名!」公告。
  const BOSS_SHOUT_ZH = {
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
  function bossShoutZh(name, skill, bangs) {
    const n = String(name).trim();
    if (['Elite', 'Campeão do Ato', 'Ninhada do Dragão', 'Ruínas do Laboratório'].includes(n)) return null;
    let sk = String(skill).trim(), triple = false;
    if (sk.endsWith(' Triplo')) { triple = true; sk = sk.slice(0, -7); }
    const nameOut = DICT[n] || (/^[\u4e00-\u9fff]/.test(n) ? n : null);
    if (!nameOut || !BOSS_SHOUT_ZH[sk]) return null;
    return nameOut + '：' + BOSS_SHOUT_ZH[sk] + (triple ? '・三連' : '')
      + (bangs === '!!' || bangs === '！！' ? '！！' : '！');
  }

  // 含動態數字的句型
  const PATTERNS = [
    // ===== 腐化巢穴/魔法之戰進入對話框（main.js 範本先插值等級/次數
    // 再查 ui_en，key 是 {0} 佔位符版，插值後整串對不到；本體 patch
    // 只換字面片段，攔截時同樣半翻譯。改由 runtime 整段句型處理，
    // 葡文/英文/半翻譯三版都命中，不靠攔截）=====
    [/^(?:Uma vez por dia em (?:cada personagem|每個 ?角色), a partir do nível|Once a day per (?:character|角色), from (?:level|等級)) (\d+)[.。] (?:No fundo do Ninho espera o (?:Detardeurus Esquelético|骸骨迪塔勒泰晤勒斯|骷髏迪塔勒泰晤勒斯), que pode soltar uma das|At the bottom of the Nest waits the (?:Skeletal Detardeurus|骸骨迪塔勒泰晤勒斯|骷髏迪塔勒泰晤勒斯), which can drop one of the) (\d+) (?:armas únicas|unique weapons)[.。]$/,
      '每個角色每天一次，$1 級起。巢穴深處等著骸骨迪塔勒泰晤勒斯，牠可能掉落 $2 把獨特武器之一。'],
    [/^(?:Uma vez por dia em|Once a day per) .{0,40}?(?:nível|level|等級) (\d+)[.。] (?:São|There are|有) (\d+) (?:atos|acts|幕) \(.*(?:Fuja do chão vermelho: ele enche e cai|Run (?:from|來自) (?:the )?red floor: it fills up and strikes)[.。]$/,
      '每個角色每天一次，$1 級起。共 $2 幕（火、冰、風、地）：怪群從大門湧入，塔上的裁判對地板施法，每幕的冠軍會走進競技場。最後潘利爾從皇家包廂躍出。躲開紅色地板，它填滿就會打下來。'],
    [/^(?:Toda ida dá o Baú da Batalha no Armazém|Every run gives the Battle Chest in the Storage|每 run 給予 the 戰鬥寶箱 在 倉庫)[.。].*(?:Rank S|排名 S)[:：] (?:vencer até|win by) (\d+:\d{2}) (?:levando até|taking at most) (\d+) (?:feitiços|spells); A: (?:até|by) (\d+:\d{2}) (?:e|and) (\d+) (?:feitiços|spells); B: (?:até|by) (\d+:\d{2}); (?:depois|after that|之後 that), C[.。]$/,
      '每一局都會給倉庫裡的戰鬥寶箱。獲勝時依排名給：塔之鑰匙、回憶蠟燭、回憶石與披肩機率（C 級 2% 到 S 級 5%）。沒贏的話，每贏一幕給 1 根回憶蠟燭。排名 S：在 $1 前獲勝且承受最多 $2 個法術；A：在 $3 前且 $4 個法術；B：在 $5 前；之後是 C。'],
    [/^(?:Idas da conta|Account runs|帳號 (?:對局|局數|前往次數))[:：] (\d+) (?:de|of|共|\/) (\d+)[.。] (?:Na|On run(?: number| 數字)?|第) ?(\d+)(?:ª ida| 局)?.*(?:sai garantida|is guaranteed|保證拿到).*$/,
      '帳號局數：$1 / $2。第 $3 局保證拿到魔法競技場披肩（贏或輸，至少打完第 1 幕）。'],
    [/^(?:Você já tem a|You already have the|你已經有) (?:Capa da Arena da Magia|Arena of Magic Cape|魔法競技場(?:披肩|斗篷|披風))[.。]$/,
      '你已經有魔法競技場披肩了。'],
    [/^(?:Entradas hoje deste (?:personagem|角色)|Entries today for this (?:character|角色))[:：] (\d+) (?:de|of|共|\/) (\d+)[.。] (?:A entrada (?:conta|帳號) assim que (?:você|你) entra|The entry (?:counts as 即將推出 as|counts as soon as|帳號 assim que) (?:you go in|你 entra|你進去))[.。]$/,
      '這個角色今天的入場次數：$1 / $2。一進去就算一次。'],
    [/^(?:Você precisa do nível de base|You need base level|你需要 Base 等級) (\d+) \((?:está no|you're at|目前|你目前) (\d+)\)[.。]$/,
      '你需要 Base 等級 $1（目前 $2）。'],
    [/^(?:Este personagem já (entrou|lutou) hoje|This character already (entered|fought) today|這個角色今天已經(?:進去過了|打過了))[.。] (?:A próxima entrada dele abre às|Its next entry opens at|Their next entry opens at|下次入場在) (\d+:\d{2})(?: 開放| 開啟)?[.。] (?:Seus outros personagens têm a entrada deles|Your other characters have their own entr(?:y|ies)|你的其他角色有各自的入場次數)[.。]$/,
      (m, pt, en, t) => '這個角色今天已經' + ((pt === 'lutou' || en === 'fought') ? '打過了' : '進去過了')
        + '。下次入場在 ' + t + ' 開放。你的其他角色有各自的入場次數。'],
    [/^(?:Fechad[oa] para os jogadores: só você \(ADM\) entra enquanto (?:a arena|a instância) é montada|Closed to players: only you \((?:ADM|admin)\) can enter while the (?:arena is being built|instance is being built))[.。]$/,
      '不對玩家開放：架設期間只有你（ADM）能進。'],
    // ===== round131：清單 __25 源頭整類（精煉活動/PvP/二轉/續玩/葉子）=====
    // PvP 排隊公告（伺服器組裝；聊天渲染剝前綴，本體無前綴也要命中；人數動態單複數）
    [/^(\[PvP\] |⚔ (?:Arena PvP|PvP Arena)[:：] )?([\d.,]+) (?:jogador(?:es)? (?:está|estão)|players? (?:is|are)) (?:na fila esperando rival|in the queue waiting for a rival)[!！] (?:Fale com a Valquíria da Arena em Prontera|Talk to the Arena Valkyrie in Prontera) \((?:nível|level) (\d+)\+\)[.。]$/,
      (m, pre, n, lv) => (pre ? (pre.startsWith('[') ? '[PvP] ' : '⚔ PvP 競技場：') : '')
        + '有 ' + n + ' 名玩家正在排隊等對手！請到普隆德拉找競技場女武神（等級 ' + lv + '+）。'],
    // 二轉職業 EN 框架 + ou 連接詞
    [/^(?:2nd class|2ª classe|二轉職業)[:：]\s*(.+?) ✨$/,
      (m, cls) => '二轉職業：' + classChoiceZh(cls) + ' ✨'],
    [/^(?:2nd class|2ª classe|二轉職業)[:：]\s*(.+?) 🔒 (?:Job|職業) (\d+) (?:e|and|與) Base (\d+)$/,
      (m, cls, j, b) => '二轉職業：' + classChoiceZh(cls) + ' 🔒 Job ' + j + ' 與 Base ' + b],
    [/^Become (.+?)\? Your Job goes back to 1 and climbs to 50 again\. It can't be undone\.$/,
      (m, cls) => '要成為 ' + classChoiceZh(cls) + ' 嗎？你的 Job 等級會回到 1，再重新升到 50。無法復原。'],
    [/^Knight ou Crusader$/, '騎士 或 十字軍'],
    // 屬性說明半翻版：PT/EN 標籤 + 已中文說明（round69 por/de 守衛擋掉的形態）
    [/^(Força|Agilidade|Vitalidade|Inteligência|Destreza|Sorte|Strength|Agility|Vitality|Intelligence|Dexterity|Luck)[:：]\s*(?=.*[\u4e00-\u9fff])(.+)$/,
      (m, label, desc) => ({ 'Força': '力量', 'Agilidade': '敏捷', 'Vitalidade': '體力',
        'Inteligência': '智力', 'Destreza': '靈巧', 'Sorte': '幸運', Strength: '力量',
        Agility: '敏捷', Vitality: '體力', Intelligence: '智力', Dexterity: '靈巧',
        Luck: '幸運' }[label]) + '：' + desc],
    // 續玩卡：停止時間 + 難度上限（原文/EN/半翻組合式）
    [/^(?:Parou|Stopped|已停止)\s+(?:agora há pouco|just now|剛剛|(?:há\s+)?(\d+)\s*(min|h)(?:\s*(?:atrás|ago))?|(\d+)\s*(分鐘|小時)前)(?:\s*·\s*(?:dificuldade|difficulty|難度)\s+(?:até|up to)\s+(\d+)%)?$/,
      (m, n, unit, n2, unit2, diff) => '已停止 '
        + (n ? n + ' ' + (unit === 'h' ? '小時' : '分鐘') + '前'
           : n2 ? n2 + ' ' + unit2 + '前' : '剛剛')
        + (diff ? ' · 難度最高 ' + diff + '%' : '')],
    [/^(?:·\s*)?(?:dificuldade|difficulty|難度)\s+(?:até|up to)\s+(\d+)%$/,
      (m, diff) => '難度最高 ' + diff + '%'],
    // 紀錄時間（+擊殺段）
    [/^(?:Recorde|Record)[:：]\s*(\d+:\d{2}(?::\d{2})?)(?:\s*·\s*([\d.,]+) (?:abates|kills|次擊殺))?$/,
      (m, t, kills) => '紀錄：' + t + (kills ? ' · ' + kills + ' 次擊殺' : '')],
    // 續玩卡 fragment（<b> 切碎的文字節點，原文/EN/半翻；保留開頭標點語境）
    [/^(\.\s*)?(?:Se descartar, a partida termina sem EXP, zeny nem loot|If you discard it, the run ends with no EXP, zeny or loot|如果丟棄它，本局將結束，沒有 EXP、Zeny 或戰利品)[.。]?$/,
      (m, dot) => (dot ? '。' : '') + '如果丟棄它，本局將結束，沒有 EXP、Zeny 或戰利品。'],
    [/^[:：]\s*(?:mesmo tempo, nível, habilidades, relíquias e o (?:loot|掉落物) que (?:já tinha|已經有) pegado\. Os (?:monstros|怪物) em volta começam do zero(?: 了)?|same time, level, skills, relics and the loot you had already picked up\. The monsters around start from scratch)[.。]?$/,
      '：相同的時間、等級、技能、遺物與你已拾取的掉落物。周圍的怪物從頭開始。'],
    // 大小模式值（title 屬性；模式值先被子字串翻中文後整串對不到字典）
    [/^(?:Tamanho|Size|大小)[:：]\s*(Completo|Compacto|Mínimo|Full|Compact|Minimal|完整|精簡|最小)\s*\((?:Tab troca|Tab|Tab 切換)\)$/,
      (m, mode) => '大小：' + ({ Completo: '完整', Compacto: '精簡', 'Mínimo': '最小',
        Full: '完整', Compact: '精簡', Minimal: '最小' }[mode] || mode) + '（Tab 切換）'],
    // 葉子用完 fragment（價格在 <b> 節點，fragment 到 for/por 為止）
    [/^(?:Your (\d+) leaves for today are used up\. Buy one in the Shop for|Suas (\d+) folhas de hoje acabaram\. Compre uma na Loja por)$/,
      (m, a, b) => '你今天的 ' + (a || b) + ' 片葉子用完了。在商店買一片，價格'],
    // VIP 葉子重置半翻版（倒數時長非時鐘，不做台灣時間換算；客製 Double XP 不受影響）
    [/^VIP 每天多得 \+(\d+) 片葉子。\s*它們將在 (\d+) h (\d+) min 重置（巴西利亞時間午夜）。$/,
      'VIP 每天多得 +$1 片葉子。將於 $2 小時 $3 分鐘後重置（巴西利亞時間午夜）。'],
    // 封存確認千分位（Seal=封存動詞非海豹寶寶；價格 2,250/2.250 不可被 \d+ 截斷）
    [/^(?:Seal|Selar) (.+?)[?？]\s*(?:You put|Você põe|Você paga) ([\d.,]+) (?:Tribute into it now|de Tributo nele agora|de Tributo agora) and the item comes back locked, in red, in every Ritual of yours for ([\d.,]+), until you take it[.。]$/,
      (m, item, a, b) => '要封存 ' + announceItemZh(item) + ' 嗎？你現在投入 ' + a
        + ' 貢品，道具會在你的每次儀式中以紅色鎖定狀態回來，價格 ' + b + '，直到你拿走它。'],
    [/^Selar (.+?)[?？]\s*Você (?:põe|paga) ([\d.,]+) de Tributo (?:nele )?agora e o item volta travado, em vermelho, em todo Ritual seu por ([\d.,]+), até você levar[.。]$/,
      (m, item, a, b) => '要封存 ' + announceItemZh(item) + ' 嗎？你現在投入 ' + a
        + ' 貢品，道具會在你的每次儀式中以紅色鎖定狀態回來，價格 ' + b + '，直到你拿走它。'],
    // HP 括號尾 fragment
    [/^(?:of )?max HP per second\)$/, '最大 HP／秒）'],
    [/^HP per second\)$/, 'HP／秒）'],


    // ===== round82：市場截圖（清單按鈕應為上架/抽獎說明）+ 清單 __22 =====
    // 抽獎說明整句（EN/葡文/半翻譯；實際句比字典範本多 1st 數字，數字範本對不到）
    [/^(?:Say how much the (?:item|道具) (?:is worth|價值) in (?:total|總計) and (?:how many|多少) (?:tickets|票券) to split it into|Diga quanto o item vale no total e em quantas fichas dividir) [(（](\d+) (?:to|a) (\d+)[)）][.。] (?:When all are sold, the (?:server|伺服器) draws the winner (?:and|且你) (?:you )?get the (?:total|總計)|Quando todas forem vendidas, o servidor sorteia o ganhador e você recebe o total) [(（](?:taxa de )?(\d+)% ?(?:fee|手續費)?[)）][.。] (?:If not all are sold within|Se não vender todas em) (\d+) h[,，] (?:the (?:item|道具) (?:goes back to your Storage|回到你的倉庫) and (?:everyone gets their zeny back|每個人都會拿回 Zeny)|o item volta para o seu Armazém e cada um recebe o zeny de volta)[.。] (?:After the 1st (?:ticket|票券) is sold you can't cancel|Depois da 1ª ficha vendida não dá para cancelar|之後 the 1st 票券 is sold you can't cancel)[.。]?$/,
      '請填道具總價值，以及要拆成幾張票券（$1 到 $2）。全部賣完時，伺服器會抽出得獎者，你拿到總額（$3% 手續費）。若 $4 小時內沒賣完，道具會回到你的倉庫，每個人都拿回 Zeny。第 1 張票券賣出後就不能取消。'],
    // 總金額下限（截圖：總金額: at least 1.）
    [/^(?:Total value|Valor total|總金額)[:：]\s*(?:at least|pelo menos|至少)\s*([\d.,]+)[.。]?$/, '總金額：至少 $1。'],
    [/^(\d+) listings?$/, '$1 筆上架'],
    // 數值片段（+# 標籤列）
    [/^([+-]#%?) (Dodge|閃避)$/, '閃避 $1'],
    [/^([+-]#) HP per second$/, '每秒 HP $1'],
    [/^([+-]#%?) (?:Pickup Radius|拾取 Radius|拾取範圍)$/, '拾取範圍 $1'],
    [/^([+-]#%?) damage against bosses$/, '對首領造成的傷害 $1'],
    [/^([+-][\d.,]+) Critical \((?:travado|locked|已鎖定)\)$/, '爆擊 $1（已鎖定）'],
    // 承受屬性傷害片段（-#% contact damage from Earth屬性怪物；整段/分段）
    [/^([+-]#%|[+-][\d.,]+%) contact damage from (Neutral|Water|Earth|Fire|Wind|Poison|Holy|Shadow|Ghost|Undead)(?: element monsters|屬性怪物)$/,
      (m,pct,ele)=>'承受來自'+ELE_ZH[ele]+'屬性怪物的傷害 '+pct],
    [/^(Neutral|Water|Earth|Fire|Wind|Poison|Holy|Shadow|Ghost|Undead) element monsters$/,
      (m,ele)=>ELE_ZH[ele]+'屬性怪物'],
    // 無視 MDEF（EN/半翻譯）
    [/^Ignores ([\d.,]+)% (?:of the|的) MDEF of (bosses|normal monsters|首領|普通怪物)[:：] more (?:magic damage|魔法 傷害) according (?:to|到) (?:the )?monster's MDEF \(([\d.,]+) \+ (?:refine|精煉)\)[.。]?$/,
      (m,pct,tgt,n)=>'無視'+(tgt==='bosses'||tgt==='首領'?'首領':'普通怪物')+' '+pct+'% 的 MDEF：依怪物的 MDEF 造成更多魔法傷害（'+n+' + 精煉）'],
    // 副歌技能列（EN/半翻譯，效果段查字典）
    [/^(?:Refrain|副歌) \((?:skill|技能) Lv (\d+)\)[:：]\s*(.+)$/,
      (m,n,desc)=>'副歌（技能 Lv '+n+'）：'+effectZh(desc)],
    [/^T(\d+) to T(\d+)$/, 'T$1 至 T$2'],
    [/^(?:The )?NPC pays ([\d.,]+) z[.。]$/, 'NPC 支付 $1 z。'],
    [/^(?:Total|總計)[:：]\s*([\d.,]+) · (?:última troca|last trade|最近交易) ([\d.,]+) : ([\d.,]+)$/,
      '總計：$1 · 最近交易 $2 : $3'],
    [/^(?:última troca|last trade) ([\d.,]+) : ([\d.,]+)$/, '最近交易 $1 : $2'],
    // 交易所提供/想要（EN/半翻譯，道具名查字典）
    [/^who (?:gives|給予) (.+)$/, (m,item)=>'提供 '+nameZh(item)+' 的人'],
    [/^who also wants (.+)$/, (m,item)=>'也想要 '+nameZh(item)+' 的人'],
    [/^· (\d+) un[.。] ·$/, '· $1 個 ·'],
    [/^(.+?) · seller$/, (m,a)=>nameZh(a)+' · 賣家'],
    // 打字機半翻譯前綴（♪ 失落的歌曲 are complete, thanks…）
    [/^♪ (?:失落的歌曲|失落之歌) are complete, thanks to you[!！]?$/, '♪ 失落之歌完成了，謝謝你！'],
    [/^♪ (?:失落的歌曲|失落之歌) are complete(?:, t(?:ha?n?k?s?(?: to(?: y(?:ou)?)?)?)?)?$/, '♪ 失落之歌完成了，謝謝你'],

    // ===== round81：截圖（通行證聊天公告/角色卡玩家名）+ 清單 __21 =====
    // 通行證系統公告（聊天室，EN/葡文/半翻譯三版；截圖全形標點版也命中）
    [/^(?:\[(?:Passe|通行證)\]\s*)?🎫\s*(?:Passe de Batalha|Battle Pass|戰鬥通行證)[:：]\s*(?:jogue, suba de nível no passe e ganhe asas, visuais e relíquias exclusivas! Abra o Passe no botão da direita|play, level up the (?:pass|通行證) and earn exclusive (?:wings|翅膀)[,，] looks and (?:relics|遺物)[!！]\s*(?:Open the Pass from the button on the right|開啟通行證 (?:來自|from the) (?:按鈕|button) on the right)|jogue, suba de nível no passe e ganhe 翅膀[,，] 外觀 e relíquias exclusivas[!！] 開啟 o 通行證 no botão da direita)[.。]?$/,
      '[通行證] 🎫 戰鬥通行證：遊玩、提升通行證等級，獲得專屬翅膀、外觀與遺物！從右邊的按鈕開啟通行證。'],
    // 拆卡油說明片段（英文原文 + 半翻譯）
    [/^(?:the (?:cards|卡片)[.。] They go back (?:to the bag|到 bag) [(（](?:tradable|可交易)[)）] (?:and the gear|與 裝備) stays (?:whole|完整)[:：] (?:refine|精煉)[,，] (?:rarity|稀有度) and (?:mods|詞綴) (?:stay|停留)[.。] It (?:doesn't fail or break|不會失敗 or 破壞)[.。] (?:Uses|使用次數) (\d+) (?:oil|瓶油))[.。]?$/,
      '卡片會回到背包（可交易），裝備保持完整：精煉、稀有度與詞綴都保留。不會失敗，也不會破壞。使用 $1 瓶油。'],
    // 歌曲從武器取出（英文原文 + 半翻譯）
    [/^♪ (.+?) came out of (.+?)(?: and is in your bag| 且是 在你的 bag)[.。]?$/,
      (m,song,item)=>'♪ '+nameZh(song)+' 已從 '+nameZh(item)+' 取出，放入你的背包。'],
    // 穿戴標籤（{0}: wear 範本的實際字串；半翻譯版同覆蓋）
    [/^(.+?)[:：] wear$/, (m,item)=>nameZh(item)+'：穿戴'],
    // 卡片效果列（Wolf Card: +15 ATK；卡片名查字典，效果段遞迴）
    [/^(.+? (?:Card|卡片))[:：]\s*(.+)$/, (m,card,fx)=>nameZh(card)+'：'+effectZh(fx)],
    // 套裝半翻譯（與 Lunatic Brooch [1] 同時裝備時：…，道具名查字典）
    [/^與\s*(.+?)\s*同時裝備時[:：]\s*(.+)$/,
      (m,item,rest)=>'與'+nameZh(item.replace(/\s*(\[\d+\])$/,''))+(item.match(/\[\d+\]$/)?.[0]?' '+item.match(/\[\d+\]$/)[0]:'')+'同時裝備時：'+effectZh(rest)],
    [/^(\d+)\/(\d+) slots$/, '$1/$2 插槽'],
    // 攻擊速度數值片段（join 分段用）
    [/^([+-][\d.,]+)% (?:Attack Speed|攻擊速度)$/, '攻擊速度 $1%'],

    // ===== round80：截圖 + 清單 __19/__20（1,779 條）+ Build 改構築 =====
    // 解除封存確認（截圖半翻譯：框架中文、後半英文）
    [/^(?:Release|解除封存)\s+(.+?)[?？]\s*(?:The fruit leaves the tree (?:and the|與)|果實會離開樹，已投入的)\s*(\d+)\s*(?:Tribute|貢品)\s*(?:already (?:paid|已付款) into it is lost|也會消失)[.。]?$/,
      (m,item,n)=>'要解除封存 '+nameZh(item)+' 嗎？果實會離開樹，已投入的 '+n+' 貢品也會消失。'],
    // 詩人章節說明（截圖：With 吟遊詩人 伊卡洛斯 along, on 地圖 from Lv N up (like X). 音符 are counted…）
    [/^(?:With (?:Bard Icarus|吟遊詩人 伊卡洛斯) along, on (?:maps|地圖) from Lv (\d+) up(?: \(like (.+?)\))?\. (?:Notes|音符) are counted at the end (?:of the|的) expedition|Com o Bardo Ícaro junto, em mapas a partir do Nv (\d+)(?: \(como (.+?)\))?\. As notas entram no fim da expedição)[.。]?$/,
      (m,a,b,c,d)=>{const n=a||c,map=b||d;return '吟遊詩人伊卡洛斯隨行時，在 Lv '+n+' 以上的地圖'+(map?'（如 '+nameZh(map)+'）':'')+'。音符在遠征結束時計算。';}],
    [/^(?:maps|地圖) from Lv (\d+) up[.。] ♪$/, 'Lv $1 以上的地圖。♪'],
    // 羈絆上限句（截圖半翻譯 + 英文原文；pet 名查字典）
    [/^(?:Bond with|羈絆\s*(?:帶|與|com)?)\s*(.+?)[:：]\s*(\d+)\/(\d+)[.。]\s*(?:Today's (?:runs|對局) already gave the maximum; the (?:Room|房間) pet corner still helps|今天的場次已經給到上限；房間寵物角落仍有幫助)[.。]?$/,
      (m,pet,a,b)=>'與 '+nameZh(pet)+' 的羈絆：'+a+'/'+b+'。今天的場次已經給到上限；房間寵物角落仍有幫助。'],
    // 音符進度問句（截圖：How are the notes for 尼伯龍根之戒 going? 2 to go. ♪）
    [/^How are the notes for (.+?) going\? (\d+) to go\. ♪$/,
      (m,song,n)=>nameZh(song)+' 的音符收集得如何？還差 '+n+'。♪'],
    // 屬性加總片段（截圖：+6 de STR. / de INT.）
    [/^([+-]?\d+) de (STR|AGI|VIT|INT|DEX|LUK)[.。]?$/, '$1 $2'],
    [/^de (STR|AGI|VIT|INT|DEX|LUK)[.。]?$/, '$1'],
    // MVP 逃跑/出現/最後一波（英文原文 + 半翻譯，怪物名查字典）
    [/^MVP (.+?)[:：] (?:flees in|(\d+) 秒後逃跑) ?(\d+)? ?s?$/,
      (m,name,a,b)=>'MVP '+nameZh(name)+'：'+(b||a)+' 秒後逃跑'],
    [/^⚠ MVP (.+?) (?:appeared|出現了)?[!！] ⚠$/, (m,name)=>'⚠ MVP '+nameZh(name)+' 出現了！ ⚠'],
    [/^⚠ (?:Mini-boss|迷你首領)[:：] (.+?)[!！] ⚠$/, (m,name)=>'⚠ 迷你首領：'+nameZh(name)+'！ ⚠'],
    [/^⚠ (?:Wandering boss|流浪首領)[:：] (.+?)[!！] (?:It flees in (\d+) s|It (\d+) 秒後逃跑) ⚠$/,
      (m,name,a,b)=>'⚠ 流浪首領：'+nameZh(name)+'！牠將於 '+(a||b)+' 秒後逃跑 ⚠'],
    [/^⚠ Last wave: the MVP (.+?) came (?:to the|到) (?:Ritual|儀式)[!！] It (?:flees in (\d+) s|(\d+) 秒後逃跑)[.。] ⚠$/,
      (m,name,a,b)=>'⚠ 最後一波：MVP '+nameZh(name)+' 來到儀式！牠將於 '+(a||b)+' 秒後逃跑。 ⚠'],
    [/^(.+?) (?:became enraged|憤怒了)[!！]$/, (m,name)=>nameZh(name)+' 憤怒了！'],
    [/^(?:You defeated the wandering boss|You 擊敗 the 流浪首領) (.+?)[!！]$/,
      (m,name)=>'你擊敗了流浪首領 '+nameZh(name)+'！'],
    [/^(.+?) fled the (?:Ritual|儀式)\.\.\.$/, (m,name)=>nameZh(name)+' 從儀式逃走了…'],
    // 下一階級（Próximo rank: … / 下一階級：…，效果段遞迴翻）
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:chance to stun (?:with|帶) (?:Bash|狂擊)|狂擊暈眩機率)[.。]?$/, '下一階級：狂擊暈眩機率 $1%。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:extra (?:damage taken|承受傷害) by (?:provoked monsters|被挑釁 怪物) \((?:Provoke|挑釁)\)|被挑釁怪物承受的額外傷害（挑釁）)[.。]?$/, '下一階級：被挑釁怪物承受的額外傷害 $1%（挑釁）。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:max HP|HP 上限)[.。]?$/, '下一階級：HP 上限 $1%。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+) (?:Magnum Break|怒爆) (?:area|範圍)[.。]?$/, '下一階級：怒爆範圍 $1。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+) (?:Bash|狂擊) (?:area|範圍)[.。]?$/, '下一階級：狂擊範圍 $1。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:critical (?:damage|傷害)|爆擊傷害)[.。]?$/, '下一階級：爆擊傷害 $1%。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:Bash|狂擊) (?:cooldown|冷卻(?:時間)?)[.。]?$/, '下一階級：狂擊冷卻時間 $1%。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*([+-][\d.,]+)% (?:Magnum Break|怒爆) (?:cooldown|冷卻(?:時間)?)[.。]?$/, '下一階級：怒爆冷卻時間 $1%。'],
    [/^(?:Próximo rank|下一階級)[:：]\s*(.+?)[.。]?$/, (m,rest)=>'下一階級：'+effectZh(rest.replace(/[.。]$/,''))+'。'],
    // 任務接受/交付（獎勵稀有度+道具名）
    [/^(?:Quest|任務) accepted[:：] (.+)$/, (m,q)=>'任務已接受：'+nameZh(q)],
    [/^(?:Quest|任務) turned in! \+(\d+) z (?:e|與) (.+)$/,
      (m,n,r)=>'任務已交付！+'+n+' z 與 '+announceItemZh(r.replace(/^(Raro|Rara|Épico|Comum) /,x=>({ 'Raro':'稀有 ','Rara':'稀有 ','Épico':'史詩 ','Comum':'普通 '}[x]||x)))],
    // 獲得道具（You got: Bow (Raro) / 你獲得了: Bow (稀有)）
    [/^(?:You got|Você pegou|你獲得了)[:：]\s*(.+?)(?: \((Raro|Rara|Épico|Épica|Comum|Lendário|Lendária|Rare|Epic|Common|Legendary|稀有|史詩|普通|傳說)\))?$/,
      (m,item,r)=>'你獲得了：'+announceItemZh(item)+(r?'（'+nameZh(r)+'）':'')],
    // 遺物出現/疊層（英文/葡文/半翻譯）
    [/^(?:A |出現了 )?(rara|épica|epica|comum|rare|epic|common) (?:relic appeared|遺物)[:：]\s*(.+?)[!！]$/,
      (m,r,name)=>'出現了'+nameZh(r)+'遺物：'+announceItemZh(name)+'！'],
    [/^(?:Relic|遺物) (Common|Rare|Epic|普通|稀有|史詩)[!！]\s*(.+?) (\d+)\/(\d+)[:：]\s*(.+?)(?: \((\d+) s\)| \(until the end of the stage\)| \(直到關卡結束\))?[.。]?$/,
      (m,r,name,a,b,desc,sec)=>nameZh(r)+'遺物！'+announceItemZh(name)+' '+a+'/'+b+'：'+effectZh(desc)+(sec?'（'+sec+' 秒）':'（直到關卡結束）')+'。'],
    // 章節接受/標題（EN/PT/半翻譯，歌名查字典）
    [/^(?:♪ )?(?:Chapter accepted|Capítulo aceito|章節 accepted|♪ 已接受章節)[:：]\s*(.+?)[.。]\s*(?:Bard Icarus joins you on Expeditions|O Bardo Ícaro vai com você nas Expedições|吟遊詩人 伊卡洛斯 joins you on 遠征|O 詩人伊卡洛斯 vai com 你 nas 遠征)[!！]$/,
      (m,song)=>'♪ 已接受章節：'+nameZh(song)+'。吟遊詩人伊卡洛斯會陪你打遠征！'],
    [/^(?:Chapter|Capítulo|章節) (\d+)[:：]\s*(.+)$/, (m,n,song)=>'章節 '+n+'：'+nameZh(song)],
    [/^♪ (?:Chapter accepted|Capítulo aceito)[:：]/, '♪ 已接受章節：'],
    // 雙倍 EXP 葡文公告
    [/^⚡ Double XP começou! Até as (\d+:\d+) a EXP vale o dobro: vincule o Discord e entre numa sala de voz do Double XP[.。]$/,
      (m,t)=>'⚡ 雙倍 EXP 開始了！到台灣時間 '+dxpTaiwanTime(t)+' 為止 EXP 雙倍：綁定 Discord 並加入雙倍 EXP 語音房間。'],
    [/^⚡ Double XP ativo até as (\d+:\d+) \(faltam (\d+) min\)! Entre numa sala de voz do Discord e ganhe EXP em dobro[.。]$/,
      (m,t,n)=>'⚡ 雙倍 EXP 進行中，到台灣時間 '+dxpTaiwanTime(t)+' 為止（還剩 '+n+' 分鐘）！加入 Discord 語音房間，獲得雙倍 EXP。'],
    // 數值/標籤片段
    [/^\(?(?:inactive|未啟用)[:：] (?:the|該) piece is ([+-]\d+)\)?$/, '（未啟用：該裝備為 $1）'],
    [/^([+-]\d+) bonus$/, '$1 加成'],
    [/^(\d+) (?:points|點數) gastos$/, '已花費 $1 點'],
    [/^([\d.]+) mi$/, '$1 百萬'],
    [/^(\d+) un[.。]$/, '$1 個'],
    [/^ATQ físico (\d+)$/, '物理 ATK $1'],
    [/^([+-][\d.,]+)% de ATQ físico \(corpo a corpo\) e ([+-][\d.,]+)% de ATQ à distância por (?:ponto|點數)[.。]$/,
      '每點：近戰物理 ATK $1%、遠距離 ATK $2%。'],
    [/^([+-][\d.,]+)% chance to stun (?:with|帶) (?:Bash|狂擊)[.。]$/, '狂擊暈眩機率 $1%。'],
    [/^[:：] (?:refining only uses|精煉 僅 uses) (.+)$/, (m,mat)=>'：精煉只使用'+nameZh(mat)],
    [/^(\d+× )?(.+?) went to (?:your|你的) (?:Storage|倉庫)[.。]$/,
      (m,n,item)=>(n||'')+announceItemZh(item)+' 已送進你的倉庫。'],
    [/^(?:Mais|更多) (\d+) (?:talentos que melhoram|改善以下內容的天賦) only one skill \(see the Job tab\)[.。]$/,
      '還有 $1 個只強化單一技能的天賦（見職業分頁）。'],
    [/^(?:Epic|史詩)[:：] can come along from Base (\d+)[.。]$/, '史詩：Base $1 起可隨行。'],
    [/^(.+?) · nível do item (\d+)$/, (m,a,n)=>effectZh(a)+' · 道具等級 '+n],
    [/^Sell to NPC · (\d+) z cada$/, '賣給 NPC · 每個 $1 z'],
    [/^Suprimentos (I|II|III)$/, '補給 $1'],
    [/^(.+?) vestido[.。]$/, (m,a)=>nameZh(a)+' 已穿上。'],
    [/^(Comum|Raro|Épico|Common|Rare|Epic|普通|稀有|史詩) · (.+?) · (\d+)\/(\d+) slots$/,
      (m,r,t,a,b)=>nameZh(r)+' · '+nameZh(t)+' · '+a+'/'+b+' 插槽'],
    [/^(.+?) \((Raro|Rara|Épico|Comum|稀有|史詩|普通)\)$/,
      (m,item,r)=>announceItemZh(item)+'（'+nameZh(r)+'）'],
    [/^(?:Refrain|副歌) \((?:Bash at |skill |狂擊 at )?Lv (\d+)\)[:：] two rings in a row[.。]$/,
      '副歌（技能 Lv $1）：連續兩個圓環。'],
    [/^(?:Swordman weapon\. The Song goes with the weapon on the Market and in trades, and comes out with the Remove Song button|劍士 武器。 歌曲 goes 帶 the 武器 on the 市場 and in 交易，與 comes out 帶 the 移除歌曲 按鈕)[.。]$/,
      '劍士武器。歌曲會隨武器上市場與交易，並可用移除歌曲按鈕取出。'],
    [/^要把 (.+?) 鑲嵌進 (.+?) 嗎？武器可以帶著它上市場和交易。 To take it out later: Remove Song button on the weapon \(free\)[.。]$/,
      '要把 $1 鑲嵌進 $2 嗎？武器可以帶著它上市場和交易。之後要取出：用武器上的移除歌曲按鈕（免費）。'],
    [/^(Tremor|Pisão Sísmico|震動|地震踐踏)[!！]\s*(?:Fique no espaço entre os anéis|Stand (?:in|在) (?:the )?gap between the rings|站在圓環之間的空隙)[.。]?$/,
      (m, name) => ({ Tremor: '震動', 'Pisão Sísmico': '地震踐踏' }[name] || name) + '！站在圓環之間的空隙。'],
    // round138 首領喊話（截圖 Pé-de-Trovão: Tremor!）；技能專表限定，
    // 名字未知原樣返回。遊蕩頭目類型 Investidor=Charger 衝鋒者（非投資者）
    [/^(.+?)[:：] ((?:Investida\ em\ Zigue\-zague|Muralha\ de\ Mandrágoras|Pulos\ de\ Assombração|Despertar\ dos\ Mortos|Tempestade\ de\ Raios|Salto\ do\ Cavaleiro|Marca\ do\ Cavaleiro|Chamado\ da\ Ninhada|Salto\ da\ Tormenta|Investida\ Glacial|Cortina\ de\ Fumaça|Queda\ Flamejante|Mergulho\ no\ Lodo|Corrida\ de\ Lava|Chuva\ de\ Brasas|Corrupção\ Total|Golpe\ Giratório|Sopro\ Necrótico|Coração\ Exposto|Pulo\ em\ Cadeia|Gancho\ Sombrio|Salto\ Sombrio|Salto\ Glacial|Salto\ de\ Lava|Passo\ Sombrio|Chamado\ Lunar|Pisão\ Sísmico|Sopro\ de\ Lava|Salto\ Pesado|Passo\ Pálido|Salto\ Lunar|Nova\ Ígnea|Investida|Correntes|Teleporte|Mergulho|Linguada|Vendaval|Rasante|Grilhão|Talismã|Eclipse|Ilusões|Lambida|Revoada|Sombras|Rugido|Tremor|Pisão|Uivo|Voo)(?: Triplo)?)(!!?|！！?)$/,
      (m, name, skill, bangs) => bossShoutZh(name, skill, bangs) || m],
    [/^(.+?) ficou furioso!$/,
      (m, name) => (DICT[name.trim()] ? DICT[name.trim()] + ' 憤怒了！' : m)],
    [/^♪ (?:Apples of Idun|伊登的蘋果（複數）)[:：] (?:heals|每秒治療最大 HP 的) ([\d.,]+)%?(?: of max HP per second)?$/,
      '♪ 伊登的蘋果：每秒治療最大 HP 的 $1%'],
    [/^♪ Now: (.+?)[!！](?: \((.+))?$/, (m,song,rest)=>'♪ 現在：'+nameZh(song)+'！'+(rest?'（'+effectZh(rest.replace(/\)$/,''))+'）':'')],
    [/^♪ (.+?) complete! You (?:獲得了|got) ?(.+?)[.。！!]+$/,
      (m,song,item)=>'♪ '+nameZh(song)+' 完成！你獲得了'+announceItemZh(item)+'！'],
    [/^♪ Balada dos Campos completa! Você (?:ganhou|獲得了) ?(.+?)[.。！!]+$/,
      (m,item)=>'♪ 原野歌謠完成！你獲得了'+announceItemZh(item)+'！'],
    [/^for the whole run \(already added by the server\)$/, '整局期間（伺服器已加入）'],
    [/^in (\d+)% da (?:partida|場次) \(already added by the (?:server|伺服器)\)$/,
      '在場次的 $1%（伺服器已加入）'],
    [/^needs (\d+) Incubator \((\d+) Ragna Points\) or (\d+) Adventure Incubator \((\d+) Adventure Points\) ·$/,
      '需要 $1 個攜帶用孵蛋器（$2 Ragna 點數）或 $3 個冒險攜帶用孵蛋器（$4 冒險點數）·'],
    [/^needs (\d+) 攜帶用孵蛋器 \((\d+) Ragna 點數\) or (\d+) 冒險攜帶用孵蛋器 \((\d+) 冒險點數\) ·$/,
      '需要 $1 個攜帶用孵蛋器（$2 Ragna 點數）或 $3 個冒險攜帶用孵蛋器（$4 冒險點數）·'],
    [/^from this (?:character|角色)[.。] Your (\d+) are (?:bound|綁定) \(they came from purifying or (?:dismantling|拆解)\)[.。] Get (?:tradable|可交易) (.+?) in expeditions, on the (?:Market|市場) or by purifying (?:tradable|可交易) (?:rough ore|粗糙 ore) down (?:here|在這裡)[.。]$/,
      (m,n,mat)=>'（此角色的）。你的 '+n+' 個是綁定的（來自淨化或拆解）。可透過遠征、市場取得可交易的'+nameZh(mat)+'，或在下方淨化可交易的粗礦石取得。'],
    [/^★ (?:Build|配裝)[:：]\s*(.+?) (?:Nv|Lv) (\d+)$/, (m,a,n)=>'★ 構築：'+nameZh(a)+' Lv '+n],
    [/^★ Builds?$/, '★ 構築'],

    // ===== round77：未翻譯清單 __18 新字串（293 條）源頭組裝句 =====
    // 來源對照 round72 JS 快照：atlas（遺物/儀式/流浪首領/詞綴/貢品/詩人章節）、
    // main（羈絆/精煉警告/市場分頁/葉子/DPS 爆擊率/地圖警告/場次 EXP）、
    // charsheet（增益 da vida/獎品進倉庫）、chars（歌曲欄位/副歌說明）。
    // 特定句放最前，避免被下方通用公告句型（conseguiu/ganhou）誤吞；
    // 葡文原文與半翻譯版（框架已中文、零件仍葡文）同條覆蓋。
    // 羈絆（main.js Vínculo com ${pet}: a/b (+g)；截圖半翻譯「釋放 com 瘋兔」同類）
    [/^(?:Vínculo|羈絆|釋放) com (.+?)(?:[:：] | )(\d+)\/(\d+)(?: \(\+(\d+)\))?[.。]?$/,
      (m, pet, a, b, g) => '與 ' + nameZh(pet) + ' 的羈絆：' + a + '/' + b + (g ? '（+' + g + '）' : '') + '。'],
    [/^(?:Vínculo|羈絆|釋放) com (.+?)[:：] (\d+)\/(\d+)[.。] (?:As partidas de hoje já deram o máximo; o cantinho do Quarto ainda ajuda|今天的場次已給滿；房間角落還能幫忙)[.。]$/,
      (m, pet, a, b) => '與 ' + nameZh(pet) + ' 的羈絆：' + a + '/' + b + '。今天的場次已達上限；房間的小角落還能幫上忙。'],
    [/^(?:✦ )?(?:Vínculo completo com|與) (.+?)(?: 羈絆全滿)?[!！] (?:A aura do mascote agora brilha no seu personagem|寵物光環現在在你的角色身上發光)[.。]$/,
      (m, pet) => '✦ 與 ' + nameZh(pet) + ' 羈絆全滿！寵物光環現在在你的角色身上發光。'],
    // 場次 EXP（main.js Partida com menos de…；不可被公告句型 ganhou 誤吞）
    [/^(?:Partida|對局|場次) com menos (?:de|共) 1 (?:minuto|分鐘)[:：] (?:você ganhou só|你 獲得了 só|你只獲得) ([\d.,]+)% (?:da EXP|的 EXP)[.。] (?:Jogue pelo menos 1 minuto para ganhar a EXP inteira|Jogue pelo menos 1 分鐘 來獲得 a EXP inteira|至少玩滿 1 分鐘才能獲得全部 EXP)[.。]$/,
      '場次少於 1 分鐘：你只獲得 $1% 的 EXP。至少玩滿 1 分鐘才能獲得全部 EXP。'],
    [/^Partida com menos de (\d+) segundos: você não ganhou EXP\. Jogue pelo menos (\d+) s para ganhar EXP \(e 1 minuto para ganhar a EXP inteira\)\.$/,
      '場次少於 $1 秒：你沒有獲得 EXP。至少玩滿 $2 秒才能獲得 EXP（滿 1 分鐘獲得全部 EXP）。'],
    // 地圖等級警告（main.js Os monstros daqui batem forte…，原文/半翻譯）
    [/^(?:Os monstros daqui batem forte para o seu nível|Os 怪物 daqui batem forte 到 seu nível)[.。] (?:Se você cair logo no começo, quase não ganha EXP|Se 你 cair logo no começo, quase não ganha EXP)[:：] (?:partida com menos de|場次 com menos de) (\d+) (?:segundos não dá EXP e com menos de 1 minuto dá metade|秒不給 EXP，少於 1 分鐘給一半)[.。]$/,
      '這裡的怪物對你的等級來說打得很痛。如果一開始就倒下，幾乎拿不到 EXP：少於 $1 秒的局不給 EXP，少於 1 分鐘只給一半。'],
    // 貢品果實（atlas.js ${Selar|Pagar} põe N de Tributo no fruto…，原文/半翻譯）
    [/^(Selar|Pagar|Seal|封存|支付) põe (\d+) de (?:Tributo|貢品) no fruto: ele volta travado em todo (?:Ritual|儀式) seu por (\d+), até (?:você|你) levar[.。]$/,
      (m, verb, a, b) => ({ Selar: '封存', Seal: '封存', Pagar: '支付' }[verb] || verb)
        + '會把 ' + a + ' 貢品放進果實：它會在你的每次儀式中以鎖定狀態回來，價格 ' + b + '，直到你拿走它。'],
    // 精煉材料警告片段（main.js HTML 切碎：: o refino só usa X / deste personagem…）
    [/^[:：] (?:o (?:refino|精煉)|精煉) só usa (.+)$/, (m, mat) => '：精煉只使用' + nameZh(mat)],
    [/^deste (?:personagem|角色)[.。] (?:Os seus|你的) (\d+) (?:são vinculados|是綁定的)\s*[(（](?:vieram de purificar ou desmanchar|來自淨化或拆解)[)）][.。] (?:Consiga|取得) (.+?) (?:negociável|可交易) (?:nas expedições|nas 遠征|在遠征中?), (?:no Mercado|no 市場|在市場) ou (?:purificando|淨化) (?:minério bruto|粗礦石) (?:negociável|可交易) (?:aqui embaixo|就在下方)[.。]$/,
      (m, n, mat) => '（此角色的）。你的 ' + n + ' 個是綁定的（來自淨化或拆解）。可透過遠征、市場取得可交易的'
        + nameZh(mat) + '，或在下方淨化可交易的粗礦石取得。'],
    // 持有量片段（main.js (tem N · M negociáveis)）
    [/^\(tem (\d+)(?: · (\d+) (?:negociáve(?:l|is)|可交易))?\)?$/,
      (m, n, t) => '（持有 ' + n + (t ? ' · ' + t + ' 可交易' : '') + '）'],
    // 詞綴隨機（atlas.js ${min} a ${max} mods sorteados quando o item sai da fase）
    [/^(\d+) a (\d+) (?:mods|個詞綴) sorteados quando o (?:item|道具) sai da fase$/,
      '道具離開關卡時隨機出 $1 到 $2 個詞綴'],
    [/^(\d+) (?:mods|個詞綴) sorteados quando o (?:item|道具) sai da fase$/,
      '道具離開關卡時隨機出的 $1 個詞綴'],
    // DPS 爆擊率（main.js ${zn(crits,hits)} crít）
    [/^([\d.,]+)% crít$/, '$1% 爆擊'],
    // 市場分頁（main.js ${a} anúncio(s) · página X de Y）
    [/^(?:(\d+) (?:anúncios?|則刊登) · )?página (\d+) de (\d+)$/,
      (m, n, a, b) => (n ? n + ' 則刊登 · ' : '') + '第 ' + a + ' / ' + b + ' 頁'],
    // 二轉職業 chip（charsheet.js 2ª classe: ${name} 🔒 ${Job/Base 條件}）
    [/^(?:2ª (?:classe|職業)|二轉職業)[:：] (.+?) (?:ou|或) (.+?) 🔒 Job (\d+) (?:e|與|和) Base (\d+)$/,
      (m, a, b, j, base) => '二轉職業：' + nameZh(a) + ' 或 ' + nameZh(b) + ' 🔒 Job ' + j + ' 與 Base ' + base],
    [/^(?:2ª (?:classe|職業)|二轉職業)[:：] (.+?) 🔒 Job (\d+) (?:e|與|和) Base (\d+)$/,
      (m, a, j, base) => '二轉職業：' + nameZh(a) + ' 🔒 Job ' + j + ' 與 Base ' + base],
    [/^(?:2ª (?:classe|職業)|二轉職業)[:：] (.+?) ✨$/,
      (m, a) => '二轉職業：' + nameZh(a) + ' ✨'],
    // 公告半翻譯版（玩家名保留原樣，含中文名；道具/地點查字典，卡片名跟怪物名）
    [/^(.+?) 獲得了(.+?) em (.+?)[!！。]?$/,
      (m, who, item, place) => who + ' 在' + announcePlaceZh(place) + '獲得了' + announceItemZh(item) + '！'],
    // 詩人提示（atlas.js Com o Bardo Ícaro junto, em mapas a partir do Nv…）
    [/^(?:Com o Bardo Ícaro junto|與該 詩人伊卡洛斯 junto|詩人伊卡洛斯隨行時)[,，]? (?:em mapas a partir do Nv|em 地圖 a partir do Nv|在 Lv) (\d+)(?: [(（](?:como |如同 |如 )(.+?)[)）])?[.。]\s*(?:As notas entram no fim da expedição|音符會在遠征結束時入帳|音符在遠征結束時計算)[.。]$/,
      (m, n, place) => '詩人伊卡洛斯隨行時，在 Lv ' + n + ' 以上的地圖'
        + (place ? '（如 ' + nameZh(place) + '）' : '') + '。音符在遠征結束時計算。'],
    // MVP 逃跑倒數列（atlas.js MVP ${name}: foge em N s；偉士柏/維斯帕正規化 twRO 貝思波）
    [/^MVP (.+?)[:：] foge em (\d+) s$/,
      (m, name, n) => 'MVP ' + nameZh(name) + '：' + n + ' 秒後逃跑'],
    [/^MVP (?:偉士柏|維斯帕)[:：] (\d+) 秒後逃跑$/, 'MVP 貝思波：$1 秒後逃跑'],
    [/^MVPs (.+?) e (.+?)[:：] fogem em (\d+) s$/,
      (m, a, b, n) => 'MVP ' + nameZh(a) + ' 與 ' + nameZh(b) + '：' + n + ' 秒後逃跑'],
    [/^Horda (\d+) de (\d+)[:：] MVP (.+?)[:：] foge em (\d+) s$/,
      (m, a, b, name, n) => '第 ' + a + ' / ' + b + ' 波：MVP ' + nameZh(name) + '：' + n + ' 秒後逃跑'],
    // 等級加成列（atlas.js levelBonusText: Nv ${level}: +3% dano · +0,5% HP）
    [/^(?:Nv|Lv) (\d+)[:：] \+([\d.,]+)% (?:dano|傷害)(?: · \+([\d.,、]+)% HP)?$/,
      (m, n, d, hp) => 'Lv ' + n + '：+' + d.replace(',', '.') + '% 傷害'
        + (hp ? ' · +' + hp.replace(/[,、]/, '.') + '% HP' : '')],
    [/^([+-]\d+)[,、](\d+)% (HP|SP)$/, '$1.$2% $3'],
    [/^(?:生命的|生命值?) (\d+)% → (\d+)% (?:HP|生命)$/, '$1% HP → $2% HP'],
    // 歌曲欄位/副歌（chars.js Primeira Canção: vai no slot… / Refrão (Nv… da skill): …）
    [/^(?:Primeira Canção|第一首歌)[:：] (?:vai no slot de Canção de uma arma de|vai 在欄位裡 de 歌曲 de uma arma de|放進) (.+?) (?:e toca em qualquer nível|e toca em qualquer nível|武器的歌曲欄位，在任何等級都能演奏)[.。]$/,
      (m, cls) => '第一首歌：放進 ' + (SONG_JOB_ZH[cls.trim()] || CLASS_ZH[cls.trim()] || nameZh(cls))
        + ' 武器的歌曲欄位，在任何等級都能演奏。'],
    [/^Vai no slot de Canção de uma arma de (.+?)[.。] Toca para (.+?) com Base (\d+) ou renascido[.。]$/,
      (m, cls, who, n) => '放進 ' + (SONG_JOB_ZH[cls.trim()] || CLASS_ZH[cls.trim()] || nameZh(cls))
        + ' 武器的歌曲欄位。為 Base ' + n + ' 或轉生後的 '
        + (SONG_JOB_ZH[who.trim()] || CLASS_ZH[who.trim()] || nameZh(who)) + ' 演奏。'],
    [/^(?:Refrão|副歌) [(（](?:Nv (\d+) da skill|Nv (\d+) 的技能|技能 Lv (\d+)|Nv (\d+))[)）][:：]\s*(.+)$/,
      (m, a, b, c, d, rest) => '副歌（技能 Lv ' + (a || b || c || d) + '）：'
        + (DICT[rest.replace(/[.。]$/, '')] || nameZh(rest.replace(/[.。]$/, ''))) + '。'],
    // 遺物出現/疊層（atlas.js Uma relíquia ${rar} apareceu: ${name}! / Relíquia Rara! …）
    [/^Uma relíquia (comum|rara|épica|lendária) (?:apareceu|出現了)[:：] (.+?)[!！]$/,
      (m, rar, item) => '出現了' + ({ comum: '普通', rara: '稀有', 'épica': '史詩', 'lendária': '傳說' }[rar])
        + '遺物：' + nameZh(item) + '！'],
    [/^(?:Relíquia|遺物) (Comum|Rara|Épica|Lendária|普通|稀有|史詩|傳說)[!！] (.+?) (\d+)\/(\d+)[:：] (.+?) \((\d+) s\)[.。]$/,
      (m, rar, item, a, b, desc, sec) => ({ Comum: '普通', Rara: '稀有', 'Épica': '史詩', 'Lendária': '傳說' }[rar] || rar)
        + '遺物！' + nameZh(item) + ' ' + a + '/' + b + '：'
        + (DICT[desc] || desc) + '（' + sec + ' 秒）。'],
    // 葉子恢復（main.js VIP ganha +N folha por dia. Voltam em H h M min…）
    [/^VIP (?:ganha )?\+(\d+) (?:folha por dia|片葉子／天)[.。]\s*(?:Voltam em|將於以下時間恢復：)\s*(\d+) h (\d+) min\s*[(（]?(?:meia-noite de Brasília|巴西利亞時間午夜)[)）]?[.。]$/,
      'VIP 每天多得 +$1 片葉子。將於 $2 小時 $3 分鐘後恢復（巴西利亞時間午夜）。'],
    [/^VIP: \+(\d+) folha por dia[.。] ?$/, 'VIP：每天多得 +$1 片葉子。'],
    // 擊敗流浪首領（atlas.js Você/A dupla derrotou o chefe errante ${name}!）
    [/^(?:Você|你) derrotou o (?:chefe|首領) errante (.+?)[!！]$/,
      (m, name) => '你擊敗了流浪首領 ' + nameZh(name) + '！'],
    [/^A dupla derrotou o chefe errante (.+?)[!！]$/,
      (m, name) => '雙人組擊敗了流浪首領 ' + nameZh(name) + '！'],
    // 效果生效中標籤（main.js ${raridade} · efeito ativo）
    [/^(?:(.+?) · )?(?:efeito ativo|efeito 啟用中)$/,
      (m, rar) => (rar ? nameZh(rar) + ' · ' : '') + '效果生效中'],
    // 儀式商店狀態值 kept（atlas.js offer.state；顯示標籤，已保留）
    [/^kept$/, '已保留'],
    // 關閉倒數（atlas.js · fecha em ${Hb(...)}；半翻譯 · H h M min 後關閉）
    [/^· (?:fecha em|closes in) (.+)$/, (m, dur) => '· ' + durZh(dur) + '後關閉'],
    [/^· (\d+) h (\d+) min 後關閉$/, '· $1 小時 $2 分鐘後關閉'],
    [/^· Nv (\d+)$/, '· Lv $1'],
    [/^(Base|Job) (\d+)$/, '$1 $2'],
    // 章節接受（atlas.js ♪ Capítulo aceito: ${title}. O Bardo Ícaro…）
    [/^♪ (?:Capítulo aceito|第 aceito 章)[:：]\s*(.+?)[.。] (?:O Bardo Ícaro vai com você nas Expedições|O 詩人伊卡洛斯 vai com 你 nas 遠征)[!！]$/,
      (m, title) => '♪ 已接受章節：' + nameZh(title) + '。詩人伊卡洛斯會陪你遠征！'],
    // 警告列（atlas.js onWarning: Chefe errante/MVP apareceu/Ritual/horda/Última horda）
    [/^⚠ (?:Chefe errante|流浪首領)[:：] (.+?)[!！] (?:Ele foge em|牠將於) (\d+) s ?⚠$/,
      (m, name, n) => '⚠ 流浪首領：' + nameZh(name) + '！牠將於 ' + n + ' 秒後逃跑 ⚠'],
    [/^⚠ (?:Herói Corrompido|腐化英雄)[:：] (.+?)[!！] (?:Ele foge em|牠將於) (\d+) s ?⚠$/,
      (m, name, n) => '⚠ 腐化英雄：' + nameZh(name) + '！牠將於 ' + n + ' 秒後逃跑 ⚠'],
    [/^⚠ MVP (.+?) (?:apareceu|出現了)[!！] ⚠$/,
      (m, name) => '⚠ MVP ' + nameZh(name) + ' 出現了！ ⚠'],
    [/^⚠ MVPs (.+?) e (.+?) apareceram[!！] ⚠$/,
      (m, a, b) => '⚠ MVP ' + nameZh(a) + ' 與 ' + nameZh(b) + ' 出現了！ ⚠'],
    [/^⚠ (?:O Ritual da Árvore (Rubra|Irmã)|O (緋紅之樹的儀式|姊妹之樹的儀式)) (?:começou|已開始)[!！] (?:Abata os monstros dentro do círculo|Abata os 怪物 dentro do círculo|擊倒圈內的怪物)[.。] ⚠$/,
      (m, tree, zh) => '⚠ ' + (zh || (tree === 'Irmã' ? '姊妹之樹的儀式' : '緋紅之樹的儀式'))
        + '開始了！擊倒圈內的怪物。 ⚠'],
    [/^⚠ (?:Ritual|儀式)[:：] horda (\d+) (?:de|共) (\d+)[!！] ⚠$/,
      '⚠ 儀式：第 $1 / $2 波！ ⚠'],
    [/^⚠ Última horda: o MVP (.+?) (?:veio ao Ritual|來到了儀式)[!！]\s*(?:Ele foge em|牠將於) (\d+) s[.。]? ⚠$/,
      (m, name, n) => '⚠ 最後一波：MVP ' + nameZh(name) + ' 來到儀式了！牠將於 ' + n + ' 秒後逃跑。 ⚠'],
    [/^⚠ Última horda: os MVPs (.+?) vieram ao Ritual[!！] Eles fogem em (\d+) s[.。]? ⚠$/,
      (m, names, n) => '⚠ 最後一波：MVP ' + names.split(' e ').map((x) => nameZh(x)).join(' 與 ')
        + ' 來到儀式了！牠們將於 ' + n + ' 秒後逃跑。 ⚠'],
    // 獎品進倉庫（charsheet.js ${prize} foi para o Armazém.，原文/半翻譯）
    [/^([^.。]{1,40}?) (?:foi para o Armazém|foi 到 倉庫)[.。]$/,
      (m, item) => nameZh(item) + ' 已送進倉庫。'],

    // ===== round51：道具/卡片組裝句（截圖漏翻類）=====
    // ===== round52：組裝句源頭覆蓋（巢狀/條件/標籤/公告）=====
    [/^Nv (\d+) · (.+)$/, (m, n, rest) => 'Lv ' + n + ' · ' + rest.split(' · ').map((x) => ELE_ZH[x.trim()] || RACE_ZH[x.trim()] || nameZh(x.trim())).join(' · ')],
    [/^Lv (\d+) · (.+)$/, (m, n, rest) => 'Lv ' + n + ' · ' + rest.split(' · ').map((x) => ELE_ZH[x.trim()] || RACE_ZH[x.trim()] || nameZh(x.trim())).join(' · ')],
    // 歌曲提示標籤行：職業 · 技能 · 機制（· Primeira Canção），42 首全覆蓋
    [/^(.+?) · (.+?) · (Onda|Vácuo|Nota marcada|Órbita|Eco|Fúria|Teleguiada|Corrente|Estilhaço|Área no chão|Divisão|Ricochete|Eco fantasma|Anel|Coral|Palco|Sentença|Juros|Rolagem|Crescendo|Vampiro)(?: · (?:Primeira Canção|First Song|第一首歌))?$/,
      (m, job, skill, mech) => (SONG_JOB_ZH[job.trim()] || CLASS_ZH[job.trim()] || nameZh(job.trim())) + ' · '
        + (SONG_SKILL_ZH[skill.trim()] || nameZh(skill.trim())) + ' · ' + SONG_MECH_ZH[mech]
        + (/Primeira Canção|First Song|第一首歌/.test(m) ? ' · 第一首歌' : '')],
    // round69：屬性說明組裝句（標籤+葡文說明，ponto 被子字串翻成「點」後整串對不到；正規化回葡文再查字典）
    [/^(Força|力量|Agilidade|敏捷|Vitalidade|體力|Inteligência|智力|Destreza|靈巧|Sorte|運氣|幸運)[:：] (?=.*\b(?:por|de)\b)(.+)$/,
      (m, label, desc) => {
        const pt = { '力量': 'Força', '敏捷': 'Agilidade', '體力': 'Vitalidade', '智力': 'Inteligência', '靈巧': 'Destreza', '運氣': 'Sorte', '幸運': 'Sorte' }[label] || label;
        const norm = desc.replace(/ por 點$/, ' por ponto').replace(/傷害 crítico/g, 'de dano crítico')
          .replace(/de 攻擊速度/g, 'de velocidade de ataque').replace(/de 移動/g, 'de movimento')
          .replace(/HP 上限/g, 'de HP máximo').replace(/de 魔法攻擊/g, 'de ATQM')
          .replace(/傷害 mágico/g, 'dano mágico').replace(/SP 上限/g, 'SP máximo');
        return DICT[pt + ': ' + norm] || DICT[m] || m;
      }],
    // 帳號句型：email 原樣保留，不進字典
    [/^(?:Conectado como|Logged in as) (\S+@\S+)$/, '以 $1 登入中'],
    [/^(?:My account|Minha conta) \((\S+@\S+)\)$/, '我的帳號 ($1)'],
    [/^Minha conta \((\S+@\S+)\)$/, '我的帳號 ($1)'],
    // round66：蛋掉落/稀有度/帶寵/站著不動組裝句（原文與半翻譯版）
    // round70：charsheet.js 葡文原版組裝句（O ovo (...) cai de: / Levando: / 稀有度標籤），
    // round66 只寫了英文版所以整類漏翻；半翻譯版（蛋名已中文、掉落自）一併命中
    [/^(?:The egg|O ovo) \((.+?)\) (?:drops from|cai de|從以下掉落): (.+)$/, (m, egg, mon) => '蛋（' + nameZh(egg) + '）掉落來源：' + mon.split(', ').map((x) => nameZh(x)).join('、')],
    [/^O ovo \((.+?)[)）](?:掉落自|掉落來源)[:：] ?(.+)$/, (m, egg, mon) => '蛋（' + nameZh(egg) + '）掉落來源：' + mon.split(', ').map((x) => nameZh(x)).join('、')],
    [/^(.+?) · (?:not found yet|找不到 yet)$/, (m, r) => nameZh(r) + ' · 尚未發現'],
    [/^(Comum|Raro|Épico|Common|Rare|Epic|普通|稀有|史詩) · (?:ainda não encontrado|ainda 找不到|Ovo ainda não encontrado)$/, (m, r) => nameZh(r) + ' · 尚未找到'],
    [/^(Comum|Raro|Épico|Common|Rare|Epic|普通|稀有|史詩) · (?:Nível|等級|Level|Lv) (\d+) · (?:da conta|da 帳號)$/, (m, r, n) => nameZh(r) + ' · 等級 ' + n + ' · 帳號寵物'],
    [/^(Comum|Raro|Épico|普通|稀有|史詩)[:：] (?:leva junto a partir do Base|Base) (\d+)(?: 起可以同行| 起可一同攜帶)?[.。]?$/, (m, r, n) => nameZh(r) + '：Base ' + n + ' 起可一同攜帶。'],
    [/^Pegue outro ovo dele \(ou choque um (?:no Armazém|在倉庫裡)\) (?:para subir|至 subir) 1 nível: \+([\d.,]+)% de poder por nível, até o nível (\d+)[.。]$/, '再取得一顆牠的蛋（或在倉庫孵化一顆）即可提升 1 級：每級威力 +$1%，最高至等級 $2。'],
    [/^Pegue outro ovo dele \(ou choque um (?:no Armazém|在倉庫裡)\) (?:para subir|至 subir) 1 nível, até o nível (\d+)[.。]$/, '再取得一顆牠的蛋（或在倉庫孵化一顆）即可提升 1 級，最高至等級 $1。'],
    [/^(?:mascote )?(?:Raro|稀有) ou (?:Épico|史詩) precisa da (?:Chocadeira|攜帶用孵蛋器) de Ragna (?:Points|點數) \(500 RP\) ?·$/, '稀有或史詩寵物需要 Ragna 點數攜帶用孵蛋器（500 RP）·'],
    [/^precisa (?:de|共) 1 (?:Chocadeira|攜帶用孵蛋器) \(500 Ragna (?:Points|點數)\) ou 1 (?:Chocadeira da Aventura|冒險攜帶用孵蛋器) \(500 (?:Pontos de Aventura|冒險點數)\) ?·$/, '需要 1 個攜帶用孵蛋器（500 Ragna 點數）或 1 個冒險攜帶用孵蛋器（500 冒險點數）·'],
    [/^(.+?) · equipado$/, (m, a) => nameZh(a) + ' · 已裝備'],
    [/^(?:Levando|Taking): (.+?)(?: · (?:Nv|Lv) (\d+))?$/, (m, a, n) => '攜帶中：' + nameZh(a) + (n ? ' · Lv ' + n : '')],
    [/^(?:帶上|拍攝)[:：](.+?) · Lv (\d+)$/, (m, a, n) => '攜帶中：' + nameZh(a) + ' · Lv ' + n],
    // round71：轉生條件組裝句（chars.js H0：Falta + 零件以 ' e ' 連接；源頭攔截先把
    // ui_en 框架翻成中文、零件仍葡文，整串對不到字典而半翻譯）原文/英文/半翻譯全覆蓋，
    // 字典句型即時命中，不用點第二次
    [/^(?:Falta|Still need to|還需要) ?(.+?)[.。]$/, (m, rest) => {
      const part = (p) => {
        p = p.trim();
        let mm = p.match(/^(?:virar a (\d)ª classe|become a (\d)(?:nd|st|rd|th) class|轉成二轉職業|成為二轉職業|轉為 (\d) 轉職業)$/);
        if (mm) return '轉成' + ({ '2': '二', '3': '三' }[mm[1] || mm[2] || mm[3]] || (mm[1] || mm[2] || mm[3])) + '轉職業';
        mm = p.match(/^(?:chegar ao Base|reach Base|達到 Base) (\d+)$/);
        if (mm) return '達到 Base ' + mm[1];
        mm = p.match(/^(?:chegar ao Job (\d+) da 2ª classe|reach 2nd class Job (\d+)|達到二轉 Job (\d+))$/);
        if (mm) return '二轉 Job 達到 ' + (mm[1] || mm[2] || mm[3]);
        return null;
      };
      const parts = rest.split(/ e | and |並/).map(part);
      return parts.length && parts.every(Boolean) ? '還需要' + parts.join('並') + '。' : m;
    }],
    // 轉生對話框粗體間的葡文連接詞片段（main.js 硬編 HTML，文字節點只剩 ' e '）
    [/^e$/, '與'],
    [/^Job (\d+) da 2ª classe$/, '二轉 Job $1'],
    [/^(?:da|na) 2ª classe$/, '二轉職業'],
    // 表單驗證組裝句（main.js：Preencha ${label.toLowerCase()}.，框架已中文化、標籤仍葡文）
    [/^(?:Preencha|Fill in|請填寫) ?(?:nome do personagem|nome do 角色|character name)[.。]$/, '請填寫角色名稱。'],
    // 蛋掉落半翻譯版（蛋名已中文）與掉落來源怪物名（Drops 是土波利，同形詞只在這語境翻）
    [/^蛋（(.+?)）掉落自[:：] ?(.+)$/, (m, egg, mon) => '蛋（' + nameZh(egg) + '）掉落來源：' + mon.split(', ').map((x) => nameZh(x)).join('、')],
    [/^掉落來源[:：] ?(.+)$/, (m, mon) => '掉落來源：' + mon.split(', ').map((x) => nameZh(x)).join('、')],
    [/^攜帶[:：](.+?) · Lv (\d+)$/, (m, a, n) => '攜帶中：' + nameZh(a) + ' · Lv ' + n],
    [/^Lv (\d+)：冷卻時間 −([\d.,]+)%$/, 'Lv $1：冷卻時間 -$2%'],
    [/^Lv (\d+)：能力傷害：([\d.,]+)%$/, 'Lv $1：能力傷害：$2%'],
    // 技能/被動/增益數值列（round75 全查）：來源有三——charsheet ix() 增益
    // （Escudo `% da vida`、fl() 秒數小數逗號、SP `+2,5`）、atlas statValue/
    // skillStats（cs() 英文小數點、`cél.` 格數、`N inimigos`、帶正負號秒數）、
    // atlas EM() 被動（Vo/Ga 小數逗號、`標籤 (total)`、`+7,5% (3 × 2,5%)`）、
    // BF() 溢出浮動字（`+1,5% dano`）、藥水/食物 lines。整列命中，
    // da vida→HP、cél.→格（非細胞）、小數逗號→小數點、s→秒，
    // 半翻譯版（→ 25% HP、標籤已中文）一併覆蓋。
    [/^(\d+)% (?:da vida|HP|生命值?)(?: → (\d+)% (?:da vida|HP|生命值?))?$/, (m, a, b) => a + '% HP' + (b ? ' → ' + b + '% HP' : '')],
    [/^([+-]?[\d]+(?:[.,]\d+)?) s(?: → ([+-]?[\d]+(?:[.,]\d+)?) s)?$/, (m, a, b) => a.replace(',', '.') + ' 秒' + (b ? ' → ' + b.replace(',', '.') + ' 秒' : '')],
    [/^([+-]?[\d]+(?:[.,]\d+)?) cél\.?(?: → ([+-]?[\d]+(?:[.,]\d+)?) cél\.?)?$/, (m, a, b) => a.replace(',', '.') + ' 格' + (b ? ' → ' + b.replace(',', '.') + ' 格' : '')],
    [/^([\d]+(?:[.,]\d+)?) → ([\d]+(?:[.,]\d+)?) cél\.?$/, (m, a, b) => a.replace(',', '.') + ' → ' + b.replace(',', '.') + ' 格'],
    [/^([+-]?\d+) inimigos?$/, '$1 個敵人'],
    // 被動總值列：+7,5% (3 × 2,5%) / +1 (2 × 0,5) / -15% (3 × 5%)
    [/^([+-]?[\d]+(?:[.,]\d+)?%?)(?: → ([+-]?[\d]+(?:[.,]\d+)?%?))? \((\d+) × ([\d]+(?:[.,]\d+)?%?)\)$/,
      (m, a, b, n, c) => a.replace(',', '.') + (b ? ' → ' + b.replace(',', '.') : '') + '（' + n + ' × ' + c.replace(',', '.') + '）'],
    // 被動/增益標籤組裝：Vida máxima (total) 等，標籤查字典後加（總計）
    [/^(.+?) \(total\)$/, (m, a) => (DICT[a] || /[\u4e00-\u9fff]/.test(a) ? nameZh(a) + '（總計）' : m)],
    // 溢出等級浮動字：+1,5% dano / chance de crítico / HP máximo 等
    [/^([+-][\d]+(?:[.,]\d+)?)% (dano|chance de crítico|vel\. de ataque|HP máximo|vel\. de movimento|傷害|爆擊機率|攻擊速度|HP 上限|移動速度)$/,
      (m, n, l) => n.replace(',', '.') + '% ' + ({ dano: '傷害', 'chance de crítico': '爆擊機率', 'vel. de ataque': '攻擊速度', 'HP máximo': 'HP 上限', 'vel. de movimento': '移動速度' }[l] || l)],
    // 藥水/食物數值列：60 SP em 20 s、+10% de cura das poções、Poção · 20 s
    [/^(\d+) SP em ([\d]+(?:[.,]\d+)?) s$/, (m, a, b) => b.replace(',', '.') + ' 秒內 ' + a + ' SP'],
    [/^([+-]?[\d]+(?:[.,]\d+)?)% de cura das poções$/, (m, n) => '藥水治療量 ' + (n.startsWith('+') || n.startsWith('-') ? n : '+' + n).replace(',', '.') + '%'],
    [/^(?:Poção|藥水) · ([\d]+(?:[.,]\d+)?) s$/, (m, n) => '藥水 · ' + n.replace(',', '.') + ' 秒'],
    // 天賦說明組裝（charsheet gl()/ml() 把 {v%}/{v} 換成小數逗號數值，
    // 框架已中文化）：中文句內小數逗號→小數點，千分位不動
    [/^(?=.*[\u4e00-\u9fff]).*\d+,\d{1,2}(?!\d).*。$/, (m) => m.replace(/(\d+),(\d{1,2})(?!\d)/g, '$1.$2')],
    [/^([+-]?\d+),(\d{1,2})(%?)(?: → ([+-]?\d+)(?:,(\d{1,2}))?(%?))?$/, (m, a, b, p, c, d, p2) => a + '.' + b + p + (c ? ' → ' + c + (d ? '.' + d : '') + p2 : '')],
    [/^([+-]?\d+)(%?)(?: → ([+-]?\d+),(\d{1,2})(%?))$/, (m, a, p, c, d, p2) => a + p + ' → ' + c + '.' + d + p2],
    [/^([+-]?\d+)。( \d+|\d+) (HP|SP)$/, (m, a, b, r) => a + '.' + b.trim() + ' ' + r],
    [/^每秒回復 \+(\d+)。(\d+) HP( · 道具等級 \d+)?$/, (m, a, b, rest) => '每秒回復 +' + a + '.' + b + ' HP' + (rest || '')],
    [/^(Comum|Raro|Épico|Common|Rare|Epic|普通|稀有|史詩) · (.+?) · Lv (\d+)$/, (m, r, t, n) => nameZh(r) + ' · ' + nameZh(t) + ' · Lv ' + n],
    [/^Lv (\d+): power damage: ([\d.,]+)%$/, 'Lv $1：力量傷害：$2%'],
    [/^Lv (\d+): −([\d.,]+)% (?:cooldown|冷卻)$/, 'Lv $1：冷卻時間 -$2%'],
    [/^(?:Parado demais|靜止 demais|站著不動太久) (\d+)\/(\d+): -([\d.,]+)% EXP (?:e|與) (?:drop|掉落)[.。] (?:Ande!|快移動！)$/, '站著不動太久 $1/$2：EXP 與掉落 -$3%。快移動！'],
    [/^(?:Esta carta vai em|This card goes in|Card slot): (.+)$/i, (m, s2) => '可裝備部位：' + slotListZh(s2)],
    [/^(?:Completes|Breaks) the set with (.+)$/, (m, a) => (m.startsWith('Completes') ? '與' + nameZh(a) + '組成套裝' : '與' + nameZh(a) + '的套裝被拆散')],
    // 玩家獲得公告（無地點版；有 em/in 地點的由下方公告句型處理，避免先被這條吞掉）
    [/^(.+?) (?:obtained|ganhou|conseguiu|pegou|recebeu|obteve|conquistou|achou|encontrou|dropou|got|looted|received) ((?:(?! (?:em|in) ).)+)[!。]?$/, (m, who, item) => who + ' 獲得了' + announceItemZh(item) + '！'],
    [/^(?:weapon|armor|shield|garment|shoes|headgear) refine (\d+) or more$/i, (m, n) => '該裝備精煉值 +' + n + ' 以上'],
    [/^(.+?) refine (\d+) or more$/i, (m, a, n) => nameZh(a) + '精煉值 +' + n + ' 以上'],
    [/^(?:refino da arma|refino da armadura) (\d+) ou mais$/i, '該裝備精煉值 +$1 以上'],
    [/^inactive: the piece is ([+-]\d+)$/i, '未啟用：該裝備為 $1'],
    [/^inactive: (.+)$/i, (m, a) => '未啟用：' + effectZh(a)],
    [/^Lv (\d+): (.+)$/, (m, n, rest) => 'Lv ' + n + '：' + effectZh(rest)],
    [/^(?:Refinement|Refine) (\d+) or more: (.+)$/, (m, n, rest) => '精煉值 +' + n + ' 以上時：' + effectZh(rest)],
    [/^Base level (\d+) or more: (.+)$/, (m, n, rest) => 'Base 等級 ' + n + ' 以上時：' + effectZh(rest)],
    [/^(STR|AGI|VIT|INT|DEX|LUK) (\d+) or more: (.+)$/, (m, st, n, rest) => '基礎 ' + st + ' 達 ' + n + ' 以上時：' + effectZh(rest)],
    [/^Class other than (.+?): (.+)$/, (m, cls, rest) => '職業非' + classListZh(cls) + '時：' + effectZh(rest)],
    [/^(?:weapon|armor) up to (\d+): (.+)$/i, (m, n, rest) => '該裝備精煉值至 +' + n + ' 時：' + effectZh(rest)],
    [/^not \(Class (.+?)\): (.+)$/, (m, cls, rest) => '職業非' + classListZh(cls) + '時：' + effectZh(rest)],
    [/^([+-][\d.,]+)% critical chance against (.+)$/, (m, n, t) => '對' + targetZh(t) + '的爆擊機率 ' + n + '%'],
    [/^(?:weapon|armor|shield|garment|shoes|headgear) refine up to (\d+)$/i, '該裝備精煉值至 +$1'],
    [/^the (?:weapon|armor|shield|garment|shoes|headgear) refine is \+?(\d+)$/i, '該裝備精煉值為 +$1'],
    [/^your (?:weapon|armor|shield|garment|shoes|headgear) refine is \+?(\d+)$/i, '你的該裝備精煉值為 +$1'],
    [/^Você ganhou ([\d.,]+)× (.+)! Está no Armazém\.$/, (m, n, a) => '你獲得了 ' + n + '× ' + nameZh(a) + '！已放入倉庫。'],
    [/^Este mês: ([\d.,]+) de ([\d.,]+)$/, '本月：$1 / $2'],
    [/^Pack resgatado! VIP até (.+)\. Boa live!$/, '禮包已領取！VIP 至 $1。祝直播順利！'],
    [/^Resgatado\. O próximo libera em (.+?), se você fizer (.+?) h de live até lá\.$/, '已領取。下一個將於 $1 解鎖，前提是你在此之前直播 $2 小時。'],
    [/^Para resgatar de novo: ([\d.,]+) h com o Live ON nos últimos ([\d.,]+) dias\.$/, '再次領取條件：最近 $2 天內開直播滿 $1 小時。'],
    // 掉落來源後綴（main.js 硬編葡文，怪物名已中文化後整串對不到）
    [/^(.+?) · (?:só com as 5 barras em 300%|only with all 5 bars at 300%)$/,
      (m, a) => nameZh(a) + ' · 僅當 5 項難度全調至 300% 時才會掉落'],
    [/^(.+?) · (?:prêmio de MVP|MVP reward|獎勵 de MVP|MVP獎勵|MVP 獎勵)$/,
      (m, a) => nameZh(a) + ' · MVP 獎勵掉落'],
    [/^· (?:só com as 5 barras em 300%|only with all 5 bars at 300%)$/, '· 僅當 5 項難度全調至 300% 時才會掉落'],
    [/^· (?:prêmio de MVP|MVP reward)$/, '· MVP 獎勵掉落'],
    [/^(?:Chance por abate, com o loot em 100%\.|Chance per kill, with loot at 100%\.)$/,
      '每次擊殺的掉落機率（戰利品倍率 100% 時）。'],
    // 屬性武器/防具（en 範本填屬性、半翻譯版）
    [/^(.+?) element weapon \(applies to physical hits with no element of their own\)$/,
      (m, e) => (ELE_ZH[e.trim()] || nameZh(e)) + '屬性武器：本身無屬性的物理攻擊改以' + (ELE_ZH[e.trim()] || nameZh(e)) + '屬性命中'],
    [/^(.+?) element 武器 \(applies to 物理 hits 帶 no element of 他們自己的\)$/,
      (m, e) => (ELE_ZH[e.trim()] || nameZh(e)) + '屬性武器：本身無屬性的物理攻擊改以' + (ELE_ZH[e.trim()] || nameZh(e)) + '屬性命中'],
    [/^Arma do elemento (.+?) \(vale nos golpes físicos sem elemento próprio\)$/,
      (m, e) => (ELE_ZH[e.trim()] || nameZh(e)) + '屬性武器：本身無屬性的物理攻擊改以' + (ELE_ZH[e.trim()] || nameZh(e)) + '屬性命中'],
    [/^(.+?) element armor \(changes contact damage according to the monster's element\)$/,
      (m, e) => (ELE_ZH[e.trim()] || nameZh(e)) + '屬性防具：承受傷害依怪物屬性對' + (ELE_ZH[e.trim()] || nameZh(e)) + '屬性的相剋關係計算'],
    [/^Armadura do elemento (.+?) \(muda o dano de contato conforme o elemento do monstro\)$/,
      (m, e) => (ELE_ZH[e.trim()] || nameZh(e)) + '屬性防具：承受傷害依怪物屬性對' + (ELE_ZH[e.trim()] || nameZh(e)) + '屬性的相剋關係計算'],
    // 承受傷害（POE 寫法：承受來自 X 的傷害）
    [/^([+-][\d.,]+)% (?:contact damage|接觸傷害|承受傷害) from (.+)$/,
      (m, n, t) => '承受來自' + targetZh(t) + '的傷害 ' + n + '%'],
    [/^(?:承受)?來自(.+?)的(?:接觸傷害|傷害) ([+-][\d.,]+)%$/,
      (m, t, n) => '承受來自' + targetZh(t) + '的傷害 ' + n + '%'],
    [/^([+-][\d.,]+)% de dano de contato de (.+)$/,
      (m, n, t) => '承受來自' + targetZh(t) + '的傷害 ' + n + '%'],
    // 對目標傷害/爆擊/經驗/擊殺回復
    [/^([+-][\d.,]+)% damage against (.+)$/, (m, n, t) => '對' + targetZh(t) + '造成的傷害 ' + n + '%'],
    [/^([+-][\d.,]+)% critical chance against (.+)$/, (m, n, t) => '對' + targetZh(t) + '的爆擊機率 ' + n + '%'],
    [/^([+-][\d.,]+)% EXP from (.+) during the run$/, (m, n, t) => '本局擊殺' + targetZh(t) + '獲得的 EXP ' + n + '%'],
    [/^([+-][\d.,]+) (HP|SP) per kill of (.+)$/, (m, n, r, t) => '每次擊殺' + targetZh(t) + '回復 ' + n + ' ' + r],
    [/^([+-][\d.,]+) (HP|SP) per kill$/, (m, n, r) => '每次擊殺回復 ' + n + ' ' + r],
    [/^([+-][\d.,]+) SP per physical hit on (.+)$/, (m, n, t) => '每次物理攻擊命中' + targetZh(t) + '回復 ' + n + ' SP'],
    [/^([+-][\d.,]+) SP per physical hit$/, (m, n) => '每次物理攻擊命中回復 ' + n + ' SP'],
    [/^([+-][\d.,]+) SP 每次擊殺 of (.+?) race 怪物$/, (m, n, t) => '每次擊殺' + targetZh(t + ' race monsters') + '回復 ' + n + ' SP'],
    // 無視防禦
    [/^Ignores ([\d.,]+)% of the (DEF|MDEF) of (.+?): more (physical|magic) damage according to the monster's (DEF|MDEF)$/,
      (m, n, d, t, kind) => '無視' + targetZh(t) + ' ' + n + '% 的 ' + d + '：目標 ' + d + ' 越高，造成的' + (kind === 'physical' ? '物理' : '魔法') + '傷害越高'],
    [/^Ignores the (DEF|MDEF) of (.+?): \+1% (physical|magic) damage per point of the monster's (DEF|MDEF)$/,
      (m, d, t, kind) => '無視' + targetZh(t) + '的 ' + d + '：目標每有 1 點 ' + d + '，造成的' + (kind === 'physical' ? '物理' : '魔法') + '傷害 +1%'],
    [/^Ignores \(([\d.,]+) \+ (?:refine|精煉)\)% (?:of the|的) (DEF|MDEF) (?:of|of) (.+?): more (?:magic|魔法) (?:damage|傷害) according (?:to|到) monster's (DEF|MDEF)$/,
      (m, n, d, t) => '無視' + targetZh(t) + ' (' + n + ' + 精煉值)% 的 ' + d + '：目標 ' + d + ' 越高，造成的魔法傷害越高'],
    // 觸發施放（普通攻擊/被怪物碰到而受傷）
    [/^([\d.,]+)% chance to cast (.+?) Lv\. (\d+) (?:on basic attacks|on 基本 attacks) \((.+)\)$/,
      (m, n, sk, lv, fx) => '普通攻擊命中時有 ' + n + '% 機率施放 ' + nameZh(sk) + ' Lv. ' + lv + '（' + effectZh(fx) + '）'],
    [/^([\d.,]+)% chance to cast (.+?) Lv\. (\d+) when taking (?:contact damage|接觸傷害|承受傷害) \((.+)\)$/,
      (m, n, sk, lv, fx) => '被怪物碰到而受傷時有 ' + n + '% 機率施放 ' + nameZh(sk) + ' Lv. ' + lv + '（' + effectZh(fx) + '）'],
    [/^([\d.,]+)% chance to activate for ([\d.,]+) s when dealing (magic|physical) damage: (.+)$/,
      (m, n, sec, kind, rest) => '造成' + (kind === 'magic' ? '魔法' : '物理') + '傷害時有 ' + n + '% 機率觸發，持續 ' + sec + ' 秒：' + effectZh(rest)],
    [/^([\d.,]+)% chance to activate for ([\d.,]+) s when dealing (?:魔法|物理) 傷害: (.+)$/,
      (m, n, sec, rest) => '造成傷害時有 ' + n + '% 機率觸發，持續 ' + sec + ' 秒：' + effectZh(rest)],
    // 套裝
    [/^Set (?:with|of) (.+?): (.+)$/,
      (m, items, rest) => '與' + items.split(/\s*,\s*|\s+and\s+/).map((x) => nameZh(x)).join('、') + '同時裝備時：' + effectZh(rest)],
    [/^Set 帶 (.+?): (.+)$/,
      (m, items, rest) => '與' + items.split(/\s*,\s*|\s+and\s+/).map((x) => nameZh(x)).join('、') + '同時裝備時：' + effectZh(rest)],
    // 條件前綴（精煉/屬性/職業門檻）+ 效果
    [/^(?:Refine|精煉) \+(\d+) or more: (.+)$/, (m, n, rest) => '精煉值 +' + n + ' 以上時：' + effectZh(rest)],
    [/^(?:Refine|精煉) up to \+(\d+): (.+)$/, (m, n, rest) => '精煉值至 +' + n + ' 時：' + effectZh(rest)],
    [/^精煉至 \+(\d+): (.+)$/, (m, n, rest) => '精煉值至 +' + n + ' 時：' + effectZh(rest)],
    [/^Base (STR|AGI|VIT|INT|DEX|LUK) (\d+) or more: (.+)$/,
      (m, st, n, rest) => '基礎 ' + st + ' 達 ' + n + ' 以上時：' + effectZh(rest)],
    [/^(?:Class|職業) (.+?): (.+)$/,
      (m, cls, rest) => '職業為' + classListZh(cls) + '時：' + effectZh(rest)],
    // 部位/類型
    [/^(?:Fits in|可放入): (.+)$/, (m, s) => '可裝備部位：' + slotListZh(s)],
    [/^(?:Type|類型): (.+)$/, (m, s) => '武器類型：' + nameZh(s)],
    // 精煉/等級公式
    [/^([+-])\((\d+) \+ (?:refine|精煉) ÷ ([\d.,]+)\) (STR|AGI|VIT|INT|DEX|LUK|HP|SP)$/,
      (m, sign, a, b, st) => st + ' ' + sign + '(' + a + ' + 精煉值 ÷ ' + b + ')'],
    [/^([+-])\((\d+) \+ (?:refine|精煉) × ([\d.,]+)\) (HP|SP)$/,
      (m, sign, a, b, st) => st + ' ' + sign + '(' + a + ' + 精煉值 × ' + b + ')'],
    [/^\((?:refine|精煉) × ([\d.,]+) ÷ ([\d.,]+)\)% healing$/,
      (m, a, b) => '治療量 +(精煉值 × ' + a + ' ÷ ' + b + ')%'],
    [/^\((?:job level|Job 等級) ÷ ([\d.,]+)\) (ATK|Hit|Critical|暴擊)$/,
      (m, b, st) => ({ ATK: 'ATK', Hit: '命中', Critical: '爆擊', '暴擊': '爆擊' }[st]) + ' +(Job 等級 ÷ ' + b + ')'],
    [/^-\((?:base|基礎) (STR|AGI|VIT|INT|DEX|LUK)\) (STR|AGI|VIT|INT|DEX|LUK)$/,
      (m, a, b) => b + ' -(基礎 ' + a + ')'],
    // 葡文複數後綴佔位符（Folha{1} 的 {1}='s' 等）：實例化後數字範本對不到，句型捕捉
    [/^\+([\d.,]+) Folhas? de Yggdrasil hoje$/, '今天 +$1 天地樹葉子'],
    [/^Hoje você ganhou \+([\d.,]+) Folhas? de Yggdrasil\.$/, '今天你獲得了 +$1 片天地樹葉子。'],
    [/^Baú Corrompido: ([\d.,]+) prêmios?!$/, '腐化寶箱：$1 個獎勵！'],
    [/^Relíquia (.+?): ([\d.,]+) stacks? a partida toda$/, (m, a, b) => nameZh(a) + ' 遺物：整局 ' + b + ' 層'],
    [/^([\d.,]+) Núcleos? Pulsantes? curou o dragão!$/, '$1 個脈動核心治癒了巨龍！'],
    [/^([\d.,]+) aventureiros?$/, '$1 位冒險者'],
    [/^([\d.,]+) negociáve(?:l|is)$/, '$1 可交易'],
    [/^([\d.,]+) pontos?$/, '$1 點'],
    [/^([\d.,]+) prêmios? entregues?$/, '$1 個獎勵已送達'],
    [/^([\d.,]+) vinculad[oa]s?$/, '$1 綁定'],
    [/^(.+?): ([\d.,]+) no total · ([\d.,]+) negociáve(?:l|is) · ([\d.,]+) vinculad[oa]s?$/,
      (m, a, b, c, e) => nameZh(a) + '：總共 ' + b + ' · ' + c + ' 可交易 · ' + e + ' 綁定'],
    [/^· ([\d.,]+) negociáve(?:l|is)$/, '· $1 可交易'],
    [/^\. Falta(?:m)?: (.+)$/, (m, a) => '。缺少：' + nameZh(a)],
    [/^guardad[oa]s?\.$/, '已保留。'],
    [/^(\d+) online$/, '$1 人在線'],
    [/^Channel (\d+) · (\d+) players online/, '頻道 $1 · $2 人在線'],
    [/^Connected to Prontera channel (\d+)\.$/, '已連接到普隆德拉頻道 $1。'],
    [/^Welcome to Prontera, (.+)!$/, '歡迎來到普隆德拉，$1！'],
    [/^Mini-boss at (.+)$/, (m, place) => '小 BOSS 於 ' + nameZh(place) + ' 出現'],
    [/^Time (.+)$/, (m, when) => '時間 ' + durZh(when)],
    [/^Run level (\d+)$/, '本局等級 $1'],
    [/^Monsters (\d+)$/, '怪物 $1'],
    [/^Bosses (\d+)$/, 'BOSS $1'],
    [/^Class (.+)$/, (m, cls) => '職業 ' + nameZh(cls)],
    [/^Stage items \((\d+)\)$/, '關卡道具（$1）'],
    [/^Lv (\d+)$/, 'Lv $1'],
    // 短動態數字（範本比對有長度門檻，短字串走句型）
    [/^([\d.,]+) mil$/, '$1 百萬'],
    [/^max (\d+)$/, '最高 $1'],
    [/^Showing (\d+) of (\d+)$/, '顯示 $2 項中的 $1 項'],
    [/^(?:Fortalecer|強化) · Nv (\d+)$/, '強化 · Lv $1'],
    [/^(?:Passiva|被動) · Nv (\d+)$/, '被動 · Lv $1'],
    [/^(?:Área ao redor|周圍區域) · Nv (\d+)$/, '周圍區域 · Lv $1'],
    [/^(?:Starting|開始) (\d+) · \+(\d+) de comidas$/, '開始 $1 · +$2 份料理'],
    [/^⟳ troca em (\d+) (?:days|dias|天)$/, '⟳ $1 天後更換'],
    [/^🔒 (?:Level|等級) (\d+) or (?:reborn|轉生)$/, '🔒 等級 $1 或轉生'],
    [/^\+([\d,]+) EXP$/, '+$1 EXP'],
    [/^([\d,]+) · (\d+) DPS$/, '$1 · $2 DPS'],
    [/^(\d+) HP$/, '$1 HP'],
    [/^A (?:comum|普通) (?:relic|聖物|遺物) appeared: (.+)!$/, (m, item) => '普通遺物出現了：' + (DICT[item] || item) + '！'],
    [/^Ver o perfil de (.+)$/, '查看 $1 的個人檔案'],
    [/^View (.+)'s profile$/, '查看 $1 的個人檔案'],
    [/^Chegou ao 99 em (.+)$/, '在 $1 達到 99 級'],
    [/^nível do item (\d+)$/, '道具等級 $1'],
    [/^item level (\d+)$/i, '道具等級 $1'],
    [/^Canal (\d+) · (\d+) jogador(?:es)? online/, '頻道 $1 · $2 人在線'],
    [/^頻道 (\d+) · (\d+) jogador(?:es)? 線上/, '頻道 $1 · $2 人在線'],
    [/^Você tem (\d+)$/, '你擁有 $1'],
    [/^Você tem (\d+) · cai a partir do nível (\d+) \(fase (\d+)\+\)$/, '你擁有 $1 · 自等級 $2 起掉落（關卡 $3+）'],
    [/^你 tem (\d+)$/, '你擁有 $1'],
    [/^你 tem (\d+) · cai a partir do nível (\d+) \(fase (\d+)\+\)$/, '你擁有 $1 · 自等級 $2 起掉落（關卡 $3+）'],
    [/^(?:Você|你) foi para o canal (\d+)\.$/, '你已前往頻道 $1。'],
    [/^entre na sala [^0-9]*(\d.*)$/, '加入房間 · $1'],
    // 動態數字長說明：整句 key 會因等級數字不同對不到，改句型捕捉
    [/^Once a day per character, from level (\d+)\. There are 4 acts \(Fire, Ice, Wind and Earth\): the horde comes in through the gates, the judges on the towers cast spells on the floor and each act's champion steps into the arena\. At the end, Fenrir leaps from the royal box\. Run from the red floor: it fills up and strikes\. You need base level (\d+) \(you're at (\d+)\)\.$/,
      '每名角色每天一次，$1 級起。共有 4 幕（火、冰、風、地）：怪潮從大門湧入，塔上的裁判在地板上施放法術，每一幕的冠軍會走進競技場。最後，潘利爾從皇家包廂躍出。快離開紅色地板：它會蓄滿並發動攻擊。你需要 Base 等級 $2（你目前是 $3）。'],
    [/^Once a day per 角色, from 等級 (\d+)\. 有 4 幕 \(火、冰, 風 and 地\): 該 horde comes in through the 大門[,，] (?:the )?裁判 在塔上施放 地板上的法術 and 每個 act's champion steps into the arena\. 在 end, 潘利爾從皇家包廂躍出\. Run 來自 red floor: it fills up and strikes\. 你需要 基礎等級 (\d+) \(you're at (\d+)\)\.$/,
      '每名角色每天一次，$1 級起。共有 4 幕（火、冰、風、地）：怪潮從大門湧入，塔上的裁判在地板上施放法術，每一幕的冠軍會走進競技場。最後，潘利爾從皇家包廂躍出。快離開紅色地板：它會蓄滿並發動攻擊。你需要 Base 等級 $2（你目前是 $3）。'],
    [/^Uma vez por dia em cada personagem, a partir do nível (\d+)\. São 4 atos \(Fogo, Gelo, Vento e Terra\): a horda entra pelas portas, os juízes das torres lançam feitiços no chão e o campeão de cada ato desce na arena\. No fim, a Fenrir salta do camarote\. Fuja do chão vermelho: ele enche e cai\.(?: Você precisa do nível de base (\d+) \(está no (\d+)\)\.)?$/,
      '每個角色每天一次，Base 等級 $1 起。共有 4 幕（火、冰、風與地）：怪物群從門口湧入，塔上的裁判在地面施放法術，每幕的冠軍會降臨競技場。最後，潘利爾會從貴賓席躍下。躲開紅色地面：它會填滿後落下。'],
    [/^Once a day per character, from level (\d+)\. At the bottom of the Nest waits the Skeletal Detardeurus, which can drop one of the 6 unique weapons\. You need base level (\d+) \(you're at (\d+)\)\.$/,
      '每名角色每日一次，$1 級起。巢穴深處等著骷髏迪塔勒，可以掉落 6 把獨特武器之一。你需要 Base 等級 $2（你目前 $3 級）。'],
    [/^You need base level (\d+) \(you're at (\d+)\)\.?$/, '你需要 Base 等級 $1（你目前是 $2）。'],
    [/^Você precisa do nível de base (\d+) \(está no (\d+)\)\.?$/, '你需要 Base 等級 $1（你目前是 $2）。'],
    [/^Base level (\d+) or higher \(you: (\d+)\)$/, 'Base 等級 $1 以上（你目前：$2）'],
    [/^(\d+) jogadores têm$/, '$1 位玩家擁有'],
    [/^1 jogador tem$/, '1 位玩家擁有'],
    [/^(?:Pass|通行證) Lv\. (\d+) · (\d+) levels? to go ?·?$/, '通行證 Lv. $1 · 還差 $2 級 ·'],
    [/^(?:Pass|通行證) Lv\. (\d+) · Reached · requires an (?:active pass|啟用中 通行證)$/, '通行證 Lv. $1 · 已達成 · 需要啟用中的通行證'],
    [/^Every 5 days another 5 looks from the list of (\d+) come in$/, '每 5 天再從 $1 款外觀清單中輪入 5 款'],
    [/^· closes in (\d+) h (\d+) min$/, '· 還剩 $1 小時 $2 分鐘結束'],
    [/^· closes in (\d+) min$/, '· 還剩 $1 分鐘結束'],
    [/^of (\d+) medals$/, '共 $1 枚獎牌'],
    [/^(Swordman|Mage|Archer|Acolyte|Merchant|Thief|Knight|Crusader|Wizard|Sage|Hunter|Bard|Dancer|Priest|Monk|Blacksmith|Alchemist|Assassin|Rogue|Super Novice|Ninja|Gunslinger|Taekwon|Occultist|Necromancer) · Base (\d+) · Job (\d+)$/,
      (m, cls, b, j) => ({ Swordman: '劍士', Swordsman: '劍士', Mage: '法師', Archer: '弓箭手', Acolyte: '服事', Merchant: '商人', Thief: '盜賊', Knight: '騎士', Crusader: '十字軍', Wizard: '巫師', Sage: '賢者', Hunter: '獵人', Bard: '吟遊詩人', Dancer: '舞孃', Priest: '祭司', Monk: '武僧', Blacksmith: '鐵匠', Alchemist: '煉金術師', Assassin: '刺客', Rogue: '流氓', 'Super Novice': '超級初心者', Ninja: '忍者', Gunslinger: '槍手', Taekwon: '跆拳道', Occultist: '秘術師', Necromancer: '死靈法師' }[cls] || cls) + ' · Base ' + b + ' · Job ' + j],
    [/^\[Evento\] ⚡ Double XP ativo até as (\d+:\d+) \(faltam (\d+) min\)! Entre numa sala de voz do Discord e ganhe EXP em dobro\.$/,
      (m,t,n)=>'[活動] ⚡ 雙倍 EXP 進行中，到台灣時間 '+dxpTaiwanTime(t)+' 為止（還剩 '+n+' 分鐘）！加入 Discord 語音房間，獲得雙倍 EXP。'],
    [/^\[Evento\] ⚡ 雙倍 EXP ativo até as (\d+:\d+) \(faltam (\d+) min\)! Entre numa sala de voz do Discord e ganhe EXP em dobro\.$/,
      (m,t,n)=>'[活動] ⚡ 雙倍 EXP 進行中，到台灣時間 '+dxpTaiwanTime(t)+' 為止（還剩 '+n+' 分鐘）！加入 Discord 語音房間，獲得雙倍 EXP。'],
    [/^⚡ (?:Double|雙倍) XP ativo até as (\d+:\d+) \(faltam (\d+) min\)! Entre numa sala de voz do Discord e ganhe EXP em dobro\.$/,
      (m,t,n)=>'⚡ 雙倍 EXP 進行中，到台灣時間 '+dxpTaiwanTime(t)+' 為止（還剩 '+n+' 分鐘）！加入 Discord 語音房間，獲得雙倍 EXP。'],
    [/^\[Evento\] 🎟 Grande Rifa: o sorteio é em (\d+) min! (\d+) bilhetes vendidos\. Fale com a Rifeira da Sorte em Prontera\.$/,
      '[活動] 🎟 大抽獎：$1 分鐘後開獎！已售出 $2 張票券。去普隆德拉找幸運抽獎小姐。'],
    [/^\[Evento\] 🎟 大抽獎: o sorteio é em (\d+) min! (\d+) bilhetes vendidos\. Fale com a Rifeira da 運氣 em 普隆德拉\.$/,
      '[活動] 🎟 大抽獎：$1 分鐘後開獎！已售出 $2 張票券。去普隆德拉找幸運抽獎小姐。'],
    [/^🎟 Grand Raffle: the draw is in (\d+) min! (\d+) tickets sold\. Talk to the Lucky Raffle Lady in Prontera\.$/,
      '🎟 大抽獎：$1 分鐘後開獎！已售出 $2 張票券。去普隆德拉找幸運抽獎小姐。'],
    [/^🎟 Grande Rifa: o sorteio é em (\d+) min! (\d+) bilhetes vendidos\. Fale com a Rifeira da Sorte em Prontera\.$/,
      '🎟 大抽獎：$1 分鐘後開獎！已售出 $2 張票券。去普隆德拉找幸運抽獎小姐。'],
    // 玩家獲得道具公告：名字保留（含中文名，前綴符號類別排除 CJK 避免吃掉名字），道具/地點做已知詞彙替換
    [/^(?:\[[^\]]+\]\s*)?(?:[^\w\sÀ-ÿ\u4e00-\u9fff]+\s*)?(.+?) (?:conseguiu|ganhou|pegou|recebeu|obteve|conquistou|achou|encontrou|dropou) (.+?) em (.+?)[!。]?$/, (m, who, item, place) =>
      who + ' 在' + announcePlaceZh(place) + '獲得了' + announceItemZh(item) + '！'],
    [/^(?:\[[^\]]+\]\s*)?(?:[^\w\sÀ-ÿ\u4e00-\u9fff]+\s*)?(.+?) (?:obtained|got|looted|received) (.+?) in (.+?)[!。]?$/, (m, who, item, place) =>
      who + ' 在' + announcePlaceZh(place) + '獲得了' + announceItemZh(item) + '！'],
    // 公告節點只剩後半（玩家名在另一個元素）：前導空格/無主詞版
    [/^\s*(?:conseguiu|ganhou|pegou|recebeu|obteve|conquistou|achou|encontrou|dropou) (.+?) em (.+?)[!。]?$/, (m, item, place) =>
      ' 在' + announcePlaceZh(place) + '獲得了' + announceItemZh(item) + '！'],
    // 公告片段只剩「道具 em 地點」（如 Carta Mímico em Esfinge）：道具與地點都查得到才翻
    [/^((?:Carta|Chapéu|Ovo|Espada|Faca|Adaga|Arco|Cajado|Machado|Lança|Armadura|Elmo|Escudo|Botas|Anel|Colar|Brinco|Manto|Túnica|Luva|Sapato|Vestido)\b.+?) em ([A-ZÀ-Þ].+?)[!。]?$/, (m, item, place) => {
      const iz = announceItemZh(item), pz = announcePlaceZh(place);
      return (!/[A-Za-zÀ-ÿ]{3,}/.test(iz) && !/[A-Za-zÀ-ÿ]{3,}/.test(pz)) ? '在' + pz + '獲得' + iz : m;
    }],
    [/^(.+?) conseguiu (.+) em (.+)!$/, (m, who, item, place) => {
      // 先查字典整名（多詞卡名/道具名，如 Carta Senhor dos Orcs=獸人酋長卡片，
      // bRO 葡文名對 twRO 同編號卡名，見 translation/round16），查不到才逐詞替換
      const fix = (s) => (DICT[s.trim()] || s)
        .replace(/^Carta (.+)$/, (mm, name) => DICT['Carta ' + name] || (DICT[name] ? DICT[name] + '卡片' : mm))
        .replace(/^Chapéu d[aeo] (.+)$/, (mm, name) => DICT['Chapéu de ' + name] || DICT['Chapéu da ' + name] || (DICT[name] ? DICT[name] + '帽子' : mm))
        .replace(/Vulcão Corrompido de Thor/g, '腐化托爾火山')
        .replace(/Campos Corrompidos de Niflheim/g, '腐化尼芙菲姆原野')
        .replace(/Campos de Niflheim/g, '尼芙菲姆原野')
        .replace(/Atlas do Cristal/g, '水晶地圖集')
        .replace(/地圖集 do Cristal/g, '水晶地圖集')
        .replace(/Torre sem Fim/g, '無限塔')
        .replace(/塔 sem Fim/g, '無限塔')
        .replace(/Ampulheta de Morroc/g, '夢羅克沙漏')
        .replace(/Floresta de Payon/g, '斐揚森林')
        .replace(/Templo de Odin/g, '奧丁神殿')
        .replace(/Abismo Corrompido/g, '腐化深淵')
        .replace(/Fogueira de São João/g, '聖約翰篝火')
        .replace(/Chapéu de Vanilmirth/g, '巴尼米爾特帽子')
        .replace(/Vanilmirth 帽子/g, '巴尼米爾特帽子')
        .replace(/Carta Drainliar/g, '紅蝙蝠卡片')
        .replace(/Drainliar 卡片/g, '紅蝙蝠卡片')
        .replace(/Carta Munak/g, '殭屍卡片')
        .replace(/Munak 卡片/g, '殭屍卡片')
        .replace(/Campos de Prontera/g, '普隆德拉原野')
        .replace(/Caverna de Payon/g, '斐揚洞窟')
        .replace(/Vulcão de Thor/g, '托爾火山')
        .replace(/Ombreira/g, '護肩甲')
        .replace(/Rosário/g, '幸運珠鏈')
        .replace(/Chapéu de (\S+)/g, '$1 帽子')
        .replace(/Carta Serial Killer/g, '嗜血怪人卡片')
        .replace(/Serial 卡片 Killer/g, '嗜血怪人卡片')
        .replace(/Guitarra Frenética/g, '狂熱吉他')
        .replace(/Chapéu da Flor do Luar/g, '月夜貓帽子')
        .replace(/Cavaleiros de Glast Heim/g, '克雷斯特漢姆騎士')
        .replace(/Carta Rabo-de-Verme/g, '森靈卡片')
        .replace(/Carta Ferus Verde/g, '綠貝勒斯卡片')
        .replace(/綠色 Ferus 卡片/g, '綠貝勒斯卡片')
        .replace(/Luvas de Orleans/g, '奧爾良手套')
        .replace(/Floresta do Pé Grande/g, '大腳熊森林')
        .replace(/Núcleo de Juperos/g, '朱佩羅斯核心')
        .replace(/Carta Poporing/g, '波波利卡片')
        .replace(/Broquel de Pedra/g, '石製圓盾')
        .replace(/Alma do Minotauro/g, '米洛斯之魂')
        .replace(/Carta (\S+) Verde/g, (mm, n) => DICT['Carta ' + n + ' Verde'] || ('綠色 ' + n + ' 卡片'))
        .replace(/Carta (\S+)/g, (mm, n) => DICT['Carta ' + n] || (DICT[n] ? DICT[n] + '卡片' : n + ' 卡片'))
        .replace(/\[Rara\]/g, '[稀有]')
        .replace(/\[Lendário\]/g, '[傳說級]');
      return who + ' 在' + fix(place) + '獲得了' + fix(item) + '！';
    }],
    [/^(\d+) of (\d+) tickets sold$/, '已售出 $1 / $2 張票券'],
    [/^(\d+) de (\d+) (?:tickets|bilhetes|boletos) vendidos?$/, '已售出 $1 / $2 張票券'],
    [/^(\d+) listings · (?:página|page) (\d+) (?:de|of) (\d+)$/, '$1 件上架商品 · 第 $2 / $3 頁'],
    [/^(\d+) streamers? now$/, '目前 $1 位實況主'],
    [/^(\d+) slots · ★ = (?:Saved|已保留)$/, '$1 個欄位 · ★ = 已保留'],
    [/^(\d+) (?:天|days?) VIP$/, '$1 天 VIP'],
    [/^([\d.,]+) Ragna Points$/, '$1 Ragna 點數'],
    [/^([\d.,]+) Ragna Points（僅限使用 Pix 付款）$/, '$1 Ragna 點數（僅限使用 Pix 付款）'],
    [/^(\d+) hits$/, '$1 次命中'],
    [/^(\d+) people (?:online|線上) in game now \(all (?:channels|頻道)\)$/, '目前遊戲內有 $1 人在線（所有頻道）'],
    [/^See (.+)'s 個人檔案$/, '查看 $1 的個人檔案'],
    [/^(?:Buy ticket|Buy 票券) \(([\d.,]+) z\)$/, '購買票券（$1 z）'],
    [/^Novas missões em (\d+) h (\d+) min$/, '新任務將於 $1 小時 $2 分鐘後刷新'],
    [/^My account \((.+)\)$/, '我的帳號（$1）'],
    [/^Base 經驗值: ([\d,]+) \/ ([\d,]+)$/, 'Base 經驗值：$1 / $2'],
    [/^通行證 Lv\. (\d+) · (\d+) levels? to go ?·?$/, '通行證 Lv. $1 · 還差 $2 級 ·'],
    // 難度畫面：戰利品倍率（動態倍率照原版位置呈現）
    [/^Loot ×([\d.,]+)$/, '戰利品 ×$1'],
    [/^Loot x([\d.,]+)$/, '戰利品 ×$1'],
    [/^([\d.,]+) Ragna Points \(only when paying by Pix\)$/, '$1 Ragna 點數（僅限使用 Pix 付款）'],
    [/^([\d.,]+) Ragna Points \(só pagando no Pix\)$/, '$1 Ragna 點數（僅限使用 Pix 付款）'],
    [/^(\d+) (?:levels|níveis) · ([\d.,]+) Ragna Points$/, '$1 等級 · $2 Ragna 點數'],
    [/^Max (HP|SP)$/, '$1 上限'],
    [/^NEW!$/, '新！'],
    [/^(\d+) h (\d+) min$/, '$1 小時 $2 分鐘'],
    [/^See (.+)'s profile$/, '查看 $1 的個人檔案'],
    [/^See (.+)$/, '查看 $1'],
    // 怪物屬性標籤 Lv N · 屬性 · 種族（葡文/半翻譯）
    [/^Lv (\d+) · (Veneno|Terra|Neutro|無屬性|Fogo|Água|Vento|毒|地|火|水|風) · (Planta|Inseto|Bruto|植物|昆蟲|野獸)$/,
      (m, n, el, race) => 'Lv ' + n + ' · ' +
        ({ Veneno: '毒', Terra: '地', Neutro: '無屬性', Fogo: '火', 'Água': '水', Vento: '風' }[el] || el) +
        ' · ' + ({ Planta: '植物', Inseto: '昆蟲', Bruto: '野獸' }[race] || race)],
    // 怪物屬性標籤 Lv N · 屬性 · 種族（英/葡/半翻譯全形）
    [/^Lv (\d+) · ([^·]+?) · ([^·]+)$/, (m, n, el, race) => {
      const EL = { Neutral: '無屬性', Water: '水', Earth: '地', Fire: '火', Wind: '風', Poison: '毒', Holy: '神聖', Shadow: '暗影', Ghost: '幽靈', Undead: '不死族',
        Neutro: '無屬性', 'Água': '水', Terra: '地', Fogo: '火', Vento: '風', Veneno: '毒', Sagrado: '神聖', Sombrio: '暗影', Fantasma: '幽靈', 'Morto-vivo': '不死族',
        '無': '無屬性', '水': '水', '地': '地', '火': '火', '風': '風', '毒': '毒', '神聖': '神聖', '黑暗': '暗影', '暗影': '暗影', '鬼': '幽靈', '幽靈': '幽靈', '生死存亡': '不死族', '死而復生': '不死族', '不死族': '不死族' };
      const RA = { Formless: '不定形', Undead: '不死族', Brute: '野獸', Plant: '植物', Insect: '昆蟲', Fish: '魚類', Demon: '惡魔', 'Demi-Human': '人形', Angel: '天使', Dragon: '龍族',
        Amorfo: '不定形', 'Morto-vivo': '不死族', Bruto: '野獸', Planta: '植物', Inseto: '昆蟲', Peixe: '魚類', 'Demônio': '惡魔', Humanoide: '人形', Anjo: '天使', 'Dragão': '龍族',
        '無形': '不定形', '不定形': '不定形', '生死存亡': '不死族', '野獸': '野獸', '植物': '植物', '昆蟲': '昆蟲', '魚類': '魚類', '惡魔': '惡魔', '人形': '人形', '天使': '天使', '龍族': '龍族' };
      const e = EL[el.trim()], r = RA[race.trim()];
      return (e && r) ? 'Lv ' + n + ' · ' + e + ' · ' + r : m;
    }],
    // 插槽標籤
    [/^(.+?) · (\d+(?:\/\d+)?) slots?$/, (m, head, n) => {
      const H = { Arma: '武器', Equipamento: '裝備', 'Comum · Arma': '普通 · 武器', '普通 · 武器': '普通 · 武器', '武器': '武器', '裝備': '裝備' };
      return (H[head] || head) + ' · ' + n + ' 個插槽';
    }],
    [/^Goes in: (.+)$/, (m, s) => '裝備部位：' + ({ Weapon: '武器', Armor: '防具', Shield: '盾牌', Garment: '披肩', Footgear: '鞋子', Accessory: '飾品' }[s] || s)],
    [/^Required (?:Level|等級): (\d+)$/, '需求等級：$1'],
    [/^解鎖 at Lv (\d+)$/, 'Lv $1 解鎖'],
    [/^查看 (.+)'s profile$/, '查看 $1 的個人檔案'],
    [/^查看 (.+) 的個人檔案$/, '查看 $1 的個人檔案'],
    [/^歡迎來到普隆德拉，(.+)！$/, '歡迎來到普隆德拉，$1！'],
    [/^(.+)擁有的$/, '$1擁有的'],
    [/^Go to page (\d+)$/, '前往第 $1 頁'],
    [/^([\d,]+) \/ ([\d,]+) EXP$/, '$1 / $2 EXP'],
    [/^Base EXP: ([\d,]+) \/ ([\d,]+)$/, 'Base 經驗值：$1 / $2'],
    [/^Today: (\d+) of (\d+) · (?:Deep|深): (\d+) of (\d+)$/, '今日：$1 / $2 · 深度：$3 / $4'],
    [/^(?:Orc Lord|獸人酋長) · prêmio de MVP$/, '獸人酋長 · MVP 獎勵'],
    [/^(?:Orc Lord|獸人酋長) · só com as (\d+) barras em (\d+)%$/, '獸人酋長 · 僅在 $1 條量表都達 $2% 時'],
    [/^\(未啟用: 你的 職業 is (.+)\)$/, '（未啟用：你的職業是 $1）'],
    [/^這 角色 is 等級 (\d+)\.$/, '這個角色是等級 $1。'],
    [/^(.+): (\d+) in 總計 · (\d+) 可交易 · (\d+) 綁定$/, '$1：總計 $2 · 可交易 $3 · 綁定 $4'],
    [/^you only have (\d+) tradable$/, '你只有 $1 個可交易的'],
    // 大抽獎結果公告（英/葡/半翻譯，名字保留）
    [/^\[(?:Evento|活動)\] 🎟 (?:Grande Rifa|Grand Raffle|大抽獎): 1º (.+), 2º (.+), 3º (.+)! (?:Parabéns|Congratulations|恭喜)! \((\d+) (?:bilhetes|tickets|票券)\)$/,
      '[活動] 🎟 大抽獎：1º $1、2º $2、3º $3！恭喜！（$4 張票券）'],
    [/^🎟 (?:Grande Rifa|Grand Raffle|大抽獎): 1º (.+), 2º (.+), 3º (.+)! (?:Parabéns|Congratulations|恭喜)! \((\d+) (?:bilhetes|tickets|票券)\)$/,
      '🎟 大抽獎：1º $1、2º $2、3º $3！恭喜！（$4 張票券）'],
    [/^🎟 大獎：1° (.+)、2° (.+)、3° (.+)！恭喜！ ?[（(](\d+)張門票[）)]$/,
      '🎟 大抽獎：1º $1、2º $2、3º $3！恭喜！（$4 張票券）'],
    // 玩家名字句型：名字原樣保留，只翻句型部分（玩家名字一律不翻譯）
    [/^Welcome, ([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?)!$/, '歡迎，$1！'],
    [/^Bem-vindo, ([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?)!$/, '歡迎，$1！'],
    [/^([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?) joined the party\.?$/, '$1 加入了隊伍'],
    [/^([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?) left the party\.?$/, '$1 離開了隊伍'],
    [/^([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?) entrou no grupo\.?$/, '$1 加入了隊伍'],
    [/^([A-Za-zÀ-ÿ~][A-Za-zÀ-ÿ0-9_£$.-]*(?: [A-ZÀ-Þ][a-zà-ÿ]+)?) saiu do grupo\.?$/, '$1 離開了隊伍'],
    // 高塔/記憶大師（截圖半翻譯類：片段+數字即時組裝，整句字典對不上）
    [/^(?:You have|You 擁有|Você tem|你有) (\d+) · cai a partir do nível (\d+) \(fase (\d+)\+\)$/, '你擁有 $1 · 自等級 $2 起掉落（關卡 $3+）'],
    [/^(?:You have|You 擁有|Você tem|你有) (\d+)$/, '你擁有 $1'],
    [/^(?:Floors|樓層) (\d+) (?:to|TO|到) (\d+)$/, '樓層 $1 到 $2'],
    [/^(\d+) floors · (?:Level|等級) ([IVX]+) rooms$/, '$1 個樓層 · 等級 $2 房間'],
    [/^(?:Level|等級) ([IVX]+) rooms: the chest (?:gives|給予) x([\d.,]+)$/, '等級 $1 房間：寶箱給予 x$2'],
    [/^(?:Floor|樓層) (\d+): (?:a )?(?:Memory Stone|記憶石) ([IVX]+), even if the chest is lost$/, '樓層 $1：記憶石 $2，就算寶箱遺失也給'],
    [/^Climbs: (\d+) · Wins: (\d+)$/, '攀登：$1 · 勝場：$2'],
    [/^(?:Needs a record of floor|需要 a 紀錄 of floor) (\d+) \(yours is (\d+)\)\.?$/, '需要樓層 $1 的紀錄（你的紀錄是 $2）。'],
    [/^I: The (?:first|第一) Zeny chest (?:of the run )?is (?:free|免費)$/, 'I：本局第一個 Zeny 寶箱免費'],
    [/^II: The (?:first|第一) chest is (?:free|免費)(?: and the others cost| 且其他花費少) (\d+)%(?: less)?$/, 'II：第一個寶箱免費，其他寶箱便宜 $1%'],
    [/^III: The (?:first|第一) chest is (?:free|免費)[,，] others cost (\d+)% less (?:and the floor has|且樓層有) (\d+) (?:extra chest|個額外寶箱)$/, 'III：第一個寶箱免費，其他寶箱便宜 $1%，且該樓層多 $2 個寶箱'],
    [/^(?:Record|紀錄) (\d+): (?:the )?(?:Memory Master|記憶大師) makes the (?:Level|等級) ([IVX]+) (?:stone|石頭)$/, '紀錄 $1：記憶大師會製作等級 $2 石頭'],
    [/^(?:Record|紀錄) (\d+): (?:and the|與) (?:Level|等級) ([IVX]+) one$/, '紀錄 $1：還有等級 $2 的那顆'],
    [/^Each climb starts on floor (\d+)\. Your record is carved on the tower board, in the courtyard\.$/, '每次攀登都從第 $1 層開始。你的紀錄會刻在塔庭院的塔之告示板上。'],
    [/^(?:NO|No) (?:RECORD|紀錄|record) (?:YET|yet)$/, '尚無紀錄'],
    [/^Not (?:cleared|已通關) yet\.?$/, '尚未通關。'],
    // 葡文/英文縮寫標籤（藥水卡片 +15% vel. 這類短片段）
    [/^([+-]?[\d.,]+%)\s*(?:vel\.?|spd\.?|speed|velocidade)$/i, '$1 速度'],
    [/^([+-]?[\d.,]+%)\s*vel\.? de ataque$/i, '$1 攻擊速度'],
    [/^([+-]?[\d.,]+%)\s*vel\.? de movimento$/i, '$1 移動速度'],
    [/^([+-]?[\d.,]+)\s*cél\.?$/i, '$1 格'],
    [/^([+-]?[\d.,]+%)\s*(?:dano|damage)$/i, '$1 傷害'],
    [/^(?:Nv|Lv)\.?\s*(\d+)$/i, 'Lv $1'],
    // 封存貢品果實（葡文整句，數字動態；Seal 是封存動詞，不是海豹寶寶）
    [/^(?:Seal|海豹寶寶) põe (\d+) de Tributo no fruto: ele volta travado em todo (?:Ritual|儀式) seu por (\d+), até você levar\.$/,
      '封存會把 $1 貢品放進果實：它會在你每次儀式中以鎖定狀態回來，需付 $2，直到你拿走它。'],
    // 封存確認句：範本 {0} 是道具名（非數字），數字範本對不到，改句型捕捉道具名；
    // 原文與半翻譯版（道具名/貢品/道具/已鎖定/儀式已先被換掉）都命中
    [/^Seal (.+?)\? You put (\d+) (?:Tribute|貢品) into it now (?:and|與) (?:the item|道具) comes back (?:locked|已鎖定)[,，]\s*(?:in red|以紅色)[,，]\s*(?:in every Ritual of yours|在 每個 儀式 of yours) for (\d+), until you take it\.$/,
      (m, item, a, b) => '要封存' + (DICT[item] || item) + '嗎？你現在投入 ' + a + ' 貢品，道具會在你的每次儀式中以紅色鎖定狀態回來，價格 ' + b + '，直到你拿走它。'],
    [/^Seal (.+?)\? You pay (\d+) (?:Tribute|貢品) now (?:and|與) (?:the item|道具) comes back (?:locked|已鎖定)[,，]\s*(?:in red|以紅色)[,，]\s*in your next (?:Ritual's shop|儀式's shop) for (\d+)\.$/,
      (m, item, a, b) => '要封存' + (DICT[item] || item) + '嗎？你現在付 ' + a + ' 貢品，道具會在你下一次儀式的商店中以紅色鎖定狀態回來，價格 ' + b + '。'],
    // 非數字佔位符句型（round42 預防修復）：範本 {n} 是道具/歌曲/禮包/職業/
    // 地點名或玩家名時，數字範本比對對不到、退回子字串會半翻譯，改句型捕捉。
    // 道具等名稱用 nameZh 查字典；玩家/公會/配裝/搜尋字等使用者自訂名原樣保留
    // （玩家名字一律不翻譯）；日期/時長用 durZh 只換單位。原文與半翻譯版都命中。
    [/^(?:Sell|販賣) (.+?) (?:to the NPC|到 NPC) for (.+?)\?\n(?:The zeny goes to the character\. The items are gone for good\.|Zeny 送到 the 角色。 物品 are gone for good\.|Zeny 會給角色。道具將永遠消失。)(.*)$/s,
      (m, item, price, extra) => '要以 ' + price + ' 把 ' + nameZh(item) + ' 賣給 NPC 嗎？\nZeny 會給角色。道具將永遠消失。' + extra],
    [/^Sell to NPC · (.+)$/, '賣給 NPC · $1'],
    [/^(?:Give|送給) (.+?)'s (?:Odin Statue|奧丁雕像) to (.+?)\? (?:The engraved name stays the same and it leaves your hideout\.|The engraved 名字 stays 相同 and it leaves 你的 hideout\.|刻著的名字不會改變，雕像會離開你的藏身處。)$/,
      '要把 $1 的奧丁雕像送給 $2 嗎？刻著的名字不會改變，雕像會離開你的藏身處。'],
    [/^(?:Trade|交易) ([\d.,]+) (?:Corruption Essences|腐化精華) (?:for|換) (.+?)\? (?:The weapon goes to this character\.|The 武器 前往 this 角色[。.]|武器會給這個角色。)$/,
      (m, n, item) => '要用 ' + n + ' 個腐化精華換 ' + nameZh(item) + ' 嗎？武器會給這個角色。'],
    [/^(?:Trade|交易) ([\d.,]+) (?:Ragna Points|Ragna 點數) (?:for the|換) (.+?)\? Warning: paying with RP you do NOT get the pack's ([\d.,]+) RP(.*)\. You only get the looks, the VIP, the seal and the rest\.$/,
      (m, n, pack, rp, extra) => '用 ' + n + ' Ragna 點數換 ' + nameZh(pack) + ' 嗎？警告：以 RP 支付不會獲得禮包的 ' + rp + ' RP' + extra + '。你只會獲得造型、VIP、印記與其餘內容。'],
    [/^(?:Trade|交易) ([\d.,]+) (?:Ragna Points|Ragna 點數) (?:for the|換) (.+?)\? (?:Bought with RP, the pack comes without the Ragna Points inside it, with everything else\.|以 RP 購買時，禮包不含其中的 Ragna 點數，其餘內容都有。)$/,
      (m, n, pack) => '用 ' + n + ' Ragna 點數換 ' + nameZh(pack) + ' 嗎？以 RP 購買時，禮包不含其中的 Ragna 點數，其餘內容都有。'],
    [/^Trade done with (.+?)! What you received is in Storage \(Market\)\.$/, '與 $1 交易完成！你收到的東西在倉庫（市場）裡。'],
    [/^(?:Trade with|交易 帶) ([^.\n?]{1,40})$/, '與 $1 交易'],
    [/^(?:Trade|交易) ([^.\n?]{1,48}?) (?:for|換) ([^.\n?]{1,48}?)\?$/,
      (m, a, b) => '用 ' + nameZh(a) + ' 換 ' + nameZh(b) + '？'],
    [/^(?:Remove|移除)\s*"(.+?)" from the showcase\? Whoever already took it keeps it\.$/,
      (m, item) => '要把「' + nameZh(item) + '」從展示區移除嗎？已經拿走的人會保留它。'],
    [/^(?:Remove|移除) (.+?) (?:from the group|來自 group)\?$/, '要把 $1 從隊伍移除嗎？'],
    [/^(?:Remove|移除) (.+?) (?:from the guild|來自 guild)\? Whoever leaves waits 24 hours to join another guild\.$/,
      '要把 $1 移出公會嗎？離開的人要等 24 小時才能加入別的公會。'],
    [/^(?:Remove|移除) (.+?) (?:from your friends list|from 你的 friends list)\?$/, '要把 $1 從你的好友名單移除嗎？'],
    [/^(?:Remove|移除) (.+?) from (.+?)\? The First Song comes out for free and goes back to your bag whole\.$/,
      (m, song, weapon) => '要從 ' + nameZh(weapon) + ' 移除 ' + nameZh(song) + ' 嗎？第一首歌可免費取出，完整回到你的背包。'],
    [/^(?:Remove|移除) (.+?) from (.+?)\? The Song goes back to your bag whole and can go into another weapon\. Uses 1 (.+?) or (.+?) \(the Crafted one first\), from the character or Storage\.$/,
      (m, song, weapon, a, b) => '要從 ' + nameZh(weapon) + ' 移除 ' + nameZh(song) + ' 嗎？歌曲完整回到你的背包，可以放進另一把武器。使用 1 個 ' + nameZh(a) + ' 或 ' + nameZh(b) + '（先用製作的那個），來自角色或倉庫。'],
    [/^(?:Remove|移除)\s*(.+?) · (?:you have|you 擁有|你有) (\d+) (?:oils?|瓶油)$/,
      (m, item, n) => '移除' + nameZh(item) + '・你有 ' + n + ' 瓶油'],
    [/^(?:Remove|移除) the ([^.\n?]{1,48})$/, (m, item) => '移除' + nameZh(item)],
    [/^Remove ([^.\n?]{1,48})$/, (m, item) => '移除' + nameZh(item)],
    [/^(?:Buy|購買) ([\d.,]+) Grand Raffle tickets? for ([\d.,]+) Bank zeny\?$/,
      '要用 $2 銀行 Zeny 買 $1 張大抽獎票嗎？'],
    [/^(?:Buy|購買) ([\d.,]+) tickets? \(([\d.,]+) z\)$/, '買 $1 張票（$2 z）'],
    [/^Bought: ([\d.,]+) tickets? \(([\d.,]+) z\)\. See "My raffles and tickets"\.$/,
      '已購買：$1 張票券（$2 z）。見「我的抽獎與票券」。'],
    [/^you have ([\d.,]+) tickets?$/, '你有 $1 張票券'],
    [/^(?:Buy|購買) ([^.\n?]{1,48}?) · ([\d.,]+) RP$/,
      (m, item, n) => '購買 ' + nameZh(item) + ' · ' + n + ' RP'],
    [/^(?:Buy|購買) · ([^.\n?]{1,48})$/, (m, item) => '購買 · ' + nameZh(item)],
    [/^Open the portal\? Taken from Storage: (.+?)\. You only have one life: if you fall, the Map is spent and the node stays open\.$/,
      (m, item) => '要開啟傳送門嗎？從倉庫取出：' + nameZh(item) + '。你只有一條命：如果倒下，地圖會消耗，節點保持開啟。'],
    [/^(?:Open the portal with|開啟 portal 帶) (.+?)\?$/,
      (m, item) => '用' + nameZh(item) + '開啟傳送門嗎？'],
    [/^(?:Take|拿取) ([\d.,]+) ([^.\n?]{1,48}?) and go back$/,
      (m, n, item) => '拿取 ' + n + ' ' + nameZh(item) + ' 並返回'],
    [/^(?:Take|拿取) ([^.\n?]{1,48}?) [×x]?([\d.,]+) and go back$/,
      (m, item, n) => '拿取 ' + nameZh(item) + ' ×' + n + ' 並返回'],
    [/^(?:Take|拿取) ([^.\n?]{1,48}?) and go back$/,
      (m, item) => '拿取 ' + nameZh(item) + ' 並返回'],
    [/^Take ([^.\n?]{1,48})$/, (m, item) => '拿取 ' + nameZh(item)],
    // 配裝/公會等使用者自訂名：原樣保留，只翻框架
    [/^"(.+?)" in use for (.+?)\.$/, (m, build, cls) => '「' + build + '」正用於 ' + nameZh(cls) + '。'],
    [/^"(.+?)" went to My builds and is in use \((.+?)\)\.$/,
      (m, build, cls) => '「' + build + '」已送到我的配裝並正在使用（' + nameZh(cls) + '）。'],
    [/^Create the guild "(.+?)" for ([\d.,]+) z from the account Bank\?$/,
      '要用帳號銀行裡的 $2 z 建立公會「$1」嗎？'],
    [/^Delete the build "(.+?)"\?$/, '刪除構築「$1」嗎？'],
    [/^Delete (.+?)\? This can't be undone\.$/, '刪除 $1？此操作無法復原。'],
    [/^Create ([^.\n?·]{1,40})$/, (m, cls) => '建立 ' + nameZh(cls)],
    [/^Forge the (.+?)\? Uses ([\d.,]+) Eternity Fragments from Storage\.$/,
      (m, item, n) => '鍛造 ' + nameZh(item) + ' 嗎？使用倉庫中的 ' + n + ' 個永恆碎片。'],
    [/^Forge (.+?)\? Uses 1 of each material \(Storage or backpack\) and ([\d.,]+) zeny from the Bank\.$/,
      (m, item, n) => '要鍛造 ' + nameZh(item) + ' 嗎？使用每種材料各 1 個（倉庫或背包）與銀行裡的 ' + n + ' Zeny。'],
    [/^Master the (.+?)\? Your Job goes back to 1 and climbs to 50 again\. It can't be undone\.$/,
      (m, cls) => '要精通 ' + nameZh(cls) + ' 嗎？你的 Job 會回到 1 再爬回 50，無法復原。'],
    [/^Place the ([^.\n?]{1,48})$/, (m, item) => '放置' + nameZh(item)],
    [/^Slot (.+?) into (.+?)\? The Song stays locked in the weapon \(the Card Remover doesn't take it out\)\. The weapon can go to the Market and to trades with it\.$/,
      (m, song, weapon) => '要把 ' + nameZh(song) + ' 鑲嵌進 ' + nameZh(weapon) + ' 嗎？歌曲會鎖在武器裡（卡片移除器取不出來）。武器可以帶著它上市場和交易。'],
    [/^Slot (.+?) into (.+?)\? The weapon can go to the Market and to trades with it\.(.*)$/,
      (m, song, weapon, extra) => '要把 ' + nameZh(song) + ' 鑲嵌進 ' + nameZh(weapon) + ' 嗎？武器可以帶著它上市場和交易。' + extra],
    [/^Slot (.+?) into (.+?) \(equipped\)\? To take it out later, only at the Card Remover\.$/,
      (m, song, weapon) => '要把 ' + nameZh(song) + ' 插進 ' + nameZh(weapon) + '（已裝備）嗎？之後要取出，只能在卡片移除員那裡。'],
    [/^Slot (.+?) into (.+?)\? To take it out later, only at the Card Remover\.$/,
      (m, song, weapon) => '要把 ' + nameZh(song) + ' 插進 ' + nameZh(weapon) + ' 嗎？之後要取出，只能在卡片移除員那裡。'],
    [/^Slot into \(([^.\n?]{1,48})\)$/, (m, weapon) => '插入（' + nameZh(weapon) + '）'],
    [/^Slot into ([^.\n?]{1,48})$/, (m, weapon) => '插入 ' + nameZh(weapon)],
    [/^Slot relic active: (.+?)\.$/, (m, relic) => '欄位遺物啟用中：' + nameZh(relic) + '。'],
    [/^♪ (.+?) slotted into (.+?)! (.*)$/,
      (m, song, weapon, extra) => '♪ ' + nameZh(song) + ' 已鑲嵌進 ' + nameZh(weapon) + '！' + extra],
    [/^♪ (.+?) slotted into (.+?)!$/,
      (m, song, weapon) => '♪ ' + nameZh(song) + ' 已鑲嵌進 ' + nameZh(weapon) + '！'],
    [/^Spend 1 (.+?) to remove (.+?) from (.+?)\? The cards go back to the bag and the gear stays whole\.$/,
      (m, oil, cards, gear) => '花費 1 個 ' + nameZh(oil) + '，將 ' + nameZh(cards) + ' 從 ' + nameZh(gear) + ' 移除嗎？卡片會回到背包，裝備保持完整。'],
    [/^Click to use the (.+?) on this Map\.$/, (m, item) => '點擊對這張地圖使用' + nameZh(item) + '。'],
    [/^Change the emblem to (.+?)\? It costs ([\d.,]+) z from the vault\.$/,
      (m, emblem, n) => '要把徽章換成 ' + emblem + ' 嗎？要花金庫裡的 ' + n + ' z。'],
    [/^You already have the (.+?): runs no longer count toward it\.$/,
      (m, item) => '你已經有 ' + nameZh(item) + ' 了：局數不再計入它。'],
    [/^You already have the (.+?)\.$/, (m, item) => '你已經有 ' + nameZh(item) + ' 了。'],
    [/^You won the (.+?)!$/, (m, item) => '你贏得了 ' + nameZh(item) + '！'],
    [/^Bought! (.+?) is in Storage\.$/, (m, item) => '已購買！' + nameZh(item) + ' 在倉庫中。'],
    [/^MVP card! You got (.+?)\.$/, (m, item) => 'MVP 卡片！你獲得了 ' + nameZh(item) + '。'],
    [/^Missing tradable ([^.\n?]{1,48})$/, (m, item) => '缺少可交易的 ' + nameZh(item)],
    [/^Received ([\d.,]+) (.+?) in Storage\.$/,
      (m, n, item) => '已在倉庫收到 ' + n + ' ' + nameZh(item) + '。'],
    [/^Received (.+?) in Storage\.$/, (m, item) => '已在倉庫收到 ' + nameZh(item) + '。'],
    [/^Order cancelled: ([\d.,]+) (.+?) went back to Storage\.$/,
      (m, n, item) => '訂單已取消：' + n + ' ' + nameZh(item) + ' 已回到倉庫。'],
    [/^Order cancelled: (.+?) went back to Storage\.$/,
      (m, item) => '訂單已取消：' + nameZh(item) + ' 已回到倉庫。'],
    [/^(.+?) forged! It is in your Storage\.$/, (m, item) => nameZh(item) + ' 已鍛造！在你的倉庫中。'],
    [/^(.+?) is already with (.+?), on your account\. The First Song is one per class on each account\. ♪$/,
      (m, song, cls) => nameZh(song) + ' 已經在 ' + nameZh(cls) + ' 身上，在你的帳號裡。第一首歌在每個帳號中每個職業只有一首。♪'],
    [/^(.+?) puts ([\d.,]+) Tribute into the fruit: it comes back locked in every Ritual of yours for ([\d.,]+), until you take it\.$/,
      (m, item, a, b) => nameZh(item) + ' 把 ' + a + ' 貢品放進果實：它會在你每次儀式中以鎖定狀態回來，價格 ' + b + '，直到你拿走它。'],
    [/^(.+?) used on (.+?)\.(.*)$/,
      (m, item, target, extra) => nameZh(item) + ' 已用在 ' + nameZh(target) + ' 上。' + extra],
    [/^(.+?) was removed from (.+?)'s account\.$/,
      (m, item, who) => nameZh(item) + ' 已從 ' + who + ' 的帳號移除。'],
    [/^A (.+?) relic appeared: (.+?)!$/,
      (m, rarity, relic) => '出現了 ' + nameZh(rarity) + ' 遺物：' + nameZh(relic) + '！'],
    [/^A (.+?) stack ran out\.$/, (m, item) => '一組 ' + nameZh(item) + ' 用完了。'],
    [/^Battle of Magic: the (.+?) from the previous run is in the Storage\.$/,
      (m, item) => '魔法之戰：上一局的 ' + nameZh(item) + ' 在倉庫裡。'],
    [/^Battle of Magic: the (.+?) went to the Storage\.$/,
      (m, item) => '魔法之戰：' + nameZh(item) + ' 已送進倉庫。'],
    [/^Combo with the (.+?):$/, (m, item) => '與 ' + nameZh(item) + ' 的組合：'],
    [/^Done! The (.+?) egg \(Level (\d+)\) is in Storage\. Open the Market to sell or hatch it\.$/,
      (m, pet, n) => '完成！' + nameZh(pet) + ' 蛋（等級 ' + n + '）已在倉庫。開啟市場販售或孵化。'],
    [/^The (.+?) didn't drop this time \(rank (\d+) chance: (.+?)\)\.$/,
      (m, item, rank, chance) => '這次 ' + nameZh(item) + ' 沒掉（排名 ' + rank + ' 機率：' + chance + '）。'],
    [/^The (.+?) doesn't work on this Map\.$/, (m, item) => nameZh(item) + '對這張地圖無效。'],
    [/^the (.+?) isn't open yet$/, (m, place) => nameZh(place) + ' 還沒開放'],
    [/^The (.+?) only drops from MVPs: when you win the expedition, each defeated MVP has a ([\d.,]+)% chance to leave one\. It's tradable \(you can buy it on the Market\)\.$/,
      (m, item, n) => nameZh(item) + ' 只會從 MVP 掉落：當你贏得遠征時，每隻被擊敗的 MVP 有 ' + n + '% 機率留下一個。它可交易（可以在市場購買）。'],
    [/^The (.+?) comes from the Shop \(VIP or Forge tab\)\. The (.+?) I make down here with Bank zeny and (.+?), which only drops from MVPs\.$/,
      (m, a, b, c) => nameZh(a) + ' 來自商店（VIP 或鍛造分頁）。' + nameZh(b) + ' 是我在這裡用銀行 Zeny 與 ' + nameZh(c) + ' 製作的，後者只從 MVP 掉落。'],
    [/^(.+?) is tradable and only accepts tradable (.+?)\. Your (.+?) are bound: use them on bound gear\.$/,
      (m, a, b, c) => nameZh(a) + ' 可交易，只接受可交易的 ' + nameZh(b) + '。你的 ' + nameZh(c) + ' 是綁定的：用在綁定裝備上吧。'],
    [/^Your (.+?) are bound \(they came from purifying or dismantling\)\.$/,
      (m, item) => '你的 ' + nameZh(item) + ' 已綁定（來自淨化或拆解）。'],
    [/^(.+?): slots into a (.+?) weapon$/,
      (m, song, cls) => nameZh(song) + '：鑲嵌進 ' + nameZh(cls) + ' 武器'],
    [/^First Song: goes in the Song slot of a (.+?) weapon and plays at any level\.$/,
      (m, cls) => '第一首歌：放進 ' + nameZh(cls) + ' 武器的歌曲欄位，在任何等級都能演奏。'],
    [/^Goes in the Song slot of a (.+?) weapon\. Plays for (.+?) at Base (\d+) or reborn\.$/,
      (m, cls, who, n) => '放進 ' + nameZh(cls) + ' 武器的歌曲欄位。為 Base ' + n + ' 或轉生後的 ' + nameZh(who) + ' 演奏。'],
    [/^Only plays for ([^.\n?]{1,40})$/, (m, cls) => '僅為 ' + nameZh(cls) + ' 演奏'],
    [/^This weapon isn't for ([^.\n?]{1,40})$/, (m, cls) => '這把武器不是給 ' + nameZh(cls) + ' 的'],
    [/^Win the (.+?) Sanctuary first\.$/, (m, place) => '先贏下' + nameZh(place) + '聖域。'],
    [/^, equipped on ([^.\n?]{1,40})$/, (m, cls) => '，裝備於 ' + nameZh(cls)],
    [/^(.+?) · picked up at ([^.\n?]{1,48})$/,
      (m, item, place) => nameZh(item) + ' · 在 ' + nameZh(place) + ' 拾取'],
    [/^Use pass voucher \((.+?)\)$/, (m, dur) => '使用通行證兌換券（' + durZh(dur) + '）'],
    [/^(💰 )?([\d.,]+) z(.*?) · seller ([^.\n?]{1,40})$/,
      (m, icon, price, extra, seller) => (icon || '') + price + ' z' + extra + ' · 賣家 ' + seller],
    [/^Needs ([\d.,]+) points in ([^.\n?]{1,40})$/,
      (m, n, stat) => '需要 ' + nameZh(stat) + ' ' + n + ' 點'],
    // 玩家名句型：名字原樣保留，只翻框架
    [/^Invite sent to (.+?)\. Once they accept, they show up in your hideout\.$/,
      '邀請已送給 $1。他們接受後，會出現在你的藏身處。'],
    [/^Invite sent to (.+?)\. Waiting for an answer…$/, '已向 $1 送出邀請。等待回覆…'],
    [/^Invite sent to (.+?)\.$/, '已邀請 $1。'],
    [/^Request sent to (.+?)\. Once they accept, you go into the hideout\.$/,
      '請求已送給 $1。他們接受後，你就進入藏身處。'],
    [/^Request sent to (.+?)\.$/, '已送出申請給 $1。'],
    [/^Friend request sent to (.+?)\. They need to accept\.$/,
      '已向 $1 傳送好友邀請。對方需要接受。'],
    [/^Leave the duo with (.+?)\?$/, '要離開與 $1 的雙人隊伍嗎？'],
    [/^Leave the group with (.+?)\?$/, '要離開與 $1 的隊伍嗎？'],
    [/^You gave the Odin Statue to (.+?)\.$/, '你已把奧丁雕像送給 $1。'],
    [/^Pass the leadership to (.+?)\? You become Vice\.$/, '把會長交給 $1？你會變成副會長。'],
    [/^(.+?) passed the leadership to (.+?)$/, '$1 把會長交給了 $2'],
    [/^(.+?) changed (.+?)'s rank to (.+?)$/,
      '$1 把 $2 的階級改成 $3'],
    [/^Joining (.+?)'s group…$/, '正在加入 $1 的隊伍…'],
    [/^(.+?)'s group$/, '$1 的隊伍'],
    [/^(.+?)'s Hideout$/, '$1 的藏身處'],
    [/^(.+?)'s run is over\.$/, '$1 的本局結束了。'],
    [/^You are back in (.+?)'s hideout\.$/, '你已回到 $1 的藏身處。'],
    [/^You are visiting (.+?)'s hideout\. To go back, use the portal by the entrance or the Back button\.$/,
      '你正在拜訪 $1 的藏身處。要回去，使用入口旁的傳送門或返回按鈕。'],
    [/^on (.+?)'s stream$/, '在 $1 的直播中'],
    [/^Waiting for (.+?) to choose… (\d+) s$/, '等待 $1 選擇… $2 秒'],
    [/^Waiting for (.+?) to confirm…$/, '等待 $1 確認…'],
    [/^Waiting for (.+?) to load…$/, '等待 $1 載入…'],
    [/^Waiting for (.+?) to press OK…$/, '等待 $1 按下確定…'],
    [/^Hi, (.+?)! I'm Lumi, the adventurers' guide\. I'll take you on a quick tour of the town and show you everything you need to get started\. If you already know the game, just press Skip\.$/,
      '嗨，$1！我是 Lumi，冒險者嚮導。我會帶你快速逛逛城鎮，展示開始所需的一切。如果你已經熟悉遊戲，按略過即可。'],
    [/^Hi, (.+?)! I'm Lumi, the adventurers' guide\. In four quick parts I'll show you the adventure, the town and the buttons you'll use\. If you already know the game, just press Skip\.$/,
      '你好，$1！我是 Lumi，冒險者的嚮導。我會用四個小段落帶你認識冒險、城鎮和你會用到的按鈕。如果你已經懂這個遊戲，直接按跳過就好。'],
    [/^Congratulations! (.+?) is now a (.+?)! New skills show up in the level-up cards\.$/,
      (m, who, cls) => '恭喜！' + who + ' 現在是 ' + nameZh(cls) + ' 了！新技能會出現在升級卡中。'],
    [/^(.+?) was reborn as a (.+?)! Act 2 · Corruption is open\. At Job (\d+) and Base (\d+) you become the 2nd job again\. Whatever a Base 1 can't wear was unequipped \(tradable in Storage, bound in the inventory\)\.$/,
      (m, who, cls, job, base) => who + ' 轉生成 ' + nameZh(cls) + ' 了！第 2 幕 · 腐化已開放。Job ' + job + ' 和 Base ' + base + ' 時，你會再次成為二轉職業。Base 1 不能穿的都已卸下（可交易的進倉庫，綁定的進物品欄）。'],
    [/^(.+?) sent (.+?) at (.+?)$/,
      (m, who, item, when) => who + ' 在 ' + durZh(when) + ' 送出了 ' + nameZh(item)],
    [/^🎟 Market Raffle: (.+?) won (.+?) in (.+?)'s raffle \((\d+) of (\d+) tickets\)!$/,
      (m, who, item, host, a, b) => '🎟 市場抽獎：' + who + ' 在 ' + host + ' 的抽獎中贏得了 ' + nameZh(item) + '（' + b + ' 張中的 ' + a + ' 張）！'],
    [/^🎟 Raffle: (.+?) won (.+?) in the (.+?)!$/,
      (m, who, item, raffle) => '🎟 抽獎：' + who + ' 在 ' + nameZh(raffle) + ' 贏得了 ' + nameZh(item) + '！'],
    [/^(.+?) came back rested: \+([\d.,]+) zeny in the Bank(.*)\.$/,
      '$1 休息回來了：銀行 +$2 Zeny$3。'],
    [/^(.+?): has not reached Base 99 yet(.*)$/,
      (m, cls, extra) => nameZh(cls) + '：尚未達到 Base 99' + extra],
    [/^Talk to ([^.\n?]{1,40})$/, (m, npc) => '與 ' + nameZh(npc) + ' 交談'],
    [/^Head to ([^.\n?]{1,48})$/, (m, place) => '前往' + nameZh(place)],
    [/^MVP at ([^.\n?]{1,48})$/, (m, place) => 'MVP 出現於 ' + nameZh(place)],
    [/^MVP in ([^.\n?]{1,48})$/, (m, place) => 'MVP 在 ' + nameZh(place)],
    [/^Supreme Boss in ([^.\n?]{1,48})$/, (m, place) => '至高頭目將於 ' + nameZh(place) + ' 出現'],
    [/^Nothing found for “(.+?)”\. Try another word or ask on$/,
      '找不到「$1」。請換個詞試試，或到以下地方詢問'],
    [/^Nothing found for “(.+?)”\. Try another word, ask$/,
      '找不到「$1」。試試另一個詞，詢問'],
    [/^with (?!\d)([^.\n?]{1,40})$/, '與 $1'],
    [/^in (?!\d)([^.\n?]{1,40})$/, (m, place) => '在 ' + nameZh(place) + ' 內'],
    // 職業/寵物名句型
    [/^In Act 2 you go back to (.+?), the 2nd class you chose in Act 1\.$/,
      (m, cls) => '在第 2 幕，你會回到 ' + nameZh(cls) + '，你在第 1 幕選擇的二轉職業。'],
    [/^✨ Act 2: become a (.+?) again!$/, (m, cls) => '✨ 第二幕：再次成為 ' + nameZh(cls) + '！'],
    [/^Done! You are now a (.+?)\.$/, (m, cls) => '完成！你現在是 ' + nameZh(cls) + ' 了。'],
    [/^Evolve to ([^.\n?]{1,40})$/, (m, pet) => '進化為 ' + nameZh(pet)],
    [/^In Act 2 every reborn character goes back to the 1st job\. At Job 50 and Base 50 you become a (.+?) again, the 2nd job you picked in Act 1, now named (.+?)\.$/,
      (m, a, b) => '在第二幕，每個轉生角色都會回到一轉職業。Job 50 且 Base 50 時，你會再次成為 ' + nameZh(a) + '，也就是你在第一幕選的二轉職業，現在名為 ' + nameZh(b) + '。'],
    [/^Job 50 in Act 2! Become a (.+?) again: open Character \(C\), Job tab, and click "Become (.+?)"\.$/,
      (m, a, b) => '第二幕 Job 50！再次成為 ' + nameZh(a) + '：開啟角色（C）、職業分頁，點擊「成為 ' + nameZh(b) + '」。'],
    [/^Job 50! You can now become a (.+?): open Character \(C\), Job tab, and choose\.$/,
      (m, cls) => 'Job 50！你現在可以成為 ' + classChoiceZh(cls) + '：開啟角色（C）、Job 分頁，然後選擇。'],
    [/^Job 50! You can now become a (.+?): open Character \(C\), Job tab, and click "Become (.+?)"\.$/,
      (m, a, b) => '職業 50！你現在可以成為 ' + nameZh(a) + '：開啟角色 (C)，職業分頁，並點擊「成為 ' + nameZh(b) + '」。'],
    [/^Place the (\d+) remaining Job points in the Job tab before becoming a (.+?)\.$/,
      (m, n, cls) => '成為 ' + classChoiceZh(cls) + ' 前，先把剩下的 ' + n + ' 點職業點數分配到職業分頁。'],
    [/^Place the 1 remaining Job point in the Job tab before becoming a (.+?)\.$/,
      (m, cls) => '成為 ' + classChoiceZh(cls) + ' 前，先把剩下的 1 點職業點數分配到職業分頁。'],
    [/^✦ Full bond with (.+?)! The pet aura now shines on your character\.$/,
      (m, pet) => '✦ 與 ' + nameZh(pet) + ' 羈絆全滿！寵物光環現在在你的角色身上發光。'],
    [/^Your (.+?) is already at max level \(5\): you can't hatch this egg\.$/,
      (m, pet) => '你的 ' + nameZh(pet) + ' 已達最高等級（5）：無法孵化這顆蛋。'],
    // 日期/時間/時長/分類佔位符：框架翻譯，值保留（單位換中文）
    [/^Back tomorrow at (.+?)\.$/, (m, when) => '明天 ' + durZh(when) + ' 再來。'],
    [/^Mastery arrives on (.+?)\.$/, (m, when) => '精通將於 ' + durZh(when) + ' 推出。'],
    [/^This class arrives on (.+?)\.$/, (m, when) => '這個職業將於 ' + durZh(when) + ' 推出。'],
    [/^([^.\n]{1,48}?) arrives on ([^.\n]{1,48}?)\.$/, (m, who, when) => nameZh(who) + ' 在 ' + durZh(when) + ' 到來。'],
    [/^([^.\n]{1,48}?) arrive on ([^.\n]{1,48}?)\.$/, (m, who, when) => nameZh(who) + ' 在 ' + durZh(when) + ' 到來。'],
    [/^Arrives on (.+?)\. Until then you can reach Job 50 and Base 50: on (.+?), just come back here and switch\.$/,
      (m, a, b) => durZh(a) + ' 到來。在那之前你可以達到 Job 50 與 Base 50：在 ' + durZh(b) + '，回來這裡切換就好。'],
    [/^Redeemed\. The next one unlocks on (.+?), if you stream (\d+) h by then\.$/,
      (m, when, n) => '已兌換。下一個將於 ' + durZh(when) + ' 解鎖，前提是你在此之前直播 ' + n + ' 小時。'],
    [/^Reached 99 on ([^.\n?]{1,40})$/, (m, when) => '於 ' + durZh(when) + ' 達到 99'],
    [/^Fill in (.+?)\.$/, (m, field) => '請填寫 ' + nameZh(field) + '。'],
    [/^Links aren't allowed\. Insisting gets you muted for (.+?)\.$/,
      (m, dur) => '不允許貼連結。堅持貼的話將被禁言 ' + durZh(dur) + '。'],
    [/^Repeated ad\. One more time and you'll be muted for (.+?)\.$/,
      (m, dur) => '重複廣告。再一次，你將被禁言 ' + durZh(dur) + '。'],
    [/^Live effect over your head and your channel on Prontera's "Live" card\. Turns off by itself at (.+?)\.$/,
      (m, when) => '你頭上的即時特效，以及普隆德拉「直播」卡片上的你的頻道。將於 ' + durZh(when) + ' 自動關閉。'],
    [/^The Crystal Chamber is for Base (\d+) characters\. The Cartographer will be waiting for you at (.+?)\.$/,
      (m, n, place) => '水晶廳是給 Base ' + n + ' 角色的。製圖師會在 ' + nameZh(place) + ' 等你。'],
    [/^Your stream is in (.+?): the game only shows streams in (.+?)\.$/,
      '你的直播在 $1：遊戲只顯示 $2 的直播。'],
    [/^your stream is in the (.+?) category: the game only shows streams in (.+?)$/,
      '你的直播在 $1 分類：遊戲只顯示 $2 的直播'],
    [/^, for everyone who couldn't buy it before: from (.+?) to (.+?)\.$/,
      (m, a, b) => '，給所有先前無法購買的人：從 ' + durZh(a) + ' 到 ' + durZh(b) + '。'],
    [/^, our Discord bot, counts valid invites\. At (.+?), the 2 looks arrive on your account\. If you link later, they arrive when you link\.$/,
      (m, when) => '，我們的 Discord 機器人，會計算有效邀請。在 ' + durZh(when) + '，2 個外觀會送到你的帳號。如果你之後才連結，它們會在你連結時送達。'],
    [/^: the damage of your (.+?) skills is multiplied by ([\d.,]+)\.$/,
      (m, kind, n) => '：你的 ' + nameZh(kind) + ' 技能傷害乘以 ' + n + '。'],
    [/^Crystal Atlas: hold out (\d+) min, the MVP appears at (.+?)\. Defeat it to conquer the node\. One life only!$/,
      (m, n, when) => '水晶地圖集：撐 ' + n + ' 分鐘，MVP 在 ' + durZh(when) + ' 出現。擊敗牠征服節點。只有一條命！'],
    [/^roams the map from (.+?), with wanderer loot\.$/,
      (m, when) => '從 ' + durZh(when) + ' 起在地圖上遊蕩，帶著流浪者戰利品。'],
    [/^The gates of Prontera open in (.+?)\. When it's time, I'll take everyone there!$/,
      (m, dur) => '普隆德拉的大門將在 ' + durZh(dur) + ' 後開啟。時間到時，我會把大家帶到那裡！'],
    [/^(.+?) This character already entered today\. Its next entry opens at (.+?)\. Your other characters have their own entry\.(.*)$/,
      (m, icon, when, extra) => icon + ' 這個角色今天已經進去過了。下次入場在 ' + durZh(when) + ' 開放。你的其他角色有各自的入場次數。' + extra],
    [/^(.+?) This character already fought today\. Their next entry opens at (.+?)\. Your other characters have their own entries\.(.*)$/,
      (m, icon, when, extra) => icon + ' 這個角色今天已經打過了，下次入場在 ' + durZh(when) + ' 開啟。你的其他角色有各自的入場次數。' + extra],
    [/^· closes in ([^.\n?]{1,40})$/, (m, dur) => '· ' + durZh(dur) + '後關閉'],
    [/^closes in ([^.\n?]{1,40})$/, (m, dur) => durZh(dur) + ' 後結束'],
    [/^· Next: (.+?) in ([^.\n?]{1,40})$/,
      (m, what, dur) => '· 下一個：' + nameZh(what) + '，' + durZh(dur) + ' 後'],
    [/^draw at ([^.\n?]{1,40})$/, (m, when) => durZh(when) + ' 抽獎'],
    [/^ends in ([^.\n?]{1,40})$/, (m, dur) => '在 ' + durZh(dur) + ' 結束'],
    [/^Every day at ([^.\n?]{1,40})$/, (m, when) => '每天 ' + durZh(when)],
    [/^Starts in ([^.\n?]{1,40})$/, (m, dur) => durZh(dur) + ' 後開始'],
    [/^Unlocks at ([^.\n?]{1,40})$/, (m, when) => '於 ' + durZh(when) + ' 解鎖'],
    [/^Use: \/([^.\n?]{1,40}) CharacterName(.*)$/, '用法：/$1 角色名稱$2'],
    // 地圖等級警告（片段+數字組裝句，原文與半翻譯版都命中）
    [/^Map (?:above|上方) (?:your|你的) level\.?$/, '高於你等級的地圖'],
    [/^(.+?) is for Base (\d+) or higher, and you are Base (\d+)\.$/, '$1 適合 Base $2 以上，你目前是 Base $3。'],
    [/^(.+?) 是為了 Base (\d+) or higher, 且你 are Base (\d+)\.$/, '$1 適合 Base $2 以上，你目前是 Base $3。'],
    [/^The (?:monsters|怪物) here hit hard for (?:your|你的) level\. (?:If you fall|如果你倒下) right at the (?:start|開始), you barely get any EXP: runs under (\d+) (?:seconds|秒) give no EXP and runs under (\d+) (?:minute|分鐘) give (?:half|一半)\.$/,
      '這裡的怪物對你的等級來說打得很痛。如果你一開始就倒下，幾乎拿不到 EXP：未滿 $1 秒的場次不給 EXP，未滿 $2 分鐘只給一半。'],
    [/^To level up faster, play (.+?) until Base (\d+)\.$/, '想更快升級，先玩 $1 到 Base $2。'],
    [/^若要更快升級，請玩 (.+?) 直到 (\d+) 基數。$/, '想更快升級，先玩 $1 到 Base $2。'],
    [/^or higher, (?:and you are|且你 are)$/, '以上，你目前是'],
    [/^until Base (\d+)\.$/, '到 Base $1。'],
  ];

  // 未翻譯字串收集：JS 動態載入或伺服器回傳的文字，字典裡沒有的先記下來，
  // 之後在主控台執行 __zhTwExport() 就能匯出清單補翻譯。
  const MISSING = new Set();
  try {
    (JSON.parse(localStorage.getItem('zhTwMissing') || '[]')).forEach((s) => MISSING.add(s));
  } catch (e) { /* ignore */ }
  let saveTimer = null;
  let missingBtn = null;
  function updateMissingBtn() {
    if (missingBtn) missingBtn.textContent = '未翻譯（' + MISSING.size + '）';
  }
  function clearMissing() {
    MISSING.clear();
    clearTimeout(saveTimer); // 避免待寫入的舊清單把歸零的紀錄寫回來
    try { localStorage.removeItem('zhTwMissing'); } catch (e) { /* ignore */ }
    updateMissingBtn();
  }
  window.__zhTwCount = function () { return MISSING.size; };
  function collectMissing(s) {
    if (s.length < 3 || s.length > 1000) return;
    if (MISSING.has(s)) return; // round102:已收過的先擋,harvest/重掃不重跑整串檢查
    // round131：已是正確顯示/徽章/計數/帳號框架，不進未翻譯清單
    if (/^\d+ FPS$/i.test(s)) return; // HUD 幀數計數
    if (/^\/[a-z$]+ · (?:.*[\u4e00-\u9fff].*|Ok|Zeny)$/i.test(s)) return; // 表情指令列（說明已中文）
    if (/^[\[♛\s]*VIP[\]\s]*$/.test(s)) return; // VIP 徽章
    if (/^· (?:Base Lv|Job Lv|Job|Lv \d+|Base \d+)$/.test(s)) return; // 等級片段
    if (/^[+-][\d.,]+% (?:HP|SP)$/.test(s)) return; // 效果數值列，已是正確顯示
    if (/^(?:Conectado como|Logged in as|Minha conta|My account|以|我的帳號)[^\n]*\S+@\S+\.\S+/.test(s)) return; // 帳號框架+email，email 永不入清單/字典
    if (!/[A-Za-zÀ-ÿ]{2,}/.test(s)) return; // 至少 2 個拉丁字母，跳過純數字/符號
    // round77：已是中文譯文、只剩慣用縮寫（AGI/DEX/HP/Base/Job/Lv/MVP…）的
    // 字串不收集——源頭攔截/子字串翻好的數值列被重掃時曾整批誤收進清單。
    // 仍有葡/英文詞殘留者照收（半翻譯不放行）。
    if (/[\u4e00-\u9fff]/.test(s)) {
      // 已翻好的玩家獲得公告只剩玩家名是外文（Bembucetinha 在奧丁神殿獲得了…），
      // 玩家名永遠不翻、不收集，整句不進未翻譯清單
      if (/^.+? 在.+獲得了.+[!！]$/.test(s) || /^.+? 獲得了.+[!！]$/.test(s)) return;
      const KEPT = new Set(['Base', 'Job', 'EXP', 'VIP', 'Pix', 'Discord', 'Twitch', 'MVP', 'BOSS', 'Boss',
        'Ragna', 'Survivors', 'Zeny', 'zeny', 'PvP', 'NPC', 'INT', 'STR', 'VIT', 'AGI', 'DEX', 'LUK', 'ATK', 'MATK', 'DEF', 'MDEF',
        'HP', 'SP', 'Lv', 'OK', 'FPS', 'RO', 'DPS', 'XP', 'AI', 'PC', 'HUD', 'Enter', 'Esc', 'z']);
      const foreign = (s.match(/[A-Za-zÀ-ÿ]{2,}/g) || []).filter((w) => !KEPT.has(w));
      if (!foreign.length) return;
      if (foreign.every((w) => isIdLikeToken(w))) return; // 只剩玩家 ID 樣式詞
    }
    if (/^[0-9a-f]{32,}$/i.test(s)) return; // hash/ID 雜湊，非文字
    if (s === 'kept') return;
    if (typeof longPrefixZh === 'function' && longPrefixZh(s)) return; // 打字機前綴
    if (/^(?:Base|Job|Lv) \d+$/.test(s)) return; // 等級標籤，已是慣用寫法 // 儀式商店 offer.state 列舉值，顯示由句型翻「已保留」
    // 玩家 ID/名字不收集（單一 ID 樣式詞、雙詞人名、ID 聊天前綴）；
    // 含葡文常用詞/標籤詞者是 UI 文字（Primeira Canção、Dano: alto），照收
    if (/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_£$.-]*$/.test(s) && idLikeTokens(s).length) return;
    // 單一詞、非葡文常用詞、字典也沒有：玩家名字樣式（Hatori/Keito…），不收集不翻譯
    if (/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_£$.-]*$/.test(s) && !hasPtWord(s) && !DICT[s]) return;
    // ID 樣式詞 + 單字母尾綴（Th3l1c14 x 類玩家名）不收集
    const toks = s.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_]*/g) || [];
    if (toks.length && toks.every((w) => w.length === 1 || isIdLikeToken(w))) return;
    if (/^[A-ZÀ-Þ][a-zà-ÿ]+ [A-ZÀ-Þ][a-zà-ÿ]+$/.test(s) && !hasStrongPtResidue(s)) return;
    if (/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_.-]*:\s/.test(s) && idLikeTokens(s.split(':')[0]).length
      && !PT_LABELS.has(s.split(':')[0].toLowerCase())) return;
    if (MISSING.has(s)) return;
    MISSING.add(s);
    updateMissingBtn();
    clearTimeout(saveTimer);
    // round109:清單可達上萬條,每秒整份 stringify 寫入會卡主執行緒
    // (載入畫面期間收集最密集),改 5 秒合併寫入一次。
    saveTimer = setTimeout(() => {
      try { localStorage.setItem('zhTwMissing', JSON.stringify([...MISSING])); } catch (e) { /* ignore */ }
    }, 5000);
  }
  window.__zhTwMissing = MISSING;
  window.__zhTwExport = function () {
    const list = [...MISSING].sort();
    console.log(list.join('\n'));
    return list;
  };
  window.__zhTwClearMissing = clearMissing;

  // 子字串替換：NPC 名稱常跟稱號/等級黏在同一段文字裡，整段對不到字典，
  // 所以整段沒命中時，再把已知詞彙逐一換掉（長詞優先，詞邊界避免誤傷其他單字）。
  // 字典有數千條，用首詞索引只套用文字中實際出現的詞，避免拖慢 Canvas 繪字。
  const SUBSTRING_INDEX = new Map();
  // 同字異義詞不做子字串替換：Seal（封存/海豹寶寶）、Drops（掉落/土波利）、
  // Cap（上限/帽子）、Staff（法杖/智慧魔杖）、Guard（衛兵/鐵盾）、Wave（波浪/波次）、
  // Shell（外殼/堅硬外殼）、Root（樹根/根源）、Paper（紙/布）等，整句/範本命中才翻，
  // 避免未見句子被單字條目誤譯（封存按鈕曾變海豹寶寶）。
  const SUBSTRING_BLOCK = new Set(['Good', 'Best', 'Nice', 'Fine', 'Well', 'High', 'Low', 'More', 'Less', 'Much', 'Many', 'Some', 'This', 'That', 'Your', 'Yours', 'Here', 'There', 'What', 'When', 'With', 'From', 'Into', 'Over', 'Under', 'bom', 'boa',
    'Seal', 'Drops', 'Cap', 'Staff', 'Guard', 'Wave', 'Shell', 'Root', 'Paper',
    'Horn', 'Explosion', 'Dagger', 'Katar', 'Mace', 'Shield', 'Shoes', 'Whip',
    'Fury', 'Sprint', 'Tracking', 'Faith', 'List', 'Anunciar']); // round82：List 上架動詞/清單名詞同形，只整串翻
  // 已是譯文的整串文字不再重翻（冪等）：源頭攔截先換好的中文、或我們寫進
  // DOM 的譯文被 MutationObserver 重掃送回來時，若再跑子字串/句型，
  // 殘留的專名/縮寫會被二次改寫（EXP→經驗值、Safari→狩獵之旅），雙語
  // 搜尋關鍵字條目（譯文=原文+中文關鍵字，如 troca trade…→原文+交易 協商）
  // 更會把原文子字串再展開一次、中文越接越長無限迴圈。譯文若同時是字典
  // key 且另有譯法（AGI→AGI 敏捷），不列入，原文照常翻譯。
  const ALREADY_TRANSLATED = new Set();
  // round80 打字機對話：逐字顯示時文字是完整句的前綴，整串對不到字典，
  // 子字串又會切碎成半翻譯。長字典句建前綴索引，命中就回傳譯文的
  // 對應比例前綴（中文逐字顯示）；收集器也不收這類前綴。
  const LONG_PREFIX_INDEX = new Map();
  // round131 載入最佳化：ALREADY/SUBSTRING/LONG_PREFIX 三索引合併單趟
  // 全字典掃描（原三趟約 180ms，inject 當下同步阻塞載入畫面）。
  // 條件與推入順序與原三迴圈逐項等價。
  for (const [k, v] of Object.entries(DICT)) {
    if (typeof v === 'string' && v && !(v in DICT && DICT[v] !== v)) ALREADY_TRANSLATED.add(v);
    if (k.length >= 40 && typeof v === 'string' && /[\u4e00-\u9fff]/.test(v)
      && !/\{\d+\}|\{[a-z]+\}/.test(k)) { // round82：44 字全句（失落之歌）也要索引
      const head = k.slice(0, 8);
      if (!LONG_PREFIX_INDEX.has(head)) LONG_PREFIX_INDEX.set(head, []);
      LONG_PREFIX_INDEX.get(head).push([k, v]);
    }
    if (k.length < 4 || k.length > 60) continue;
    if (SUBSTRING_BLOCK.has(k)) continue; // 通用短詞不做子字串替換，避免 +10% Good. 變 +10% 好。
    if (/\{\d+\}/.test(k)) continue; // 數字範本條目不做子字串替換
    // 譯文包含原文的條目（雙語搜尋關鍵字）只整串命中，不做子字串展開，
    // 否則譯文裡的原文片段會被再換成整條譯文、每翻一次多接一段中文。
    if (v !== k && typeof v === 'string' && v.includes(k)) continue;
    const first = (k.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*/) || [])[0];
    if (!first) continue;
    if (!SUBSTRING_INDEX.has(first)) SUBSTRING_INDEX.set(first, []);
    SUBSTRING_INDEX.get(first).push([
      new RegExp('(?<![A-Za-zÀ-ÿ0-9_])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ0-9_])', 'g'),
      v, k.length,
    ]);
  }
  for (const rules of SUBSTRING_INDEX.values()) rules.sort((a, b) => b[2] - a[2]);
  // round131：短標題打字機前綴（全長<20，長字典句索引收不到）；
  // 只認完整標題的精確前綴，不降低全域門檻（防玩家名誤判）。
  const SHORT_PREFIX_ZH = { '♪ The Lost Son': '♪ 失落之子' };
  function longPrefixZh(s) {
    for (const [full, zh] of Object.entries(SHORT_PREFIX_ZH)) {
      if (s.length >= 3 && s.length < full.length && full.startsWith(s)) {
        return zh.slice(0, Math.max(1, Math.ceil(zh.length * s.length / full.length)));
      }
    }
    // round81：短字串/單詞不是打字機前綴——玩家名 Frizsaber 曾被當成
    // 公告長句（Frizsaber conseguiu…）的前綴翻成中文前綴
    if (s.length < 20 || !s.includes(' ')) return null;
    for (const [k, v] of LONG_PREFIX_INDEX.get(s.slice(0, 8)) || []) {
      if (k.length > s.length && k.startsWith(s)) {
        return v.slice(0, Math.max(1, Math.ceil(v.length * s.length / k.length)));
      }
    }
    return null;
  }

  // 玩家 ID/名字保護：ID 樣式詞（全大寫如 POIL、含數字/底線如 B3ve、
  // 駝峰如 DoubleDD/GQGMerc）一律不翻譯。字典裡有的遊戲詞（BUFF、NEW、
  // PlayStation 等）與慣用縮寫（EXP、MVP…）不算 ID，照常翻譯。
  const ID_KEPT_CAPS = new Set(['EXP', 'HP', 'SP', 'ATK', 'MATK', 'DEF', 'MDEF', 'STR', 'AGI', 'VIT', 'INT', 'DEX', 'LUK', 'VIP', 'MVP', 'BOSS', 'NPC', 'PVP', 'FPS', 'DPS', 'HUD', 'OK', 'RO', 'AI', 'PC', 'XP', 'ID', 'URL', 'GM', 'ADM', 'UTC', 'GMT',
    'TO', 'OF', 'IN', 'ON', 'AT', 'BY', 'NO', 'YET', 'THE', 'AND', 'FOR', 'ALL', 'NEW', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
  function isIdLikeToken(tok) {
    // 字典有這個詞（不分大小寫，如 RECORD/Record）就是遊戲詞，不是玩家 ID，
    // 避免 NO RECORD YET 這類全大寫標題被當成名字保護起來不翻
    if (!tok || DICT[tok] || DICT[tok.toLowerCase()] ||
      DICT[tok.charAt(0).toUpperCase() + tok.slice(1).toLowerCase()] ||
      PT_COMMON.has(tok.toLowerCase()) || // NOVO/FECHAR/VOLTAR/ABRIR 是葡文標題不是 ID
      ID_KEPT_CAPS.has(tok.toUpperCase())) return false;
    if (/^[A-ZÀ-Þ]{2,}$/.test(tok)) return true; // POIL
    if (/[0-9_]/.test(tok) && /[A-Za-zÀ-ÿ]/.test(tok) && !/^(Lv|Base|Job)\d*$/i.test(tok)) return true; // B3ve、wind_yu
    if (/[a-zà-ÿ][A-ZÀ-Þ]/.test(tok)) return true; // DoubleDD
    if (/^[A-ZÀ-Þ]{2,}[a-zà-ÿ]/.test(tok)) return true; // GQGMerc
    return false;
  }
  function idLikeTokens(s) {
    const toks = s.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_]*/g) || [];
    return [...new Set(toks.filter(isIdLikeToken))];
  }
  // 舊版外部翻譯已整個撤掉（round87）：載入時清掉舊快取與開關設定，
  // 不再發出任何外部翻譯請求。
  try {
    ['zhTwMtCache', 'zhTwMtCacheV2', 'zhTwMtCacheV3', 'zhTwChatMtCacheV1',
      'zhTwChatMt', 'zhTwMtDaily'].forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }

  // 句型/範本命中後的葡文殘留檢查：只收集進未翻譯清單等正式補譯。
  function checkPatternResidue(orig, out) {
    if (!out || out === orig || !hasStrongPtResidue(out)) return false;
    collectMissing(orig);
    return true;
  }

  // 聊天玩家訊息/名字節點保護：通用字典/子字串管線不碰玩家聊天內容與
  // 名字，玩家聊天維持原文、不進未翻譯清單（公告行不在此列，照常字典
  // 翻譯）；自己打的字同樣不碰。辨識依據（main JS 源頭）：聊天室
  // #chat-log 每行 div.cl，玩家訊息 <b>名字</b>: 內容，系統公告帶
  // cl-gdrop/cl-gevent/cl-gpromo/cl-gpvp/cl-adm 類別；公會聊天
  // .g-wlist .g-msg。
  const CHAT_SYSTEM_CLS = ['cl-adm', 'cl-gdrop', 'cl-gevent', 'cl-gpromo', 'cl-gpvp', 'cl-grefino']; // round131:精煉活動公告
  function isChatProtectedTextNode(node) {
    const p = node.parentNode;
    if (!p || p.nodeType !== Node.ELEMENT_NODE) return false;
    if (p.closest && p.closest('.cl-q')) return true; // 引用回覆原文不動
    const line = p.closest && p.closest('#chat-log .cl');
    if (line) {
      if (CHAT_SYSTEM_CLS.some((c) => line.classList.contains(c))) return false; // 系統公告照翻
      const b = line.querySelector(':scope > b');
      if (!b) return false;
      if (p === b) return true; // 玩家名字永遠不動
      if (p === line) return true; // 訊息本體維持原文不翻
      // round131：玩家文字包在 <span data-notr>（atlas CU），巢狀節點同樣保護；
      // 道具連結 <a class="cl-item"> 不在 data-notr 內，照常字典翻譯。
      // 只在 chat-log 非系統行認 data-notr（系統行上方已放行），
      // 全域認會擋掉 atlaswin 等需要翻譯的 data-notr 節點。
      if (p.closest && p.closest('[data-notr]')) return true;
      return false; // 訊息內道具連結等巢狀元素照常字典翻譯
    }
    const g = p.closest && p.closest('.g-wlist .g-msg');
    if (g) return true; // 公會聊天名字/內容/時間都不進通用管線
    return false;
  }
  // 數字正規化範本比對（通用解法）：含動態數字（等級/數量/百分比/時間/千分位）
  // 的長說明，整句 key 會因數字不同對不到。查字典前把數字抽換成 {0}{1}…
  // 佔位符，用範本 key 查字典（dict.json 同時存範本條目），命中後把原數字
  // 依佔位符編號填回譯文（譯文數字順序不同也正確；重複數字各佔一個編號）。
  // 範本對不到或填回失敗就退回原流程（子字串）。
  const NUM_RE = /\d+:\d{2}(?::\d{2})?|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+|\d+/g;
  function normalizeNumbers(s) {
    const nums = [];
    const template = s.replace(NUM_RE, (m) => '{' + (nums.push(m) - 1) + '}');
    return { template, nums };
  }
  function templateLookup(trimmed) {
    // 短句也要套範本（如按鈕「Seal 10」->「Seal {0}」），舊版長度門檻 25
    // 讓短動態句漏套、退回子字串誤譯（Seal 變海豹寶寶）。範本 key 需整串
    // 精確命中才套用，放寬長度不會誤傷。
    if (!/\d/.test(trimmed) || !/[A-Za-zÀ-ÿ\u4e00-\u9fff]/.test(trimmed)) return null;
    const { template, nums } = normalizeNumbers(trimmed);
    if (!nums.length || template === trimmed) return null;
    // {{0}} 雙括號舊條目也認：先查正規範本，再查雙括號版
    const hit = DICT[template] || DICT[template.replace(/\{(\d+)\}/g, '{{$1}}')];
    if (typeof hit !== 'string') return null;
    let ok = true;
    const filled = hit.replace(/\{+(\d+)\}+/g, (m, i) => {
      const n = nums[Number(i)];
      if (n === undefined) { ok = false; return m; }
      return n;
    });
    return ok ? filled : null;
  }


  // 非文字字串（檔名/路徑/CSS/色碼/ID/指令/時區/公式）不翻譯、不收集，
  // 避免子字串替換改壞 black_hammer.bmp 這類檔名
  function isNonText(s) {
    const t = s.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(t)) return true;
    if (/^[0-9a-f]{32,}$/i.test(t)) return true; // hash/ID 雜湊
    if (/\.(bmp|png|jpg|jpeg|gif|webp|mp3|ogg|wav|json|js|css|woff2?|ttf|tga)\b/i.test(t) && !/[\u4e00-\u9fff]/.test(t)) return true;
    if (/^\/[A-Za-z0-9]+$/.test(t)) return true; // 表情指令本身
    if (/^(https?:\/\/|www\.)\S+$/.test(t) || /^\S+@\S+\.\S+$/.test(t)) return true;
    if (/^(America|Asia|Europe|Africa|Pacific|Atlantic|Australia)\/[A-Za-z_]+$/.test(t)) return true;
    if (/rgba?\(|sans-serif|\dpx\b/.test(t)) return true;
    if (/^[a-z]{2,4}[*\/+]\d/.test(t)) return true; // 公式 blv*5
    if (!/\s/.test(t) && /^[A-Za-z0-9_./#-]+$/.test(t) && /[_\/#]/.test(t) && !/[\u4e00-\u9fff]/.test(t)) return true;
    return false;
  }

  // 玩家名字樣式短語（round81）：2-5 個 Title Case 詞、至少一詞不是字典
  // 遊戲詞也不是葡文常用詞（如 Friz Knight Sword）——名字獨立存在，
  // 不做子字串替換、不收集。字典精確命中（Bard Icarus 等
  // NPC/道具名）與句型命中在呼叫端先處理，不受影響；全是字典詞的
  // UI 標題（Battle Pass）照常翻譯。
  function isPlayerNamePhrase(s) {
    const t = String(s).trim();
    if (!/^[A-ZÀ-Þ~][A-Za-zÀ-ÿ0-9_£$.'-]*(?: [A-ZÀ-Þ][A-Za-zÀ-ÿ0-9_£$.'-]*){1,4}$/.test(t)) return false;
    if (hasPtWord(t)) return false;
    const words = t.split(' ');
    return words.some((w) => !DICT[w] && !DICT[w.replace(/'s$/, '')]);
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
    const dxp = dxpEventZh(trimmed); // Double XP 動態結束時間先換台灣時間（round88）
    if (dxp) return text.replace(trimmed, () => dxp);
    if (DICT[trimmed]) return text.replace(trimmed, () => DICT[trimmed]);
    if (ALREADY_TRANSLATED.has(trimmed)) return text; // 已是譯文，不重翻（防迴圈/漂移）
    // 範本譯文填入數字後的形態（畫面實際顯示）同理：數字正規化後若正是
    // 某條譯文範本，代表已翻好，不再二次改寫殘留的 EXP/Safari 等詞。
    if (/\d/.test(trimmed) && ALREADY_TRANSLATED.has(normalizeNumbers(trimmed).template)) return text;
    // 句型/範本命中後做葡文殘留檢查：有殘留只收集進未翻譯清單等正式
    // 補譯（round85）
    const finishPattern = (done) => {
      checkPatternResidue(trimmed, done);
      return text.replace(trimmed, () => done);
    };
    // 整串數字範本先比對（字面數字/名稱佔位符版），避免 · 分段半翻譯搶先
    const tmplFirst = templateLookup(trimmed) || namedTemplateLookup(trimmed) || generalTemplateLookup(trimmed);
    if (tmplFirst) return finishPattern(tmplFirst);
    // join 組裝（· 分隔）先逐段翻：段段都乾淨就用分段結果，避免命名範本
    // 貪婪捕捉跨段（+8% damage against bosses · +5% Attack Speed · nível…）
    if (trimmed.includes(' · ') && captureDepth < 3) {
      const parts = trimmed.split(' · ');
      if (parts.length > 1 && parts.every((x) => x.trim())) {
        captureDepth++;
        try {
          const doneParts = parts.map((x) => translate(x));
          const joined = doneParts.join(' · ');
          if (joined !== trimmed && !hasStrongPtResidue(joined)
            && !(doneParts.some((x, i) => x === parts[i] && /[A-Za-zÀ-ÿ]{3,}/.test(x)
              && !/^(Base|Job|Lv|EXP|MVP|VIP|NPC|HP|SP|ATK|MATK|DEF|MDEF|STR|AGI|VIT|INT|DEX|LUK)$/.test(x.trim())))) {
            return finishPattern(joined);
          }
        } finally { captureDepth--; }
      }
    }
    const tmpl = templateLookup(trimmed);
    if (tmpl) return finishPattern(tmpl);
    const named = namedTemplateLookup(trimmed);
    if (named) return finishPattern(named);
    const general = generalTemplateLookup(trimmed);
    if (general) return finishPattern(general);
    for (const [re, rep] of PATTERNS) {
      if (re.test(trimmed)) {
        const done = trimmed.replace(re, rep);
        return finishPattern(done);
      }
    }
    const prefixZh = longPrefixZh(trimmed);
    if (prefixZh) return text.replace(trimmed, () => prefixZh);
    // join 組裝（多行/· 分隔）：逐段整串比對再組回，避免行內組裝句半翻譯。
    // 多段落對話框以 \n\n 分段，空行不可讓拆分失敗（舊版 every 非空
    // 檢查讓整串退回子字串片段替換，變半翻譯）；保留分隔符原樣組回。
    if ((trimmed.includes('\n') || trimmed.includes(' · ')) && captureDepth < 3) {
      const sepRe = trimmed.includes('\n') ? /(\n+)/ : /( · )/;
      const parts = trimmed.split(sepRe);
      if (parts.length > 1 && parts.some((x) => x.trim())) {
        captureDepth++;
        try {
          const doneParts = parts.map((x) => (x.trim() ? translate(x) : x));
          if (doneParts.some((x, i) => x !== parts[i])) {
            return finishPattern(doneParts.join(''));
          }
        } finally { captureDepth--; }
      }
    }
    if (isNonText(trimmed)) return text;
    // 玩家名字樣式短語：不子字串、不收集，原樣保留（round81）
    if (isPlayerNamePhrase(trimmed)) return text;
    // 子字串替換前先保護玩家 ID 樣式詞，避免名字裡的詞被換掉
    const idTokens = idLikeTokens(text);
    let protectedText = text;
    idTokens.forEach((tok, i) => {
      protectedText = protectedText.replace(
        new RegExp('(?<![A-Za-zÀ-ÿ0-9_])' + tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ0-9_])', 'g'),
        '\uE100' + i + '\uE101');
    });
    const words = new Set(protectedText.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*/g) || []);
    const candidates = [];
    for (const w of words) {
      const rules = SUBSTRING_INDEX.get(w);
      if (rules) candidates.push(...rules);
    }
    candidates.sort((a, b) => b[2] - a[2]);
    let out = protectedText;
    const placeholders = [];
    for (const [re, rep] of candidates) {
      out = out.replace(re, () => {
        placeholders.push(rep);
        return '\uE000' + (placeholders.length - 1) + '\uE001';
      });
    }
    out = out.replace(/\uE000(\d+)\uE001/g, (m, i) => placeholders[Number(i)]);
    out = out.replace(/\uE100(\d+)\uE101/g, (m, i) => idTokens[Number(i)]);
    if (out !== text) {
      // 半翻譯殘留外文只收集進未翻譯清單（round85）
      if (/[A-Za-zÀ-ÿ]{2,}/.test(out)) collectMissing(trimmed);
      return out;
    }
    collectMissing(trimmed);
    return text;
  }

  // 3) 資料攔截收集：遊戲內容（NPC、道具、技能說明等）若是動態載入的
  // JSON/API 資料，JS 檔案裡抓不到，就在資料進到遊戲時先把文字字串收集起來。
  function looksLikeText(s) {
    if (s.length < 2 || s.length > 500) return false;
    if (!/[A-Za-zÀ-ÿ]{2,}/.test(s)) return false;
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
  // round102:資料端點不收集。/api/rifa 等回應是 key/數字/玩家資料,
  // /items/*.json、/i18n/*/items.json 是整包道具表;收集它們只會在
  // 抽獎/按C開視窗當下搶主執行緒解析+逐字串檢查,畫面卡載入中。
  const isDataUrl = (url) => /\/(api|items|i18n)\//.test(String(url || ''));
  function harvestText(text) {
    if (!text || text.length > 262144) return; // round100:大回應不收集，避免解析卡主執行緒
    try { harvest(JSON.parse(text), 0); } catch (e) { /* 不是 JSON 就跳過 */ }
  }
  // round100:未翻譯收集延後到閒置時執行，永遠不搶在遊戲自己的
  // fetch/XHR handler 前解析回應（抽獎/市場等畫面先渲染，收集後補）。
  const harvestIdle = (fn) => {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 50);
  };

  // 3b) items.json 源頭替換：遊戲以 fetch/XHR 載入 /i18n/en/items.json
  // （1,363 個道具 ID → {n:名稱, d:[說明]}），在資料進遊戲前就依 ID 把
  // n/d 換成字典中文，名稱/說明源頭變中文，不靠畫面文字替換（也不會被
  // 子字串規則切碎）。對照表由 F12 抓到的 items.json 英文查 dict 建立
  // （translation/round21/items-id-zh.json，1,363 條全命中）；runtime 即時
  // 以英文原文查 DICT，等效 ID→中文，且遊戲更新新道具時查不到的維持原文
  // 並收集進未翻譯清單。任何一步失敗都退回原回應，不擋遊戲載入。
  // 注意：en/ui_en/data_en 是 ES module（/assets/*.js），由瀏覽器模組
  // 載入器抓取，不走 window.fetch/XHR，userscript 無法攔截改寫（也無法
  // 註冊同源 Service Worker），那三檔維持字典畫面替換；en 的 key→中文
  // 對照表備用在 translation/round21/en-key-zh.json（352 key 全命中）。
  const itemsStats = { fetch: 0, xhr: 0, replaced: 0, total: 0, failed: 0 };
  function isItemsUrl(url) {
    return /\/i18n\/en\/items\.json(?:[?#]|$)/.test(String(url || ''));
  }
  // 純函式（可獨立測試）：輸入解析後的 items 物件，回傳換好中文的新物件；
  // 形狀不符回傳 null。只換 n/d，其他欄位原樣保留；查不到字典的維持原文。
  // 同英文不同分類（道具名 vs UI 類型/怪物/技能）：扁平字典只能選一個，
  // 道具名依 ID 覆蓋，避免短劍類型變大駒短劍、鍬形蟲變硬角之類混淆。
  const ITEM_ID_NAME = {
    // 常用礦石寫死 ID 覆蓋（round117）：不依賴字典快取版本，
    // 舊快取字典 Fracon=鐵礦石 時搜尋池仍顯示正確中文。
    756: '神之金屬原石', 757: '鋁原石', 984: '神之金屬', 985: '鋁',
    998: '鐵', 999: '鋼鐵', 1002: '鐵礦石',
    1010: '強化武器金屬-級數一', 1011: '強化武器金屬-級數二',
    947: '硬角', 1213: '大駒短劍', 1214: '大駒短劍', 1215: '大駒短劍',
    1237: '魔短劍 闇噬', 1252: '卡塔勒拳刃', 1253: '卡塔勒拳刃',
    1504: '鐵錘', 1505: '鐵錘', 1506: '鐵錘', 1528: '聖錘 十字星', 1540: '聖錘 十字星',
    1607: '智慧魔杖', 1608: '智慧魔杖', 1609: '智慧魔杖', 1752: '火箭矢',
    1814: '秘拳套 閃光', 1816: '秘拳套 閃光', 1960: '瑪哪鞭子',
    2105: '鋼盾', 2106: '鋼盾', 2403: '長靴', 2404: '長靴',
    5054: '卡滋爆米花假髮', 5150: '活動帽', 5226: '夢想升空竹蜻蜓',
    7033: '毒魔菇芽孢', 13009: '古錠劍',
  };
  function translateItemsData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const out = {};
    let replaced = 0; let total = 0;
    for (const id of Object.keys(data)) {
      const v = data[id];
      if (!v || typeof v !== 'object' || typeof v.n !== 'string') return null;
      total++;
      const entry = { ...v };
      if (ITEM_ID_NAME[id]) { entry.n = ITEM_ID_NAME[id]; replaced++; }
      else if (DICT[v.n]) { entry.n = DICT[v.n]; replaced++; }
      else collectMissing(v.n);
      if (Array.isArray(v.d)) {
        entry.d = v.d.map((line) => {
          if (typeof line !== 'string') return line;
          if (DICT[line]) { replaced++; return DICT[line]; }
          collectMissing(line);
          return line;
        });
      }
      out[id] = entry;
    }
    if (!total) return null;
    itemsStats.replaced += replaced;
    itemsStats.total += total;
    return out;
  }
  window.__zhTwItemsIntercept = { stats: itemsStats, isItemsUrl, translateItemsData };

  // round103:不再攔截 fetch/XHR。抽獎 /api/rifa、販售 charsheet 都先
  // await items/loot 資料鏈;runtime clone+parse+new Response 與 bridge
  // __zh.items 雙重處理搶主執行緒/改回應,是兩畫面卡載入/凍結共同鏈。
  // items-en 源頭翻譯由 loader bridge patch2 負責;無 Dynamic 時 DOM 補翻。
  // 遊戲所有 fetch/XHR(含 /api/rifa)原樣直通,promise 不被我們延遲。
  // 1) DOM 文字替換
  // 輸入框裡玩家填的名字/ID 絕對不翻譯、不改動：永遠不碰 input/textarea 的
  // value，也不翻它們與 contenteditable 內部的文字；只翻 placeholder/title/
  // aria-label/alt 這類畫面標籤屬性（創角畫面 Name 欄位的 placeholder 照翻）。
  const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  // 迴圈防護：記住每個節點/屬性上次由我們寫入的譯文。MutationObserver
  // 回音或全頁重掃把同一節點再送進來時，現值就是我們寫的譯文，不再
  // 寫入——否則譯文包含原文（雙語關鍵字）或殘留外文詞的條目會被反覆
  // 重翻、越接越長或來回跳。遊戲把節點更新成新原文（現值≠上次譯文）照常翻譯，
  // 動態數字/內容更新不受影響。
  const WRITTEN_TEXT = new WeakMap();
  const WRITTEN_ATTR = new WeakMap();
  function isOwnEcho(current, lastWritten) {
    return lastWritten !== undefined && current.trim() === lastWritten.trim();
  }
  // 玩家名字節點結構保護（round81）：角色選擇卡/個人檔案是
  // 「名字」+「職業 · Base N · Job N」結構，名字節點獨立存在，
  // 不進字典/子字串/收集，永遠原樣。只認 Base+Job 同現的
  // 小卡片祖先（文字 < 160 字），不誤傷技能卡（只有 Lv）等 UI。
  function isPlayerNameNode(node) {
    const t = (node.nodeValue || '').trim();
    if (!t || t.length > 40) return false;
    if (/[.!?。！？:：;；,，、%·]/.test(t)) return false; // 名字不含句讀/分隔
    if (/\b(Base|Job|Lv)\b/.test(t)) return false; // 等級列本身照翻
    let el = node.parentNode;
    for (let depth = 0; el && depth < 4; depth++, el = el.parentNode) {
      if (el.nodeType !== Node.ELEMENT_NODE) continue;
      if (el.childElementCount > 12) continue; // round102:大容器(物品格)讀textContent是O(n^2),玩家小卡不會這麼多子元素
      const txt = el.textContent || '';
      if (txt.length > 160) continue;
      const m = txt.match(/Base\s*\d+\s*·\s*Job\s*\d+/);
      if (m && txt.indexOf(t) >= 0 && txt.indexOf(t) < m.index) return true;
    }
    return false;
  }
  // round102:opts.inOwnUi 由父層傳下,不再每節點 closest('[data-zh-tw-ui]');
  // opts.skipHidden 給點擊/按鍵補掃用:只掃看得見的面板,隱藏畫面(聊天/其他
  // 分頁)不重掃,按C/開抽獎不再全頁掃描卡住。Observer 新增節點照常全翻。
  function translateNode(node, opts) {
    const inOwnUi = !!(opts && opts.inOwnUi);
    if (node.nodeType === Node.TEXT_NODE) {
      if (inOwnUi) return;
      const cur = node.nodeValue;
      if (!cur) return;
      const p = node.parentNode;
      if (p && p.closest && p.closest('[data-zh-tw-ui]')) return;
      // Double XP 卡片時段標籤改台灣時間（round88，round137 修）：
      // chips 是純數字，必須在「無拉丁字母」提早返回之前檢查，
      // 否則永遠換不到。只限 dxp 卡片內，其他畫面相同時間不動。
      const chip = cur.length <= 16 ? DXP_CHIP_ZH[cur.trim()] : null;
      if (chip && p && p.closest && p.closest('.dxp-card, .dxp-wins')) {
        const wins = p.closest('.dxp-wins');
        if (wins && wins !== p) {
          dxpFixWins(wins); // 四個時段一起換算並依台灣時間排序
        } else if (!(p.dataset && p.dataset.zhTwDxp === cur.trim())) {
          const t = cur.replace(cur.trim(), chip);
          if (t !== cur && !isOwnEcho(cur, WRITTEN_TEXT.get(node))) {
            node.nodeValue = t;
            WRITTEN_TEXT.set(node, t);
            if (p.dataset) p.dataset.zhTwDxp = chip;
          }
        }
        return;
      }
      if (!/[A-Za-z\u00c0-\u00ff]/.test(cur)) return; // 無拉丁字母:譯文/數字,不跑後續檢查
      if (isPlayerNameNode(node)) return; // 玩家名字永遠不動
      if (isChatProtectedTextNode(node)) return; // 玩家聊天內容/名字不進通用管線
      if (isOwnEcho(cur, WRITTEN_TEXT.get(node))) return; // round103:先擋回音,不重跑 translate
      const t = translate(cur);
      if (t === cur) return;
      node.nodeValue = t;
      WRITTEN_TEXT.set(node, t);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const own = inOwnUi || (node.hasAttribute && node.hasAttribute('data-zh-tw-ui'))
      || (!opts && node.closest && node.closest('[data-zh-tw-ui]')); // 直接呼叫(Observer)才查祖先,遞迴靠傳遞
    if (own) return; // 自己的 UI 不翻
    if (opts && opts.skipHidden && node.classList && node.classList.contains('hidden')
      && node !== document.body) return;
    for (const attr of TRANSLATED_ATTRS) {
      const v = node.getAttribute && node.getAttribute(attr);
      if (v && /[A-Za-z\u00c0-\u00ff]/.test(v)) {
        const written = WRITTEN_ATTR.get(node) || {};
        if (isOwnEcho(v, written[attr])) continue; // round103:先擋回音
        const t = translate(v);
        if (t === v) continue;
        node.setAttribute(attr, t);
        written[attr] = t;
        WRITTEN_ATTR.set(node, written);
      }
    }
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SCRIPT' || tag === 'STYLE' || node.isContentEditable) return;
    const childOpts = { inOwnUi: own, skipHidden: !!(opts && opts.skipHidden) };
    node.childNodes.forEach((c) => translateNode(c, childOpts));
    // round137：整張 dxp 卡片一次插入時，確保四個時段換台灣時間並排序
    if (node.classList && node.classList.contains('dxp-wins')) dxpFixWins(node);
    else if (node.classList && node.classList.contains('dxp-card') && node.querySelector) {
      const w = node.querySelector('.dxp-wins');
      if (w) dxpFixWins(w);
    }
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

  // === 懶人模式：自動移動 ===
  // 座標閉迴路導航：一開啟自動移動就記錄當下小地圖座標為原點，
  // 隨便走在原點半徑7格圓內遊走；繞圈圈從中心往外7格、沿半徑7格圓周走，
  // 每 150ms 依目前座標與目標的 dx/dy 決定按哪個 WASD（斜向同時按兩鍵），
  // 到達（距離<=1）換新目標，不再用時間估算步數。讀不到座標才退回虛擬估算。
  // 黑色框框是障礙物：座標 0.7 秒沒變就脫困繞牆（退後→垂直繞行→再朝目標），
  // 同一物品至少繞行 2 次才放棄，不死死站在原地。
  // 移動速度因人而異：每格毫秒可在視窗調整（100-600ms，預設 300）。
  // 後台自動：切換分頁/視窗也繼續移動，不用一直看著。計時改走 Web Worker，
  // 避開背景分頁 setTimeout 節流；按鍵維持按住並定期重送 keydown 防漏接。
  // 取消勾選立即放鍵；使用者自己按 WASD 暫停讓路；輸入框聚焦不送鍵。
  // 遠離紅圈：掃 canvas 紅色像素聚類估怪物攻擊圈圓心/半徑，人物在圈內
  // 或邊緣就朝遠離圓心方向走出圈外，優先級高於隨便走。
  // 回主城自動關閉：左上角主城大標題「普隆德拉」出現（打完一場回城）就自己關掉。
  const AM_DIRS = {
    up: { key: 'w', code: 'KeyW', keyCode: 87, dx: 0, dy: -1 },
    left: { key: 'a', code: 'KeyA', keyCode: 65, dx: -1, dy: 0 },
    down: { key: 's', code: 'KeyS', keyCode: 83, dx: 0, dy: 1 },
    right: { key: 'd', code: 'KeyD', keyCode: 68, dx: 1, dy: 0 },
  };
  const AM_PERP = { up: ['left', 'right'], down: ['right', 'left'], left: ['down', 'up'], right: ['up', 'down'] };
  // 隨便走（使用者指定）：一開啟自動移動就記錄當下座標為原點，
  // 以圓形方式在原點半徑7格圓內隨機遊走（x²+y²<=49）；
  // 被閃怪/閃範圍推出圓外後走回圓內，不重新定原點（原點不漂移）。
  // 繞圈圈（使用者指定）：從中心往外加7格，沿半徑7格圓周繞圈。
  const AM_RANDOM_RANGE = 7; // 格數預設7，使用者可在面板填寫調整（1-30）
  const AM_CIRCLE_RANGE = 7;
  // 半徑N格圓周12個整數格點，依序繞圓周（上→右→下→左）；N=5時同舊固定圈
  function amCircleRing(N) {
    const pts = [], seen = new Set();
    for (let i = 0; i < 12; i++) {
      let a = -Math.PI / 2 + i * Math.PI / 6; if (a > Math.PI) a -= 2 * Math.PI;
      let bx = 0, by = -N, bs = Infinity;
      for (let x = -N; x <= N; x++) for (let y = -N; y <= N; y++) {
        if (!x && !y) continue;
        let da = Math.abs(Math.atan2(y, x) - a); if (da > Math.PI) da = 2 * Math.PI - da;
        const score = da * N + Math.abs(Math.hypot(x, y) - N) * 2;
        if (score < bs) { bs = score; bx = x; by = y; }
      }
      const k = bx + ',' + by;
      if (!seen.has(k)) { seen.add(k); pts.push([bx, by]); }
    }
    return pts;
  }
  const AM_CIRCLE_RING = amCircleRing(AM_CIRCLE_RANGE);
  function amRangeForMode(mode, range) {
    const v = range | 0;
    return v >= 1 ? Math.min(30, v) : 7;
  }
  // 解析座標文字：回傳 {x,y} 或 null（純函式，可測試）
  function amParseCoord(text) {
    if (!text) return null;
    const m = String(text).match(/\((\d{1,4})\s*,\s*(\d{1,4})\)/);
    return m ? { x: parseInt(m[1], 10), y: parseInt(m[2], 10) } : null;
  }
  // 純路徑規劃（可獨立測試）：next(pos, avoidDir) 回傳下一步方向名稱，
  // pos 為相對中心的座標；avoidDir 為卡住要避開的方向（可省略）
  function amPlanner(mode, range, rand) {
    const N = Math.max(1, Math.min(30, range | 0));
    const rnd = rand || Math.random;
    let legDir = null; let legLeft = 0;
    const inside = (x, y) => Math.abs(x) <= N && Math.abs(y) <= N;
    const insideCircle = (x, y) => x * x + y * y <= N * N; // 隨便走：原點半徑N圓內
    function randomNext(pos, avoid) {
      // 被閃怪/閃範圍推出原點半徑N圓外：先往原點走回圓內，不重新定原點
      if (!insideCircle(pos.x, pos.y)) {
        if (Math.abs(pos.x) >= Math.abs(pos.y)) return pos.x > 0 ? 'left' : 'right';
        return pos.y > 0 ? 'up' : 'down';
      }
      if (avoid && legDir === avoid) { legDir = null; legLeft = 0; }
      if (!legDir || legLeft <= 0) {
        let options = Object.keys(AM_DIRS).filter((d) =>
          d !== avoid && insideCircle(pos.x + AM_DIRS[d].dx, pos.y + AM_DIRS[d].dy));
        if (!options.length) options = Object.keys(AM_DIRS).filter((d) =>
          insideCircle(pos.x + AM_DIRS[d].dx, pos.y + AM_DIRS[d].dy));
        if (!options.length) return 'up'; // N>=1 時不會發生，保底
        legDir = options[Math.floor(rnd() * options.length)];
        legLeft = 1 + Math.floor(rnd() * N); // 一次走 1-N 格
      }
      const d = AM_DIRS[legDir];
      if (!insideCircle(pos.x + d.dx, pos.y + d.dy)) {
        legDir = null; legLeft = 0; // 碰到圓邊界轉向
        return randomNext(pos, avoid);
      }
      legLeft--;
      return legDir;
    }
    function circleNext(pos, avoid) {
      // 從中心往外7格到圓周，再沿半徑7格圓周順時針走（上→右→下→左）。
      if (pos.x === 0 && pos.y === 0) return avoid === 'up' ? 'right' : 'up';
      // 每步選最貼近半徑7、且順時針切線分量最大的方向，避免切線步進半徑漂移/來回震盪
      const tx = -pos.y, ty = pos.x;
      let best = null, bestScore = -Infinity;
      for (const name of Object.keys(AM_DIRS)) {
        if (name === avoid) continue;
        const d = AM_DIRS[name];
        const nx = pos.x + d.dx, ny = pos.y + d.dy;
        const radiusErr = Math.abs(nx * nx + ny * ny - N * N);
        const score = -radiusErr * 10 + (d.dx * tx + d.dy * ty);
        if (score > bestScore) { bestScore = score; best = name; }
      }
      return best || 'up';
    }
    return { next: mode === 'circle' ? circleNext : randomNext, range: N };
  }
  // 目標點規劃（純函式，可測試）：回傳相對中心的目標格座標
  function amTargetPlanner(mode, range, rand) {
    const N = Math.max(1, Math.min(30, range | 0));
    const rnd = rand || Math.random;
    let idx = 0;
    const ring = amCircleRing(N); // 繞圈圈：半徑N格圓周格點
    function nextTarget(pos, avoid, oldTarget) {
      // pos 超出範圍時先夾回範圍內再選目標（隨便走原點不漂移，目標仍在原點範圍，
      // 這裡保底：絕不回傳夾邊界的固定點，否則卡住換目標永遠同一個）
      const px = Math.max(-N, Math.min(N, pos.x));
      const py = Math.max(-N, Math.min(N, pos.y));
      const sameOld = (t) => oldTarget && t.x === oldTarget.x && t.y === oldTarget.y;
      // 卡住方向整軸避開：目標不得在卡住方向那一側（斜向也算），
      // 否則導航還是會按卡住的那個鍵，脫不了困
      const badDir = (t) => {
        if (!avoid || !AM_DIRS[avoid]) return false;
        const a = AM_DIRS[avoid];
        if (a.dx !== 0 && Math.sign(t.x - px) === a.dx) return true;
        if (a.dy !== 0 && Math.sign(t.y - py) === a.dy) return true;
        return false;
      };
      const inCircle = (t) => t.x * t.x + t.y * t.y <= N * N;
      const ok = (t) => Math.abs(t.x - px) + Math.abs(t.y - py) > 1 && !badDir(t) && !sameOld(t) &&
        (mode !== 'circle' ? inCircle(t) : ring.some((r) => r[0] === t.x && r[1] === t.y)); // 隨便走圓內、繞圈圈圓周
      if (mode === 'circle') {
        // 從中心往外7格，沿半徑7格圓周依序走格點繞圈
        for (let i = 0; i < ring.length; i++) {
          const t = ring[idx % ring.length]; idx++;
          const cand = { x: t[0], y: t[1] };
          if (ok(cand)) return cand;
        }
        // 圓周點全被避開/同舊目標：下方保底仍只選圓周點
      }
      // 隨便走：原點半徑N圓內隨機點，避開目前位置附近、卡住方向、舊目標
      for (let i = 0; mode !== 'circle' && i < 80; i++) {
        const t = { x: Math.floor(rnd() * (2 * N + 1)) - N, y: Math.floor(rnd() * (2 * N + 1)) - N };
        if (ok(t)) return t;
      }
      // 保底：選圓周/圓內點（隨便走不選方形角落，角落在圓外），必與舊目標不同
      // round124：保底不得無視 badDir（舊版保底第一個固定 [0,-N]、
      // 且不查卡住方向，卡牆換目標又選回牆那側，反覆頂左上牆角）；
      // 起始位置輪替，不永遠先選同一方向。
      const fallbacks = mode === 'circle' ? ring
        : [[0, -N], [N, 0], [0, N], [-N, 0], [0, 0]];
      const startAt = idx++ % fallbacks.length;
      for (let i = 0; i < fallbacks.length; i++) {
        const c = fallbacks[(startAt + i) % fallbacks.length];
        const t = { x: c[0], y: c[1] };
        if (!sameOld(t) && !badDir(t) && Math.abs(t.x - px) + Math.abs(t.y - py) > 1) return t;
      }
      return { x: px, y: py }; // 全在卡住方向：原地等，不再往牆選目標
    }
    return { nextTarget, range: N };
  }
  // 座標導航（純函式，可測試）：依 dx/dy 回傳要按的方向，差大的排前面；
  // dx、dy 都不為 0 時回傳兩鍵斜向走；avoid 方向若有替代就避開。
  // flip：座標軸與畫面方向相反時翻轉（RO 座標 y 往上增加，按 S 座標 y 變小）。
  // 由實際座標變化自動校準（見 amCalibrate），flipY 預設 true 符合 RO 慣例：
  // 目標 y 較大 = 往上走按 W，目標 y 較小 = 往下走按 S。
  function amNavDirs(pos, target, avoid, flip, exact, obstacles) {
    if (!target) return [];
    const fx = flip && flip.x; const fy = !flip || flip.y !== false;
    const dx = target.x - pos.x; const dy = target.y - pos.y;
    // exact（閃躲）要走到目標格本身；一般移動距離<=1 就算到達
    if (Math.abs(dx) + Math.abs(dy) <= (exact ? 0 : 1)) return [];
    const dirs = [];
    if (dx !== 0) dirs.push({ dir: (dx > 0) !== !!fx ? 'right' : 'left', diff: Math.abs(dx) });
    if (dy !== 0) dirs.push({ dir: (dy > 0) !== fy ? 'down' : 'up', diff: Math.abs(dy) });
    dirs.sort((a, b) => b.diff - a.diff);
    let out = dirs.map((d) => d.dir);
    if (avoid && out.indexOf(avoid) >= 0) {
      out = out.filter((d) => d !== avoid); // 卡住方向避開，靠另一軸繞
      if (!out.length) {
        // 只剩卡住方向：改走垂直方向脫困（朝中心那側），不再一直按卡住的鍵。
        // round124：pos 是地圖座標、方向是畫面方向，必須依 flip 換算；
        // 舊版 y 軸沒換算（座標 y>0 在畫面上方、朝中心該往下卻選 up），
        // 人在中心上方卡住時一直往上頂，是「愛卡左上」的來源之一。
        const perp = AM_PERP[avoid];
        const towardX = pos.x === 0 ? null : ((pos.x > 0) !== !!fx ? 'left' : 'right');
        const towardY = pos.y === 0 ? null : ((pos.y > 0) === fy ? 'down' : 'up');
        out = [avoid === 'up' || avoid === 'down' ? (towardX || perp[0]) : (towardY || perp[0])];
        if (perp.indexOf(out[0]) < 0) out = [perp[0]];
      }
    }
    // 已記錄的障礙格：下一步會撞上就先走另一軸繞過去
    if (obstacles && out.length) {
      const cellOf = (dir) => { const d = AM_DIRS[dir];
        return (pos.x + (fx ? -d.dx : d.dx)) + ',' + (pos.y + (fy ? -d.dy : d.dy)); };
      const blocked = out.filter((d) => obstacles[cellOf(d)] > Date.now());
      if (blocked.length && blocked.length < out.length) {
        // round124：已知障礙方向直接放掉，不再斜向兩鍵一起按把人
        // 釘在牆角（舊版 concat 仍按住撞牆鍵，沿牆滑進角落卡死）。
        out = out.filter((d) => blocked.indexOf(d) < 0);
      } else if (blocked.length === out.length) {
        const perp = AM_PERP[out[0]].filter((d) => !(obstacles[cellOf(d)] > Date.now()));
        if (perp.length) {
          // 垂直側優先朝中心（flip 換算），不固定 perp[0]（左/上偏向）
          const toward = out[0] === 'up' || out[0] === 'down'
            ? (pos.x === 0 ? null : ((pos.x > 0) !== !!fx ? 'left' : 'right'))
            : (pos.y === 0 ? null : ((pos.y > 0) === fy ? 'down' : 'up'));
          out = [perp.indexOf(toward) >= 0 ? toward : perp[0]];
        }
      }
    }
    return out;
  }
  const AM_OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  // 卡牆脫困（純函式，可測試）：退後 1 格 → 垂直繞行 2-3 格 → 往前穿過 → 朝目標導航。
  // attempt 0/1 兩次繞行走不同側，第二次繞更遠。
  function amMakeDetour(pos, target, stuckDir, attempt, flip) {
    const perp = AM_PERP[stuckDir] || ['left', 'right'];
    // 垂直側優先朝目標另一軸那側；第二次嘗試換另一側。
    // round124：diff 是地圖座標差、AM_DIRS 是畫面方向，選側必須依
    // flip 換算（舊版 y 軸反選：目標在座標上方卻往下繞，繞牆永遠
    // 繞錯邊再被導航拉回牆角）；無目標差時依 attempt 輪替，
    // 不固定 perp[0]（up 卡住永遠往左、right 卡住永遠往上）。
    const fx = flip && flip.x; const fy = !flip || flip.y !== false;
    let side = perp[(attempt || 0) % 2]; let sideFromTarget = false;
    if (target) {
      const horiz = stuckDir === 'up' || stuckDir === 'down';
      const diff = horiz ? target.x - pos.x : target.y - pos.y;
      if (diff !== 0) {
        const want = horiz ? Math.sign(diff) * (fx ? -1 : 1) : Math.sign(diff) * (fy ? -1 : 1);
        side = perp.find((d) => (horiz ? AM_DIRS[d].dx : AM_DIRS[d].dy) === want) || side;
        sideFromTarget = true;
      }
    }
    if (attempt > 0 && sideFromTarget) side = perp.find((d) => d !== side) || side;
    return { phase: 'back', dir: AM_OPP[stuckDir], perpDir: side,
      steps: 1, perpSteps: 2 + (attempt > 0 ? 1 : 0), fwdSteps: 3, from: { x: pos.x, y: pos.y },
      target: target ? { ...target } : null, attempt: attempt || 0, stuckDir };
  }
  // 依目前座標推進脫困階段，回傳要按的方向陣列；完成回傳 null。
  function amDetourDirs(pos, detour, flip) {
    if (!detour) return null;
    if (detour.corner) {
      const fx0 = flip && flip.x; const fy0 = !flip || flip.y !== false;
      const moved0 = (dir) => { const d = AM_DIRS[dir];
        return (pos.x - detour.from.x) * (fx0 ? -d.dx : d.dx)
             + (pos.y - detour.from.y) * (fy0 ? -d.dy : d.dy); };
      if (detour.phase === 'escape') {
        const total = detour.escapeDirs.reduce((n, d) => n + Math.max(0, moved0(d)), 0);
        // round124：斜退一軸也被擋（背後另一面牆）時，另一軸退滿
        // steps 就轉滑行，不等 total 湊滿 2*steps 或看門狗判定，
        // 避免在牆角斜退方向反覆頂牆。
        const oneAxisDone = detour.escapeDirs.some((d) => moved0(d) >= detour.steps) &&
          detour.escapeDirs.some((d) => moved0(d) <= 0);
        if (detour.escapeDirs.every((d) => moved0(d) >= detour.steps) || total >= detour.steps * 2 || oneAxisDone) {
          detour.phase = 'slide'; detour.from = { x: pos.x, y: pos.y };
        } else return detour.escapeDirs.slice(); // 斜退離開角落，不頂牆
      }
      if (detour.phase === 'slide') {
        if (moved0(detour.slideDir) >= detour.slideSteps) return null;
        return [detour.slideDir]; // 沿牆滑行繞過牆端
      }
      return null;
    }
    const fx = flip && flip.x; const fy = !flip || flip.y !== false;
    const moved = (dir) => { const d = AM_DIRS[dir];
      return (pos.x - detour.from.x) * (fx ? -d.dx : d.dx)
           + (pos.y - detour.from.y) * (fy ? -d.dy : d.dy); };
    if (detour.phase === 'back' && moved(detour.dir) >= detour.steps) {
      detour.phase = 'perp'; detour.from = { x: pos.x, y: pos.y };
    }
    if (detour.phase === 'perp' && moved(detour.perpDir) >= detour.perpSteps) {
      // 垂直繞開後再往原方向前進穿過牆邊，避免斜向導航把人拉回牆前打轉
      detour.phase = 'forward'; detour.from = { x: pos.x, y: pos.y };
    }
    if (detour.phase === 'forward' && moved(detour.stuckDir) >= detour.fwdSteps) return null;
    return [detour.phase === 'back' ? detour.dir
      : detour.phase === 'perp' ? detour.perpDir : detour.stuckDir];
  }
  // 脫困途中又卡住：退後卡住直接垂直繞；往前穿牆卡住代表牆更長，
  // 沿同側再垂直繞 2 格再試（最多延伸 3 次）；垂直卡住回傳 null 換側/放棄。
  function amDetourStuck(detour, pos) {
    if (!detour) return null;
    if (detour.corner) {
      if (detour.phase === 'escape') { // 斜退也被擋：直接沿牆滑行
        detour.phase = 'slide'; detour.from = { x: pos.x, y: pos.y }; return detour;
      }
      if (detour.phase === 'slide' && !detour.slideSwapped) { // 滑行撞牆：換另一面牆
        detour.slideSwapped = true;
        detour.slideDir = detour.escapeDirs.find((d) => d !== detour.slideDir) || detour.slideDir;
        detour.from = { x: pos.x, y: pos.y }; return detour;
      }
      return null;
    }
    if (detour.phase === 'back') {
      detour.phase = 'perp'; detour.from = { x: pos.x, y: pos.y }; return detour;
    }
    if (detour.phase === 'forward' && (detour.extensions || 0) < 3) {
      detour.extensions = (detour.extensions || 0) + 1;
      detour.phase = 'perp'; detour.perpSteps = 2; detour.from = { x: pos.x, y: pos.y };
      return detour;
    }
    return null;
  }
  // 直角牆角脫困（round85）：90 度角落兩面牆同時擋住斜向導航，
  // 一般繞牆的垂直側正好撞上另一面牆，會在角落反覆頂牆。
  // 牆角專用：先沿兩面牆的反方向斜退離開角落，再沿一面牆滑行繞過牆端，
  // 最後才回一般導航；第二次嘗試換另一面牆滑行。
  function amMakeCornerDetour(pos, target, blockedDirs, attempt, obstacles, flip) {
    const blocked = [...new Set((blockedDirs || []).filter((d) => AM_DIRS[d]))];
    if (blocked.length < 2) return null;
    const escapeDirs = blocked.map((d) => AM_OPP[d]);
    // 滑行方向：沿其中一面牆走（與該牆平行），優先選目標投影較小的軸，
    // 代表牆端較近；attempt>0 換另一面牆。
    let slideDir = escapeDirs[0];
    if (target) {
      const diffOf = (d) => Math.abs(AM_DIRS[d].dx ? target.x - pos.x : target.y - pos.y);
      slideDir = escapeDirs.slice().sort((a, b) => diffOf(a) - diffOf(b))[0];
    }
    if (attempt > 0) slideDir = escapeDirs.find((d) => d !== slideDir) || slideDir;
    if (obstacles) { // 滑行方向前方是已知障礙就換另一面牆滑
      const fx = flip && flip.x; const fy = !flip || flip.y !== false;
      const cellOf = (dir) => { const d = AM_DIRS[dir];
        return (pos.x + (fx ? -d.dx : d.dx)) + ',' + (pos.y + (fy ? -d.dy : d.dy)); };
      if (obstacles[cellOf(slideDir)] > Date.now()) {
        const alt = escapeDirs.find((d) => d !== slideDir && !(obstacles[cellOf(d)] > Date.now()));
        if (alt) slideDir = alt;
      }
    }
    return { corner: true, phase: 'escape', escapeDirs, slideDir,
      steps: 2, slideSteps: 3 + (attempt > 0 ? 2 : 0),
      from: { x: pos.x, y: pos.y }, target: target ? { ...target } : null,
      attempt: attempt || 0, blockedDirs: blocked, stuckDir: blocked[0] };
  }
  // 是否為牆角卡住：近期在同一位置附近、垂直兩方向都卡過。
  function amIsCornerStuck(history, pos, dir, now) {
    return (history || []).some((h) => now - h.at <= 12000 &&
      Math.abs(h.x - pos.x) + Math.abs(h.y - pos.y) <= 2 &&
      AM_PERP[dir] && AM_PERP[dir].indexOf(h.dir) >= 0);
  }
  // 單軸抖動：座標在 1-2 格之間來回跳（沿牆滑不過去/被推回），
  // 位置一直「有變」所以一般卡住偵測永遠不觸發，要另外判定。
  function amJitterStuck(cells, now) {
    const recent = (cells || []).filter((c) => now - c.at <= 3000);
    if (recent.length < 5) return false;
    const uniq = new Set(recent.map((c) => c.key));
    if (uniq.size > 2) return false;
    let alternations = 0;
    for (let i = 1; i < recent.length; i++) {
      if (recent[i].key !== recent[i - 1].key) alternations++;
    }
    return alternations >= 3;
  }
  // 撞牆反應門檻（round85）：依實際座標更新間隔自適應——走得快就早反應，
  // 走得慢不誤判。舊版固定 700ms 才脫困，撞牆後要頂牆近一秒。
  function amStuckThresholdMs(intervals) {
    const xs = (intervals || []).filter((x) => x > 30 && x < 2000).slice(-8).sort((a, b) => a - b);
    if (xs.length < 3) return 500;
    const median = xs[Math.floor(xs.length / 2)];
    return Math.max(300, Math.min(650, Math.round(median * 1.8)));
  }
  const AM_DIR_LABEL = { up: '上', down: '下', left: '左', right: '右' };
  // 畫面偏移（dx 右+、dy 下+，格）轉世界座標偏移；座標 y 依 flip 換算。
  function amScreenOffset(dxTiles, dyTiles, flip) {
    const fx = flip && flip.x; const fy = !flip || flip.y !== false;
    return { x: Math.round(dxTiles * (fx ? -1 : 1)), y: Math.round(-dyTiles * (fy ? 1 : -1)) };
  }
  // 紅圈像素分類（純函式，可測試）：2=強紅邊框，1=半透明紅填充，0=不是。
  // 截圖取樣：填充約 rgb(154,113,123)（高 R、低 G/B），邊框約 rgb(245,80,80)。
  function amRedZonePixel(r, g, b) {
    if (r >= 170 && r - g >= 60 && r - b >= 60) return 2;
    if (r >= 105 && r - g >= 20 && r - b >= 12 && g <= 200) return 1;
    return 0;
  }
  // 詩人光環排除（round110 使用者指定）：光環是以人物為中心的圓圈，
  // 會變顏色（綠/藍/紅），不要和攻擊紅圓/長條混在一起。判別：聚類
  // bbox 中心貼近人物中心、且是空心環（密度低，只有圈線沒有填充）；
  // 真正攻擊圈有半透明填充（密度高）不會被排除。部分被遮擋的弧：
  // 點幾乎都在同一半徑的環帶上且角度覆蓋大，也算光環。
  function amIsPlayerAuraRing(cluster, step, tilePx, cx, cy) {
    if (!cluster || cluster.length < 12) return false;
    let minX = 1e9; let maxX = -1e9; let minY = 1e9; let maxY = -1e9;
    const radii = []; const sectors = new Set();
    cluster.forEach((p) => {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      const dx = (p.x - cx) / tilePx; const dy = (p.y - cy) / (tilePx * 0.92);
      radii.push(Math.hypot(dx, dy));
      sectors.add(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 / 15 | 0);
    });
    const w = maxX - minX + step; const h = maxY - minY + step;
    if (w < tilePx * 2.2 || h < tilePx * 1.8) return false;
    const density = (cluster.length * step * step) / (w * h);
    if (density > 0.30) return false; // 有填充的是攻擊範圍，不是光環圈線
    const sorted = radii.slice().sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    if (med < 1.2 || med > 7) return false;
    const inBand = radii.filter((r) => Math.abs(r - med) <= 0.35).length;
    const bandFrac = inBand / radii.length;
    const offX = Math.abs((minX + maxX) / 2 - cx);
    const offY = Math.abs((minY + maxY) / 2 - cy);
    // 置中空心環：點集中在同一環帶（斜向長條密度也低但半徑分散，不排除）
    if (offX <= tilePx * 0.7 && offY <= tilePx * 0.7) return bandFrac >= 0.65;
    // 弧形殘段：同一環帶 + 角度覆蓋 >=150 度
    return bandFrac >= 0.8 && sectors.size >= 10;
  }
  // 光環環帶遮罩：光環圈線與真攻擊範圍相交時會黏成同一聚類，
  // 只靠聚類排除會把攻擊範圍一起丟掉。先找以人物為中心、角度覆蓋
  // 高的薄環帶；環內若是空心（填充佔比低）才遮掉環帶像素，
  // 有填充的攻擊圈（環內佔比高）不遮，聚類照常偵測。
  function amMaskPlayerAura(pts, step, tilePx, cx, cy) {
    const bins = new Map(); // binIdx(0.25格) -> {sectors:Set,count}
    const info = [];
    pts.forEach((p, key) => {
      const dx = (p.x - cx) / tilePx; const dy = (p.y - cy) / (tilePx * 0.92);
      const r = Math.hypot(dx, dy);
      info.push({ key, r });
      if (r < 1.8 || r > 7) return; // 光環半徑約3格；小半徑環帶多半是穿心長條
      const bi = Math.round(r / 0.25);
      if (!bins.has(bi)) bins.set(bi, { sectors: new Set(), count: 0 });
      const b = bins.get(bi); b.count++;
      b.sectors.add(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 / 15 | 0);
    });
    const maskRadii = [];
    bins.forEach((b, bi) => {
      if (b.sectors.size < 18 || b.count < 20) return; // 角度覆蓋 >=270 度
      const r = bi * 0.25;
      const inside = info.filter((e) => e.r < r - 0.5).length;
      const discPts = Math.PI * (r * tilePx) * (r * tilePx * 0.92) / (step * step);
      if (inside / Math.max(1, discPts) < 0.55) maskRadii.push(r);
    });
    if (!maskRadii.length) return 0;
    let removed = 0;
    info.forEach((e) => {
      if (maskRadii.some((r) => Math.abs(e.r - r) <= 0.35)) { pts.delete(e.key); removed++; }
    });
    return removed;
  }
  // 掃 canvas 紅色像素聚類找攻擊紅圈（純函式，可測試）：估圓心與半徑，
  // 回傳 [{x,y,rx,ry,dist}] 依人物深入程度排序（dist 為正規化距離，
  // <=1 在圈內）。血條/UI 紅靠尺寸與長寬比排除：紅圈直徑至少約 1.8 格、
  // 長寬比接近圓/橢圓，且要有強紅邊框像素（只有填充色不算，避免地形誤判）。
  function amFindRedZones(data, width, height, opts) {
    const o = opts || {};
    const step = Math.max(1, o.step || 3);
    const tilePx = Math.max(12, o.tilePx || 33);
    const cx = o.centerX != null ? o.centerX : width / 2;
    const cy = o.centerY != null ? o.centerY : height / 2;
    const pts = new Map(); // "gx,gy" -> {x,y,strong}
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        // 右上狀態面板、底部技能列是 UI 紅，不偵測
        if (x > width * 0.68 && y < height * 0.28) continue;
        if (x > width * 0.15 && x < width * 0.45 && y > height * 0.86) continue;
        const i = (y * width + x) * 4;
        if (data[i + 3] < 120) continue;
        const kind = amRedZonePixel(data[i], data[i + 1], data[i + 2]);
        if (!kind) continue;
        pts.set((x / step | 0) + ',' + (y / step | 0), { x, y, strong: kind === 2 });
      }
    }
    amMaskPlayerAura(pts, step, tilePx, cx, cy);
    const out = [];
    const seen = new Set();
    pts.forEach((start, key) => {
      if (seen.has(key)) return;
      const stack = [key]; seen.add(key); const cluster = [];
      let n = 0; let strong = 0; let sx = 0; let sy = 0;
      let minX = 1e9; let maxX = -1e9; let minY = 1e9; let maxY = -1e9;
      while (stack.length) {
        const k = stack.pop(); const p = pts.get(k); cluster.push(p);
        n++; sx += p.x; sy += p.y;
        if (p.strong) strong++;
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
        const gx = k.split(',')[0] | 0; const gy = k.split(',')[1] | 0;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const nk = (gx + dx) + ',' + (gy + dy);
          if (pts.has(nk) && !seen.has(nk)) { seen.add(nk); stack.push(nk); }
        }
      }
      if (amIsPlayerAuraRing(cluster, step, tilePx, cx, cy)) return; // 詩人光環
      const w = maxX - minX + step; const h = maxY - minY + step;
      // 血條是扁長條（高遠小於寬）、UI 圖示太小，都不是紅圈
      if (w < tilePx * 1.8 || h < tilePx * 1.4) return;
      if (w > tilePx * 16 || h > tilePx * 16) return;
      const aspect = w / h;
      if (aspect < 0.55 || aspect > 1.9) return;
      // 要有強紅邊框：邊框像素至少約一圈的 15%（部分被畫面裁掉也夠）
      if (strong * step < Math.PI * (w + h) / 2 * 0.15) return;
      // 填充密度：實心橢圓約 0.78，只有邊框環約 0.05-0.15，太稀疏是雜訊
      const density = (n * step * step) / (w * h);
      if (density < 0.04) return;
      // 圓心取 bbox 中心與像素重心平均（角色/特效遮擋時互相修正）
      const x = ((minX + maxX) / 2 + sx / n) / 2;
      const y = ((minY + maxY) / 2 + sy / n) / 2;
      const rx = w / 2; const ry = h / 2;
      const dist = Math.hypot((cx - x) / rx, (cy - y) / ry);
      out.push({ x, y, rx, ry, dist, tilePx, centerX: cx, centerY: cy });
    });
    out.sort((a, b) => a.dist - b.dist);
    return out;
  }
  // 紅圈逃離目標（純函式，可測試）：看到紅圓就遠離——人物在圈內/邊緣，
  // 或距圈邊 <=1.5格就主動退開，不等踩進去。沿遠離圓心的射線走到
  // 圈外再多 1.1 格；座標 y 依 flip 換算。
  // 人物在圓心附近方向不明時，往畫面下方走（半徑較短、較快出圈）。
  function amRedZoneEscape(zone, pos, flip) {
    if (!zone) return null;
    const tilePx = zone.tilePx || 33;
    let ox = (zone.centerX - zone.x) / tilePx; // 人物相對圓心的格數（畫面方向）
    let oy = (zone.centerY - zone.y) / (tilePx * 0.92);
    const rxT = zone.rx / tilePx; const ryT = zone.ry / (tilePx * 0.92);
    const edgeGapTiles = (zone.dist - 1) * Math.min(rxT, ryT);
    if (zone.dist > 1.08 && edgeGapTiles > 1.5) return null; // 夠遠不動作
    if (zone.dist < 0.12) { ox = 0; oy = ryT * 0.12; } // 圓心附近：往下逃
    const d = Math.hypot(ox / rxT, oy / ryT) || 0.12;
    const bx = ox / d; const by = oy / d; // 同射線上的圈邊界點（格）
    const bl = Math.hypot(bx, by) || 1;
    const scale = 1 + 1.1 / bl; // 圈外再多走 1.1 格
    let dx = Math.round(bx * scale - ox);
    let dy = Math.round(by * scale - oy);
    if (!dx && !dy) { // 圈邊主動退開至少1格，沿遠離圓心方向
      if (Math.abs(bx) >= Math.abs(by)) dx = bx >= 0 ? 1 : -1;
      else dy = by >= 0 ? 1 : -1;
    }
    const o = amScreenOffset(dx, dy, flip);
    return { x: pos.x + o.x, y: pos.y + o.y, redZone: true, kind: 'red' };
  }

  // 綠色長方形攻擊範圍（純函式，可測試）：2=亮綠邊框，1=半透明綠填充。
  // 截圖取樣：邊框約 rgb(124,249,91)，填充約 rgb(131,161,118)。
  function amGreenZonePixel(r, g, b) {
    if (g >= 200 && g - r >= 70 && g - b >= 70) return 2;
    if (g >= 125 && g - r >= 18 && g - b >= 25 && r >= 80) return 1;
    return 0;
  }
  // 聚類後用 PCA 估長方形長軸方向與半寬/半長；人物投影在範圍內才算。
  // 血條綠是扁長條且無大面積填充+亮綠邊框，靠尺寸/邊框/面積排除。
  function amFindGreenZones(data, width, height, opts) {
    const o = opts || {};
    const step = Math.max(1, o.step || 3);
    const tilePx = Math.max(12, o.tilePx || 33);
    const cx = o.centerX != null ? o.centerX : width / 2;
    const cy = o.centerY != null ? o.centerY : height / 2;
    const pts = new Map();
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (x > width * 0.68 && y < height * 0.28) continue;
        if (x > width * 0.15 && x < width * 0.45 && y > height * 0.86) continue;
        const i = (y * width + x) * 4;
        if (data[i + 3] < 120) continue;
        const kind = amGreenZonePixel(data[i], data[i + 1], data[i + 2]);
        if (!kind) continue;
        pts.set((x / step | 0) + ',' + (y / step | 0), { x, y, strong: kind === 2 });
      }
    }
    amMaskPlayerAura(pts, step, tilePx, cx, cy);
    const out = []; const seen = new Set();
    pts.forEach((start, key) => {
      if (seen.has(key)) return;
      const stack = [key]; seen.add(key); const cluster = [];
      let strong = 0; let minX = 1e9; let maxX = -1e9; let minY = 1e9; let maxY = -1e9;
      while (stack.length) {
        const k = stack.pop(); const p = pts.get(k); cluster.push(p);
        if (p.strong) strong++;
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        const gx = k.split(',')[0] | 0; const gy = k.split(',')[1] | 0;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const nk = (gx + dx) + ',' + (gy + dy);
          if (pts.has(nk) && !seen.has(nk)) { seen.add(nk); stack.push(nk); }
        }
      }
      if (amIsPlayerAuraRing(cluster, step, tilePx, cx, cy)) return; // 詩人光環
      const w = maxX - minX + step; const h = maxY - minY + step;
      if (Math.max(w, h) < tilePx * 2.2 || Math.min(w, h) < tilePx * 0.9) return;
      if (w > tilePx * 22 || h > tilePx * 22) return;
      if (strong * step < tilePx * 2) return; // 要有亮綠邊框
      const density = (cluster.length * step * step) / (w * h);
      if (density < 0.08) return;
      const mx = cluster.reduce((a, p) => a + p.x, 0) / cluster.length;
      const my = cluster.reduce((a, p) => a + p.y, 0) / cluster.length;
      let sxx = 0; let syy = 0; let sxy = 0;
      cluster.forEach((p) => { const dx = p.x - mx; const dy = p.y - my;
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      let ux = Math.cos(theta); let uy = Math.sin(theta);
      // 確保 u 是長軸（投影變異較大）
      const varU = sxx * ux * ux + 2 * sxy * ux * uy + syy * uy * uy;
      const varV = sxx * uy * uy - 2 * sxy * ux * uy + syy * ux * ux;
      if (varV > varU) { const t = ux; ux = -uy; uy = t; }
      const vx = -uy; const vy = ux; // 短軸（垂直長邊）
      const projU = cluster.map((p) => (p.x - mx) * ux + (p.y - my) * uy).sort((a, b) => a - b);
      const projV = cluster.map((p) => (p.x - mx) * vx + (p.y - my) * vy).sort((a, b) => a - b);
      const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * q)))];
      const halfLen = Math.max(Math.abs(pct(projU, 0.01)), Math.abs(pct(projU, 0.99)));
      const halfWid = Math.max(Math.abs(pct(projV, 0.01)), Math.abs(pct(projV, 0.99)));
      if (halfWid < tilePx * 0.45 || halfLen < tilePx * 1.1) return;
      const pu = (cx - mx) * ux + (cy - my) * uy;
      const pv = (cx - mx) * vx + (cy - my) * vy;
      const inside = Math.abs(pu) <= halfLen + tilePx * 0.3 &&
        Math.abs(pv) <= halfWid + tilePx * 0.3;
      out.push({ x: mx, y: my, ux, uy, vx, vy, halfLen, halfWid, pu, pv,
        inside, tilePx, centerX: cx, centerY: cy,
        depth: inside ? 1 - Math.abs(pv) / (halfWid + tilePx * 0.3) : -1 });
    });
    out.sort((a, b) => b.depth - a.depth);
    return out;
  }
  // 綠色範圍逃離：垂直長邊方向走出短邊外+1.1格（最近一側）。
  function amGreenZoneEscape(zone, pos, flip) {
    if (!zone || !zone.inside) return null;
    const tilePx = zone.tilePx || 33;
    const side = zone.pv >= 0 ? 1 : -1;
    const distPx = (zone.halfWid + tilePx * 0.3 - Math.abs(zone.pv)) + tilePx * 1.1;
    const dx = Math.round(zone.vx * side * distPx / tilePx);
    const dy = Math.round(zone.vy * side * distPx / (tilePx * 0.92));
    const o = amScreenOffset(dx || (zone.vx >= 0 ? 1 : -1), dy, flip);
    return { x: pos.x + o.x, y: pos.y + o.y, redZone: true, kind: 'green' };
  }

  // 長條型攻擊範圍（紅色長條/綠色長條都不能踩）：通用 PCA 聚類，
  // 長軸>=2.2格、短軸>=0.7格、長寬比>=1.8 才算長條（圓/方塊交給圈偵測）；
  // 血條太薄（短軸<0.7格）且長度不足，排除。人物投影在長條內（含0.3格邊緣）才逃。
  function amFindBarZones(data, width, height, opts, pixelFn, kind) {
    const o = opts || {};
    const step = Math.max(1, o.step || 4);
    const tilePx = Math.max(12, o.tilePx || 33);
    const cx = o.centerX != null ? o.centerX : width / 2;
    const cy = o.centerY != null ? o.centerY : height / 2;
    const pts = new Map();
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (x > width * 0.68 && y < height * 0.28) continue;
        if (x > width * 0.15 && x < width * 0.45 && y > height * 0.86) continue;
        const i = (y * width + x) * 4;
        if (data[i + 3] < 120) continue;
        const k = pixelFn(data[i], data[i + 1], data[i + 2]);
        if (!k) continue;
        pts.set((x / step | 0) + ',' + (y / step | 0), { x, y, strong: k === 2 });
      }
    }
    amMaskPlayerAura(pts, step, tilePx, cx, cy);
    const out = []; const seen = new Set();
    pts.forEach((start, key) => {
      if (seen.has(key)) return;
      const stack = [key]; seen.add(key); const cluster = [];
      let strong = 0;
      while (stack.length) {
        const kk = stack.pop(); const p = pts.get(kk); cluster.push(p);
        if (p.strong) strong++;
        const gx = kk.split(',')[0] | 0; const gy = kk.split(',')[1] | 0;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const nk = (gx + dx) + ',' + (gy + dy);
          if (pts.has(nk) && !seen.has(nk)) { seen.add(nk); stack.push(nk); }
        }
      }
      if (amIsPlayerAuraRing(cluster, step, tilePx, cx, cy)) return; // 詩人光環
      if (strong * step < tilePx * 1.5) return; // 要有強色邊框，血條/UI排除
      const mx = cluster.reduce((a, p) => a + p.x, 0) / cluster.length;
      const my = cluster.reduce((a, p) => a + p.y, 0) / cluster.length;
      let sxx = 0; let syy = 0; let sxy = 0;
      cluster.forEach((p) => { const dx = p.x - mx; const dy = p.y - my;
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      let ux = Math.cos(theta); let uy = Math.sin(theta);
      const varU = sxx * ux * ux + 2 * sxy * ux * uy + syy * uy * uy;
      const varV = sxx * uy * uy - 2 * sxy * ux * uy + syy * ux * ux;
      if (varV > varU) { const t = ux; ux = -uy; uy = t; }
      const vx = -uy; const vy = ux;
      const projU = cluster.map((p) => (p.x - mx) * ux + (p.y - my) * uy).sort((a, b) => a - b);
      const projV = cluster.map((p) => (p.x - mx) * vx + (p.y - my) * vy).sort((a, b) => a - b);
      const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * q)))];
      const halfLen = Math.max(Math.abs(pct(projU, 0.01)), Math.abs(pct(projU, 0.99)));
      const halfWid = Math.max(Math.abs(pct(projV, 0.01)), Math.abs(pct(projV, 0.99)));
      if (halfLen < tilePx * 1.1 || halfWid < tilePx * 0.35) return;
      if (halfLen / Math.max(1, halfWid) < 1.8) return; // 不是長條
      if (halfLen > tilePx * 14) return;
      const density = (cluster.length * step * step) / (4 * halfLen * halfWid);
      if (density < 0.25) return; // 長條填充/邊框密度，雜訊排除
      const pu = (cx - mx) * ux + (cy - my) * uy;
      const pv = (cx - mx) * vx + (cy - my) * vy;
      // 看到長條就遠離：踩到/邊緣，或距長邊 <=1.5格就主動退開
      const inside = Math.abs(pu) <= halfLen + tilePx * 0.3 &&
        Math.abs(pv) <= halfWid + tilePx * 1.5;
      out.push({ x: mx, y: my, ux, uy, vx, vy, halfLen, halfWid, pu, pv,
        inside, tilePx, centerX: cx, centerY: cy, kind: kind || 'bar',
        depth: inside ? 1 - Math.abs(pv) / (halfWid + tilePx * 1.5) : -1 });
    });
    out.sort((a, b) => b.depth - a.depth);
    return out;
  }
  // 長條逃離：垂直長邊、往最近短邊外走+1.1格，絕不沿長條走。
  function amBarZoneEscape(zone, pos, flip) {
    if (!zone || !zone.inside) return null;
    const tilePx = zone.tilePx || 33;
    const side = zone.pv >= 0 ? 1 : -1;
    const distPx = (zone.halfWid + tilePx * 0.3 - Math.abs(zone.pv)) + tilePx * 1.1;
    let dx = Math.round(zone.vx * side * distPx / tilePx);
    let dy = Math.round(zone.vy * side * distPx / (tilePx * 0.92));
    if (!dx && !dy) { if (Math.abs(zone.vx) >= Math.abs(zone.vy)) dx = zone.vx * side >= 0 ? 1 : -1; else dy = zone.vy * side >= 0 ? 1 : -1; }
    const o = amScreenOffset(dx, dy, flip);
    return { x: pos.x + o.x, y: pos.y + o.y, redZone: true, kind: zone.kind };
  }

  // 友方名牌遮罩（round119 使用者指定）：寵物下方有綠色名字（如♥獸人
  // 戰士）、詩人（人物）下方有名字，兩者都不是怪物，保持距離判斷忽略。
  // 寵物：偵測青綠色名牌文字帶（橫向文字簇），遮掉名牌上方2.6格的
  // 精靈區；怪物沒有這種名牌，不受影響。詩人：人物精靈高，中心1格
  // 排除不夠（頭髮/皮膚暖色在中心上方），改人物柱狀區排除。
  function amFriendlyMasks(data,width,height,step,tilePx,cx,cy){
    const masks=[{x0:cx-tilePx*1.15,x1:cx+tilePx*1.15,
      y0:cy-tilePx*2.3,y1:cy+tilePx*0.9}]; // 詩人/人物本體+下方名字
    const pts=[];
    for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
      const dx=(x-cx)/tilePx, dy=(y-cy)/(tilePx*0.92);
      if(Math.hypot(dx,dy)>6)continue;
      const i=(y*width+x)*4;if(data[i+3]<160)continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      // 青綠名牌字：g 明顯高於 r、b 介於其間（截圖約 #7fd8c8 類）
      if(g>=110&&g-r>=45&&b-r>=25&&g>=b-10)pts.push({x,y});
    }
    const used=new Set();
    pts.forEach((p,idx)=>{
      if(used.has(idx))return;
      const cl=[p];used.add(idx);
      for(let k=0;k<cl.length;k++)pts.forEach((q,j)=>{
        if(used.has(j))return;
        if(Math.abs(q.x-cl[k].x)<=tilePx*0.9&&Math.abs(q.y-cl[k].y)<=tilePx*0.45){
          used.add(j);cl.push(q);
        }
      });
      if(cl.length<8)return;
      const xs=cl.map((q)=>q.x),ys=cl.map((q)=>q.y);
      const x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs);
      const y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
      if(x1-x0<tilePx*0.8||y1-y0>tilePx*0.7)return; // 要橫向文字帶
      masks.push({x0:x0-tilePx*0.35,x1:x1+tilePx*0.35,
        y0:y0-tilePx*2.6,y1:y1+tilePx*0.3});
    });
    return masks;
  }
  // 怪群重心（round110）：暖色飽和精靈像素（粉/棕/紅怪物）重心，
  // 排除人物中心1格、友方名牌遮罩（寵物/詩人）與UI區。
  // 地形同色會誤判，僅供保持距離參考。
  function amMonsterCentroid(data,width,height,opts){
    const o=opts||{};const step=Math.max(1,o.step||4);const tilePx=Math.max(12,o.tilePx||33);
    const cx=o.centerX!=null?o.centerX:width/2, cy=o.centerY!=null?o.centerY:height/2;
    const masks=amFriendlyMasks(data,width,height,step,tilePx,cx,cy);
    let n=0,sx=0,sy=0,near=0,rx=0,ry=0;
    for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
      if(x>width*0.68&&y<height*0.28)continue;
      if(y>height*0.86)continue;
      if(masks.some((m)=>x>=m.x0&&x<=m.x1&&y>=m.y0&&y<=m.y1))continue;
      const dx=(x-cx)/tilePx, dy=(y-cy)/(tilePx*0.92);
      const d=Math.hypot(dx,dy); if(d<1||d>10)continue;
      const i=(y*width+x)*4;if(data[i+3]<160)continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      if(!(r>=90&&r>=g&&r-b>=25&&mx-mn>=35))continue;
      n++;sx+=dx;sy+=dy;
      if(d<=5)near++;
      const w=1/(d*d); rx+=dx/d*w; ry+=dy/d*w; // 近怪權重高：被包圍時指向最空方向
    }
    if(n<25)return null;
    return {dx:sx/n,dy:sy/n,count:n,nearCount:near,
      repel:{dx:rx,dy:ry,mag:Math.hypot(rx,ry)},
      dist:Math.hypot(sx/n,sy/n)};
  }
  // round133 使用者決定:移除 atlas patch 與怪座標精確讀,避怪
  // 退回 amMonsterCentroid 像素估算(暖色飽和精靈像素重心+
  // repel 最空方向,寵物/詩人名牌遮罩維持)。不再讀遊戲實例。
  // 避怪距離強制2格（使用者指定，round122追加）：不論怪群多寡
  // 一律2格，不再依近處怪像素放大到3.5~5格；不主動靠近。
  function amKeepDistTiles(centroid){
    return AM_KEEP_DIST_TILES;
  }
  // round130 使用者回報還是撞群怪。根因:(1)退避方向只看加權
  // 重心,群怪呈弧形/兩側包夾時往重心反方向退會撞上側翼怪;
  // repel 排斥向量(最空方向)舊版只在最近怪<0.3格才用。(2)退避
  // 步長常只退1格,群怪追上來又撞、來回震盪。
  // 修(round133 像素版維持):退避方向用 repel 最空方向;
  // 退避至少2格拉開。
  function amKeepDistDir(centroid){
    const r=centroid.repel; // 排斥向量指向近怪密集側,反方向最空
    if(r&&r.mag>0.01)return {ux:r.dx/r.mag,uy:r.dy/r.mag};
    const m=Math.hypot(centroid.dx,centroid.dy);
    if(m>0.01)return {ux:centroid.dx/m,uy:centroid.dy/m};
    const nd=centroid.nearestDir;
    if(nd&&Math.hypot(nd.dx,nd.dy)>0.01){const mm=Math.hypot(nd.dx,nd.dy);return {ux:nd.dx/mm,uy:nd.dy/mm};}
    return null;
  }
  function amKeepDistBack(centroid,keep){
    // 至少退2格:只退1格群怪立刻追上再撞;貼身時退更遠
    return Math.max(2,(keep-centroid.dist)+0.6);
  }
  // 提前退避(使用者指定):倖存者類怪持續湧向人物貼身,等進2格才退
  // 已被圍住。保持距離仍是2格,但觸發提前:最近怪進觸發圈就開始
  // 持續退避移動不停止,直到拉開到觸發圈外;怪越多提前越多。
  function amKeepDistTrigger(centroid,keep){
    return keep+((centroid.nearCount||0)>=200?0.8:0.5);
  }
  // 保持距離目標（使用者指定）：人物中心2格內不要有怪物，強制2格。
  // 怪群重心進2格就往反方向退到2格外；2格外不動作（不主動靠近）。
  const AM_KEEP_DIST_TILES=2;
  function amKeepDistanceTarget(centroid,pos,flip){
    if(!centroid)return null;
    const keep=amKeepDistTiles(centroid);
    const trigger=amKeepDistTrigger(centroid,keep);
    if(centroid.dist>=trigger)return null;
    const dir=amKeepDistDir(centroid); if(!dir)return null;
    const ux=dir.ux, uy=dir.uy;
    const back=amKeepDistBack(centroid,trigger);
    let mx=Math.round(-ux*back), my=Math.round(-uy*back);
    if(!mx&&!my){ if(Math.abs(ux)>=Math.abs(uy))mx=ux>0?-1:1; else my=uy>0?-1:1; }
    const o=amScreenOffset(mx,my,flip);
    if(!o.x&&!o.y)return null;
    return {x:pos.x+o.x,y:pos.y+o.y,keepDist:true,keepTiles:keep,
      nearCount:centroid.nearCount||0};
  }
  // 地圖座標版（round110 使用者指定抓遊戲地圖座標）：人物座標來自小地圖
  // DOM 文字「地圖名 (x, y)」（amReadCoord，自動移動導航已在用）；
  // 怪物座標不在 DOM（canvas 精靈），以人物座標為原點把怪群重心畫面
  // 偏移（格，flip 校準軸向）換算成怪群地圖座標，退避目標用絕對
  // 地圖座標，導航以實際座標閉迴路走到目標格；每300ms以新座標重算，
  // 怪群重心離人物座標>=2格才停。讀不到座標退回相對版。
  function amMonsterWorldCoord(centroid,coord,flip){
    if(!centroid||!coord)return null;
    const fx=flip&&flip.x, fy=!flip||flip.y!==false;
    return {x:coord.x+centroid.dx*(fx?-1:1), y:coord.y-centroid.dy*(fy?1:-1)};
  }
  function amKeepDistanceTargetCoord(centroid,coord,center,flip){
    if(!centroid||!coord||!center)return null;
    const keep=amKeepDistTiles(centroid);
    const trigger=amKeepDistTrigger(centroid,keep);
    if(centroid.dist>=trigger)return null;
    const dir=amKeepDistDir(centroid); if(!dir)return null;
    const monster=amMonsterWorldCoord(centroid,coord,flip);
    const ux=dir.ux, uy=dir.uy;
    const back=amKeepDistBack(centroid,trigger);
    let mx=Math.round(-ux*back), my=Math.round(-uy*back);
    if(!mx&&!my){ if(Math.abs(ux)>=Math.abs(uy))mx=ux>0?-1:1; else my=uy>0?-1:1; }
    const o=amScreenOffset(mx,my,flip);
    if(!o.x&&!o.y)return null;
    const abs={x:coord.x+o.x,y:coord.y+o.y};
    return {x:abs.x-center.x,y:abs.y-center.y,keepDist:true,absTarget:abs,
      keepTiles:keep,nearCount:centroid.nearCount||0,
      monsterCoord:{x:Math.round(monster.x),y:Math.round(monster.y)},distTiles:centroid.dist};
  }
  // 隨便走避怪（round122 使用者回報隨機走會撞怪物）：舊守衛只在怪密
  // （nearCount>=90）且選目標當下重選4次，稀疏怪照樣往怪方向選目標、
  // 走到保持距離觸發前已經撞上；走途中怪靠近也不取消目標。改：只要
  // 有怪群重心就判，目標朝怪方向（cos>0.15 且重心在6.5格內）、目標點
  // 落在怪群保持距離+1.5格內、或路徑線段穿過保持距離圈，都算不安全。
  function amWanderTargetUnsafe(centroid,pos,target,flip){
    if(!centroid||!pos||!target)return false;
    const tx=target.x-pos.x, ty=target.y-pos.y;
    const tl=Math.hypot(tx,ty); if(!tl)return false;
    const fx=flip&&flip.x, fy=!flip||flip.y!==false;
    const mx=centroid.dx*(fx?-1:1), my=-centroid.dy*(fy?1:-1); // 怪群相對人物（地圖座標）
    const keep=amKeepDistTrigger(centroid,amKeepDistTiles(centroid));
    const mDist=Math.hypot(mx,my);
    if(Math.hypot(tx-mx,ty-my)<keep+1.5)return true; // 目標點太靠近怪群
    const proj=Math.max(0,Math.min(1,(mx*tx+my*ty)/(tl*tl)));
    if(Math.hypot(mx-tx*proj,my-ty*proj)<keep&&proj>0)return true; // 路徑穿過保持圈
    if(mDist<6.5&&mDist>0&&(tx*mx+ty*my)/(tl*mDist)>0.15)return true; // 朝怪方向走
    return false;
  }
  // 選隨便走目標：最多試32個候選挑第一個安全的；全不安全且怪在6.5格
  // 內就原地等（保持距離會接手退避），不硬選一個往怪衝的目標。
  function amPickWanderTarget(planner,pos,avoidDir,oldTarget,centroid,flip){
    if(!planner)return {x:pos.x,y:pos.y};
    let prev=oldTarget, best=null, bestScore=-Infinity;
    for(let i=0;i<32;i++){
      const cand=planner.nextTarget(pos,avoidDir,prev);
      prev=cand;
      if(!centroid)return cand;
      if(!amWanderTargetUnsafe(centroid,pos,cand,flip))return cand;
      const fx=flip&&flip.x, fy=!flip||flip.y!==false;
      const mx=centroid.dx*(fx?-1:1), my=-centroid.dy*(fy?1:-1);
      const tx=cand.x-pos.x, ty=cand.y-pos.y, tl=Math.hypot(tx,ty)||1;
      const cos=(tx*mx+ty*my)/(tl*(Math.hypot(mx,my)||1));
      const score=Math.hypot(tx-mx,ty-my)-Math.max(0,cos)*4;
      if(score>bestScore){bestScore=score;best=cand;}
    }
    if(centroid&&centroid.dist<6.5)return {x:pos.x,y:pos.y,wanderWait:true};
    return best||{x:pos.x,y:pos.y};
  }
  // 回主城偵測（純函式，可測試）：左上角大標題精確等於「普隆德拉/Prontera」
  // 才算主城——小地圖野外地圖名「普隆德拉原野 (191, 128)」等不精確相等，
  // 不會誤判；小地圖在右上角，位置也不符合左上角。標題字體夠大，或同區
  // 有主城 UI 佐證（噴泉廣場/投票賺獎勵/百科），避免聊天等小字誤判。
  const AM_TOWN_MARKERS = ['噴泉廣場', 'Fountain Square', 'Praça da Fonte',
    '投票賺獎勵', 'Vote & earn', '百科', 'Wiki'];
  function amIsTownCandidate(candidates, viewport) {
    const vw = (viewport && viewport.width) || 0;
    const vh = (viewport && viewport.height) || 0;
    if (!vw || !vh || !candidates || !candidates.length) return false;
    const inTopLeft = (c, maxLeft, maxTop) => c && c.visible !== false &&
      c.left >= -4 && c.top >= -4 && c.left < vw * maxLeft && c.top < vh * maxTop &&
      c.width > 0 && c.height > 0;
    const hasMarker = candidates.some((c) => inTopLeft(c, 0.55, 0.5) &&
      AM_TOWN_MARKERS.some((m) => String(c.text || '').indexOf(m) >= 0));
    return candidates.some((c) => {
      const text = String(c.text || '').trim();
      if (text !== '普隆德拉' && text !== 'Prontera') return false;
      if (!inTopLeft(c, 0.4, 0.3)) return false;
      if (c.width < 40 || c.height < 16) return false; // 大標題，不是小字
      if (c.width > vw * 0.8 || c.height > vh * 0.4) return false; // 排除整頁容器
      return (c.fontSize || 0) >= 20 || hasMarker;
    });
  }
  // 主城狀態機（純函式，可測試）：在主城勾選啟用不會立刻被關（先記基準），
  // 野外→主城的轉換才關閉；偵測要持續一段時間才確認，避免載入畫面閃爍誤判。
  function amTownNext(phase, detected, pending, now, startedAt) {
    if (now - startedAt < 2500) { // 啟用後寬限期：只記基準，不關閉
      return { phase: detected ? 'town' : phase, pending: null, close: false };
    }
    const desired = detected ? 'town' : 'field';
    if (phase === desired) return { phase, pending: null, close: false };
    if (!pending || pending.detected !== detected) {
      return { phase, pending: { detected, since: now }, close: false };
    }
    const need = detected ? 600 : 1000;
    if (now - pending.since < need) return { phase, pending, close: false };
    return { phase: desired, pending: null, close: detected && phase === 'field' };
  }
  const am = {
    enabled: false, mode: 'random', range: 7, speed: 300, // speed = 每格毫秒，格數預設 7（面板可填）
    pos: { x: 0, y: 0 }, planner: null, timer: null, watchdog: null,
    pressed: null, pressedDirs: new Set(), navDirs: [], lastDir: null, userKeys: new Set(), paused: false, ui: null,
    center: null, origin: null, coord: null, coordEl: null, coordScanAt: 0,
    lastCoord: null, lastMoveAt: 0, lastPosKey: null, lastPosChangeAt: 0,
    avoidDir: null, stuckMsg: '', background: false, target: null, targetPlanner: null,
    centerSource: '', flip: { x: false, y: true }, // RO 座標 y 往上增加，自動校準可翻轉
    lastVirtualAt: 0,
    canvasOk: null,
    // 遠離紅圈：預設開，跟自動移動一起運作（自動移動沒開時不動作）
    avoidRed: true, redTarget: null, redScanAt: 0, barTarget: null, barScanAt: 0, keepDist: true, kdTarget: null, kdScanAt: 0, lastCentroid: null, lastCentroidAt: 0,
    detour: null, obstacles: {},
    townPhase: 'field', townPending: null, townScanAt: 0, startedAt: 0, closedReason: '',
    stuckHistory: [], posHistory: [], cornerAttempt: 0, coordIntervals: [], lastCoordChangeAt: 0, avoidFrom: null,
  };
  try {
    const saved = JSON.parse(localStorage.getItem('zhTwAutoMove') || '{}');
    if (saved.mode === 'circle' || saved.mode === 'random') am.mode = saved.mode;
    if (saved.range >= 1 && saved.range <= 30) {
      // dv=5 表示使用者在預設7版親自設定過，保留原值；
      // 舊預設5/10都不是使用者填的（格數框曾鎖定），一律回到預設7；
      // dv=4 的其他值是使用者填過的，保留。
      am.range = saved.dv === 5 ? saved.range | 0
        : (saved.range === 5 || saved.range === 10) ? 7 : saved.range | 0;
    }
    if (saved.speed >= 100 && saved.speed <= 600) am.speed = saved.speed | 0;
    if (saved.flip && typeof saved.flip === 'object') am.flip = { x: !!saved.flip.x, y: saved.flip.y !== false };
    if (typeof saved.avoidRed === 'boolean') am.avoidRed = saved.avoidRed;
  } catch (e) { /* ignore */ }
  function amSave() {
    try {
      localStorage.setItem('zhTwAutoMove',
        JSON.stringify({ mode: am.mode, range: am.range, speed: am.speed, dv: 5, flip: am.flip, avoidRed: am.avoidRed }));
    } catch (e) { /* ignore */ }
  }
  function amEffectiveRange() { return amRangeForMode(am.mode, am.range); }
  // 讀小地圖座標：快取元素，失效時節流重掃。只認短文字節點裡的 (x, y)，
  // 避免抓到道具說明等長文中的括號數字；偏好含地圖名的節點。
  function amReadCoord() {
    if (am.coordEl && am.coordEl.isConnected) {
      const c = amParseCoord(am.coordEl.textContent);
      if (c) return c;
      am.coordEl = null;
    }
    const now = Date.now();
    if (now - am.coordScanAt < 1000) return null;
    am.coordScanAt = now;
    if (!document.body || !document.createTreeWalker) return null;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let fallback = null;
    let node;
    while ((node = walker.nextNode())) {
      const t = node.nodeValue || '';
      if (t.length > 60 || t.indexOf('(') < 0) continue;
      const c = amParseCoord(t);
      if (!c) continue;
      const parent = node.parentElement;
      if (parent && parent.closest && parent.closest('[data-zh-tw-ui]')) continue;
      // 含中文地圖名（如「普隆德拉原野 (196, 172)」）優先認定為小地圖座標
      if (/[一-鿿]/.test(t)) { am.coordEl = parent; return c; }
      if (!fallback) fallback = { c, el: parent };
    }
    if (fallback) { am.coordEl = fallback.el; return fallback.c; }
    return null;
  }
  // 後台計時器：Web Worker 的 setTimeout 不受背景分頁節流影響；
  // Worker 建不起來（CSP 擋 blob 等）時退回一般 setTimeout。
  const amTimers = new Map();
  let amTimerSeq = 0;
  let amWorker = null;
  try {
    const src = 'onmessage=function(e){var d=e.data;setTimeout(function(){postMessage(d.id);},d.ms);};';
    amWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    amWorker.onmessage = (e) => {
      const cb = amTimers.get(e.data);
      if (cb) { amTimers.delete(e.data); cb(); }
    };
    amWorker.onerror = () => { amWorker = null; }; // 之後的新計時退回 setTimeout
  } catch (e) { amWorker = null; }
  function amSchedule(fn, ms) {
    const id = ++amTimerSeq;
    if (amWorker) {
      amTimers.set(id, fn);
      try { amWorker.postMessage({ id, ms }); return id; }
      catch (e) { amTimers.delete(id); amWorker = null; }
    }
    amTimers.set(id, setTimeout(() => { amTimers.delete(id); fn(); }, ms));
    return id;
  }
  function amCancel(id) {
    if (id == null) return;
    const v = amTimers.get(id);
    if (v != null && typeof v !== 'function') clearTimeout(v);
    amTimers.delete(id); // Worker 那邊到時回訊息也找不到 callback，不會執行
  }
  // 多目標送鍵：遊戲可能監聽 window / document / body / canvas 任一處，
  // 只派到單一目標（例如勾選後焦點所在的 checkbox）會被漏接而停在原地。
  let amKeyTargetsCache = null;
  let amKeyTargetsAt = 0;
  function amKeyTargets() {
    const now = Date.now();
    // 快取 1 秒：重送 keydown 每 80ms 都 querySelectorAll 全頁是無謂掃描；
    // body/canvas 換掉（isConnected=false）就立即重建，不漏接
    if (amKeyTargetsCache && now - amKeyTargetsAt < 1000 &&
        amKeyTargetsCache.every((t) => t === window || t === document || t.isConnected)) {
      const ae0 = document.activeElement;
      return ae0 && ae0 !== document.body && amKeyTargetsCache.indexOf(ae0) < 0
        ? amKeyTargetsCache.concat(ae0) : amKeyTargetsCache;
    }
    const targets = [window, document];
    if (document.body) targets.push(document.body);
    if (document.querySelectorAll) {
      document.querySelectorAll('canvas').forEach((c) => targets.push(c));
    }
    amKeyTargetsCache = targets;
    amKeyTargetsAt = now;
    const ae = document.activeElement;
    if (ae && ae !== document.body && targets.indexOf(ae) < 0) return targets.concat(ae);
    return targets;
  }
  function amKeyEvent(type, dir, repeat) {
    const d = AM_DIRS[dir];
    for (const target of amKeyTargets()) {
      const ev = new KeyboardEvent(type, {
        key: d.key, code: d.code, keyCode: d.keyCode, which: d.keyCode,
        bubbles: true, cancelable: true, repeat: !!repeat,
        view: window, composed: true,
      });
      // KeyboardEvent 建構子在部分瀏覽器忽略 keyCode/which，強制補上
      try {
        Object.defineProperty(ev, 'keyCode', { value: d.keyCode });
        Object.defineProperty(ev, 'which', { value: d.keyCode });
        Object.defineProperty(ev, 'charCode', { value: type === 'keypress' ? d.keyCode : 0 });
      } catch (e) { /* ignore */ }
      target.dispatchEvent(ev);
    }
    if (type === 'keydown') amKeyEvent('keypress', dir, repeat);
  }
  function amRelease() {
    if (am.resendTimer) { amCancel(am.resendTimer); am.resendTimer = null; }
    am.pressedDirs.forEach((dir) => amKeyEvent('keyup', dir));
    am.pressedDirs.clear();
    am.pressed = null; am.navDirs = [];
  }
  // 按住導航方向集合（可兩鍵斜向）：放掉不再需要的、按下新增的，
  // 已按住的維持不放（避免每步放鍵再按造成停頓/漏接），並定期重送 keydown。
  function amPressDirs(dirs) {
    const want = new Set(dirs);
    [...am.pressedDirs].forEach((dir) => {
      if (!want.has(dir)) { amKeyEvent('keyup', dir); am.pressedDirs.delete(dir); }
    });
    dirs.forEach((dir) => {
      if (!am.pressedDirs.has(dir)) { am.pressedDirs.add(dir); amKeyEvent('keydown', dir); }
    });
    am.pressed = dirs[0] || null;
    am.navDirs = dirs.slice();
    if (am.resendTimer) { amCancel(am.resendTimer); am.resendTimer = null; }
    if (!dirs.length) return;
    const resend = () => {
      if (!am.enabled || am.paused || am.userKeys.size > 0 || amInputFocused()) return;
      am.pressedDirs.forEach((dir) => amKeyEvent('keydown', dir, true));
      am.resendTimer = amSchedule(resend, 80);
    };
    am.resendTimer = amSchedule(resend, 80);
  }
  function amInputFocused() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || el.isContentEditable) return true;
    if (tag === 'INPUT' && !/^(checkbox|radio|button|range)$/i.test(el.type || '')) return true;
    return false;
  }
  // 記錄原點（中心）並重選目標：開啟自動移動當下、首次讀到座標、
  // 或傳送跳格時用。隨便走超出原點半徑7格圓外不呼叫這裡，原點不漂移。
  function amRecenter(coord, source) {
    am.center = coord;
    am.origin = coord;
    am.centerSource = source || '';
    am.pos = { x: 0, y: 0 };
    am.target = null;
    am.detour = null;
    am.redTarget = null;
    am.barTarget = null;
    am.kdTarget = null;
    am.planner = amPlanner(am.mode, amEffectiveRange());
    am.targetPlanner = amTargetPlanner(am.mode, amEffectiveRange());
    am.avoidDir = null;
  }
  // 方向校準：按著方向鍵時座標實際往哪變，與預期相反就翻轉該軸映射。
  // 例：按 S（down）座標 y 卻變大，代表 y 往下增加，flip.y 改 false。
  function amCalibrate(prev, coord) {
    if (!prev || !am.navDirs.length) return;
    const ddx = coord.x - prev.x; const ddy = coord.y - prev.y;
    let changed = false;
    am.navDirs.forEach((dir) => {
      const d = AM_DIRS[dir];
      if (d.dx !== 0 && ddx !== 0 && Math.sign(ddx) !== (am.flip.x ? -d.dx : d.dx)) {
        am.flip.x = !am.flip.x; changed = true;
      }
      if (d.dy !== 0 && ddy !== 0 && Math.sign(ddy) !== (am.flip.y ? -d.dy : d.dy)) {
        am.flip.y = !am.flip.y; changed = true;
      }
    });
    if (changed) { amSave(); am.target = null; } // 映射翻轉後重選目標重新導航
  }
  // 同步實際座標：記錄原點、校準。隨便走原點固定（開啟當下座標），
  // 超出原點半徑7格圓外不重新定原點，隨機目標仍在原點範圍內、走回去；
  // 只有座標瞬間跳格（傳送/換圖，單次跳 >40 格走路不可能）才重記原點。
  // 繞圈圈中心同樣固定（開啟當下座標），被推出圓周外走回半徑7圓周，不重新定中心。
  function amSyncCoord() {
    const coord = amReadCoord();
    if (!coord) { am.coord = null; return null; }
    if (!am.center) amRecenter(coord, '開啟後首次讀到座標（原點）');
    else if (am.lastCoord &&
        (Math.abs(coord.x - am.lastCoord.x) > 40 || Math.abs(coord.y - am.lastCoord.y) > 40)) {
      amRecenter(coord, '傳送跳格重新記錄原點');
      am.stuckMsg = '重新記錄原點';
    }
    amCalibrate(am.lastCoord, coord);
    am.coord = coord;
    am.pos = { x: coord.x - am.center.x, y: coord.y - am.center.y };
    if (!am.lastCoord || coord.x !== am.lastCoord.x || coord.y !== am.lastCoord.y) {
      const nowC = Date.now();
      if (am.lastCoordChangeAt) {
        am.coordIntervals.push(nowC - am.lastCoordChangeAt);
        if (am.coordIntervals.length > 8) am.coordIntervals.shift();
      }
      am.lastCoordChangeAt = nowC;
      am.lastCoord = coord;
      am.lastMoveAt = nowC;
      am.lastPosChangeAt = nowC;
      // round124：沿牆滑 1 格不清除避開方向（舊版座標一變就清，
      // 導航立刻又往牆按、滑回角落循環）；離開卡住點 2 格才清。
      if (am.avoidDir && !am.detour && (!am.avoidFrom ||
          Math.abs(am.pos.x - am.avoidFrom.x) + Math.abs(am.pos.y - am.avoidFrom.y) >= 2)) {
        am.avoidDir = null; am.avoidFrom = null; am.stuckMsg = '';
      }
    }
    return coord;
  }
  // 讀遊戲 canvas 像素（紅圈/綠圈閃躲用）。
  // 根因：遊戲是 PixiJS WebGL canvas，對它呼叫 getContext('2d') 回傳 null，
  // 舊版永遠讀不到像素，紅圈/綠圈偵測全部失效（只剩隨便走）。
  // 修法：在 requestAnimationFrame 回呼裡、遊戲同幀渲染後、瀏覽器合成前，
  // 用 drawImage 把 WebGL canvas 複製到離屏 2d canvas 再讀像素
  // （preserveDrawingBuffer=false 時只有這一刻緩衝區還有效）。
  // rAF 註冊順序：遊戲先註冊、我們後註冊，每幀都維持遊戲先渲染我們再擷取；
  // 若擷到空白（順序反了），延一幀重新註冊把順序翻過來。
  let amCanvasCache = null;
  let amCaptureOn = false;
  let amCaptureGen = 0;
  let amCaptureAt = 0;
  let amBlankStreak = 0;
  let amLastReorderAt = 0;
  const amOff = document.createElement('canvas');
  let amOffCtx = null;
  try { amOffCtx = amOff.getContext('2d', { willReadFrequently: true }); } catch (e) { amOffCtx = null; }
  function amGameCanvas() {
    let canvas = null; let best = 0;
    document.querySelectorAll('canvas').forEach((c) => {
      const area = (c.clientWidth || c.width) * (c.clientHeight || c.height);
      if (area > best) { best = area; canvas = c; }
    });
    return canvas && canvas.width && canvas.height ? canvas : null;
  }
  function amCaptureNow() {
    const canvas = amGameCanvas();
    if (!canvas || !amOffCtx) { am.canvasOk = false; return null; }
    // 閃躲關閉時只剩保持距離在用擷取：解析度降到 854 省幀數（2026-12-26 用戶選降頻方案）
    const scale = Math.min(1, (am.avoidRed ? 1280 : 854) / canvas.width);
    const w = Math.max(2, Math.round(canvas.width * scale));
    const h = Math.max(2, Math.round(canvas.height * scale));
    if (amOff.width !== w || amOff.height !== h) { amOff.width = w; amOff.height = h; }
    let img;
    try {
      amOffCtx.drawImage(canvas, 0, 0, w, h);
      img = amOffCtx.getImageData(0, 0, w, h);
    } catch (e) { am.canvasOk = false; return null; }
    // 空白檢查：抽樣像素全透明或全黑 = WebGL 緩衝區已被清掉
    let blank = true;
    const d = img.data;
    for (let i = 0; i < d.length; i += 4096) {
      if (d[i + 3] > 0 && (d[i] + d[i + 1] + d[i + 2]) > 12) { blank = false; break; }
    }
    if (blank) { am.canvasOk = false; return null; }
    am.canvasOk = true;
    const cssW = canvas.clientWidth || canvas.width;
    const tileCss = Math.max(20, Math.min(48, cssW / 46.5));
    amCanvasCache = { at: Date.now(), data: img.data, width: w, height: h,
      tilePx: tileCss * (w / cssW) };
    return amCanvasCache;
  }
  function amCaptureLoop(gen) {
    if (gen !== amCaptureGen) return; // 舊世代迴圈（重排順序後）直接結束
    if (!am.enabled) { amCaptureOn = false; return; }
    requestAnimationFrame(() => amCaptureLoop(gen));
    if (document.hidden) return;
    // 保持距離預設就在，擷取跟自動移動一起跑
    const now = Date.now();
    if (now - amCaptureAt < (am.avoidRed ? 120 : 500)) return; // 閃躲關閉降頻 500ms
    amCaptureAt = now;
    if (amCaptureNow()) { amBlankStreak = 0; return; }
    amBlankStreak++;
    if (amBlankStreak >= 3 && now - amLastReorderAt > 3000) {
      amLastReorderAt = now; amBlankStreak = 0;
      amCaptureGen++;
      const nextGen = amCaptureGen;
      setTimeout(() => {
        if (am.enabled && nextGen === amCaptureGen) {
          requestAnimationFrame(() => amCaptureLoop(nextGen));
        }
      }, 50);
    }
  }
  function amStartCapture() {
    if (amCaptureOn) return;
    amCaptureOn = true;
    const gen = ++amCaptureGen;
    setTimeout(() => {
      if (am.enabled && gen === amCaptureGen) requestAnimationFrame(() => amCaptureLoop(gen));
      else if (gen === amCaptureGen) amCaptureOn = false;
    }, 0);
  }
  function amCanvasImage() {
    const now = Date.now();
    if (amCanvasCache && now - amCanvasCache.at < (am.avoidRed ? 250 : 500)) return amCanvasCache;
    if (!am.avoidRed && amCanvasCache && now - amCanvasCache.at < 1000) return amCanvasCache; // 閃躲關閉不直接擷取，等迴圈 500ms 節奏
    if (am.enabled) amStartCapture();
    return amCaptureNow() || (amCanvasCache && now - amCanvasCache.at < 1000 ? amCanvasCache : null);
  }
  // 掃紅圈：人物在圈內/邊緣回傳逃離目標，不在圈內回傳 null，
  // canvas 讀不到/背景回傳 undefined（呼叫端維持原目標不亂清）。
  // 同一幀擷取畫面只掃一次：紅圈/綠圈掃描共用同一幀，
  // 依擷取時間戳 memo，避免重複全幀像素掃描造成卡頓
  let amScanMemo = { at: 0 };
  function amMemoScan(img, key, fn) {
    if (amScanMemo.at !== img.at) amScanMemo = { at: img.at };
    if (!(key in amScanMemo)) amScanMemo[key] = fn();
    return amScanMemo[key];
  }
  function amScanRedZone() {
    if (!am.avoidRed || document.hidden) return undefined;
    const img = amCanvasImage();
    if (!img) return undefined;
    const zones = amMemoScan(img, 'red', () => amFindRedZones(img.data, img.width, img.height,
      { step: 3, tilePx: img.tilePx }));
    for (const zone of zones) {
      const escape = amRedZoneEscape(zone, am.pos, am.flip);
      if (escape) return escape; // 深入程度最高的圈先逃
    }
    const greens = amMemoScan(img, 'green', () => amFindGreenZones(img.data, img.width, img.height,
      { step: 3, tilePx: img.tilePx }));
    for (const zone of greens) {
      const escape = amGreenZoneEscape(zone, am.pos, am.flip);
      if (escape) return escape; // 綠色長方形範圍同優先級閃躲
    }
    return null;
  }

  // 長條型範圍（紅/綠長條都不能踩）：踩到/邊緣回傳垂直短邊逃離目標。
  function amScanBarZone() {
    if (!am.avoidRed || document.hidden) return undefined;
    const img = amCanvasImage();
    if (!img) return undefined;
    const reds = amMemoScan(img, 'redbar', () => amFindBarZones(img.data, img.width, img.height,
      { step: 4, tilePx: img.tilePx }, amRedZonePixel, 'red-bar'));
    for (const zone of reds) {
      const escape = amBarZoneEscape(zone, am.pos, am.flip);
      if (escape) return escape;
    }
    const greens = amMemoScan(img, 'greenbar', () => amFindBarZones(img.data, img.width, img.height,
      { step: 4, tilePx: img.tilePx }, amGreenZonePixel, 'green-bar'));
    for (const zone of greens) {
      const escape = amBarZoneEscape(zone, am.pos, am.flip);
      if (escape) return escape;
    }
    return null;
  }
  function amScanKeepDist(){
    // round133:像素估算。背景分頁 canvas 不更新就不掃,維持原
    // 退避目標(呼叫端 kd 不變),不亂清。
    if(document.hidden)return undefined;
    const img=amCanvasImage(); if(!img)return undefined;
    const cent=amMemoScan(img,'cent',()=>amMonsterCentroid(img.data,img.width,img.height,{step:4,tilePx:img.tilePx}));
    am.lastCentroid=cent&&cent.count?cent:null; am.lastCentroidAt=Date.now();
    if(!cent||!cent.count)return null; // 像素判無怪:交回遊走
    // 有地圖座標用絕對座標閉迴路，讀不到退回相對估算
    if(am.coord&&am.center)return amKeepDistanceTargetCoord(cent,am.coord,am.center,am.flip);
    return amKeepDistanceTarget(cent,am.pos,am.flip);
  }
  function amStatus() {
    if (!am.ui || !am.ui.status) return;
    if (!am.enabled) { am.ui.status.textContent = am.closedReason || '未啟用'; return; }
    if (am.paused) { am.ui.status.textContent = '已暫停'; return; }
    // 短格式：「移動中 191,128 → 目標 191,189 下」；遠離紅圈優先顯示
    let txt = (am.barTarget ? '閃躲長條 ' : am.kdTarget ? '保持距離 ' : am.redTarget ? (am.redTarget.kind === 'green' ? '閃躲綠圈 ' : '遠離紅圈 ')  : am.detour ? '繞牆中 '
      : (am.background ? '後台移動中 ' : '移動中 '))
      + (am.coord ? am.coord.x + ',' + am.coord.y : '估算中');
    if (am.target) {
      txt += ' → 目標 ' + (am.center
        ? (am.center.x + am.target.x) + ',' + (am.center.y + am.target.y)
        : am.target.x + ',' + am.target.y);
    }
    if (am.navDirs.length) txt += ' ' + am.navDirs.map((d) => AM_DIR_LABEL[d]).join('+');
    if (am.avoidRed && am.canvasOk === false) txt += ' · 畫面讀不到';
    if (am.stuckMsg) txt += ' · ' + am.stuckMsg;
    if (am.ui.status.textContent !== txt) am.ui.status.textContent = txt; // 只在變化時寫 DOM
  }
  function amStep() {
    am.timer = null;
    if (!am.enabled) return;
    if (amCheckTown()) return; // 回主城：已自動關閉，不再移動
    if (am.paused || am.userKeys.size > 0 || amInputFocused()) {
      amRelease();
      am.lastMoveAt = Date.now(); // 暫停期間不算卡住
      am.lastPosChangeAt = Date.now();
      am.timer = amSchedule(amStep, 300);
      amStatus();
      return;
    }
    // 座標閉迴路：同步實際座標（定中心/校準，原點不漂移）；
    // 讀不到才用虛擬位置估算
    amSyncCoord();
    if (!am.targetPlanner) am.targetPlanner = amTargetPlanner(am.mode, amEffectiveRange());
    // 優先序（使用者指定）：長條範圍不能踩（踩到先垂直逃出）>
    // 1 閃怪保持距離（強制2格） 2 隨便走撞牆處理/遊走。
    // 保持距離不被紅圈或舊繞牆擋住；退避中目標不被隨便走換掉，
    // 繞牆只輔助走到退避目標。紅/綠圈閃躲在無退避需求時才接手。
    if (!am.avoidRed) {
      if (am.barTarget) { am.barTarget = null; am.target = null; }
    } else if (Date.now() - (am.barScanAt || 0) >= 200) {
      am.barScanAt = Date.now();
      const barEscape = amScanBarZone();
      if (barEscape) {
        const cur = am.barTarget;
        const moved = !cur ||
          Math.abs(barEscape.x - cur.x) + Math.abs(barEscape.y - cur.y) > 2;
        if (moved) am.detour = null;
        am.barTarget = barEscape; am.target = barEscape;
      } else if (barEscape === null && am.barTarget) {
        am.barTarget = null; am.target = null; am.kdScanAt = 0; // 已離開長條，立刻重判保持距離
      }
    }
    if (am.barTarget && am.pos.x === am.barTarget.x && am.pos.y === am.barTarget.y) {
      am.barTarget = null; am.target = null; am.barScanAt = 0; am.kdScanAt = 0;
    }
    if (!am.barTarget && Date.now() - am.kdScanAt >= (am.avoidRed ? 100 : 500)) { // 閃躲關閉時保持距離重判降頻 500ms 省幀數
      am.kdScanAt = Date.now();
      const kd = amScanKeepDist();
      if (kd) {
        const cur = am.kdTarget;
        const moved = !cur ||
          Math.abs(kd.x - cur.x) + Math.abs(kd.y - cur.y) > 2;
        if (moved) am.detour = null; // 新退避方向不被舊繞牆拖住
        am.kdTarget = kd; am.target = kd; am.redTarget = null;
      } else if (kd === null && am.kdTarget) {
        am.kdTarget = null; am.target = null; // 已保持安全距離外，交回隨便走
      }
    }
    // 遠離紅圈：每 200ms 掃畫面，人物在怪物攻擊紅圈內/邊緣
    // 就朝遠離圓心方向走出圈外+1格，出圈後恢復隨便走。
    // 背景 canvas 不更新時不掃，維持原逃離目標走到圈外。
    if (!am.barTarget && !am.kdTarget) {
      if (!am.avoidRed) {
        if (am.redTarget) { am.redTarget = null; am.target = null; }
      } else if (Date.now() - am.redScanAt >= 200) {
        am.redScanAt = Date.now();
        const escape = amScanRedZone();
        if (escape) {
          const cur = am.redTarget;
          const moved = !cur ||
            Math.abs(escape.x - cur.x) + Math.abs(escape.y - cur.y) > 2;
          if (moved) am.detour = null; // 新逃離方向不被舊繞牆拖住
          am.redTarget = escape; am.target = escape;
        } else if (escape === null && am.redTarget) {
          am.redTarget = null; am.target = null; // 已出圈，恢復隨便走
        }
      }
      // 走到逃離目標格：清掉讓下次掃描判斷（還在圈內會再往外逃一段）
      if (am.redTarget && am.pos.x === am.redTarget.x && am.pos.y === am.redTarget.y) {
        am.redTarget = null; am.target = null; am.redScanAt = 0;
      }
    }
    // 隨便走避怪（round122）：走途中怪靠近、現目標變不安全就立刻取消
    // 重選，不等保持距離觸發才退（那時已經撞上）。只用600ms內的新鮮
    // 重心，舊資料不誤取消。保持距離/閃躲目標不受影響（優先序不變）。
    const freshCent = (Date.now() - (am.lastCentroidAt || 0) < 600) ? am.lastCentroid : null;
    if (am.target && !am.barTarget && !am.redTarget && !am.kdTarget &&
        amWanderTargetUnsafe(freshCent, am.pos, am.target, am.flip)) {
      am.target = null; am.detour = null; // 舊繞牆是往舊目標的，一併取消
    }
    // 到達目標（距離<=1）或還沒目標：選新目標座標（紅圈目標不被覆蓋）。
    // 選點避開怪群方向（稀疏怪也避，不再只怪密時重選4次）。
    const reached = am.target && !am.barTarget && !am.redTarget && !am.kdTarget &&
      Math.abs(am.target.x - am.pos.x) + Math.abs(am.target.y - am.pos.y) <= 1;
    if (!am.target || reached) {
      am.target = amPickWanderTarget(am.targetPlanner, am.pos, am.avoidDir, am.target, freshCent, am.flip);
    }
    // 保持距離/閃躲優先不被繞牆蓋過（round122）：繞牆只輔助走到它當初
    // 的目標；退避目標已換（距離>2）就取消舊繞牆，直接朝退避目標導航。
    if (am.detour && (am.barTarget || am.redTarget || am.kdTarget)) {
      const esc = am.barTarget || am.kdTarget || am.redTarget;
      const dt = am.detour.target;
      if (!dt || Math.abs(dt.x - esc.x) + Math.abs(dt.y - esc.y) > 2) am.detour = null;
    }
    let dirs = am.detour ? amDetourDirs(am.pos, am.detour, am.flip) : null;
    if (am.detour && !dirs) { // 繞行完成，回到朝目標走
      // round124：不立刻清 avoidDir，離開卡住點2格才清（見 amSyncCoord），
      // 否則導航立刻又往原牆角按、脫困完成馬上再卡回去循環。
      am.detour = null; am.stuckMsg = '';
      am.lastPosChangeAt = Date.now();
    }
    if (!dirs) dirs = amNavDirs(am.pos, am.target, am.avoidDir, am.flip, !!(am.barTarget || am.redTarget || am.kdTarget), am.obstacles);
    am.lastDir = dirs[0] || am.lastDir;
    // 鍵盤：依 dx/dy 按住方向（斜向兩鍵），座標一變下個 tick 就修正方向
    amPressDirs(dirs);
    if (!am.coord && Date.now() - am.lastVirtualAt >= am.speed) {
      dirs.forEach((dir) => { // 虛擬斜向推進（依 flip 換算座標變化）
        am.pos.x += am.flip.x ? -AM_DIRS[dir].dx : AM_DIRS[dir].dx;
        am.pos.y += am.flip.y ? -AM_DIRS[dir].dy : AM_DIRS[dir].dy;
      });
      am.lastVirtualAt = Date.now();
      am.lastPosChangeAt = Date.now();
    }
    amStatus();
    am.timer = amSchedule(amStep, 120); // 座標輪詢節奏，方向修正更即時、移動更平滑
  }
  // 卡住看門狗：每 80ms 檢查位置，座標停止前進達自適應門檻（300-650ms）就脫困，
  // 不等步進計時（步進可能被節流或卡在同方向路段）。
  function amWatchdog() {
    am.watchdog = null;
    if (!am.enabled) return;
    am.watchdog = amSchedule(amWatchdog, 80); // 加密檢查，撞牆即時反應
    if (am.paused || am.userKeys.size > 0 || amInputFocused() || !am.lastDir) {
      am.lastPosChangeAt = Date.now();
      return;
    }
    amSyncCoord();
    const key = am.coord ? 'c' + am.coord.x + ',' + am.coord.y : 'v' + am.pos.x + ',' + am.pos.y;
    const nowMs = Date.now();
    if (key !== am.lastPosKey) {
      am.lastPosKey = key;
      am.lastPosChangeAt = nowMs;
      am.posHistory.push({ key, at: nowMs });
      am.posHistory = am.posHistory.filter((c) => nowMs - c.at <= 4000);
      // round124：沿牆滑 1 格不清除避開方向（舊版座標一變就清，
      // 導航立刻又往牆按、滑回角落循環）；離開卡住點 2 格才清。
      if (am.avoidDir && !am.detour && (!am.avoidFrom ||
          Math.abs(am.pos.x - am.avoidFrom.x) + Math.abs(am.pos.y - am.avoidFrom.y) >= 2)) {
        am.avoidDir = null; am.avoidFrom = null; am.stuckMsg = '';
      }
      // 單軸抖動（牆角沿牆滑不過去來回跳）：位置有變但沒進展，
      // 不等 700ms 不動，直接進脫困判定
      if (!amJitterStuck(am.posHistory, nowMs)) return;
      am.posHistory = [];
      am.jitterStuckFlag = true;
    }
    if (Date.now() - am.lastPosChangeAt >= amStuckThresholdMs(am.coordIntervals) || am.jitterStuckFlag) {
      am.jitterStuckFlag = false;
      // 卡牆脫困：記錄前方障礙格，退後→垂直繞行→再朝目標，不直接放棄
      const stuckDir = am.lastDir;
      const d = AM_DIRS[stuckDir];
      const ox = am.pos.x + (am.flip.x ? -d.dx : d.dx);
      const oy = am.pos.y + (am.flip.y ? -d.dy : d.dy);
      am.obstacles[ox + ',' + oy] = Date.now() + 60000;
      am.lastPosChangeAt = Date.now();
      am.lastMoveAt = Date.now();
      // 牆角判定：斜向兩鍵同時被擋、或近期垂直兩方向都卡過、或繞牆
      // 垂直側又撞牆（另一面牆）→ 直角牆角專用脫困，不反覆頂牆
      const navBlocked = (am.navDirs || []).filter((d) => AM_DIRS[d]);
      const cornerBlocked = navBlocked.length >= 2 ? navBlocked
        : amIsCornerStuck(am.stuckHistory, am.pos, stuckDir, Date.now())
          ? [stuckDir, (am.stuckHistory.find((h) => AM_PERP[stuckDir].indexOf(h.dir) >= 0) || {}).dir].filter(Boolean)
          : (am.detour && !am.detour.corner && am.detour.phase === 'perp')
            ? [am.detour.stuckDir, am.detour.perpDir] : null;
      // round124：同區近期卡住次數當 attempt，繞牆/牆角換側輪替，
      // 不再每次 attempt=0 永遠往同一側（左/上）繞進同一個牆角。
      const recentStuck = am.stuckHistory.filter((h) => Date.now() - h.at <= 20000 &&
        Math.abs(h.x - am.pos.x) + Math.abs(h.y - am.pos.y) <= 3).length;
      am.avoidFrom = { x: am.pos.x, y: am.pos.y };
      am.stuckHistory.push({ x: am.pos.x, y: am.pos.y, dir: stuckDir, at: Date.now() });
      am.stuckHistory = am.stuckHistory.filter((h) => Date.now() - h.at <= 15000);
      if (cornerBlocked && cornerBlocked.length >= 2 &&
          !(am.detour && am.detour.corner && am.detour.attempt >= 3)) {
        const attempt = (am.detour && am.detour.corner ? am.detour.attempt + 1 : recentStuck) % 4;
        // round124：兩面牆的障礙格都記錄（舊版只記 stuckDir 一格，
        // 脫困後導航又往另一面牆按）；滑行側避開已知障礙。
        cornerBlocked.forEach((bd) => { const dd = AM_DIRS[bd];
          am.obstacles[(am.pos.x + (am.flip.x ? -dd.dx : dd.dx)) + ',' +
            (am.pos.y + (am.flip.y ? -dd.dy : dd.dy))] = Date.now() + 60000; });
        const cd = amMakeCornerDetour(am.pos, am.target, cornerBlocked, attempt, am.obstacles, am.flip);
        if (cd) {
          am.detour = cd;
          am.avoidDir = stuckDir;
          am.stuckMsg = '牆角脫困';
          if (am.timer) { amCancel(am.timer); am.timer = null; }
          amRelease();
          amStatus();
          amStep();
          return;
        }
      }
      if (am.detour) {
        // 脫困途中又卡住：往前卡住沿同側再繞更遠，垂直卡住才結束換目標
        if (!amDetourStuck(am.detour, am.pos)) {
          am.detour = null;
          // 一般遊走脫困失敗：換新目標並避開卡住方向，不再朝同一牆角頂。
          // 保持距離/紅圈退避中不換隨機目標（閃怪優先），下次掃描重算退避。
          if (!am.barTarget && !am.redTarget && !am.kdTarget && am.targetPlanner) {
            // 卡牆換目標同樣避怪（round122），不換一個往怪衝的目標
            const cent = (Date.now() - (am.lastCentroidAt || 0) < 600) ? am.lastCentroid : null;
            am.target = amPickWanderTarget(am.targetPlanner, am.pos, stuckDir, am.target, cent, am.flip);
            am.avoidDir = stuckDir;
          }
          // 遠離紅圈中卡牆：不清逃離目標，下次掃描會重算方向繼續逃
        }
        am.stuckMsg = am.detour ? '繞牆中' : '卡住換目標';
      } else {
        // 一般移動卡牆也先繞行保留目標，繞不過再換目標
        am.detour = amMakeDetour(am.pos, am.target, stuckDir, recentStuck, am.flip);
        am.avoidDir = stuckDir;
        am.stuckMsg = '繞牆中';
      }
      if (am.timer) { amCancel(am.timer); am.timer = null; }
      amRelease();
      amStatus();
      amStep(); // 立即脫困，不等原步進
    }
  }
  // 掃頁面文字找左上角主城標題候選（精確「普隆德拉/Prontera」或主城 UI 佐證字）
  // 主城標題元素快取：全頁 TreeWalker + getComputedStyle 每 400ms 太貴，
  // 快取候選元素後只重驗快取；元素失效或每 5 秒才全頁重掃。
  let amTownEls = null;
  let amTownScanFullAt = 0;
  function amTownCandidateOf(parent, text) {
    if (!parent || !parent.getBoundingClientRect) return null;
    const tag = (parent.tagName || '').toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT') return null;
    if (parent.closest && parent.closest('[data-zh-tw-ui]')) return null;
    const rect = parent.getBoundingClientRect();
    let visible = rect.width > 0 && rect.height > 0;
    let fontSize = 0;
    try {
      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' ||
          parseFloat(style.opacity) === 0) visible = false;
      fontSize = parseFloat(style.fontSize) || 0;
    } catch (e) { /* ignore */ }
    return { text, left: rect.left, top: rect.top,
      width: rect.width, height: rect.height, fontSize, visible };
  }
  function amDetectTown() {
    if (!document.body) return false;
    const now = Date.now();
    const viewport = { width: window.innerWidth || 0, height: window.innerHeight || 0 };
    if (amTownEls && now - amTownScanFullAt < 5000) {
      const candidates = [];
      let alive = false;
      for (const el of amTownEls) {
        if (!el.isConnected) continue;
        alive = true;
        const text = (el.textContent || '').trim();
        if (!text || text.length > 50) continue;
        if (!(text === '普隆德拉' || text === 'Prontera' ||
              AM_TOWN_MARKERS.some((m) => text.indexOf(m) >= 0))) continue;
        const c = amTownCandidateOf(el, text);
        if (c) candidates.push(c);
      }
      if (alive) return amIsTownCandidate(candidates, viewport);
      amTownEls = null; // 快取全失效，落到全頁重掃
    }
    if (!document.createTreeWalker) return false;
    amTownScanFullAt = now;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const candidates = [];
    const els = [];
    let node;
    while ((node = walker.nextNode())) {
      const text = (node.nodeValue || '').trim();
      if (!text || text.length > 50) continue;
      const isTitle = text === '普隆德拉' || text === 'Prontera';
      const isMarker = !isTitle && AM_TOWN_MARKERS.some((m) => text.indexOf(m) >= 0);
      if (!isTitle && !isMarker) continue;
      const parent = node.parentElement;
      const c = amTownCandidateOf(parent, text);
      if (!c) continue;
      candidates.push(c);
      if (parent && els.indexOf(parent) < 0) els.push(parent);
    }
    amTownEls = els;
    return amIsTownCandidate(candidates, viewport);
  }
  // 回主城自動關閉：取消自動移動、放開按鍵、狀態列顯示原因
  function amCloseTown() {
    // 回主城清怪群重心/退避目標,主城商人/抽獎不受影響。
    am.lastCentroid = null; am.lastCentroidAt = 0;
    // 只停自動移動；閃躲勾選保留，下場勾自動移動就一起運作。
    am.redTarget = null; am.barTarget = null; am.kdTarget = null;
    am.target = null; am.detour = null; am.paused = false;
    if (am.ui && am.ui.chk) am.ui.chk.checked = false;
    amStop(false, '回主城，已關閉'); // amStop 內含放開按鍵
  }
  // 每 400ms 偵測一次主城標題；野外→主城轉換確認後自動關閉，回傳是否已關閉
  function amCheckTown() {
    if (!am.enabled) return false;
    const now = Date.now();
    if (now - am.townScanAt < 400) return false;
    am.townScanAt = now;
    const next = amTownNext(am.townPhase, amDetectTown(), am.townPending, now, am.startedAt);
    am.townPhase = next.phase;
    am.townPending = next.pending;
    if (!next.close) return false;
    amCloseTown();
    return true;
  }
  function amStart() {
    amStop(true);
    am.enabled = true;
    am.pos = { x: 0, y: 0 };
    // 一開啟自動移動就先記錄當下座標為原點，隨便走只在原點半徑7格圓內；
    // 當下讀不到座標就先 null，第一次讀到時以該座標為原點。
    am.center = amReadCoord();
    am.origin = am.center;
    am.centerSource = am.center ? '開啟自動移動當下座標（原點）' : '';
    am.coord = am.center;
    am.lastCoord = am.center;
    am.lastMoveAt = Date.now();
    am.lastPosKey = null;
    am.lastPosChangeAt = Date.now();
    am.avoidDir = null; am.stuckMsg = ''; am.lastDir = null;
    am.planner = amPlanner(am.mode, amEffectiveRange());
    am.target = null; am.targetPlanner = amTargetPlanner(am.mode, amEffectiveRange());
    am.canvasOk = null;
    am.redTarget = null; am.redScanAt = 0;
    am.barTarget = null; am.barScanAt = 0; am.kdTarget = null; am.kdScanAt = 0;
    am.detour = null; am.obstacles = {};
    am.lastVirtualAt = Date.now(); am.navDirs = [];
    am.closedReason = '';
    am.startedAt = Date.now();
    am.townPending = null;
    am.townScanAt = am.startedAt;
    // 勾選當下先記基準：在主城勾選不會立刻被關，打完一場回主城才關
    am.townPhase = amDetectTown() ? 'town' : 'field';
    amStatus();
    amStartCapture(); // WebGL 同幀擷取迴圈（紅圈/綠圈偵測靠它）
    amStep();
    if (!am.watchdog) am.watchdog = amSchedule(amWatchdog, 200);
  }
  function amStop(keepEnabled, reason) {
    if (am.timer) { amCancel(am.timer); am.timer = null; }
    if (am.watchdog) { amCancel(am.watchdog); am.watchdog = null; }
    if (am.resendTimer) { amCancel(am.resendTimer); am.resendTimer = null; }
    amRelease();
    am.townPending = null;
    if (!keepEnabled) {
      am.enabled = false;
      am.closedReason = reason || '';
    }
    amStatus();
  }
  // 使用者自己按 WASD（真實按鍵）時暫停，放開後恢復
  document.addEventListener('keydown', (e) => {
    if (!e.isTrusted) return;
    if (/^(KeyW|KeyA|KeyS|KeyD)$/.test(e.code || '')) {
      am.userKeys.add(e.code);
      am.paused = true;
      amRelease();
      amStatus();
    }
  }, true);
  document.addEventListener('keyup', (e) => {
    if (!e.isTrusted) return;
    if (am.userKeys.delete(e.code) && am.userKeys.size === 0) {
      amSchedule(() => { am.paused = false; am.lastMoveAt = Date.now(); amStatus(); }, 300);
    }
  }, true);
  // 使用者自己點遊戲畫面（真實滑鼠）時暫停讓路，2 秒後恢復；點我們 UI 不算
  document.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || !am.enabled) return;
    if (e.target && e.target.closest && e.target.closest('[data-zh-tw-ui]')) return;
    am.paused = true;
    amRelease();
    amStatus();
    amSchedule(() => { if (am.userKeys.size === 0) { am.paused = false; am.lastPosChangeAt = Date.now(); amStatus(); } }, 2000);
  }, true);
  // 後台自動：失焦/切換分頁不暫停，繼續送鍵移動。
  // 只清掉可能卡住的使用者按鍵狀態（按著 WASD 切走會漏接 keyup），避免誤判暫停。
  window.addEventListener('blur', () => {
    am.background = true;
    am.userKeys.clear();
    am.paused = false;
    amStatus();
  });
  window.addEventListener('focus', () => {
    am.background = document.hidden;
    if (am.userKeys.size === 0) am.paused = false;
    amStatus();
  });
  document.addEventListener('visibilitychange', () => {
    am.background = document.hidden;
    if (document.hidden) { am.userKeys.clear(); am.paused = false; }
    amStatus();
  });
  function amBuildUi() {
    const wrap = document.createElement('div');
    wrap.setAttribute('data-zh-tw-ui', '1'); // 翻譯器不改動此 UI
    // 放在右下角橫列容器內（懶人模式在未翻譯按鈕右邊、往下補位到底部），面板往上/往左展開
    wrap.style.cssText = 'font-size:15px;color:#fff;display:flex;flex-direction:column;align-items:flex-end';
    const btn = document.createElement('button');
    btn.textContent = '懶人模式';
    btn.style.cssText = 'font-size:15px;padding:7px 14px;opacity:.85;background:#5b3a8e;color:#fff;border:1px solid #b79ced;border-radius:6px;cursor:pointer';
    const panel = document.createElement('div');
    panel.style.cssText = 'display:none;margin-bottom:8px;padding:14px 16px;background:rgba(24,18,38,.94);border:1px solid #b79ced;border-radius:10px;line-height:2.1;min-width:260px;font-size:15px';
    const title = document.createElement('div');
    title.textContent = '懶人模式 · 自動移動';
    title.style.cssText = 'font-weight:bold;margin-bottom:2px';
    const row1 = document.createElement('label');
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.style.cssText = 'width:20px;height:20px;vertical-align:middle';
    row1.appendChild(chk);
    row1.appendChild(document.createTextNode(' 自動移動'));
    const row2 = document.createElement('label');
    row2.appendChild(document.createTextNode('格數 '));
    const num = document.createElement('input');
    num.type = 'text'; num.inputMode = 'numeric'; num.min = '1'; num.max = '30'; // type=text 才在遊戲 cursor 例外清單內(round118)
    num.value = String(amEffectiveRange());
    num.disabled = false; // 主城/野外都可填寫格數（round119）
    num.title = am.mode === 'random' ? '隨便走：原點半徑格數圓內（預設5）' : '繞圈圈：中心往外格數圓周（預設5）';
    num.style.cssText = 'width:84px;font-size:18px;padding:6px 8px;text-align:center;border-radius:6px';
    // 遊戲 html.ro-cur *{cursor:none!important} 只例外 text/無 type/textarea，
    // number/search 不在例外內，滑鼠移上去會消失；inline !important 強制文字游標。
    num.style.setProperty('cursor', 'text', 'important');
    row2.appendChild(num);
    const rangeNote = document.createTextNode(am.mode === 'random' ? ' 格（原點半徑）' : ' 格（中心往外）');
    row2.appendChild(rangeNote);
    const rowSpeed = document.createElement('label');
    rowSpeed.appendChild(document.createTextNode('速度 '));
    const speed = document.createElement('input');
    speed.type = 'range'; speed.min = '100'; speed.max = '600'; speed.step = '25';
    speed.value = String(am.speed);
    speed.style.cssText = 'width:130px;vertical-align:middle;height:24px';
    const speedVal = document.createElement('span');
    speedVal.textContent = am.speed + 'ms/格';
    rowSpeed.appendChild(speed);
    rowSpeed.appendChild(speedVal);
    const row3 = document.createElement('div');
    const radios = {};
    [['random', '隨便走'], ['circle', '繞圈圈']].forEach(([value, label]) => {
      const lab = document.createElement('label');
      lab.style.cssText = 'margin-right:10px';
      const r = document.createElement('input');
      r.type = 'radio'; r.name = 'zhTwAutoMoveMode'; r.value = value;
      r.checked = am.mode === value;
      r.style.cssText = 'width:18px;height:18px;vertical-align:middle';
      radios[value] = r;
      lab.appendChild(r);
      lab.appendChild(document.createTextNode(' ' + label));
      row3.appendChild(lab);
    });
    const rowRed = document.createElement('label');
    const redChk = document.createElement('input');
    redChk.type = 'checkbox'; redChk.checked = am.avoidRed;
    redChk.style.cssText = 'width:20px;height:20px;vertical-align:middle';
    rowRed.appendChild(redChk);
    const redDot = document.createElement('span');
    redDot.textContent = ' ●';
    redDot.style.cssText = 'color:#ff5050';
    rowRed.appendChild(redDot);
    rowRed.appendChild(document.createTextNode(' 閃躲範圍（紅圈/綠色）'));
    const note = document.createElement('div');
    note.textContent = '後台自動：切換分頁/視窗也會繼續移動，不用一直看著';
    note.style.cssText = 'opacity:.8';
    const status = document.createElement('div');
    status.style.cssText = 'opacity:.8';
    panel.appendChild(title);
    panel.appendChild(row1);
    panel.appendChild(document.createElement('br'));
    panel.appendChild(row2);
    panel.appendChild(document.createElement('br'));
    panel.appendChild(rowSpeed);
    panel.appendChild(row3);
    panel.appendChild(rowRed);
    panel.appendChild(document.createElement('br'));
    // round133:atlas patch 移除,自動拿遺物/寶箱勾選一併移除
    const rowReserve = document.createElement('label');
    const reserveChk = document.createElement('input');
    reserveChk.type = 'checkbox'; reserveChk.checked = brState.enabled;
    reserveChk.style.cssText = 'width:20px;height:20px;vertical-align:middle';
    rowReserve.appendChild(reserveChk);
    rowReserve.appendChild(document.createTextNode(' 背包保留清單'));
    panel.appendChild(rowReserve);
    panel.appendChild(document.createElement('br'));
    reserveChk.addEventListener('change', () => {
      brState.enabled = reserveChk.checked;
      brSave();
      if (brState.enabled) brScan();
    });
    const rowAutoOpen = document.createElement('label');
    const autoOpenChk = document.createElement('input');
    autoOpenChk.type = 'checkbox'; autoOpenChk.checked = brState.autoOpen !== false;
    autoOpenChk.style.cssText = 'width:20px;height:20px;vertical-align:middle';
    rowAutoOpen.appendChild(autoOpenChk);
    rowAutoOpen.appendChild(document.createTextNode(' 背包進局自動選取'));
    panel.appendChild(rowAutoOpen);
    panel.appendChild(document.createElement('br'));
    autoOpenChk.addEventListener('change', () => {
      brState.autoOpen = autoOpenChk.checked;
      brSave();
    });
    panel.appendChild(note);
    // round135:懶人模式 JS 勾選已刪除,9 個本體預設全 patch。
    // status 元素保留供內部更新,不掛上畫面。
    wrap.appendChild(panel);
    wrap.appendChild(btn);
    am.ui = { wrap, btn, panel, chk, num, speed, speedVal, radios, status, redChk };
    btn.addEventListener('click', () => {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
    chk.addEventListener('change', () => {
      if (chk.checked) amStart(); else amStop();
    });
    num.addEventListener('keydown', (e) => e.stopPropagation());
    num.addEventListener('change', () => {
      let v = parseInt(num.value, 10);
      if (!(v >= 1)) v = 1;
      if (v > 30) v = 30;
      num.value = String(v);
      am.range = v;
      amSave();
      if (am.enabled) amStart(); // 以目前位置重新定中心
    });
    speed.addEventListener('input', () => {
      am.speed = Math.max(100, Math.min(600, parseInt(speed.value, 10) || 300));
      speedVal.textContent = am.speed + 'ms/格';
      amSave(); // 速度即時生效，不重新定中心
    });
    Object.values(radios).forEach((r) => r.addEventListener('change', () => {
      if (r.checked) {
        am.mode = r.value;
        amSave();
        num.value = String(amEffectiveRange());
        num.disabled = false;
        num.title = am.mode === 'random' ? '隨便走：原點半徑格數圓內（預設5）' : '繞圈圈：中心往外格數圓周（預設5）';
        rangeNote.textContent = am.mode === 'random' ? ' 格（原點半徑）' : ' 格（中心往外）';
        if (am.enabled) amStart(); // 切換模式重新開啟：以當下座標重記原點
      }
    }));
    redChk.addEventListener('change', () => {
      am.avoidRed = redChk.checked;
      amSave();
      am.redTarget = null; am.redScanAt = 0; // 立即依新勾選重掃
      if (!am.avoidRed && am.enabled && am.target && am.target.redZone) am.target = null;
      amStatus();
    });
    amStatus();
    return wrap;
  }
  window.__zhTwAutoMove = {
    start: amStart, stop: () => amStop(), planner: amPlanner, parseCoord: amParseCoord,
    targetPlanner: amTargetPlanner, navDirs: amNavDirs,
    makeDetour: amMakeDetour, detourDirs: amDetourDirs, detourStuck: amDetourStuck,
    makeCornerDetour: amMakeCornerDetour, isCornerStuck: amIsCornerStuck, jitterStuck: amJitterStuck,
    stuckThresholdMs: amStuckThresholdMs,
    isTownCandidate: amIsTownCandidate, townNext: amTownNext,
    redZonePixel: amRedZonePixel, findRedZones: amFindRedZones, redZoneEscape: amRedZoneEscape,
    greenZonePixel: amGreenZonePixel, findGreenZones: amFindGreenZones, greenZoneEscape: amGreenZoneEscape,
    findBarZones: amFindBarZones, barZoneEscape: amBarZoneEscape, isPlayerAuraRing: amIsPlayerAuraRing,
    monsterCentroid: amMonsterCentroid, keepDistanceTarget: amKeepDistanceTarget, keepDistTiles: amKeepDistTiles,
    monsterWorldCoord: amMonsterWorldCoord, keepDistanceTargetCoord: amKeepDistanceTargetCoord,
    wanderTargetUnsafe: amWanderTargetUnsafe, pickWanderTarget: amPickWanderTarget,
    screenOffset: amScreenOffset, rangeForMode: amRangeForMode, randomRange: AM_RANDOM_RANGE,
    state: () => ({
      enabled: am.enabled, mode: am.mode, range: am.range, effectiveRange: amEffectiveRange(), speed: am.speed,
      target: am.target,
      canvasOk: am.canvasOk,
      avoidRed: am.avoidRed, redTarget: am.redTarget,
      pos: { ...am.pos }, coord: am.coord, center: am.center, origin: am.origin,
      avoidDir: am.avoidDir, pressed: am.pressed, pressedDirs: [...am.pressedDirs], navDirs: am.navDirs.slice(), lastDir: am.lastDir,
      stuckMsg: am.stuckMsg, detour: am.detour, obstacles: { ...am.obstacles }, background: am.background, centerSource: am.centerSource, flip: { ...am.flip },
      townPhase: am.townPhase, closedReason: am.closedReason,
    }),
  };
  // === 懶人模式結束 ===

  // === antibot 快速檢查怪物英文名標籤（round89）===
  // 格子 canvas 無怪物 id；用遊戲自己的 sprite 圖集把題目池 14 隻
  // 以相同公式畫參考圖做像素比對，認出才標英文名。只標名字，
  // 絕不自動點擊/作答；認不出不標、不猜。
  // round145:標籤改中文在上、英文在下(全大寫加括號),中文用字典
  // twRO 名;題目「點那隻 綠棉蟲」與選項同語言,不必再對照英文。
  const AB_POOL = [
    ['poring', 'Poring', '波利'], ['lunatic', 'Lunatic', '瘋兔'],
    ['fabre', 'Fabre', '綠棉蟲'], ['rocker', 'Rocker', '搖滾蝗蟲'],
    ['drops', 'Drops', '土波利'], ['poporing', 'Poporing', '波波利'],
    ['spore', 'Spore', '魔菇'], ['hornet', 'Hornet', '蜂兵'],
    ['smokie', 'Smokie', '狸貓'], ['yoyo', 'Yoyo', '溜溜猴'],
    ['creamy', 'Creamy', '克瑞米'], ['mandragora', 'Mandragora', '曼陀蘿魔花'],
    ['skeleton', 'Skeleton', '邪骸戰士'], ['zombie', 'Zombie', '腐屍'],
  ];
  const AB_ZH = Object.fromEntries(AB_POOL.map(([, en, zh]) => [en, zh]));
  let abAtlasPromise = null;
  const abRefCache = new Map(); // size -> [{name, data}]
  function abLoadAtlas() {
    if (abAtlasPromise) return abAtlasPromise;
    const tryLoad = async (suffix) => {
      const [jr, ir] = await Promise.all([
        fetch('/sprites/_thumbs.json' + suffix),
        fetch('/sprites/_thumbs.png' + suffix),
      ]);
      if (!jr.ok || !ir.ok) throw new Error('atlas http');
      const meta = await jr.json();
      if (!meta || !meta.t) throw new Error('atlas meta');
      const img = await createImageBitmap(await ir.blob());
      return { img, t: meta.t };
    };
    abAtlasPromise = tryLoad('?v=de2e7733a46a')
      .catch(() => tryLoad(''))
      .catch(() => { abAtlasPromise = null; return null; });
    return abAtlasPromise;
  }
  // 與遊戲 charsheet Bn 相同畫法：84*dpr canvas、scale 公式、無平滑
  function abDrawRef(atlas, id, size) {
    const cell = atlas.t[id];
    if (!cell) return null;
    const [x, y, w, h, ox, oy] = cell;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    let l = Math.min(size * 0.9 / w, size * 0.9 / h, 6 * dpr);
    if (l >= 1.5) l = Math.floor(l * 2) / 2;
    const ctx = c.getContext('2d');
    const dx = Math.round((size - w * l) / 2 + ox * l);
    const dy = Math.round((size - h * l) / 2 + oy * l);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlas.img, x, y, w, h, dx - ox * l, dy - oy * l, w * l, h * l);
    return ctx.getImageData(0, 0, size, size).data;
  }
  async function abRefs(size) {
    if (abRefCache.has(size)) return abRefCache.get(size);
    const atlas = await abLoadAtlas();
    if (!atlas) return null;
    const refs = [];
    for (const [id, name] of AB_POOL) {
      const data = abDrawRef(atlas, id, size);
      if (data) refs.push({ name, data });
    }
    abRefCache.set(size, refs);
    return refs;
  }
  function abMatch(canvas, refs) {
    const size = canvas.width;
    if (!size || canvas.height !== size) return null;
    let data;
    try { data = canvas.getContext('2d').getImageData(0, 0, size, size).data; }
    catch (e) { return null; }
    let best = null, second = Infinity;
    for (const ref of refs) {
      if (ref.data.length !== data.length) continue;
      let diff = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.abs(data[i] - ref.data[i]) > 24 ||
            Math.abs(data[i + 1] - ref.data[i + 1]) > 24 ||
            Math.abs(data[i + 2] - ref.data[i + 2]) > 24 ||
            Math.abs(data[i + 3] - ref.data[i + 3]) > 24) diff++;
      }
      const ratio = diff / (size * size);
      if (!best || ratio < best.ratio) { second = best ? best.ratio : second; best = { name: ref.name, ratio }; }
      else if (ratio < second) second = ratio;
    }
    // 精確命中才標：最佳差異極小且與第二名差距明顯
    if (best && best.ratio < 0.01 && second > best.ratio + 0.02) return best.name;
    return null;
  }
  function abLabel(btn, name, idx) {
    if (btn.querySelector('[data-zh-tw-ab-label]')) return;
    const cellW = btn.clientWidth || 110;
    // round145:兩行標籤「中文\n(ENGLISH)」,字體為舊版 80%
    // (22px→約18px),長名量測後再縮到不超過格子寬度。
    const zh = AB_ZH[name] || name;
    const enLine = '(' + name.toUpperCase() + ')';
    let fs = 18;
    const meas = document.createElement('canvas').getContext('2d');
    const fits = (px) => {
      meas.font = '900 ' + px + 'px Nunito, Arial, sans-serif';
      return Math.max(meas.measureText(zh).width,
        meas.measureText(enLine).width) + 14 <= cellW;
    };
    while (fs > 11 && !fits(fs)) fs -= 1;
    const lab = document.createElement('span');
    lab.setAttribute('data-zh-tw-ui', '1');
    lab.setAttribute('data-zh-tw-ab-label', name);
    lab.textContent = zh + '\n' + enLine;
    const firstRow = idx < 3;
    lab.style.cssText =
      'position:absolute;left:50%;transform:translateX(-50%);' +
      // 第一排貼格子內側上緣往下長,不往上溢出擋確認區;第二排在格子下方
      (firstRow ? 'top:4px;' : 'bottom:-15px;') +
      'z-index:5;pointer-events:none;white-space:pre;text-align:center;' +
      'font:900 ' + fs + 'px Nunito, Arial, sans-serif;line-height:1.15;' +
      'color:#fff;background:rgba(90,40,160,.92);border:2px solid #fff;' +
      'border-radius:12px;padding:1px 8px;box-shadow:0 1px 4px rgba(0,0,0,.45);' +
      'text-shadow:0 1px 2px rgba(0,0,0,.6)';
    if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
    btn.style.overflow = 'visible';
    btn.appendChild(lab);
  }
  let abScanning = false;
  // round115:面板常駐 DOM 只切 hidden class、格子逐個新增、canvas 後畫,
  // 舊版只在新增含面板時掃一次且認不出就標 unknown 永不重試 -> 無標籤。
  // 改:未標籤格子可重試(空白 canvas 不標記),掃描由 observer(class 變化/
  // 格子新增)+1 秒低頻定時觸發;只標籤,絕不自動點擊。
  function abCanvasBlank(canvas) {
    try {
      const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < d.length; i += 16) if (d[i] > 0) return false;
      return true;
    } catch (e) { return false; }
  }
  async function antibotScan() {
    if (abScanning || !document.body) return;
    const opts = document.querySelectorAll('.antibot .antibot-opt');
    if (!opts.length) return;
    abScanning = true;
    try {
      const pending = [];
      opts.forEach((btn, idx) => {
        if (btn.querySelector('[data-zh-tw-ab-label]')) return;
        const canvas = btn.querySelector('canvas.spr') || btn.querySelector('canvas');
        if (canvas && canvas.width && !abCanvasBlank(canvas)) pending.push({ btn, idx, canvas });
      });
      if (!pending.length) return;
      const bySize = new Map();
      for (const p of pending) {
        if (!bySize.has(p.canvas.width)) bySize.set(p.canvas.width, await abRefs(p.canvas.width));
        const refs = bySize.get(p.canvas.width);
        if (!refs || !p.btn.isConnected) continue;
        const name = abMatch(p.canvas, refs);
        if (name) { p.btn.dataset.zhTwAb = name; abLabel(p.btn, name, p.idx); }
        // 認不出不標記,下一輪定時/observer 重試(canvas 可能還沒畫完)
      }
    } catch (e) { /* 標籤失敗不影響驗證本身 */ }
    finally { abScanning = false; }
  }
  // === antibot 標籤結束 ===

  // === 冒險家背包保留清單（round90）===
  // 第1格★已保留不碰；第2格起每格搜尋指定一種當前關卡掉落物，
  // 指定格數 = 當下容量-1（round145 動態格數：容量9→第2~9格8個
  // 選項，背包石/斗篷加格後自動跟著長；讀不到容量退回舊6格）。
  // 每關一份清單存 localStorage zhTwBagReserve。遊戲選取狀態 ve 在
  // atlas 模組內部、視窗關閉時列表不渲染，無法背景即時改 ve；
  // 校正點：背包視窗開啟時 + 結算畫面（commit 前），最終帶出結果
  // 與背景即時校正相同。校正方式：點 bag-it 切換（遊戲自己的邏輯），
  // 非指定自動塞入的移出、指定道具選入、未指定格不干涉。
  const BR_MAPS = [["prt_fild08", "Campos de Prontera", "普隆德拉原野", ["poring", "lunatic", "fabre", "drops", "rocker", "chonchon", "poporing", "mastering_mvp", "eclipse_mini", "toad_mini", "dragon_fly_mini", "vocal_mini"]], ["pay_fild08", "Floresta de Payon", "斐揚森林", ["wilow", "spore", "pupa", "worm_tail", "snake", "poporing", "wolf", "angeling_mvp", "vagabond_wolf_mini", "ghostring_mini", "deviling_mini", "toad_mini", "drainliar_mini"]], ["prt_fild07", "Colinas de Prontera", "普隆德拉丘陵", ["rocker", "creamy", "poporing", "mandragora", "yoyo", "smokie", "choco", "golden_bug_mvp", "vocal_mini", "toad_mini", "mastering_mini", "eclipse_mini", "munak_mini"]], ["pay_dun03", "Caverna de Payon", "斐揚洞窟", ["zombie", "skeleton", "munak", "archer_skeleton", "whisper_", "bon_gun", "sohee", "moonlight_mvp", "nine_tail_mini", "whisper_boss_mini", "skeleton_general_mini", "cat_o_nine_tail_mini", "munak_mini", "horong_mini"]], ["pay_fild07", "Floresta do Pé Grande", "大腳熊森林", ["wilow", "eggyra", "poporing", "elder_wilow", "horn", "smokie", "bigfoot", "eddga_mvp", "greatest_general_mini", "dokebi_mini", "dragon_tail_mini", "nine_tail_mini", "bigfoot_mini", "toad_mini"]], ["gef_fild10", "Cidade dos Orcs", "獸人之城", ["orc_baby", "ork_warrior", "orc_lady", "goblin_1", "kobold_1", "orc_archer", "high_orc", "orc_lord_mvp", "rotar_zairo_mini", "goblin_leader_mini", "kobold_leader_mini", "horong_mini", "bigfoot_mini"]], ["orcsdun01", "Caverna dos Orcs", "獸人洞窟", ["orc_zombie", "farmiliar", "drainliar", "orc_skeleton", "zenorc", "orc_archer", "high_orc", "ork_hero_mvp", "high_orc_mini", "goblin_leader_mini", "orc_lord_mini", "bigfoot_mini", "munak_mini"]], ["iz_dun04", "Fundo de Byalan", "海底洞窟深處", ["sword_fish", "phen", "marc", "marse", "obeaune", "strouf", "merman", "drake_mvp", "deviace_mini", "kapha_mini", "merman_mini", "gryphon_mini", "drainliar_mini"]], ["cmd_fild03", "Praia dos Anolians", "虎蜥人海灘", ["alligator", "pest", "galapago", "fur_seal", "see_otter", "mobster", "anolian", "baphomet_mvp", "mutant_dragon_mini", "medusa_mini", "stalactic_golem_mini", "anolian_mini", "gryphon_mini", "owl_baron_mini"]], ["in_sphinx4", "Esfinge", "史芬克斯", ["matyr", "marduk", "requiem", "side_winder", "minorous", "mimic", "pasana", "pharaoh_mvp", "isis_mini", "ancient_mummy_mini", "anubis_mini", "owl_baron_mini", "gryphon_mini"]], ["gl_knt01", "Cavaleiros de Glast Heim", "克雷斯特漢姆騎士", ["carat", "raydric_archer", "raydric", "dark_frame", "rideword", "wander_man", "khalitzburg", "dark_lord_mvp", "tirfing_mini", "mysteltainn_mini", "knight_of_abyss_mini", "bloody_knight_mini", "owl_baron_mini", "dark_illusion_mini"]], ["nif_fild01", "Campos de Niflheim", "尼芙菲姆原野", ["lude", "quve", "hylozoist", "disguise", "gibbet", "dullahan", "bloody_murderer", "lord_of_death_mvp", "executioner_mini", "loli_ruri_mini", "dark_priest_mini", "dark_illusion_mini", "owl_baron_mini"]], ["abyss_03", "Lago do Abismo", "深淵之湖", ["novus", "novus_", "ancient_mimic", "ferus_", "ferus", "acidus_", "acidus", "detale_mvp", "ferus_mini", "acidus_mini", "hydro_mini", "dark_illusion_mini", "garm_mini"]], ["jupe_core", "Núcleo de Juperos", "朱佩羅斯核心", ["venatu_1", "venatu_4", "venatu_3", "venatu_2", "dimik_1", "dimik_3", "archdam", "apocalips_h_mvp", "apocalips_mini", "dimik_4_mini", "dimik_2_mini", "garm_mini", "dark_illusion_mini"]], ["odin_tem01", "Templo de Odin", "奧丁神殿", ["deathword", "solace", "retribution", "shelter", "observation", "frus", "skogul", "randgris_mvp", "skeggiold_mini", "skeggiold__mini", "g_randgris_mini", "garm_mini", "dark_illusion_mini"]], ["thor_v03", "Vulcão de Thor", "托爾火山", ["magmaring", "knocker", "kaho", "imp", "lava_golem", "kasa", "salamander", "ifrit_mvp", "byorgue_mini", "lava_golem_mini", "kasa_mini", "salamander_mini", "garm_mini", "dark_illusion_mini"]]];
  const BR_COMMON = [984, 985, 756, 757, 1010, 1011, 999, 998]; // 濃縮礦7619/7620非關卡掉落,不入搜尋池
  const brState = (() => {
    try {
      const s = JSON.parse(localStorage.getItem('zhTwBagReserve') || '{}');
      return { enabled: s.enabled !== false, autoOpen: s.autoOpen !== false, maps: s.maps || {}, lastMap: s.lastMap || null };
    } catch (e) { return { enabled: true, autoOpen: true, maps: {}, lastMap: null }; }
  })();
  function brSave() {
    try { localStorage.setItem('zhTwBagReserve', JSON.stringify(brState)); } catch (e) {}
  }
  // 指定格數：容量-1(★保存格排除)。容量讀不到/異常退回舊版6格。
  function brSlots(capacity) {
    const cap = Number(capacity);
    return Number.isFinite(cap) && cap >= 2 ? cap - 1 : 6;
  }
  function brReserve(mapId, slots) {
    const r = (mapId && brState.maps[mapId]) || [];
    // 未指定格數時保留存檔全部指定(至少舊版6格),匯出/校正不截斷
    const len = slots ? Math.max(1, slots) : Math.max(6, r.length);
    return Array.from({ length: len }, (_, i) => r[i] || null);
  }
  // 純函式校正規劃：回傳要點的 key 清單（先移出、再選入）
  // opts.settlement:勝利/放棄結算畫面。★已保留不限制任何選取
  // （round113 使用者指定）：沒設★時不扣格（遊戲 MF() 無★時
  // 選取可填滿全部容量、★格顯示第 Es 件 sem ★），結算時沒掉落
  // 的指定道具不再保留空位，手選的非指定道具不被校正踢掉。
  function brPlan(items, capacity, reserve, opts) {
    // 同道具指定兩格只算一格(堆疊累加)
    const seenEntry = new Set();
    const uniqReserve = reserve.filter((e) => {
      if (!e) return false;
      const k = typeof e === 'object' ? (e.id != null ? 'id' + e.id : 'zh' + e.zh) : 'id' + e;
      if (seenEntry.has(k)) return false;
      seenEntry.add(k); return true;
    });
    const configured = uniqReserve.length;
    const saved = items.find((i) => i.saved);
    const claimed = new Set();
    const reservedKeys = [];
    for (const entry of uniqReserve) {
      if (!entry) continue;
      const id = typeof entry === 'object' ? Number(entry.id) : Number(entry);
      // 三路比對：道具 id（key s<id>）、中文名、英文/葡文名
      // （data-tip 是遊戲語言名，截圖為英文 Phracon，中文名對不到）
      const names = typeof entry === 'object'
        ? [entry.zh, entry.en, entry.pt].filter(Boolean) : [];
      const cands = items.filter((i) => !claimed.has(i.key) &&
        ((Number.isFinite(id) && i.id === id) || names.includes(i.name)));
      const hit = cands.find((i) => i.selected) || cands[0]; // 同名裝備優先已選的,避免換來換去
      if (hit) { claimed.add(hit.key); reservedKeys.push(hit.key); }
    }
    // ★只有真的設了且不是指定道具時才占一格；沒設★不扣格，
    // ★同時是指定道具只占一格。指定道具超出容量時依指定順序截斷。
    const savedExtra = saved && !reservedKeys.includes(saved.key) ? 1 : 0;
    if (reservedKeys.length > capacity - savedExtra) {
      reservedKeys.length = Math.max(0, capacity - savedExtra);
    }
    // 非指定可占格數：局內指定未到也保留空位等掉落；結算時只算
    // 實際在場的指定道具，沒掉落的不再占位（round113）。
    const effectiveConfigured = opts && opts.settlement
      ? reservedKeys.length
      : Math.min(configured, Math.max(0, capacity - savedExtra));
    const freeSlots = Math.max(0, capacity - effectiveConfigured - savedExtra);
    const keep = new Set(reservedKeys);
    if (saved) keep.add(saved.key);
    let filled = 0;
    for (const i of items) {
      if (!i.selected || keep.has(i.key)) continue;
      if (filled < freeSlots) { keep.add(i.key); filled++; }
    }
    const clicks = [];
    for (const i of items) if (i.selected && !keep.has(i.key) && !i.saved) clicks.push(i.key);
    for (const k of reservedKeys) {
      const i = items.find((x) => x.key === k);
      if (i && !i.selected) clicks.push(k);
    }
    return clicks;
  }
  let brLootPromise = null;
  function brLoadLoot() {
    if (brLootPromise) return brLootPromise;
    brLootPromise = Promise.all([
      fetch('/items/loot.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/i18n/en/items.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      // round123:裝備掉落池在 items.json 的 pool（603 件），不在
      // loot.mobs 怪物掉落表；只抓 loot 時 392 件裝備搜尋不到
      // （如棉襯衫 2301/2302）。抓不到不擋原搜尋池。
      fetch('/items/items.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([loot, en, gear]) => {
      if (!loot || !loot.items || !loot.mobs) { brLootPromise = null; return null; }
      return { loot, en: en || {}, gear: gear || {} };
    }).catch(() => { brLootPromise = null; return null; });
    return brLootPromise;
  }
  function brItemPt(data, id) {
    // 葡文名：loot.items 優先，裝備 pool 專屬件在 items.json extra
    return (data.loot.items[id] && data.loot.items[id].n) ||
      (data.gear && data.gear.extra && data.gear.extra[id] && data.gear.extra[id].n) || '';
  }
  function brItemName(data, id) {
    const pt = brItemPt(data, id);
    const en = data.en[id] && data.en[id].n;
    // 與背包顯示完全一致：ID 覆蓋表 > 英文名查字典 > 葡文名查字典。
    // 葡文名曾誤譯（Fracon=強化武器金屬-級數一 被譯成鐵礦石，round111），
    // 優先葡文會讓搜尋池中文名與鐵礦石撞名、搜「強化武器金屬」找不到；
    // 不用 ID 覆蓋表則 Horn/Staff 等同英文異分類名與顯示對不上。
    return ITEM_ID_NAME[id] || (en && DICT[en]) || (pt && DICT[pt]) || en || pt || ('Item ' + id);
  }
  function brPool(data, map) {
    const ids = new Set(BR_COMMON.filter((id) => data.loot.items[id]));
    for (const mon of map[3]) {
      for (const drop of data.loot.mobs[mon] || []) ids.add(drop[0]);
    }
    // round123:裝備全關卡掉落池（items.json pool）一併入搜尋池，
    // 局內背包與結算共用 brPool，兩邊都搜得到裝備指定。
    // 裝備以名稱比對抓取（稀有度不分），同名變體（2301/2302
    // 都叫棉襯衫）搜尋結果去重只留一件。
    const gearPool = (data.gear && data.gear.pool) || {};
    for (const id of Object.keys(gearPool)) ids.add(+id);
    return [...ids]
      .filter((id) => data.loot.items[id] || data.en[id] || brItemPt(data, id))
      .map((id) => ({
        id,
        zh: brItemName(data, id),
        pt: brItemPt(data, id),
        en: (data.en[id] && data.en[id].n) || '',
      }));
  }
  function brSearch(pool, q) {
    const norm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const t = norm(String(q || '').trim());
    if (!t) return [];
    const seenZh = new Set();
    return pool.filter((i) => {
      if (!(i.zh.includes(t) || norm(i.pt).includes(t) ||
        norm(i.en).includes(t) || String(i.id).startsWith(t))) return false;
      if (seenZh.has(i.zh)) return false; // 同名裝備變體只顯示一件
      seenZh.add(i.zh);
      return true;
    }).slice(0, 8);
  }
  // 匯出/匯入 TXT（round112）：每行一關，格式
  // 關卡|道具|道具|…（道具數=指定格數對應第2格起，空位留空；
  // round145 匯出跟著容量變長，匯入舊6格格式仍可）
  function brExportLine(map, reserve, data) {
    const names = Array.from({ length: Math.max(6, reserve.length) }, (_, i) => {
      const e = reserve[i];
      if (!e) return '';
      const id = typeof e === 'object' ? e.id : e;
      return data ? brItemName(data, id) : ((typeof e === 'object' && e.zh) || '');
    });
    return [map[2]].concat(names).join('|');
  }
  function brFindMapByName(s) {
    const t = String(s || '').trim();
    // round139:關卡名統一大腳熊森林,舊匯出 TXT 的大腳怪森林仍可匯入
    return BR_MAPS.find((m) => m[0] === t || m[2] === t || m[1] === t ||
      (BR_MAP_ALIAS[m[0]] || []).includes(t)) || null;
  }
  function brMatchPoolItem(pool, s) {
    const t = String(s || '').trim();
    if (!t) return null;
    return pool.find((i) => i.zh === t || i.en === t || i.pt === t || String(i.id) === t) || null;
  }
  // 解析 TXT：回傳 {applied:{mapId:reserve}, errors:[...]}，不直接寫狀態
  function brParseReserveTxt(text, data) {
    const applied = {}, errors = [];
    const lines = String(text || '').replace(/^\ufeff/, '').split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      const parts = line.split('|');
      const map = brFindMapByName(parts[0]);
      if (!map) { errors.push('未知關卡：' + parts[0].trim()); continue; }
      const pool = brPool(data, map);
      const reserve = Array.from({ length: Math.max(6, parts.length - 1) }, (_, i) => {
        const name = (parts[i + 1] || '').trim();
        if (!name) return null;
        let hit = brMatchPoolItem(pool, name);
        if (!hit) {
          // 往返保證：匯出的指定若不在該關搜尋池（如舊清單），全道具表對回
          const allIds = new Set([...Object.keys(data.loot.items),
            ...Object.keys((data.gear && data.gear.pool) || {})]);
          for (const id of allIds) {
            const cand = { id: +id, zh: brItemName(data, id),
              pt: brItemPt(data, id), en: (data.en[id] && data.en[id].n) || '' };
            if (cand.zh === name || cand.en === name || cand.pt === name || String(cand.id) === name) { hit = cand; break; }
          }
        }
        if (!hit) { errors.push(map[2] + ' 未對應：' + name); return null; }
        return { id: hit.id, zh: hit.zh, en: hit.en, pt: hit.pt };
      });
      applied[map[0]] = reserve;
    }
    return { applied, errors };
  }
  let brImportMsg = '';
  let brManualMap = null; // 使用者手選關卡（本局有效，校正可用）
  // round126:關卡下拉沒有隨關卡自動變更、停在獸人洞窟。查線上
  // main JS:#hud-map 文字=「關卡名 (cellX, cellY)」,是局內最可靠
  // 來源;但遊戲語言英文時關卡名是英文(Orc Dungeon/Payon Forest),
  // 舊偵測只比中葡名判不到,就沿用 lastMap/手選的舊關卡不變。
  // 修:#hud-map 優先、英文名入比對、最長名優先(避免短名先中),
  // 局內(field-hud 顯示中)有地圖名卻判不到時回 BR_UNKNOWN,
  // 不沿用舊關卡冒充;判到新關卡清掉舊手選。結算時 field-hud
  // 隱藏、#hud-map 停在剛打完那關,照用正確。
  const BR_MAP_EN = {
    prt_fild08: ['Prontera Fields'], pay_fild08: ['Payon Forest'],
    prt_fild07: ['Prontera Hills'], pay_dun03: ['Payon Cave'],
    pay_fild07: ['Bigfoot Forest'], gef_fild10: ['Orc City', 'Orc Village'],
    orcsdun01: ['Orc Dungeon'], iz_dun04: ['Byalan Depths'],
    cmd_fild03: ['Anolian Beach'], in_sphinx4: ['Sphinx'],
    gl_knt01: ['Glast Heim Knights'], nif_fild01: ['Niflheim Fields'],
    abyss_03: ['Abyss Lake'], jupe_core: ['Juperos Core'],
    odin_tem01: ['Odin Temple'], thor_v03: ['Thor Volcano', "Thor's Volcano"],
  };
  // round129:字典把英文關卡名譯成與 BR_MAPS 中文名不同的寫法
  // (Bigfoot Forest->大腳熊森林,BR_MAPS 是大腳怪森林),#hud-map
  // 文字被畫面翻譯後比對不到,勝利結算判不到關卡、不自動選。
  // 字典各寫法全入別名比對(核對16關:大腳熊/獸人地下/深淵湖/
  // 獸人村莊/斐揚洞穴)。
  const BR_MAP_ALIAS = {
    pay_fild07: ['大腳怪森林'], // round139 統一前舊寫法,舊快取 HUD 仍判到
    orcsdun01: ['獸人地下洞窟', '獸人地下城'],
    abyss_03: ['深淵湖'], gef_fild10: ['獸人村莊', '獸人村落'],
    pay_dun03: ['斐揚洞穴'],
  };
  const BR_UNKNOWN = { unknown: true };
  function brMatchMapName(txt) {
    const t = String(txt || '');
    let best = null, bestLen = 0;
    for (const m of BR_MAPS) {
      // round132:字典譯名自動入別名。#hud-map 顯示的是翻譯後文字,
      // 字典寫法(獸人村莊)與 BR_MAPS 中文名(獸人之城)不同就判不到;
      // 手寫別名表漏一關就壞一關,改由 DICT[葡文名]/DICT[英文名] 衍生,
      // 字典日後改寫法也自動跟上。
      const dictNames = [DICT[m[1]]].concat(
        (BR_MAP_EN[m[0]] || []).map((en) => DICT[en]));
      for (const name of [m[2], m[1]].concat(BR_MAP_EN[m[0]] || [],
        BR_MAP_ALIAS[m[0]] || [], dictNames)) {
        if (name && name.length > bestLen && t.includes(name)) {
          best = m; bestLen = name.length;
        }
      }
    }
    return best;
  }
  // round133:物品篩選關卡判定只靠文字比對(#hud-map 關卡名,
  // 中/英/葡+字典譯名自動別名,見 brMatchMapName),不讀遊戲
  // 實例 mapDef。判不到時 6 格搜尋照常顯示但停用(round132),
  // 手選優先(round129),不沿用舊關卡冒充(round126)。
  let brDetectCache = { at: 0, hit: null };
  function brDetectMap() {
    // FPS:偵測結果快取2秒,避免背包開著時每次掃描都query+讀HUD文字
    const now = Date.now();
    if (now - brDetectCache.at < 2000) return brDetectCache.hit;
    brDetectCache.at = now; brDetectCache.hit = brDetectMapNow();
    return brDetectCache.hit;
  }
  function brDetectMapNow() {
    const hudMap = document.getElementById('hud-map');
    const hudTxt = hudMap ? (hudMap.textContent || '').trim() : '';
    if (hudTxt) {
      const hit = brMatchMapName(hudTxt);
      if (hit) return hit;
      const fh = document.getElementById('field-hud');
      if (fh && !fh.classList.contains('hidden')) return BR_UNKNOWN;
    }
    // 備援:掃 HUD/標題類元素;不掃 #town-hud/h1-h3(城鎮遠征清單
    // 含全部地圖名會誤判第一張)
    const els = document.querySelectorAll(
      '#field-hud, .map-title, .stage-title, .nh-zone');
    for (const el of els) {
      if (el.closest && el.closest('#bag, [data-zh-tw-br]')) continue;
      if (el.id === 'field-hud' && el.classList.contains('hidden')) continue;
      const hit = brMatchMapName(el.textContent || '');
      if (hit) return hit;
    }
    return null;
  }
  function brCurrentMap() {
    const detected = brDetectMap();
    if (detected === BR_UNKNOWN) {
      // round129:判不到時使用者手選優先(結算下拉選了又被打回
      // 「選擇關卡」=不讓選);沒手選才不沿用舊關卡冒充。
      if (brManualMap) return BR_MAPS.find((m) => m[0] === brManualMap) || null;
      return null;
    }
    if (detected) {
      if (brManualMap && brManualMap !== detected[0]) brManualMap = null;
      if (brState.lastMap !== detected[0]) { brState.lastMap = detected[0]; brSave(); }
      return detected;
    }
    if (brManualMap) return BR_MAPS.find((m) => m[0] === brManualMap) || null;
    return BR_MAPS.find((m) => m[0] === brState.lastMap) || null;
  }
  // 校正用 UI 顯示的關卡（判到/手選/lastMap）：round92 使用者截圖
  // 下拉已顯示獸人洞窟、清單已設定，但重新整理後 brManualMap 為
  // null 且判不到地圖名，舊條件擋住校正，指定道具沒被選入。
  // UI 下拉顯示哪關就校正哪關，使用者看得到，不會誤校正別關。
  function brCorrectMap() {
    return brCurrentMap();
  }
  function brBagItems(root) {
    return [...root.querySelectorAll('button.bag-it[data-k]')].map((el) => {
      const k = el.dataset.k;
      const m = k.match(/^[sq](\d+)$/);
      return {
        el, key: k,
        id: m ? parseInt(m[1], 10) : null,
        name: (el.dataset.tip || '').replace(/(\s*\([^)]*\))?\s*(×\d+)?\s*$/, '').trim(),
        selected: el.classList.contains('in'),
        saved: el.classList.contains('sv'),
      };
    }).filter((i) => i.id !== null || i.key.startsWith('e'));
  }
  let brCorrecting = false;
  // round120:★已保留不受任何限制,但第2~7格指定全要抓。實機截圖
  // 3/7:★後第一指定格沒篩選到。brPlan 模擬正確,斷點在執行層:
  // (1) 只點 plan[0],該點沒變化就整輪停,後面指定永遠點不到;
  // (2) click/規劃拋錯時 brCorrecting 永遠卡 true,之後全不校正;
  // (3) root 只給 #bag-body,列表不在其內時 items 空、永不校正。
  // 修:點了沒變化換下一個未試的、try/catch+看門狗保證解鎖、
  // root 找不到 bag-it 時退回整個 #bag/#res-bag。
  function brCorrect(root, capacity, onDone, opts) {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      brCorrecting = false;
      if (onDone) onDone();
    };
    if (!brState.enabled || brCorrecting) { if (onDone) onDone(); return; }
    const map = brCorrectMap();
    if (!map) { if (onDone) onDone(); return; }
    const reserve = brReserve(map[0]);
    if (!reserve.some(Boolean)) { if (onDone) onDone(); return; }
    if (!root.querySelector('button.bag-it[data-k]')) {
      root = document.getElementById(opts && opts.settlement ? 'res-bag' : 'bag') || root;
    }
    const items = brBagItems(root);
    const clicks = brPlan(items, capacity, reserve, opts);
    if (!clicks.length) { if (onDone) onDone(); return; }
    brCorrecting = true;
    setTimeout(finish, 4000); // 看門狗:任何卡住都解鎖,下一輪掃描再校正
    const tried = new Set(); // 本輪點過但沒變化的 key,換下一個試
    let lastSelSig = '';
    const step = (n) => {
      try {
        if (finished || n > 30 || !root.isConnected) { finish(); return; }
        const cur = brBagItems(root);
        const selSig = cur.filter((i) => i.selected).map((i) => i.key).join(',');
        if (selSig !== lastSelSig) { tried.clear(); lastSelSig = selSig; }
        const plan = brPlan(cur, capacity, reserve, opts)
          .filter((k) => !tried.has(k));
        if (!plan.length) { finish(); return; }
        const target = cur.find((i) => i.key === plan[0]);
        if (!target) { finish(); return; }
        tried.add(plan[0]);
        target.el.click(); // 遊戲 G_ 切換選取並重渲染
        setTimeout(() => step(n + 1), 60);
      } catch (e) { finish(); }
    };
    step(0);
  }
  // round121 死亡結算:查線上 atlas JS 證實遊戲規則鎖定——
  // Dt.outcome==="death" 時 G_()/vg() 點擊切換直接 no-op,
  // Z_() commit 只帶出 deathKey 一件(★已保留,沒設★則從已選取
  // ve 隨機抽一件),其餘格子 lock。死亡畫面無法靠點選篩選抓取
  // 第2~7格,硬改 deathKey/commit 是繞過死亡懲罰,不做。
  // 能做且該做:保留清單搜尋/改指定/匯出匯入在死亡畫面照常可用
  // (下一局進局自動選取與勝利結算照清單抓取;沒設★時死亡隨機
  // 池就是已選取清單,局內先選好指定道具也有助於隨機抽到指定),
  // 並明示規則,避免看起來像篩選壞掉。校正點擊在死亡畫面跳過,
  // 不做無效點擊。
  function brIsDeathSettlement(root) {
    if (!root) return false;
    if (root.querySelector('.bag-slot.lock')) return true;
    const rule = root.querySelector('.bag-rule');
    const t = rule ? (rule.textContent || '') : '';
    return t.includes('你死了') || t.includes('Você morreu');
  }
  let brUiEdit = null; // 結算 box 被遊戲 mr() innerHTML 洗掉重建時,還原搜尋輸入
  // UI 插在 .bag-panel 內、#bag-body 外：遊戲 mr() 每次重渲染都
  // innerHTML 洗掉 bag-body，插裡面會被洗掉（round91 根因之一）。
  // 每一關開背包都出現：判不到關卡也建 UI，附關卡下拉手選。
  function brBuildUi(bag, opts) {
    const settlement = !!(opts && opts.settlement);
    const panel = settlement ? bag : (bag.querySelector('.bag-panel') || bag);
    const body = settlement ? null : document.getElementById('bag-body');
    let box = panel.querySelector('[data-zh-tw-br]');
    const map = brCurrentMap();
    // round145:指定格數依當下容量(局內/結算同一套讀法);容量中途
    // 變大(斗篷/背包石)時格數不同就重建,按鈕跟著長出來。
    const slots = brSlots(brCapacity(bag));
    if (box) {
      // 已建：關卡變了重建；loot載入失敗導致沒搜尋框也要重建重試
      // round132:只算搜尋框(type=text);匯入的 file input 也在 box 內,
      // 舊 selector 永遠找得到 input,loot 失敗沒搜尋框也永不重建。
      const noInputs = map && !box.querySelector('input[type="text"]:not([disabled])') &&
        !box.dataset.brLoading;
      const noIo = !box.querySelector('[data-zh-tw-br-io]');
      const slotsChanged = Number(box.dataset.brSlots || 6) !== slots;
      if ((map && box.getAttribute('data-zh-tw-br') !== map[0]) || noInputs || noIo || slotsChanged) {
        box.remove(); box = null;
      } else return;
    }
    box = document.createElement('div');
    box.setAttribute('data-zh-tw-ui', '1');
    box.setAttribute('data-zh-tw-br', map ? map[0] : '');
    box.dataset.brSlots = String(slots);
    box.style.cssText = 'padding:8px 12px 0;font-size:13px';
    const head = document.createElement('div');
    head.setAttribute('data-zh-tw-ui', '1');
    head.style.cssText = 'display:flex;align-items:center;gap:8px;font-weight:bold;color:#5b3a8e;margin-bottom:6px';
    const title = document.createElement('span');
    title.textContent = '保留清單 第2~' + (slots + 1) + '格指定，★格不動';
    const sel = document.createElement('select');
    sel.setAttribute('data-zh-tw-ui', '1');
    sel.style.cssText = 'font-size:13px;padding:3px 6px;border:1px solid #b79ced;border-radius:6px;background:#fff;color:#5b3a8e';
    sel.style.setProperty('cursor', 'pointer', 'important'); // 遊戲 cursor:none 例外不含 select
    sel.addEventListener('pointerdown', (e) => e.stopPropagation());
    sel.addEventListener('mousedown', (e) => e.stopPropagation());
    const ph = document.createElement('option');
    ph.value = ''; ph.textContent = '選擇關卡';
    sel.appendChild(ph);
    for (const m of BR_MAPS) {
      const o = document.createElement('option');
      o.value = m[0]; o.textContent = m[2];
      sel.appendChild(o);
    }
    if (map) sel.value = map[0];
    sel.addEventListener('change', () => {
      if (!sel.value) return;
      brManualMap = sel.value;
      brState.lastMap = sel.value;
      brSave();
      box.remove();
      if (settlement) brResCorrectedEl = null;
      brScan();
    });
    sel.addEventListener('keydown', (e) => e.stopPropagation());
    head.appendChild(title);
    head.appendChild(sel);
    box.appendChild(head);
    if (settlement && brIsDeathSettlement(bag)) {
      const note = document.createElement('div');
      note.setAttribute('data-zh-tw-ui', '1');
      note.setAttribute('data-zh-tw-br-death-note', '1');
      note.textContent = '死亡結算：遊戲只帶出★已保留（沒設★隨機抽1件），其餘格子鎖定不能選。' +
        '保留清單在此可搜尋改指定、匯出/匯入，下一局與勝利結算照清單篩選抓取。';
      note.style.cssText = 'color:#7a5aa8;font-size:12px;line-height:1.5;padding:0 0 6px';
      box.appendChild(note);
    }
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(' +
      Math.min(slots, 6) + ',1fr);gap:6px';
    box.appendChild(grid);
    // 匯出/匯入列同步建立（round118）：舊版放在 loot 非同步回呼內，
    // 快取舊 runtime 先建的 box 或重渲染洗掉後永遠補不回來，實機沒按鈕。
    // 匯出/匯入 TXT：第6格指定框正下方（右對齊列，round112）
    const ioRow = document.createElement('div');
    ioRow.setAttribute('data-zh-tw-ui', '1');
    ioRow.setAttribute('data-zh-tw-br-io', '1');
    ioRow.style.cssText = 'display:flex;justify-content:flex-end;align-items:center;gap:6px;margin-top:6px';
    const ioMsg = document.createElement('span');
    ioMsg.style.cssText = 'font-size:12px;color:#7a5aa8;margin-right:auto;text-align:left';
    ioMsg.textContent = brImportMsg;
    const mkIoBtn = (label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'font-size:12px;padding:4px 10px;border:1px solid #b79ced;border-radius:6px;background:#f3eafd;color:#5b3a8e;cursor:pointer';
      b.addEventListener('keydown', (e) => e.stopPropagation());
      return b;
    };
    const btnExport = mkIoBtn('匯出TXT');
    btnExport.addEventListener('click', () => {
      brLoadLoot().then((data) => {
      if (!data) { ioMsg.textContent = '匯出失敗：道具資料載入失敗'; return; }
      const lines = [];
      for (const m of BR_MAPS) {
        const r = brReserve(m[0]);
        if (r.some(Boolean)) lines.push(brExportLine(m, r, data));
      }
      if (!lines.length && map) lines.push(brExportLine(map, brReserve(map[0]), data));
      const blob = new Blob(['\ufeff' + lines.join('\r\n') + '\r\n'],
        { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '保留清單.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
    });
    const btnImport = mkIoBtn('匯入TXT');
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.txt,text/plain';
    fileInput.style.display = 'none';
    fileInput.addEventListener('keydown', (e) => e.stopPropagation());
    btnImport.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!f) return;
      const read = f.text ? f.text()
        : new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(r.result);
            r.onerror = rej;
            r.readAsText(f);
          });
      Promise.all([read, brLoadLoot()]).then(([text, data]) => {
        if (!data) { ioMsg.textContent = '匯入失敗：道具資料載入失敗'; return; }
        const { applied, errors } = brParseReserveTxt(text, data);
        const ids = Object.keys(applied);
        if (!ids.length) {
          brImportMsg = '匯入失敗：' + (errors.join('；') || '檔案無有效行');
          ioMsg.textContent = brImportMsg;
          return;
        }
        for (const id of ids) brState.maps[id] = applied[id];
        brManualMap = ids[0];
        brState.lastMap = ids[0];
        brSave();
        brImportMsg = '已匯入 ' + ids.length + ' 關' +
          (errors.length ? '，未對應：' + errors.join('；') : '');
        box.remove();
        if (settlement) brResCorrectedEl = null;
        brScan(); // 重建 UI 顯示匯入結果並校正
      }).catch(() => {
        brImportMsg = '匯入失敗：檔案讀取錯誤';
        ioMsg.textContent = brImportMsg;
      });
    });
    ioRow.appendChild(ioMsg);
    ioRow.appendChild(btnExport);
    ioRow.appendChild(btnImport);
    ioRow.appendChild(fileInput);
    box.appendChild(ioRow);
    if (settlement) {
      // 結算:插在「選擇要帶走的東西…」文字下方、物品圖示上方(round114)
      let anchor = null;
      for (const el of panel.querySelectorAll('div,p,span')) {
        if (el.closest('[data-zh-tw-br]')) continue;
        const t = el.textContent || '';
        if ((t.includes('選擇要帶走') || t.includes('留在關卡') ||
             t.includes('你死了') || t.includes('留在後面') ||
             t.includes('Você morreu')) &&
            (!anchor || t.length < (anchor.textContent || '').length)) anchor = el;
      }
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
      else {
        const slots = panel.querySelector('.bag-slots,.bag-list');
        if (slots && slots.parentNode) slots.parentNode.insertBefore(box, slots);
        else panel.appendChild(box);
      }
    } else if (body && body.parentNode === panel) panel.insertBefore(box, body);
    else panel.appendChild(box);
    if (!map) {
      // round132:判不到關卡搜尋格不消失——搜尋格照常顯示但停用,
      // 上方選了關卡就重建啟用;舊版只剩一行提示,看起來像壞掉。
      const hint = document.createElement('div');
      hint.textContent = '判不到目前關卡，請先在上方選擇關卡，再指定每格要保留的道具。';
      hint.style.cssText = 'color:#7a5aa8;padding:2px 0 6px;grid-column:1/-1';
      grid.appendChild(hint);
      for (let idx = 0; idx < slots; idx++) {
        const input = document.createElement('input');
        input.type = 'text';
        input.disabled = true;
        input.placeholder = '第' + (idx + 2) + '格搜尋';
        input.style.cssText = 'width:100%;box-sizing:border-box;font-size:13px;' +
          'padding:5px 6px;border:1px solid #d8c8f2;border-radius:6px;' +
          'background:#f6f1fd;color:#7a5aa8';
        grid.appendChild(input);
      }
      return;
    }
    box.dataset.brLoading = '1';
    brLoadLoot().then((data) => {
      delete box.dataset.brLoading;
      if (!data || !box.isConnected) return;
      const pool = brPool(data, map);
      const reserve = brReserve(map[0], slots);
      reserve.forEach((id, idx) => {
        const cell = document.createElement('div');
        cell.style.cssText = 'position:relative';
        const input = document.createElement('input');
        input.type = 'text'; // type=search 不在遊戲 cursor 例外清單，滑鼠移上去消失(round118)
        input.placeholder = '第' + (idx + 2) + '格搜尋';
        // 已存指定以 id 重算中文名，不用舊存檔 zh（舊版可能存到誤譯名）
        input.value = id ? brItemName(data, typeof id === 'object' ? id.id : id) : '';
        input.style.cssText = 'width:100%;box-sizing:border-box;font-size:13px;padding:5px 6px;border:1px solid #b79ced;border-radius:6px';
        // 同上：type=search 不在遊戲 cursor:none 的例外清單，強制文字游標。
        input.style.setProperty('cursor', 'text', 'important');
        const list = document.createElement('div');
        list.style.cssText = 'position:absolute;left:0;right:0;top:100%;z-index:20;background:#fff;border:1px solid #b79ced;border-radius:6px;display:none;max-height:180px;overflow:auto';
        input.addEventListener('focus', () => {
          brUiEdit = { map: map[0], idx, value: input.value, at: Date.now() };
        });
        input.addEventListener('input', () => {
          brUiEdit = { map: map[0], idx, value: input.value, at: Date.now() };
          const hits = brSearch(pool, input.value);
          list.innerHTML = '';
          list.style.display = hits.length ? 'block' : 'none';
          for (const hit of hits) {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.textContent = hit.zh;
            opt.style.cssText = 'display:block;width:100%;text-align:left;font-size:13px;padding:5px 8px;background:none;border:none;cursor:pointer';
            opt.addEventListener('click', () => {
              const r = brReserve(map[0], slots);
              r[idx] = { id: hit.id, zh: hit.zh, en: hit.en, pt: hit.pt };
              brState.maps[map[0]] = r;
              brSave();
              input.value = hit.zh;
              list.style.display = 'none';
              if (settlement) brResCorrectedEl = null; // 明確改指定才再校正一次
              brScan();
            });
            list.appendChild(opt);
          }
          if (!input.value.trim()) {
            const r = brReserve(map[0], slots);
            r[idx] = null;
            brState.maps[map[0]] = r;
            brSave();
          }
        });
        input.addEventListener('keydown', (e) => e.stopPropagation());
        cell.appendChild(input);
        cell.appendChild(list);
        grid.appendChild(cell);
      });
      // box 被 mr() 洗掉重建:還原剛才打到一半的搜尋字與焦點,
      // 結算/死亡畫面搜尋篩選不因重渲染中斷(round121)
      if (brUiEdit && brUiEdit.map === map[0] &&
          Date.now() - brUiEdit.at < 5000 &&
          !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName || ''))) {
        const inputs = grid.querySelectorAll('input');
        const target = inputs[brUiEdit.idx];
        if (target) {
          target.value = brUiEdit.value;
          target.focus();
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      brUiEdit = null;
    });
  }
  function brCapacity(root) {
    const cap = root.querySelector('.bag-n, .bag-cap b');
    const m = cap && cap.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    if (m) return parseInt(m[2], 10);
    const btn = document.getElementById('bag-btn');
    const m2 = btn && btn.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    return m2 ? parseInt(m2[2], 10) : 7;
  }
  // FPS:元素快取+校正節流。背包關閉且無結算時只剩isConnected/classList
  // 檢查,不query DOM、不讀layout(getClientRects會強制reflow,舊版每次
  // MutationObserver批次都呼叫,是局內掉幀主因)。
  let brBagEl = null, brResEl = null, brLastCorrectAt = 0;
  let brResCorrectedEl = null; // 結算只校正一次,之後手選不被搶(round113)
  // 進局自動選取（round95）：使用者要求進局內就選好、不手動開背包。
  // 查線上 atlas JS：K_() 開背包會 Di.paused=true（gg 標記），Cc() 關閉
  // 時解除暫停；$_() 有升級卡/補給/暫停/結算/倒下/放棄確認時 K_ 直接
  // 不開。做法：隱藏 #bag 視覺（visibility）→ 點 bag-btn 開 → 校正 →
  // 點 bag-x 關 → 還原視覺。畫面不閃爍，遊戲只短暫暫停（無校正約
  // 0.1 秒、有校正每點 60ms）。觸發：bag-btn 簽名（數字/more/full/
  // localStorage 選取）變化且距上次 >=5 秒，或 20 秒低頻保底；使用者
  // 已開背包、其他視窗開著、打字中、分頁背景時不觸發。FPS：只在
  // 1 秒定時 brScan 裡做便宜檢查，觸發才工作。
  let brAutoBusy = false, brAutoLastAt = 0, brAutoLastSig = null, brAutoSeenAt = 0;
  const BR_BLOCKERS = '#levelup:not(.hidden),#supply:not(.hidden),#pause:not(.hidden),' +
    '#result:not(.hidden),#fallen:not(.hidden),#quitconf:not(.hidden),.antibot:not(.hidden),' +
    '#charsheet:not(.hidden),#rifa:not(.hidden),#dialog:not(.hidden),.uidlg'; // round102:按C/抽獎/對話開著不自動開背包搶暫停
  function brAutoSig(btn) {
    let sel = '';
    try { sel = (JSON.parse(localStorage.getItem('ragna-survivors:bag') || '{}').sel || []).join(','); } catch (e) {}
    return (btn.textContent || '').replace('有物品篩選', '').trim() + '|' + // 標籤不算簽名變化
      (btn.classList.contains('more') ? 'm' : '') +
      (btn.classList.contains('full') ? 'f' : '') + '|' + sel;
  }
  function brMaybeAuto(now) {
    if (!brState.enabled || brState.autoOpen === false || brAutoBusy || brCorrecting) return;
    if (document.hidden) return;
    const ae = document.activeElement;
    if (ae && (/INPUT|TEXTAREA/.test(ae.tagName || '') || ae.isContentEditable)) return;
    const btn = document.getElementById('bag-btn');
    const hud = document.getElementById('field-hud');
    if (!btn || !hud || hud.classList.contains('hidden')) { brAutoSeenAt = 0; return; }
    if (!brBagEl || !brBagEl.isConnected) brBagEl = document.getElementById('bag');
    if (!brBagEl || !brBagEl.classList.contains('hidden')) return; // 使用者已開,不搶
    const map = brCorrectMap();
    if (!map || !brReserve(map[0]).some(Boolean)) return;
    if (document.querySelector(BR_BLOCKERS)) return;
    if (!brAutoSeenAt) { brAutoSeenAt = now; return; } // 進局先等2秒穩定
    if (now - brAutoSeenAt < 2000) return;
    const sig = brAutoSig(btn);
    const changed = sig !== brAutoLastSig;
    if (!(changed && now - brAutoLastAt >= 5000) && now - brAutoLastAt < 20000) return;
    brAutoBusy = true;
    brAutoLastAt = now;
    const bag = brBagEl;
    const prevVis = bag.style.visibility || '';
    bag.style.visibility = 'hidden';
    let closed = false;
    const done = () => {
      if (closed) return;
      closed = true;
      const x = bag.querySelector('.bag-x');
      if (x && !bag.classList.contains('hidden')) x.click(); // Cc() 解除暫停
      bag.style.visibility = prevVis;
      brAutoLastSig = brAutoSig(btn);
      brAutoBusy = false;
    };
    btn.click(); // K_():暫停+渲染列表
    setTimeout(() => {
      if (bag.classList.contains('hidden')) { done(); return; } // 遊戲拒開(結算/死亡等)
      brBuildUi(bag);
      brCorrect(bag, brCapacity(bag), done); // root 用整個背包(round120)
      setTimeout(done, 3000); // 保險:校正卡住也要關回去還原
    }, 50);
  }
  // 背包按鈕（5/7）下方小字「有物品篩選」：pointer-events:none 不擋點擊；
  // 遊戲重渲染洗掉後由 brScan 的 1 秒低頻掃描補上，不另開 observer/timer。
  let brBagBtnEl = null;
  function brEnsureBagBtnLabel() {
    if (!brBagBtnEl || !brBagBtnEl.isConnected) brBagBtnEl = document.getElementById('bag-btn');
    if (!brBagBtnEl) return;
    if (brBagBtnEl.querySelector('[data-zh-tw-bag-filter-label]')) return;
    const label = document.createElement('span');
    label.setAttribute('data-zh-tw-bag-filter-label', '1');
    label.textContent = '有物品篩選';
    label.style.cssText = 'display:block;font-size:10px;line-height:1.1;font-weight:700;pointer-events:none';
    brBagBtnEl.appendChild(label);
  }
  function brScan() {
    if (!document.body) return;
    brEnsureBagBtnLabel();
    if (!brBagEl || !brBagEl.isConnected) brBagEl = document.getElementById('bag');
    const now = Date.now();
    if (brBagEl && !brBagEl.classList.contains('hidden')) {
      if (!brResEl || brResEl.closest('.hidden')) brResCorrectedEl = null;
      brBuildUi(brBagEl);
      if (now - brLastCorrectAt >= 250) {
        brLastCorrectAt = now;
        brCorrect(brBagEl, brCapacity(brBagEl)); // root 用整個背包(round120)
      }
      return;
    }
    if (!brResEl || !brResEl.isConnected) brResEl = document.getElementById('res-bag');
    if (brResEl && !brResEl.closest('.hidden')) {
      brBuildUi(brResEl, { settlement: true }); // 結算也顯示指定格+匯出匯入(round114)
      // 死亡結算遊戲鎖定只帶出1件,點選校正無效,跳過不做無效點擊(round121)
      if (brIsDeathSettlement(brResEl)) return;
      // 結算畫面只在出現時校正一次：舊版每 500ms 重校正，使用者
      // 手選非指定道具（或取消指定）立刻被校正點回去，像被鎖住。
      // 列表還沒渲染（無 bag-it）時不標記，等下一輪掃描。
      // round129:判不到關卡時不消耗結算校正一次(舊版先標記、
      // brCorrect 因無關卡 no-op,之後判到/手選也不再自動選)
      if (brResCorrectedEl !== brResEl && brCorrectMap() &&
          now - brLastCorrectAt >= 500 &&
          brResEl.getClientRects().length &&
          brResEl.querySelector('button.bag-it[data-k]')) {
        brLastCorrectAt = now;
        brResCorrectedEl = brResEl;
        brCorrect(brResEl, brCapacity(brResEl), null, { settlement: true });
      }
      return;
    }
    brResCorrectedEl = null; // 結算關閉,下一場重新校正一次
    brMaybeAuto(now); // 局內背包關著:節流自動開→校正→關
  }
  window.__zhTwBagReserve = { plan: brPlan, slots: brSlots, reserve: brReserve, search: brSearch, state: () => brState, maps: BR_MAPS, maybeAuto: brMaybeAuto, exportLine: brExportLine, parseTxt: brParseReserveTxt, isDeath: brIsDeathSettlement, detect: () => { const m = brCurrentMap(); return m ? m[0] : null; } };
  // === 背包保留清單結束 ===

  function startDom() {
    if (!document.body) return;
    // 右下角橫列（右邊留 64px 避開遊戲右側一排按鍵）：未翻譯按鈕在懶人模式左邊，
    // 懶人模式往下補位到底部；每次按未翻譯都下載清單，點一次就歸 0 重置重新收集
    const bar = document.createElement('div');
    bar.setAttribute('data-zh-tw-ui', '1');
    bar.style.cssText = 'position:fixed;right:64px;bottom:8px;z-index:999999;display:flex;align-items:flex-end;gap:8px';
    const btn = document.createElement('button');
    btn.setAttribute('data-zh-tw-ui', '1');
    missingBtn = btn;
    updateMissingBtn();
    btn.style.cssText = 'font-size:12px;padding:4px 8px;opacity:.75;background:#222;color:#fff;border:1px solid #888;border-radius:6px;cursor:pointer';
    btn.addEventListener('click', () => { downloadMissing(); clearMissing(); });
    bar.appendChild(btn);
    bar.appendChild(amBuildUi());
    document.body.appendChild(bar);
    // round109:開局全頁掃描改分片閒置執行。原本同步 translateNode(body)
    // 掃全部隱藏面板,慢裝置上與遊戲載入搶主執行緒、載入畫面像卡住。
    // Observer 在下方同一 tick 註冊,新節點即時翻譯不受影響;靜態節點
    // 分片補掃完成前點開面板,點擊補掃(rescanPanels)也會翻。
    const scanQueue = [...document.body.childNodes];
    const scanSlice = () => {
      const t0 = Date.now();
      while (scanQueue.length && Date.now() - t0 < 8) translateNode(scanQueue.shift());
      if (scanQueue.length) setTimeout(scanSlice, 0);
    };
    setTimeout(scanSlice, 0);
    antibotScan();
    brScan();
    // 點局內右側背包按鈕（7/7）只切 #bag 的 hidden class，列表已渲染過時
    // 沒有 childList 變化、MutationObserver 不會觸發；補點擊監聽+定時掃描，
    // 確保每一關點開背包保留清單 UI 都出現（round91）。
    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('#bag-btn')) {
        setTimeout(brScan, 0); setTimeout(brScan, 200);
      }
    }, true);
    setInterval(() => { brScan(); antibotScan(); }, 1000); // antibot 無格子時一次 query 即退
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData') {
          // 輸入框/可編輯區內的文字是玩家輸入的，不翻
          const p = m.target.parentNode;
          const tag = p && (p.tagName || '').toUpperCase();
          if (tag !== 'TEXTAREA' && !(p && p.isContentEditable)) translateNode(m.target);
        }
        if (m.type === 'attributes' && m.attributeName !== 'class') translateNode(m.target); // placeholder 等標籤屬性後到也要翻;class 只供 antibot 偵測
        m.addedNodes && m.addedNodes.forEach(translateNode);
      }
      // round103:antibot 只在新增節點含檢查面板時掃,不每批 query
      for (const m of mutations) {
        let hit = false;
        if (m.type === 'attributes' && m.target.classList?.contains('antibot')) hit = true;
        if (!hit && m.addedNodes) for (const n of m.addedNodes) {
          if (n.nodeType === 1 && (n.classList?.contains('antibot') || n.classList?.contains('antibot-opt') || n.querySelector?.('.antibot-opt'))) { hit = true; break; }
        }
        if (hit) { antibotScan(); break; }
      }
      // FPS:局內HUD每幀變動都觸發observer,背包相關變動才掃保留清單;
      // 開背包靠click監聽、結算出現靠1秒定時器,閘門不影響功能。
      let brTouch = false;
      for (const m of mutations) {
        const t = m.target;
        if ((brBagEl && brBagEl.contains(t)) || (brResEl && brResEl.contains(t))) { brTouch = true; break; }
        if (m.addedNodes) for (const n of m.addedNodes) {
          if (n.id === 'bag' || n.id === 'res-bag') { brTouch = true; break; }
        }
        if (brTouch) break;
      }
      if (brTouch) brScan();
    }).observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: [...TRANSLATED_ATTRS, 'class'], // 不監聽 value，玩家輸入不碰;class 供 antibot 面板顯示偵測
    });
    // round71 即時補翻：點擊/按鍵開啟面板後，遊戲可能在同一幀後才填文字或換節點，
    // 在下一幀與 60/180ms 各補掃一次，第一次點開就正確，不用點旁邊再點回來。
    // round76 修卡頓：只認使用者真實操作（isTrusted）。自動移動每 80ms 重送模擬
    // WASD keydown 到多個目標，之前全被這裡接住、每幀全頁掃描，畫面非常卡；
    // 使用者按住 WASD/方向鍵移動與按鍵 repeat 也不開面板，一併略過。
    // 補掃再加節流合併：250ms 內只排一輪，rAF 也可取消，不重複掃。
    // round103:補掃只掃可見面板,不再全頁 translateNode(body)。
    // 販售/抽獎開啟當下全頁掃描(含聊天/物品欄 title)搶主執行緒凍結。
    const rescanPanels = () => {
      document.querySelectorAll('#rifa:not(.hidden),#charsheet:not(.hidden),#dialog:not(.hidden),.uidlg,#bag:not(.hidden)')
        .forEach((el) => translateNode(el, { skipHidden: true }));
    };
    let burstTimers = [];
    let burstRaf = 0;
    let burstLastAt = 0;
    const burstRescan = (e) => {
      if (!e || !e.isTrusted || e.repeat) return;
      if (e.type === 'keydown' && /^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code || '')) return;
      const now = Date.now();
      if (now - burstLastAt < 250) return;
      burstLastAt = now;
      burstTimers.forEach(clearTimeout); burstTimers = [];
      if (burstRaf) cancelAnimationFrame(burstRaf);
      burstRaf = requestAnimationFrame(() => { burstRaf = 0; rescanPanels(); });
      // round100:全頁補掃由 rAF+60+180 三次減為 rAF+180 兩次，
      // MutationObserver 已即時處理新增節點，補掃只是保險。
      burstTimers.push(setTimeout(rescanPanels, 180));
    };
    document.addEventListener('pointerdown', burstRescan, true);
    document.addEventListener('keydown', burstRescan, true);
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
