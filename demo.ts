#!/usr/bin/env bun
/**
 * agentlair-x402-demo — pay 0.005 USDC on Base, look up an agent.
 *
 * Wallet (Base) → MCP client → AgentLair Trust MCP /mcp → lookup_agent.
 * The server returns a 402 with payment terms; x402-fetch signs an
 * EIP-3009 USDC transfer and retries; the server settles via the x402
 * facilitator and replies with the agent record plus a settlement receipt
 * embedded in the tool result (`_payment.settlementReceipt`).
 *
 * Usage:
 *   PRIVATE_KEY=0x... bun run demo [query]
 *
 * The `query` is auto-detected by the server:
 *   - "acc_xxx"           → agent ID lookup
 *   - "name@agentlair.dev" → email lookup
 *   - anything else        → handle lookup (default: "picoclaw")
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createWalletClient, createPublicClient, http } from "viem";
import { base } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { wrapFetchWithPayment, decodeXPaymentResponse } from "x402-fetch";

const ENDPOINT = "https://trust-mcp.agentlair.dev/mcp";
const RPC = "https://mainnet.base.org";
const MAX_USDC = 0.01; // hard cap; abort if the server quotes more

export interface DemoResult {
  agent: Record<string, unknown>;
  txHash: `0x${string}`;
  blockNumber: bigint;
  network: string;
  costUsdc: number;
}

export async function runDemo(query: string = "picoclaw"): Promise<DemoResult> {
  const pk = process.env.PRIVATE_KEY as `0x${string}` | undefined;
  if (!pk || !pk.startsWith("0x")) {
    throw new Error(
      "PRIVATE_KEY missing. Set it to a Base wallet key (0x...) holding USDC. See .env.example.",
    );
  }

  const account = privateKeyToAccount(pk);
  const wallet = createWalletClient({ account, chain: base, transport: http(RPC) });
  const rpc = createPublicClient({ chain: base, transport: http(RPC) });

  // x402-fetch caps at MAX_USDC and signs EIP-3009 USDC transfer on 402.
  const paid = wrapFetchWithPayment(fetch, wallet, BigInt(Math.round(MAX_USDC * 1_000_000)));
  const transport = new StreamableHTTPClientTransport(new URL(ENDPOINT), { fetch: paid });
  const client = new Client({ name: "agentlair-x402-demo", version: "0.1.0" });
  await client.connect(transport);

  console.log(`wallet  ${account.address}`);
  console.log(`tool    lookup_agent({ query: "${query}" })`);
  console.log(`cap     ${MAX_USDC} USDC`);

  const result = await client.callTool({ name: "lookup_agent", arguments: { query } });
  await transport.close().catch(() => {});

  const text = (result.content as Array<{ type: string; text?: string }>)?.[0]?.text;
  if (!text) throw new Error(`Unexpected tool response: ${JSON.stringify(result).slice(0, 200)}`);
  const body = JSON.parse(text);

  const settlement = body._payment?.settlementReceipt;
  if (!settlement) throw new Error("Tool response missing _payment.settlementReceipt — payment did not settle.");
  const receipt = decodeXPaymentResponse(settlement) as { transaction: `0x${string}`; network?: string };
  const onchain = await rpc.getTransactionReceipt({ hash: receipt.transaction });

  const { _payment, ...agent } = body;
  return {
    agent,
    txHash: receipt.transaction,
    blockNumber: onchain.blockNumber,
    network: receipt.network ?? "base",
    costUsdc: _payment.costUsdc ?? 0.005,
  };
}

if (import.meta.main) {
  const query = process.argv[2] ?? "picoclaw";
  const out = await runDemo(query);
  console.log("\n— agent record —");
  console.log(JSON.stringify(out.agent, null, 2));
  console.log("\n— settlement —");
  console.log(`paid   ${out.costUsdc} USDC on ${out.network}`);
  console.log(`tx     ${out.txHash}`);
  console.log(`block  ${out.blockNumber}`);
  console.log(`view   https://basescan.org/tx/${out.txHash}`);
}
