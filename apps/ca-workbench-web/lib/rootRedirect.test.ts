import test from "node:test";
import assert from "node:assert/strict";
import config from "../next.config.ts";

test("the bare address sends visitors without the sign-in flag to the landing page, temporarily", async () => {
  const rules = await config.redirects!();
  assert.equal(rules.length, 1);
  const [rule] = rules;
  assert.equal(rule.source, "/");
  assert.equal(rule.destination, "/welcome");
  assert.equal(rule.permanent, false);
  assert.deepEqual(rule.missing, [{ type: "cookie", key: "kosh-auth" }]);
});
