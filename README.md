# LumenVault

**Save in pockets. Spend with permission. Cash out locally.**

LumenVault is a non-custodial Stellar wallet built around how people in Nigeria
and across Africa already save: the *kolo* (piggy bank), ajo/esusu circles,
and family allowances. Instead of one balance you can accidentally spend,
LumenVault splits money into named **goal pockets** (rent, school fees, data,
emergency), **allowance pockets** you fund for family or team members with
weekly caps, and a free-spend pocket — all enforced by a Soroban vault
contract, not by willpower.

> Status: early MVP, Stellar testnet only. Do not use with real funds yet.

## Why LumenVault is different

| | General browser wallet (e.g. Nyx) | Keygate | **Kolo** |
|---|---|---|---|
| Core job | Hold, send, swap any asset | Capability-based access control for apps/agents | Goal savings + allowances for people |
| Balance model | One balance | Policy-guarded signing | Named pockets with locks, targets, caps |
| Audience | Crypto users | Developers / agents | Families, savers, small teams |
| Cash-out | Manual | N/A | SEP-24 anchor off-ramp built into the flow (roadmap) |

## Features (MVP)

- Create goal pockets with target amount, target date and optional lock-until date
- Deposit USDC/XLM into a pocket; withdraw only when unlocked or target met
- Allowance pockets: fund a recipient with a per-period cap they can draw against
- Progress rings, streaks and round-up savings rules in the web app
- Keys generated and encrypted locally (Web Crypto); no server custody
- Low-data PWA-first web app

## Roadmap

- SEP-24 anchor deposit/withdrawal (NGN off-ramp) inside the pocket flow
- Ajo circle pockets: rotating group savings with on-chain payout order
- Scheduled auto-save rules and round-ups from incoming payments
- Federation addresses (`name*kolo...`) and contact book
- Soroban vault audit + mainnet launch

## Layout

```
contracts/lumenvault-vault/   Soroban vault: pockets, locks, allowances
src/                    Web app (PWA) + pocket logic
docs/                   Architecture, security model, Wave backlog
```

## Development

```bash
npm install
npm test          # pocket logic unit tests
npm run dev       # local web app
```

Contract (requires Rust + stellar CLI):

```bash
cd contracts/lumenvault-vault
cargo test
stellar contract build
```

## Security

LumenVault is non-custodial: private keys never leave the device. Pocket locks and
allowance caps are enforced by the Soroban vault contract; the web app cannot
override them. See `docs/security.md`. This is unaudited testnet software.

## Contributing

Issues labelled `Stellar Wave` are scoped for Drips Wave contributors:
one issue, one PR, `Closes #<issue>` in the PR body, CI green.
See `CONTRIBUTING.md`.

MIT © NexaForge
