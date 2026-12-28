import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { createOfflineWallet, getAddresses, testProofs } from './wallet.js';
import { createVault, unlockVault } from './vault.js';

const vaultPath = join(homedir(), '.nblock-wallet-dev', 'wallet.vault.json');
const warning = 'NBlock Wallet สำหรับทดสอบเท่านั้น — ห้ามโอนเงินจริงหรือใช้ Seed จริง';

async function askSecret(prompt) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Use an interactive terminal.');
  process.stdout.write(prompt);
  const sink = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
  const rl = createInterface({ input: process.stdin, output: sink, terminal: true, historySize: 0 });
  const abort = new AbortController();
  rl.once('SIGINT', () => abort.abort());
  try {
    return await rl.question('', { signal: abort.signal });
  } finally {
    rl.close();
    process.stdout.write('\n');
  }
}

async function main() {
  const cmd = process.argv[2] ?? 'help';
  if (!['demo', 'init', 'addresses', 'self-test'].includes(cmd) || process.argv.length > 3) {
    console.log(warning + '\nคำสั่ง: demo | init | addresses | self-test');
    return;
  }
  console.log(warning);
  let seed;
  let wdk;
  try {
    if (cmd === 'demo') {
      seed = randomBytes(32);
      wdk = createOfflineWallet(seed);
      // Ephemeral demo addresses are not shown: they cannot be recovered.
      const proofs = await testProofs(wdk);
      console.table(Object.fromEntries(Object.entries(proofs).map(([chain, p]) =>
        [chain, { verified: p.valid, rejectsTampering: p.rejectsTampering }])));
      return;
    }
    if (cmd === 'init') {
      const password = await askSecret('สร้างรหัสผ่านสำหรับ vault (12 ตัวอักษรขึ้นไป): ');
      const again = await askSecret('ยืนยันรหัสผ่าน: ');
      if (password !== again) throw new Error('Passwords do not match.');
      seed = randomBytes(32);
      wdk = createOfflineWallet(seed);
      await getAddresses(wdk);
      await createVault(vaultPath, seed, password);
      console.log('สร้าง vault ทดสอบบนเครื่องแล้ว: ' + vaultPath);
      console.log('สำรองไฟล์ vault ที่เข้ารหัสไว้เอง; ไม่มีการกู้คืนจากเซิร์ฟเวอร์');
      return;
    }
    seed = await unlockVault(vaultPath, await askSecret('รหัสผ่าน vault: '));
    wdk = createOfflineWallet(seed);
    if (cmd === 'addresses') {
      console.table(await getAddresses(wdk));
    } else {
      console.table(await testProofs(wdk));
    }
  } finally {
    try { wdk?.dispose(); } finally { seed?.fill(0); }
  }
}

main().catch(() => {
  // Avoid logging internal error contents or accidental secret material.
  console.error('คำสั่งไม่สำเร็จ: ตรวจสอบรหัสผ่าน, ไฟล์ vault, Node.js และ dependency');
  process.exitCode = 1;
});
