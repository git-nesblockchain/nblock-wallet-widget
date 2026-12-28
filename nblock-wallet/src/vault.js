import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { open, readFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const aad = Buffer.from('NBlock Wallet development vault v1', 'utf8');
const kdf = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const HEX = /^[0-9a-f]+$/;
const exactHex = (value, bytes) =>
  typeof value === 'string' && value.length === bytes * 2 && HEX.test(value);

function derive(password, salt) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new Error('Use a unique passphrase of 12–256 characters.');
  }
  return scryptSync(password, salt, 32, kdf);
}

export function encryptSeed(seed, password) {
  if (!(seed instanceof Uint8Array) || seed.length !== 32) throw new Error('Invalid seed length.');
  const salt = randomBytes(32);
  const iv = randomBytes(12);
  const key = derive(password, salt);
  try {
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(aad);
    const ciphertext = Buffer.concat([cipher.update(seed), cipher.final()]);
    return { version: 1, salt: salt.toString('hex'), iv: iv.toString('hex'),
      ciphertext: ciphertext.toString('hex'), tag: cipher.getAuthTag().toString('hex') };
  } finally {
    key.fill(0);
  }
}

export function decryptSeed(vault, password) {
  if (!vault || vault.version !== 1 || !exactHex(vault.salt, 32) ||
      !exactHex(vault.iv, 12) || !exactHex(vault.ciphertext, 32) || !exactHex(vault.tag, 16)) {
    throw new Error('Unsupported or malformed vault.');
  }
  const key = derive(password, Buffer.from(vault.salt, 'hex'));
  let first;
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(vault.iv, 'hex'));
    decipher.setAAD(aad);
    decipher.setAuthTag(Buffer.from(vault.tag, 'hex'));
    first = decipher.update(Buffer.from(vault.ciphertext, 'hex'));
    const last = decipher.final();
    return Buffer.concat([first, last]);
  } catch {
    throw new Error('Cannot unlock: incorrect passphrase or corrupt vault.');
  } finally {
    first?.fill(0);
    key.fill(0);
  }
}

export async function createVault(path, seed, password) {
  const encrypted = encryptSeed(seed, password);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  // Exclusive create: never overwrite an existing wallet. On Windows,
  // the enclosing directory must be private under the current user's ACL.
  const file = await open(path, 'wx', 0o600);
  try {
    await file.writeFile(JSON.stringify(encrypted) + '\n', 'utf8');
    await file.sync();
  } finally {
    await file.close();
  }
}

export async function unlockVault(path, password) {
  const raw = await readFile(path, 'utf8');
  if (raw.length > 4096) throw new Error('Invalid vault file.');
  return decryptSeed(JSON.parse(raw), password);
}
