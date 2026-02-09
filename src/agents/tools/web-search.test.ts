import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { __testing } from "./web-search.js";

const {
  inferPerplexityBaseUrlFromApiKey,
  resolvePerplexityBaseUrl,
  normalizeFreshness,
  resolveKagiApiKey,
  resolveKagiLimit,
} = __testing;

describe("web_search perplexity baseUrl defaults", () => {
  it("detects a Perplexity key prefix", () => {
    expect(inferPerplexityBaseUrlFromApiKey("pplx-123")).toBe("direct");
  });

  it("detects an OpenRouter key prefix", () => {
    expect(inferPerplexityBaseUrlFromApiKey("sk-or-v1-123")).toBe("openrouter");
  });

  it("returns undefined for unknown key formats", () => {
    expect(inferPerplexityBaseUrlFromApiKey("unknown-key")).toBeUndefined();
  });

  it("prefers explicit baseUrl over key-based defaults", () => {
    expect(resolvePerplexityBaseUrl({ baseUrl: "https://example.com" }, "config", "pplx-123")).toBe(
      "https://example.com",
    );
  });

  it("defaults to direct when using PERPLEXITY_API_KEY", () => {
    expect(resolvePerplexityBaseUrl(undefined, "perplexity_env")).toBe("https://api.perplexity.ai");
  });

  it("defaults to OpenRouter when using OPENROUTER_API_KEY", () => {
    expect(resolvePerplexityBaseUrl(undefined, "openrouter_env")).toBe(
      "https://openrouter.ai/api/v1",
    );
  });

  it("defaults to direct when config key looks like Perplexity", () => {
    expect(resolvePerplexityBaseUrl(undefined, "config", "pplx-123")).toBe(
      "https://api.perplexity.ai",
    );
  });

  it("defaults to OpenRouter when config key looks like OpenRouter", () => {
    expect(resolvePerplexityBaseUrl(undefined, "config", "sk-or-v1-123")).toBe(
      "https://openrouter.ai/api/v1",
    );
  });

  it("defaults to OpenRouter for unknown config key formats", () => {
    expect(resolvePerplexityBaseUrl(undefined, "config", "weird-key")).toBe(
      "https://openrouter.ai/api/v1",
    );
  });
});

describe("web_search freshness normalization", () => {
  it("accepts Brave shortcut values", () => {
    expect(normalizeFreshness("pd")).toBe("pd");
    expect(normalizeFreshness("PW")).toBe("pw");
  });

  it("accepts valid date ranges", () => {
    expect(normalizeFreshness("2024-01-01to2024-01-31")).toBe("2024-01-01to2024-01-31");
  });

  it("rejects invalid date ranges", () => {
    expect(normalizeFreshness("2024-13-01to2024-01-31")).toBeUndefined();
    expect(normalizeFreshness("2024-02-30to2024-03-01")).toBeUndefined();
    expect(normalizeFreshness("2024-03-10to2024-03-01")).toBeUndefined();
  });
});

describe("web_search kagi apiKey resolution", () => {
  let originalEnv: string | undefined;

  beforeEach(() => {
    originalEnv = process.env.KAGI_API_KEY;
    delete process.env.KAGI_API_KEY;
  });

  afterEach(() => {
    process.env.KAGI_API_KEY = originalEnv;
    vi.unstubAllEnvs();
  });

  it("returns key from config when provided", () => {
    const result = resolveKagiApiKey({ apiKey: "config-key-123" });
    expect(result).toBe("config-key-123");
  });

  it("falls back to KAGI_API_KEY env var when config key not provided", () => {
    vi.stubEnv("KAGI_API_KEY", "env-key-456");
    const result = resolveKagiApiKey({});
    expect(result).toBe("env-key-456");
  });

  it("prefers config key over env var", () => {
    vi.stubEnv("KAGI_API_KEY", "env-key-456");
    const result = resolveKagiApiKey({ apiKey: "config-key-123" });
    expect(result).toBe("config-key-123");
  });

  it("returns undefined when neither config nor env key is provided", () => {
    const result = resolveKagiApiKey({});
    expect(result).toBeUndefined();
  });

  it("trims whitespace from config key", () => {
    const result = resolveKagiApiKey({ apiKey: "  key-with-spaces  " });
    expect(result).toBe("key-with-spaces");
  });

  it("trims whitespace from env var", () => {
    vi.stubEnv("KAGI_API_KEY", "  env-key-with-spaces  ");
    const result = resolveKagiApiKey({});
    expect(result).toBe("env-key-with-spaces");
  });

  it("returns undefined for empty string config key", () => {
    const result = resolveKagiApiKey({ apiKey: "" });
    expect(result).toBeUndefined();
  });
});

describe("web_search kagi limit resolution", () => {
  it("returns default value (10) when limit not provided", () => {
    const result = resolveKagiLimit({});
    expect(result).toBe(10);
  });

  it("returns custom limit from config", () => {
    const result = resolveKagiLimit({ limit: 5 });
    expect(result).toBe(5);
  });

  it("clamps limit to maximum of 10", () => {
    const result = resolveKagiLimit({ limit: 20 });
    expect(result).toBe(10);
  });

  it("clamps limit to minimum of 1", () => {
    const result = resolveKagiLimit({ limit: 0 });
    expect(result).toBe(1);
  });

  it("handles negative values by clamping to 1", () => {
    const result = resolveKagiLimit({ limit: -5 });
    expect(result).toBe(1);
  });

  it("floors decimal values", () => {
    const result = resolveKagiLimit({ limit: 7.8 });
    expect(result).toBe(7);
  });
});
