import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the cart page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/cart").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the thank you page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/thank-you").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the payment result pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/order-success").at(-1)?.routeId).not.toBe(rootRouteId);
    expect(router.matchRoutes("/order-failed").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the admin panel", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/admin").at(-1)?.routeId).not.toBe(rootRouteId);
    expect(router.matchRoutes("/admin/orders").some(match => match.routeId === "/admin/orders")).toBe(true);
    expect(router.matchRoutes("/admin/tax").some(match => match.routeId === "/admin/tax")).toBe(true);
  });
});
