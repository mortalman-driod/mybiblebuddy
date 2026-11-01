const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function main() {
  const authPath = 'C:/Users/ezeki/AppData/Roaming/com.vercel.cli/Data/auth.json';
  if (!fs.existsSync(authPath)) {
    console.error('Auth file not found at:', authPath);
    process.exit(1);
  }

  const auth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
  const token = auth.token;
  if (!token) {
    console.error('No token found in auth.json');
    process.exit(1);
  }

  console.log('Initiating Vercel production deploy with authenticated token and scope mortalman-driod...');

  const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const args = [
    'vercel',
    'deploy',
    '--prod',
    '--yes',
    '--token',
    token,
    '--scope',
    'mortalman-driod',
  ];

  const child = spawn(cmd, args, {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    shell: true,
  });

  child.on('close', (code) => {
    console.log(`Vercel deploy process exited with code ${code}`);
    process.exit(code);
  });
}

main();
