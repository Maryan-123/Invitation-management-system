const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'src');

// Files that have already been fully redesigned — skip them
const SKIP = new Set([
  'AdminDashboard.jsx',
  'AdminSidebar.jsx',
  'AdminHeader.jsx',
  'AdminLayout.jsx',
  'LoginPage.jsx',
  'LandingPage.jsx',
  'Hero.jsx',
  'About.jsx',
  'Features.jsx',
  'Footer.jsx',
  'Contact.jsx',
  'Header.jsx',
]);

const REPLACEMENTS = [
  // Page/card light backgrounds
  [/\bbg-slate-50\b/g, 'bg-zinc-50'],
  [/\bbg-slate-100\b/g, 'bg-zinc-100'],
  [/\bdark:bg-slate-950\b/g, 'dark:bg-zinc-950'],
  [/\bdark:bg-slate-900\b/g, 'dark:bg-zinc-900'],
  [/\bdark:bg-slate-800\b/g, 'dark:bg-zinc-800'],
  [/\bdark:bg-slate-700\b/g, 'dark:bg-zinc-700'],
  [/\bdark:bg-slate-600\b/g, 'dark:bg-zinc-600'],
  // Borders
  [/\bborder-slate-50\b/g, 'border-zinc-50'],
  [/\bborder-slate-100\b/g, 'border-zinc-100'],
  [/\bborder-slate-200\b/g, 'border-zinc-200'],
  [/\bdark:border-slate-900\b/g, 'dark:border-zinc-900'],
  [/\bdark:border-slate-800\b/g, 'dark:border-zinc-800'],
  [/\bdark:border-slate-700\b/g, 'dark:border-zinc-700'],
  // Text
  [/\btext-slate-900\b/g, 'text-zinc-900'],
  [/\btext-slate-800\b/g, 'text-zinc-800'],
  [/\btext-slate-700\b/g, 'text-zinc-700'],
  [/\btext-slate-600\b/g, 'text-zinc-600'],
  [/\btext-slate-500\b/g, 'text-zinc-500'],
  [/\btext-slate-400\b/g, 'text-zinc-400'],
  [/\btext-slate-300\b/g, 'text-zinc-300'],
  [/\bdark:text-slate-400\b/g, 'dark:text-zinc-400'],
  [/\bdark:text-slate-300\b/g, 'dark:text-zinc-300'],
  [/\bdark:text-slate-200\b/g, 'dark:text-zinc-200'],
  // Divide
  [/\bdivide-slate-100\b/g, 'divide-zinc-100'],
  [/\bdivide-slate-200\b/g, 'divide-zinc-200'],
  [/\bdark:divide-slate-800\b/g, 'dark:divide-zinc-800'],
  [/\bdark:divide-slate-700\b/g, 'dark:divide-zinc-700'],
  // Rings
  [/\bring-slate-200\b/g, 'ring-zinc-200'],
  [/\bdark:ring-slate-700\b/g, 'dark:ring-zinc-700'],
  // Hover states
  [/\bhover:bg-slate-50\b/g, 'hover:bg-zinc-50'],
  [/\bhover:bg-slate-100\b/g, 'hover:bg-zinc-100'],
  [/\bdark:hover:bg-slate-800\b/g, 'dark:hover:bg-zinc-800'],
  [/\bdark:hover:bg-slate-700\b/g, 'dark:hover:bg-zinc-700'],
  // Shadow (premium → simple shadow)
  [/\bshadow-premium\b/g, 'shadow-sm'],
  [/\bshadow-premium-hover\b/g, 'shadow-md'],
  // Rounded — flatten extreme rounding
  [/\brounded-2xl\b/g, 'rounded-xl'],
];

function walkDir(dir, cb) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, cb);
    } else if (entry.isFile() && (entry.name.endsWith('.jsx') || entry.name.endsWith('.css'))) {
      cb(full, entry.name);
    }
  }
}

let filesChanged = 0;

walkDir(ROOT, (filePath, fileName) => {
  if (SKIP.has(fileName)) return;

  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  for (const [pattern, replacement] of REPLACEMENTS) {
    const newContent = content.replace(pattern, replacement);
    if (newContent !== content) {
      content = newContent;
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ ${fileName}`);
    filesChanged++;
  }
});

console.log(`\nDone. ${filesChanged} file(s) updated.`);
