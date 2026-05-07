import { test, expect } from "bun:test";
import { runDemo } from "./demo";

test("runDemo is exported as a function", () => {
  expect(typeof runDemo).toBe("function");
});

test("runDemo without PRIVATE_KEY throws a clear error", async () => {
  const original = process.env.PRIVATE_KEY;
  delete process.env.PRIVATE_KEY;
  try {
    await expect(runDemo("picoclaw")).rejects.toThrow(/PRIVATE_KEY/);
  } finally {
    if (original !== undefined) process.env.PRIVATE_KEY = original;
  }
});

test("runDemo rejects malformed PRIVATE_KEY (no 0x prefix)", async () => {
  const original = process.env.PRIVATE_KEY;
  process.env.PRIVATE_KEY = "not-a-key";
  try {
    await expect(runDemo("picoclaw")).rejects.toThrow(/PRIVATE_KEY/);
  } finally {
    if (original !== undefined) {
      process.env.PRIVATE_KEY = original;
    } else {
      delete process.env.PRIVATE_KEY;
    }
  }
});
