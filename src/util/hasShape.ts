import type { NormalArray } from "../types.ts";

/**
 * Tells if a path has more than a moveto, a `Z` after it doesn't draw a shape.
 */
export const hasShape = (path: NormalArray): boolean =>
  path.some(([command]) => command !== "M" && command !== "Z");
