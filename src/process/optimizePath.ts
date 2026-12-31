import type { AbsoluteSegment, PathArray, PathCommand, PathSegment } from "../types.ts";
import { pathToAbsolute } from "../convert/pathToAbsolute.ts";
import { shortenSegment } from "./shortenSegment.ts";
import { paramsParser } from "../parser/paramsParser.ts";
import { iterate } from "./iterate.ts";
import { normalizeSegment } from "./normalizeSegment.ts";
import { relativizeSegment } from "./relativizeSegment.ts";
import { roundSegment } from "./roundSegment.ts";
import { segmentStringLength } from "./segmentStringLength.ts";

/**
 * Optimizes a PathArray:
 * * converts segments to shorthand if possible
 * * selects shortest representation from absolute and relative forms
 *
 * @param pathInput - A path string or PathArray
 * @param roundOption - Number of decimal places for rounding
 * @returns The optimized PathArray
 *
 * @example
 * ```ts
 * optimizePath('M10 10L10 10L90 90', 2)
 * // => [['M', 10, 10], ['v', 0], ['l', 80, 80]]
 * ```
 */
export const optimizePath = <T extends string | PathArray>(
  pathInput: T,
  roundOption?: number,
): PathArray => {
  const path = pathToAbsolute(pathInput);
  // allow for ZERO decimals or use an aggressive value of 2
  const round = typeof roundOption === "number" && roundOption >= 0 ? roundOption : 2;
  // this utility overrides the iterator params
  const optimParams = { ...paramsParser };

  const allPathCommands = [] as PathCommand[];
  let pathCommand = "M" as PathCommand;
  let prevCommand = "Z" as PathCommand;

  const shortPath = iterate(path, (seg, i, lastX, lastY) => {
    optimParams.x = lastX;
    optimParams.y = lastY;
    let shortSegment: PathSegment = seg;
    pathCommand = seg[0];

    // Save current path command
    allPathCommands[i] = pathCommand;
    if (i) {
      // Get previous path command for `shortenSegment`
      prevCommand = allPathCommands[i - 1];
    }
    const normalizedSegment = normalizeSegment(seg, optimParams, i ? prevCommand : null);
    if (i) {
      shortSegment = shortenSegment(
        seg as AbsoluteSegment,
        normalizedSegment,
        optimParams,
        prevCommand,
      );
    }

    const seglen = normalizedSegment.length;
    optimParams.x1 = +normalizedSegment[seglen - 2];
    optimParams.y1 = +normalizedSegment[seglen - 1];
    // only cubic and quadratic segments carry a reflectable control point
    if (normalizedSegment[0] === "C" || normalizedSegment[0] === "Q") {
      optimParams.x2 = +normalizedSegment[seglen - 4];
      optimParams.y2 = +normalizedSegment[seglen - 3];
    } else {
      optimParams.x2 = null;
      optimParams.y2 = null;
    }

    return roundSegment(shortSegment, round);
  });

  // the relative values start from the rounded current point, otherwise the
  // rounding errors add up along the path
  return iterate(shortPath, (absSegment, i, lastX, lastY) => {
    const relSegment = roundSegment(relativizeSegment(absSegment, i, lastX, lastY), round);

    return segmentStringLength(absSegment) < segmentStringLength(relSegment)
      ? absSegment
      : relSegment;
  });
};
