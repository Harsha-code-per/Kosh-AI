import test from "node:test";
import assert from "node:assert/strict";
import type { MouseEvent } from "react";
import { navigateView, transitionLink } from "../components/app/navigation.ts";

test("navigation is immediate: no view transition wait, links keep native behaviour", () => {
  let navigations = 0;
  navigateView("/books", () => navigations++);
  navigateView("/", () => navigations++);
  assert.equal(navigations, 2);
  const event = { preventDefault: () => assert.fail("links must not be intercepted") } as unknown as MouseEvent<HTMLAnchorElement>;
  transitionLink(event, () => assert.fail("Link navigates by itself"));
});
