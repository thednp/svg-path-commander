import type { NormalArray, PathFeature, PointTuple } from "../types.ts";
import { isPointInsideBBox } from "../intersect/isPointInsideBBox.ts";
import { boundingBoxIntersect } from "../intersect/boundingBoxIntersect.ts";
import { createPlaceholder } from "./createPlaceholder.ts";

/** The score of a candidate of the path matching. */
interface CandidateScore {
  /** the index of the candidate in the list it comes from */
  index: number;
  /** whether the center of one bounding box lies inside the other */
  hasOverlap: boolean;
  /** whether the bounding boxes of the two paths intersect */
  boxIntersect: boolean;
  /** the relative difference of the sizes of the two paths */
  sizeDifference: number;
  /** the distance between the centers of the two paths */
  centeredDistance: number;
}

/**
 * Returns the best match of a target feature from a list of candidates.
 *
 * A candidate whose center overlaps the target and whose bounding box
 * intersects it wins — the one with the smallest center distance among
 * the overlapping candidates — and the match is removed from the list. A
 * target without an overlapping candidate answers `null`.
 *
 * @param target - the feature to match
 * @param candidates - the features to pick from, the match is removed from the list
 * @returns the best match, or `null` when no candidate overlaps
 */
function getBestMatch(target: PathFeature, candidates: PathFeature[]): PathFeature | null {
  const targetBBox = target.bbox;

  // Single pass: collect metrics for every candidate
  const potentialCandidates: CandidateScore[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const { bbox, size } = candidates[i];

    const dx = targetBBox.cx - bbox.cx;
    const dy = targetBBox.cy - bbox.cy;
    const centeredDistance = Math.sqrt(dx * dx + dy * dy);

    const sizeDifference = Math.abs(target.size - size) / Math.max(target.size, size, 1e-6);

    const hasOverlap =
      isPointInsideBBox(
        [targetBBox.x, targetBBox.y, targetBBox.x2, targetBBox.y2],
        [bbox.cx, bbox.cy],
      ) || isPointInsideBBox([bbox.x, bbox.y, bbox.x2, bbox.y2], [targetBBox.cx, targetBBox.cy]);

    const boxIntersect = boundingBoxIntersect(
      [targetBBox.x, targetBBox.y, targetBBox.x2, targetBBox.y2],
      [bbox.x, bbox.y, bbox.x2, bbox.y2],
    );

    potentialCandidates.push({
      index: i,
      hasOverlap,
      boxIntersect,
      sizeDifference,
      centeredDistance,
    });
  }

  // Filter phase: strict overlap — pick smallest distance
  const overlaping = potentialCandidates.filter((c) => c.hasOverlap && c.boxIntersect);
  if (overlaping.length > 0) {
    let best = overlaping[0];
    for (let i = 1; i < overlaping.length; i++) {
      if (overlaping[i].centeredDistance < best.centeredDistance) {
        best = overlaping[i];
      }
    }
    return candidates.splice(best.index, 1)[0];
  }

  return null;
}

/**
 * The result of matching two sets of path features.
 */
export type PathFeatureMatch = {
  /** the matched feature pairs */
  pairs: [PathFeature, PathFeature][];
  /** the source features without a match */
  unmatchedFrom: PathFeature[];
  /** the target features without a match */
  unmatchedTo: PathFeature[];
};

/**
 * Matches path features by proximity and size similarity.
 *
 * @param fromPaths - Source path features to match from
 * @param toPaths - Target path features to match to
 * @returns the matched pairs and the unmatched features
 */
export function matchPathFeatures(
  fromPaths: PathFeature[],
  toPaths: PathFeature[],
): PathFeatureMatch {
  // the caller's arrays must not be sorted or emptied
  const from = [...fromPaths].sort((a, b) => b.size - a.size);
  const to = [...toPaths].sort((a, b) => b.size - a.size);
  const pairs: [PathFeature, PathFeature][] = [];
  const unmatchedFrom: PathFeature[] = [];

  while (from.length > 0) {
    const fromPath = from.shift()!;
    const bestTo = getBestMatch(fromPath, to);
    if (bestTo) pairs.push([fromPath, bestTo]);
    else unmatchedFrom.push(fromPath);
  }

  return { pairs, unmatchedFrom, unmatchedTo: to };
}

/**
 * Matches paths from two sets by proximity and size similarity.
 * Unmatched paths receive placeholder paths at their centroid.
 *
 * @param fromPaths - Source path features to match from
 * @param toPaths - Target path features to match to
 * @returns Array of paired NormalArrays [from, to]
 */
export function matchPaths(
  fromPaths: PathFeature[],
  toPaths: PathFeature[],
): [NormalArray, NormalArray][] {
  const { pairs, unmatchedFrom, unmatchedTo } = matchPathFeatures(fromPaths, toPaths);
  const result: [NormalArray, NormalArray][] = pairs.map(([from, to]) => [from.path, to.path]);

  for (const from of unmatchedFrom) {
    const fromCentroid: PointTuple = [from.bbox.cx, from.bbox.cy];
    result.push([from.path, createPlaceholder(fromCentroid)]);
  }

  for (const to of unmatchedTo) {
    const toCentroid: PointTuple = [to.bbox.cx, to.bbox.cy];
    result.push([createPlaceholder(toCentroid), to.path]);
  }

  return result;
}
