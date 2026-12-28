import WDK from '@tetherto/wdk';
import WalletManagerEvm from '@tetherto/wdk-wallet-evm';
import WalletManagerSolana from '@tetherto/wdk-wallet-solana';
import WalletManagerBtc from '@tetherto/wdk-wallet-btc';
import { randomBytes } from 'node:crypto';

export const chains = Object.freeze(['evm', 'solana', 'bitcoin']);

// No RPC, balance check, transaction signing or broadcast is exposed.
// BTC uses regtest. EVM/Solana addresses are not chain-specific: NEVER fund.
export function createOfflineWallet(seed) {
  if (!(seed instanceof Uint8Array) || seed.length !== 32) {
    throw new Error('Expected 32 bytes of local development seed material.');
  }
  const wdk = new WDK(seed);
  try {
    wdk.registerWallet('evm', WalletManagerEvm, {});
    wdk.registerWallet('solana', WalletManagerSolana, {});
    wdk.registerWallet('bitcoin', WalletManagerBtc, { network: 'regtest', bip: 84 });
  } catch (error) {
    wdk.dispose();
    throw error;
  }
  return wdk;
}

export async function getAddresses(wdk) {
  const result = {};
  for (const chain of chains) {
    const account = await wdk.getAccount(chain, 0);
    result[chain] = await account.getAddress();
  }
  return result;
}

// This message is only an OFFLINE local test, never a login credential or
// transaction. Actual web authentication requires its own server challenge.
export async function testProofs(wdk) {
  const results = {};
  for (const chain of chains) {
    const account = await wdk.getAccount(chain, 0);
    const address = await account.getAddress();
    const message = [
      'NBlock Wallet development self-test — NOT a login or transaction',
      'Chain: ' + chain,
      'Address: ' + address,
      'Nonce: ' + randomBytes(32).toString('hex')
    ].join('\n');
    const signature = await account.sign(message);
    const verifier = await account.toReadOnlyAccount();
    try {
      const valid = await verifier.verify(message, signature);
      const tampered = await verifier.verify(message + '\nmodified', signature);
      results[chain] = { address, valid: valid === true, rejectsTampering: tampered === false };
      if (!results[chain].valid || !results[chain].rejectsTampering) {
        throw new Error('Offline proof check failed for ' + chain);
      }
    } finally {
      // Read-only account may share manager resources; cleanup is handled
      // by WDK when the manager is disposed.
    }
  }
  return results;
}
