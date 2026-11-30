"use client";
import type { MouseEvent } from "react";

/** Navigation is plain client-side routing. A view-transition wrapper used to sit here; it held the old page on screen until the
 * route committed (up to its 3 s timeout) and measured 100 to 1,200 ms slower per click, so pages now switch immediately. */
export function finishViewNavigation() {}
export function navigateView(_href: string, navigate: () => void) { navigate(); }
/** Left as a no-op so links keep their native behaviour: Next's <Link> already routes on the client and prefetches. */
export function transitionLink(_event: MouseEvent<HTMLAnchorElement>, _navigate: () => void) {}
