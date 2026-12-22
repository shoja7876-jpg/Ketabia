'use strict';

/**
 * Ketabia | کتابیا — سرور محلی
 * حقوق این سایت برای شجاع محفوظ است. © 2026 Shoja — All rights reserved.
 *
 * جست‌وجوی موضوعی را میان سه کتاب‌فروشی ایرانی (طاقچه، فیدیبو، کتابراه) انجام
 * می‌دهد، برای هر کتاب مشخصات کامل (نویسنده، مترجم، ناشر، سال انتشار، دسته،
 * توضیح، جلد، قیمت و امتیاز) را از صفحهٔ همان کتاب می‌گیرد و در صورت نیاز
 * (قطع بودن سایت‌های ایرانی یا نبودِ نتیجه) به «کتابخانهٔ باز» تکیه می‌کند.
 */

const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(__dirname, 'public');

const MAX_QUERY_LENGTH = 100;
const RESULT_LIMIT = 8;
const MAX_PAGE_SIZE = 24;
const MAX_PAGE = 100;
const MAX_CANDIDATES = 60;
const FILTER_TEXT_MAX = 80;
const SEARCH_TIMEOUT_MS = 6000;
const DETAIL_TIMEOUT_MS = 4500;
const OPEN_LIBRARY_TIMEOUT_MS = 8000;
const OPEN_LIBRARY_LIMIT = 40;

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const DETAIL_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const SEARCH_CACHE_LIMIT = 80;
const DETAIL_CACHE_LIMIT = 500;
const BOOK_CACHE_TTL_MS = 10 * 60 * 1000;
const BOOK_CACHE_LIMIT = 80;

const RELATED_POOL_LIMIT = 24;
const RELATED_ENRICH_LIMIT = 12;
const RELATED_RESULT_LIMIT = 4;
const RELATED_MIN_SCORE = 3;

const RANDOM_SEED_ATTEMPTS = 6;
const RANDOM_EXCLUDE_LIMIT = 30;
const RANDOM_POOL_LIMIT = 30;
// موضوع‌هایی که پیش‌تر بررسی شده‌اند و هر کدام دست‌کم یک کتاب برمی‌گردانند.
const RANDOM_SEEDS = [
  'رمان ایرانی',
  'رمان خارجی',
  'داستان کوتاه',
  'شعر فارسی',
  'شعر نو',
  'ادبیات',
  'تاریخ ایران',
  'تاریخ جهان',
  'فلسفه',
  'عرفان',
  'روان‌شناسی',
  'توسعه فردی',
  'کودک و نوجوان',
  'علم',
  'هنر',
  'سفرنامه',
  'زندگینامه',
  'اقتصاد',
  'جامعه شناسی',
  'خاطرات',
  'سلامت',
  'آشپزی',
  'نجوم',
  'مولانا',
  'حافظ',
  'شاهنامه',
  'سبک زندگی',
  'کتاب صوتی',
  'تاریخ جهان',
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
  'سفرنامه',
  'داستان کودک',
  'شعر کودک',
  'علمی تخیلی',
  'زندگینامه',
  'خاطرات',
  'نمایشنامه',
  'مدیریت',
  'کارآفرینی',
  'بازاریابی',
  'سرمایه‌گذاری',
  'بورس',
  'پزشکی',
  'عکاسی',
  'سیاست',
  'حقوق',
  'مذهب',
  'اسطوره',
  'ورزش',
  'مراقبه',
  'تربیت کودک'
];

// واژه‌های پرتکرار که برای سنجش شباهت موضوعی و عنوان ارزش تشخیصی ندارند.
const RELATED_STOPWORDS = new Set([
  'و', 'در', 'به', 'از', 'که', 'این', 'آن', 'با', 'برای', 'تا', 'بر', 'را', 'یک',
  'های', 'ها', 'ای', 'است', 'بود', 'شد', 'شده', 'می', 'نمی', 'هم', 'یا', 'نیز',
  'اما', 'اگر', 'چه', 'هر', 'بی', 'ترین', 'کتاب', 'کتاب‌های', 'کتابها', 'نشر',
  'انتشارات', 'تهران', 'چاپ', 'ویرایش', 'جلد', 'اول', 'دوم', 'سوم', 'چهارم',
  'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم', 'سال', 'ماه', 'روز', 'او', 'ما',
  'شما', 'آنها', 'خود', 'دیگر', 'بیش', 'کم', 'جدید', 'متن', 'کامل', 'خلاصه',
  'درباره', 'مجموعه', 'اثر', 'نوشته', 'ترجمه', 'تالیف', 'تألیف', 'گردآوری',
  'زیر', 'نظر', 'مقدمه', 'مترجم', 'ویراستار', 'ویراسته', 'گزیده'
]);

const MAX_TITLE_LENGTH = 180;
const MAX_AUTHOR_LENGTH = 90;
const MAX_PUBLISHER_LENGTH = 80;
const MAX_CATEGORY_LENGTH = 90;
const MAX_DESCRIPTION_LENGTH = 300;
const MAX_AMOUNT = 1e12;
const MIN_FILTER_YEAR = 1200;
const MAX_FILTER_YEAR = 1500;

const UNKNOWN_AUTHOR = 'نویسندهٔ ناشناس';

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const OPEN_LIBRARY_USER_AGENT = 'Ketabia/2.0 (local Persian book search app)';

const SOURCE_LABELS = {
  taaghche: 'طاقچه',
  fidibo: 'فیدیبو',
  ketabrah: 'کتاب‌راه',
  openlibrary: 'کتابخانهٔ باز'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Copyright': 'Ketabia - Copyright Shoja. All rights reserved.',
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' data: https://covers.openlibrary.org https://archive.org https://*.archive.org https://img.taaghche.com https://cdn.fidibo.com https://img.ketabrah.com",
    "style-src 'self'",
    "script-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ')
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

/* ---------------------------------------------------------------- helpers */

function pickEncoding(req) {
  const header = String((req?.headers?.['accept-encoding']) || '');
  if (/\bbr\b/i.test(header)) return 'br';
  if (/\bgzip\b/i.test(header)) return 'gzip';
  return null;
}

function compressBuffer(buffer, encoding) {
  if (encoding === 'br') {
    return zlib.brotliCompressSync(buffer, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 }
    });
  }
  return zlib.gzipSync(buffer, { level: 6 });
}

function sendJson(res, status, payload) {
  const req = res.req;
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  let body = raw;
  let encoding = null;

  if (raw.length >= 1024) {
    const wanted = pickEncoding(req);
    if (wanted) {
      try {
        const compressed = compressBuffer(raw, wanted);
        if (compressed.length < raw.length) {
          body = compressed;
          encoding = wanted;
        }
      } catch {
        body = raw;
      }
    }
  }

  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': body.length
  };
  if (req) headers['Vary'] = 'Accept-Encoding';
  if (encoding) headers['Content-Encoding'] = encoding;

  res.writeHead(status, headers);
  res.end(body);
}

/**
 * Removes control characters and bidi overrides, collapses whitespace.
 * ZWNJ (\u200C) is intentionally preserved because Persian needs it.
 */
function stripUnsafeCharacters(value) {
  return String(value)
    .replace(/[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  const clean = stripUnsafeCharacters(value);
  if (!maxLength || clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

function cleanAuthor(value) {
  let text = cleanText(value, MAX_AUTHOR_LENGTH);
  if (/[\u0600-\u06FF]/.test(text)) {
    text = text
      .replace(/\s*[,،]\s*/g, '، ')
      .replace(/(?:،\s*){2,}/g, '، ')
      .replace(/،\s*$/, '');
  }
  return text;
}

function sanitizeQuery(raw) {
  if (typeof raw !== 'string') return '';
  return stripUnsafeCharacters(raw);
}

function toAsciiDigits(value) {
  return String(value == null ? '' : value)
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

function toPositiveInt(value, max) {
  let number = null;
  if (typeof value === 'number') {
    number = Number.isFinite(value) ? Math.trunc(value) : null;
  } else if (typeof value === 'string') {
    const match = toAsciiDigits(value).match(/\d+/);
    number = match ? Number(match[0]) : null;
  }
  if (number === null || !Number.isFinite(number)) return null;
  return number > 0 && number <= max ? number : null;
}

/** یکسان‌سازی متن فارسی برای مقایسهٔ فیلترها (نیم‌فاصله، ی/ک عربی و اعراب). */
function normalizeForMatch(value) {
  return stripUnsafeCharacters(value)
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/\u200c/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function textContainsFilter(haystack, needle) {
  const normalizedNeedle = normalizeForMatch(needle);
  if (!normalizedNeedle) return true;
  return normalizeForMatch(haystack).includes(normalizedNeedle);
}

function parseFilterInt(params, name, max) {
  const raw = params.get(name);
  if (raw === null) return { value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const normalized = toAsciiDigits(trimmed).replace(/[٬,\s]/g, '');
  if (!/^\d{1,15}$/.test(normalized)) return { error: true };
  const value = Number(normalized);
  if (!Number.isSafeInteger(value) || value < 0 || value > max) return { error: true };
  return { value };
}

function parseFilterRating(params, name) {
  const raw = params.get(name);
  if (raw === null) return { value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const normalized = toAsciiDigits(trimmed).replace(/[٫,]/g, '.');
  if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(normalized)) return { error: true };
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > 5) return { error: true };
  return { value: Math.round(value * 10) / 10 };
}

function parseFilterYear(params, name) {
  const raw = params.get(name);
  if (raw === null) return { value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const normalized = toAsciiDigits(trimmed);
  if (!/^\d{4}$/.test(normalized)) return { error: true };
  const value = Number(normalized);
  if (!Number.isSafeInteger(value) || value < MIN_FILTER_YEAR || value > MAX_FILTER_YEAR) return { error: true };
  return { value };
}

function parsePageParam(params, name, fallback, max) {
  const raw = params.get(name);
  if (raw === null || !raw.trim()) return { value: fallback };
  const normalized = toAsciiDigits(raw.trim());
  if (!/^\d{1,6}$/.test(normalized)) return { error: true };
  const value = Number(normalized);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) return { error: true };
  return { value };
}

/** گزینه‌های صفحه‌بندی و فیلترها را از query string می‌خواند و اعتبارسنجی می‌کند. */
function parseSearchOptions(params) {
  const page = parsePageParam(params, 'page', 1, MAX_PAGE);
  if (page.error) return { error: `شمارهٔ صفحه باید بین ۱ و ${MAX_PAGE} باشد.` };

  const pageSize = parsePageParam(params, 'pageSize', RESULT_LIMIT, MAX_PAGE_SIZE);
  if (pageSize.error) return { error: `تعداد نتایج در هر صفحه باید بین ۱ و ${MAX_PAGE_SIZE} باشد.` };

  const minPrice = parseFilterInt(params, 'minPrice', MAX_AMOUNT);
  const maxPrice = parseFilterInt(params, 'maxPrice', MAX_AMOUNT);
  if (minPrice.error || maxPrice.error) return { error: 'بازهٔ قیمت باید عددی غیرمنفی و معتبر باشد.' };
  if (minPrice.value !== null && maxPrice.value !== null && minPrice.value > maxPrice.value) {
    return { error: 'حداقل قیمت نباید بیشتر از حداکثر قیمت باشد.' };
  }

  const minPages = parseFilterInt(params, 'minPages', 100000);
  const maxPages = parseFilterInt(params, 'maxPages', 100000);
  if (minPages.error || maxPages.error) return { error: 'بازهٔ تعداد صفحه باید عددی غیرمنفی و معتبر باشد.' };
  if (minPages.value !== null && maxPages.value !== null && minPages.value > maxPages.value) {
    return { error: 'حداقل تعداد صفحه نباید بیشتر از حداکثر آن باشد.' };
  }

  const minYear = parseFilterYear(params, 'minYear');
  const maxYear = parseFilterYear(params, 'maxYear');
  if (minYear.error || maxYear.error) {
    return { error: 'سال انتشار باید عددی چهاررقمی بین ۱۲۰۰ تا ۱۵۰۰ (خورشیدی) باشد.' };
  }
  if (minYear.value !== null && maxYear.value !== null && minYear.value > maxYear.value) {
    return { error: 'حداقل سال انتشار نباید بیشتر از حداکثر آن باشد.' };
  }

  const minRating = parseFilterRating(params, 'minRating');
  if (minRating.error) return { error: 'حداقل امتیاز باید عددی بین ۰ و ۵ باشد.' };

  const formatRaw = (params.get('format') || '').trim();
  let format = null;
  if (formatRaw && formatRaw !== 'all') {
    if (formatRaw === 'print' || formatRaw === 'audio') format = formatRaw;
    else return { error: 'نوع کتاب باید «همه»، «چاپی» یا «صوتی» باشد.' };
  }

  return {
    page: page.value,
    pageSize: pageSize.value,
    filters: {
      author: cleanText(params.get('author') || '', FILTER_TEXT_MAX),
      publisher: cleanText(params.get('publisher') || '', FILTER_TEXT_MAX),
      category: cleanText(params.get('category') || '', FILTER_TEXT_MAX),
      minPrice: minPrice.value,
      maxPrice: maxPrice.value,
      minPages: minPages.value,
      maxPages: maxPages.value,
      minYear: minYear.value,
      maxYear: maxYear.value,
      format,
      minRating: minRating.value
    }
  };
}

/** سال انتشار کتاب را برای فیلترِ خورشیدی یکدست می‌کند (میلادی ≈ خورشیدی + ۶۲۱). */
function bookYearShamsi(book) {
  if (!book || typeof book !== 'object') return null;
  if (typeof book.year !== 'number' || !Number.isFinite(book.year)) return null;
  if (book.yearCalendar === 'shamsi') return book.year;
  if (book.yearCalendar === 'miladi') return book.year - 621;
  return null;
}

function bookMatchesFilters(book, filters) {
  if (!filters) return true;
  if (filters.author && !textContainsFilter(book.author, filters.author)) return false;
  if (filters.publisher && !textContainsFilter(book.publisher, filters.publisher)) return false;
  if (filters.category && !textContainsFilter(book.category, filters.category)) return false;
  if (filters.format === 'audio' && !book.audio) return false;
  if (filters.format === 'print' && book.audio) return false;

  if (filters.minPrice !== null && filters.minPrice !== undefined) {
    if (book.price === null || book.price < filters.minPrice) return false;
  }
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    if (book.price === null || book.price > filters.maxPrice) return false;
  }
  if (filters.minPages !== null && filters.minPages !== undefined) {
    if (book.pages === null || book.pages < filters.minPages) return false;
  }
  if (filters.maxPages !== null && filters.maxPages !== undefined) {
    if (book.pages === null || book.pages > filters.maxPages) return false;
  }
  if (filters.minYear !== null && filters.minYear !== undefined) {
    const year = bookYearShamsi(book);
    if (year === null || year < filters.minYear) return false;
  }
  if (filters.maxYear !== null && filters.maxYear !== undefined) {
    const year = bookYearShamsi(book);
    if (year === null || year > filters.maxYear) return false;
  }
  if (filters.minRating !== null && filters.minRating !== undefined) {
    if (book.rating === null || book.rating < filters.minRating) return false;
  }
  return true;
}

function parseFirstNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const match = toAsciiDigits(value == null ? '' : value).replace(/٫/g, '.').match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const number = Number(match[0]);
  return Number.isFinite(number) ? number : null;
}

/** قیمت‌ها به تومان و به‌صورت عدد صحیح نگه داشته می‌شوند. */
function parseToman(value) {
  if (typeof value === 'number') return toPositiveInt(value, MAX_AMOUNT);
  const match = toAsciiDigits(value == null ? '' : value).match(/\d[\d,٬\s]*/);
  if (!match) return null;
  const digits = match[0].replace(/[^\d]/g, '');
  const number = Number(digits);
  return Number.isInteger(number) && number > 0 && number <= MAX_AMOUNT ? number : null;
}

function parseRating(value) {
  const number = parseFirstNumber(value);
  if (number === null || number <= 0 || number > 5) return null;
  return Math.round(number * 10) / 10;
}

/** سال خورشیدی را از رشته‌هایی مثل «۱۳۹۸»، «1397/02/25» یا «اردیبهشت ۱۳۹۸» بیرون می‌کشد. */
function parseJalaliYear(value) {
  const match = toAsciiDigits(value == null ? '' : value).match(/(1[2-4]\d{2})/);
  return match ? Number(match[1]) : null;
}

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  zwnj: '\u200C',
  zwj: '\u200D',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  middot: '·',
  copy: '©',
  times: '×'
};

function decodeHtmlEntities(value) {
  return String(value == null ? '' : value).replace(
    /&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z][a-zA-Z0-9]{1,15});/g,
    (match, body) => {
      if (body[0] === '#') {
        const isHex = body[1] === 'x' || body[1] === 'X';
        const code = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
        if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return '';
        if (code >= 0xd800 && code <= 0xdfff) return '';
        try {
          return String.fromCodePoint(code);
        } catch {
          return '';
        }
      }
      const named = NAMED_ENTITIES[body.toLowerCase()];
      return named === undefined ? match : named;
    }
  );
}

/** تگ‌های HTML را حذف و موجودیت‌ها را به متن ساده تبدیل می‌کند. */
function stripHtml(value) {
  return decodeHtmlEntities(String(value == null ? '' : value).replace(/<[^>]*>/g, ' '));
}

function hashText(value) {
  let hash = 2166136261;
  const text = String(value || '');
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 10);
}

/**
 * کلید مقایسهٔ عنوان برای حذف نسخه‌های تکراری؛ پیشوندهایی مثل «کتاب»
 * یا «کتاب صوتی» و نشانه‌گذاری نادیده گرفته می‌شوند.
 */
function titleKey(title) {
  const tokens = String(title || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064A\u0649]/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u200C\u200E\u200F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:کتاب(?:‌های|های| صوتی)?)[\s:：\-–—]+/u, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(' ');
  return tokens;
}

function isValidWorkKey(key) {
  return typeof key === 'string' && /^\/works\/[A-Za-z0-9]+$/.test(key);
}

/* --------------------------------------------------- نشانی جلد و پیوندها */

/**
 * فقط نشانی‌های تصویریِ از پیش شناخته‌شدهٔ هر منبع پذیرفته می‌شوند تا هرگز
 * نشانی دلخواهی از داده‌های بیرونی در صفحه بارگذاری نشود.
 */
function sanitizeCoverUrl(source, raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value || value.length > 320) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

  const host = url.hostname.toLowerCase();
  const pathname = url.pathname;

  if (source === 'taaghche') {
    if (host !== 'img.taaghche.com' || url.search || url.hash) return null;
    return /^\/(?:frontCover|audioCover|cover)\/\d{1,12}\.(?:jpe?g|png|webp)$/i.test(pathname) ? url.href : null;
  }

  if (source === 'fidibo') {
    if (host !== 'cdn.fidibo.com' || url.search || url.hash) return null;
    const safePath = /^\/[A-Za-z0-9/_-]{4,200}\.(?:jpe?g|png|webp)$/i.test(pathname);
    return safePath && !pathname.includes('..') && !pathname.includes('//') ? url.href : null;
  }

  if (source === 'ketabrah') {
    if (host !== 'img.ketabrah.com' || url.search || url.hash) return null;
    return /^\/img\/s\/\d{1,20}\.(?:jpe?g|png|webp)$/i.test(pathname) ? url.href : null;
  }

  if (source === 'openlibrary') {
    if (host !== 'covers.openlibrary.org' || url.hash) return null;
    return /^\/b\/id\/\d{1,12}-[SML]\.jpg$/.test(pathname) && (!url.search || url.search === '?default=false')
      ? url.href
      : null;
  }

  return null;
}

function buildWorkUrl(source, idPart, title, audio) {
  if (source === 'openlibrary') {
    return isValidWorkKey(idPart)
      ? `https://openlibrary.org${idPart}`
      : `https://openlibrary.org/search?q=${encodeURIComponent(title)}`;
  }
  if (source === 'taaghche') return `https://taaghche.com/book/${idPart}`;
  if (source === 'fidibo') return `https://fidibo.com/book/${idPart}`;
  if (source === 'ketabrah') return `https://ketabrah.com/${audio ? 'audiobook' : 'book'}/${idPart}`;
  return null;
}

/* -------------------------------------------------------------- fetch helper */

class SourceError extends Error {
  constructor(source, code, message) {
    super(message || code);
    this.name = 'SourceError';
    this.source = source;
    this.code = code;
  }
}

async function fetchUpstream(source, url, options = {}) {
  const { headers = {}, timeoutMs = SEARCH_TIMEOUT_MS, as = 'text' } = options;

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.8',
        ...headers
      },
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new SourceError(
      source,
      timedOut ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
      `${source} request failed: ${error?.message || error?.name || 'unknown error'}`
    );
  }

  if (!response.ok) {
    try {
      await response.arrayBuffer();
    } catch {
      /* بدنهٔ پاسخ اهمیت ندارد */
    }
    throw new SourceError(source, 'UPSTREAM_STATUS', `${source} responded with ${response.status}`);
  }

  let text;
  try {
    text = await response.text();
  } catch (error) {
    const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new SourceError(source, timedOut ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_READ', `${source} response interrupted`);
  }

  if (as === 'json') {
    try {
      return JSON.parse(text);
    } catch {
      throw new SourceError(source, 'UPSTREAM_INVALID', `${source} returned invalid JSON`);
    }
  }
  return text;
}

/* -------------------------------------------------------- کش کردن نتایج */

const searchCache = new Map();
const detailCache = new Map();
const bookCache = new Map();

function cacheGet(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expires <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function cacheSet(cache, key, value, ttlMs, limit) {
  if (cache.has(key)) cache.delete(key);
  const now = Date.now();
  if (cache.size >= limit) {
    for (const [entryKey, entry] of cache) {
      if (entry.expires <= now) cache.delete(entryKey);
    }
  }
  while (cache.size >= limit) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  cache.set(key, { value, expires: now + ttlMs });
}

/* --------------------------------------------------- توابع مشترک منابع */

function personName(person) {
  if (typeof person === 'string') return cleanAuthor(person);
  if (!person || typeof person !== 'object') return '';
  const full = cleanAuthor(person.full_name || person.name || '');
  if (full) return full;
  const first = cleanText(person.firstName || person.first_name || '', 30);
  const last = cleanText(person.lastName || person.last_name || '', 40);
  return cleanAuthor([first, last].filter(Boolean).join(' '));
}

function joinNames(people, max = 2) {
  const names = [];
  for (const person of Array.isArray(people) ? people : []) {
    const name = personName(person);
    if (name && !names.includes(name)) names.push(name);
    if (names.length >= max) break;
  }
  return names.join('، ');
}

function pickCategory(values, max = 2) {
  const result = [];
  for (const value of values) {
    const name = cleanText(typeof value === 'string' ? value : '', 60);
    if (name && !result.includes(name)) result.push(name);
    if (result.length >= max) break;
  }
  return result.join('، ');
}

/* --------------------------------------------------------------- طاقچه */

const TAAGHCHE_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  Origin: 'https://taaghche.com',
  Referer: 'https://taaghche.com/'
};

async function searchTaaghche(query) {
  const url = `https://get.taaghche.com/v3/search/filters?term=${encodeURIComponent(query)}&offset=0`;
  const data = await fetchUpstream('taaghche', url, {
    headers: TAAGHCHE_HEADERS,
    timeoutMs: SEARCH_TIMEOUT_MS,
    as: 'json'
  });

  const items = Array.isArray(data?.tabItems?.items) ? data.tabItems.items : [];
  const books = [];
  const seen = new Set();

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const id = toPositiveInt(item.id, MAX_AMOUNT);
    if (!id || seen.has(id)) continue;

    const title = cleanText(item.title, MAX_TITLE_LENGTH);
    if (!title) continue;

    const people = Array.isArray(item.authors) ? item.authors : [];
    const audio =
      (Array.isArray(item.types) && item.types.some((type) => type && Number(type.id) === 3)) ||
      /audioCover|audioBook/i.test(`${item.coverUri || ''} ${item.refId || ''}`);

    seen.add(id);
    books.push({
      id: String(id),
      source: 'taaghche',
      title,
      author: joinNames(people.filter((person) => person && person.type === 1)),
      translator: joinNames(people.filter((person) => person && person.type === 2)),
      narrator: joinNames(people.filter((person) => person && person.type === 4)),
      publisher: cleanText(item.publisher, MAX_PUBLISHER_LENGTH),
      year: null,
      yearCalendar: null,
      category: '',
      description: '',
      coverUrl: sanitizeCoverUrl('taaghche', item.coverUri),
      workUrl: `https://taaghche.com/book/${id}`,
      audio,
      pages: null,
      price: toPositiveInt(item.price, MAX_AMOUNT),
      rating: parseRating(item.rating)
    });
    if (books.length >= 40) break;
  }

  return books;
}

async function detailTaaghche(base) {
  const data = await fetchUpstream('taaghche', `https://get.taaghche.com/v2/book/${base.id}`, {
    headers: TAAGHCHE_HEADERS,
    timeoutMs: DETAIL_TIMEOUT_MS,
    as: 'json'
  });

  const book = data && typeof data === 'object' ? data.book : null;
  if (!book || typeof book !== 'object') return null;

  const people = Array.isArray(book.authors) ? book.authors : [];
  const categories = Array.isArray(book.categories)
    ? book.categories.map((category) => (category && typeof category.title === 'string' ? category.title : ''))
    : [];
  const year = parseJalaliYear(book.publishDate) || parseJalaliYear(book.persianShortDate);
  const audio =
    (Array.isArray(book.types) && book.types.some((type) => type && Number(type.id) === 3)) ||
    /audioCover/i.test(String(book.coverUri || ''));

  return {
    title: cleanText(book.title, MAX_TITLE_LENGTH),
    author: joinNames(people.filter((person) => person && person.type === 1)),
    translator: joinNames(people.filter((person) => person && person.type === 2)),
    narrator: joinNames(people.filter((person) => person && person.type === 4)),
    publisher: cleanText(book.publisher, MAX_PUBLISHER_LENGTH),
    year,
    yearCalendar: year ? 'shamsi' : null,
    category: pickCategory(categories, 2),
    description: cleanText(stripHtml(book.description), MAX_DESCRIPTION_LENGTH),
    coverUrl: sanitizeCoverUrl('taaghche', book.coverUri),
    audio,
    pages: toPositiveInt(book.numberOfPages, 100000),
    price: toPositiveInt(book.price, MAX_AMOUNT),
    rating: parseRating(book.rating)
  };
}

/* --------------------------------------------------------------- فیدیبو */

const FIDIBO_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  Origin: 'https://fidibo.com',
  Referer: 'https://fidibo.com/'
};

async function searchFidibo(query) {
  const url = `https://api.fidibo.com/flex/search/result?query=${encodeURIComponent(query)}`;
  const data = await fetchUpstream('fidibo', url, {
    headers: FIDIBO_HEADERS,
    timeoutMs: SEARCH_TIMEOUT_MS,
    as: 'json'
  });

  const components = Array.isArray(data?.data?.result) ? data.data.result : [];
  const books = [];
  const seen = new Set();

  for (const component of components) {
    if (!component || typeof component !== 'object') continue;
    if (component.component !== 'SEARCH_EXACT_MATCH' && component.component !== 'HL_BOOKS_FULL') continue;
    const items = Array.isArray(component.items) ? component.items : [];

    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      if (!item.action || item.action.type !== 'book') continue;
      if (item.content_type !== 'ebook' && item.content_type !== 'audiobook') continue;

      const id = toPositiveInt(item.id, MAX_AMOUNT);
      if (!id || seen.has(id)) continue;

      const title = cleanText(item.title, MAX_TITLE_LENGTH);
      if (!title) continue;

      const exact = component.component === 'SEARCH_EXACT_MATCH';
      const publisher =
        Array.isArray(item.publishers) && item.publishers[0]
          ? item.publishers[0].name
          : item.footerText;

      seen.add(id);
      books.push({
        id: String(id),
        source: 'fidibo',
        title,
        // در نتایج HL، «subtitle» نام نویسنده است؛ در تطابق دقیق از authors استفاده می‌شود.
        author: exact ? joinNames(item.authors) : cleanText(item.subtitle, MAX_AUTHOR_LENGTH),
        translator: exact ? joinNames(item.translators) : '',
        narrator: '',
        publisher: cleanText(publisher, MAX_PUBLISHER_LENGTH),
        year: null,
        yearCalendar: null,
        category: '',
        description: '',
        coverUrl: sanitizeCoverUrl('fidibo', item.cover && item.cover.image),
        workUrl: `https://fidibo.com/book/${id}`,
        audio: item.content_type === 'audiobook',
        pages: null,
        price: toPositiveInt(item.price, MAX_AMOUNT),
        rating: parseRating(item.rate && item.rate.score)
      });
      if (books.length >= 40) break;
    }
  }

  return books;
}

async function detailFidibo(base) {
  const data = await fetchUpstream('fidibo', `https://api.fidibo.com/flex/book/item/${base.id}`, {
    headers: FIDIBO_HEADERS,
    timeoutMs: DETAIL_TIMEOUT_MS,
    as: 'json'
  });

  const book = Array.isArray(data?.data?.result) ? data.data.result[0] : null;
  if (!book || typeof book !== 'object') return null;

  const breadcrumb = Array.isArray(book.breadcrumb) ? book.breadcrumb : [];
  const levels = breadcrumb
    .map((entry) => (entry && typeof entry.name === 'string' ? entry.name : ''))
    .filter(Boolean);
  const meaningful = levels.filter((name) => !/^کتاب\s+(الکترونیکی|صوتی|متنی|چاپی)$/.test(name));
  const categories = (meaningful.length > 0 ? meaningful : levels).slice(-2);

  const year = parseJalaliYear(book.publish_date);
  const narrators = [].concat(book.narrator || [], book.narrators || []);

  return {
    title: cleanText(book.title, MAX_TITLE_LENGTH),
    author: joinNames(book.authors),
    translator: joinNames(book.translators),
    narrator: joinNames(narrators),
    publisher: joinNames(book.publishers, 2),
    year,
    yearCalendar: year ? 'shamsi' : null,
    category: pickCategory(categories, 2),
    description: cleanText(stripHtml(book.description || book.summary || ''), MAX_DESCRIPTION_LENGTH),
    coverUrl: sanitizeCoverUrl('fidibo', book.cover && book.cover.image),
    audio: book.content_type === 'audiobook',
    pages: toPositiveInt(book.pages_count, 100000),
    price: toPositiveInt(book.price, MAX_AMOUNT),
    rating: parseRating(book.rate && book.rate.score)
  };
}

/* --------------------------------------------------------------- کتاب‌راه */

const KETABRAH_HEADERS = {
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.8'
};

function parseKetabrahSearch(html) {
  const chunks = String(html || '').split('<div class="book-card">').slice(1, 120);
  const books = [];
  const seen = new Set();

  for (const chunk of chunks) {
    const block = chunk.split('<div class="book-card-more">')[0].slice(0, 16000);
    const link = block.match(/href="\/(book|audiobook)\/(\d{1,12})(?:-[^"]*)?"/);
    if (!link) continue;

    const audio = link[1] === 'audiobook';
    const id = link[2];
    if (seen.has(id)) continue;

    const titleMatch = block.match(/<div class="book-card-title">[\s\S]{0,160}?<h3>([\s\S]*?)<\/h3>/);
    const title = cleanText(stripHtml(titleMatch ? titleMatch[1] : ''), MAX_TITLE_LENGTH);
    if (!title) continue;

    const imageMatch = block.match(/<img[^>]+src="([^"]+)"/i);
    const coverUrl = sanitizeCoverUrl('ketabrah', imageMatch ? decodeHtmlEntities(imageMatch[1]) : '');

    const authors = [];
    const translators = [];
    const narrators = [];
    const categories = [];
    let publisher = '';

    for (const anchor of block.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const href = decodeHtmlEntities(anchor[1]);
      const inner = anchor[2];

      if (href.startsWith('/author/')) {
        const name = cleanAuthor(stripHtml(inner));
        if (!name) continue;
        if (/#BookListNarrator/.test(inner)) {
          if (!narrators.includes(name) && narrators.length < 2) narrators.push(name);
        } else if (/#BookListTranslator/.test(inner)) {
          if (!translators.includes(name) && translators.length < 2) translators.push(name);
        } else if (/#BookListAuthor/.test(inner)) {
          if (!authors.includes(name) && authors.length < 2) authors.push(name);
        }
      } else if (href.startsWith('/publisher/')) {
        const name = cleanText(stripHtml(inner), MAX_PUBLISHER_LENGTH);
        if (name && !publisher) publisher = name;
      } else if (href.startsWith('/books/')) {
        const name = cleanText(stripHtml(inner), 60);
        if (name && !categories.includes(name) && categories.length < 3) categories.push(name);
      }
    }

    const ratingMatch = block.match(/aria-label="میانگین امتیاز:\s*([^"]+)"/);
    const priceMatch = block.match(/<span class="main-price">([\s\S]{0,60}?)<\/span>/);
    const descriptionMatch = block.match(/<div class="book-card-description">\s*<p>([\s\S]{0,1500}?)<\/p>/);

    seen.add(id);
    books.push({
      id,
      source: 'ketabrah',
      title,
      author: authors.join('، '),
      translator: translators.join('، '),
      narrator: narrators.join('، '),
      publisher,
      year: null,
      yearCalendar: null,
      category: pickCategory(categories, 2),
      description: descriptionMatch ? cleanText(stripHtml(descriptionMatch[1]), MAX_DESCRIPTION_LENGTH) : '',
      coverUrl,
      workUrl: `https://ketabrah.com/${audio ? 'audiobook' : 'book'}/${id}`,
      audio,
      pages: null,
      price: priceMatch ? parseToman(priceMatch[1]) : null,
      rating: ratingMatch ? parseRating(ratingMatch[1]) : null
    });
    if (books.length >= 40) break;
  }

  return books;
}

async function searchKetabrah(query) {
  const html = await fetchUpstream('ketabrah', `https://ketabrah.com/search?q=${encodeURIComponent(query)}`, {
    headers: KETABRAH_HEADERS,
    timeoutMs: SEARCH_TIMEOUT_MS
  });
  return parseKetabrahSearch(html);
}

function ketabrahProduct(html) {
  for (const script of String(html || '').matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = script[1];
    if (!raw || raw.length > 200000) continue;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    const entries = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.['@graph']) ? parsed['@graph'] : [parsed];
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const types = Array.isArray(entry['@type']) ? entry['@type'] : [entry['@type']];
      if (!types.includes('Product') && !types.includes('Book')) continue;
      if (typeof entry.description === 'string' && entry.description.trim()) return entry;
    }
    // اگر اولین محصول توضیح نداشت، همان را برگردان تا نام و تصویر از دست نرود.
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const types = Array.isArray(entry['@type']) ? entry['@type'] : [entry['@type']];
      if (types.includes('Product') || types.includes('Book')) return entry;
    }
  }
  return null;
}

function ketabrahDescription(html) {
  const product = ketabrahProduct(html);
  return product && typeof product.description === 'string'
    ? cleanText(stripHtml(product.description), MAX_DESCRIPTION_LENGTH)
    : '';
}

function firstImageUrl(image) {
  if (typeof image === 'string') return image;
  if (Array.isArray(image)) {
    for (const item of image) {
      const found = firstImageUrl(item);
      if (found) return found;
    }
    return '';
  }
  if (image && typeof image === 'object') return firstImageUrl(image.url || image.contentUrl || image['@id'] || '');
  return '';
}

async function detailKetabrah(base) {
  const html = await fetchUpstream(
    'ketabrah',
    `https://ketabrah.com/${base.audio ? 'audiobook' : 'book'}/${base.id}`,
    { headers: KETABRAH_HEADERS, timeoutMs: DETAIL_TIMEOUT_MS }
  );

  const result = {};
  const product = ketabrahProduct(html);

  if (product) {
    if (typeof product.name === 'string') {
      const name = cleanText(stripHtml(product.name), MAX_TITLE_LENGTH);
      if (name) result.title = name;
    }
    const image = firstImageUrl(product.image);
    const cover = sanitizeCoverUrl('ketabrah', image);
    if (cover) result.coverUrl = cover;
    if (typeof product.description === 'string') {
      const description = cleanText(stripHtml(product.description), MAX_DESCRIPTION_LENGTH);
      if (description) result.description = description;
    }
    const pages = toPositiveInt(product.numberOfPages, 100000);
    if (pages) result.pages = pages;
    if (typeof product.publisher === 'string') {
      const publisher = cleanText(product.publisher, MAX_PUBLISHER_LENGTH);
      if (publisher) result.publisher = publisher;
    }

    const offers = Array.isArray(product.offers) ? product.offers : [product.offers];
    for (const offer of offers) {
      if (!offer || typeof offer !== 'object') continue;
      const price = parseToman(offer.price ?? offer.lowPrice ?? offer.priceSpecification?.price);
      if (price) {
        result.price = price;
        break;
      }
    }

    const ratingValue = parseRating(product.aggregateRating && product.aggregateRating.ratingValue);
    if (ratingValue) result.rating = ratingValue;
  }

  for (const row of html.matchAll(
    /<tr[^>]*>\s*<td[^>]*>([\s\S]{0,200}?)<\/td>\s*<td[^>]*>([\s\S]{0,900}?)<\/td>\s*<\/tr>/g
  )) {
    const label = cleanText(stripHtml(row[1]), 40);
    const valueHtml = row[2];
    const value = cleanText(stripHtml(valueHtml), 140);
    if (!label || !value) continue;

    if (/سال انتشار|سال نشر|تاریخ انتشار/.test(label)) {
      const year = parseJalaliYear(value);
      if (year) {
        result.year = year;
        result.yearCalendar = 'shamsi';
      }
    } else if (/تعداد صفحات|تعداد صفحه/.test(label)) {
      const pages = toPositiveInt(value, 100000);
      if (pages) result.pages = pages;
    } else if (/^ناشر/.test(label)) {
      result.publisher = cleanText(value, MAX_PUBLISHER_LENGTH);
    } else if (/^نویسنده/.test(label)) {
      result.author = cleanAuthor(value);
    } else if (/^مترجم/.test(label)) {
      result.translator = cleanAuthor(value);
    } else if (/^گوینده/.test(label)) {
      result.narrator = cleanAuthor(value);
    } else if (/^دسته/.test(label)) {
      const names = [...valueHtml.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)]
        .map((anchor) => cleanText(stripHtml(anchor[1]), 50))
        .filter(Boolean);
      result.category = pickCategory(names.length > 0 ? names : [value], 2);
    }
  }

  if (!result.title) {
    const heading = html.match(/<h1[^>]*>([\s\S]{0,400}?)<\/h1>/i);
    const title = heading ? cleanText(stripHtml(heading[1]), MAX_TITLE_LENGTH) : '';
    if (title) result.title = title;
  }

  if (!result.coverUrl) {
    const ogImage = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const cover = ogImage ? sanitizeCoverUrl('ketabrah', decodeHtmlEntities(ogImage[1])) : null;
    if (cover) result.coverUrl = cover;
  }

  if (!result.price) {
    const priceMatch = html.match(/<span class="main-price">([\s\S]{0,80}?)<\/span>/);
    const price = priceMatch ? parseToman(priceMatch[1]) : null;
    if (price) result.price = price;
  }

  if (!result.description) {
    const description = ketabrahDescription(html);
    if (description) result.description = description;
  }

  return result;
}

/* --------------------------------------------------- کتابخانهٔ باز (پشتیبان) */

async function searchOpenLibrary(query) {
  const endpoint = new URL('https://openlibrary.org/search.json');
  endpoint.searchParams.set('q', query);
  endpoint.searchParams.set('limit', String(OPEN_LIBRARY_LIMIT));
  endpoint.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i,edition_count,language');

  const data = await fetchUpstream('openlibrary', endpoint.href, {
    headers: { Accept: 'application/json', 'User-Agent': OPEN_LIBRARY_USER_AGENT },
    timeoutMs: OPEN_LIBRARY_TIMEOUT_MS,
    as: 'json'
  });

  const docs = Array.isArray(data?.docs) ? data.docs : [];
  const { picked, total } = selectOpenLibraryBooks(docs);
  return { books: picked, total };
}

function normalizeOpenLibraryDoc(doc) {
  if (!doc || typeof doc !== 'object') return null;

  const title = cleanText(doc.title, MAX_TITLE_LENGTH);
  if (!title) return null;

  const rawAuthors = Array.isArray(doc.author_name) ? doc.author_name : [];
  const authors = [];
  for (const author of rawAuthors) {
    const clean = cleanAuthor(author);
    if (clean && !authors.includes(clean)) authors.push(clean);
    if (authors.length === 2) break;
  }

  const yearNumber = Number(doc.first_publish_year);
  const year = Number.isInteger(yearNumber) && yearNumber >= 1000 && yearNumber <= 2100 ? yearNumber : null;

  const coverNumber = Number(doc.cover_i);
  const coverId = Number.isInteger(coverNumber) && coverNumber > 0 && coverNumber < 1e12 ? coverNumber : null;
  const coverUrl = coverId !== null ? sanitizeCoverUrl('openlibrary', `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`) : null;

  const key = isValidWorkKey(doc.key) ? doc.key : null;
  const id = key ? key : coverId !== null ? `openlibrary:cover-${coverId}` : `openlibrary:t-${hashText(titleKey(title) || title)}`;

  const languages = Array.isArray(doc.language)
    ? doc.language.filter((item) => typeof item === 'string').map((item) => item.toLowerCase())
    : [];

  const hasPersianScript = (value) => /[\u0600-\u06FF]/.test(value);
  const score =
    (languages.includes('per') || languages.includes('fa') || languages.includes('pes') ? 5 : 0) +
    (hasPersianScript(title) ? 0.9 : 0) +
    (authors.length > 0 ? 1.5 : 0) +
    (authors.some(hasPersianScript) ? 0.4 : 0) +
    (year !== null ? 1 : 0) +
    (coverId !== null ? 0.75 : 0);

  const book = {
    id,
    key,
    source: 'openlibrary',
    title,
    author: authors.join('، '),
    translator: '',
    narrator: '',
    publisher: '',
    year,
    yearCalendar: year ? 'miladi' : null,
    category: '',
    description: '',
    coverUrl,
    workUrl: key ? `https://openlibrary.org${key}` : `https://openlibrary.org/search?q=${encodeURIComponent(title)}`,
    audio: false,
    pages: null,
    price: null,
    rating: null
  };

  return { book, score, titleKey: titleKey(title) };
}

/** کتاب‌های فارسی‌زبان را جلو می‌اندازد و از تکرار عنوان‌های مشابه جلوگیری می‌کند. */
function selectOpenLibraryBooks(docs) {
  const entries = [];
  for (const doc of docs) {
    const entry = normalizeOpenLibraryDoc(doc);
    if (entry) entries.push(entry);
  }

  entries.sort((a, b) => b.score - a.score);

  const picked = [];
  const pickedIds = new Set();
  const pickedTitles = new Set();
  const titleCounts = new Map();
  const MAX_PER_TITLE_GROUP = 2;

  const accept = (entry) => {
    if (pickedIds.has(entry.book.id) || pickedTitles.has(entry.book.title)) return false;
    pickedIds.add(entry.book.id);
    pickedTitles.add(entry.book.title);
    picked.push(entry.book);
    const key = entry.titleKey || entry.book.title;
    titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
    return true;
  };

  for (const entry of entries) {
    if (picked.length >= RESULT_LIMIT) break;
    const key = entry.titleKey || entry.book.title;
    if ((titleCounts.get(key) || 0) >= MAX_PER_TITLE_GROUP) continue;
    accept(entry);
  }

  if (picked.length < RESULT_LIMIT) {
    for (const entry of entries) {
      if (picked.length >= RESULT_LIMIT) break;
      accept(entry);
    }
  }

  return { picked, total: entries.length };
}

/**
 * جزئیات یک اثر از کتابخانهٔ باز (نویسندگان، موضوع‌ها، توضیح، جلد، سال و صفحات).
 * فقط وقتی به کار می‌رود که جست‌وجوی ایرانی نتیجه‌ای نداشته باشد یا کاربر کتابی از
 * کتابخانهٔ باز را باز کند. خطای هر نویسنده نادیده گرفته می‌شود.
 */
async function detailOpenlibraryWork(workKey) {
  if (!isValidWorkKey(workKey)) return null;

  const data = await fetchUpstream('openlibrary', `https://openlibrary.org${workKey}.json`, {
    headers: { Accept: 'application/json', 'User-Agent': OPEN_LIBRARY_USER_AGENT },
    timeoutMs: OPEN_LIBRARY_TIMEOUT_MS,
    as: 'json'
  });
  if (!data || typeof data !== 'object') return null;

  const title = cleanText(data.title, MAX_TITLE_LENGTH);
  if (!title) return null;

  const authorKeys = (Array.isArray(data.authors) ? data.authors : [])
    .map((entry) => {
      if (entry && typeof entry === 'object') {
        if (entry.author && typeof entry.author === 'object') return entry.author.key;
        return entry.key;
      }
      return null;
    })
    .filter((key) => typeof key === 'string' && /^\/authors\/[A-Za-z0-9]+$/.test(key))
    .slice(0, 2);

  const authorNames = await Promise.all(
    authorKeys.map(async (authorKey) => {
      try {
        const author = await fetchUpstream('openlibrary', `https://openlibrary.org${authorKey}.json`, {
          headers: { Accept: 'application/json', 'User-Agent': OPEN_LIBRARY_USER_AGENT },
          timeoutMs: Math.min(DETAIL_TIMEOUT_MS, OPEN_LIBRARY_TIMEOUT_MS),
          as: 'json'
        });
        return cleanAuthor(author?.personal_name || author?.name || '');
      } catch {
        return '';
      }
    })
  );
  const author = authorNames.filter(Boolean).join('، ');

  const publishers = (Array.isArray(data.publishers) ? data.publishers : [])
    .map((name) => cleanText(name, MAX_PUBLISHER_LENGTH))
    .filter(Boolean);
  const publisher = publishers.slice(0, 2).join('، ');

  let year = null;
  const rawYear = Number(data.first_publish_year);
  if (Number.isInteger(rawYear) && rawYear >= 1000 && rawYear <= 2100) {
    year = rawYear;
  } else {
    const parsedYear = Math.trunc(parseFirstNumber(data.first_publish_date) || 0);
    if (parsedYear >= 1000 && parsedYear <= 2100) year = parsedYear;
  }

  const categories = (Array.isArray(data.subjects) ? data.subjects : [])
    .filter((subject) => typeof subject === 'string')
    .map((subject) => subject.trim())
    .filter((subject) => subject && !/^[\x00-\x7F]+$/.test(subject) || /[\u0600-\u06FF]/.test(subject));
  let category = pickCategory(categories, 2);
  if (!category) category = pickCategory(Array.isArray(data.subjects) ? data.subjects : [], 2);

  const descriptionSource =
    typeof data.description === 'string'
      ? data.description
      : data.description && typeof data.description.value === 'string'
        ? data.description.value
        : '';
  const description = cleanText(stripHtml(descriptionSource), MAX_DESCRIPTION_LENGTH);

  const coverId = (Array.isArray(data.covers) ? data.covers : []).find(
    (value) => Number.isInteger(value) && value > 0 && value < 1e12
  );
  const coverUrl = coverId
    ? sanitizeCoverUrl('openlibrary', `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`)
    : null;

  return {
    title,
    author,
    publisher,
    year,
    yearCalendar: year ? 'miladi' : null,
    category,
    description,
    coverUrl,
    pages: toPositiveInt(data.number_of_pages, 100000)
  };
}

/* ------------------------------------------------------- تجمیع و تکمیل */

const SOURCES = [
  { name: 'taaghche', search: searchTaaghche, detail: detailTaaghche },
  { name: 'fidibo', search: searchFidibo, detail: detailFidibo },
  { name: 'ketabrah', search: searchKetabrah, detail: detailKetabrah }
];
const SOURCE_MAP = new Map(SOURCES.map((source) => [source.name, source]));
const IRANIAN_SOURCE_NAMES = SOURCES.map((source) => source.name);

async function runIranianSearches(query) {
  const settled = await Promise.allSettled(
    SOURCES.map(async (source) => {
      const cacheKey = `source:${source.name}:${query}`;
      const cached = cacheGet(searchCache, cacheKey);
      if (cached) return cached;
      const books = await source.search(query);
      cacheSet(searchCache, cacheKey, books, SEARCH_CACHE_TTL_MS, SEARCH_CACHE_LIMIT);
      return books;
    })
  );

  const lists = [];
  let anySucceeded = false;

  settled.forEach((outcome, index) => {
    const source = SOURCES[index];
    if (outcome.status === 'fulfilled' && Array.isArray(outcome.value)) {
      lists[index] = outcome.value;
      anySucceeded = true;
    } else {
      lists[index] = null;
      const error = outcome.status === 'rejected' ? outcome.reason : null;
      console.error(
        `[search] ${source.name} failed:`,
        error?.code || error?.name || 'UNKNOWN',
        error?.message || ''
      );
    }
  });

  return { lists, anySucceeded };
}

/**
 * از هر منبع به‌نوبت کتاب برمی‌دارد تا نتیجه ترکیبی از هر سه سایت باشد و
 * عنوان‌های تکراری (مثلاً «شاهنامه فردوسی» در هر سه سایت) کنار گذاشته شوند.
 * فهرست کاملِ نامزدها (تا سقف مشخص) برگردانده می‌شود تا صفحه‌بندی و فیلتر
 * بتوانند روی کل نتایج کار کنند.
 */
function mergeIranianCandidates(lists, limit) {
  const picked = [];
  const seenKeys = new Set();
  const seenTitles = new Set();
  const maxLength = lists.reduce((max, list) => Math.max(max, list ? list.length : 0), 0);

  outer: for (let index = 0; index < maxLength; index += 1) {
    for (let sourceIndex = 0; sourceIndex < lists.length; sourceIndex += 1) {
      if (picked.length >= limit) break outer;
      const list = lists[sourceIndex];
      if (!list || index >= list.length) continue;
      const candidate = list[index];
      if (!candidate) continue;

      const key = `${candidate.source}:${candidate.id}`;
      const tKey = titleKey(candidate.title);
      const titleMarker = tKey || candidate.title;
      if (seenKeys.has(key) || seenTitles.has(titleMarker)) continue;

      seenKeys.add(key);
      seenTitles.add(titleMarker);
      picked.push(candidate);
    }
  }

  return picked;
}

function mergeDetail(base, detail) {
  if (!detail || typeof detail !== 'object') return base;
  const merged = { ...base };
  for (const field of [
    'title',
    'author',
    'translator',
    'narrator',
    'publisher',
    'category',
    'description',
    'coverUrl'
  ]) {
    if (typeof detail[field] === 'string' && detail[field].trim()) merged[field] = detail[field];
  }
  for (const field of ['year', 'pages', 'price', 'rating']) {
    if (detail[field] !== null && detail[field] !== undefined) merged[field] = detail[field];
  }
  if (detail.year && detail.yearCalendar) merged.yearCalendar = detail.yearCalendar;
  if (detail.audio === true) merged.audio = true;
  return merged;
}

async function enrichIranianBooks(books) {
  return Promise.all(
    books.map(async (base) => {
      const source = SOURCE_MAP.get(base.source);
      if (!source) return base;
      const cacheKey = `${base.source}:${base.id}`;
      let detail = cacheGet(detailCache, cacheKey);
      if (!detail) {
        try {
          detail = await source.detail(base);
          if (detail && typeof detail === 'object') {
            cacheSet(detailCache, cacheKey, detail, DETAIL_CACHE_TTL_MS, DETAIL_CACHE_LIMIT);
          } else {
            detail = null;
          }
        } catch (error) {
          console.error(
            `[detail] ${base.source}:${base.id} failed:`,
            error?.code || error?.name || 'UNKNOWN',
            error?.message || ''
          );
          detail = null;
        }
      }
      return mergeDetail(base, detail);
    })
  );
}

/**
 * نامزدها را دسته‌دسته جزئیات‌گیری می‌کند و تا پر شدن صفحهٔ درخواستی ادامه
 * می‌دهد. جزئیات هر کتاب کش می‌شود تا صفحه‌های بعدی و تغییر فیلترها سریع باشند.
 */
async function scanIranianCandidates(candidates, filters, page, pageSize) {
  const needed = page * pageSize;
  const matched = [];
  let scanned = 0;

  while (scanned < candidates.length && matched.length < needed) {
    const batch = candidates.slice(scanned, scanned + RESULT_LIMIT);
    scanned += batch.length;
    const enriched = await enrichIranianBooks(batch);

    for (const raw of enriched) {
      const book = finalizeBook(raw);
      if (!book || !bookMatchesFilters(book, filters)) continue;
      matched.push(book);
      if (matched.length >= needed) break;
    }
  }

  const exact = scanned >= candidates.length;
  const start = (page - 1) * pageSize;
  return {
    books: matched.slice(start, start + pageSize),
    total: exact ? matched.length : null,
    totalExact: exact,
    hasMore: exact ? matched.length > start + pageSize : true,
    page,
    pageSize,
    scanned,
    pool: candidates.length
  };
}

/** آخرین مرحلهٔ پاک‌سازی: شکل نهایی و امن کتاب برای فرستادن به مرورگر. */
function finalizeBook(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const source = typeof raw.source === 'string' && Object.prototype.hasOwnProperty.call(SOURCE_LABELS, raw.source) ? raw.source : null;
  if (!source) return null;

  const title = cleanText(raw.title, MAX_TITLE_LENGTH);
  if (!title) return null;

  let idPart = null;
  if (source === 'openlibrary') {
    if (isValidWorkKey(raw.key)) {
      idPart = raw.key;
    } else if (typeof raw.id === 'string' && /^openlibrary:(?:cover-\d{1,12}|t-[a-z0-9]{1,16})$/.test(raw.id)) {
      idPart = raw.id.slice('openlibrary:'.length);
    } else {
      idPart = `t-${hashText(titleKey(title) || title)}`;
    }
  } else {
    idPart = String(toPositiveInt(raw.id, MAX_AMOUNT) || '');
  }
  if (!idPart) return null;

  const audio = raw.audio === true;

  let year = null;
  let yearCalendar = null;
  const rawYear = toPositiveInt(raw.year, 9999);
  if (rawYear) {
    const defaultCalendar = source === 'openlibrary' ? 'miladi' : 'shamsi';
    const calendar =
      raw.yearCalendar === 'shamsi' || raw.yearCalendar === 'miladi' ? raw.yearCalendar : defaultCalendar;
    if (calendar === 'shamsi' && rawYear >= 1200 && rawYear <= 1500) {
      year = rawYear;
      yearCalendar = 'shamsi';
    } else if (calendar === 'miladi' && rawYear >= 1000 && rawYear <= 2100) {
      year = rawYear;
      yearCalendar = 'miladi';
    }
  }

  const workUrl = buildWorkUrl(source, idPart, title, audio);
  if (!workUrl) return null;

  const key = source === 'openlibrary' ? (isValidWorkKey(raw.key) ? raw.key : `openlibrary:${idPart}`) : `${source}:${idPart}`;

  return {
    key,
    title,
    author: cleanAuthor(raw.author) || UNKNOWN_AUTHOR,
    translator: cleanAuthor(raw.translator || ''),
    narrator: cleanAuthor(raw.narrator || ''),
    publisher: cleanText(raw.publisher || '', MAX_PUBLISHER_LENGTH),
    year,
    yearCalendar,
    category: cleanText(raw.category || '', MAX_CATEGORY_LENGTH),
    description: cleanText(raw.description || '', MAX_DESCRIPTION_LENGTH),
    coverUrl: sanitizeCoverUrl(source, raw.coverUrl),
    workUrl,
    source,
    sourceLabel: SOURCE_LABELS[source],
    audio,
    pages: toPositiveInt(raw.pages, 100000),
    price: toPositiveInt(raw.price, MAX_AMOUNT),
    rating: parseRating(raw.rating)
  };
}

async function searchBooks(query, options = {}) {
  const page = options.page || 1;
  const pageSize = options.pageSize || RESULT_LIMIT;
  const filters = options.filters || {};
  const pageCacheKey = `page:${JSON.stringify({ query, page, pageSize, filters })}`;
  const cachedPage = cacheGet(searchCache, pageCacheKey);
  if (cachedPage) return cachedPage;

  const { lists, anySucceeded } = await runIranianSearches(query);
  const candidates = mergeIranianCandidates(lists, MAX_CANDIDATES);

  if (candidates.length === 0) {
    // وقتی سایت‌های ایرانی نتیجه‌ای ندارند یا در دسترس نیستند، کتابخانهٔ باز جایگزین می‌شود.
    try {
      const fallback = await searchOpenLibrary(query);
      const allBooks = fallback.books
        .map(finalizeBook)
        .filter(Boolean)
        .filter((book) => bookMatchesFilters(book, filters));
      const start = (page - 1) * pageSize;
      const pageBooks = allBooks.slice(start, start + pageSize);
      const result = {
        books: pageBooks,
        total: allBooks.length,
        totalExact: true,
        hasMore: start + pageSize < allBooks.length,
        page,
        pageSize,
        scanned: allBooks.length,
        pool: allBooks.length,
        sources: pageBooks.length > 0 ? ['openlibrary'] : []
      };
      if (pageBooks.length > 0 || anySucceeded) {
        cacheSet(searchCache, pageCacheKey, result, SEARCH_CACHE_TTL_MS, SEARCH_CACHE_LIMIT);
      }
      return result;
    } catch (error) {
      if (!anySucceeded) throw error;
      console.error(
        '[search] open library fallback failed:',
        error?.code || error?.name || 'UNKNOWN',
        error?.message || ''
      );
      return {
        books: [],
        total: 0,
        totalExact: true,
        hasMore: false,
        page,
        pageSize,
        scanned: 0,
        pool: 0,
        sources: []
      };
    }
  }

  const scan = await scanIranianCandidates(candidates, filters, page, pageSize);
  const result = {
    ...scan,
    sources: IRANIAN_SOURCE_NAMES.filter((name) => scan.books.some((book) => book.source === name))
  };
  cacheSet(searchCache, pageCacheKey, result, SEARCH_CACHE_TTL_MS, SEARCH_CACHE_LIMIT);
  return result;
}

/* ------------------------------------------- مشخصات، مشابه‌ها و تصادفی */

function parseAudioParam(value) {
  return value === '1' || value === 'true';
}

/**
 * کلید کتاب را می‌پذیرد:
 *   taaghche:123 / fidibo:456 / ketabrah:789
 *   /works/OL123W  (کتابخانهٔ باز)
 *   openlibrary:cover-123 / openlibrary:t-abc (فقط برای تشخیص کلیدهای قدیمی؛ جزئیات آنلاین ندارند)
 */
function parseBookKey(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value || value.length > 90) return null;

  const iranian = value.match(/^(taaghche|fidibo|ketabrah):(\d{1,12})$/);
  if (iranian) {
    return { key: value, source: iranian[1], id: iranian[2], fetchable: true };
  }
  if (isValidWorkKey(value)) {
    return { key: value, source: 'openlibrary', id: value, fetchable: true };
  }
  if (/^openlibrary:(?:cover-\d{1,12}|t-[a-z0-9]{1,16})$/.test(value)) {
    return { key: value, source: 'openlibrary', id: value, fetchable: false };
  }
  return null;
}

/**
 * مشخصات کامل یک کتاب را از منبع اصلی می‌گیرد و کش می‌کند.
 * برای کتاب‌های ایرانی از همان مسیر جست‌وجو (detailCache + mergeDetail + finalizeBook)
 * استفاده می‌شود تا ساختار پاسخ یکسان بماند.
 */
async function loadBookForDetail(parsed, audio) {
  if (!parsed || !parsed.fetchable) return null;

  const cacheKey = `book:${parsed.key}:${audio ? 'a' : 't'}`;
  const cached = cacheGet(bookCache, cacheKey);
  if (cached) return cached;

  let book = null;

  if (parsed.source === 'openlibrary') {
    const raw = await detailOpenlibraryWork(parsed.key);
    if (raw) {
      book = finalizeBook({ ...raw, source: 'openlibrary', key: parsed.key, id: parsed.key });
    }
  } else {
    const source = SOURCE_MAP.get(parsed.source);
    if (!source) return null;

    const base = { id: parsed.id, source: parsed.source, audio: audio === true, title: '' };
    const sourceKey = `${parsed.source}:${parsed.id}`;
    let detail = cacheGet(detailCache, sourceKey);
    if (!detail) {
      const loaded = await source.detail(base);
      if (loaded && typeof loaded === 'object' && Object.keys(loaded).length > 0) {
        detail = loaded;
        cacheSet(detailCache, sourceKey, detail, DETAIL_CACHE_TTL_MS, DETAIL_CACHE_LIMIT);
      } else {
        detail = null;
      }
    }

    if (detail) {
      const merged = mergeDetail(base, detail);
      merged.id = parsed.id;
      merged.source = parsed.source;
      merged.audio = merged.audio === true || base.audio === true;
      book = finalizeBook(merged);
    }
  }

  if (!book) return null;

  cacheSet(bookCache, cacheKey, book, BOOK_CACHE_TTL_MS, BOOK_CACHE_LIMIT);
  return book;
}

/* ------------------------------------------- شباهت، پیشنهاد جایگزین و تصادفی */

function firstCategorySegment(category) {
  const segment = String(category || '').split(/[،,|/؛;]+/)[0] || '';
  return cleanText(segment, 50);
}

function shuffleArray(list) {
  const copy = Array.isArray(list) ? list.slice() : [];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function textTokens(value, max = 8) {
  const tokens = normalizeForMatch(value)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !RELATED_STOPWORDS.has(token));
  return [...new Set(tokens)].slice(0, max);
}

function overlapCount(first, second) {
  if (!first.length || !second.length) return 0;
  const lookup = new Set(second);
  let count = 0;
  for (const token of first) {
    if (lookup.has(token)) count += 1;
  }
  return count;
}

function bookTraits(book) {
  return {
    author: textTokens(book.author, 8),
    title: textTokens(book.title, 8),
    category: textTokens(book.category, 8),
    publisher: textTokens(book.publisher, 4)
  };
}

function similarityScore(baseTraits, candidate) {
  const traits = bookTraits(candidate);
  const author = overlapCount(baseTraits.author, traits.author);
  const category = overlapCount(baseTraits.category, traits.category);
  const title = overlapCount(baseTraits.title, traits.title);
  const publisher = overlapCount(baseTraits.publisher, traits.publisher);
  return {
    score: author * 6 + category * 3 + title * 2 + publisher,
    author,
    category,
    title,
    publisher
  };
}

function rawCandidateScore(baseTraits, raw) {
  return (
    overlapCount(baseTraits.author, textTokens(raw.author, 8)) * 5 +
    overlapCount(baseTraits.title, textTokens(raw.title, 8)) * 3 +
    overlapCount(baseTraits.category, textTokens(raw.category, 8)) * 2 +
    overlapCount(baseTraits.publisher, textTokens(raw.publisher, 4))
  );
}

function rawCandidateKey(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.source !== 'string' || !Object.prototype.hasOwnProperty.call(SOURCE_LABELS, raw.source)) return null;
  const id = String(raw.id || '').match(/^\d{1,12}$/);
  return id ? `${raw.source}:${id[0]}` : null;
}

function compareRelated(a, b) {
  return (
    (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
    (b.category ? 1 : 0) - (a.category ? 1 : 0) ||
    a.title.localeCompare(b.title, 'fa')
  );
}

/**
 * کتاب‌های مشابه (بر پایهٔ هم‌نویسندگی، هم‌موضوعی، هم‌عنوانی یا ناشر مشترک) و
 * پیشنهادهای جایگزین (کتاب‌هایی از همان حال‌وهوا با نویسنده و عنوانی متفاوت) را
 * از میان نتایج جست‌وجوی موضوع فعلی و دستهٔ اصلی کتاب پیدا می‌کند.
 */
async function findRelatedBooks(book, contextQuery) {
  const empty = { similar: [], alternatives: [] };
  if (!book) return empty;

  const baseKey = book.key;
  const baseTitle = titleKey(book.title) || normalizeForMatch(book.title);
  const traits = bookTraits(book);

  const seeds = [];
  const addSeed = (raw) => {
    const seed = sanitizeQuery(raw || '');
    if (!seed || seed.length > MAX_QUERY_LENGTH || !/[\p{L}\p{N}]/u.test(seed)) return;
    const marker = normalizeForMatch(seed);
    if (seeds.some((existing) => normalizeForMatch(existing) === marker)) return;
    seeds.push(seed);
  };
  addSeed(contextQuery);
  addSeed(firstCategorySegment(book.category));
  if (seeds.length === 0) {
    // برای کتاب‌های بدون دسته (مثلاً کتابخانهٔ باز) از واژه‌های اصلی عنوان کمک می‌گیریم.
    addSeed(textTokens(book.title, 3).join(' '));
  }

  if (seeds.length === 0) return empty;

  const settled = await Promise.allSettled(seeds.slice(0, 2).map((seed) => runIranianSearches(seed)));
  const lists = [];
  for (const outcome of settled) {
    if (outcome.status !== 'fulfilled' || !outcome.value) continue;
    for (const list of outcome.value.lists) lists.push(list);
  }
  if (lists.length === 0) return empty;

  const rawCandidates = mergeIranianCandidates(lists, RELATED_POOL_LIMIT);
  const seenRawKeys = new Set([baseKey]);
  const seenRawTitles = new Set([baseTitle]);
  const pool = [];

  for (const raw of rawCandidates) {
    const key = rawCandidateKey(raw);
    if (!key || seenRawKeys.has(key)) continue;
    const rawTitle = titleKey(raw.title) || normalizeForMatch(raw.title);
    if (!rawTitle || seenRawTitles.has(rawTitle)) continue;
    seenRawKeys.add(key);
    seenRawTitles.add(rawTitle);
    pool.push({ raw, preScore: rawCandidateScore(traits, raw) });
  }

  if (pool.length === 0) return empty;

  pool.sort((a, b) => b.preScore - a.preScore);
  const shortlist = pool.slice(0, RELATED_ENRICH_LIMIT).map((entry) => entry.raw);
  const enriched = await enrichIranianBooks(shortlist);

  const scored = [];
  const seenScoredKeys = new Set([baseKey]);
  const seenScoredTitles = new Set([baseTitle]);
  for (const raw of enriched) {
    const candidate = finalizeBook(raw);
    if (!candidate || seenScoredKeys.has(candidate.key)) continue;
    const candidateTitle = titleKey(candidate.title) || normalizeForMatch(candidate.title);
    if (!candidateTitle || seenScoredTitles.has(candidateTitle)) continue;
    seenScoredKeys.add(candidate.key);
    seenScoredTitles.add(candidateTitle);
    scored.push({ book: candidate, ...similarityScore(traits, candidate) });
  }

  const similar = scored
    .filter((entry) => entry.score >= RELATED_MIN_SCORE)
    .sort((a, b) => b.score - a.score || compareRelated(a.book, b.book))
    .slice(0, RELATED_RESULT_LIMIT)
    .map((entry) => entry.book);

  const similarKeys = new Set(similar.map((item) => item.key));
  // جایگزین‌ها: کتاب‌هایی از همان موضوع/حال‌وهوا که نویسنده‌شان با کتاب فعلی یکی نیست
  // و در فهرست «مشابه‌ها» هم نیامده‌اند.
  const alternatives = scored
    .filter((entry) => !similarKeys.has(entry.book.key) && entry.author === 0)
    .sort((a, b) => b.category - a.category || b.score - a.score || compareRelated(a.book, b.book))
    .slice(0, RELATED_RESULT_LIMIT)
    .map((entry) => entry.book);

  return { similar, alternatives };
}

function isTimeoutFailure(error) {
  return Boolean(
    error && (error.name === 'TimeoutError' || error.name === 'AbortError' || error.code === 'UPSTREAM_TIMEOUT')
  );
}

function methodNotAllowed(res) {
  res.setHeader('Allow', 'GET, HEAD');
  return sendJson(res, 405, {
    error: { code: 'METHOD_NOT_ALLOWED', message: 'این مسیر فقط درخواست GET را می‌پذیرد.' }
  });
}

async function handleBook(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res);

  const parsed = parseBookKey(url.searchParams.get('key') || '');
  if (!parsed) {
    return sendJson(res, 400, {
      error: { code: 'INVALID_BOOK_KEY', message: 'شناسهٔ کتاب معتبر نیست.' }
    });
  }

  if (!parsed.fetchable) {
    return sendJson(res, 404, {
      error: {
        code: 'BOOK_NOT_FOUND',
        message: 'مشخصات کامل این کتاب در دسترس نیست. اطلاعات همان صفحهٔ جست‌وجو نمایش داده می‌شود.'
      }
    });
  }

  const audio = parseAudioParam(url.searchParams.get('audio'));
  try {
    const book = await loadBookForDetail(parsed, audio);
    if (!book) {
      return sendJson(res, 404, {
        error: {
          code: 'BOOK_NOT_FOUND',
          message: 'مشخصات کامل این کتاب در منابع پیدا نشد. ممکن است از فروشگاه حذف شده باشد.'
        }
      });
    }
    return sendJson(res, 200, {
      book,
      query: cleanText(sanitizeQuery(url.searchParams.get('q') || ''), MAX_QUERY_LENGTH)
    });
  } catch (error) {
    console.error(
      `[book] ${parsed.key} failed:`,
      error?.code || error?.name || 'UNKNOWN',
      error?.message || ''
    );
    if (isTimeoutFailure(error)) {
      return sendJson(res, 504, {
        error: {
          code: 'BOOK_UNAVAILABLE',
          message: 'منبع کتاب دیر پاسخ داد. لطفاً چند لحظه بعد دوباره تلاش کنید.'
        }
      });
    }
    return sendJson(res, 502, {
      error: {
        code: 'BOOK_UNAVAILABLE',
        message: 'دریافت مشخصات کامل این کتاب از منبع ممکن نشد. لطفاً دوباره تلاش کنید.'
      }
    });
  }
}

async function handleRelated(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res);

  const parsed = parseBookKey(url.searchParams.get('key') || '');
  if (!parsed) {
    return sendJson(res, 400, {
      error: { code: 'INVALID_BOOK_KEY', message: 'شناسهٔ کتاب معتبر نیست.' }
    });
  }

  const audio = parseAudioParam(url.searchParams.get('audio'));
  const query = cleanText(sanitizeQuery(url.searchParams.get('q') || ''), MAX_QUERY_LENGTH);

  if (!parsed.fetchable) {
    return sendJson(res, 200, { key: parsed.key, query, similar: [], alternatives: [], unavailable: true });
  }

  let book = null;
  try {
    book = await loadBookForDetail(parsed, audio);
  } catch (error) {
    console.error(
      `[related] detail for ${parsed.key} failed:`,
      error?.code || error?.name || 'UNKNOWN',
      error?.message || ''
    );
  }
  if (!book) {
    return sendJson(res, 200, { key: parsed.key, query, similar: [], alternatives: [], unavailable: true });
  }

  try {
    const related = await findRelatedBooks(book, query);
    return sendJson(res, 200, {
      key: parsed.key,
      query,
      similar: related.similar,
      alternatives: related.alternatives
    });
  } catch (error) {
    console.error(
      `[related] ${parsed.key} failed:`,
      error?.code || error?.name || 'UNKNOWN',
      error?.message || ''
    );
    return sendJson(res, 200, { key: parsed.key, query, similar: [], alternatives: [], unavailable: true });
  }
}

async function handleRandom(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res);

  const explicit = sanitizeQuery(url.searchParams.get('q') || '');
  if (explicit) {
    if (explicit.length > MAX_QUERY_LENGTH) {
      return sendJson(res, 400, {
        error: {
          code: 'INVALID_QUERY',
          message: `موضوع جست‌وجو نباید بیشتر از ${MAX_QUERY_LENGTH} نویسه باشد.`
        }
      });
    }
    if (!/[\p{L}\p{N}]/u.test(explicit)) {
      return sendJson(res, 400, {
        error: { code: 'INVALID_QUERY', message: 'موضوع جست‌وجو باید شامل حرف یا عدد باشد.' }
      });
    }
  }

  const excluded = new Set();
  for (const part of String(url.searchParams.get('exclude') || '').split(',')) {
    if (excluded.size >= RANDOM_EXCLUDE_LIMIT) break;
    const parsed = parseBookKey(part.trim());
    if (parsed) excluded.add(parsed.key);
  }

  const seeds = explicit ? [explicit] : shuffleArray(RANDOM_SEEDS).slice(0, RANDOM_SEED_ATTEMPTS);

  for (const seed of seeds) {
    let result;
    try {
      result = await runIranianSearches(seed);
    } catch {
      continue;
    }

    const candidates = mergeIranianCandidates(result.lists, RANDOM_POOL_LIMIT).filter((candidate) => {
      const key = rawCandidateKey(candidate);
      return key && !excluded.has(key);
    });
    if (candidates.length === 0) continue;

    const picks = shuffleArray(candidates).slice(0, 3);
    const enriched = await enrichIranianBooks(picks);
    for (const raw of enriched) {
      const book = finalizeBook(raw);
      if (!book || excluded.has(book.key)) continue;
      return sendJson(res, 200, { query: seed, book });
    }
  }

  // اگر منابع ایرانی در دسترس نبودند، یک اثر از کتابخانهٔ باز پیشنهاد می‌شود.
  const fallbackSeed = seeds[0] || RANDOM_SEEDS[0];
  try {
    const fallback = await searchOpenLibrary(fallbackSeed);
    for (const raw of shuffleArray(fallback.books)) {
      const book = finalizeBook(raw);
      if (!book || excluded.has(book.key)) continue;
      return sendJson(res, 200, { query: fallbackSeed, book });
    }
  } catch {
    /* پایین‌تر پاسخ ۵۰۳ فرستاده می‌شود */
  }

  return sendJson(res, 503, {
    error: {
      code: 'RANDOM_UNAVAILABLE',
      message: 'در این لحظه کتاب تصادفی پیدا نشد. لطفاً کمی بعد دوباره تلاش کنید.'
    }
  });
}

/* ------------------------------------------------------------- API handler */

async function handleSearch(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendJson(res, 405, {
      error: { code: 'METHOD_NOT_ALLOWED', message: 'این مسیر فقط درخواست GET را می‌پذیرد.' }
    });
  }

  const query = sanitizeQuery(url.searchParams.get('q') || '');

  if (!query) {
    return sendJson(res, 400, {
      error: { code: 'INVALID_QUERY', message: 'لطفاً یک موضوع برای جست‌وجو وارد کنید.' }
    });
  }

  if (query.length > MAX_QUERY_LENGTH) {
    return sendJson(res, 400, {
      error: {
        code: 'QUERY_TOO_LONG',
        message: `موضوع جست‌وجو نباید بیشتر از ${MAX_QUERY_LENGTH} نویسه باشد.`
      }
    });
  }

  if (!/[\p{L}\p{N}]/u.test(query)) {
    return sendJson(res, 400, {
      error: { code: 'INVALID_QUERY', message: 'موضوع جست‌وجو باید شامل حرف یا عدد باشد.' }
    });
  }

  const parsedOptions = parseSearchOptions(url.searchParams);
  if (parsedOptions.error) {
    return sendJson(res, 400, {
      error: { code: 'INVALID_FILTERS', message: parsedOptions.error }
    });
  }

  try {
    const result = await searchBooks(query, parsedOptions);
    return sendJson(res, 200, {
      query,
      count: result.books.length,
      total: result.total,
      totalExact: result.totalExact,
      sources: result.sources,
      page: result.page,
      pageSize: result.pageSize,
      hasMore: result.hasMore,
      hasPrev: result.page > 1,
      pool: result.pool,
      scanned: result.scanned,
      books: result.books
    });
  } catch (error) {
    const isTimeout =
      error?.name === 'TimeoutError' || error?.name === 'AbortError' || error?.code === 'UPSTREAM_TIMEOUT';
    console.error(
      `[search] upstream failure for "${query}":`,
      error?.code || error?.name || 'UNKNOWN',
      error?.message || ''
    );

    if (isTimeout) {
      return sendJson(res, 504, {
        error: {
          code: 'UPSTREAM_TIMEOUT',
          message: 'کتابخانه‌های ایرانی و کتابخانهٔ باز دیر پاسخ دادند. لطفاً چند لحظه بعد دوباره تلاش کنید.'
        }
      });
    }

    return sendJson(res, 502, {
      error: {
        code: 'UPSTREAM_ERROR',
        message: 'ارتباط با کتابخانه‌های ایرانی و کتابخانهٔ باز برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.'
      }
    });
  }
}

/* ---------------------------------------------------------- static handler */

function resolveStaticPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;

  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relative);

  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }
  return filePath;
}

const STATIC_CACHE_LIMIT = 40;
const STATIC_CACHE = new Map();
const COMPRESSIBLE_EXTENSIONS = new Set(['.html', '.css', '.js', '.svg', '.json', '.txt']);

async function handleStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method Not Allowed');
  }

  // مرورگرها گاهی به‌طور خودکار /favicon.ico را می‌خواهند؛ همان نشان SVG را برمی‌گردانیم.
  if (url.pathname === '/favicon.ico') {
    return serveFile(req, res, path.join(PUBLIC_DIR, 'favicon.svg'), 'image/svg+xml');
  }

  const filePath = resolveStaticPath(url.pathname);
  if (!filePath) {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch {
    stat = null;
  }

  if (!stat || !stat.isFile()) {
    // Unknown client-side routes fall back to the app shell.
    if (!path.extname(filePath)) {
      return serveFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
    }
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  return serveFile(req, res, filePath);
}

async function serveFile(req, res, filePath, contentTypeOverride) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = contentTypeOverride || MIME_TYPES[ext] || 'application/octet-stream';
  const isFont = ext === '.woff2';
  const isHtml = ext === '.html';

  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': isFont ? 'public, max-age=2592000' : 'no-cache'
  };

  if (isHtml) headers['Cache-Control'] = 'no-cache';

  if (!COMPRESSIBLE_EXTENSIONS.has(ext)) {
    res.writeHead(200, headers);

    if (req.method === 'HEAD') {
      return res.end();
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
    return;
  }

  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const wanted = pickEncoding(req);
  const cacheKey = `${filePath}|${wanted || 'identity'}|${stat.mtimeMs}|${stat.size}`;
  let cached = STATIC_CACHE.get(cacheKey);

  if (!cached) {
    try {
      const raw = await fsp.readFile(filePath);
      let body = raw;
      let encoding = null;

      if (wanted && raw.length >= 1024) {
        try {
          const compressed = compressBuffer(raw, wanted);
          if (compressed.length < raw.length) {
            body = compressed;
            encoding = wanted;
          }
        } catch {
          body = raw;
        }
      }

      cached = { body, encoding };
      if (STATIC_CACHE.size >= STATIC_CACHE_LIMIT) {
        STATIC_CACHE.delete(STATIC_CACHE.keys().next().value);
      }
      STATIC_CACHE.set(cacheKey, cached);
    } catch {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
  }

  headers['Content-Length'] = cached.body.length;
  headers['Vary'] = 'Accept-Encoding';
  if (cached.encoding) headers['Content-Encoding'] = cached.encoding;

  res.writeHead(200, headers);

  if (req.method === 'HEAD') {
    return res.end();
  }
  res.end(cached.body);
}

/* ----------------------------------------------------------------- server */

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (url.pathname === '/api/search') {
    handleSearch(req, res, url).catch((error) => {
      console.error('[search] unexpected error:', error);
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: { code: 'INTERNAL_ERROR', message: 'خطای غیرمنتظره‌ای در سرور رخ داد.' }
        });
      } else {
        res.end();
      }
    });
    return;
  }

  if (url.pathname === '/api/book') {
    handleBook(req, res, url).catch((error) => {
      console.error('[book] unexpected error:', error);
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: { code: 'INTERNAL_ERROR', message: 'خطای غیرمنتظره‌ای در سرور رخ داد.' }
        });
      } else {
        res.end();
      }
    });
    return;
  }

  if (url.pathname === '/api/related') {
    handleRelated(req, res, url).catch((error) => {
      console.error('[related] unexpected error:', error);
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: { code: 'INTERNAL_ERROR', message: 'خطای غیرمنتظره‌ای در سرور رخ داد.' }
        });
      } else {
        res.end();
      }
    });
    return;
  }

  if (url.pathname === '/api/random') {
    handleRandom(req, res, url).catch((error) => {
      console.error('[random] unexpected error:', error);
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: { code: 'INTERNAL_ERROR', message: 'خطای غیرمنتظره‌ای در سرور رخ داد.' }
        });
      } else {
        res.end();
      }
    });
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    return sendJson(res, 404, {
      error: { code: 'NOT_FOUND', message: 'این مسیر API وجود ندارد.' }
    });
  }

  handleStatic(req, res, url).catch((error) => {
    console.error('[static] unexpected error:', error);
    if (!res.headersSent) {
      res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other process or run with PORT=3001.`);
  } else {
    console.error('Server error:', error);
  }
  process.exit(1);
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Ketabia | کتابیا is running at http://${HOST}:${PORT}`);
  });
}

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// برای آزمون‌های محلیِ توابع تجزیه (بدون اجرای سرور)
module.exports = {
  parseKetabrahSearch,
  titleKey,
  parseToman,
  parseRating,
  parseJalaliYear,
  sanitizeCoverUrl,
  finalizeBook,
  searchBooks,
  parseBookKey,
  parseAudioParam,
  parseSearchOptions,
  bookMatchesFilters,
  bookYearShamsi,
  findRelatedBooks,
  loadBookForDetail,
  detailOpenlibraryWork,
  RANDOM_SEEDS
};
