// Throwaway generator: assembles THIRD-PARTY-NOTICES.md + public/third-party-notices.txt
// MECHANICALLY from the on-disk licence files of the packages present in the build.
// It copies existing legal files — it does not author licence text.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Packages actually present in dist/**/*.js.map (bundled into the output).
const PACKAGES = ['@noble/secp256k1', '@trystero-p2p/core', '@trystero-p2p/nostr', 'dijkstrajs', 'qrcode'];

const LICENSE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'COPYING', 'license', 'license.md'];
const NOTICE_FILES = ['NOTICE', 'NOTICE.md', 'NOTICE.txt'];

function pkgDir(name) {
  try {
    return require.resolve(`${name}/package.json`).replace(/\/package\.json$/, '');
  } catch {
    return null;
  }
}

function findFile(dir, names) {
  for (const n of names) {
    if (existsSync(`${dir}/${n}`)) return `${dir}/${n}`;
  }
  const entries = readdirSync(dir);
  for (const n of names) {
    const hit = entries.find((e) => e.toLowerCase() === n.toLowerCase());
    if (hit) return `${dir}/${hit}`;
  }
  return null;
}

const intro = `# Third-party notices

Burnwell is distributed with the following third-party components. Each is the
property of its respective authors and is provided under its own licence, the
text of which is reproduced below. This file is generated mechanically from the
licence files shipped inside each package in \`node_modules\`.

`;

let md = intro;
let txt = intro.replace(/^# /, '').replace(/`/g, '');

for (const name of PACKAGES) {
  const dir = pkgDir(name);
  if (!dir) {
    md += `\n---\n\n## ${name}\n\n(Package not resolvable at generation time.)\n`;
    continue;
  }
  const pj = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
  const licenseId = pj.license || 'see below';
  const homepage = pj.homepage || (pj.repository && (pj.repository.url || pj.repository)) || '';
  const header = `\n---\n\n## ${name} ${pj.version ? `(v${pj.version})` : ''}\n\nLicence: ${licenseId}${homepage ? `\nHomepage: ${String(homepage).replace(/^git\+/, '').replace(/\.git$/, '')}` : ''}\n\n`;
  md += header;
  txt += header;

  const lic = findFile(dir, LICENSE_FILES);
  if (lic) {
    const body = readFileSync(lic, 'utf8').trim();
    md += '```\n' + body + '\n```\n';
    txt += body + '\n';
  } else {
    const note = `(No licence file shipped in the package; see ${homepage || name} under the ${licenseId} licence.)\n`;
    md += note;
    txt += note;
  }
  const notice = findFile(dir, NOTICE_FILES);
  if (notice) {
    const body = readFileSync(notice, 'utf8').trim();
    md += '\nNOTICE:\n```\n' + body + '\n```\n';
    txt += '\nNOTICE:\n' + body + '\n';
  }
}

writeFileSync('THIRD-PARTY-NOTICES.md', md);
writeFileSync('public/third-party-notices.txt', txt);
console.log('wrote THIRD-PARTY-NOTICES.md + public/third-party-notices.txt');
