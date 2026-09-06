/**
 * Module glob for convex-test.
 * This file lives outside src/convex/ to avoid Convex module analysis
 * choking on import.meta.glob.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
export const modules: Record<string, () => Promise<any>> = import.meta.glob([
  "../convex/**/*.ts",
  "../convex/**/*.js",
]);
