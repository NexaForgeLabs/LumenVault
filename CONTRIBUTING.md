# Contributing

- One issue, one PR. PR body must include `Closes #<issue-number>`.
- Keep scope tight; tests for every behaviour change; CI must be green.
- Never commit secrets, seed phrases or real account data. Testnet only.
- `npm test` for web logic; `cargo test` in `contracts/kolo-vault`.
