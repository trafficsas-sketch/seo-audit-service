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
run('git commit -m "feat: add per-page results with URL tracking for each issue"');

console.log('\n=== PUSH ===');
run('git push');

console.log('\n=== DONE ===');
