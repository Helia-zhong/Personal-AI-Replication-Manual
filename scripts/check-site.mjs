import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { root } from './build-site.mjs';
import { fileURLToPath } from 'node:url';

async function filesUnder(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(file));
    else files.push(file);
  }
  return files;
}
export async function checkSite(output = path.join(root, '_site')) {
  const files = await filesUnder(output);
  const errors = [];
  let references = 0, pages = 0;
  const allowed = path.resolve(output) + path.sep;
  for (const file of files) {
    if (path.extname(file) !== '.html') continue;
    pages++;
    const html = await readFile(file, 'utf8');
    const stripped = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
    for (const match of stripped.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const reference = match[1].replaceAll('&amp;', '&');
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) continue;
      const relative = reference.split(/[?#]/)[0];
      if (!relative) continue;
      references++;
      const target = path.resolve(path.dirname(file), decodeURIComponent(relative));
      if (!target.startsWith(allowed) && target !== path.resolve(output)) {
        errors.push(`${path.relative(output, file)}: reference escapes site: ${reference}`);
        continue;
      }
      try {
        const info = await stat(target);
        if (info.isDirectory()) await stat(path.join(target, 'index.html'));
      } catch {
        errors.push(`${path.relative(output, file)}: missing ${reference}`);
      }
    }
  }
  for (const file of files) {
    const relative = path.relative(output, file).replaceAll('\\', '/');
    if (/(?:^|\/)(?:backend|node_modules|\.git|__pycache__)(?:\/|$)|\.(?:sqlite3?|db|py|env|lock)$/i.test(relative)) errors.push(`Unexpected private/runtime file: ${relative}`);
  }
  return { pages, references, files: files.length, errors };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await checkSite();
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}
