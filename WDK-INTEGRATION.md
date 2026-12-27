# WDK Integration for NES NBlock Wallet Widget

## Goal

Use Tether WDK as the multi-chain orchestration layer for three initial networks: EVM, Solana and Bitcoin. The widget is the user interface; WDK wallet managers provide chain-specific account and transaction operations in a supported JavaScript runtime.

## Packages

Install the core orchestrator and the three chain modules:

```bash
npm install @tetherto/wdk @tetherto/wdk-wallet-evm @tetherto/wdk-wallet-solana @tetherto/wdk-wallet-btc
```

Package responsibilities:

| Network | WDK module |
| --- | --- |
| EVM | `@tetherto/wdk-wallet-evm` |
| Solana | `@tetherto/wdk-wallet-solana` |
| Bitcoin | `@tetherto/wdk-wallet-btc` |

WDK core coordinates wallet managers through `registerWallet`, `getAccount` and related APIs. Refer to the official [WDK documentation](https://docs.wdk.tether.io/) and package-specific guides before implementing chain operations.

## Runtime boundary

The upstream WDK core describes Node.js and ESM-based application use. Do not assume it can be bundled directly into a static browser widget or Cloudflare Worker. Keep the browser widget thin and use a supported, user-controlled signing runtime or an approved wallet provider. The server may provide public configuration and read-only data, but must not receive mnemonic phrases or private keys.

## Proposed widget API

- `listNetworks()`: return EVM, Solana and Bitcoin as available network choices.
- `connectProvider(network)`: connect an external wallet provider with explicit user consent.
- `getAddress(network)`: display the connected public address.
- `getBalance(network)`: retrieve public balance data.
- `requestSignature(network, payload)`: show the exact payload and request explicit approval from the wallet.
- `disconnect(network)`: clear the local connection state.

These are proposed NES widget interface names, not existing WDK APIs.

## Authentication separation

ORCID Connect authenticates a human identity with NES Authentication. Wallet connection proves control of a wallet only after a chain-specific challenge is signed and verified. Keep both proofs separate and link them to a NES ID only after explicit user consent.

Never treat an address returned by a browser provider as proof of ownership without verifying a fresh, one-time challenge. Bind the challenge to the user, chain/network, domain, nonce and expiry; reject replay.

## Delivery phases

1. Package and runtime compatibility review.
2. Add EVM, Solana and Bitcoin provider adapters.
3. Add read-only address and balance views.
4. Add chain-specific message signing with nonce verification.
5. Add transaction previews and explicit approval gates.
6. Add testnet integration tests, dependency audit and security review.

## Current status

This commit documents the WDK package selection and safe integration boundary. It does not claim that wallet adapters, transaction signing, balance queries or network tests are implemented. WDK packages are beta; keep this integration in development until compatibility and security tests pass.
