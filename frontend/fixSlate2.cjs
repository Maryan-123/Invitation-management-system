const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'src');

const SKIP = new Set([
  'AdminDashboard.jsx', 'AdminSidebar.jsx', 'AdminHeader.jsx', 'AdminLayout.jsx',
  'LoginPage.jsx', 'LandingPage.jsx', 'Hero.jsx', 'About.jsx',
  'Features.jsx', 'Footer.jsx', 'Contact.jsx', 'Header.jsx',
]);

// Catch any remaining slate references missed by previous passes
const REPLACEMENTS = [
  // Any remaining slate backgrounds (light + dark)
  [/\bbg-slate-(\d+)\b/g, 'bg-zinc-$1'],
  [/\bdark:bg-slate-(\d+)\b/g, 'dark:bg-zinc-$1'],
  // Borders
  [/\bborder-slate-(\d+)\b/g, 'border-zinc-$1'],
  [/\bdark:border-slate-(\d+)\b/g, 'dark:border-zinc-$1'],
  // Text
  [/\btext-slate-(\d+)\b/g, 'text-zinc-$1'],
  [/\bdark:text-slate-(\d+)\b/g, 'dark:text-zinc-$1'],
  // Hover
  [/\bhover:bg-slate-(\d+)\b/g, 'hover:bg-zinc-$1'],
  [/\bdark:hover:bg-slate-(\d+)\b/g, 'dark:hover:bg-zinc-$1'],
  [/\bhover:text-slate-(\d+)\b/g, 'hover:text-zinc-$1'],
  // Divide
  [/\bdivide-slate-(\d+)\b/g, 'divide-zinc-$1'],
  [/\bdark:divide-slate-(\d+)\b/g, 'dark:divide-zinc-$1'],
  // Ring
  [/\bring-slate-(\d+)\b/g, 'ring-zinc-$1'],
  [/\bdark:ring-slate-(\d+)\b/g, 'dark:ring-zinc-$1'],
  // Placeholder
  [/\bplaceholder-slate-(\d+)\b/g, 'placeholder-zinc-$1'],
  // Focus
  [/\bfocus:border-slate-(\d+)\b/g, 'focus:border-zinc-$1'],
  [/\bfocus:ring-slate-(\d+)\b/g, 'focus:ring-zinc-$1'],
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
let totalReplacements = 0;

walkDir(ROOT, (filePath, fileName) => {
  if (SKIP.has(fileName)) return;

  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  for (const [pattern, replacement] of REPLACEMENTS) {
    const before = content;
    content = content.replace(pattern, replacement);
    if (content !== before) changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    // Count remaining slate refs
    const remaining = (content.match(/slate-\d+/g) || []).length;
    console.log(`✓ ${fileName}${remaining > 0 ? ` (${remaining} slate refs still remain — review manually)` : ''}`);
    filesChanged++;
    totalReplacements++;
  }
});

// Final scan: report any files with remaining slate refs
console.log('\n── Remaining slate references ──');
walkDir(ROOT, (filePath, fileName) => {
  const content = fs.readFileSync(filePath, 'utf8');
  const matches = content.match(/(?<![a-z])slate-\d+/g);
  if (matches && matches.length > 0) {
    console.log(`  ${fileName}: ${[...new Set(matches)].join(', ')}`);
  }
});

console.log(`\nDone. ${filesChanged} file(s) updated.`);
