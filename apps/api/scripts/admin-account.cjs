require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../../.env') });

const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
async function ask(question) {
  const prompt = readline.createInterface({ input: stdin, output: stdout });
  try {
    return (await prompt.question(question)).trim();
  } finally {
    prompt.close();
  }
}

async function askSecret(question) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Lệnh nhập mật khẩu cần chạy trong cửa sổ dòng lệnh tương tác an toàn.');
  }

  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') return finish(new Error('Đã hủy thao tác.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
          continue;
        }
        value += character;
      }
    };
    stdin.on('data', onData);
  });
}

async function collectPassword() {
  const password = await askSecret('Mật khẩu mới (tối thiểu 12 ký tự, không hiển thị): ');
  const confirmation = await askSecret('Nhập lại mật khẩu: ');
  if (password.length < 12) throw new Error('Mật khẩu phải có ít nhất 12 ký tự.');
  if (password !== confirmation) throw new Error('Hai lần nhập mật khẩu không trùng khớp.');
  return password;
}

async function seed(resetPassword) {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const username = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const fullName = String(process.env.ADMIN_FULL_NAME || 'Quản trị viên').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !username || !password) {
    throw new Error('Hãy điền ADMIN_EMAIL, ADMIN_USERNAME và ADMIN_PASSWORD trong .env trước khi chạy seed.');
  }
  if (password.length < 12) throw new Error('ADMIN_PASSWORD phải có ít nhất 12 ký tự.');
  if (email === 'admin@example.com' || username.startsWith('change_') || password.startsWith('replace_')) {
    throw new Error('Không được dùng giá trị mẫu trong .env.example làm thông tin đăng nhập.');
  }

  const existing = await prisma.adminUser.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (existing) {
    if (existing.email !== email || existing.username !== username) {
      throw new Error('Email hoặc tên đăng nhập đã thuộc về một tài khoản khác.');
    }
    if (!resetPassword) {
      console.log('Tài khoản quản trị đã tồn tại; không thay đổi thông tin hoặc mật khẩu.');
      return;
    }
    await prisma.adminUser.update({
      where: { id: existing.id },
      data: {
        passwordHash: await bcrypt.hash(password, 12),
        failedLoginAttempts: 0,
        lockedUntil: null,
        isActive: true,
      },
    });
    await prisma.adminSession.updateMany({
      where: { adminUserId: existing.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    console.log('Đã đặt lại mật khẩu tài khoản quản trị theo biến môi trường.');
    return;
  }

  await prisma.adminUser.create({
    data: {
      email,
      username,
      fullName,
      role: 'super_admin',
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log('Đã tạo tài khoản super_admin. Mật khẩu không được in ra.');
}

async function createAccount() {
  const email = (await ask('Email: ')).toLowerCase();
  const username = (await ask('Tên đăng nhập: ')).toLowerCase();
  const fullName = await ask('Họ và tên: ');
  const role = (await ask('Vai trò (admin/staff): ')).toLowerCase();
  if (!email || !username || !fullName || !['admin', 'staff'].includes(role)) {
    throw new Error('Email, tên đăng nhập, họ tên hợp lệ và vai trò admin/staff là bắt buộc.');
  }
  const password = await collectPassword();
  await prisma.adminUser.create({
    data: { email, username, fullName, role, passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Đã tạo tài khoản ${role}: ${username}.`);
}

async function resetPassword() {
  const email = (await ask('Email tài khoản cần đặt lại mật khẩu: ')).toLowerCase();
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin) throw new Error('Không tìm thấy tài khoản quản trị.');
  const password = await collectPassword();
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await bcrypt.hash(password, 12), failedLoginAttempts: 0, lockedUntil: null },
  });
  await prisma.adminSession.updateMany({
    where: { adminUserId: admin.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  console.log('Đã đặt lại mật khẩu tài khoản quản trị.');
}

async function main() {
  const [command, ...arguments_] = process.argv.slice(2);
  if (command === 'seed') return seed(arguments_.includes('--reset-password'));
  if (command === 'create') return createAccount();
  if (command === 'reset-password') return resetPassword();
  throw new Error('Dùng: seed [--reset-password], create hoặc reset-password.');
}

main()
  .catch((error) => {
    console.error(`Không thể hoàn tất thao tác tài khoản quản trị: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
