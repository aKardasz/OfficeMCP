import { describe, expect, it } from "vitest";

import { config } from "../src/config.js";

describe("config", () => {
  it("parses baseline configuration", () => {
    expect(config.PORT).toBeGreaterThan(0);
    expect(config.publicBaseUrl.href).toMatch(/^http/);
  });
});
