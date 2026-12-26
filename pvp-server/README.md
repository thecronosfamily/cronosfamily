# Lionhearts Kingdoms: match server

Runs the online matches of the game. Free play only: no tokens, no stakes, no transactions.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/thecronosfamily/cronosfamily/tree/main/pvp-server)

1. Sign in with the Cloudflare account that already runs `crofam-votes`.
2. Keep the name `lhk-pvp`, because the game looks for the server under `https://lhk-pvp.thecronosfamily.workers.dev`.
3. Leave everything else as it is and deploy.

Cloudflare creates a separate repository for the server. A later version of `worker.js` belongs there.

Settings are in `wrangler.toml`: `TURN_SECONDS` (time per turn) and `ROUNDS` (round limit).
