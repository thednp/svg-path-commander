import { isNormalizedArray } from "./isNormalizedArray.ts";
import type { PathArray, PolylineArray } from "../types.ts";
/**
 * Checks if a path is a polyline (only M, L, H, V commands).
 *
 * @param path - PathArray (pre-normalize if needed)
 * @returns whether the path is a polyline
 */
export function isPolylineArray(path: PathArray): path is PolylineArray {
  return isNormalizedArray(path) && path.every(([pc]) => "MLVH".includes(pc));
}
