/* Shared 22-language locale runtime for /apps/ subpages (follow, everything-about-me, aria-magic-fan, night-cat, sponsor, haha).
 * Syncs with /apps/index.html and /apps/beta.html via SHARED_LOCALE_KEY ('aria-site-locale-preference-v1') + window.ARIA_I18N_EXTRA.
 */
(function () {
  'use strict';
  if (window.__ARIA_SITE_LOCALE_22_READY__) return;
  window.__ARIA_SITE_LOCALE_22_READY__ = true;

  const LOCALES = [
    ['zh-Hans', '简体中文'],
    ['zh-Hant', '繁體中文'],
    ['en-US', 'English (US)'],
    ['en-GB', 'English (UK)'],
    ['ja', '日本語'],
    ['ko', '한국어'],
    ['de', 'Deutsch'],
    ['fr', 'Français'],
    ['es', 'Español'],
    ['it', 'Italiano'],
    ['pt', 'Português'],
    ['nl', 'Nederlands'],
    ['sv', 'Svenska'],
    ['fi', 'Suomi'],
    ['no', 'Norsk'],
    ['da', 'Dansk'],
    ['is', 'Íslenska'],
    ['pl', 'Polski'],
    ['cs', 'Čeština'],
    ['el', 'Ελληνικά'],
    ['ru', 'Русский'],
    ['ar', 'العربية']
  ];
  const LOCALE_SHORT = {
    'zh-Hans': '简体', 'zh-Hant': '繁體', 'en-US': 'EN US', 'en-GB': 'EN UK',
    'ja': '日本語', 'ko': '한국어', 'de': 'DE', 'fr': 'FR', 'es': 'ES',
    'it': 'IT', 'pt': 'PT', 'nl': 'NL', 'sv': 'SV', 'fi': 'FI', 'no': 'NO',
    'da': 'DA', 'is': 'IS', 'pl': 'PL', 'cs': 'CS', 'el': 'EL', 'ru': 'RU', 'ar': 'AR'
  };
  const SHARED_LOCALE_KEY = 'aria-site-locale-preference-v1';

  let curLocale = 'en-US';
  let curLocaleMode = 'auto';

  function localeToLang(v) {
    return String(v || '').slice(0, 2) === 'zh' ? 'zh' : 'en';
  }
  function canonicalBrowserLanguage(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try { return Intl.getCanonicalLocales(value.trim())[0] || null; } catch (_) { return null; }
  }
  function supportedBrowserLocale(tag) {
    const parts = tag.toLowerCase().split('-');
    const language = parts[0];
    const script = /^[a-z]{4}$/.test(parts[1] || '') ? parts[1] : null;
    const region = parts[script ? 2 : 1];
    if (language === 'zh') {
      if (script === 'hans' || script === 'hant') return script === 'hant' ? 'zh-Hant' : 'zh-Hans';
      return ['tw', 'hk', 'mo'].includes(region) ? 'zh-Hant' : 'zh-Hans';
    }
    if (language === 'en') return region === 'gb' ? 'en-GB' : 'en-US';
    if (language === 'nb' || language === 'nn') return 'no';
    if (['ja', 'ko', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'sv', 'fi', 'no', 'da', 'is', 'pl', 'cs', 'el', 'ru', 'ar'].includes(language)) return language;
    return null;
  }
  function resolveBrowserLocale(languages, language) {
    let valid = (Array.isArray(languages) ? languages : []).map(canonicalBrowserLanguage).filter(Boolean);
    if (!valid.length) {
      const fb = canonicalBrowserLanguage(language);
      if (fb) valid = [fb];
    }
    for (const tag of valid) {
      const sup = supportedBrowserLocale(tag);
      if (sup) return sup;
    }
    return 'en-US';
  }
  function parseSharedLocalePreference(raw) {
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
      if (value.mode === 'auto' && value.locale === null) return { mode: 'auto', locale: null };
      if (value.mode === 'manual' && LOCALES.some(row => row[0] === value.locale)) {
        return { mode: 'manual', locale: value.locale };
      }
    } catch (_) {}
    return null;
  }
  function resolveInitialLocale() {
    let q = '';
    try { q = String(new URLSearchParams(location.search).get('lang') || '').toLowerCase(); } catch (_) {}
    const QL = {
      'en': 'en-US', 'en-us': 'en-US', 'en-gb': 'en-GB',
      'zh': 'zh-Hans', 'zh-hans': 'zh-Hans', 'zh-hant': 'zh-Hant',
      'ja': 'ja', 'ko': 'ko', 'de': 'de', 'fr': 'fr', 'es': 'es', 'it': 'it',
      'pt': 'pt', 'nl': 'nl', 'sv': 'sv', 'fi': 'fi', 'no': 'no', 'nb': 'no',
      'nn': 'no', 'da': 'da', 'is': 'is', 'pl': 'pl', 'cs': 'cs', 'el': 'el',
      'ru': 'ru', 'ar': 'ar'
    };
    if (QL[q]) return { locale: QL[q], mode: 'manual' };

    let savedShared = null, savedLocale = null, savedLang = null, savedMode = null;
    try {
      savedShared = localStorage.getItem(SHARED_LOCALE_KEY);
      savedLocale = localStorage.getItem('hasLocale');
      savedLang = localStorage.getItem('hasLang');
      savedMode = localStorage.getItem('hasLocaleMode');
    } catch (_) {}
    const shared = parseSharedLocalePreference(savedShared);
    if (shared) {
      if (shared.mode === 'manual' && shared.locale) return { locale: shared.locale, mode: 'manual' };
      return { locale: resolveBrowserLocale(navigator.languages, navigator.language), mode: 'auto' };
    }
    if (savedMode !== 'auto') {
      if (LOCALES.some(x => x[0] === savedLocale)) return { locale: savedLocale, mode: 'manual' };
      if (savedLang === 'zh' || savedLang === 'en') {
        return { locale: savedLang === 'zh' ? 'zh-Hans' : 'en-US', mode: 'manual' };
      }
    }
    return { locale: resolveBrowserLocale(navigator.languages, navigator.language), mode: 'auto' };
  }

  const HANT = {
    'Harry Wood，Aria 输入法创始人，资深用户体验设计师与 AI 产品 Builder。深耕 IT 行业 20 余载，曾就职于 Salesforce、HSBC 汇丰银行、Accenture 埃森哲、Avanade 埃维诺、Tencent 腾讯、Huawei 华为、XPeng 小鹏汽车、Biostime 合生元等世界 500 强与科技领军企业，担任设计总监与 Design Lead，拥有成熟的设计团队管理视野与一线全链路产品设计经验。':
      'Harry Wood，Aria 輸入法創始人，資深用戶體驗設計師與 AI 產品 Builder。深耕 IT 行業 20 餘載，曾就職於 Salesforce、HSBC 匯豐銀行、Accenture 埃森哲、Avanade 埃維諾、Tencent 騰訊、Huawei 華為、XPeng 小鵬汽車、Biostime 合生元等世界 500 強與科技領軍企業，擔任設計總監與 Design Lead，擁有成熟的設計團隊管理視野與一線全鏈路產品設計經驗。',
    '目前，由 Harry Wood 独立打造的 Aria 输入法（Aria Magic Voice）、i人洞府（Every Thing about Me）、记住我（Remember Me）、哈哈新闻资讯、暗影卫士等多款 App 均已通过苹果 App Store 严格审核并正式上线。从产品构想、体验架构、视觉设计，到全栈代码、测试上架与宣发推广，均由其一人独立闭环完成，拥有 100% 独立知识产权。':
      '目前，由 Harry Wood 獨立打造的 Aria 輸入法（Aria Magic Voice）、i人洞府（Every Thing about Me）、記住我（Remember Me）、哈哈新聞資訊、暗影衛士等多款 App 均已通過蘋果 App Store 嚴格審核並正式上線。從產品構想、體驗架構、視覺設計，到全棧代碼、測試上架與宣發推廣，均由其一人獨立閉環完成，擁有 100% 獨立知識產權。',
    '如果您的企业或团队有业务咨询、项目顾问或深度合作意向，欢迎联系：':
      '如果您的企業或團隊有業務諮詢、項目顧問或深度合作意向，歡迎聯繫：',
    '电脑前扫码，手机上直接点按钮。': '電腦前掃碼，手機上直接點按鈕。',
    '正在电脑前 → 用手机扫二维码；正在手机上看这页 → 直接点按钮，不用扫码。':
      '正在電腦前 → 用手機掃二維碼；正在手機上看這頁 → 直接點按鈕，不用掃碼。',
    '小红书': '小紅書', '小红书号': '小紅書號', '微信公众号': '微信公眾號',
    '抖音号': '抖音號', '今日头条': '今日頭條', '用户名': '用戶名', '哔哩哔哩': '嗶哩嗶哩',
    '国内': '國內', '国际': '國際', '关于我': '關於我', '关注我': '關注我', '关注': '關注',
    '官网': '官網', '邮箱': '郵箱', '商务合作': '商務合作', '用户反馈': '用戶反饋', '问题反馈': '問題反饋',
    '支持': '支持', '赞助': '贊助', '内测申请': '內測申請', '哈哈资讯': '哈哈資訊',
    '魔法猫': '魔法貓', '记住我': '記住我', '输入法': '輸入法', '散热风扇': '散熱風扇',
    '简体中文': '簡體中文', '跟随浏览器语言': '跟隨瀏覽器語言',
    '切换到深色': '切換到深色', '切换到浅色': '切換到淺色', '收起侧栏': '收起側欄', '展开侧栏': '展開側欄',
    '电脑端': '電腦端', '平板端': '平板端', '手机端': '手機端', '浏览端': '瀏覽端',
    '退休时间速查表': '退休時間速查表', '养老金计算器': '養老金計算器', '免费版': '免費版',
    '下载免费版': '下載免費版', '购买': '購買', '两个版本': '兩個版本', '它能做什么': '它能做什麼',
    '常见问题': '常見問題', '逐级智能温控': '逐級智能溫控', '过热保护': '過熱保護',
    '持续高温': '持續高溫', '菜单栏': '菜單欄', '转速': '轉速', '温度': '溫度',
    '硬盘': '硬盤', '电池': '電池', '自动': '自動', '自定义': '自定義', '全速': '全速',
    '终身买断': '終身買斷', '一次买断': '一次買斷', '终身可用': '終身可用', '订阅': '訂閱',
    '锁屏': '鎖屏', '黑屏': '黑屏', '让': '讓', '继续': '繼續', '干活': '幹活',
    '无需': '無需', '电话': '電話', '咨询': '諮詢', '帮助': '幫助', '资料': '資料',
    '注册': '註冊', '上传': '上傳', '本地': '本地', '隐私': '私隱', '设备': '設備',
    '取消': '取消', '发送': '發送', '关闭': '關閉', '联系': '聯繫'
  };
  const HANT_KEYS = Object.keys(HANT).sort((a, b) => b.length - a.length);
  function toHant(t) {
    let out = t;
    for (let i = 0; i < HANT_KEYS.length; i++) {
      const k = HANT_KEYS[i];
      if (out.indexOf(k) >= 0) out = out.split(k).join(HANT[k]);
    }
    return out;
  }

  const GB_SPELL = {
    'color': 'colour', 'colors': 'colours', 'license': 'licence', 'organize': 'organise',
    'organized': 'organised', 'customize': 'customise', 'customized': 'customised',
    'analyze': 'analyse', 'catalog': 'catalogue', 'center': 'centre',
    'behavior': 'behaviour', 'favorite': 'favourite'
  };
  const GB_KEYS = Object.keys(GB_SPELL);

  const textSnapshots = new WeakMap();
  const attrSnapshots = new WeakMap();

  function translateOne(text) {
    if (curLocale === 'zh-Hant') return toHant(text);
    if (curLocale === 'en-GB') {
      let out = text;
      for (let i = 0; i < GB_KEYS.length; i++) {
        const key = GB_KEYS[i];
        out = out.replace(new RegExp('\\b' + key + '\\b', 'g'), GB_SPELL[key]);
      }
      return out;
    }
    const dict = window.ARIA_I18N_EXTRA && window.ARIA_I18N_EXTRA[curLocale];
    if (dict) {
      const trimmed = text.trim();
      if (dict[trimmed]) return text.replace(trimmed, dict[trimmed]);
    }
    return text;
  }

  function snapshotValue(map, key, current) {
    const prior = map.get(key);
    const base = (prior && current === prior.rendered) ? prior.base : current;
    const rendered = translateOne(base);
    map.set(key, { base, rendered });
    return rendered;
  }

  function skipNode(el) {
    return !!(el && el.closest && el.closest('script,style,code,pre,textarea,input,[data-noloc],[data-haha-news],.haha-news-body,#haha-feed,.mnu'));
  }

  function applyLocaleText() {
    if (!document.body) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        return (!p || skipNode(p)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = w.nextNode())) {
      n.nodeValue = snapshotValue(textSnapshots, n, n.nodeValue);
    }
    document.querySelectorAll('[aria-label],[aria-description],[title],[placeholder],[alt]').forEach(el => {
      if (skipNode(el)) return;
      let values = attrSnapshots.get(el);
      if (!values) { values = new Map(); attrSnapshots.set(el, values); }
      for (const name of ['aria-label', 'aria-description', 'title', 'placeholder', 'alt']) {
        const current = el.getAttribute(name);
        if (current === null) continue;
        el.setAttribute(name, snapshotValue(values, name, current));
      }
    });
  }

  function setPageLangVar(l) {
    try {
      if (typeof window.__ariaSetPageLang === 'function') {
        window.__ariaSetPageLang(l);
      } else {
        // Fallback for pages with top-level `let lang`
        try { (0, eval)('lang = ' + JSON.stringify(l)); } catch (_) {}
      }
    } catch (_) {}
  }

  function syncMenuScrollStyle() {
    if (document.getElementById('aria-mnu-22-style')) return;
    const st = document.createElement('style');
    st.id = 'aria-mnu-22-style';
    st.textContent = '#mnuLang{max-height:min(72vh,520px);overflow-y:auto;overscroll-behavior:contain;min-width:176px}';
    (document.head || document.documentElement).appendChild(st);
  }

  function localeMenuItems() {
    const l = localeToLang(curLocale);
    const extra = window.ARIA_I18N_EXTRA && window.ARIA_I18N_EXTRA[curLocale];
    const follow = curLocale === 'zh-Hant' ? '跟隨瀏覽器語言' : (l === 'zh' ? '跟随浏览器语言' : ((extra && extra['Follow browser language']) || 'Follow browser language'));
    return [['auto', follow]].concat(LOCALES);
  }

  function applyResolvedLocale(value) {
    curLocale = value;
    const l = localeToLang(value);
    document.documentElement.lang = value;
    document.documentElement.dir = (value === 'ar' ? 'rtl' : 'ltr');
    setPageLangVar(l);
    window.__p8Lang = function () { return l; };
    window.__p8IntroLang = function () { return l; };
    const p8Scope = document.querySelector('.p8-scope');
    if (p8Scope) p8Scope.setAttribute('data-l', l);
  }

  function refreshAll() {
    const l = localeToLang(curLocale);
    setPageLangVar(l);
    try { if (typeof render === 'function') render(); } catch (_) {}
    try { if (typeof window.__ariaPagePaint === 'function') window.__ariaPagePaint(); } catch (_) {}
    const p8Scope = document.querySelector('.p8-scope');
    if (p8Scope) p8Scope.setAttribute('data-l', l);
    const lb = document.getElementById('lang');
    if (lb) lb.textContent = LOCALE_SHORT[curLocale] || 'EN US';
    applyLocaleText();
  }

  function setLocale(value) {
    if (value !== 'auto' && !LOCALES.some(x => x[0] === value)) return;
    curLocaleMode = value === 'auto' ? 'auto' : 'manual';
    const resolved = value === 'auto' ? resolveBrowserLocale(navigator.languages, navigator.language) : value;
    applyResolvedLocale(resolved);
    try {
      localStorage.setItem(SHARED_LOCALE_KEY, JSON.stringify({
        mode: curLocaleMode,
        locale: curLocaleMode === 'manual' ? resolved : null
      }));
      localStorage.setItem('hasLocaleMode', curLocaleMode);
      if (curLocaleMode === 'manual') {
        localStorage.setItem('hasLocale', resolved);
        localStorage.setItem('hasLang', localeToLang(resolved));
      } else {
        localStorage.setItem('hasLang', localeToLang(resolved));
      }
    } catch (_) {}
    refreshAll();
  }

  window.__ariaApplyLocale22 = function () {
    const lb = document.getElementById('lang');
    if (lb) lb.textContent = LOCALE_SHORT[curLocale] || 'EN US';
    applyLocaleText();
  };
  window.__ariaGetLocale22 = function () { return curLocale; };
  window.__ariaSetLocale22 = setLocale;

  syncMenuScrollStyle();

  // Hook MENU.lang cleanly so clicking #lang shows all 22 languages + Follow browser language
  try {
    if (typeof MENU !== 'undefined' && MENU && MENU.lang) {
      MENU.lang.items = localeMenuItems;
      MENU.lang.cur = function () { return curLocaleMode === 'auto' ? 'auto' : curLocale; };
      MENU.lang.set = function (v) { setLocale(v); };
    }
  } catch (_) {}

  /* Preserve 22-language translations when #sbToggle / #theme trigger page render(), and allow scrolling inside .mnu */
  if (typeof window.closeMenus === 'function' && !window.__ariaMnuScrollFixed) {
    window.__ariaMnuScrollFixed = true;
    window.removeEventListener('scroll', window.closeMenus, true);
    window.addEventListener('scroll', function (e) {
      if (e && e.target && e.target.closest && e.target.closest('.mnu')) return;
      window.closeMenus();
    }, true);
  }
  if (typeof window.render === 'function' && !window.__ariaRenderWrapped22 && !window.__spV7RenderWrapped) {
    window.__ariaRenderWrapped22 = true;
    const _origPageRender = window.render;
    let _inLocaleRender = false;
    window.render = function () {
      if (_inLocaleRender) return _origPageRender.apply(this, arguments);
      _inLocaleRender = true;
      try {
        const res = _origPageRender.apply(this, arguments);
        const lb = document.getElementById('lang');
        if (lb) lb.textContent = LOCALE_SHORT[curLocale] || 'EN US';
        applyLocaleText();
        return res;
      } finally {
        _inLocaleRender = false;
      }
    };
  }

  const init = resolveInitialLocale();
  curLocaleMode = init.mode;
  applyResolvedLocale(init.locale);
  refreshAll();

  window.addEventListener('languagechange', function () {
    if (curLocaleMode === 'auto') {
      applyResolvedLocale(resolveBrowserLocale(navigator.languages, navigator.language));
      refreshAll();
    }
  });
})();
