import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

// The licences of the libraries inside the build ask for their texts to be passed on with it.
const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const parts = Object.entries(packages)
  .filter(([path, item]) => path.includes('node_modules/') && !item.dev && !item.link && existsSync(path))
  .sort(([one], [two]) => one.localeCompare(two))
  .map(([path, item]) => {
    // Some have a folder with one file for each library they took parts of.
    const texts = readdirSync(path)
      .filter(name => /^(licen[sc]e|notice|copying|ofl)/i.test(name) && !/\.(js|ts|json)$/i.test(name))
      .map(name => `${path}/${name}`)
      .flatMap(file => (statSync(file).isDirectory() ? readdirSync(file).map(name => `${file}/${name}`) : [file]))
      .filter(file => statSync(file).isFile())
      .map(file => readFileSync(file, 'utf8').trim());
    const { license, author, repository } = JSON.parse(readFileSync(`${path}/package.json`, 'utf8'));
    const facts = [
      `Licence: ${typeof license === 'string' ? license : (item.license ?? 'see its source')}`,
      author && `Author: ${typeof author === 'string' ? author : author.name}`,
      repository && `Source: ${typeof repository === 'string' ? repository : repository.url}`,
    ].filter(Boolean);
    const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
    return [`${name} ${item.version}`, ...facts, '', ...texts].join('\n');
  });

if (parts.length === 0) throw new Error('No libraries found. Run npm ci first.');
writeFileSync('apps/web/dist/third-party-notices.txt', parts.join(`\n\n${'='.repeat(80)}\n\n`));
console.log(`Licence texts of ${parts.length} libraries written.`);
