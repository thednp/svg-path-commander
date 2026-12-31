import type { BBoxMaxima } from "../types.ts";

/**
 * Tells if either end of a range falls within the other range.
 *
 * @param p1 - the first end of the range
 * @param p2 - the second end of the range
 * @param min - the minimum of the other range
 * @param max - the maximum of the other range
 * @returns whether an end of the range is inside the other
 */
const hasEndpointInRange = (p1: number, p2: number, min: number, max: number): boolean =>
  (p1 >= min && p1 <= max) || (p2 >= min && p2 <= max);

/**
 * Tells if the interior of one range starts inside the other, so the two
 * ranges overlap without either end being inside the other.
 *
 * @param a1 - the first end of the first range
 * @param a2 - the second end of the first range
 * @param b1 - the first end of the second range
 * @param b2 - the second end of the second range
 * @returns whether the ranges overlap in their interiors
 */
const hasInteriorStart = (a1: number, a2: number, b1: number, b2: number): boolean =>
  (a1 < b2 && a1 > b1) || (b1 < a2 && b1 > a1);

/**
 * Checks if two bounding boxes intersect.
 *
 * @param a - First bounding box as [minX, minY, maxX, maxY]
 * @param b - Second bounding box as [minX, minY, maxX, maxY]
 * @returns True if the bounding boxes overlap
 */
export const boundingBoxIntersect = (a: BBoxMaxima, b: BBoxMaxima): boolean => {
  const [ax1, ay1, ax2, ay2] = a;
  const [bx1, by1, bx2, by2] = b;
  return (
    (hasEndpointInRange(ax1, ax2, bx1, bx2) && hasEndpointInRange(ay1, ay2, by1, by2)) ||
    (hasEndpointInRange(bx1, bx2, ax1, ax2) && hasEndpointInRange(by1, by2, ay1, ay2)) ||
    (hasInteriorStart(ax1, ax2, bx1, bx2) && hasInteriorStart(ay1, ay2, by1, by2))
  );
};
