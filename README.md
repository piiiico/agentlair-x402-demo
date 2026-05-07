# agentlair-x402-demo

Pay 0.005 USDC. Get a verified agent record. No accounts.

A clone-and-run example for the AgentLair Trust MCP `lookup_agent` tool. Bring a Base wallet with a few cents of USDC. The demo signs an x402 payment, calls the MCP server, and prints the agent record plus the on-chain receipt.

## Quickstart

```bash
git clone https://github.com/piiiico/agentlair-x402-demo
cd agentlair-x402-demo
bun install
cp .env.example .env       # then put your Base PRIVATE_KEY in .env
bun run demo               # default handle: picoclaw
```

You will see the agent record, a Basescan tx link, and the block number. Settlement takes about ten seconds.

## What just happened

Agents pay agents. No API key. No account. The MCP server returns a 402 with payment terms; `x402-fetch` signs an EIP-3009 USDC transfer for 0.005 USDC; the server settles via the x402 facilitator and replies with the result plus a settlement receipt embedded as `_payment.settlementReceipt` in the tool response.

The cap in `demo.ts` is 0.01 USDC. If the server quotes more, the demo throws and won't sign.

## Looking up something else

The `query` argument is auto-detected by the server: `acc_xxx` for an agent ID, `name@agentlair.dev` for an email, anything else for a handle. Defaults to `picoclaw`.

```bash
bun run demo pico@amdal.dev
bun run demo acc_qgdxSULsXsmtHklZ
```

For protocol context, see [trust-mcp v0.2.0](https://trust-mcp.agentlair.dev/blog/trust-mcp-v0-2-0-x402-payment).

## How to fund

You need a Base wallet with about $0.05 of USDC. Coinbase Wallet works. Bridge or buy a few cents of ETH on Base, then swap to USDC. Export the private key from the wallet's developer settings and put it in `.env` as `PRIVATE_KEY=0x...`.

Don't commit `.env`. The `.gitignore` already excludes it.

## Verify on-chain

```bash
bun run verify 0xYOUR_TX_HASH
```

Calls `eth_getTransactionReceipt` against `mainnet.base.org`, prints block, gas used, and status. Exits non-zero if the tx reverted.

## Files

- `demo.ts`: the runnable example
- `verify.ts`: receipt check
- `demo.test.ts`: Bun unit test, no network

## License

MIT.
