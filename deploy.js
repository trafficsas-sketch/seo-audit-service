const { execSync } = require('child_process');

function run(cmd) {
  try {
    const out = execSync(cmd, { encoding: 'utf8', cwd: __dirname });
    console.log(out.trim());
  } catch (e) {
    console.error(e.stderr?.toString() || e.message);
  }
}

console.log('=== STAGE ===');
run('git add -A');

console.log('\n=== COMMIT ===');
run('git commit -m "feat: move Next.js app to repo root for Vercel deployment"');

console.log('\n=== PUSH ===');
run('git push');

console.log('\n=== STATUS ===');
run('git status --short');
