import { pathToCurve } from "../convert/pathToCurve.ts";
import type { CurveArray, PathArray, PointTuple } from "../types.ts";

/**
 * Returns the area of a single cubic-bezier segment.
 *
 * http://objectmix.com/graphics/133553-area-closed-bezier-curve.html
 *
 * @param x1 the starting point X
 * @param y1 the starting point Y
 * @param c1x the first control point X
 * @param c1y the first control point Y
 * @param c2x the second control point X
 * @param c2y the second control point Y
 * @param x2 the ending point X
 * @param y2 the ending point Y
 * @returns the area of the cubic-bezier segment
 */
const getCubicSegArea = (
  x1: number,
  y1: number,
  c1x: number,
  c1y: number,
  c2x: number,
  c2y: number,
  x2: number,
  y2: number,
) => {
  return (
    (3 *
      ((y2 - y1) * (c1x + c2x) -
        (x2 - x1) * (c1y + c2y) +
        c1y * (x1 - c2x) -
        c1x * (y1 - c2y) +
        y2 * (c2x + x1 / 3) -
        x2 * (c2y + y1 / 3))) /
    20
  );
};

/**
 * Returns the signed area of a shape. An open sub-path is closed with a
 * straight line, the way the browser fills it.
 *
 * @author Jürg Lehni & Jonathan Puckey
 *
 * @see https://github.com/paperjs/paper.js/blob/develop/src/path/Path.js
 *
 * @param path - The shape PathArray
 * @returns The signed area of the shape (positive for clockwise, negative for counter-clockwise)
 *
 * @example
 * ```ts
 * getPathArea([['M', 0, 0], ['L', 100, 0], ['L', 100, 100], ['L', 0, 100], ['Z']])
 * // => 10000 (clockwise square)
 * ```
 */
export const getPathArea = <T extends PathArray | string>(path: T): number =>
  getCurveArea(pathToCurve(path));

/**
 * Returns the signed area of a path that is already made of cubic beziers.
 *
 * The conversion is the expensive part of the area calculation, so it is
 * kept out of this function: a caller that already has a curve array does
 * not have to convert it a second time.
 *
 * @param path - The curve PathArray
 * @returns The signed area of the shape
 */
export const getCurveArea = (path: CurveArray): number => {
  let x = 0;
  let y = 0;
  let mx = 0;
  let my = 0;
  let len = 0;

  // the line back to the start of a sub-path, zero when it's already closed
  const getClosingArea = () => getCubicSegArea(x, y, x, y, mx, my, mx, my);

  const area = path
    .map((seg) => {
      switch (seg[0]) {
        case "M":
          len = getClosingArea();
          [, x, y] = seg;
          mx = x;
          my = y;
          return len;
        default:
          len = getCubicSegArea(x, y, seg[1], seg[2], seg[3], seg[4], seg[5], seg[6]);
          [x, y] = seg.slice(-2) as PointTuple;
          return len;
      }
    })
    .reduce((a, b) => a + b, 0);

  return area + getClosingArea();
};
