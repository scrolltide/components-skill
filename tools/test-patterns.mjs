// Proves the skill's pattern code works as written. Run: node tools/test-patterns.mjs [--modules <node_modules>]
//
// 1. Every fenced code block in patterns/*.md whose first line names a path (// src/lib/loop.ts,
//    /* src/components/x.css */) is written to .test/ at that path, byte for byte.
// 2. demo/ (a page that mounts every worked example, each root marked data-component) is copied in.
// 3. tsc --noEmit with strict settings, then esbuild bundles it.
// 4. The skill's own scripts/componentcheck.mjs runs against the build; its shots land in .test/shots.
//
// Needs react, react-dom, @types/react, @types/react-dom, typescript, esbuild and playwright(-core):
// `npm install` here, or point --modules at a node_modules folder that has them.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = 'scrolltide-components';
const skillDir = join(root, 'skills', SKILL);
const test = join(root, '.test');
const i = process.argv.indexOf('--modules');
const modules = resolve(i > -1 ? process.argv[i + 1] : join(root, 'node_modules'));
if (!existsSync(join(modules, 'react'))) {
  console.error(`no react in ${modules}: run npm install, or pass --modules <node_modules>`);
  process.exit(2);
}

rmSync(test, { recursive: true, force: true });
mkdirSync(test, { recursive: true });

let written = 0;
for (const f of readdirSync(join(skillDir, 'patterns')).filter((f) => f.endsWith('.md'))) {
  const md = readFileSync(join(skillDir, 'patterns', f), 'utf8');
  for (const [, body] of md.matchAll(/```(?:ts|tsx|css|js|glsl)\n([\s\S]*?)\n```/g)) {
    const path = /^(?:\/\/|\/\*)\s*(src\/[\w./-]+)/.exec(body)?.[1];
    if (!path) continue;
    const out = join(test, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, body + '\n');
    written++;
  }
}
cpSync(join(root, 'demo'), test, { recursive: true });
// A junction (Windows) or symlink so tsc and esbuild resolve packages from --modules.
execFileSync(process.platform === 'win32' ? 'cmd' : 'ln', process.platform === 'win32' ? ['/c', 'mklink', '/J', join(test, 'node_modules'), modules] : ['-s', modules, join(test, 'node_modules')], { stdio: 'ignore' });
console.log(`${written} files from patterns/, plus demo/`);

const bin = (name) => join(modules, '.bin', process.platform === 'win32' ? `${name}.cmd` : name);
const run = (cmd, args, label) => {
  try {
    execFileSync(cmd, args, { cwd: test, stdio: 'pipe', shell: process.platform === 'win32' });
    console.log(`ok    ${label}`);
  } catch (e) {
    console.error(`FAIL  ${label}\n${String(e.stdout || '')}${String(e.stderr || '')}`);
    process.exit(1);
  }
};
run(bin('tsc'), ['--noEmit', '-p', 'tsconfig.json'], 'typecheck (strict)');
run(bin('esbuild'), ['src/main.tsx', '--bundle', '--format=esm', '--jsx=automatic', '--outdir=dist', '--loader:.css=css', '--log-level=warning'], 'bundle');
cpSync(join(test, 'index.html'), join(test, 'dist', 'index.html'));

const check = (target, out) => {
  try {
    return { code: 0, out: execFileSync(process.execPath, [join(skillDir, 'scripts', 'componentcheck.mjs'), target, out], { cwd: test, encoding: 'utf8' }) };
  } catch (e) {
    return { code: e.status, out: String(e.stdout) };
  }
};

const good = check(join(test, 'dist'), join(test, 'shots'));
console.log(good.out);
if (good.code !== 0) {
  console.error('FAIL  componentcheck found blocking problems in the worked examples');
  process.exit(1);
}

// The checker must also fail what it claims to catch. A page with three planted faults:
// a WebGL canvas that never redraws after a context loss, a control with no visible focus,
// and a component stylesheet that styles every button on the host page.
mkdirSync(join(test, 'broken'), { recursive: true });
writeFileSync(
  join(test, 'broken', 'index.html'),
  `<!doctype html><html><head><meta charset="utf-8"><title>broken</title>
<style>body{margin:0;background:#111;color:#eee;font:16px system-ui} .x{padding:40px} button{outline:none}</style></head>
<body><div class="x">
<div data-component="no-restore" style="width:320px;height:160px"><canvas id="c" style="width:100%;height:100%"></canvas></div>
<div data-component="no-focus" style="margin-top:24px"><button style="padding:14px 22px;border:0;background:#2e7dff;color:#fff">Press</button></div>
</div><script>
const c = document.getElementById('c'); const gl = c.getContext('webgl2');
c.width = 320; c.height = 160; gl.clearColor(0.2, 0.8, 0.7, 1); gl.clear(gl.COLOR_BUFFER_BIT);
c.addEventListener('webglcontextlost', (e) => e.preventDefault()); // ...and never redraws
</script></body></html>`,
);
const bad = check(join(test, 'broken'), join(test, 'shots-broken'));
const expected = [/doesn't come back after a WebGL context loss/, /nothing visible changes: add a :focus-visible style/, /inline <style>: button/];
const missed = expected.filter((re) => !re.test(bad.out));
if (bad.code !== 1 || missed.length) {
  console.error(`FAIL  componentcheck missed planted faults: ${missed.map(String).join(', ') || `exit code ${bad.code}`}\n${bad.out}`);
  process.exit(1);
}
console.log('ok    componentcheck catches all three planted faults');
