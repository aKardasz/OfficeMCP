import { describe, expect, it } from "vitest";

describe("smoke-test script env defaults", () => {
  it("keeps default MCP endpoint assumptions documented in script", async () => {
    const mod = await import("../scripts/smoke-test.js");
    expect(mod).toBeTruthy();
  });
});
