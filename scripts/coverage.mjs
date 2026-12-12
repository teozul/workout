import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('../', import.meta.url);
const badge = new URL('.github/badges/coverage.svg', root);
const temporary = mkdtempSync(join(tmpdir(), 'workout-coverage-'));
const lcovPath = join(temporary, 'coverage.lcov');

function coveragePercent(report, hit, found) {
  const total = key => [...report.matchAll(new RegExp('^' + key + ':(\\d+)$', 'gm'))]
    .reduce((sum, match) => sum + Number(match[1]), 0);
  const count = total(found);
  if (!count) throw new Error('Missing coverage measurements for ' + found);
  return (100 * total(hit) / count).toFixed(1) + '%';
}

function renderBadge(lines) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="155" height="24" role="img" aria-label="Line coverage: ${lines}">
  <title>Line coverage: ${lines}</title>
  <rect width="155" height="24" rx="5" fill="#262d35"/>
  <path d="M102 0h48a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5h-48z" fill="#16774c"/>
  <g fill="#fff" font-family="Verdana, sans-serif" font-size="11" text-anchor="middle">
    <text x="51" y="16">line coverage</text>
    <text x="128" y="16">${lines}</text>
  </g>
</svg>
`;
}

try {
  const result = spawnSync(process.execPath, [
    '--experimental-strip-types',
    '--test',
    '--experimental-test-coverage',
    '--test-coverage-include=src/*.js',
    '--test-coverage-include=src/*.ts',
    '--test-reporter=spec',
    '--test-reporter-destination=stdout',
    '--test-reporter=lcov',
    '--test-reporter-destination=' + lcovPath,
  ], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  } else {
    const report = readFileSync(lcovPath, 'utf8').replaceAll('\r\n', '\n');
    const covered = new Set([...report.matchAll(/^SF:(.+)$/gm)].map(([, path]) => path.split(/[\\/]/).at(-1)));
    const sourceFiles = readdirSync(new URL('src/', root))
      .filter(name => /\.(js|ts)$/.test(name) && !['main.ts', 'types.ts'].includes(name));
    const missing = sourceFiles.filter(name => !covered.has(name));
    if (missing.length) throw new Error('Missing coverage for ' + missing.join(', '));

    const lines = coveragePercent(report, 'LH', 'LF');
    const branches = coveragePercent(report, 'BRH', 'BRF');
    const functions = coveragePercent(report, 'FNH', 'FNF');
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) {
      appendFileSync(summary, `## JavaScript coverage

| Metric | Coverage |
| --- | ---: |
| Lines | ${lines} |
| Branches | ${branches} |
| Functions | ${functions} |
`);
    }

    const svg = renderBadge(lines);
    if (process.argv.includes('--check')) {
      if (readFileSync(badge, 'utf8') !== svg) {
        console.error('The coverage badge is stale. Run node scripts/coverage.mjs and commit the updated SVG.');
        process.exitCode = 1;
      }
    } else {
      writeFileSync(badge, svg);
    }
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
