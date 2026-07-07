const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replaceInFile = (filePath) => {
    let content = fs.readFileSync(filePath, 'utf-8');
    let original = content;

    content = content.replace(/primary-(600|700|800|900|950)/g, 'primary');
    content = content.replace(/bg-primary-(50|100|200)/g, 'bg-slate-50');
    content = content.replace(/text-primary-(50|100|200)/g, 'text-slate-50');
    content = content.replace(/primary-(300|400|500)/g, 'primary');

    content = content.replace(/accent-(300|400|500|600|700|800|900|950)/g, 'secondary');
    content = content.replace(/bg-accent-(50|100|200)/g, 'bg-secondary\/10');
    content = content.replace(/text-accent-(50|100|200)/g, 'text-slate-500');
    content = content.replace(/border-accent-(50|100|200)/g, 'border-secondary\/20');
    
    content = content.replace(/accent-(50|100|200)/g, 'secondary');
    content = content.replace(/bg-slate-50\/[0-9]+/g, 'bg-slate-50');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log('Updated:', filePath);
    }
};

const processDir = (dir) => {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js') || fullPath.endsWith('.css')) {
            replaceInFile(fullPath);
        }
    }
};

processDir(srcDir);
console.log('Done.');
