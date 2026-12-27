# NES NBlock Wallet Widget

Multi-chain wallet interface for NES Blockchain. This repository is the integration surface for EVM, Solana and Bitcoin wallets.

## WDK integration

The widget uses **Tether Wallet Development Kit (WDK)** as the multi-chain wallet orchestration layer.

- Core package: `@tetherto/wdk`
- EVM: `@tetherto/wdk-wallet-evm`
- Solana: `@tetherto/wdk-wallet-solana`
- Bitcoin: `@tetherto/wdk-wallet-btc`

See [WDK-INTEGRATION.md](./WDK-INTEGRATION.md) for the integration design, security boundaries and implementation status.

## Security boundaries

- Never ask users to paste a seed phrase or private key into a website form.
- Never send seed phrases, private keys or signing secrets to NES Authentication, analytics, logs, Cloudflare D1 or MCP.
- Keep signing in a user-controlled wallet/runtime. The browser widget should request explicit user approval for every connection and signature.
- Treat ORCID authentication and wallet connection as separate identity proofs. ORCID login does not authorize a blockchain transaction.
- Do not enable transaction broadcasting until chain, network, recipient, amount and fee are shown and confirmed by the user.

## Status

Development integration only. EVM, Solana and Bitcoin package selection is documented; runtime integration, builds, chain tests and security review are pending. Do not use with production funds.
