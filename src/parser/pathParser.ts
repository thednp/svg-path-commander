import type { PathArray, PathSegment } from "../types.ts";

/**
 * The `PathParser` is used by the `parsePathString` static method
 * to generate a `pathArray`.
 */
export class PathParser {
  /** The path segments parsed so far. */
  declare segments: PathArray | PathSegment[];
  /** The path string being parsed. */
  declare pathValue: string;
  /** The length of the path string. */
  declare max: number;
  /** The index of the character being scanned. */
  declare index: number;
  /** The number parameter being scanned. */
  declare param: number;
  /** The index the current segment starts at. */
  declare segmentStart: number;
  /** The values of the segment being built. */
  declare data: (string | number)[];
  /** The error message of the parser, empty while the path is valid. */
  declare err: string;

  /**
   * @constructor
   * @param pathString - The SVG path string to parse
   */
  constructor(pathString: string) {
    this.segments = [];
    this.pathValue = pathString;
    this.max = pathString.length;
    this.index = 0;
    this.param = 0.0;
    this.segmentStart = 0;
    this.data = [];
    this.err = "";
  }
}
