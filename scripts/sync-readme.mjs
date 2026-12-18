import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const changelogPath = path.join(root, 'CHANGELOG.md');
const readmePath = path.join(root, 'README.md');

const changelog = fs.readFileSync(changelogPath, 'utf8');
const readme = fs.readFileSync(readmePath, 'utf8');

const body = changelog.replace(/^# Changelog[\s\S]*?(?=## \[)/m, '').trim();
const startMarker = '<!-- CHANGELOG_START -->';
const endMarker = '<!-- CHANGELOG_END -->';

const startIdx = readme.indexOf(startMarker);
const endIdx = readme.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
  console.error('Markers <!-- CHANGELOG_START --> and <!-- CHANGELOG_END --> not found in README.md');
  process.exit(1);
}

const updated =
  readme.slice(0, startIdx + startMarker.length) +
  '\n' +
  body +
  '\n' +
  readme.slice(endIdx);

fs.writeFileSync(readmePath, updated, 'utf8');
console.log('README.md synced with CHANGELOG.md successfully.');
