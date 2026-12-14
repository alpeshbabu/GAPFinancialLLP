import { afterEach, describe, expect, it } from "vitest";
import { FORM_TOKEN_MAX_AGE_MS, formTokenMinAgeMs, issueFormToken, verifyFormToken } from "@/lib/form-token";

// Set before the `it.each` tables below mint tokens at module load.
process.env.MANAGE_TOKEN_SECRET ??= "unit-test-secret";

const T0 = 1_800_000_000_000;

afterEach(() => {
  delete process.env.FORM_TOKEN_MIN_MS;
});

describe("form-timing token", () => {
  it("has the shape scope.issuedAt.signature", () => {
    expect(issueFormToken("booking", T0)).toMatch(/^booking\.1800000000000\.[A-Za-z0-9_-]{43}$/);
  });

  it("is accepted once it is at least 3 s old and at most 2 h old", () => {
    const token = issueFormToken("inquiry", T0);
    expect(verifyFormToken(token, "inquiry", T0 + 3_000)).toEqual({ ok: true });
    expect(verifyFormToken(token, "inquiry", T0 + FORM_TOKEN_MAX_AGE_MS)).toEqual({ ok: true });
  });

  it("rejects a token used faster than a person could fill the form", () => {
    const token = issueFormToken("booking", T0);
    expect(verifyFormToken(token, "booking", T0 + 2_999)).toEqual({ ok: false, reason: "too_fast" });
    expect(verifyFormToken(token, "booking", T0 - 1)).toEqual({ ok: false, reason: "too_fast" });
  });

  it("rejects a token older than 2 h", () => {
    const token = issueFormToken("booking", T0);
    expect(verifyFormToken(token, "booking", T0 + FORM_TOKEN_MAX_AGE_MS + 1)).toEqual({ ok: false, reason: "expired" });
  });

  it.each([
    ["missing", undefined, "missing"],
    ["empty", "", "missing"],
    ["garbage", "not-a-token", "invalid"],
    ["forged signature", `booking.${T0}.${"a".repeat(43)}`, "invalid"],
    ["issuedAt changed", issueFormToken("booking", T0).replace(String(T0), String(T0 - 60_000)), "invalid"],
    ["wrong scope", issueFormToken("inquiry", T0), "invalid"],
    ["extra segment", `${issueFormToken("booking", T0)}.x`, "invalid"],
  ])("rejects a %s token", (_label, token, reason) => {
    expect(verifyFormToken(token, "booking", T0 + 10_000)).toEqual({ ok: false, reason });
  });

  it("lets FORM_TOKEN_MIN_MS lower the minimum age (e2e) but ignores bad values", () => {
    process.env.FORM_TOKEN_MIN_MS = "0";
    expect(formTokenMinAgeMs()).toBe(0);
    expect(verifyFormToken(issueFormToken("booking", T0), "booking", T0)).toEqual({ ok: true });
    process.env.FORM_TOKEN_MIN_MS = "nope";
    expect(formTokenMinAgeMs()).toBe(3_000);
    process.env.FORM_TOKEN_MIN_MS = "";
    expect(formTokenMinAgeMs()).toBe(3_000);
  });
});
