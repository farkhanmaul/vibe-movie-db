import fs from 'node:fs';
import path from 'node:path';
import { minifySync } from 'rolldown/experimental';

const jsDir = path.resolve('dist/js');
if (!fs.existsSync(jsDir)) process.exit(0);

let saved = 0;
for (const name of fs.readdirSync(jsDir)) {
  if (!name.endsWith('.js')) continue;
  const full = path.join(jsDir, name);
  const src = fs.readFileSync(full, 'utf8');
  const res = minifySync(name, src);
  if (res.errors?.length) {
    console.error(`Failed to minify js/${name}:`, res.errors);
    process.exit(1);
  }
  fs.writeFileSync(full, res.code);
  saved += src.length - res.code.length;
  console.log(`Minified js/${name}: ${(src.length / 1024).toFixed(1)} KB -> ${(res.code.length / 1024).toFixed(1)} KB`);
}
console.log(`Total JS saved by minification: ${(saved / 1024).toFixed(1)} KB`);
