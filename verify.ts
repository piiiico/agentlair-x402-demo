#!/usr/bin/env bun
/**
 * verify.ts — confirm a Base tx settled.
 *
 * Usage:
 *   bun run verify <0x_tx_hash>
 *
 * Calls eth_getTransactionReceipt on mainnet.base.org and asserts status=success.
 * Exits 0 if confirmed, 1 if reverted, 2 on bad input.
 */
import { createPublicClient, http } from "viem";
import { base } from "viem/chains";

const txHash = process.argv[2] as `0x${string}` | undefined;
if (!txHash || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
  console.error("Usage: bun run verify <0x_tx_hash>");
  process.exit(2);
}

const rpc = createPublicClient({
  chain: base,
  transport: http("https://mainnet.base.org"),
});

const r = await rpc.getTransactionReceipt({ hash: txHash });
const ok = r.status === "success";

console.log(`tx        ${txHash}`);
console.log(`block     ${r.blockNumber}`);
console.log(`status    ${r.status}${ok ? " (confirmed)" : " (reverted)"}`);
console.log(`from      ${r.from}`);
console.log(`to        ${r.to ?? "(none)"}`);
console.log(`gas used  ${r.gasUsed}`);
console.log(`view      https://basescan.org/tx/${txHash}`);

if (!ok) process.exit(1);
