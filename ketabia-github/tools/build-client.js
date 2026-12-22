'use strict';

/**
 * ساخت نسخهٔ فشرده و مبهم‌سازی‌شدهٔ دارایی‌های سمت مرورگر برای Ketabia | کتابیا.
 *
 *   client/app.js      →  public/dist/app.min.js
 *   client/styles.css  →  public/dist/styles.min.css
 *
 * فایل‌های منبع در پوشهٔ client/ بیرون از پوشهٔ عمومی public/ نگه داشته می‌شوند و
 * سرور فقط خروجی فشرده را برای مرورگر می‌فرستد. (اجرای این اسکریپت فقط هنگام
 * توسعه/ساخت لازم است؛ سرور در زمان اجرا هیچ وابستگی‌ای ندارد.)
 */

const fs = require('node:fs');
const path = require('node:path');
const { minify } = require('terser');
const csso = require('csso');

const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const DIST_DIR = path.join(ROOT, 'public', 'dist');

const BANNER_JS = [
  '/*!',
  ' * Ketabia | کتابیا — جست‌وجوی موضوعی کتاب',
  ' * حقوق این سایت برای شجاع محفوظ است. © 2026 Shoja — All rights reserved.',
  ' * کپی‌برداری، بازنشر یا مهندسی معکوس کدهای این سایت بدون اجازه ممنوع است.',
  ' */'
].join('\n');

const BANNER_CSS = [
  '/*!',
  ' * Ketabia | کتابیا — استایل اصلی',
  ' * حقوق این سایت برای شجاع محفوظ است. © 2026 Shoja — All rights reserved.',
  ' */'
].join('\n');

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function buildScript() {
  const sourcePath = path.join(CLIENT_DIR, 'app.js');
  const source = fs.readFileSync(sourcePath, 'utf8');
  const result = await minify(
    { 'app.js': source },
    {
      ecma: 2020,
      compress: {
        passes: 3,
        drop_debugger: true,
        keep_fargs: false,
        pure_funcs: []
      },
      mangle: {
        toplevel: true,
        keep_classnames: false,
        keep_fnames: false
      },
      format: {
        comments: false,
        preamble: BANNER_JS,
        ascii_only: true
      },
      sourceMap: false
    }
  );
  if (!result || typeof result.code !== 'string') {
    throw new Error('terser did not return any code');
  }
  const outPath = path.join(DIST_DIR, 'app.min.js');
  fs.writeFileSync(outPath, `${result.code}\n`, 'utf8');
  console.log(`app.min.js     ${formatBytes(Buffer.byteLength(result.code, 'utf8'))}  (source ${formatBytes(Buffer.byteLength(source, 'utf8'))})`);
}

function buildStyles() {
  const sourcePath = path.join(CLIENT_DIR, 'styles.css');
  const source = fs.readFileSync(sourcePath, 'utf8');
  const result = csso.minify(source, {
    restructure: true,
    forceMediaMerge: false,
    comments: false
  });
  if (!result || typeof result.css !== 'string') {
    throw new Error('csso did not return any css');
  }
  const output = `${BANNER_CSS}\n${result.css}\n`;
  const outPath = path.join(DIST_DIR, 'styles.min.css');
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`styles.min.css ${formatBytes(Buffer.byteLength(output, 'utf8'))}  (source ${formatBytes(Buffer.byteLength(source, 'utf8'))})`);
}

(async () => {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  await buildScript();
  buildStyles();
  // اطمینان از اینکه خروجی جاوااسکریپت از نظر نحوی سالم است.
  const built = fs.readFileSync(path.join(DIST_DIR, 'app.min.js'), 'utf8');
  // eslint-disable-next-line no-new-func
  new Function(built.replace(/^\/\*![\s\S]*?\*\/\s*/, ''));
  console.log('build ok — copyright: حقوق این سایت برای شجاع محفوظ است.');
})().catch((error) => {
  console.error('build failed:', error);
  process.exit(1);
});
