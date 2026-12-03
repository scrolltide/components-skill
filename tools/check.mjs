// Checks the skill before a release. Run: node tools/check.mjs
//
// - SKILL.md frontmatter is valid for Claude Code and claude.ai uploads.
// - Every file the skill's documents point at exists, and every script parses.
// - The manifests agree: plugin name, the shared Scrolltide marketplace (all five skills), the README's
//   install lines and the campaign tags on Scrolltide links.
// - Nothing borrowed and nothing personal: no other product's name or host anywhere in the repo, and
//   nothing that ties this account to a person (usernames, personal email, local paths).
// - A bundled library (AI Studio and Sections have one) matches tools/library.lock.json byte for byte.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { plugin: PLUGIN, skill: SKILL, repo: REPO, campaign: CAMPAIGN } = JSON.parse(readFileSync(join(root, 'tools', 'skill.json'), 'utf8'));
const skillDir = join(root, 'skills', SKILL);
const problems = [];
const fail = (m) => problems.push(m);
const read = (p) => readFileSync(p, 'utf8');
const SKIP = new Set(['.git', 'node_modules', 'dist', '.test', '.test-run.log', 'shots']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

// --- frontmatter
const skillMd = read(join(skillDir, 'SKILL.md'));
const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(skillMd);
if (!fm) fail('SKILL.md has no frontmatter');
else {
  const name = /^name:\s*(.+)$/m.exec(fm[1])?.[1].trim();
  const description = /^description:\s*(.+)$/m.exec(fm[1])?.[1].trim() ?? '';
  if (name !== SKILL) fail(`frontmatter name "${name}" is not "${SKILL}"`);
  if (!/^[a-z0-9-]{1,64}$/.test(name ?? '')) fail('name must be lowercase letters, digits and hyphens, 64 at most');
  if (!description) fail('description is empty');
  if (description.length > 1024) fail(`description is ${description.length} characters; the limit is 1024`);
  if (/[<>]/.test(description)) fail('description contains angle brackets');
}

// --- every referenced file exists; every script parses
const docs = walk(skillDir).filter((f) => f.endsWith('.md') && !/[\\/]library[\\/](?!INDEX)/.test(f));
for (const doc of docs) {
  const text = read(doc);
  for (const [, ref] of text.matchAll(/`((?:library|patterns|scripts)\/[\w.-]+\.(?:md|mjs)|[\w-]+\.(?:md|mjs))`/g)) {
    if (![join(skillDir, ref), join(dirname(doc), ref)].some(existsSync)) fail(`${relative(root, doc)} points at ${ref}, which doesn't exist`);
  }
}
for (const script of walk(join(skillDir, 'scripts')).filter((f) => f.endsWith('.mjs'))) {
  try {
    execFileSync(process.execPath, ['--check', script]);
  } catch (e) {
    fail(`${relative(root, script)} doesn't parse: ${String(e.stderr || e.message).split('\n')[0]}`);
  }
}

// --- manifests and install lines
const plugin = JSON.parse(read(join(root, '.claude-plugin', 'plugin.json')));
const market = JSON.parse(read(join(root, '.claude-plugin', 'marketplace.json')));
if (plugin.name !== PLUGIN) fail(`plugin.json name is "${plugin.name}", not "${PLUGIN}"`);
if (market.name !== 'scrolltide') fail('marketplace.json must be the shared "scrolltide" marketplace');
for (const [name, repo] of [['ai-studio', 'ai-studio-skill'], ['components', 'components-skill'], ['shaders', 'shaders-skill'], ['sections', 'sections-skill'], ['ui', 'ui-skill']]) {
  const entry = market.plugins?.find((p) => p.name === name);
  if (!entry) fail(`marketplace.json is missing ${name}`);
  else if (entry.source?.source !== 'github' || entry.source?.repo !== `scrolltide/${repo}`) fail(`marketplace.json: ${name} should come from github scrolltide/${repo}`);
}
const readme = read(join(root, 'README.md'));
if (!readme.includes(`/plugin install ${PLUGIN}@scrolltide`)) fail(`README lacks "/plugin install ${PLUGIN}@scrolltide"`);
if (!readme.includes(`/plugin marketplace add scrolltide/${REPO}`)) fail(`README lacks "/plugin marketplace add scrolltide/${REPO}"`);
for (const [, url] of [...skillMd.matchAll(/\((https:\/\/www\.scrolltide\.co[^)]*)\)/g), ...readme.matchAll(/\((https:\/\/www\.scrolltide\.co[^)]*)\)/g)]) {
  if (!url.includes(`utm_campaign=${CAMPAIGN}`)) fail(`a Scrolltide link has no utm_campaign=${CAMPAIGN}: ${url}`);
}

// --- nothing borrowed, nothing personal
const self = fileURLToPath(import.meta.url);
const BORROWED = [
  /motion\s?sites/i, /uber\s?designer/i, /seanaiux/i, /elaya/i, /slop\s?scan/i, /taste-skill/i, /leonxlnx/i,
  /higgs\.ai/i, /cloudfront\.net/i, /figma\.site/i, /framer marketplace/i, /media shelf/i, /look-and-fix/i,
];
const PERSONAL = [/an0nym0us/i, /kensam/i, /himan/i, /amanbepersonal/i, /@gmail\.com/i, /[A-Z]:[\\/]Users[\\/]/, /scrolltide\.co[\\/](?:src|scripts)\b/];
for (const file of walk(root)) {
  if (file === self || /\.(png|jpe?g|webp|gif|zip|ico)$/i.test(file)) continue;
  const text = read(file);
  for (const re of [...BORROWED, ...PERSONAL]) if (re.test(text)) fail(`${relative(root, file)} mentions ${re}`);
}

// --- a bundled library matches its lock
const lockPath = join(root, 'tools', 'library.lock.json');
if (existsSync(lockPath)) {
  const libDir = join(skillDir, 'library');
  const lock = JSON.parse(read(lockPath));
  const index = read(join(libDir, 'INDEX.md'));
  for (const e of lock) {
    const f = join(libDir, `${e.slug}.md`);
    if (!existsSync(f)) fail(`library/${e.slug}.md is in the lock but missing`);
    else if (createHash('sha256').update(readFileSync(f)).digest('hex') !== e.sha256) fail(`library/${e.slug}.md differs from the lock`);
    if (!index.includes(`\`${e.slug}.md\``)) fail(`library/INDEX.md doesn't list ${e.slug}.md`);
  }
  for (const f of readdirSync(libDir).filter((f) => f.endsWith('.md') && f !== 'INDEX.md')) {
    if (!lock.some((e) => `${e.slug}.md` === f)) fail(`library/${f} isn't in the lock`);
  }
  if (!/library\/\*\.md -text/.test(read(join(root, '.gitattributes')))) fail('.gitattributes lost the -text rule for library/*.md');
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`ok: ${SKILL} is consistent, ${walk(root).length} files clean`);
