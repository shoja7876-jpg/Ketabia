'use strict';

/**
 * Ketabia | کتابیا — منطق سمت کاربر
 * حقوق این سایت برای شجاع محفوظ است. © 2026 Shoja — All rights reserved.
 * همهٔ متن‌های دریافتی از API فقط با textContent در DOM قرار می‌گیرند
 * تا هیچ‌گاه به‌عنوان HTML تفسیر نشوند.
 */
(function () {
  const SUGGESTED_TOPICS = [
    'فلسفه اسلامی',
    'فلسفه غرب',
    'عرفان و تصوف',
    'شعر فارسی',
    'داستان ایرانی',
    'ادبیات جهان',
    'تاریخ ایران باستان',
    'تاریخ معاصر ایران',
    'تاریخ اسلام',
    'تاریخ جهان',
    'روان‌شناسی اجتماعی',
    'روان‌شناسی کودک',
    'توسعه فردی',
    'داستان کودک',
    'شعر کودک',
    'علمی تخیلی',
    'نجوم و کیهان',
    'هوش مصنوعی',
    'ریاضیات',
    'محیط زیست',
    'سینما',
    'موسیقی',
    'هنر',
    'معماری',
    'جامعه‌شناسی',
    'اقتصاد',
    'کسب‌وکار',
    'موفقیت',
    'آشپزی',
    'تغذیه',
    'سلامت',
    'سفرنامه'
  ];
  const DEFAULT_QUERY = 'فلسفه';
  const FALLBACK_SUGGESTION = 'تاریخ ایران';
  const SOURCE_LABELS = {
    taaghche: 'طاقچه',
    fidibo: 'فیدیبو',
    ketabrah: 'کتاب‌راه',
    openlibrary: 'کتابخانهٔ باز'
  };
  const COVER_THEMES = ['olive', 'sand', 'ink', 'gold', 'cream', 'sage', 'clay'];
  const MAX_QUERY_LENGTH = 80;
  const PAGE_SIZE = 8;
  const MAX_BOOKS = 24;
  const MAX_PAGE = 100;
  const FILTER_TEXT_MAX = 80;
  const MAX_PRICE_FILTER = 1e12;
  const MAX_PAGES_FILTER = 100000;
  const MIN_YEAR_FILTER = 1200;
  const MAX_YEAR_FILTER = 1500;
  const MAX_TITLE_LENGTH = 180;
  const MAX_AUTHOR_LENGTH = 90;
  const MAX_PUBLISHER_LENGTH = 80;
  const MAX_CATEGORY_LENGTH = 90;
  const MAX_DESCRIPTION_LENGTH = 300;
  const MAX_AMOUNT = 1e12;
  const MIN_LOADING_MS = 450;
  const PAGINATION_LOADING_MS = 220;
  const CLIENT_TIMEOUT_MS = 18000;
  const COVER_TIMEOUT_MS = 2800;
  const UNKNOWN_AUTHOR = 'نویسندهٔ ناشناس';
  const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ALT_TOPICS = [
    'فلسفه',
    'رمان',
    'شعر فارسی',
    'تاریخ ایران',
    'روان‌شناسی',
    'کودک',
    'توسعه فردی',
    'ادبیات',
    'هوش مصنوعی',
    'سفرنامه',
    'جامعه‌شناسی',
    'آشپزی',
    'نجوم و کیهان',
    'سینما',
    'اقتصاد',
    'علمی تخیلی'
  ];
  const DETAIL_TIMEOUT_MS = 22000;
  const RELATED_TIMEOUT_MS = 22000;
  const RANDOM_TIMEOUT_MS = 18000;
  const FINDER_TIMEOUT_MS = 15000;
  const FINDER_CUSTOM = '__custom__';

  const LIBRARY_STORAGE_KEY = 'ketabia:library:v1';
  const COMPARE_STORAGE_KEY = 'ketabia:compare:v1';
  const PROFILE_STORAGE_KEY = 'ketabia:profile:v1';
  const MAX_LIBRARY_ITEMS = 200;
  const MAX_COMPARE_ITEMS = 4;
  const MAX_PROFILE_NAME = 40;
  const RECENT_RANDOM_LIMIT = 10;
  const LIBRARY_STATUSES = {
    want: 'می‌خواهم بخوانم',
    reading: 'در حال خواندن',
    read: 'خواندم'
  };
  const LIBRARY_STATUS_ORDER = ['want', 'reading', 'read'];
  const DEFAULT_PROFILE_NAME = 'کتاب‌خوان';

  const FINDER_TOPICS = [
    { value: 'فلسفه', label: 'فلسفه و پرسش‌های بزرگ', desc: 'برای وقتی که ذهن‌تان دنبال فکر تازه‌ای است' },
    { value: 'رمان', label: 'رمان و داستان', desc: 'برای گم شدن در یک قصهٔ خوب' },
    { value: 'شعر فارسی', label: 'شعر فارسی', desc: 'برای وقتی که زبان، حال آدم را عوض می‌کند' },
    { value: 'تاریخ ایران', label: 'تاریخ ایران', desc: 'برای سفر به گذشتهٔ این سرزمین' },
    { value: 'روان‌شناسی', label: 'روان‌شناسی', desc: 'برای شناخت بهتر ذهن و رفتار آدم‌ها' },
    { value: 'توسعه فردی', label: 'رشد و توسعهٔ فردی', desc: 'برای ساختن عادت‌ها و روزهای بهتر' },
    { value: 'کودک', label: 'کودک و نوجوان', desc: 'برای هدیه‌ای که با کنجکاوی همراه است' },
    { value: 'نجوم و کیهان', label: 'علم و کیهان', desc: 'برای کنجکاوی دربارهٔ جهان و فناوری' }
  ];
  const FINDER_STEPS = [
    {
      id: 'topic',
      question: 'دنبال چه حال‌وهوایی هستید؟',
      hint: 'از پیشنهادهای سریع یکی را انتخاب کنید یا موضوع دلخواه‌تان را پایین بنویسید.',
      options: FINDER_TOPICS,
      allowCustomTopic: true
    },
    {
      id: 'format',
      question: 'دوست دارید کتاب را چطور بخوانید؟',
      hint: 'هر طور راحت‌ترید؛ اگر فرقی نمی‌کند، «فرقی ندارد» را انتخاب کنید.',
      options: [
        { value: 'all', label: 'فرقی ندارد', desc: 'هر کتابی که بهتر جواب بدهد' },
        { value: 'print', label: 'چاپی یا الکترونیکی', desc: 'ترجیح می‌دهم متن را بخوانم' },
        { value: 'audio', label: 'کتاب صوتی', desc: 'دوست دارم کتاب را بشنوم' }
      ]
    },
    {
      id: 'budget',
      question: 'چه بودجه‌ای برای این کتاب در نظر دارید؟',
      hint: 'یکی از بازه‌ها را انتخاب کنید، سقف دلخواه‌تان را بنویسید یا «بودجه مهم نیست» را بزنید.',
      options: [
        { value: '100000', label: 'تا ۱۰۰٬۰۰۰ تومان', desc: 'کتاب‌های مقرون‌به‌صرفه' },
        { value: '300000', label: 'تا ۳۰۰٬۰۰۰ تومان', desc: 'بازهٔ رایج کتاب‌های بازار' },
        { value: '600000', label: 'تا ۶۰۰٬۰۰۰ تومان', desc: 'برای کتاب‌های قطور و مجموعه‌ها' },
        { value: 'all', label: 'بودجه مهم نیست', desc: 'قیمت را در نظر نگیر' },
        { value: FINDER_CUSTOM, label: 'سقف دلخواه من', desc: 'هر مبلغی که می‌خواهید، خودتان بنویسید' }
      ]
    },
    {
      id: 'volume',
      question: 'حجم کتاب چقدر باشد؟',
      hint: 'اگر عجله دارید کتاب کوتاه‌تر را انتخاب کنید؛ بازهٔ دلخواه صفحات را هم می‌توانید خودتان وارد کنید.',
      options: [
        { value: 'short', label: 'کوتاه؛ تا ۲۰۰ صفحه', desc: 'در یک یا دو نشست تمام می‌شود' },
        { value: 'medium', label: 'متوسط؛ ۲۰۰ تا ۴۵۰ صفحه', desc: 'برای مطالعهٔ چند هفته‌ای' },
        { value: 'long', label: 'حجیم؛ بیش از ۴۵۰ صفحه', desc: 'برای وقتی که دنبال یک همراه جدی هستید' },
        { value: 'all', label: 'حجم مهم نیست', desc: 'هر چه مناسب‌تر باشد' },
        { value: FINDER_CUSTOM, label: 'بازهٔ دلخواه صفحات', desc: 'از چند صفحه تا چند صفحه، به انتخاب خودتان' }
      ]
    }
  ];

  /* ------------------------------------------------------------- المان‌ها */

  const searchPanel = document.querySelector('.search-panel');
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const clearButton = document.getElementById('clear-button');
  const searchButton = document.getElementById('search-button');
  const searchButtonLabel = document.getElementById('search-button-label');
  const searchButtonIcon = document.getElementById('search-button-icon');
  const searchButtonSpinner = document.getElementById('search-button-spinner');
  const searchHint = document.getElementById('search-hint');
  const chips = Array.from(document.querySelectorAll('.chip[data-topic]'));

  const resultsSection = document.getElementById('results');
  const resultsTitle = document.getElementById('results-title');
  const resultsSubtitle = document.getElementById('results-subtitle');
  const resultsCount = document.getElementById('results-count');
  const resultsBody = document.getElementById('results-body');
  const liveStatus = document.getElementById('live-status');

  const libraryOpenButton = document.getElementById('library-open');
  const libraryCount = document.getElementById('library-count');
  const finderOpenButton = document.getElementById('finder-open');
  const randomOpenButton = document.getElementById('random-open');
  const compareOpenButton = document.getElementById('compare-open');
  const compareCount = document.getElementById('compare-count');
  const compareTrayRoot = document.getElementById('compare-tray-root');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  const filtersToggle = document.getElementById('filters-toggle');
  const filtersForm = document.getElementById('filters-form');
  const filtersBadge = document.getElementById('filters-badge');
  const filtersHint = document.getElementById('filters-hint');
  const filtersReset = document.getElementById('filters-reset');
  const filterInputs = {
    author: document.getElementById('filter-author'),
    publisher: document.getElementById('filter-publisher'),
    category: document.getElementById('filter-category'),
    format: document.getElementById('filter-format'),
    minPrice: document.getElementById('filter-min-price'),
    maxPrice: document.getElementById('filter-max-price'),
    minPages: document.getElementById('filter-min-pages'),
    maxPages: document.getElementById('filter-max-pages'),
    minYear: document.getElementById('filter-min-year'),
    maxYear: document.getElementById('filter-max-year'),
    minRating: document.getElementById('filter-min-rating')
  };

  /* --------------------------------------------------------------- وضعیت */

  const state = {
    query: '',
    lastQuery: '',
    status: 'idle',
    books: [],
    page: 1,
    total: null,
    totalExact: false,
    hasMore: false,
    filters: emptyFilters(),
    lastAttempt: null,
    controller: null,
    requestId: 0,
    library: [],
    compare: [],
    profile: { name: '' },
    modal: null,
    detail: null,
    finder: null,
    libraryTaste: { key: null, status: 'idle', books: [], controller: null, requestId: 0 },
    libraryFilter: 'all',
    recentRandom: []
  };

  /* --------------------------------------------------------------- ابزار */

  class ApiError extends Error {
    constructor(message) {
      super(message);
      this.name = 'ApiError';
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function toPersianDigits(value) {
    return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
  }

  function toAsciiDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
      .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function setLiveMessage(message) {
    if (!liveStatus) return;
    liveStatus.textContent = '';
    window.setTimeout(() => {
      liveStatus.textContent = message;
    }, 40);
  }

  /* ---------------------------------------------------------------- آیکون‌ها */

  const ICONS = {
    user: [
      ['circle', { cx: '12', cy: '8', r: '3.6' }],
      ['path', { d: 'M4.6 20c1.2-3.4 4-5.2 7.4-5.2s6.2 1.8 7.4 5.2' }]
    ],
    calendar: [
      ['rect', { x: '3.5', y: '5', width: '17', height: '15.5', rx: '3' }],
      ['path', { d: 'M8 3v4M16 3v4M3.5 10h17' }]
    ],
    external: [['path', { d: 'M17 17 7 7M16 7H7v9' }]],
    refresh: [
      ['path', { d: 'M20 11a8 8 0 0 0-14.8-2.8M4 4v4.5h4.5' }],
      ['path', { d: 'M4 13a8 8 0 0 0 14.8 2.8M20 20v-4.5h-4.5' }]
    ],
    arrowLeft: [['path', { d: 'M19 12H5m7-7-7 7 7 7' }]],
    book: [
      ['path', { d: 'M12 7c-2-1.6-4.6-2.3-7.5-2.3v12.1c2.9 0 5.5.7 7.5 2.3 2-1.6 4.6-2.3 7.5-2.3V4.7C16.6 4.7 14 5.4 12 7Z' }],
      ['path', { d: 'M12 7v12.1M8.5 9.4c.9 0 1.8.2 2.5.5M15.5 9.4c-.9 0-1.8.2-2.5.5' }]
    ],
    offline: [
      ['path', { d: 'M3 3l18 18' }],
      ['path', { d: 'M8.6 15.8a5 5 0 0 1 6.8 0' }],
      ['path', { d: 'M5.2 12.3a10 10 0 0 1 4.2-2.4M18.8 12.3a10 10 0 0 0-4.5-2.5' }],
      ['path', { d: 'M2.2 8.7a15 15 0 0 1 4.4-2.8M21.8 8.7a15 15 0 0 0-9.9-3.6' }],
      ['circle', { cx: '12', cy: '19', r: '1', fill: 'currentColor', stroke: 'none' }]
    ],
    bookmark: [['path', { d: 'M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.6L6 20V5.5a1 1 0 0 1 1-1Z' }]],
    compare: [
      ['rect', { x: '3.5', y: '5', width: '7', height: '14', rx: '2' }],
      ['rect', { x: '13.5', y: '5', width: '7', height: '14', rx: '2' }],
      ['path', { d: 'M7 9.5h.01M7 13h.01M17 9.5h.01M17 13h.01' }]
    ],
    info: [
      ['circle', { cx: '12', cy: '12', r: '8.5' }],
      ['path', { d: 'M12 11v5.2M12 7.7v.01' }]
    ],
    star: [['path', { d: 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z' }]],
    dice: [
      ['rect', { x: '4', y: '4', width: '16', height: '16', rx: '4.5' }],
      ['circle', { cx: '9', cy: '9', r: '1', fill: 'currentColor', stroke: 'none' }],
      ['circle', { cx: '15', cy: '15', r: '1', fill: 'currentColor', stroke: 'none' }],
      ['circle', { cx: '12', cy: '12', r: '1', fill: 'currentColor', stroke: 'none' }],
      ['circle', { cx: '15', cy: '9', r: '1', fill: 'currentColor', stroke: 'none' }],
      ['circle', { cx: '9', cy: '15', r: '1', fill: 'currentColor', stroke: 'none' }]
    ],
    bot: [
      ['rect', { x: '4.5', y: '7.5', width: '15', height: '11.5', rx: '4.5' }],
      ['path', { d: 'M12 3.5v4M2.5 11.2v4M21.5 11.2v4M8.8 12.2h.01M15.2 12.2h.01M9.6 15.4c1.5.9 3.3.9 4.8 0' }]
    ],
    close: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
    trash: [
      ['path', { d: 'M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.1h9.4L17.5 7M10 10.8v5M14 10.8v5' }]
    ],
    check: [['path', { d: 'm5 12.5 4.5 4.5L19 7.5' }]],
    chevronDown: [['path', { d: 'm6 9 6 6 6-6' }]]
  };

  function createIcon(name, className) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    if (className) svg.setAttribute('class', className);
    const shapes = ICONS[name] || [];
    for (const [tag, attrs] of shapes) {
      const shape = document.createElementNS(SVG_NS, tag);
      for (const [attr, value] of Object.entries(attrs)) {
        shape.setAttribute(attr, value);
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  /* ------------------------------------------------------- اعتبارسنجی داده */

  /** حذف نویسه‌های کنترلی و نشانه‌های دوسویه؛ نیم‌فاصله (U+200C) حفظ می‌شود. */
  function cleanClientText(value, maxLength) {
    if (typeof value !== 'string') return '';
    const clean = value
      .replace(/[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return '';
    if (clean.length <= maxLength) return clean;
    return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
  }

  function positiveInt(value, max) {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max
      ? value
      : null;
  }

  function normalizeRating(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 5) {
      return null;
    }
    return Math.round(value * 10) / 10;
  }

  /** فقط نشانی جلدِ از پیش شناخته‌شدهٔ همان منبع پذیرفته می‌شود. */
  function isAllowedCoverUrl(source, raw) {
    if (typeof raw !== 'string' || raw.length > 320) return false;
    let url;
    try {
      url = new URL(raw);
    } catch {
      return false;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;

    const host = url.hostname.toLowerCase();
    const pathname = url.pathname;

    if (source === 'taaghche') {
      return (
        host === 'img.taaghche.com' &&
        !url.search &&
        !url.hash &&
        /^\/(?:frontCover|audioCover|cover)\/\d{1,12}\.(?:jpe?g|png|webp)$/i.test(pathname)
      );
    }

    if (source === 'fidibo') {
      return (
        host === 'cdn.fidibo.com' &&
        !url.search &&
        !url.hash &&
        /^\/[A-Za-z0-9/_-]{4,200}\.(?:jpe?g|png|webp)$/i.test(pathname) &&
        !pathname.includes('..') &&
        !pathname.includes('//')
      );
    }

    if (source === 'ketabrah') {
      return (
        host === 'img.ketabrah.com' &&
        !url.search &&
        !url.hash &&
        /^\/img\/s\/\d{1,20}\.(?:jpe?g|png|webp)$/i.test(pathname)
      );
    }

    if (source === 'openlibrary') {
      return (
        host === 'covers.openlibrary.org' &&
        !url.hash &&
        /^\/b\/id\/\d{1,12}-[SML]\.jpg$/.test(pathname) &&
        (!url.search || url.search === '?default=false')
      );
    }

    return false;
  }

  /** نشانی صفحهٔ کتاب فقط از روی شناسهٔ معتبرِ همان منبع ساخته می‌شود. */
  function buildClientWorkUrl(source, rawKey, audio, title) {
    if (source === 'openlibrary') {
      if (typeof rawKey === 'string' && /^\/works\/[A-Za-z0-9]+$/.test(rawKey)) {
        return `https://openlibrary.org${rawKey}`;
      }
      return `https://openlibrary.org/search?q=${encodeURIComponent(title)}`;
    }

    const match =
      typeof rawKey === 'string' ? rawKey.match(/^(taaghche|fidibo|ketabrah):(\d{1,12})$/) : null;
    if (!match || match[1] !== source) return null;

    const id = match[2];
    if (source === 'taaghche') return `https://taaghche.com/book/${id}`;
    if (source === 'fidibo') return `https://fidibo.com/book/${id}`;
    return `https://ketabrah.com/${audio ? 'audiobook' : 'book'}/${id}`;
  }

  /** کلید یکتای کتاب برای کتابخانه، مقایسه و نشانی مشخصات. */
  function computeClientKey(source, rawKey) {
    if (typeof rawKey !== 'string') return null;
    const key = rawKey.trim();
    if (source === 'openlibrary') {
      if (/^\/works\/[A-Za-z0-9]+$/.test(key)) return key;
      if (/^openlibrary:(?:cover-\d{1,12}|t-[a-z0-9]{1,16})$/.test(key)) return key;
      return null;
    }
    const match = key.match(/^(taaghche|fidibo|ketabrah):(\d{1,12})$/);
    return match && match[1] === source ? `${source}:${match[2]}` : null;
  }

  function normalizeClientBook(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const source =
      typeof raw.source === 'string' &&
      Object.prototype.hasOwnProperty.call(SOURCE_LABELS, raw.source)
        ? raw.source
        : null;
    if (!source) return null;

    const title = cleanClientText(raw.title, MAX_TITLE_LENGTH);
    if (!title) return null;

    const audio = raw.audio === true;
    const workUrl = buildClientWorkUrl(source, raw.key, audio, title);
    if (!workUrl) return null;

    const year = positiveInt(raw.year, 9999);
    let yearCalendar = null;
    if (year) {
      const preferred =
        raw.yearCalendar === 'shamsi' || raw.yearCalendar === 'miladi'
          ? raw.yearCalendar
          : source === 'openlibrary'
            ? 'miladi'
            : 'shamsi';
      if (preferred === 'shamsi' && year >= 1200 && year <= 1500) yearCalendar = 'shamsi';
      else if (preferred === 'miladi' && year >= 1000 && year <= 2100) yearCalendar = 'miladi';
    }

    return {
      key: computeClientKey(source, raw.key),
      source,
      sourceLabel: SOURCE_LABELS[source],
      title,
      author: cleanClientText(raw.author, MAX_AUTHOR_LENGTH) || UNKNOWN_AUTHOR,
      translator: cleanClientText(raw.translator, MAX_AUTHOR_LENGTH),
      narrator: cleanClientText(raw.narrator, MAX_AUTHOR_LENGTH),
      publisher: cleanClientText(raw.publisher, MAX_PUBLISHER_LENGTH),
      category: cleanClientText(raw.category, MAX_CATEGORY_LENGTH),
      description: cleanClientText(raw.description, MAX_DESCRIPTION_LENGTH),
      year: yearCalendar ? year : null,
      yearCalendar,
      coverUrl: isAllowedCoverUrl(source, raw.coverUrl) ? raw.coverUrl : null,
      workUrl,
      audio,
      pages: positiveInt(raw.pages, 100000),
      price: positiveInt(raw.price, MAX_AMOUNT),
      rating: normalizeRating(raw.rating)
    };
  }

  /* ------------------------------------------------------- جلد طراحی‌شده */

  function createCoverOrnament() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 64 42');
    svg.setAttribute('class', 'cover-ornament');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const shapes = [
      ['rect', { x: '20', y: '8', width: '24', height: '24' }],
      ['rect', { x: '20', y: '8', width: '24', height: '24', transform: 'rotate(45 32 20)' }],
      ['circle', { cx: '32', cy: '20', r: '6' }],
      ['circle', { cx: '32', cy: '20', r: '1.7', fill: 'currentColor', stroke: 'none' }],
      ['path', { d: 'M4 20h9M51 20h9', opacity: '.55' }],
      ['path', { d: 'M32 2.5v3M32 34.5V38', opacity: '.55' }]
    ];

    for (const [tag, attrs] of shapes) {
      const shape = document.createElementNS(SVG_NS, tag);
      for (const [attr, value] of Object.entries(attrs)) {
        shape.setAttribute(attr, value);
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  function buildFallbackCover(book, index) {
    const theme = COVER_THEMES[index % COVER_THEMES.length];
    const cover = el('div', `cover-fallback cover--${theme}`);
    cover.appendChild(el('span', 'cover-frame'));
    cover.appendChild(createCoverOrnament());

    const title = el('div', 'cover-title', book.title);
    title.dir = 'auto';
    cover.appendChild(title);

    const author = el('div', 'cover-author', book.author);
    author.dir = 'auto';
    cover.appendChild(author);

    cover.appendChild(el('div', 'cover-imprint', 'کتابیا'));
    return cover;
  }

  function attachCoverImage(cover, coverUrl) {
    const img = new Image();
    img.className = 'book-cover__img';
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    let settled = false;
    let timer = null;

    const settle = (ok) => {
      if (settled) return;
      settled = true;
      if (timer) window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      if (ok && img.naturalWidth > 20 && img.naturalHeight > 20) {
        img.classList.add('is-loaded');
      } else {
        img.remove();
      }
    };

    img.onload = () => settle(true);
    img.onerror = () => settle(false);
    cover.appendChild(img);

    // اگر تصویر واقعی دیر برسد، جلد طراحی‌شده نمایش داده می‌شود.
    timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      img.removeAttribute('src');
      img.remove();
    }, COVER_TIMEOUT_MS);

    img.src = coverUrl;
  }

  /* ----------------------------------------------------------- کارت کتاب */

  function formatGroupedNumber(value) {
    return toPersianDigits(String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));
  }

  function formatRatingValue(value) {
    const base = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', '٫');
    return toPersianDigits(base);
  }

  function buildContribRow(label, value) {
    const row = el('p', 'book-contrib');
    row.appendChild(el('span', 'book-contrib__label', label));
    row.appendChild(document.createTextNode(' '));
    const text = el('span', 'book-contrib__value', value);
    text.dir = 'auto';
    row.appendChild(text);
    row.title = `${label} ${value}`;
    return row;
  }

  function buildYearChip(book) {
    const chip = el('span', 'book-year');
    chip.appendChild(createIcon('calendar'));

    if (!book.year || !book.yearCalendar) {
      chip.appendChild(el('b', '', 'نامشخص'));
      chip.title = 'سال انتشار نامشخص';
      return chip;
    }

    chip.appendChild(el('b', '', toPersianDigits(book.year)));
    if (book.yearCalendar === 'miladi') {
      const abbr = el('span', 'book-year__abbr', 'م.');
      abbr.setAttribute('aria-hidden', 'true');
      chip.appendChild(abbr);
      chip.appendChild(el('span', 'sr-only', ' میلادی'));
      chip.title = 'سال انتشار میلادی';
    } else {
      chip.appendChild(el('span', 'sr-only', ' خورشیدی'));
      chip.title = 'سال انتشار خورشیدی';
    }
    return chip;
  }

  function buildBookCard(book, index) {
    const card = el('article', `book-card book-card--${book.source}`);
    card.dataset.source = book.source;
    if (book.key) card.dataset.bookKey = book.key;

    // پیوند اصلی به‌صورت لایهٔ روی کارت قرار می‌گیرد تا دکمه‌های کتابخانه و مقایسه
    // بتوانند بدون قرار گرفتن داخل <a> در گوشهٔ کارت بیایند.
    const link = el('a', 'book-card__link');
    if (book.key) {
      link.href = buildDetailHref(book);
      link.setAttribute('aria-label', `مشاهدهٔ مشخصات کتاب «${book.title}»`);
    } else {
      link.href = book.workUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `مشاهده در ${book.sourceLabel} (در پنجرهٔ جدید)`);
    }

    const body = el('div', 'book-card__body');

    const cover = el('div', 'book-cover');
    cover.setAttribute('aria-hidden', 'true');
    cover.appendChild(buildFallbackCover(book, index));
    if (book.coverUrl) attachCoverImage(cover, book.coverUrl);

    const info = el('div', 'book-info');

    // ردیف بالای کارت: منبع، قالب صوتی و دستهٔ کتاب
    const kicker = el('div', 'book-kicker');
    kicker.appendChild(
      el('span', `source-pill source-pill--${book.source}`, book.sourceLabel)
    );
    if (book.audio) {
      const format = el('span', 'format-pill', 'صوتی');
      format.title = 'کتاب صوتی';
      kicker.appendChild(format);
    }
    if (book.category) {
      const category = el('span', 'book-category', book.category);
      category.dir = 'auto';
      category.title = book.category;
      kicker.appendChild(category);
    }
    info.appendChild(kicker);

    const title = el('h3', 'book-title', book.title);
    title.dir = 'auto';
    info.appendChild(title);

    const authorRow = el('p', 'book-author');
    authorRow.appendChild(createIcon('user'));
    const authorText = el('span', '', book.author);
    authorText.dir = 'auto';
    authorRow.appendChild(authorText);
    authorRow.title = book.author;
    info.appendChild(authorRow);

    if (book.translator) info.appendChild(buildContribRow('ترجمهٔ', book.translator));
    if (book.narrator) info.appendChild(buildContribRow('خوانش:', book.narrator));

    if (book.description) {
      const description = el('p', 'book-desc', book.description);
      description.dir = 'auto';
      info.appendChild(description);
    }

    const facts = [];
    if (book.publisher) facts.push(book.publisher);
    if (book.pages) facts.push(`${toPersianDigits(book.pages)} صفحه`);
    if (book.rating) facts.push(`امتیاز ${formatRatingValue(book.rating)}`);
    if (facts.length > 0) {
      const factsRow = el('p', 'book-facts');
      for (const fact of facts) factsRow.appendChild(el('span', '', fact));
      info.appendChild(factsRow);
    }

    const meta = el('div', 'book-meta');
    meta.appendChild(buildYearChip(book));

    if (book.price) {
      const price = el('span', 'book-price');
      price.appendChild(el('b', '', formatGroupedNumber(book.price)));
      price.appendChild(el('small', '', 'تومان'));
      price.title = `${formatGroupedNumber(book.price)} تومان`;
      meta.appendChild(price);
    }

    const openIcon = el('span', 'book-open');
    openIcon.setAttribute('aria-hidden', 'true');
    openIcon.appendChild(createIcon('external'));
    meta.appendChild(openIcon);

    info.appendChild(meta);

    body.appendChild(cover);
    body.appendChild(info);
    card.appendChild(body);

    const actions = buildCardActions(book);
    if (actions) card.appendChild(actions);
    card.appendChild(link);
    return card;
  }

  /* ------------------------------------------------------ فیلترها و صفحه‌بندی */

  /** پاک‌سازی متن فیلتر بدون افزودن «…» تا جست‌وجوی زیررشته‌ای دقیق بماند. */
  function cleanFilterText(value) {
    if (typeof value !== 'string') return '';
    const clean = value
      .replace(/[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return clean.length > FILTER_TEXT_MAX ? clean.slice(0, FILTER_TEXT_MAX).trim() : clean;
  }

  function emptyFilters() {
    return {
      author: '',
      publisher: '',
      category: '',
      minPrice: null,
      maxPrice: null,
      minPages: null,
      maxPages: null,
      minYear: null,
      maxYear: null,
      format: 'all',
      minRating: null
    };
  }

  function sanitizeStoredInt(value, max) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max
      ? value
      : null;
  }

  function sanitizeFilters(raw) {
    const filters = emptyFilters();
    if (!raw || typeof raw !== 'object') return filters;

    filters.author = cleanFilterText(raw.author);
    filters.publisher = cleanFilterText(raw.publisher);
    filters.category = cleanFilterText(raw.category);
    filters.format = raw.format === 'print' || raw.format === 'audio' ? raw.format : 'all';
    filters.minPrice = sanitizeStoredInt(raw.minPrice, MAX_PRICE_FILTER);
    filters.maxPrice = sanitizeStoredInt(raw.maxPrice, MAX_PRICE_FILTER);
    if (filters.minPrice !== null && filters.maxPrice !== null && filters.minPrice > filters.maxPrice) {
      filters.maxPrice = null;
    }
    filters.minPages = sanitizeStoredInt(raw.minPages, MAX_PAGES_FILTER);
    filters.maxPages = sanitizeStoredInt(raw.maxPages, MAX_PAGES_FILTER);
    if (filters.minPages !== null && filters.maxPages !== null && filters.minPages > filters.maxPages) {
      filters.maxPages = null;
    }
    filters.minYear = sanitizeStoredInt(raw.minYear, MAX_YEAR_FILTER);
    filters.maxYear = sanitizeStoredInt(raw.maxYear, MAX_YEAR_FILTER);
    if (filters.minYear !== null && filters.minYear < MIN_YEAR_FILTER) filters.minYear = null;
    if (filters.maxYear !== null && filters.maxYear < MIN_YEAR_FILTER) filters.maxYear = null;
    if (filters.minYear !== null && filters.maxYear !== null && filters.minYear > filters.maxYear) {
      filters.maxYear = null;
    }
    const rating = raw.minRating;
    filters.minRating =
      typeof rating === 'number' && Number.isFinite(rating) && rating >= 0 && rating <= 5
        ? Math.round(rating * 10) / 10
        : null;
    return filters;
  }

  function parseFilterNumberInput(raw, max) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return { value: null };
    const normalized = toAsciiDigits(trimmed).replace(/[٬,\s]/g, '');
    if (!/^\d{1,15}$/.test(normalized)) return { error: true };
    const value = Number(normalized);
    if (!Number.isSafeInteger(value) || value < 0 || value > max) return { error: true };
    return { value };
  }

  function parseFilterYearInput(raw) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return { value: null };
    const normalized = toAsciiDigits(trimmed);
    if (!/^\d{4}$/.test(normalized)) return { error: true };
    const value = Number(normalized);
    if (!Number.isSafeInteger(value) || value < MIN_YEAR_FILTER || value > MAX_YEAR_FILTER) return { error: true };
    return { value };
  }

  function parseFilterRatingInput(raw) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return { value: null };
    const normalized = toAsciiDigits(trimmed).replace(/[٫,]/g, '.');
    if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(normalized)) return { error: true };
    const value = Number(normalized);
    if (!Number.isFinite(value) || value < 0 || value > 5) return { error: true };
    return { value: Math.round(value * 10) / 10 };
  }

  function parsePageNumber(raw) {
    const trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return null;
    const normalized = toAsciiDigits(trimmed);
    if (!/^\d{1,6}$/.test(normalized)) return null;
    const value = Number(normalized);
    return Number.isSafeInteger(value) && value >= 1 && value <= MAX_PAGE ? value : null;
  }

  function readFiltersFromInputs() {
    const minPrice = parseFilterNumberInput(filterInputs.minPrice.value, MAX_PRICE_FILTER);
    if (minPrice.error) return { error: 'حداقل قیمت باید عددی صحیح و نامنفی باشد.', field: 'minPrice' };
    const maxPrice = parseFilterNumberInput(filterInputs.maxPrice.value, MAX_PRICE_FILTER);
    if (maxPrice.error) return { error: 'حداکثر قیمت باید عددی صحیح و نامنفی باشد.', field: 'maxPrice' };
    if (minPrice.value !== null && maxPrice.value !== null && minPrice.value > maxPrice.value) {
      return { error: 'حداقل قیمت نباید بیشتر از حداکثر قیمت باشد.', field: 'minPrice' };
    }

    const minPages = parseFilterNumberInput(filterInputs.minPages.value, MAX_PAGES_FILTER);
    if (minPages.error) return { error: 'حداقل تعداد صفحه باید عددی صحیح و نامنفی باشد.', field: 'minPages' };
    const maxPages = parseFilterNumberInput(filterInputs.maxPages.value, MAX_PAGES_FILTER);
    if (maxPages.error) return { error: 'حداکثر تعداد صفحه باید عددی صحیح و نامنفی باشد.', field: 'maxPages' };
    if (minPages.value !== null && maxPages.value !== null && minPages.value > maxPages.value) {
      return { error: 'حداقل تعداد صفحه نباید بیشتر از حداکثر آن باشد.', field: 'minPages' };
    }

    const minYear = parseFilterYearInput(filterInputs.minYear.value);
    if (minYear.error) {
      return { error: 'سال انتشار باید عددی بین ۱۲۰۰ تا ۱۵۰۰ باشد.', field: 'minYear' };
    }
    const maxYear = parseFilterYearInput(filterInputs.maxYear.value);
    if (maxYear.error) {
      return { error: 'سال انتشار باید عددی بین ۱۲۰۰ تا ۱۵۰۰ باشد.', field: 'maxYear' };
    }
    if (minYear.value !== null && maxYear.value !== null && minYear.value > maxYear.value) {
      return { error: 'حداقل سال انتشار نباید بیشتر از حداکثر آن باشد.', field: 'minYear' };
    }

    const minRating = parseFilterRatingInput(filterInputs.minRating.value);
    if (minRating.error) return { error: 'حداقل امتیاز باید عددی بین ۰ و ۵ باشد.', field: 'minRating' };

    const formatValue = filterInputs.format.value;
    return {
      filters: {
        author: cleanFilterText(filterInputs.author.value),
        publisher: cleanFilterText(filterInputs.publisher.value),
        category: cleanFilterText(filterInputs.category.value),
        minPrice: minPrice.value,
        maxPrice: maxPrice.value,
        minPages: minPages.value,
        maxPages: maxPages.value,
        minYear: minYear.value,
        maxYear: maxYear.value,
        format: formatValue === 'print' || formatValue === 'audio' ? formatValue : 'all',
        minRating: minRating.value
      }
    };
  }

  function parseFiltersFromURL(params) {
    if (!params) return emptyFilters();
    const safeNumber = (name, max) => {
      const parsed = parseFilterNumberInput(params.get(name), max);
      return parsed.error ? null : parsed.value;
    };
    const safeYear = (name) => {
      const parsed = parseFilterYearInput(params.get(name));
      return parsed.error ? null : parsed.value;
    };
    const rating = parseFilterRatingInput(params.get('minRating'));
    return sanitizeFilters({
      author: params.get('author') || '',
      publisher: params.get('publisher') || '',
      category: params.get('category') || '',
      minPrice: safeNumber('minPrice', MAX_PRICE_FILTER),
      maxPrice: safeNumber('maxPrice', MAX_PRICE_FILTER),
      minPages: safeNumber('minPages', MAX_PAGES_FILTER),
      maxPages: safeNumber('maxPages', MAX_PAGES_FILTER),
      minYear: safeYear('minYear'),
      maxYear: safeYear('maxYear'),
      format: params.get('format') || 'all',
      minRating: rating.error ? null : rating.value
    });
  }

  function formatFilterNumber(value) {
    return value === null || value === undefined ? '' : toPersianDigits(String(value));
  }

  function setFilterInputs(filters) {
    const safe = sanitizeFilters(filters);
    filterInputs.author.value = safe.author;
    filterInputs.publisher.value = safe.publisher;
    filterInputs.category.value = safe.category;
    filterInputs.format.value = safe.format;
    filterInputs.minPrice.value = formatFilterNumber(safe.minPrice);
    filterInputs.maxPrice.value = formatFilterNumber(safe.maxPrice);
    filterInputs.minPages.value = formatFilterNumber(safe.minPages);
    filterInputs.maxPages.value = formatFilterNumber(safe.maxPages);
    filterInputs.minYear.value = formatFilterNumber(safe.minYear);
    filterInputs.maxYear.value = formatFilterNumber(safe.maxYear);

    const select = filterInputs.minRating;
    for (const option of Array.from(select.querySelectorAll('option[data-temporary]'))) {
      option.remove();
    }
    const ratingValue = safe.minRating === null ? '' : String(safe.minRating);
    if (ratingValue) {
      const exists = Array.from(select.options).some((option) => option.value === ratingValue);
      if (!exists) {
        const option = document.createElement('option');
        option.value = ratingValue;
        option.textContent = `${formatRatingValue(safe.minRating)} به بالا`;
        option.dataset.temporary = 'true';
        select.appendChild(option);
      }
    }
    select.value = ratingValue;
  }

  function buildActiveFilterList(filters) {
    const safe = sanitizeFilters(filters);
    const items = [];

    if (safe.author) items.push({ keys: ['author'], text: `نویسنده: ${safe.author}` });
    if (safe.publisher) items.push({ keys: ['publisher'], text: `ناشر: ${safe.publisher}` });
    if (safe.category) items.push({ keys: ['category'], text: `دسته‌بندی: ${safe.category}` });
    if (safe.format !== 'all') {
      items.push({
        keys: ['format'],
        text: `نوع کتاب: ${safe.format === 'audio' ? 'صوتی' : 'چاپی / الکترونیکی'}`
      });
    }

    if (safe.minPrice !== null || safe.maxPrice !== null) {
      const keys = [];
      if (safe.minPrice !== null) keys.push('minPrice');
      if (safe.maxPrice !== null) keys.push('maxPrice');
      let text;
      if (safe.minPrice !== null && safe.maxPrice !== null) {
        text = `قیمت: ${formatGroupedNumber(safe.minPrice)} تا ${formatGroupedNumber(safe.maxPrice)} تومان`;
      } else if (safe.minPrice !== null) {
        text = `قیمت: از ${formatGroupedNumber(safe.minPrice)} تومان`;
      } else {
        text = `قیمت: تا ${formatGroupedNumber(safe.maxPrice)} تومان`;
      }
      items.push({ keys, text });
    }

    if (safe.minPages !== null || safe.maxPages !== null) {
      const keys = [];
      if (safe.minPages !== null) keys.push('minPages');
      if (safe.maxPages !== null) keys.push('maxPages');
      let text;
      if (safe.minPages !== null && safe.maxPages !== null) {
        text = `تعداد صفحه: ${toPersianDigits(safe.minPages)} تا ${toPersianDigits(safe.maxPages)}`;
      } else if (safe.minPages !== null) {
        text = `تعداد صفحه: از ${toPersianDigits(safe.minPages)}`;
      } else {
        text = `تعداد صفحه: تا ${toPersianDigits(safe.maxPages)}`;
      }
      items.push({ keys, text });
    }

    if (safe.minYear !== null || safe.maxYear !== null) {
      const keys = [];
      if (safe.minYear !== null) keys.push('minYear');
      if (safe.maxYear !== null) keys.push('maxYear');
      let text;
      if (safe.minYear !== null && safe.maxYear !== null) {
        text = `سال انتشار: ${toPersianDigits(safe.minYear)} تا ${toPersianDigits(safe.maxYear)}`;
      } else if (safe.minYear !== null) {
        text = `سال انتشار: از ${toPersianDigits(safe.minYear)}`;
      } else {
        text = `سال انتشار: تا ${toPersianDigits(safe.maxYear)}`;
      }
      items.push({ keys, text });
    }

    if (safe.minRating !== null) {
      items.push({ keys: ['minRating'], text: `حداقل امتیاز: ${formatRatingValue(safe.minRating)}` });
    }

    return items;
  }

  function activeFilterCount(filters) {
    return buildActiveFilterList(filters).length;
  }

  function resetFilterKeys(filters, keys) {
    const next = { ...sanitizeFilters(filters) };
    for (const key of keys) {
      if (key === 'author' || key === 'publisher' || key === 'category') next[key] = '';
      else if (key === 'format') next.format = 'all';
      else if (
        key === 'minPrice' ||
        key === 'maxPrice' ||
        key === 'minPages' ||
        key === 'maxPages' ||
        key === 'minYear' ||
        key === 'maxYear' ||
        key === 'minRating'
      ) {
        next[key] = null;
      }
    }
    return next;
  }

  function appendFilterParams(params, filters) {
    const safe = sanitizeFilters(filters);
    if (safe.author) params.set('author', safe.author);
    if (safe.publisher) params.set('publisher', safe.publisher);
    if (safe.category) params.set('category', safe.category);
    if (safe.minPrice !== null) params.set('minPrice', String(safe.minPrice));
    if (safe.maxPrice !== null) params.set('maxPrice', String(safe.maxPrice));
    if (safe.minPages !== null) params.set('minPages', String(safe.minPages));
    if (safe.maxPages !== null) params.set('maxPages', String(safe.maxPages));
    if (safe.minYear !== null) params.set('minYear', String(safe.minYear));
    if (safe.maxYear !== null) params.set('maxYear', String(safe.maxYear));
    if (safe.format !== 'all') params.set('format', safe.format);
    if (safe.minRating !== null) params.set('minRating', String(safe.minRating));
  }

  function updateHistory(query, filters, page) {
    try {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('q', query);
      if (page > 1) url.searchParams.set('page', String(page));
      appendFilterParams(url.searchParams, filters);
      if (state.detail && state.detail.key) {
        url.searchParams.set('book', state.detail.key);
        if (state.detail.audio) url.searchParams.set('audio', '1');
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* آدرس‌دهی مرورگر در دسترس نیست؛ اهمیتی ندارد */
    }
  }

  function syncLocation(query, filters, page, initial) {
    if (!initial || page > 1 || activeFilterCount(filters) > 0) {
      updateHistory(query, filters, page);
    }
  }

  function syncFiltersBadge() {
    if (!filtersBadge) return;
    const count = activeFilterCount(state.filters);
    filtersBadge.hidden = count === 0;
    if (count === 0) {
      filtersBadge.replaceChildren();
      filtersBadge.removeAttribute('title');
      return;
    }
    const number = toPersianDigits(count);
    filtersBadge.replaceChildren(
      document.createTextNode(number),
      el('span', 'sr-only', ' فیلتر فعال')
    );
    filtersBadge.title = `${number} فیلتر فعال`;
  }

  function clearFiltersHint() {
    if (!filtersHint) return;
    filtersHint.hidden = true;
    filtersHint.textContent = '';
    for (const key of Object.keys(filterInputs)) {
      const field = filterInputs[key];
      if (!field || field.getAttribute('aria-invalid') !== 'true') continue;
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }

  function showFiltersHint(message, fieldKey) {
    if (!filtersHint) return;
    filtersHint.textContent = message;
    filtersHint.hidden = false;
    for (const key of Object.keys(filterInputs)) {
      const field = filterInputs[key];
      if (!field || field.getAttribute('aria-invalid') !== 'true') continue;
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    const target = fieldKey ? filterInputs[fieldKey] : null;
    if (target) {
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', 'filters-hint');
      target.focus();
    }
  }

  function setFiltersOpen(open) {
    if (!filtersToggle || !filtersForm) return;
    filtersToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    filtersForm.hidden = !open;
  }

  function closeFiltersPanelAndFocus() {
    const active = document.activeElement;
    setFiltersOpen(false);
    if (filtersToggle && filtersForm && active && filtersForm.contains(active)) {
      filtersToggle.focus();
    }
  }

  /* ----------------------------------------------------- حالت‌های نتایج */

  function setResultsHeader(title, subtitle, countText) {
    resultsTitle.textContent = title;
    resultsSubtitle.textContent = subtitle;
    if (countText) {
      resultsCount.textContent = countText;
      resultsCount.hidden = false;
    } else {
      resultsCount.textContent = '';
      resultsCount.hidden = true;
    }
  }

  function setResultsBusy(isBusy) {
    resultsBody.setAttribute('aria-busy', isBusy ? 'true' : 'false');
    if (!isBusy) resultsBody.classList.remove('is-pagination-loading');
  }

  function setButtonLoading(isLoading) {
    searchButton.disabled = isLoading;
    searchButtonLabel.textContent = isLoading ? 'در حال جست‌وجو' : 'جست‌وجو';
    searchButtonIcon.toggleAttribute('hidden', isLoading);
    searchButtonSpinner.toggleAttribute('hidden', !isLoading);
    if (isLoading) {
      searchButton.setAttribute('aria-busy', 'true');
    } else {
      searchButton.removeAttribute('aria-busy');
    }
  }

  function buildSkeletonGrid(count) {
    const grid = el('div', 'skeleton-grid');
    grid.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i += 1) {
      const card = el('div', 'skeleton-card');
      card.appendChild(el('div', 'skeleton-cover skeleton-pulse'));
      const info = el('div', 'skeleton-info');
      info.appendChild(el('div', 'skeleton-line skeleton-line--kicker skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--title skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--title short skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--author skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--desc skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--desc short skeleton-pulse'));
      info.appendChild(el('div', 'skeleton-line skeleton-line--meta skeleton-pulse'));
      card.appendChild(info);
      grid.appendChild(card);
    }
    return grid;
  }

  function buildActiveFiltersBar(filters) {
    const items = buildActiveFilterList(filters);
    if (items.length === 0) return null;

    const bar = el('div', 'active-filters');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'فیلترهای فعال');
    bar.appendChild(el('span', 'active-filters__label', 'فیلترهای فعال:'));

    for (const item of items) {
      const chip = el('span', 'active-filter');
      chip.appendChild(el('span', 'active-filter__text', item.text));

      const remove = el('button', 'active-filter__remove', '×');
      remove.type = 'button';
      remove.dataset.action = 'remove-filter';
      remove.dataset.keys = item.keys.join(',');
      remove.setAttribute('aria-label', `حذف فیلتر ${item.text}`);
      remove.title = 'حذف این فیلتر';
      chip.appendChild(remove);
      bar.appendChild(chip);
    }

    const clear = el('button', 'active-filters__clear', 'پاک کردن همه');
    clear.type = 'button';
    clear.dataset.action = 'clear-filters';
    bar.appendChild(clear);
    return bar;
  }

  function buildPagination(meta) {
    const nav = el('nav', 'pagination');
    nav.setAttribute('aria-label', 'صفحه‌بندی کتاب‌ها');

    const prev = el('button', 'page-btn page-btn--prev');
    prev.type = 'button';
    prev.dataset.action = 'page';
    prev.dataset.page = String(meta.page - 1);
    prev.disabled = !meta.hasPrev;
    prev.appendChild(createIcon('arrowLeft'));
    prev.appendChild(el('span', '', 'صفحهٔ قبل'));

    const statusText = meta.totalPages
      ? `صفحهٔ ${toPersianDigits(meta.page)} از ${toPersianDigits(Math.max(meta.totalPages, meta.page))}`
      : `صفحهٔ ${toPersianDigits(meta.page)}`;
    const status = el('span', 'pagination__status', statusText);
    status.setAttribute('aria-current', 'page');

    const next = el('button', 'page-btn page-btn--next');
    next.type = 'button';
    next.dataset.action = 'page';
    next.dataset.page = String(meta.page + 1);
    next.disabled = !meta.hasMore;
    next.appendChild(el('span', '', 'صفحهٔ بعد'));
    next.appendChild(createIcon('arrowLeft'));

    nav.appendChild(prev);
    nav.appendChild(status);
    nav.appendChild(next);
    return nav;
  }

  function renderLoading(query) {
    resultsBody.classList.remove('is-pagination-loading');
    setResultsBusy(true);
    setResultsHeader(
      'در حال جست‌وجو…',
      `در حال گشتن میان کتاب‌های ایرانی برای موضوع «${query}»…`,
      null
    );
    resultsBody.replaceChildren(buildSkeletonGrid(6));
    setLiveMessage(`در حال جست‌وجو برای موضوع «${query}»`);
  }

  function renderPaginationLoading(page) {
    setResultsBusy(true);
    resultsBody.classList.add('is-pagination-loading');
    for (const button of resultsBody.querySelectorAll('.page-btn')) {
      button.disabled = true;
    }
    setLiveMessage(`در حال بارگذاری صفحهٔ ${toPersianDigits(page)}…`);
  }

  function renderBooks(books, query, meta) {
    setResultsBusy(false);
    const page = meta.page;
    const hasFilters = activeFilterCount(meta.filters) > 0;
    const exactTotal = meta.total !== null && meta.total !== undefined;

    let countText;
    if (exactTotal) countText = `${toPersianDigits(meta.total)} کتاب`;
    else if (page > 1) countText = `صفحهٔ ${toPersianDigits(page)}`;
    else countText = `${toPersianDigits(books.length)} کتاب`;

    let subtitle;
    let totalPages = null;
    if (exactTotal) {
      totalPages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));
      if (page > 1) {
        subtitle = `صفحهٔ ${toPersianDigits(page)} از ${toPersianDigits(Math.max(totalPages, page))} — ${toPersianDigits(meta.total)} کتاب${hasFilters ? ' با این فیلترها' : ''} برای موضوع «${query}».`;
      } else if (hasFilters) {
        subtitle = `${toPersianDigits(meta.total)} کتاب با فیلترهای انتخابی برای موضوع «${query}» پیدا شد.`;
      } else {
        subtitle = `${toPersianDigits(meta.total)} کتاب برای موضوع «${query}» پیدا شد.`;
      }
    } else if (page > 1) {
      subtitle = `صفحهٔ ${toPersianDigits(page)}${hasFilters ? ' با فیلترهای انتخابی' : ''} برای موضوع «${query}» — برای دیدن کتاب‌های بیشتر ادامه دهید.`;
    } else if (meta.hasMore) {
      subtitle = hasFilters
        ? `${toPersianDigits(books.length)} کتاب با فیلترهای انتخابی برای موضوع «${query}» در این صفحه نمایش داده شد.`
        : `${toPersianDigits(books.length)} کتاب برای موضوع «${query}» در این صفحه نمایش داده شد؛ برای دیدن بقیه، صفحه را ورق بزنید.`;
    } else {
      subtitle = `${toPersianDigits(books.length)} کتاب برای موضوع «${query}» پیدا شد.`;
    }

    const showInitialHeading = meta.initial && page === 1 && !hasFilters;
    setResultsHeader(
      showInitialHeading ? 'کتاب‌های پیشنهادی' : 'نتایج جست‌وجو',
      subtitle,
      countText
    );

    const nodes = [];
    const activeBar = buildActiveFiltersBar(meta.filters);
    if (activeBar) nodes.push(activeBar);

    const grid = el('div', 'books-grid');
    const fragment = document.createDocumentFragment();
    const offset = (page - 1) * PAGE_SIZE;
    books.forEach((book, index) => {
      fragment.appendChild(buildBookCard(book, offset + index));
    });
    grid.appendChild(fragment);
    nodes.push(grid);

    nodes.push(
      buildPagination({
        page,
        hasPrev: page > 1,
        hasMore: meta.hasMore === true,
        totalPages
      })
    );

    resultsBody.replaceChildren(...nodes);
    syncBookStates();

    const liveParts = [`${toPersianDigits(books.length)} کتاب برای موضوع «${query}»`];
    if (page > 1) liveParts.unshift(`صفحهٔ ${toPersianDigits(page)}`);
    if (exactTotal) liveParts.push(`در مجموع ${toPersianDigits(meta.total)} کتاب`);
    setLiveMessage(`${liveParts.join('، ')}.`);

    if (meta.focusResults) {
      try {
        resultsSection.focus({ preventScroll: true });
      } catch {
        /* تمرکز برنامه‌ای در دسترس نیست */
      }
    }
  }

  function renderEmpty(query) {
    setResultsBusy(false);
    setResultsHeader(
      'نتایج جست‌وجو',
      `کتابی برای موضوع «${query}» پیدا نشد.`,
      null
    );

    const panel = el('div', 'state-panel state-panel--empty');
    const icon = el('div', 'state-panel__icon');
    icon.appendChild(createIcon('book'));
    panel.appendChild(icon);
    panel.appendChild(el('h3', 'state-panel__title', 'کتابی با این موضوع پیدا نشد'));

    const text = el(
      'p',
      'state-panel__text',
      `برای «${query}» کتابی در کتاب‌راه، طاقچه و فیدیبو پیدا نکردیم. شاید منظورتان موضوعی کلی‌تر باشد یا املای آن کمی متفاوت باشد.`
    );
    panel.appendChild(text);

    const actions = el('div', 'state-panel__actions');
    const suggestion = query.trim() === 'فلسفه' ? FALLBACK_SUGGESTION : DEFAULT_QUERY;
    const action = el('button', 'btn-secondary');
    action.type = 'button';
    action.dataset.action = 'suggest';
    action.dataset.topic = suggestion;
    action.appendChild(createIcon('arrowLeft'));
    action.appendChild(el('span', '', `امتحان کنید: «${suggestion}»`));
    actions.appendChild(action);
    panel.appendChild(actions);

    const currentMarker = query.replace(/\s+/g, ' ').trim();
    const altTopics = ALT_TOPICS.filter((topic) => topic !== currentMarker).slice(0, 6);
    if (altTopics.length > 0) {
      const altBox = el('div', 'state-suggestions');
      altBox.appendChild(el('p', 'state-suggestions__label', 'یا یکی از این موضوع‌ها را امتحان کنید:'));
      const altRow = el('div', 'state-suggestions__items');
      for (const topic of altTopics) {
        const chip = el('button', 'alt-topic-chip', topic);
        chip.type = 'button';
        chip.dataset.action = 'suggest';
        chip.dataset.topic = topic;
        altRow.appendChild(chip);
      }
      altBox.appendChild(altRow);
      panel.appendChild(altBox);
    }

    resultsBody.replaceChildren(panel);
    setLiveMessage(`کتابی برای موضوع «${query}» پیدا نشد.`);
  }

  function renderFilterEmpty(query, filters) {
    setResultsBusy(false);
    setResultsHeader(
      'نتایج جست‌وجو',
      `کتابی با این فیلترها برای موضوع «${query}» پیدا نشد.`,
      null
    );

    const panel = el('div', 'state-panel state-panel--empty');
    const icon = el('div', 'state-panel__icon');
    icon.appendChild(createIcon('book'));
    panel.appendChild(icon);
    panel.appendChild(el('h3', 'state-panel__title', 'کتابی با این فیلترها پیدا نشد'));

    panel.appendChild(
      el(
        'p',
        'state-panel__text',
        `برای «${query}» با فیلترهای انتخابی کتابی پیدا نکردیم. می‌توانید یکی از فیلترها را حذف کنید، بازه‌ها را کمی بازتر کنید یا همهٔ فیلترها را پاک کنید.`
      )
    );

    const actions = el('div', 'state-panel__actions');
    const clear = el('button', 'btn-secondary');
    clear.type = 'button';
    clear.dataset.action = 'clear-filters';
    clear.appendChild(createIcon('refresh'));
    clear.appendChild(el('span', '', 'پاک کردن فیلترها'));
    actions.appendChild(clear);
    panel.appendChild(actions);

    const nodes = [];
    const activeBar = buildActiveFiltersBar(filters);
    if (activeBar) nodes.push(activeBar);
    nodes.push(panel);
    resultsBody.replaceChildren(...nodes);
    setLiveMessage(`کتابی با این فیلترها برای موضوع «${query}» پیدا نشد.`);
  }

  function renderPageEmpty(query, page, total, filters) {
    setResultsBusy(false);
    const hasFilters = activeFilterCount(filters) > 0;
    const exactTotal = total !== null && total !== undefined;
    const totalPages = exactTotal ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : null;

    setResultsHeader(
      'نتایج جست‌وجو',
      `صفحهٔ ${toPersianDigits(page)} کتابی برای موضوع «${query}» ندارد.`,
      exactTotal ? `${toPersianDigits(total)} کتاب` : null
    );

    const panel = el('div', 'state-panel state-panel--empty');
    const icon = el('div', 'state-panel__icon');
    icon.appendChild(createIcon('book'));
    panel.appendChild(icon);
    panel.appendChild(el('h3', 'state-panel__title', 'این صفحه کتابی ندارد'));

    let message;
    if (exactTotal) {
      const filterPhrase = hasFilters ? ' با این فیلترها' : '';
      const pagesPhrase = totalPages ? ` (${toPersianDigits(totalPages)} صفحه)` : '';
      message = `برای «${query}» در مجموع ${toPersianDigits(total)} کتاب${filterPhrase} پیدا شد${pagesPhrase}؛ صفحهٔ ${toPersianDigits(page)} خالی است.`;
    } else {
      message = `صفحهٔ ${toPersianDigits(page)} برای «${query}» کتابی ندارد. ممکن است به پایان نتایج رسیده باشید.`;
    }
    panel.appendChild(el('p', 'state-panel__text', message));

    const actions = el('div', 'state-panel__actions');
    const firstPage = el('button', 'btn-secondary');
    firstPage.type = 'button';
    firstPage.dataset.action = 'page';
    firstPage.dataset.page = '1';
    firstPage.appendChild(createIcon('arrowLeft'));
    firstPage.appendChild(el('span', '', 'بازگشت به صفحهٔ اول'));
    actions.appendChild(firstPage);

    if (hasFilters) {
      const clear = el('button', 'btn-secondary');
      clear.type = 'button';
      clear.dataset.action = 'clear-filters';
      clear.appendChild(createIcon('refresh'));
      clear.appendChild(el('span', '', 'پاک کردن فیلترها'));
      actions.appendChild(clear);
    }
    panel.appendChild(actions);

    const nodes = [];
    const activeBar = buildActiveFiltersBar(filters);
    if (activeBar) nodes.push(activeBar);
    nodes.push(panel);
    resultsBody.replaceChildren(...nodes);
    setLiveMessage(`صفحهٔ ${toPersianDigits(page)} کتابی برای موضوع «${query}» ندارد.`);
  }

  function renderError(message, query) {
    setResultsBusy(false);
    setResultsHeader('نتایج جست‌وجو', `جست‌وجو برای موضوع «${query}» کامل نشد.`, null);

    const panel = el('div', 'state-panel state-panel--error');
    panel.setAttribute('role', 'alert');

    const icon = el('div', 'state-panel__icon');
    icon.appendChild(createIcon('offline'));
    panel.appendChild(icon);
    panel.appendChild(el('h3', 'state-panel__title', 'ارتباط با کتابخانه برقرار نشد'));

    const text = el('p', 'state-panel__text', message);
    panel.appendChild(text);

    const actions = el('div', 'state-panel__actions');
    const retry = el('button', 'btn-secondary');
    retry.type = 'button';
    retry.dataset.action = 'retry';
    retry.appendChild(createIcon('refresh'));
    retry.appendChild(el('span', '', 'تلاش دوباره'));
    actions.appendChild(retry);
    panel.appendChild(actions);

    resultsBody.replaceChildren(panel);
    setLiveMessage(`خطا در جست‌وجو برای موضوع «${query}». ${message}`);
  }

  /* ----------------------------------------------------- خطای ورودی */

  function showInputError(message) {
    searchPanel.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    searchHint.textContent = message;
    searchHint.hidden = false;
    input.focus();
  }

  function clearInputError() {
    if (!searchPanel.classList.contains('is-invalid') && searchHint.hidden) return;
    searchPanel.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    searchHint.textContent = '';
    searchHint.hidden = true;
  }

  function normalizeQueryText(raw) {
    return String(raw == null ? '' : raw)
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getQueryError(query) {
    if (!query) {
      return 'لطفاً یک موضوع برای جست‌وجو بنویسید؛ مثلاً «فلسفه» یا «تاریخ ایران».';
    }
    if (query.length > MAX_QUERY_LENGTH) {
      return `موضوع جست‌وجو نباید بیشتر از ${toPersianDigits(MAX_QUERY_LENGTH)} نویسه باشد.`;
    }
    if (!/[\p{L}\p{N}]/u.test(query)) {
      return 'موضوع جست‌وجو باید شامل حرف یا عدد باشد.';
    }
    return '';
  }

  function syncClearButton() {
    clearButton.hidden = input.value.length === 0;
  }

  function syncChips() {
    const plainTopic = activeFilterCount(state.filters) === 0;
    for (const chip of chips) {
      const active = plainTopic && chip.dataset.topic === state.query;
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function updateDocumentTitle(query, page) {
    const pagePart = page && page > 1 ? ` — صفحهٔ ${toPersianDigits(page)}` : '';
    document.title = `${query}${pagePart} — جست‌وجوی موضوعی کتاب | کتابیا`;
  }

  function scrollResultsIntoView() {
    const target = resultsSection || resultsBody;
    if (!target || typeof target.scrollIntoView !== 'function') return;
    let reduce = false;
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduce = false;
    }
    try {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    } catch {
      target.scrollIntoView();
    }
  }

  /* -------------------------------------------------------- جست‌وجوی اصلی */

  async function runSearch(rawQuery, options) {
    const settings = options || {};
    const initial = settings.initial === true;
    const pagination = settings.pagination === true;
    const query = normalizeQueryText(rawQuery);

    const queryError = getQueryError(query);
    if (queryError) {
      showInputError(queryError);
      return;
    }

    const filters = sanitizeFilters(settings.filters === undefined ? state.filters : settings.filters);
    const requestedPage = parsePageNumber(settings.page) || 1;

    clearInputError();
    input.value = query;
    syncClearButton();

    if (state.controller) state.controller.abort();
    const requestId = state.requestId + 1;
    state.requestId = requestId;

    const controller = new AbortController();
    state.controller = controller;
    state.query = query;
    state.lastQuery = query;
    state.filters = filters;
    state.page = requestedPage;
    state.status = 'loading';
    state.lastAttempt = { query, filters, page: requestedPage, initial };

    syncChips();
    syncFiltersBadge();
    if (pagination) {
      renderPaginationLoading(requestedPage);
    } else {
      renderLoading(query);
      setButtonLoading(true);
    }

    let timedOut = false;
    const clientTimer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    const startedAt = performance.now();
    const minimumMs = pagination ? PAGINATION_LOADING_MS : MIN_LOADING_MS;
    const waitForMinimumLoading = async () => {
      const remaining = minimumMs - (performance.now() - startedAt);
      if (remaining > 0) await delay(remaining);
    };

    try {
      const params = new URLSearchParams();
      params.set('q', query);
      params.set('page', String(requestedPage));
      params.set('pageSize', String(PAGE_SIZE));
      appendFilterParams(params, filters);

      const response = await fetch(`/api/search?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        credentials: 'same-origin'
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (requestId !== state.requestId) return;

      if (!response.ok) {
        const serverMessage =
          data && data.error && typeof data.error.message === 'string'
            ? data.error.message.trim().slice(0, 240)
            : '';
        throw new ApiError(
          serverMessage || 'در دریافت اطلاعات از کتابخانه مشکلی پیش آمد. لطفاً دوباره تلاش کنید.'
        );
      }

      const rawBooks = data && Array.isArray(data.books) ? data.books : [];
      const books = [];
      for (const raw of rawBooks) {
        const normalized = normalizeClientBook(raw);
        if (normalized) books.push(normalized);
        if (books.length >= MAX_BOOKS) break;
      }

      const responsePage = positiveInt(data && data.page, MAX_PAGE) || requestedPage;
      const rawTotal = data ? data.total : null;
      const total =
        data &&
        data.totalExact === true &&
        typeof rawTotal === 'number' &&
        Number.isInteger(rawTotal) &&
        rawTotal >= 0
          ? rawTotal
          : null;
      const hasMore = Boolean(data && data.hasMore === true);

      await waitForMinimumLoading();
      if (requestId !== state.requestId) return;

      if (books.length === 0) {
        state.books = [];
        state.page = responsePage;
        state.total = total;
        state.totalExact = total !== null;
        state.hasMore = false;
        setButtonLoading(false);
        updateDocumentTitle(query, responsePage);

        if (responsePage > 1) {
          state.status = 'empty-page';
          renderPageEmpty(query, responsePage, total, filters);
        } else if (activeFilterCount(filters) > 0) {
          state.status = 'empty-filters';
          renderFilterEmpty(query, filters);
        } else {
          state.status = 'empty';
          renderEmpty(query);
        }
        syncLocation(query, filters, responsePage, initial);
        return;
      }

      state.status = 'success';
      state.books = books;
      state.page = responsePage;
      state.total = total;
      state.totalExact = total !== null;
      state.hasMore = hasMore;
      renderBooks(books, query, {
        initial,
        page: responsePage,
        total,
        hasMore,
        filters,
        focusResults: pagination
      });
      setButtonLoading(false);
      updateDocumentTitle(query, responsePage);
      syncLocation(query, filters, responsePage, initial);
    } catch (error) {
      if (requestId !== state.requestId) return;
      if (error && error.name === 'AbortError' && !timedOut) return;

      await waitForMinimumLoading();
      if (requestId !== state.requestId) return;

      state.status = 'error';
      state.books = [];

      let message;
      if (timedOut) {
        message = 'کتابخانه‌های ایرانی دیر پاسخ دادند. لطفاً چند لحظه بعد دوباره تلاش کنید.';
      } else if (error instanceof ApiError) {
        message = error.message;
      } else {
        message = 'ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.';
      }

      renderError(message, query);
      setButtonLoading(false);
    } finally {
      window.clearTimeout(clientTimer);
      if (state.controller === controller) state.controller = null;
    }
  }

  /* ------------------------------------------------------- ذخیره‌سازی محلی */

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function normalizeStoredBook(raw) {
    const book = normalizeClientBook(raw);
    return book && book.key ? book : null;
  }

  function normalizeLibraryEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const book = normalizeStoredBook(raw.book);
    if (!book) return null;
    const status = Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, raw.status) ? raw.status : 'want';
    const rating =
      typeof raw.rating === 'number' && Number.isFinite(raw.rating) && raw.rating >= 0 && raw.rating <= 5
        ? Math.round(raw.rating)
        : 0;
    const addedAt =
      typeof raw.addedAt === 'number' && Number.isFinite(raw.addedAt) && raw.addedAt > 0
        ? raw.addedAt
        : Date.now();
    return { book, status, rating, addedAt };
  }

  function loadStoredState() {
    const library = [];
    try {
      const parsed = JSON.parse(safeStorageGet(LIBRARY_STORAGE_KEY) || '[]');
      if (Array.isArray(parsed)) {
        const seen = new Set();
        for (const raw of parsed) {
          const entry = normalizeLibraryEntry(raw);
          if (!entry || seen.has(entry.book.key)) continue;
          seen.add(entry.book.key);
          library.push(entry);
          if (library.length >= MAX_LIBRARY_ITEMS) break;
        }
      }
    } catch {
      /* داده‌های ذخیره‌شدهٔ خراب نادیده گرفته می‌شوند */
    }
    state.library = library;
    library.sort((a, b) => b.addedAt - a.addedAt);

    const compare = [];
    try {
      const parsed = JSON.parse(safeStorageGet(COMPARE_STORAGE_KEY) || '[]');
      if (Array.isArray(parsed)) {
        const seen = new Set();
        for (const raw of parsed) {
          const book = normalizeStoredBook(raw);
          if (!book || seen.has(book.key)) continue;
          seen.add(book.key);
          compare.push(book);
          if (compare.length >= MAX_COMPARE_ITEMS) break;
        }
      }
    } catch {
      /* نادیده */
    }
    state.compare = compare;

    let profile = { name: '' };
    try {
      const parsed = JSON.parse(safeStorageGet(PROFILE_STORAGE_KEY) || 'null');
      if (parsed && typeof parsed === 'object' && typeof parsed.name === 'string') {
        profile = { name: cleanClientText(parsed.name, MAX_PROFILE_NAME) };
      }
    } catch {
      /* نادیده */
    }
    state.profile = profile;
  }

  function persistLibrary() {
    const payload = state.library.map((entry) => ({
      book: entry.book,
      status: entry.status,
      rating: entry.rating,
      addedAt: entry.addedAt
    }));
    return safeStorageSet(LIBRARY_STORAGE_KEY, JSON.stringify(payload));
  }

  function persistCompare() {
    return safeStorageSet(COMPARE_STORAGE_KEY, JSON.stringify(state.compare));
  }

  function persistProfile() {
    return safeStorageSet(PROFILE_STORAGE_KEY, JSON.stringify({ name: state.profile.name || '' }));
  }

  function getLibraryEntry(key) {
    if (!key) return null;
    return state.library.find((entry) => entry.book.key === key) || null;
  }

  function addToLibrary(book, status) {
    if (!book || !book.key) return null;
    const normalized = normalizeStoredBook(book);
    if (!normalized) return null;
    const existing = getLibraryEntry(normalized.key);
    if (existing) {
      if (Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, status)) existing.status = status;
      return existing;
    }
    const entry = {
      book: normalized,
      status: Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, status) ? status : 'want',
      rating: 0,
      addedAt: Date.now()
    };
    state.library.unshift(entry);
    if (state.library.length > MAX_LIBRARY_ITEMS) state.library.length = MAX_LIBRARY_ITEMS;
    return entry;
  }

  function removeFromLibrary(key) {
    const before = state.library.length;
    state.library = state.library.filter((entry) => entry.book.key !== key);
    return state.library.length !== before;
  }

  function setLibraryStatus(key, status) {
    if (!Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, status)) return false;
    const entry = getLibraryEntry(key);
    if (entry) {
      entry.status = status;
      return true;
    }
    const book = findBookByKey(key);
    if (!book) return false;
    return Boolean(addToLibrary(book, status));
  }

  function setUserRating(key, value) {
    const rating = Number.isInteger(value) && value >= 0 && value <= 5 ? value : 0;
    const entry = getLibraryEntry(key);
    if (entry) {
      entry.rating = entry.rating === rating ? 0 : rating;
      return entry;
    }
    const book = findBookByKey(key);
    if (!book) return null;
    const added = addToLibrary(book, 'want');
    if (added) added.rating = rating;
    return added;
  }

  function findBookByKey(key) {
    if (!key) return null;
    const entry = getLibraryEntry(key);
    if (entry) return entry.book;
    const compared = state.compare.find((book) => book.key === key);
    if (compared) return compared;
    const listed = (state.books || []).find((book) => book.key === key);
    if (listed) return listed;
    const detail = state.detail;
    if (detail) {
      if (detail.book && detail.book.key === key) return detail.book;
      const related = [...(detail.similar || []), ...(detail.alternatives || [])].find(
        (book) => book.key === key
      );
      if (related) return related;
    }
    return null;
  }

  /* ------------------------------------------------------- نشانی مشخصات کتاب */

  function isValidDetailKey(key) {
    return (
      typeof key === 'string' &&
      /^(?:(?:taaghche|fidibo|ketabrah):\d{1,12}|\/works\/[A-Za-z0-9]+|openlibrary:(?:cover-\d{1,12}|t-[a-z0-9]{1,16}))$/.test(
        key
      )
    );
  }

  function buildDetailHref(book) {
    const url = new URL(window.location.href);
    if (!url.searchParams.get('q')) {
      url.searchParams.set('q', state.query || normalizeQueryText(input.value) || DEFAULT_QUERY);
    }
    url.searchParams.set('book', book.key);
    if (book.audio) url.searchParams.set('audio', '1');
    else url.searchParams.delete('audio');
    return `${url.pathname}${url.search}`;
  }

  function setDetailUrl(key, audio) {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.get('q')) {
        url.searchParams.set('q', state.query || normalizeQueryText(input.value) || DEFAULT_QUERY);
      }
      url.searchParams.set('book', key);
      if (audio) url.searchParams.set('audio', '1');
      else url.searchParams.delete('audio');
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    } catch {
      /* نادیده */
    }
  }

  function clearDetailUrl() {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('book') && !url.searchParams.has('audio')) return;
      url.searchParams.delete('book');
      url.searchParams.delete('audio');
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    } catch {
      /* نادیده */
    }
  }

  /* ------------------------------------------------------ دکمه‌های روی کارت */

  function applyLibraryButtonState(button, key) {
    const inLibrary = Boolean(getLibraryEntry(key));
    button.classList.toggle('is-active', inLibrary);
    button.setAttribute('aria-pressed', inLibrary ? 'true' : 'false');
    const label = inLibrary ? 'حذف از کتابخانهٔ من' : 'افزودن به کتابخانهٔ من';
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function applyCompareButtonState(button, key) {
    const inCompare = state.compare.some((book) => book.key === key);
    button.classList.toggle('is-active', inCompare);
    button.setAttribute('aria-pressed', inCompare ? 'true' : 'false');
    const label = inCompare ? 'حذف از مقایسه' : 'افزودن به مقایسه';
    button.setAttribute('aria-label', label);
    button.title = label;
    return inCompare;
  }

  function buildCardActions(book) {
    if (!book || !book.key) return null;
    const wrap = el('div', 'book-card__actions');

    const libraryButton = el('button', 'card-action');
    libraryButton.type = 'button';
    libraryButton.dataset.action = 'toggle-library';
    libraryButton.dataset.key = book.key;
    libraryButton.appendChild(createIcon('bookmark'));
    applyLibraryButtonState(libraryButton, book.key);
    wrap.appendChild(libraryButton);

    const compareButton = el('button', 'card-action');
    compareButton.type = 'button';
    compareButton.dataset.action = 'toggle-compare';
    compareButton.dataset.key = book.key;
    compareButton.appendChild(createIcon('compare'));
    applyCompareButtonState(compareButton, book.key);
    wrap.appendChild(compareButton);

    const detailButton = el('button', 'card-action card-action--info');
    detailButton.type = 'button';
    detailButton.dataset.action = 'open-detail';
    detailButton.dataset.key = book.key;
    detailButton.appendChild(createIcon('info'));
    const detailLabel = `مشخصات کامل «${book.title}»`;
    detailButton.setAttribute('aria-label', detailLabel);
    detailButton.title = 'مشخصات کامل کتاب';
    wrap.appendChild(detailButton);

    return wrap;
  }

  function syncHeaderLibrary() {
    const count = state.library.length;
    if (libraryCount) {
      libraryCount.textContent = toPersianDigits(count);
      libraryCount.hidden = count === 0;
    }
    if (libraryOpenButton) {
      const label = count > 0 ? `کتابخانهٔ من (${toPersianDigits(count)} کتاب)` : 'کتابخانهٔ من';
      libraryOpenButton.setAttribute('aria-label', label);
      libraryOpenButton.title = 'کتابخانهٔ من؛ کتاب‌های ذخیره‌شده، وضعیت مطالعه و امتیازهای شما';
    }
  }

  function syncBookStates() {
    if (!resultsBody) return;
    for (const button of resultsBody.querySelectorAll('[data-action="toggle-library"]')) {
      applyLibraryButtonState(button, button.dataset.key);
    }
    for (const button of resultsBody.querySelectorAll('[data-action="toggle-compare"]')) {
      applyCompareButtonState(button, button.dataset.key);
    }
  }

  function buildCoverBox(book, index, wrapperClass) {
    const cover = el('div', wrapperClass || 'book-cover');
    cover.setAttribute('aria-hidden', 'true');
    cover.appendChild(buildFallbackCover(book, index));
    if (book.coverUrl) attachCoverImage(cover, book.coverUrl);
    return cover;
  }

  function buildCompareTray() {
    if (!compareTrayRoot) return;
    if (state.compare.length === 0) {
      compareTrayRoot.replaceChildren();
      document.body.classList.remove('has-compare-tray');
      return;
    }
    document.body.classList.add('has-compare-tray');

    const tray = el('div', 'compare-tray');
    tray.setAttribute('role', 'region');
    tray.setAttribute('aria-label', 'نوار مقایسهٔ کتاب‌ها');
    const inner = el('div', 'compare-tray__inner container');

    const head = el('div', 'compare-tray__head');
    head.appendChild(
      el(
        'strong',
        'compare-tray__title',
        `مقایسه (${toPersianDigits(state.compare.length)} از ${toPersianDigits(MAX_COMPARE_ITEMS)})`
      )
    );
    const clear = el('button', 'compare-tray__clear');
    clear.type = 'button';
    clear.dataset.action = 'tray-clear';
    clear.setAttribute('aria-label', 'پاک کردن همهٔ کتاب‌های مقایسه');
    clear.title = 'پاک کردن همه';
    clear.appendChild(createIcon('trash'));
    head.appendChild(clear);
    inner.appendChild(head);

    const list = el('div', 'compare-tray__list');
    state.compare.forEach((book, index) => {
      const chip = el('button', 'compare-tray__chip');
      chip.type = 'button';
      chip.dataset.action = 'tray-open';
      chip.dataset.key = book.key;
      chip.setAttribute('aria-label', `مشاهدهٔ مشخصات «${book.title}»`);
      chip.title = book.title;
      chip.appendChild(buildCoverBox(book, index, 'compare-tray__cover'));
      chip.appendChild(el('span', 'compare-tray__chip-title', book.title));
      list.appendChild(chip);
    });
    inner.appendChild(list);

    const go = el('button', 'compare-tray__go');
    go.type = 'button';
    go.dataset.action = 'tray-compare';
    go.disabled = state.compare.length < 2;
    go.appendChild(createIcon('compare'));
    go.appendChild(el('span', '', 'مقایسه کن'));
    if (go.disabled) go.title = 'برای مقایسه حداقل دو کتاب انتخاب کنید';
    inner.appendChild(go);

    tray.appendChild(inner);
    compareTrayRoot.replaceChildren(tray);
  }

  function syncCompareUi() {
    const count = state.compare.length;
    if (compareCount) {
      compareCount.textContent = toPersianDigits(count);
      compareCount.hidden = count === 0;
    }
    if (compareOpenButton) {
      const label = count > 0 ? `مقایسهٔ کتاب‌های انتخاب‌شده (${toPersianDigits(count)} کتاب)` : 'مقایسهٔ کتاب‌ها';
      compareOpenButton.setAttribute('aria-label', label);
    }
    buildCompareTray();
  }

  function toggleCompare(book) {
    if (!book || !book.key) return { added: false, reason: 'invalid' };
    const normalized = normalizeStoredBook(book) || book;
    const exists = state.compare.some((item) => item.key === normalized.key);
    if (exists) {
      state.compare = state.compare.filter((item) => item.key !== normalized.key);
      persistCompare();
      syncCompareUi();
      syncBookStates();
      syncDetailControls();
      return { added: false, removed: true };
    }
    if (state.compare.length >= MAX_COMPARE_ITEMS) {
      showToast(`حداکثر ${toPersianDigits(MAX_COMPARE_ITEMS)} کتاب را می‌توانید هم‌زمان مقایسه کنید.`);
      return { added: false, reason: 'max' };
    }
    state.compare.push(normalized);
    persistCompare();
    syncCompareUi();
    syncBookStates();
    syncDetailControls();
    return { added: true };
  }

  /* ------------------------------------------------------- مدیریت پنجره‌ها */

  function getFocusable(container) {
    if (!container) return [];
    const selector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(selector)).filter(
      (node) => node.getClientRects().length > 0 && node.getAttribute('aria-hidden') !== 'true'
    );
  }

  function setBackgroundInert(active) {
    const skipIds = new Set(['modal-root', 'toast-root', 'live-status']);
    for (const node of Array.from(document.body.children)) {
      if (node.tagName === 'SCRIPT' || skipIds.has(node.id)) continue;
      if (active) {
        node.inert = true;
        node.setAttribute('data-modal-inert', 'true');
      } else if (node.hasAttribute('data-modal-inert')) {
        node.inert = false;
        node.removeAttribute('data-modal-inert');
      }
    }
  }

  function openModalShell(config) {
    const settings = config || {};
    let previous = settings.trigger instanceof HTMLElement ? settings.trigger : null;
    if (state.modal) {
      if (!previous || state.modal.dialog.contains(previous) || !previous.isConnected) {
        previous = state.modal.trigger || previous;
      }
      closeModal({ restoreFocus: false });
    }
    if (!previous || !previous.isConnected) {
      previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }

    const backdrop = el('div', 'modal-backdrop');
    if ((settings.className || '').includes('modal--drawer')) {
      backdrop.classList.add('modal-backdrop--drawer');
    }
    backdrop.dataset.modalBackdrop = 'true';

    const dialog = el('div', `modal ${settings.className || ''}`.trim());
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'modal-title');
    dialog.tabIndex = -1;

    const head = el('div', 'modal__head');
    const heading = el('div', 'modal__heading');
    heading.appendChild(el('span', 'modal__eyebrow', 'کتابیا'));
    const title = el('h2', 'modal__title', settings.label || 'کتابیا');
    title.id = 'modal-title';
    heading.appendChild(title);
    head.appendChild(heading);

    const close = el('button', 'modal__close');
    close.type = 'button';
    close.dataset.modalClose = 'true';
    close.setAttribute('aria-label', 'بستن');
    close.title = 'بستن (Esc)';
    close.appendChild(createIcon('close'));
    head.appendChild(close);

    const scroll = el('div', 'modal__scroll');
    const body = el('div', 'modal__body');
    scroll.appendChild(body);

    dialog.appendChild(head);
    dialog.appendChild(scroll);
    backdrop.appendChild(dialog);
    modalRoot.replaceChildren(backdrop);

    const modal = {
      type: settings.type || 'generic',
      dialog,
      scroll,
      body,
      trigger: previous,
      onClose: []
    };
    state.modal = modal;
    document.body.classList.add('has-modal');
    setBackgroundInert(true);

    window.requestAnimationFrame(() => {
      if (state.modal !== modal) return;
      const preferred = settings.focusSelector ? dialog.querySelector(settings.focusSelector) : null;
      const target = preferred || dialog;
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    });

    return modal;
  }

  function closeModal(options) {
    const settings = options || {};
    const modal = state.modal;
    if (!modal) return;
    state.modal = null;

    for (const callback of modal.onClose) {
      try {
        callback();
      } catch {
        /* پاک‌سازی نباید بستن پنجره را متوقف کند */
      }
    }

    if (state.detail) {
      if (state.detail.controller) state.detail.controller.abort();
      if (state.detail.relatedController) state.detail.relatedController.abort();
      state.detail = null;
    }
    if (state.finder) {
      if (state.finder.controller) state.finder.controller.abort();
      state.finder = null;
    }
    if (modal.type === 'random' && randomRequest.controller) {
      randomRequest.controller.abort();
      randomRequest.controller = null;
    }

    if (settings.updateUrl !== false) clearDetailUrl();

    modalRoot.replaceChildren();
    document.body.classList.remove('has-modal');
    setBackgroundInert(false);

    if (settings.restoreFocus !== false) {
      let target = settings.focusEl || modal.trigger;
      if (!target || !target.isConnected || typeof target.focus !== 'function' || modalRoot.contains(target)) {
        target = resultsSection;
      }
      if (target && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch {
          target.focus();
        }
      }
    }
  }

  /* ------------------------------------------------------- اعلان‌ها و راهنما */

  const randomRequest = { controller: null, id: 0 };

  function showToast(message, options) {
    if (!toastRoot) return;
    const settings = options || {};
    const tone = settings.tone === 'success' || settings.tone === 'error' ? settings.tone : 'info';
    while (toastRoot.children.length >= 3) toastRoot.removeChild(toastRoot.firstElementChild);
    const toast = el('div', `toast toast--${tone}`, message);
    toastRoot.appendChild(toast);
    window.setTimeout(() => {
      if (toast.parentNode === toastRoot) toastRoot.removeChild(toast);
    }, settings.duration || 3800);
    setLiveMessage(message);
  }

  function applyDetailButtonStates(book) {
    const modal = state.modal;
    if (!modal || modal.type !== 'detail' || !book) return;

    const libraryButton = modal.body.querySelector('[data-detail-action="library"]');
    if (libraryButton) {
      const inLibrary = Boolean(getLibraryEntry(book.key));
      libraryButton.classList.toggle('is-active', inLibrary);
      libraryButton.setAttribute('aria-pressed', inLibrary ? 'true' : 'false');
      const label = inLibrary ? 'در کتابخانهٔ من (حذف)' : 'افزودن به کتابخانهٔ من';
      libraryButton.setAttribute('aria-label', label);
      libraryButton.title = inLibrary ? 'حذف از کتابخانهٔ من' : 'ذخیره در کتابخانهٔ من';
      const text = libraryButton.querySelector('.detail-action__text');
      if (text) text.textContent = label;
    }

    const compareButton = modal.body.querySelector('[data-detail-action="compare"]');
    if (compareButton) {
      const inCompare = applyCompareButtonState(compareButton, book.key);
      const label = inCompare ? 'در فهرست مقایسه (حذف)' : 'افزودن به مقایسه';
      compareButton.setAttribute('aria-label', label);
      compareButton.title = inCompare ? 'حذف از فهرست مقایسه' : 'افزودن به فهرست مقایسه';
      const text = compareButton.querySelector('.detail-action__text');
      if (text) text.textContent = label;
    }
  }

  function buildDetailShelf(book) {
    const entry = getLibraryEntry(book.key);
    const shelf = el('section', 'detail-shelf');
    shelf.setAttribute('aria-label', 'کتابخانهٔ من و امتیاز شما');

    const head = el('div', 'detail-shelf__head');
    head.appendChild(el('h4', 'detail-shelf__title', 'کتابخانهٔ من'));
    head.appendChild(el('span', 'detail-shelf__note', 'فقط روی همین مرورگر ذخیره می‌شود'));
    shelf.appendChild(head);

    shelf.appendChild(
      el(
        'p',
        'detail-shelf__hint',
        entry
          ? `این کتاب در کتابخانهٔ شماست${entry.rating ? ' و به آن امتیاز داده‌اید' : ''}.`
          : 'برای ذخیره در کتابخانه، یکی از وضعیت‌های مطالعه را انتخاب کنید یا امتیاز بدهید.'
      )
    );

    const statusRow = el('div', 'detail-status-row');
    statusRow.setAttribute('role', 'group');
    statusRow.setAttribute('aria-label', 'وضعیت مطالعه');
    for (const value of LIBRARY_STATUS_ORDER) {
      const active = Boolean(entry && entry.status === value);
      const button = el('button', 'detail-status-btn');
      button.type = 'button';
      button.dataset.action = 'detail-status';
      button.dataset.status = value;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) button.appendChild(createIcon('check'));
      button.appendChild(el('span', '', LIBRARY_STATUSES[value]));
      statusRow.appendChild(button);
    }
    shelf.appendChild(statusRow);

    const ratingRow = el('div', 'detail-rating-row');
    const ratingLabel = entry && entry.rating
      ? `امتیاز شما: ${formatRatingValue(entry.rating)} از ۵`
      : 'امتیاز شما به این کتاب';
    ratingRow.appendChild(el('span', 'detail-rating__label', ratingLabel));
    const stars = el('div', 'star-row');
    stars.setAttribute('role', 'group');
    stars.setAttribute('aria-label', 'امتیاز شما به این کتاب از یک تا پنج ستاره');
    for (let value = 1; value <= 5; value += 1) {
      const star = el('button', 'star-btn');
      star.type = 'button';
      star.dataset.action = 'detail-rate';
      star.dataset.value = String(value);
      star.setAttribute('aria-label', `${toPersianDigits(value)} ستاره`);
      star.setAttribute('aria-pressed', entry && entry.rating === value ? 'true' : 'false');
      if (entry && entry.rating >= value) star.classList.add('is-on');
      star.appendChild(createIcon('star'));
      stars.appendChild(star);
    }
    ratingRow.appendChild(stars);
    shelf.appendChild(ratingRow);

    if (entry) {
      const remove = el('button', 'detail-remove');
      remove.type = 'button';
      remove.dataset.action = 'detail-remove-library';
      remove.appendChild(createIcon('trash'));
      remove.appendChild(el('span', '', 'حذف از کتابخانه'));
      shelf.appendChild(remove);
    }

    return shelf;
  }

  function syncDetailControls() {
    const modal = state.modal;
    const detail = state.detail;
    if (!modal || modal.type !== 'detail' || !detail) return;
    const book = detail.book || detail.fallbackBook;
    if (!book) return;
    applyDetailButtonStates(book);
    const slot = modal.body.querySelector('.detail-shelf-slot');
    if (slot) slot.replaceChildren(buildDetailShelf(book));
  }

  function afterLibraryMutation() {
    const saved = persistLibrary();
    syncHeaderLibrary();
    syncBookStates();
    syncDetailControls();
    if (state.modal && state.modal.type === 'library') {
      renderLibraryModal();
      ensureTasteSuggestions();
    }
    return saved;
  }

  function focusElementInModal(selector) {
    const modal = state.modal;
    if (!modal || !selector) return;
    let target = null;
    try {
      target = modal.body.querySelector(selector);
    } catch {
      target = null;
    }
    if (target && typeof target.focus === 'function') {
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    }
  }

  /* ----------------------------------------------------- مشخصات کامل کتاب */

  function appendFact(list, label, value) {
    const row = el('div', 'detail-fact');
    row.appendChild(el('dt', '', label));
    const dd = el('dd', '', value);
    dd.dir = 'auto';
    row.appendChild(dd);
    list.appendChild(row);
  }

  function buildDetailStatePanel(options) {
    const settings = options || {};
    const panel = el('div', 'detail-state');
    const icon = el('div', 'detail-state__icon');
    icon.appendChild(createIcon(settings.icon || 'book'));
    panel.appendChild(icon);
    panel.appendChild(el('h3', 'detail-state__title', settings.title || ''));
    panel.appendChild(el('p', 'detail-state__text', settings.text || ''));

    if (settings.loading) {
      panel.appendChild(buildSpinner('detail-state__spinner'));
      return panel;
    }

    const actions = el('div', 'detail-state__actions');
    if (settings.retryAction) {
      const retry = el('button', 'btn-primary');
      retry.type = 'button';
      retry.dataset.action = settings.retryAction;
      retry.appendChild(createIcon('refresh'));
      retry.appendChild(el('span', '', 'تلاش دوباره'));
      actions.appendChild(retry);
    }
    const close = el('button', 'btn-secondary');
    close.type = 'button';
    close.dataset.modalClose = 'true';
    close.appendChild(el('span', '', 'بازگشت'));
    actions.appendChild(close);
    panel.appendChild(actions);
    return panel;
  }

  function buildSpinner(className) {
    const wrap = el('span', className || 'spinner');
    wrap.setAttribute('aria-hidden', 'true');
    return wrap;
  }

  function buildRelatedCard(book, index) {
    const card = el('a', 'related-card');
    card.href = buildDetailHref(book);
    card.dataset.action = 'open-detail';
    card.dataset.key = book.key;

    card.appendChild(buildCoverBox(book, index + 2, 'related-card__cover'));

    const info = el('div', 'related-card__info');
    const top = el('div', 'related-card__pills');
    top.appendChild(el('span', `source-pill source-pill--${book.source}`, book.sourceLabel));
    if (book.audio) top.appendChild(el('span', 'format-pill', 'صوتی'));
    info.appendChild(top);

    const title = el('strong', 'related-card__title', book.title);
    title.dir = 'auto';
    info.appendChild(title);

    const author = el('span', 'related-card__author', book.author);
    author.dir = 'auto';
    info.appendChild(author);

    const metaParts = [];
    if (book.category) metaParts.push(book.category);
    if (book.year) metaParts.push(`${toPersianDigits(book.year)} ${book.yearCalendar === 'miladi' ? 'م.' : ''}`.trim());
    if (book.price) metaParts.push(`${formatGroupedNumber(book.price)} تومان`);
    if (metaParts.length > 0) {
      const meta = el('span', 'related-card__meta', metaParts.join(' · '));
      meta.dir = 'auto';
      info.appendChild(meta);
    }

    card.appendChild(info);
    return card;
  }

  function renderDetailRelated(detail) {
    const modal = state.modal;
    if (!modal || modal.type !== 'detail' || state.detail !== detail) return;
    const slot = modal.body.querySelector('.detail-related-slot');
    if (!slot) return;
    slot.replaceChildren();

    if (detail.relatedStatus === 'idle' || detail.relatedStatus === 'loading') {
      const loading = el('div', 'detail-related__loading');
      loading.appendChild(buildSpinner('spinner spinner--sm'));
      loading.appendChild(el('span', '', 'در حال پیدا کردن کتاب‌های مشابه…'));
      slot.appendChild(loading);
      return;
    }

    if (detail.relatedStatus === 'error') {
      const failure = el('div', 'detail-related__empty');
      failure.appendChild(el('p', '', 'پیدا کردن کتاب‌های مشابه در این لحظه ممکن نشد.'));
      const retry = el('button', 'btn-link');
      retry.type = 'button';
      retry.dataset.action = 'detail-related-retry';
      retry.appendChild(el('span', '', 'تلاش دوباره برای پیشنهادها'));
      failure.appendChild(retry);
      slot.appendChild(failure);
      return;
    }

    if (detail.relatedStatus !== 'ready') return;

    const groups = [
      {
        title: 'کتاب‌های مشابه',
        hint: 'بر پایهٔ نویسندهٔ مشترک، موضوع هم‌خانواده یا ناشر یکسان',
        books: detail.similar
      },
      {
        title: 'پیشنهاد جایگزین',
        hint: 'اگر این کتاب را دوست نداشتید، این کتاب‌ها را از همان حال‌وهوا امتحان کنید',
        books: detail.alternatives
      }
    ];

    for (const group of groups) {
      if (!group.books || group.books.length === 0) continue;
      const section = el('section', 'related-group');
      section.appendChild(el('h4', 'related-group__title', group.title));
      section.appendChild(el('p', 'related-group__hint', group.hint));
      const grid = el('div', 'related-grid');
      group.books.forEach((book, index) => grid.appendChild(buildRelatedCard(book, index)));
      section.appendChild(grid);
      slot.appendChild(section);
    }
  }

  function renderDetailShelf(detail) {
    const modal = state.modal;
    if (!modal || modal.type !== 'detail' || !detail) return;
    const slot = modal.body.querySelector('.detail-shelf-slot');
    const book = detail.book || detail.fallbackBook;
    if (slot && book) slot.replaceChildren(buildDetailShelf(book));
  }

  function renderDetail(detail) {
    const modal = state.modal;
    if (!modal || modal.type !== 'detail' || state.detail !== detail) return;
    const previousScroll = modal.scroll.scrollTop;
    modal.body.replaceChildren();

    const book = detail.book || detail.fallbackBook;
    if (!book) {
      if (detail.status === 'error') {
        modal.body.appendChild(
          buildDetailStatePanel({
            icon: 'offline',
            title: 'مشخصات کامل این کتاب باز نشد',
            text: detail.message || 'دریافت مشخصات کتاب در این لحظه ممکن نشد. لطفاً دوباره تلاش کنید.',
            retryAction: 'detail-retry'
          })
        );
      } else {
        const loading = el('div', 'detail-loading');
        loading.appendChild(buildSpinner('spinner'));
        loading.appendChild(el('p', 'detail-loading__text', 'در حال گرفتن مشخصات کامل کتاب…'));
        modal.body.appendChild(loading);
      }
      modal.scroll.scrollTop = 0;
      return;
    }

    const hero = el('section', 'detail-hero');
    const coverColumn = el('div', 'detail-hero__cover');
    coverColumn.appendChild(buildCoverBox(book, 0, 'detail-cover'));
    hero.appendChild(coverColumn);

    const info = el('div', 'detail-hero__info');
    const kicker = el('div', 'detail-kicker');
    kicker.appendChild(el('span', `source-pill source-pill--${book.source}`, book.sourceLabel));
    if (book.audio) kicker.appendChild(el('span', 'format-pill', 'کتاب صوتی'));
    if (book.category) {
      const category = el('span', 'book-category', book.category);
      category.dir = 'auto';
      kicker.appendChild(category);
    }
    info.appendChild(kicker);

    const title = el('h3', 'detail-title', book.title);
    title.dir = 'auto';
    info.appendChild(title);

    const authorRow = el('p', 'detail-author');
    authorRow.appendChild(createIcon('user'));
    const authorText = el('span', '', book.author);
    authorText.dir = 'auto';
    authorRow.appendChild(authorText);
    info.appendChild(authorRow);

    const highlights = el('div', 'detail-highlights');
    if (book.price) {
      const price = el('span', 'detail-price');
      price.appendChild(el('b', '', formatGroupedNumber(book.price)));
      price.appendChild(el('small', '', 'تومان'));
      highlights.appendChild(price);
    }
    if (book.rating) {
      const rating = el('span', 'detail-rating-badge');
      rating.appendChild(createIcon('star'));
      rating.appendChild(
        el('span', '', `امتیاز ${formatRatingValue(book.rating)} از ۵ در ${book.sourceLabel}`)
      );
      highlights.appendChild(rating);
    }
    if (highlights.children.length > 0) info.appendChild(highlights);

    if (detail.status === 'loading') {
      const notice = el('div', 'detail-notice detail-notice--loading');
      notice.setAttribute('role', 'status');
      notice.appendChild(buildSpinner('spinner spinner--sm'));
      notice.appendChild(el('span', '', 'در حال به‌روزرسانی مشخصات کامل از منبع…'));
      info.appendChild(notice);
    } else if (detail.status === 'fallback') {
      const notice = el('div', 'detail-notice detail-notice--warning');
      notice.setAttribute('role', 'status');
      const text = el(
        'span',
        'detail-notice__text',
        detail.message || 'مشخصات کامل به‌روز نشد؛ اطلاعات همین صفحه نمایش داده می‌شود.'
      );
      notice.appendChild(text);
      const retry = el('button', 'btn-link');
      retry.type = 'button';
      retry.dataset.action = 'detail-retry';
      retry.appendChild(el('span', '', 'تلاش دوباره'));
      notice.appendChild(retry);
      info.appendChild(notice);
    }

    const description = el(
      'p',
      'detail-desc',
      book.description || 'توضیحی برای این کتاب در منبع ثبت نشده است.'
    );
    description.dir = 'auto';
    info.appendChild(description);

    const facts = el('dl', 'detail-facts');
    appendFact(facts, 'نویسنده', book.author || UNKNOWN_AUTHOR);
    if (book.translator) appendFact(facts, 'مترجم', book.translator);
    if (book.narrator) appendFact(facts, 'خوانش', book.narrator);
    appendFact(facts, 'ناشر', book.publisher || 'نامشخص');
    appendFact(facts, 'دستهٔ موضوعی', book.category || 'نامشخص');
    appendFact(
      facts,
      'سال انتشار',
      book.year
        ? `${toPersianDigits(book.year)} ${book.yearCalendar === 'miladi' ? 'میلادی' : 'خورشیدی'}`
        : 'نامشخص'
    );
    appendFact(facts, 'تعداد صفحات', book.pages ? `${toPersianDigits(book.pages)} صفحه` : 'نامشخص');
    appendFact(facts, 'قیمت', book.price ? `${formatGroupedNumber(book.price)} تومان` : 'نامشخص');
    appendFact(
      facts,
      'امتیاز کاربران',
      book.rating ? `${formatRatingValue(book.rating)} از ۵` : 'بدون امتیاز'
    );
    appendFact(facts, 'قالب', book.audio ? 'کتاب صوتی' : 'چاپی / الکترونیکی');
    appendFact(facts, 'منبع', book.sourceLabel);
    info.appendChild(facts);

    const actions = el('div', 'detail-actions');
    const external = el('a', 'btn-primary detail-external');
    external.href = book.workUrl;
    external.target = '_blank';
    external.rel = 'noopener noreferrer';
    external.appendChild(createIcon('external'));
    external.appendChild(el('span', '', `مشاهده در ${book.sourceLabel}`));
    const externalHint = el('span', 'sr-only', ' (در پنجرهٔ جدید)');
    external.appendChild(externalHint);
    actions.appendChild(external);

    const libraryButton = el('button', 'btn-secondary detail-action');
    libraryButton.type = 'button';
    libraryButton.dataset.detailAction = 'library';
    libraryButton.dataset.key = book.key;
    libraryButton.appendChild(createIcon('bookmark'));
    libraryButton.appendChild(el('span', 'detail-action__text', 'افزودن به کتابخانهٔ من'));
    actions.appendChild(libraryButton);

    const compareButton = el('button', 'btn-secondary detail-action');
    compareButton.type = 'button';
    compareButton.dataset.detailAction = 'compare';
    compareButton.dataset.key = book.key;
    compareButton.appendChild(createIcon('compare'));
    compareButton.appendChild(el('span', 'detail-action__text', 'افزودن به مقایسه'));
    actions.appendChild(compareButton);

    if (detail.randomOrigin) {
      const again = el('button', 'btn-secondary detail-action');
      again.type = 'button';
      again.dataset.action = 'random-again';
      again.appendChild(createIcon('dice'));
      again.appendChild(el('span', 'detail-action__text', 'یکی دیگر نشانم بده'));
      actions.appendChild(again);
    }

    info.appendChild(actions);
    hero.appendChild(info);
    modal.body.appendChild(hero);

    const shelfSlot = el('div', 'detail-shelf-slot');
    modal.body.appendChild(shelfSlot);

    const relatedSlot = el('div', 'detail-related-slot');
    modal.body.appendChild(relatedSlot);

    const footer = el('div', 'detail-footer');
    const closeButton = el('button', 'btn-secondary');
    closeButton.type = 'button';
    closeButton.dataset.modalClose = 'true';
    closeButton.appendChild(createIcon('arrowLeft'));
    closeButton.appendChild(el('span', '', 'بستن و بازگشت به نتایج'));
    footer.appendChild(closeButton);
    modal.body.appendChild(footer);

    applyDetailButtonStates(book);
    renderDetailShelf(detail);
    renderDetailRelated(detail);

    modal.scroll.scrollTop = previousScroll;
  }

  async function loadDetailData(detail) {
    if (!detail) return;
    detail.requestId += 1;
    const requestId = detail.requestId;
    if (detail.controller) detail.controller.abort();

    const controller = new AbortController();
    detail.controller = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, DETAIL_TIMEOUT_MS);

    detail.status = detail.book || detail.fallbackBook ? 'loading' : 'loading-empty';
    detail.message = '';
    renderDetail(detail);

    try {
      const params = new URLSearchParams();
      params.set('key', detail.key);
      params.set('audio', detail.audio ? '1' : '0');
      if (detail.query) params.set('q', detail.query);
      const response = await fetch(`/api/book?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        credentials: 'same-origin'
      });
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (state.detail !== detail || requestId !== detail.requestId) return;

      if (!response.ok) {
        const serverMessage =
          data && data.error && typeof data.error.message === 'string'
            ? data.error.message.trim().slice(0, 240)
            : '';
        throw new ApiError(serverMessage || 'دریافت مشخصات کامل این کتاب ممکن نشد.');
      }

      const candidate = normalizeClientBook(data && data.book);
      if (!candidate || candidate.key !== detail.key) {
        throw new ApiError('مشخصات کامل این کتاب در منبع پیدا نشد.');
      }
      if (detail.audio) candidate.audio = true;
      detail.book = candidate;
      detail.fallbackBook = candidate;
      detail.status = 'ready';
      detail.message = '';
      renderDetail(detail);
      setLiveMessage(`مشخصات کامل کتاب «${candidate.title}» نمایش داده شد.`);
    } catch (error) {
      if (state.detail !== detail || requestId !== detail.requestId) return;
      if (error && error.name === 'AbortError' && !timedOut) return;

      let message;
      if (timedOut) {
        message = 'منبع کتاب دیر پاسخ داد. لطفاً چند لحظه بعد دوباره تلاش کنید.';
      } else if (error instanceof ApiError) {
        message = error.message;
      } else {
        message = 'ارتباط با سرور برقرار نشد. برای دریافت مشخصات کامل دوباره تلاش کنید.';
      }

      if (detail.book || detail.fallbackBook) {
        detail.status = 'fallback';
        detail.message = `${message} اطلاعات همین صفحه نمایش داده می‌شود.`;
        renderDetail(detail);
      } else {
        detail.status = 'error';
        detail.message = message;
        renderDetail(detail);
      }
      setLiveMessage(message);
    } finally {
      window.clearTimeout(timer);
      if (detail.controller === controller) detail.controller = null;
    }
  }

  async function startRelatedLoading(detail) {
    if (!detail) return;
    if (detail.relatedStatus === 'loading') return;
    detail.relatedStatus = 'loading';
    detail.relatedRequestId = (detail.relatedRequestId || 0) + 1;
    const relatedRequestId = detail.relatedRequestId;
    if (detail.relatedController) detail.relatedController.abort();

    const controller = new AbortController();
    detail.relatedController = controller;
    const timer = window.setTimeout(() => controller.abort(), RELATED_TIMEOUT_MS);
    renderDetailRelated(detail);

    try {
      const params = new URLSearchParams();
      params.set('key', detail.key);
      params.set('audio', detail.audio ? '1' : '0');
      if (detail.query) params.set('q', detail.query);
      const response = await fetch(`/api/related?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        credentials: 'same-origin'
      });
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (state.detail !== detail || state.modal?.type !== 'detail') return;
      if (relatedRequestId !== detail.relatedRequestId) return;

      if (!response.ok || !data || typeof data !== 'object') {
        detail.relatedStatus = 'error';
        renderDetailRelated(detail);
        return;
      }

      const cleanList = (list, limit) => {
        const result = [];
        const seen = new Set([detail.key]);
        for (const raw of Array.isArray(list) ? list : []) {
          const normalized = normalizeClientBook(raw);
          if (!normalized || !normalized.key || seen.has(normalized.key)) continue;
          seen.add(normalized.key);
          result.push(normalized);
          if (result.length >= limit) break;
        }
        return result;
      };

      const similar = cleanList(data.similar, 4);
      const similarKeys = new Set(similar.map((item) => item.key));
      const alternatives = cleanList(data.alternatives, 4).filter((item) => !similarKeys.has(item.key));

      detail.similar = similar;
      detail.alternatives = alternatives;
      detail.relatedUnavailable = data.unavailable === true;
      detail.relatedStatus = similar.length > 0 || alternatives.length > 0 ? 'ready' : 'empty';
      renderDetailRelated(detail);
    } catch (error) {
      if (state.detail !== detail || state.modal?.type !== 'detail') return;
      if (relatedRequestId !== detail.relatedRequestId) return;
      if (error && error.name === 'AbortError' && state.modal?.type !== 'detail') return;
      detail.similar = [];
      detail.alternatives = [];
      detail.relatedStatus = 'error';
      renderDetailRelated(detail);
    } finally {
      window.clearTimeout(timer);
      if (detail.relatedController === controller) detail.relatedController = null;
    }
  }

  function openBookDetail(rawBook, options) {
    const settings = options || {};
    const key = settings.key || (rawBook && rawBook.key);
    if (!isValidDetailKey(key)) return null;

    const fallback =
      rawBook && rawBook.key === key ? normalizeClientBook(rawBook) : findBookByKey(key);
    const audio =
      settings.audio !== undefined ? settings.audio === true : Boolean(fallback && fallback.audio);
    const query =
      normalizeQueryText(settings.query || state.query || state.lastQuery || input.value) ||
      DEFAULT_QUERY;

    const modal = openModalShell({
      type: 'detail',
      trigger: settings.trigger,
      className: 'modal--detail',
      label: 'مشخصات کتاب'
    });

    const detail = {
      key,
      audio,
      query,
      book: fallback || null,
      fallbackBook: fallback || null,
      status: fallback ? 'loading' : 'loading-empty',
      message: '',
      requestId: 0,
      controller: null,
      relatedStatus: 'idle',
      relatedRequestId: 0,
      relatedController: null,
      similar: [],
      alternatives: [],
      relatedUnavailable: false,
      randomOrigin: settings.randomOrigin === true
    };
    state.detail = detail;
    modal.onClose.push(() => {
      if (detail.controller) detail.controller.abort();
      if (detail.relatedController) detail.relatedController.abort();
    });

    setDetailUrl(key, audio);
    renderDetail(detail);
    loadDetailData(detail);
    startRelatedLoading(detail);
    return detail;
  }

  /* ---------------------------------------------------------- کتاب تصادفی */

  function renderRandomLoading(modal) {
    if (!modal || modal !== state.modal) return;
    modal.body.replaceChildren();
    const box = el('div', 'random-state');
    const art = el('div', 'random-state__art');
    art.appendChild(createIcon('dice'));
    box.appendChild(art);
    box.appendChild(el('h3', 'random-state__title', 'در حال پیدا کردن یک کتاب تصادفی…'));
    box.appendChild(el('p', 'random-state__text', 'از میان کتاب‌های ایرانی می‌گردیم؛ چند لحظه صبر کنید.'));
    box.appendChild(buildSpinner('spinner'));
    box.setAttribute('role', 'status');
    modal.body.appendChild(box);
  }

  function renderRandomError(modal, message) {
    if (!modal || modal !== state.modal) return;
    modal.body.replaceChildren(
      buildDetailStatePanel({
        icon: 'offline',
        title: 'کتاب تصادفی پیدا نشد',
        text: message || 'در این لحظه کتاب تصادفی پیدا نشد. لطفاً دوباره تلاش کنید.',
        retryAction: 'random-retry'
      })
    );
  }

  function openRandomBook(options) {
    const settings = options || {};
    const trigger = settings.trigger || state.modal?.trigger || document.activeElement;
    const modal = openModalShell({
      type: 'random',
      trigger,
      className: 'modal--random',
      label: 'کتاب تصادفی'
    });

    randomRequest.id += 1;
    const requestId = randomRequest.id;
    if (randomRequest.controller) randomRequest.controller.abort();
    const controller = new AbortController();
    randomRequest.controller = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, RANDOM_TIMEOUT_MS);

    modal.onClose.push(() => {
      if (randomRequest.controller === controller) {
        controller.abort();
        randomRequest.controller = null;
      }
    });

    renderRandomLoading(modal);

    const run = async () => {
      try {
        const params = new URLSearchParams();
        if (state.recentRandom.length > 0) {
          params.set('exclude', state.recentRandom.slice(0, 29).join(','));
        }
        const response = await fetch(`/api/random${params.toString() ? `?${params.toString()}` : ''}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
          credentials: 'same-origin'
        });
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (requestId !== randomRequest.id || state.modal !== modal) return;

        if (!response.ok) {
          const serverMessage =
            data && data.error && typeof data.error.message === 'string'
              ? data.error.message.trim().slice(0, 240)
              : '';
          throw new ApiError(serverMessage || 'در این لحظه کتاب تصادفی پیدا نشد.');
        }

        const candidate = normalizeClientBook(data && data.book);
        if (!candidate || !candidate.key) {
          throw new ApiError('کتاب تصادفی معتبری پیدا نشد. لطفاً دوباره تلاش کنید.');
        }

        state.recentRandom = [
          candidate.key,
          ...state.recentRandom.filter((key) => key !== candidate.key)
        ].slice(0, RECENT_RANDOM_LIMIT);

        closeModal({ restoreFocus: false });
        openBookDetail(candidate, {
          trigger: modal.trigger,
          randomOrigin: true,
          query: typeof data.query === 'string' ? data.query : state.query
        });
      } catch (error) {
        if (requestId !== randomRequest.id || state.modal !== modal) return;
        let message;
        if (timedOut) {
          message = 'پیدا کردن کتاب تصادفی کمی طول کشید. لطفاً دوباره تلاش کنید.';
        } else if (error instanceof ApiError) {
          message = error.message;
        } else {
          message = 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.';
        }
        renderRandomError(modal, message);
        setLiveMessage(message);
      } finally {
        window.clearTimeout(timer);
        if (randomRequest.controller === controller) randomRequest.controller = null;
      }
    };

    run();
  }

  /* ------------------------------------------------------------ مقایسهٔ کتاب‌ها */

  function removeCompareBook(key) {
    const before = state.compare.length;
    state.compare = state.compare.filter((book) => book.key !== key);
    if (state.compare.length === before) return false;
    persistCompare();
    syncCompareUi();
    syncBookStates();
    syncDetailControls();
    return true;
  }

  function clearCompare() {
    if (state.compare.length === 0) return;
    state.compare = [];
    persistCompare();
    syncCompareUi();
    syncBookStates();
    syncDetailControls();
    if (state.modal && state.modal.type === 'compare') {
      closeModal();
      showToast('فهرست مقایسه پاک شد.');
    }
  }

  function buildCompareRow(label, cells, bestValue) {
    const row = el('tr');
    const head = el('th', '', label);
    head.scope = 'row';
    row.appendChild(head);
    for (const cell of cells) {
      const td = el('td', cell.empty ? 'is-empty' : '');
      td.dir = 'auto';
      if (!cell.empty) {
        td.textContent = cell.text;
        if (bestValue !== null && cell.value === bestValue) {
          td.classList.add('is-best');
          const badge = el('span', 'best-badge', 'بهترین');
          td.appendChild(document.createTextNode(' '));
          td.appendChild(badge);
        }
      } else {
        td.textContent = '—';
      }
      row.appendChild(td);
    }
    return row;
  }

  function bestOf(values, mode) {
    const numbers = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
    if (numbers.length < 2) return null;
    return mode === 'max' ? Math.max(...numbers) : Math.min(...numbers);
  }

  function renderCompareModal() {
    const modal = state.modal;
    if (!modal || modal.type !== 'compare') return;
    const previousScroll = modal.scroll.scrollTop;
    modal.body.replaceChildren();

    const books = state.compare;
    const intro = el(
      'p',
      'compare-intro',
      `${toPersianDigits(books.length)} کتاب از ${toPersianDigits(MAX_COMPARE_ITEMS)} انتخاب‌شده در فهرست مقایسه است.`
    );
    modal.body.appendChild(intro);

    if (books.length < 2) {
      const need = el('div', 'compare-notice');
      need.setAttribute('role', 'status');
      need.appendChild(createIcon('info'));
      need.appendChild(
        el(
          'span',
          '',
          `برای مقایسهٔ کنار هم حداقل دو کتاب لازم است؛ ${toPersianDigits(2 - books.length)} کتاب دیگر انتخاب کنید.`
        )
      );
      modal.body.appendChild(need);
    }

    if (books.length > 0) {
      const scroll = el('div', 'compare-scroll');
      scroll.tabIndex = 0;
      scroll.setAttribute('role', 'region');
      scroll.setAttribute('aria-label', 'جدول مقایسهٔ کتاب‌ها؛ برای دیدن ستون‌های بیشتر افقی پیمایش کنید');
      const table = el('table', 'compare-table');
      table.style.setProperty('--compare-cols', String(books.length));
      table.appendChild(el('caption', 'sr-only', 'مقایسهٔ مشخصات کتاب‌های انتخاب‌شده'));

      const thead = el('thead');
      const headRow = el('tr');
      const corner = el('th', 'compare-corner', 'ویژگی');
      corner.scope = 'col';
      headRow.appendChild(corner);

      books.forEach((book) => {
        const th = el('th', 'compare-book-head');
        th.scope = 'col';
        th.appendChild(buildCoverBox(book, 1, 'compare-book-head__cover'));
        const open = el('button', 'compare-book-head__title');
        open.type = 'button';
        open.dataset.action = 'compare-open-detail';
        open.dataset.key = book.key;
        open.textContent = book.title;
        open.title = `مشخصات کامل «${book.title}»`;
        th.appendChild(open);
        const pills = el('div', 'compare-book-head__pills');
        pills.appendChild(el('span', `source-pill source-pill--${book.source}`, book.sourceLabel));
        if (book.audio) pills.appendChild(el('span', 'format-pill', 'صوتی'));
        th.appendChild(pills);
        const remove = el('button', 'compare-book-head__remove');
        remove.type = 'button';
        remove.dataset.action = 'compare-remove';
        remove.dataset.key = book.key;
        remove.setAttribute('aria-label', `حذف «${book.title}» از مقایسه`);
        remove.title = 'حذف از مقایسه';
        remove.appendChild(createIcon('close'));
        th.appendChild(remove);
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = el('tbody');
      const priceValues = books.map((book) => book.price || null);
      const bestPrice = bestOf(priceValues, 'min');
      const ratingValues = books.map((book) => book.rating || null);
      const bestRating = bestOf(ratingValues, 'max');
      const pageValues = books.map((book) => book.pages || null);
      const bestPages = bestOf(pageValues, 'min');

      const textCells = (pick) =>
        books.map((book) => {
          const text = pick(book);
          return { text: text || '', empty: !text };
        });
      const numberCells = (pick, format) =>
        books.map((book) => {
          const value = pick(book);
          return typeof value === 'number' && value > 0
            ? { text: format(value), value }
            : { text: '', empty: true, value: null };
        });

      const rows = [
        { label: 'نویسنده', cells: textCells((book) => book.author) },
        {
          label: 'مترجم / خوانش',
          cells: textCells((book) =>
            [book.translator && `ترجمهٔ ${book.translator}`, book.narrator && `خوانش ${book.narrator}`]
              .filter(Boolean)
              .join(' · ')
          )
        },
        { label: 'ناشر', cells: textCells((book) => book.publisher) },
        { label: 'دستهٔ موضوعی', cells: textCells((book) => book.category) },
        { label: 'منبع', cells: textCells((book) => book.sourceLabel) },
        {
          label: 'قالب',
          cells: textCells((book) => (book.audio ? 'کتاب صوتی' : 'چاپی / الکترونیکی'))
        },
        {
          label: 'سال انتشار',
          cells: textCells((book) =>
            book.year
              ? `${toPersianDigits(book.year)} ${book.yearCalendar === 'miladi' ? 'میلادی' : 'خورشیدی'}`
              : ''
          )
        },
        {
          label: 'تعداد صفحات',
          cells: numberCells((book) => book.pages, (value) => `${toPersianDigits(value)} صفحه`),
          best: bestPages
        },
        {
          label: 'قیمت',
          cells: numberCells((book) => book.price, (value) => `${formatGroupedNumber(value)} تومان`),
          best: bestPrice
        },
        {
          label: 'امتیاز کاربران',
          cells: numberCells(
            (book) => book.rating,
            (value) => `${formatRatingValue(value)} از ۵`
          ),
          best: bestRating
        }
      ];

      for (const row of rows) {
        tbody.appendChild(buildCompareRow(row.label, row.cells, row.best === undefined ? null : row.best));
      }
      table.appendChild(tbody);
      scroll.appendChild(table);
      modal.body.appendChild(scroll);

      const legend = el(
        'p',
        'compare-legend',
        'نشان «بهترین» فقط وقتی نمایش داده می‌شود که دست‌کم دو کتاب برای آن ویژگی مقدار ثبت‌شده داشته باشند.'
      );
      modal.body.appendChild(legend);
    }

    const footer = el('div', 'compare-footer');
    if (books.length > 0) {
      const clear = el('button', 'btn-secondary compare-clear');
      clear.type = 'button';
      clear.dataset.action = 'compare-clear';
      clear.appendChild(createIcon('trash'));
      clear.appendChild(el('span', '', 'پاک کردن فهرست مقایسه'));
      footer.appendChild(clear);
    }
    const close = el('button', 'btn-secondary');
    close.type = 'button';
    close.dataset.modalClose = 'true';
    close.appendChild(el('span', '', 'بازگشت'));
    footer.appendChild(close);
    modal.body.appendChild(footer);

    modal.scroll.scrollTop = previousScroll;
  }

  function openCompareModal(trigger) {
    if (state.compare.length === 0) {
      showToast('هنوز کتابی برای مقایسه انتخاب نکرده‌اید؛ از دکمهٔ مقایسه روی کارت‌ها استفاده کنید.');
      return;
    }
    openModalShell({
      type: 'compare',
      trigger,
      className: 'modal--compare',
      label: 'مقایسهٔ کتاب‌ها'
    });
    renderCompareModal();
    setLiveMessage('پنجرهٔ مقایسهٔ کتاب‌ها باز شد.');
  }

  /* ------------------------------------------------------- کتابخانهٔ شخصی */

  function getTasteAnchor() {
    if (state.library.length === 0) return null;
    const rated = state.library
      .filter((entry) => entry.rating > 0)
      .sort((a, b) => b.rating - a.rating || b.addedAt - a.addedAt);
    if (rated.length > 0) return { entry: rated[0], rated: true };
    const newest = state.library.slice().sort((a, b) => b.addedAt - a.addedAt)[0];
    return { entry: newest, rated: false };
  }

  function abortTaste() {
    const taste = state.libraryTaste;
    if (taste.controller) {
      taste.controller.abort();
      taste.controller = null;
    }
    if (taste.status === 'loading') {
      taste.status = 'idle';
      taste.key = null;
    }
  }

  function tasteQueryFor(book) {
    const category = String(book.category || '').split(/[،,|/؛;]+/)[0] || '';
    return normalizeQueryText(category || book.title || state.query || DEFAULT_QUERY).slice(0, MAX_QUERY_LENGTH);
  }

  function renderLibraryTaste() {
    const modal = state.modal;
    if (!modal || modal.type !== 'library') return;
    const body = modal.body.querySelector('.library-taste__body');
    if (!body) return;
    body.replaceChildren();

    const anchor = getTasteAnchor();
    if (!anchor) {
      body.appendChild(
        el(
          'p',
          'library-taste__empty',
          'وقتی کتابی را به کتابخانه اضافه کنید و امتیاز بدهید، اینجا پیشنهادهایی متناسب با سلیقه‌تان نشان می‌دهیم.'
        )
      );
      return;
    }

    const taste = state.libraryTaste;
    if (taste.status === 'loading' || taste.status === 'idle') {
      const loading = el('div', 'taste-loading');
      loading.appendChild(buildSpinner('spinner spinner--sm'));
      loading.appendChild(el('span', '', 'در حال انتخاب پیشنهاد بر اساس سلیقهٔ شما…'));
      body.appendChild(loading);
      return;
    }

    const basis = anchor.rated
      ? `بر اساس کتاب‌هایی که به آن‌ها امتیاز داده‌اید (مثل «${anchor.entry.book.title}»)`
      : `بر اساس آخرین کتابی که ذخیره کرده‌اید («${anchor.entry.book.title}»)`;
    const basisNode = el('p', 'library-taste__basis', basis);
    basisNode.dir = 'auto';

    if (taste.status === 'error') {
      const failure = el('div', 'taste-error');
      failure.appendChild(el('p', '', 'پیدا کردن پیشنهاد در این لحظه ممکن نشد.'));
      const retry = el('button', 'btn-link');
      retry.type = 'button';
      retry.dataset.action = 'taste-retry';
      retry.appendChild(el('span', '', 'تلاش دوباره برای پیشنهادها'));
      failure.appendChild(retry);
      body.appendChild(basisNode);
      body.appendChild(failure);
      return;
    }

    body.appendChild(basisNode);
    if (!taste.books || taste.books.length === 0) {
      body.appendChild(
        el(
          'p',
          'library-taste__empty',
          'فعلاً پیشنهاد تازه‌ای از میان کتاب‌های ایرانی پیدا نشد؛ هر وقت خواستید دوباره سر بزنید.'
        )
      );
      return;
    }

    const grid = el('div', 'related-grid related-grid--taste');
    taste.books.forEach((book, index) => grid.appendChild(buildRelatedCard(book, index)));
    body.appendChild(grid);
  }

  async function ensureTasteSuggestions() {
    const modal = state.modal;
    if (!modal || modal.type !== 'library') return;
    const anchor = getTasteAnchor();
    const taste = state.libraryTaste;

    if (!anchor) {
      taste.status = 'idle';
      taste.key = null;
      taste.books = [];
      renderLibraryTaste();
      return;
    }

    const anchorKey = anchor.entry.book.key;
    if (taste.key === anchorKey && (taste.status === 'ready' || taste.status === 'error')) {
      renderLibraryTaste();
      return;
    }
    if (taste.key === anchorKey && taste.status === 'loading') {
      renderLibraryTaste();
      return;
    }

    if (taste.controller) taste.controller.abort();
    taste.requestId += 1;
    const requestId = taste.requestId;
    const controller = new AbortController();
    taste.controller = controller;
    taste.key = anchorKey;
    taste.status = 'loading';
    taste.books = [];
    renderLibraryTaste();

    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, RELATED_TIMEOUT_MS);

    try {
      const params = new URLSearchParams();
      params.set('key', anchorKey);
      params.set('audio', anchor.entry.book.audio ? '1' : '0');
      params.set('q', tasteQueryFor(anchor.entry.book));
      const response = await fetch(`/api/related?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        credentials: 'same-origin'
      });
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (state.modal?.type !== 'library' || state.libraryTaste !== taste) return;
      if (requestId !== taste.requestId) return;

      if (!response.ok || !data || typeof data !== 'object') {
        taste.status = 'error';
        taste.books = [];
        renderLibraryTaste();
        return;
      }

      const libraryKeys = new Set(state.library.map((entry) => entry.book.key));
      libraryKeys.add(anchorKey);
      const picks = [];
      const seen = new Set();
      for (const raw of [...(Array.isArray(data.similar) ? data.similar : []), ...(Array.isArray(data.alternatives) ? data.alternatives : [])]) {
        const book = normalizeClientBook(raw);
        if (!book || !book.key || seen.has(book.key) || libraryKeys.has(book.key)) continue;
        seen.add(book.key);
        picks.push(book);
        if (picks.length >= 3) break;
      }
      taste.books = picks;
      taste.status = 'ready';
      renderLibraryTaste();
    } catch (error) {
      if (state.modal?.type !== 'library' || state.libraryTaste !== taste) return;
      if (requestId !== taste.requestId) return;
      if (error && error.name === 'AbortError' && !timedOut) return;
      taste.status = 'error';
      taste.books = [];
      renderLibraryTaste();
    } finally {
      window.clearTimeout(timer);
      if (taste.controller === controller) taste.controller = null;
    }
  }

  function buildLibraryItem(entry, index) {
    const book = entry.book;
    const item = el('article', 'library-item');
    item.dataset.key = book.key;

    const main = el('div', 'library-item__main');
    main.appendChild(buildCoverBox(book, index, 'library-item__cover'));
    const info = el('div', 'library-item__info');
    const pills = el('div', 'library-item__pills');
    pills.appendChild(el('span', `source-pill source-pill--${book.source}`, book.sourceLabel));
    if (book.audio) pills.appendChild(el('span', 'format-pill', 'صوتی'));
    if (book.category) {
      const category = el('span', 'book-category', book.category);
      category.dir = 'auto';
      pills.appendChild(category);
    }
    info.appendChild(pills);

    const title = el('h4', 'library-item__title', book.title);
    title.dir = 'auto';
    info.appendChild(title);

    const author = el('p', 'library-item__author', book.author);
    author.dir = 'auto';
    info.appendChild(author);

    const metaParts = [];
    if (book.year) metaParts.push(`${toPersianDigits(book.year)} ${book.yearCalendar === 'miladi' ? 'میلادی' : 'خورشیدی'}`);
    if (book.pages) metaParts.push(`${toPersianDigits(book.pages)} صفحه`);
    if (book.price) metaParts.push(`${formatGroupedNumber(book.price)} تومان`);
    if (book.rating) metaParts.push(`امتیاز منبع ${formatRatingValue(book.rating)}`);
    if (metaParts.length > 0) {
      const meta = el('p', 'library-item__meta', metaParts.join(' · '));
      meta.dir = 'auto';
      info.appendChild(meta);
    }
    main.appendChild(info);
    item.appendChild(main);

    const controls = el('div', 'library-item__controls');

    const statusField = el('label', 'library-field');
    statusField.appendChild(el('span', 'library-field__label', 'وضعیت مطالعه'));
    const selectWrap = el('span', 'select-wrap');
    const select = el('select', 'library-select');
    select.dataset.libraryStatus = 'true';
    select.dataset.key = book.key;
    select.setAttribute('aria-label', `وضعیت مطالعهٔ «${book.title}»`);
    for (const value of LIBRARY_STATUS_ORDER) {
      const option = el('option', '', LIBRARY_STATUSES[value]);
      option.value = value;
      if (entry.status === value) option.selected = true;
      select.appendChild(option);
    }
    selectWrap.appendChild(select);
    selectWrap.appendChild(createIcon('chevronDown', 'select-wrap__icon'));
    statusField.appendChild(selectWrap);
    controls.appendChild(statusField);

    const ratingField = el('div', 'library-field library-field--rating');
    ratingField.appendChild(
      el(
        'span',
        'library-field__label',
        entry.rating ? `امتیاز شما: ${formatRatingValue(entry.rating)} از ۵` : 'امتیاز شما'
      )
    );
    const stars = el('div', 'star-row');
    stars.setAttribute('role', 'group');
    stars.setAttribute('aria-label', `امتیاز شما به «${book.title}»`);
    for (let value = 1; value <= 5; value += 1) {
      const star = el('button', 'star-btn star-btn--sm');
      star.type = 'button';
      star.dataset.action = 'library-rate';
      star.dataset.key = book.key;
      star.dataset.value = String(value);
      star.setAttribute('aria-label', `${toPersianDigits(value)} ستاره به «${book.title}»`);
      star.setAttribute('aria-pressed', entry.rating === value ? 'true' : 'false');
      if (entry.rating >= value) star.classList.add('is-on');
      star.appendChild(createIcon('star'));
      stars.appendChild(star);
    }
    ratingField.appendChild(stars);
    controls.appendChild(ratingField);

    const actions = el('div', 'library-item__actions');
    const view = el('button', 'btn-mini');
    view.type = 'button';
    view.dataset.action = 'library-view';
    view.dataset.key = book.key;
    view.appendChild(createIcon('info'));
    view.appendChild(el('span', '', 'مشخصات'));
    actions.appendChild(view);

    const compare = el('button', 'btn-mini');
    compare.type = 'button';
    compare.dataset.action = 'library-compare';
    compare.dataset.key = book.key;
    compare.appendChild(createIcon('compare'));
    compare.appendChild(el('span', '', 'مقایسه'));
    actions.appendChild(compare);
    applyCompareButtonState(compare, book.key);

    const remove = el('button', 'btn-mini btn-mini--danger');
    remove.type = 'button';
    remove.dataset.action = 'library-remove';
    remove.dataset.key = book.key;
    remove.setAttribute('aria-label', `حذف «${book.title}» از کتابخانه`);
    remove.appendChild(createIcon('trash'));
    remove.appendChild(el('span', '', 'حذف'));
    actions.appendChild(remove);
    controls.appendChild(actions);

    item.appendChild(controls);
    return item;
  }

  function buildLibraryView() {
    const view = el('div', 'library-view');

    const profile = el('section', 'library-profile');
    profile.setAttribute('aria-label', 'حساب کاربری محلی');
    const profileTop = el('div', 'library-profile__top');
    const avatar = el('div', 'library-avatar');
    avatar.setAttribute('aria-hidden', 'true');
    avatar.appendChild(createIcon('user'));
    profileTop.appendChild(avatar);
    const profileText = el('div', 'library-profile__text');
    const greeting = el(
      'h3',
      'library-greeting',
      state.profile.name ? `سلام، ${state.profile.name}` : 'به کتابخانهٔ شخصی‌تان خوش آمدید'
    );
    greeting.id = 'library-greeting';
    profileText.appendChild(greeting);
    profileText.appendChild(
      el(
        'p',
        'library-privacy',
        'این حساب کاربری و کتابخانه فقط محلی است: اطلاعات در حافظهٔ همین مرورگر می‌ماند، به سروری فرستاده نمی‌شود و با پاک کردن داده‌های مرورگر از بین می‌رود.'
      )
    );
    profileTop.appendChild(profileText);
    profile.appendChild(profileTop);

    const form = el('form', 'library-profile__form');
    const nameLabel = el('label', 'sr-only', 'نام شما');
    nameLabel.htmlFor = 'library-name';
    const nameInput = el('input', 'library-input');
    nameInput.id = 'library-name';
    nameInput.name = 'name';
    nameInput.type = 'text';
    nameInput.maxLength = MAX_PROFILE_NAME;
    nameInput.autocomplete = 'off';
    nameInput.placeholder = 'نام شما (اختیاری)';
    nameInput.value = state.profile.name;
    const save = el('button', 'btn-secondary');
    save.type = 'submit';
    save.appendChild(createIcon('check'));
    save.appendChild(el('span', '', 'ذخیرهٔ نام'));
    form.appendChild(nameLabel);
    form.appendChild(nameInput);
    form.appendChild(save);
    profile.appendChild(form);
    view.appendChild(profile);

    const stats = el('section', 'library-stats');
    stats.setAttribute('aria-label', 'آمار کتابخانهٔ من');
    const statItems = [
      { label: 'کل کتاب‌ها', value: state.library.length },
      { label: 'می‌خواهم بخوانم', value: state.library.filter((entry) => entry.status === 'want').length },
      { label: 'در حال خواندن', value: state.library.filter((entry) => entry.status === 'reading').length },
      { label: 'خواندم', value: state.library.filter((entry) => entry.status === 'read').length },
      { label: 'امتیازداده‌شده', value: state.library.filter((entry) => entry.rating > 0).length }
    ];
    for (const item of statItems) {
      const stat = el('div', 'library-stat');
      stat.appendChild(el('b', 'library-stat__value', toPersianDigits(item.value)));
      stat.appendChild(el('span', 'library-stat__label', item.label));
      stats.appendChild(stat);
    }
    view.appendChild(stats);

    const filterDefs = [
      { value: 'all', label: 'همه', count: state.library.length },
      ...LIBRARY_STATUS_ORDER.map((value) => ({
        value,
        label: LIBRARY_STATUSES[value],
        count: state.library.filter((entry) => entry.status === value).length
      }))
    ];
    const tabs = el('div', 'library-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'پالایش کتابخانه بر اساس وضعیت مطالعه');
    for (const def of filterDefs) {
      const tab = el('button', 'library-tab');
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.dataset.action = 'library-filter';
      tab.dataset.filter = def.value;
      const active = state.libraryFilter === def.value;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      if (active) tab.classList.add('is-active');
      tab.appendChild(el('span', '', def.label));
      tab.appendChild(el('span', 'library-tab__count', toPersianDigits(def.count)));
      tabs.appendChild(tab);
    }
    view.appendChild(tabs);

    const list = el('section', 'library-list');
    list.setAttribute('aria-label', 'کتاب‌های کتابخانهٔ من');
    const activeFilter = Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, state.libraryFilter)
      ? state.libraryFilter
      : 'all';
    const entries = state.library.filter(
      (entry) => activeFilter === 'all' || entry.status === activeFilter
    );

    if (state.library.length === 0) {
      const empty = el('div', 'library-empty');
      const icon = el('div', 'library-empty__icon');
      icon.appendChild(createIcon('book'));
      empty.appendChild(icon);
      empty.appendChild(el('h4', 'library-empty__title', 'کتابخانهٔ شما خالی است'));
      empty.appendChild(
        el(
          'p',
          'library-empty__text',
          'از دکمهٔ نشانک روی کارت هر کتاب استفاده کنید یا در صفحهٔ مشخصات، وضعیت مطالعه و امتیاز بدهید تا اینجا ذخیره شود.'
        )
      );
      list.appendChild(empty);
    } else if (entries.length === 0) {
      const empty = el('div', 'library-empty library-empty--filter');
      empty.appendChild(
        el('p', 'library-empty__text', `کتابی با وضعیت «${LIBRARY_STATUSES[activeFilter]}» در کتابخانهٔ شما نیست.`)
      );
      const showAll = el('button', 'btn-secondary');
      showAll.type = 'button';
      showAll.dataset.action = 'library-filter';
      showAll.dataset.filter = 'all';
      showAll.appendChild(el('span', '', 'نمایش همهٔ کتاب‌ها'));
      empty.appendChild(showAll);
      list.appendChild(empty);
    } else {
      entries.forEach((entry, index) => list.appendChild(buildLibraryItem(entry, index)));
    }
    view.appendChild(list);

    const tasteSection = el('section', 'library-taste');
    tasteSection.setAttribute('aria-label', 'پیشنهاد بر اساس سلیقهٔ شما');
    tasteSection.appendChild(el('h4', 'library-taste__title', 'پیشنهاد بر اساس سلیقهٔ شما'));
    tasteSection.appendChild(
      el(
        'p',
        'library-taste__note',
        'این پیشنهادها از روی امتیازها و کتاب‌های کتابخانهٔ محلی شما و موضوع‌های کتاب‌های ایرانی انتخاب می‌شوند.'
      )
    );
    tasteSection.appendChild(el('div', 'library-taste__body'));
    view.appendChild(tasteSection);

    return view;
  }

  function renderLibraryModal(focusSelector) {
    const modal = state.modal;
    if (!modal || modal.type !== 'library') return;
    const previousScroll = modal.scroll.scrollTop;
    modal.body.replaceChildren(buildLibraryView());
    renderLibraryTaste();
    modal.scroll.scrollTop = previousScroll;

    if (focusSelector) {
      let target = null;
      try {
        target = modal.body.querySelector(focusSelector);
      } catch {
        target = null;
      }
      if (target && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch {
          target.focus();
        }
      }
    }
  }

  function openLibraryModal(trigger) {
    const modal = openModalShell({
      type: 'library',
      trigger,
      className: 'modal--drawer modal--library',
      label: 'کتابخانهٔ من'
    });
    modal.onClose.push(abortTaste);
    renderLibraryModal();
    ensureTasteSuggestions();
    setLiveMessage('کتابخانهٔ من باز شد.');
  }

  /* ---------------------------------------------------------- ربات کتاب‌یاب */

  function finderAnswerLabel(step, value) {
    if (value === undefined || value === null || value === '') return '';
    if (value !== FINDER_CUSTOM) {
      const option = step.options.find((item) => item.value === value);
      if (option) return option.label;
    }
    if (step.id === 'topic') return `موضوع دلخواه: ${value}`;
    if (step.id === 'budget') {
      const amount = Number(value);
      if (Number.isFinite(amount) && amount > 0) {
        return `سقف دلخواه: تا ${formatGroupedNumber(amount)} تومان`;
      }
      return '';
    }
    if (step.id === 'volume' && typeof value === 'string' && value.startsWith('custom:')) {
      const parts = value.split(':');
      const min = Number(parts[1]) || 0;
      const max = Number(parts[2]) || 0;
      if (min > 0 && max > 0) return `از ${toPersianDigits(min)} تا ${toPersianDigits(max)} صفحه`;
      if (min > 0) return `بیش از ${toPersianDigits(min)} صفحه`;
      if (max > 0) return `تا ${toPersianDigits(max)} صفحه`;
    }
    return '';
  }

  function parseFinderVolumeAnswer(value) {
    if (value === 'short') return { minPages: null, maxPages: 200 };
    if (value === 'medium') return { minPages: 200, maxPages: 450 };
    if (value === 'long') return { minPages: 451, maxPages: null };
    if (typeof value === 'string' && value.startsWith('custom:')) {
      const parts = value.split(':');
      const min = Number(parts[1]);
      const max = Number(parts[2]);
      return {
        minPages: Number.isSafeInteger(min) && min > 0 ? min : null,
        maxPages: Number.isSafeInteger(max) && max > 0 ? max : null
      };
    }
    return { minPages: null, maxPages: null };
  }

  function finderIsCustomStep(step, finder) {
    const value = finder.answers[step.id];
    if (step.allowCustomTopic) return true;
    return value === FINDER_CUSTOM;
  }

  function buildFinderCustomForm(step, finder) {
    if (step.id === 'topic' && step.allowCustomTopic) {
      const form = el('form', 'finder-custom');
      form.noValidate = true;
      form.dataset.finderCustom = 'topic';
      form.appendChild(el('p', 'finder-custom__title', 'یا موضوع دلخواه‌تان را بنویسید'));
      const field = el('label', 'finder-custom__field');
      field.setAttribute('for', 'finder-custom-topic');
      field.appendChild(el('span', 'finder-custom__label', 'موضوع دلخواه'));
      const customInput = document.createElement('input');
      customInput.type = 'text';
      customInput.id = 'finder-custom-topic';
      customInput.name = 'topic';
      customInput.className = 'filter-input finder-custom__input';
      customInput.maxLength = MAX_QUERY_LENGTH;
      customInput.autocomplete = 'off';
      customInput.placeholder = 'مثلاً: طنز، عکاسی، آشپزی، سفرنامه…';
      customInput.value = finder.custom.topic || '';
      customInput.disabled = finder.busy;
      field.appendChild(customInput);
      form.appendChild(field);
      const submit = el('button', 'btn-primary finder-custom__submit');
      submit.type = 'submit';
      submit.disabled = finder.busy;
      submit.appendChild(el('span', '', 'ادامه با این موضوع'));
      form.appendChild(submit);
      return form;
    }

    if (step.id === 'budget' && finder.answers.budget === FINDER_CUSTOM) {
      const form = el('form', 'finder-custom');
      form.noValidate = true;
      form.dataset.finderCustom = 'budget';
      form.appendChild(el('p', 'finder-custom__title', 'سقف بودجهٔ دلخواه (تومان)'));
      const field = el('label', 'finder-custom__field');
      field.setAttribute('for', 'finder-custom-budget');
      field.appendChild(el('span', 'finder-custom__label', 'تا مبلغ'));
      const budgetInput = document.createElement('input');
      budgetInput.type = 'text';
      budgetInput.id = 'finder-custom-budget';
      budgetInput.name = 'budget';
      budgetInput.className = 'filter-input finder-custom__input';
      budgetInput.inputMode = 'numeric';
      budgetInput.maxLength = 15;
      budgetInput.autocomplete = 'off';
      budgetInput.placeholder = 'مثلاً: ۲۵۰۰۰۰';
      budgetInput.value = finder.custom.budget || '';
      budgetInput.disabled = finder.busy;
      field.appendChild(budgetInput);
      form.appendChild(field);
      form.appendChild(
        el(
          'p',
          'finder-custom__help',
          'مبلغ را به تومان بنویسید؛ بین ۱۰٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان.'
        )
      );
      const submit = el('button', 'btn-primary finder-custom__submit');
      submit.type = 'submit';
      submit.disabled = finder.busy;
      submit.appendChild(el('span', '', 'ثبت بودجه و ادامه'));
      form.appendChild(submit);
      return form;
    }

    if (step.id === 'volume' && finder.answers.volume === FINDER_CUSTOM) {
      const form = el('form', 'finder-custom');
      form.noValidate = true;
      form.dataset.finderCustom = 'volume';
      form.appendChild(el('p', 'finder-custom__title', 'بازهٔ دلخواه تعداد صفحات'));
      const row = el('div', 'finder-custom__row');
      const makePageField = (name, labelText, placeholder, value) => {
        const field = el('label', 'finder-custom__field');
        field.setAttribute('for', `finder-custom-${name}`);
        field.appendChild(el('span', 'finder-custom__label', labelText));
        const pageInput = document.createElement('input');
        pageInput.type = 'text';
        pageInput.id = `finder-custom-${name}`;
        pageInput.name = name;
        pageInput.className = 'filter-input finder-custom__input';
        pageInput.inputMode = 'numeric';
        pageInput.maxLength = 6;
        pageInput.autocomplete = 'off';
        pageInput.placeholder = placeholder;
        pageInput.value = value || '';
        pageInput.disabled = finder.busy;
        field.appendChild(pageInput);
        return field;
      };
      row.appendChild(makePageField('pagesMin', 'از صفحه', 'مثلاً: ۱۵۰', finder.custom.pagesMin));
      row.appendChild(makePageField('pagesMax', 'تا صفحه', 'مثلاً: ۳۵۰', finder.custom.pagesMax));
      form.appendChild(row);
      form.appendChild(
        el('p', 'finder-custom__help', 'می‌توانید فقط یکی از دو خانه را هم پر کنید؛ خالی گذاشتن هر دو یعنی «مهم نیست».')
      );
      const submit = el('button', 'btn-primary finder-custom__submit');
      submit.type = 'submit';
      submit.disabled = finder.busy;
      submit.appendChild(el('span', '', 'ثبت بازه و ادامه'));
      form.appendChild(submit);
      return form;
    }

    return null;
  }

  function renderFinder(options) {
    const settings = options || {};
    const modal = state.modal;
    const finder = state.finder;
    if (!modal || modal.type !== 'finder' || !finder) return;

    const step = FINDER_STEPS[finder.step] || FINDER_STEPS[0];
    modal.body.replaceChildren();
    const wrap = el('div', 'finder');

    const progress = el('div', 'finder-progress');
    const progressText = el(
      'span',
      'finder-progress__text',
      `گام ${toPersianDigits(finder.step + 1)} از ${toPersianDigits(FINDER_STEPS.length)}`
    );
    progress.appendChild(progressText);
    const bar = el('div', 'finder-progress__bar');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', 'پیشرفت گفت‌وگوی کتاب‌یاب');
    bar.setAttribute('aria-valuemin', '1');
    bar.setAttribute('aria-valuemax', String(FINDER_STEPS.length));
    bar.setAttribute('aria-valuenow', String(finder.step + 1));
    const barFill = el('span', 'finder-progress__fill');
    barFill.style.width = `${((finder.step + 1) / FINDER_STEPS.length) * 100}%`;
    bar.appendChild(barFill);
    progress.appendChild(bar);
    wrap.appendChild(progress);

    const chat = el('div', 'finder-chat');
    for (let index = 0; index < finder.step; index += 1) {
      const previousStep = FINDER_STEPS[index];
      const answer = finder.answers[previousStep.id];
      const label = finderAnswerLabel(previousStep, answer);
      if (!label) continue;
      const summary = el('div', 'finder-answer');
      summary.appendChild(el('span', 'finder-answer__q', previousStep.question));
      summary.appendChild(el('span', 'finder-answer__a', label));
      chat.appendChild(summary);
    }
    if (finder.skippedNote) {
      const skipped = el('div', 'finder-answer finder-answer--skipped');
      skipped.appendChild(el('span', 'finder-answer__a', finder.skippedNote));
      chat.appendChild(skipped);
    }

    const bubble = el('div', 'finder-bubble');
    const avatar = el('div', 'finder-bubble__avatar');
    avatar.setAttribute('aria-hidden', 'true');
    avatar.appendChild(createIcon('bot'));
    bubble.appendChild(avatar);
    const bubbleBody = el('div', 'finder-bubble__body');
    bubbleBody.appendChild(el('p', 'finder-question', step.question));
    bubbleBody.appendChild(el('p', 'finder-hint', step.hint));
    bubble.appendChild(bubbleBody);
    chat.appendChild(bubble);

    if (finder.message) {
      const note = el('div', 'finder-note');
      note.setAttribute('role', 'status');
      note.appendChild(createIcon('info'));
      note.appendChild(el('span', '', finder.message));
      chat.appendChild(note);
    }
    wrap.appendChild(chat);

    const optionsList = el('div', 'finder-options');
    optionsList.setAttribute('role', 'group');
    optionsList.setAttribute('aria-label', step.question);
    const currentValue = finder.answers[step.id];
    for (const option of step.options) {
      const button = el('button', 'finder-option');
      button.type = 'button';
      button.dataset.action = 'finder-option';
      button.dataset.value = option.value;
      button.disabled = finder.busy;
      if (currentValue === option.value) button.classList.add('is-selected');
      button.appendChild(el('span', 'finder-option__label', option.label));
      if (option.desc) button.appendChild(el('span', 'finder-option__desc', option.desc));
      optionsList.appendChild(button);
    }
    wrap.appendChild(optionsList);

    const customForm = buildFinderCustomForm(step, finder);
    if (customForm) wrap.appendChild(customForm);

    if (finder.busy) {
      const busy = el('div', 'finder-busy');
      busy.setAttribute('role', 'status');
      busy.appendChild(buildSpinner('spinner spinner--sm'));
      busy.appendChild(el('span', '', 'در حال پیدا کردن کتاب مناسب انتخاب‌های شما…'));
      wrap.appendChild(busy);
    }

    const footer = el('div', 'finder-footer');
    if (finder.step > 0) {
      const back = el('button', 'btn-secondary');
      back.type = 'button';
      back.dataset.action = 'finder-back';
      back.disabled = finder.busy;
      back.appendChild(createIcon('arrowLeft', 'icon-flip'));
      back.appendChild(el('span', '', 'مرحلهٔ قبل'));
      footer.appendChild(back);
    }
    if (finder.step > 0 && finder.step < FINDER_STEPS.length - 1) {
      const skip = el('button', 'btn-secondary finder-skip');
      skip.type = 'button';
      skip.dataset.action = 'finder-skip';
      skip.disabled = finder.busy;
      skip.appendChild(el('span', '', 'رد کردن بقیهٔ مراحل'));
      skip.title = 'با همین انتخاب‌ها کتاب پیدا کن و بقیهٔ مراحل را نادیده بگیر';
      footer.appendChild(skip);
    }
    const surprise = el('button', 'btn-secondary finder-surprise');
    surprise.type = 'button';
    surprise.dataset.action = 'finder-surprise';
    surprise.disabled = finder.busy;
    surprise.appendChild(createIcon('dice'));
    surprise.appendChild(el('span', '', 'غافلگیرم کن'));
    surprise.title = 'یک کتاب تصادفی از میان کتاب‌های ایرانی نشانم بده';
    footer.appendChild(surprise);
    wrap.appendChild(footer);
    wrap.appendChild(
      el(
        'p',
        'finder-footnote',
        'هیچ اجباری در کار نیست؛ موضوع را از فهرست بالا یا با نوشتن خودتان انتخاب کنید و در ادامه هر کدام را نخواستید «مهم نیست / فرقی ندارد» را بزنید.'
      )
    );

    modal.body.appendChild(wrap);

    window.requestAnimationFrame(() => {
      if (state.modal !== modal || state.finder !== finder) return;
      modal.scroll.scrollTop = settings.scrollToBottom ? modal.scroll.scrollHeight : modal.scroll.scrollTop;
      if (settings.focusCustom) {
        const customInput = wrap.querySelector('.finder-custom input');
        if (customInput && typeof customInput.focus === 'function') {
          try {
            customInput.focus({ preventScroll: true });
          } catch {
            customInput.focus();
          }
        }
      } else if (settings.focusOption && !finder.busy) {
        const target =
          optionsList.querySelector('.finder-option.is-selected') ||
          optionsList.querySelector('.finder-option');
        if (target && typeof target.focus === 'function') {
          try {
            target.focus({ preventScroll: true });
          } catch {
            target.focus();
          }
        }
      }
    });
  }

  function openFinder(trigger) {
    const modal = openModalShell({
      type: 'finder',
      trigger,
      className: 'modal--finder',
      label: 'ربات کتاب‌یاب'
    });
    state.finder = {
      step: 0,
      answers: { topic: '', format: 'all', budget: 'all', volume: 'all' },
      custom: { topic: '', budget: '', pagesMin: '', pagesMax: '' },
      busy: false,
      controller: null,
      requestId: 0,
      message: ''
    };
    modal.onClose.push(() => {
      if (state.finder && state.finder.controller) state.finder.controller.abort();
    });
    renderFinder({ focusOption: true });
    setLiveMessage('ربات کتاب‌یاب باز شد. موضوع مورد علاقه‌تان را انتخاب کنید.');
  }

  function submitFinderCustom(formNode) {
    const modal = state.modal;
    const finder = state.finder;
    if (!modal || modal.type !== 'finder' || !finder || finder.busy) return;
    const kind = formNode.dataset.finderCustom || '';
    const step = FINDER_STEPS[finder.step];
    if (!step || kind !== step.id) return;

    const readField = (name) => {
      const node = formNode.querySelector(`[name="${name}"]`);
      return node instanceof HTMLInputElement ? node.value : '';
    };
    const fail = (message, focusCustom) => {
      finder.message = message;
      renderFinder({ focusCustom: focusCustom === true, focusOption: focusCustom !== true, scrollToBottom: true });
      setLiveMessage(message);
    };
    finder.message = '';

    if (kind === 'topic') {
      finder.custom.topic = readField('topic');
      const topic = normalizeQueryText(finder.custom.topic);
      const error = getQueryError(topic);
      if (error) {
        fail(error, true);
        return;
      }
      finder.answers.topic = topic;
      if (finder.step < FINDER_STEPS.length - 1) {
        finder.step += 1;
        renderFinder({ focusOption: true, scrollToBottom: true });
      } else {
        finishFinder();
      }
      return;
    }

    if (kind === 'budget') {
      const raw = String(readField('budget') || '');
      finder.custom.budget = raw;
      const parsed = parseFilterNumberInput(raw, MAX_PRICE_FILTER);
      if (parsed.error || parsed.value === null || parsed.value < 10000 || parsed.value > 1000000000) {
        fail('مبلغ بودجه باید عددی بین ۱۰٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان باشد.', true);
        return;
      }
      finder.answers.budget = String(parsed.value);
      finder.step += 1;
      renderFinder({ focusOption: true, scrollToBottom: true });
      return;
    }

    if (kind === 'volume') {
      finder.custom.pagesMin = String(readField('pagesMin') || '');
      finder.custom.pagesMax = String(readField('pagesMax') || '');
      const min = parseFilterNumberInput(finder.custom.pagesMin, MAX_PAGES_FILTER);
      const max = parseFilterNumberInput(finder.custom.pagesMax, MAX_PAGES_FILTER);
      if (min.error || max.error || (min.value !== null && min.value < 1) || (max.value !== null && max.value < 1)) {
        fail('تعداد صفحه باید عددی بین ۱ تا ۱۰۰٬۰۰۰ باشد.', true);
        return;
      }
      if (min.value === null && max.value === null) {
        fail('حداقل یکی از دو خانهٔ «از صفحه» یا «تا صفحه» را پر کنید؛ یا گزینهٔ «حجم مهم نیست» را بزنید.', true);
        return;
      }
      if (min.value !== null && max.value !== null && min.value > max.value) {
        fail('حداقل تعداد صفحه نباید بیشتر از حداکثر آن باشد.', true);
        return;
      }
      finder.answers.volume = `custom:${min.value === null ? 0 : min.value}:${max.value === null ? 0 : max.value}`;
      if (finder.step < FINDER_STEPS.length - 1) {
        finder.step += 1;
        renderFinder({ focusOption: true, scrollToBottom: true });
      } else {
        finishFinder();
      }
    }
  }

  async function finishFinder() {
    const modal = state.modal;
    const finder = state.finder;
    if (!modal || modal.type !== 'finder' || !finder || finder.busy) return;
    const topic = normalizeQueryText(finder.answers.topic);
    if (!topic) return;

    finder.busy = true;
    finder.message = '';
    finder.requestId += 1;
    const requestId = finder.requestId;
    if (finder.controller) finder.controller.abort();
    const controller = new AbortController();
    finder.controller = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, FINDER_TIMEOUT_MS);

    renderFinder({ scrollToBottom: true });

    const chosenFormat =
      finder.answers.format === 'audio' ? 'audio' : finder.answers.format === 'print' ? 'print' : 'all';
    const budgetRaw = finder.answers.budget;
    let chosenBudget = null;
    if (budgetRaw !== 'all' && budgetRaw !== FINDER_CUSTOM) {
      const amount = Number(budgetRaw);
      if (Number.isSafeInteger(amount) && amount > 0 && amount <= MAX_PRICE_FILTER) chosenBudget = amount;
    }
    const chosenVolume = parseFinderVolumeAnswer(finder.answers.volume);
    const noVolume = { minPages: null, maxPages: null };

    const makeFilters = (format, budget, volume) => {
      const filters = emptyFilters();
      filters.format = format;
      if (budget !== null) filters.maxPrice = budget;
      if (volume && volume.minPages !== null && volume.minPages !== undefined) filters.minPages = volume.minPages;
      if (volume && volume.maxPages !== null && volume.maxPages !== undefined) filters.maxPages = volume.maxPages;
      return filters;
    };

    const rawLevels = [
      { format: chosenFormat, budget: chosenBudget, volume: chosenVolume },
      { format: chosenFormat, budget: chosenBudget, volume: noVolume },
      { format: chosenFormat, budget: null, volume: noVolume },
      { format: 'all', budget: null, volume: noVolume }
    ];
    const levels = [];
    const seenLevels = new Set();
    for (const level of rawLevels) {
      const filters = makeFilters(level.format, level.budget, level.volume);
      const marker = JSON.stringify(filters);
      if (seenLevels.has(marker)) continue;
      seenLevels.add(marker);
      levels.push(filters);
    }

    let matchedFilters = null;
    let matchedIndex = -1;
    try {
      for (let index = 0; index < levels.length; index += 1) {
        if (state.finder !== finder || requestId !== finder.requestId || state.modal !== modal) return;
        const params = new URLSearchParams();
        params.set('q', topic);
        params.set('page', '1');
        params.set('pageSize', String(PAGE_SIZE));
        appendFilterParams(params, levels[index]);
        try {
          const response = await fetch(`/api/search?${params.toString()}`, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
            credentials: 'same-origin'
          });
          let data = null;
          try {
            data = await response.json();
          } catch {
            data = null;
          }
          if (!response.ok || !data || !Array.isArray(data.books)) continue;
          const usable = data.books.some((raw) => normalizeClientBook(raw));
          if (usable) {
            matchedFilters = levels[index];
            matchedIndex = index;
            break;
          }
        } catch (error) {
          if (state.finder !== finder || state.modal !== modal) return;
          if (error && error.name === 'AbortError' && timedOut) break;
          if (error && error.name === 'AbortError') return;
          /* خطای شبکه برای این سطح؛ سطح بعدی آزمایش می‌شود */
        }
      }
    } finally {
      window.clearTimeout(timer);
      if (finder.controller === controller) finder.controller = null;
    }

    if (state.finder !== finder || finder.requestId !== requestId || state.modal !== modal) return;

    if (!matchedFilters) {
      finder.busy = false;
      finder.message = timedOut
        ? 'منابع کتاب دیر پاسخ دادند. لطفاً دوباره تلاش کنید یا گزینه‌های دیگری را امتحان کنید.'
        : 'با این انتخاب‌ها کتابی پیدا نکردم. می‌توانید گزینه‌های دیگری را امتحان کنید یا از «غافلگیرم کن» استفاده کنید.';
      renderFinder({ focusOption: true });
      setLiveMessage(finder.message);
      return;
    }

    const relaxed = matchedIndex > 0;
    const trigger = modal.trigger;
    finder.busy = false;
    closeModal({ restoreFocus: false });

    input.value = topic;
    syncClearButton();
    clearFiltersHint();
    setFilterInputs(matchedFilters);
    setFiltersOpen(false);
    state.filters = matchedFilters;

    await runSearch(topic, { page: 1, filters: matchedFilters });
    if (state.query !== topic || state.status !== 'success') {
      if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
      return;
    }
    scrollResultsIntoView();
    const message = relaxed
      ? 'با نزدیک‌ترین گزینه‌ها به انتخاب‌های شما کتاب پیدا شد.'
      : 'کتاب‌های مناسب انتخاب‌های شما پیدا شد.';
    showToast(message, { tone: 'success' });
    setLiveMessage(message);
  }

  /* ------------------------------------------------------------- رویدادها */

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // فیلترهای اعمال‌شده حفظ می‌شوند؛ تغییرهای اعمال‌نشدهٔ پنل نادیده گرفته می‌شوند.
    clearFiltersHint();
    setFilterInputs(state.filters);
    runSearch(input.value, { page: 1, filters: state.filters });
  });

  input.addEventListener('input', () => {
    syncClearButton();
    clearInputError();
  });

  clearButton.addEventListener('click', () => {
    input.value = '';
    syncClearButton();
    clearInputError();
    input.focus();
  });

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const topic = chip.dataset.topic || '';
      if (!SUGGESTED_TOPICS.includes(topic)) return;
      input.value = topic;
      syncClearButton();
      clearFiltersHint();
      const cleared = emptyFilters();
      setFilterInputs(cleared);
      setFiltersOpen(false);
      runSearch(topic, { page: 1, filters: cleared });
    });
  }

  if (filtersToggle && filtersForm) {
    filtersToggle.addEventListener('click', () => {
      setFiltersOpen(filtersToggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  if (filtersForm) {
    filtersForm.addEventListener('input', clearFiltersHint);
    filtersForm.addEventListener('change', clearFiltersHint);

    filtersForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = readFiltersFromInputs();
      if (result.error) {
        showFiltersHint(result.error, result.field);
        return;
      }

      const query = normalizeQueryText(input.value);
      const queryError = getQueryError(query);
      if (queryError) {
        showInputError(queryError);
        return;
      }

      clearFiltersHint();
      closeFiltersPanelAndFocus();
      runSearch(query, { page: 1, filters: result.filters });
    });
  }

  if (filtersReset) {
    filtersReset.addEventListener('click', () => {
      clearFiltersHint();
      const cleared = emptyFilters();
      setFilterInputs(cleared);
      const wasActive = activeFilterCount(state.filters) > 0;
      if (wasActive) {
        runSearch(state.lastQuery || state.query || input.value || DEFAULT_QUERY, {
          page: 1,
          filters: cleared
        });
      } else {
        state.filters = cleared;
        syncFiltersBadge();
        syncChips();
      }
    });
  }

  resultsBody.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!target || !resultsBody.contains(target)) return;

    const action = target.dataset.action;
    if (action === 'retry') {
      const attempt = state.lastAttempt || {
        query: state.lastQuery || state.query,
        page: 1,
        filters: state.filters,
        initial: false
      };
      runSearch(attempt.query || DEFAULT_QUERY, {
        initial: attempt.initial === true,
        page: attempt.page || 1,
        filters: attempt.filters || state.filters
      });
    } else if (action === 'suggest') {
      const topic = target.dataset.topic || '';
      if (!SUGGESTED_TOPICS.includes(topic) && !ALT_TOPICS.includes(topic)) return;
      input.value = topic;
      syncClearButton();
      clearFiltersHint();
      const cleared = emptyFilters();
      setFilterInputs(cleared);
      setFiltersOpen(false);
      runSearch(topic, { page: 1, filters: cleared });
    } else if (action === 'toggle-library') {
      const key = target.dataset.key || '';
      if (!key) return;
      const entry = getLibraryEntry(key);
      if (entry) {
        removeFromLibrary(key);
        afterLibraryMutation();
        showToast('از کتابخانهٔ من حذف شد.');
      } else {
        const book = findBookByKey(key);
        if (!book) return;
        addToLibrary(book, 'want');
        afterLibraryMutation();
        showToast('به کتابخانهٔ من اضافه شد.', { tone: 'success' });
      }
    } else if (action === 'toggle-compare') {
      const key = target.dataset.key || '';
      if (!key) return;
      const book = findBookByKey(key);
      if (!book) return;
      const result = toggleCompare(book);
      if (result.removed) showToast('از فهرست مقایسه حذف شد.');
      else if (result.added) showToast('به فهرست مقایسه اضافه شد.', { tone: 'success' });
    } else if (action === 'open-detail') {
      const key = target.dataset.key || '';
      if (!key) return;
      const book = findBookByKey(key);
      openBookDetail(book || null, { key, trigger: target });
    } else if (action === 'page') {
      const page = parsePageNumber(target.dataset.page);
      if (!page) return;
      if (page === state.page && state.status === 'success') return;
      const query = state.lastQuery || state.query || input.value || DEFAULT_QUERY;
      runSearch(query, { page, filters: state.filters, pagination: true });
      scrollResultsIntoView();
    } else if (action === 'remove-filter') {
      const keys = String(target.dataset.keys || '')
        .split(',')
        .filter(Boolean);
      if (keys.length === 0) return;
      const next = resetFilterKeys(state.filters, keys);
      setFilterInputs(next);
      clearFiltersHint();
      runSearch(state.lastQuery || state.query || input.value || DEFAULT_QUERY, {
        page: 1,
        filters: next
      });
    } else if (action === 'clear-filters') {
      const cleared = emptyFilters();
      setFilterInputs(cleared);
      clearFiltersHint();
      runSearch(state.lastQuery || state.query || input.value || DEFAULT_QUERY, {
        page: 1,
        filters: cleared
      });
    }
  });

  // کلیک معمولی روی کارت کتاب (لینکِ لایهٔ رویی) پنجرهٔ مشخصات را باز می‌کند؛
  // کلیک با Ctrl/Shift یا دکمهٔ میانی همچنان نشانی مستقیم را در زبانهٔ تازه باز می‌کند.
  resultsBody.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a.book-card__link') : null;
    if (!link || !resultsBody.contains(link)) return;
    const card = link.closest('.book-card');
    const key = card && card.dataset.bookKey;
    if (!key) return;
    event.preventDefault();
    const book = findBookByKey(key);
    openBookDetail(book || null, { key, trigger: link });
  });

  if (libraryOpenButton) {
    libraryOpenButton.addEventListener('click', () => openLibraryModal(libraryOpenButton));
  }
  if (finderOpenButton) {
    finderOpenButton.addEventListener('click', () => openFinder(finderOpenButton));
  }
  if (randomOpenButton) {
    randomOpenButton.addEventListener('click', () => openRandomBook({ trigger: randomOpenButton }));
  }
  if (compareOpenButton) {
    compareOpenButton.addEventListener('click', () => openCompareModal(compareOpenButton));
  }

  if (compareTrayRoot) {
    compareTrayRoot.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'tray-clear') {
        clearCompare();
      } else if (action === 'tray-compare') {
        if (target.disabled) return;
        openCompareModal(compareOpenButton || target);
      } else if (action === 'tray-open') {
        const key = target.dataset.key || '';
        if (!key) return;
        const book = findBookByKey(key);
        openBookDetail(book || null, { key, trigger: target });
      }
    });
  }

  modalRoot.addEventListener('click', (event) => {
    const node = event.target instanceof Element ? event.target : null;
    if (!node) return;

    if (node.hasAttribute('data-modal-backdrop') || node === modalRoot) {
      closeModal();
      return;
    }

    if (node.closest('[data-modal-close]')) {
      closeModal();
      return;
    }

    const target = node.closest('[data-action]');
    if (!target || !state.modal) return;
    const action = target.dataset.action;
    const modal = state.modal;

    if (action === 'open-detail') {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const key = target.dataset.key || '';
      if (!key) return;
      event.preventDefault();
      const book = findBookByKey(key);
      if (!book) return;
      openBookDetail(book, { trigger: target });
      return;
    }

    if (modal.type === 'detail') {
      const detail = state.detail;
      if (!detail) return;
      const book = detail.book || detail.fallbackBook;

      if (action === 'detail-retry') {
        detail.status = detail.book ? 'loading' : 'loading-empty';
        renderDetail(detail);
        loadDetailData(detail);
        if (detail.relatedStatus === 'error' || detail.relatedStatus === 'empty') {
          startRelatedLoading(detail);
        }
      } else if (action === 'detail-related-retry') {
        startRelatedLoading(detail);
      } else if (action === 'detail-library') {
        if (!book) return;
        if (getLibraryEntry(book.key)) {
          removeFromLibrary(book.key);
          afterLibraryMutation();
          showToast('از کتابخانهٔ من حذف شد.');
        } else {
          addToLibrary(book, 'want');
          afterLibraryMutation();
          showToast('به کتابخانهٔ من اضافه شد.', { tone: 'success' });
        }
      } else if (action === 'detail-remove-library') {
        if (!book) return;
        if (removeFromLibrary(book.key)) {
          afterLibraryMutation();
          showToast('از کتابخانهٔ من حذف شد.');
        }
      } else if (action === 'detail-status') {
        if (!book) return;
        const status = target.dataset.status || '';
        if (!Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, status)) return;
        if (!setLibraryStatus(book.key, status)) return;
        afterLibraryMutation();
        focusElementInModal(`[data-action="detail-status"][data-status="${status}"]`);
        showToast(`وضعیت مطالعه: ${LIBRARY_STATUSES[status]}`);
      } else if (action === 'detail-rate') {
        if (!book) return;
        const value = Number(target.dataset.value);
        if (!Number.isInteger(value) || value < 1 || value > 5) return;
        const saved = setUserRating(book.key, value);
        if (!saved) return;
        persistLibrary();
        syncHeaderLibrary();
        syncBookStates();
        syncDetailControls();
        focusElementInModal(`[data-action="detail-rate"][data-value="${value}"]`);
        showToast(
          saved.rating ? `امتیاز شما: ${formatRatingValue(saved.rating)} از ۵` : 'امتیاز شما حذف شد.'
        );
      } else if (action === 'detail-compare') {
        if (!book) return;
        const result = toggleCompare(book);
        if (result.removed) showToast('از فهرست مقایسه حذف شد.');
        else if (result.added) showToast('به فهرست مقایسه اضافه شد.', { tone: 'success' });
      } else if (action === 'random-again') {
        openRandomBook({ trigger: modal.trigger });
      }
      return;
    }

    if (modal.type === 'random') {
      if (action === 'random-retry') {
        openRandomBook({ trigger: modal.trigger });
      }
      return;
    }

    if (modal.type === 'compare') {
      if (action === 'compare-open-detail') {
        const key = target.dataset.key || '';
        const book = state.compare.find((item) => item.key === key);
        if (!book) return;
        openBookDetail(book, { trigger: target });
      } else if (action === 'compare-remove') {
        const key = target.dataset.key || '';
        if (!removeCompareBook(key)) return;
        if (state.compare.length === 0) {
          closeModal({ restoreFocus: false });
          showToast('کتاب‌ها از فهرست مقایسه حذف شدند.');
          return;
        }
        if (state.modal && state.modal.type === 'compare') {
          renderCompareModal();
          focusElementInModal('.modal__close');
        }
        showToast('کتاب از فهرست مقایسه حذف شد.');
      } else if (action === 'compare-clear') {
        clearCompare();
      }
      return;
    }

    if (modal.type === 'library') {
      if (action === 'library-filter') {
        const value = target.dataset.filter || 'all';
        state.libraryFilter =
          value === 'all' || Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, value)
            ? value
            : 'all';
        renderLibraryModal();
        focusElementInModal(`[data-action="library-filter"][data-filter="${state.libraryFilter}"]`);
      } else if (action === 'library-view') {
        const key = target.dataset.key || '';
        const book = findBookByKey(key);
        if (!book) return;
        openBookDetail(book, { trigger: target });
      } else if (action === 'library-compare') {
        const key = target.dataset.key || '';
        const book = findBookByKey(key);
        if (!book) return;
        const result = toggleCompare(book);
        if (result.removed) showToast('از فهرست مقایسه حذف شد.');
        else if (result.added) showToast('به فهرست مقایسه اضافه شد.', { tone: 'success' });
        applyCompareButtonState(target, key);
      } else if (action === 'library-remove') {
        const key = target.dataset.key || '';
        if (removeFromLibrary(key)) {
          afterLibraryMutation();
          showToast('از کتابخانهٔ من حذف شد.');
        }
      } else if (action === 'library-rate') {
        const key = target.dataset.key || '';
        const value = Number(target.dataset.value);
        if (!key || !Number.isInteger(value) || value < 1 || value > 5) return;
        const saved = setUserRating(key, value);
        if (!saved) return;
        persistLibrary();
        syncHeaderLibrary();
        syncBookStates();
        syncDetailControls();
        renderLibraryModal();
        ensureTasteSuggestions();
        focusElementInModal(
          `[data-action="library-rate"][data-key="${key}"][data-value="${value}"]`
        );
        showToast(
          saved.rating ? `امتیاز شما: ${formatRatingValue(saved.rating)} از ۵` : 'امتیاز شما حذف شد.'
        );
      } else if (action === 'taste-retry') {
        state.libraryTaste.key = null;
        state.libraryTaste.status = 'idle';
        ensureTasteSuggestions();
        focusElementInModal('.library-taste');
      }
      return;
    }

    if (modal.type === 'finder') {
      const finder = state.finder;
      if (!finder || finder.busy) return;
      if (action === 'finder-option') {
        const step = FINDER_STEPS[finder.step] || FINDER_STEPS[0];
        const value = target.dataset.value || '';
        if (!step.options.some((option) => option.value === value)) return;
        finder.message = '';
        if (value === FINDER_CUSTOM) {
          if (finder.answers[step.id] !== FINDER_CUSTOM) {
            const previous = finder.answers[step.id];
            const wasPreset = step.options.some(
              (option) => option.value === previous && option.value !== FINDER_CUSTOM
            );
            if (wasPreset || !previous) {
              if (step.id === 'budget') finder.custom.budget = '';
              if (step.id === 'volume') {
                finder.custom.pagesMin = '';
                finder.custom.pagesMax = '';
              }
            } else if (step.id === 'budget') {
              const amount = Number(previous);
              if (Number.isSafeInteger(amount) && amount > 0) finder.custom.budget = String(amount);
            } else if (step.id === 'volume' && typeof previous === 'string' && previous.startsWith('custom:')) {
              const parts = previous.split(':');
              finder.custom.pagesMin = Number(parts[1]) > 0 ? String(Number(parts[1])) : '';
              finder.custom.pagesMax = Number(parts[2]) > 0 ? String(Number(parts[2])) : '';
            }
          }
          finder.answers[step.id] = FINDER_CUSTOM;
          renderFinder({ focusCustom: true, scrollToBottom: true });
          return;
        }
        finder.answers[step.id] = value;
        if (finder.step < FINDER_STEPS.length - 1) {
          finder.step += 1;
          renderFinder({ focusOption: true, scrollToBottom: true });
        } else {
          finishFinder();
        }
      } else if (action === 'finder-back') {
        if (finder.step <= 0) return;
        finder.step -= 1;
        finder.message = '';
        const backStep = FINDER_STEPS[finder.step] || FINDER_STEPS[0];
        const useCustomFocus = backStep.id === 'topic' && Boolean(finder.custom.topic) && !FINDER_TOPICS.some((option) => option.value === finder.answers.topic);
        renderFinder({ focusCustom: useCustomFocus, focusOption: !useCustomFocus, scrollToBottom: true });
      } else if (action === 'finder-skip') {
        if (finder.step <= 0) return;
        for (let index = finder.step; index < FINDER_STEPS.length; index += 1) {
          const skipStep = FINDER_STEPS[index];
          const current = finder.answers[skipStep.id];
          if (current === undefined || current === null || current === '' || current === FINDER_CUSTOM) {
            finder.answers[skipStep.id] = 'all';
          }
        }
        finder.message = '';
        finishFinder();
      } else if (action === 'finder-surprise') {
        openRandomBook({ trigger: modal.trigger });
      }
    }
  });

  modalRoot.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    if (!target.hasAttribute('data-library-status')) return;
    const key = target.dataset.key || '';
    const status = target.value;
    if (!key || !Object.prototype.hasOwnProperty.call(LIBRARY_STATUSES, status)) return;
    if (!setLibraryStatus(key, status)) return;
    afterLibraryMutation();
    focusElementInModal(`select[data-library-status][data-key="${key}"]`);
    showToast(`وضعیت مطالعه: ${LIBRARY_STATUSES[status]}`);
  });

  modalRoot.addEventListener('submit', (event) => {
    const formNode = event.target;
    if (!(formNode instanceof Element)) return;
    const finderForm = formNode.closest('.finder-custom');
    if (finderForm) {
      event.preventDefault();
      submitFinderCustom(finderForm);
      return;
    }
    if (!formNode.closest('.library-profile__form')) return;
    event.preventDefault();
    const inputNode = formNode.querySelector('#library-name');
    const raw = inputNode instanceof HTMLInputElement ? inputNode.value : '';
    const name = cleanClientText(raw, MAX_PROFILE_NAME);
    state.profile = { name };
    persistProfile();
    if (inputNode instanceof HTMLInputElement) inputNode.value = name;
    const greeting = document.getElementById('library-greeting');
    if (greeting) {
      greeting.textContent = name ? `سلام، ${name}` : 'به کتابخانهٔ شخصی‌تان خوش آمدید';
    }
    showToast(name ? `نام «${name}» در همین مرورگر ذخیره شد.` : 'نام نمایشی پاک شد.', {
      tone: 'success'
    });
  });

  // اگر کاربر هنگام بارگذاری روی چیپ کلیک کند، درخواست قبلی لغو و درخواست تازه آغاز می‌شود.
  window.addEventListener('pagehide', () => {
    if (state.controller) state.controller.abort();
  });

  window.addEventListener('popstate', () => {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }

    const explicit = params.get('q') || '';
    const cleaned = explicit.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH);
    const hasExplicitQuery = Boolean(cleaned && /[\p{L}\p{N}]/u.test(cleaned));
    const query = hasExplicitQuery ? cleaned : DEFAULT_QUERY;
    const filters = parseFiltersFromURL(params);
    const page = parsePageNumber(params.get('page')) || 1;
    const bookRaw = params.get('book') || '';
    const bookKey = isValidDetailKey(bookRaw) ? bookRaw : null;
    const audio = params.get('audio') === '1' || params.get('audio') === 'true';

    const detailKey = state.modal && state.modal.type === 'detail' && state.detail ? state.detail.key : null;
    if (!bookKey && state.modal && state.modal.type === 'detail') {
      closeModal({ restoreFocus: false, updateUrl: false });
    } else if (bookKey && state.modal && state.modal.type === 'detail') {
      const changedKey = detailKey !== bookKey;
      const changedAudio = state.detail && state.detail.audio !== audio;
      if (changedKey || changedAudio) {
        const trigger = state.modal.trigger;
        openBookDetail(findBookByKey(bookKey), {
          key: bookKey,
          audio,
          query,
          trigger,
          randomOrigin: false
        });
      }
    } else if (bookKey && !state.modal) {
      openBookDetail(findBookByKey(bookKey), { key: bookKey, audio, query });
    }

    input.value = query;
    syncClearButton();
    clearFiltersHint();
    setFilterInputs(filters);
    setFiltersOpen(activeFilterCount(filters) > 0);

    const filtersChanged = JSON.stringify(filters) !== JSON.stringify(state.filters);
    if (
      query !== state.query ||
      page !== state.page ||
      filtersChanged ||
      state.status === 'error' ||
      (state.status === 'success' && state.books.length === 0)
    ) {
      runSearch(query, { initial: false, page, filters });
    }
  });

  /* ---------------------------------------------------------- شروع برنامه */

  function getInitialState() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      params = null;
    }

    const explicit = params ? params.get('q') || '' : '';
    const cleaned = explicit.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH);
    const hasExplicitQuery = Boolean(cleaned && /[\p{L}\p{N}]/u.test(cleaned));
    const query = hasExplicitQuery ? cleaned : DEFAULT_QUERY;
    const filters = parseFiltersFromURL(params);
    const page = parsePageNumber(params ? params.get('page') : null) || 1;
    const rawBook = params ? params.get('book') || '' : '';
    const bookKey = isValidDetailKey(rawBook) ? rawBook : null;
    const audio = params ? params.get('audio') === '1' || params.get('audio') === 'true' : false;
    const initial =
      !hasExplicitQuery && activeFilterCount(filters) === 0 && page === 1 && !bookKey;
    return { query, filters, page, initial, bookKey, audio };
  }

  /* ------------------------------------------- حفاظت از کد و حقوق اثر */

  function installGuards() {
    // هشدار حقوق اثر در کنسول توسعه‌دهندگان
    try {
      const mark = 'color:#8c6a2f;font-size:15px;font-weight:700;';
      const notice = 'color:#5b4a2f;font-size:12px;';
      const warn = 'color:#9a2e22;font-size:12px;font-weight:700;';
      console.log('%cKetabia | کتابیا', mark);
      console.log('%cحقوق این سایت برای شجاع محفوظ است. © 2026 Shoja — All rights reserved.', notice);
      console.log(
        '%cکدهای این سایت فشرده و محافظت‌شده‌اند. کپی‌برداری، بازنشر یا مهندسی معکوس بدون اجازهٔ کتبی ممنوع است.',
        warn
      );
    } catch {
      /* کنسول در دسترس نیست */
    }

    // غیرفعال‌کردن منوی راست‌کلیک (View Source / Inspect / Save Image…)
    document.addEventListener(
      'contextmenu',
      (event) => {
        event.preventDefault();
      },
      true
    );

    // بستن میان‌برهای مشاهدهٔ منبع، ذخیرهٔ صفحه و ابزار توسعه‌دهندگان
    window.addEventListener(
      'keydown',
      (event) => {
        const key = String(event.key || '').toLowerCase();
        const code = String(event.code || '');
        const mod = event.ctrlKey || event.metaKey;
        const isDevtoolsKey =
          event.key === 'F12' || code === 'F12' ||
          (mod && event.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k' || code === 'KeyI' || code === 'KeyJ' || code === 'KeyC' || code === 'KeyK'));
        const isSourceOrSaveKey =
          mod && !event.shiftKey && (key === 'u' || key === 's' || code === 'KeyU' || code === 'KeyS');
        if (isDevtoolsKey || isSourceOrSaveKey) {
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
        }
      },
      true
    );
  }

  function init() {
    installGuards();
    loadStoredState();
    syncHeaderLibrary();
    syncCompareUi();

    const start = getInitialState();
    input.value = start.query;
    syncClearButton();
    state.filters = start.filters;
    state.page = start.page;
    setFilterInputs(start.filters);
    syncFiltersBadge();
    if (activeFilterCount(start.filters) > 0) setFiltersOpen(true);
    runSearch(start.query, {
      initial: start.initial,
      page: start.page,
      filters: start.filters
    });
    if (start.bookKey) {
      openBookDetail(null, {
        key: start.bookKey,
        audio: start.audio,
        query: start.query
      });
    }
  }

  init();
})();
