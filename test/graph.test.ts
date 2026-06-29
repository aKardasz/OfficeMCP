import { afterEach, describe, expect, it, vi } from "vitest";

import { GraphClient } from "../src/graph.js";

describe("GraphClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends bearer auth and parses JSON on get", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ value: 1 }), { status: 200 }));

    const client = new GraphClient("token-123");
    const result = await client.get<{ value: number }>("/me");

    expect(result.value).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://graph.microsoft.com/v1.0/me",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer token-123"
        })
      })
    );
  });

  it("throws useful errors on failed requests", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("nope", { status: 403, statusText: "Forbidden" }));

    const client = new GraphClient("token-123");

    await expect(client.get("/me")).rejects.toThrow("Graph request failed: 403 Forbidden nope");
  });
});
