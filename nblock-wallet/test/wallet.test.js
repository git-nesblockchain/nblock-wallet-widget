import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createOfflineWallet, getAddresses, testProofs } from '../src/wallet.js';
import { encryptSeed, decryptSeed, createVault, unlockVault } from '../src/vault.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('WDK derives stable offline addresses and checks signed messages on three chains', async () => {
  const seed = randomBytes(32);
  const a = createOfflineWallet(seed);
  const b = createOfflineWallet(seed);
  try {
    const addresses = await getAddresses(a);
    assert.match(addresses.evm, /^0x[0-9a-fA-F]{40}$/);
    assert.match(addresses.solana, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
    assert.match(addresses.bitcoin, /^bcrt1q[0-9a-z]+$/);
    assert.deepEqual(await getAddresses(b), addresses);
    const proofs = await testProofs(a);
    for (const chain of ['evm', 'solana', 'bitcoin']) {
      assert.equal(proofs[chain].valid, true);
      assert.equal(proofs[chain].rejectsTampering, true);
    }
  } finally {
    a.dispose(); b.dispose(); seed.fill(0);
  }
});

test('encrypted vault unlocks and rejects incorrect passwords or tampering', () => {
  const seed = randomBytes(32);
  const password = 'test password only — never used for funds';
  const vault = encryptSeed(seed, password);
  const restored = decryptSeed(vault, password);
  try {
    assert.deepEqual(restored, seed);
    assert.throws(() => decryptSeed(vault, 'wrong test password'));
    const changed = { ...vault, ciphertext: (vault.ciphertext[0] === '0' ? '1' : '0') + vault.ciphertext.slice(1) };
    assert.throws(() => decryptSeed(changed, password));
    assert.throws(() => decryptSeed({ ...vault, iv: '00' }, password));
  } finally { restored.fill(0); seed.fill(0); }
});

test('vault files never overwrite previous wallet', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'nblock-dev-test-'));
  const path = join(dir, 'wallet.vault.json');
  const seed = randomBytes(32);
  const password = 'test password only — never used for funds';
  try {
    await createVault(path, seed, password);
    await assert.rejects(createVault(path, randomBytes(32), password), { code: 'EEXIST' });
    const restored = await unlockVault(path, password);
    try { assert.deepEqual(restored, seed); } finally { restored.fill(0); }
  } finally { seed.fill(0); await rm(dir, { recursive: true, force: true }); }
});
