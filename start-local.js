const { spawn } = require('child_process');
const path = require('path');
try {
  require('./server/node_modules/dotenv').config({ path: path.join(__dirname, '.env') });
} catch (e) {
  // ignore
}
const { checkAdminSecurityStartup } = require('./server/services/admin-auth');

// Refuse to start in production if ADMIN_PASSWORD is weak or ADMIN_USERNAME is "admin"
checkAdminSecurityStartup();

const rootDir = __dirname;

const services = [
  {
    name: 'API (Express/SQLite)',
    cwd: path.join(rootDir, 'server'),
    cmd: process.platform === 'win32' ? 'node.exe' : 'node',
    args: ['server.js'],
    port: 4088,
  },
  {
    name: 'Storefront (Next.js)',
    cwd: path.join(rootDir, 'apps', 'storefront'),
    cmd: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    args: ['next', 'dev', '-p', '3088'],
    port: 3088,
  },
  {
    name: 'Admin Panel (Next.js)',
    cwd: path.join(rootDir, 'apps', 'admin'),
    cmd: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    args: ['next', 'dev', '-p', '3089'],
    port: 3089,
  },
];

console.log('====================================================');
console.log('🚀 Khởi chạy hệ thống ptrangsuc local...');
console.log('====================================================');

let isShuttingDown = false;
const activeChildren = new Map();

function startService(svc) {
  if (isShuttingDown) return;
  console.log(`[STARTING] ${svc.name} trên cổng ${svc.port}...`);
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.cwd,
    stdio: 'pipe',
    shell: true,
    env: { ...process.env, PORT: String(svc.port) },
  });

  child.stdout.on('data', (data) => {
    const text = data.toString().trim();
    if (text) {
      console.log(`[${svc.name}] ${text}`);
    }
  });

  child.stderr.on('data', (data) => {
    const text = data.toString().trim();
    if (text) {
      console.error(`[${svc.name} ERR] ${text}`);
    }
  });

  child.on('close', (code) => {
    activeChildren.delete(svc.name);
    console.log(`[${svc.name}] Dịch vụ đã đóng với mã ${code}`);
    if (!isShuttingDown) {
      console.log(`[RESTARTING] Tự động khởi động lại ${svc.name} sau 2 giây...`);
      setTimeout(() => startService(svc), 2000);
    }
  });

  activeChildren.set(svc.name, child);
}

for (const svc of services) {
  startService(svc);
}

function shutdown() {
  isShuttingDown = true;
  console.log('\n🛑 Đang dừng toàn bộ dịch vụ ptrangsuc...');
  for (const [name, child] of activeChildren.entries()) {
    try {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(child.pid), '/f', '/t']);
      } else {
        child.kill('SIGTERM');
      }
    } catch (e) {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('\n👉 Storefront : http://localhost:3088');
console.log('👉 Admin Panel: http://localhost:3089');
console.log('👉 API Service: http://localhost:4088/api/v1/health\n');
