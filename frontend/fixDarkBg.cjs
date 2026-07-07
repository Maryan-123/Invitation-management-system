const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'src');

// Files to skip (already redesigned or not admin pages)
const SKIP = new Set([
  'AdminDashboard.jsx',
  'AdminSidebar.jsx',
  'AdminHeader.jsx',
  'LoginPage.jsx',
  'LandingPage.jsx',
  'Hero.jsx',
  'About.jsx',
  'Features.jsx',
  'Footer.jsx',
  'Contact.jsx',
  'Header.jsx',
]);

// Replacements to apply
const REPLACEMENTS = [
  // Navy-tinted dark page backgrounds → true neutral
  [/dark:bg-primary\b/g, 'dark:bg-zinc-950'],
  // Slate dark surfaces → zinc equivalents
  [/dark:bg-slate-950\b/g, 'dark:bg-zinc-950'],
  [/dark:bg-slate-900\b/g, 'dark:bg-zinc-900'],
  [/dark:bg-slate-800\b/g, 'dark:bg-zinc-800'],
  [/dark:bg-slate-700\b/g, 'dark:bg-zinc-700'],
  // Slate dark borders → zinc
  [/dark:border-slate-900\b/g, 'dark:border-zinc-900'],
  [/dark:border-slate-800\b/g, 'dark:border-zinc-800'],
  [/dark:border-slate-700\b/g, 'dark:border-zinc-700'],
  // Slate dark text → zinc
  [/dark:text-slate-500\b/g, 'dark:text-zinc-500'],
  [/dark:text-slate-400\b/g, 'dark:text-zinc-400'],
  [/dark:text-slate-300\b/g, 'dark:text-zinc-300'],
];

function walkDir(dir, cb) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, cb);
    } else if (entry.isFile() && entry.name.endsWith('.jsx')) {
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
    console.log(`✓ Updated: ${fileName}`);
    filesChanged++;
  }
});

console.log(`\nDone. ${filesChanged} file(s) updated.`);
