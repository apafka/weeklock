import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { hashPassword, normalizeUsername, storageKeyFor } from "./auth";

describe("auth", () => {
  it("normalizes usernames", () => {
    assert.equal(normalizeUsername("  PFK  "), "pfk");
  });

  it("namespaces each person's week", () => {
    assert.equal(storageKeyFor("PFK"), "weeklock-v1:pfk");
  });

  it("hashes with a salt so the same password is not stored twice the same way", async () => {
    const a = await hashPassword("secret", "salt-a");
    const b = await hashPassword("secret", "salt-b");
    assert.notEqual(a, b);
    assert.equal(a, await hashPassword("secret", "salt-a"));
  });

  it("does not ship a hardcoded account password in the repo", () => {
    const files = [
      "lib/auth.ts",
      "components/Gate.tsx",
      "components/WeeklockApp.tsx",
      "README.md",
    ];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(text, /password\s*[:=]\s*["'][^"']+["']/i);
    }
  });
});
