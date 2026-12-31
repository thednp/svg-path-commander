import type { CSegment, Point } from "../types.ts";

/** The maximum number of the reparameterization iterations of one fit. */
const MAX_ITERATIONS = 4;

/**
 * Subtracts two points.
 *
 * @param a - the point to subtract from
 * @param b - the point to subtract
 * @returns the difference of the two points
 */
const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });

/**
 * Adds two points.
 *
 * @param a - the first point
 * @param b - the second point
 * @returns the sum of the two points
 */
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });

/**
 * Scales a point by a value.
 *
 * @param point - the point to scale
 * @param value - the scaling factor
 * @returns the scaled point
 */
const scale = (point: Point, value: number): Point => ({
  x: point.x * value,
  y: point.y * value,
});

/**
 * Returns the dot product of two points.
 *
 * @param a - the first point
 * @param b - the second point
 * @returns the dot product of the points
 */
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;

/**
 * Returns the distance between two points.
 *
 * @param a - the first point
 * @param b - the second point
 * @returns the distance between the points
 */
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Normalizes a point into a unit vector, a zero point answers a zero vector.
 *
 * @param point - the point to normalize
 * @returns the unit vector of the point
 */
const normalize = (point: Point): Point => {
  const length = Math.hypot(point.x, point.y);
  return length ? scale(point, 1 / length) : { x: 0, y: 0 };
};

/**
 * Negates a point.
 *
 * @param point - the point to negate
 * @returns the negated point
 */
const negate = (point: Point): Point => ({ x: -point.x, y: -point.y });

/**
 * Returns the chord-length parameters of a range of points — the normalized
 * cumulative distance of every point from the start of the range.
 *
 * @param points - the points to parameterize
 * @returns the parameter of every point, from 0 to 1
 */
const chordParameters = (points: Point[]): number[] => {
  const parameters = [0];
  for (let i = 1; i < points.length; i += 1) {
    parameters.push(parameters[i - 1] + distance(points[i - 1], points[i]));
  }
  const total = parameters[parameters.length - 1];
  return parameters.map((parameter) => parameter / total);
};

/**
 * Evaluates a cubic Bézier at a parameter.
 *
 * @param curve - the four control points of the Bézier
 * @param t - the parameter to evaluate at
 * @returns the point of the Bézier at the parameter
 */
const evaluate = (curve: Point[], t: number): Point => {
  const u = 1 - t;
  return add(
    add(scale(curve[0], u ** 3), scale(curve[1], 3 * u * u * t)),
    add(scale(curve[2], 3 * u * t * t), scale(curve[3], t ** 3)),
  );
};

/**
 * Generates the control points of a cubic Bézier fitted to a range of
 * points, from the parameters and the end tangents of the range.
 *
 * A two point range is fitted with a single cubic whose handles are a
 * third of the chord; a longer range solves the least squares system of
 * the fit, and a degenerate system falls back to handles of a third of
 * the chord.
 *
 * @param points - the points to fit
 * @param parameters - the chord-length parameter of every point
 * @param leftTangent - the unit tangent at the start of the range
 * @param rightTangent - the unit tangent at the end of the range
 * @returns the four control points of the fitted Bézier
 */
const generateCurve = (
  points: Point[],
  parameters: number[],
  leftTangent: Point,
  rightTangent: Point,
): Point[] => {
  const first = points[0];
  const last = points[points.length - 1];
  const segmentLength = distance(first, last);

  if (points.length === 2) {
    const handle = segmentLength / 3;
    return [
      first,
      add(first, scale(leftTangent, handle)),
      add(last, scale(rightTangent, handle)),
      last,
    ];
  }

  let c00 = 0;
  let c01 = 0;
  let c11 = 0;
  let x0 = 0;
  let x1 = 0;

  for (let i = 0; i < points.length; i += 1) {
    const t = parameters[i];
    const u = 1 - t;
    const b0 = u ** 3;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t ** 3;
    const a0 = scale(leftTangent, b1);
    const a1 = scale(rightTangent, b2);
    const tmp = subtract(points[i], add(scale(first, b0 + b1), scale(last, b2 + b3)));
    c00 += dot(a0, a0);
    c01 += dot(a0, a1);
    c11 += dot(a1, a1);
    x0 += dot(a0, tmp);
    x1 += dot(a1, tmp);
  }

  const determinant = c00 * c11 - c01 * c01;
  let alphaLeft = determinant ? (x0 * c11 - x1 * c01) / determinant : 0;
  let alphaRight = determinant ? (c00 * x1 - c01 * x0) / determinant : 0;
  const epsilon = 1e-6 * segmentLength;
  if (alphaLeft < epsilon || alphaRight < epsilon) {
    alphaLeft = segmentLength / 3;
    alphaRight = alphaLeft;
  }

  return [
    first,
    add(first, scale(leftTangent, alphaLeft)),
    add(last, scale(rightTangent, alphaRight)),
    last,
  ];
};

/**
 * Finds the biggest squared distance between a fitted curve and the points
 * it was fitted to, and the point to split the range at.
 *
 * @param points - the points the curve was fitted to
 * @param curve - the four control points of the fitted Bézier
 * @param parameters - the chord-length parameter of every point
 * @returns the biggest squared error and the index of the split point
 */
const findMaxError = (
  points: Point[],
  curve: Point[],
  parameters: number[],
): { error: number; split: number } => {
  let error = 0;
  let split = points.length >> 1;
  for (let i = 1; i < points.length - 1; i += 1) {
    const point = evaluate(curve, parameters[i]);
    const current = (point.x - points[i].x) ** 2 + (point.y - points[i].y) ** 2;
    if (current > error) {
      error = current;
      split = i;
    }
  }
  return { error, split };
};

/**
 * Refines the parameter of a point against a curve with one step of the
 * Newton-Raphson iteration.
 *
 * @param curve - the four control points of the fitted Bézier
 * @param point - the point to refine the parameter of
 * @param parameter - the current parameter of the point
 * @returns the refined parameter of the point
 */
const refineParameter = (curve: Point[], point: Point, parameter: number): number => {
  const t = parameter;
  const u = 1 - t;
  const q = evaluate(curve, t);
  const q1 = add(
    add(
      scale(subtract(curve[1], curve[0]), 3 * u * u),
      scale(subtract(curve[2], curve[1]), 6 * u * t),
    ),
    scale(subtract(curve[3], curve[2]), 3 * t * t),
  );
  const q2 = add(
    scale(add(subtract(curve[2], scale(curve[1], 2)), curve[0]), 6 * u),
    scale(add(subtract(curve[3], scale(curve[2], 2)), curve[1]), 6 * t),
  );
  const difference = subtract(q, point);
  const denominator = dot(q1, q1) + dot(q2, difference);
  return denominator ? t - dot(q1, difference) / denominator : t;
};

/**
 * Refines the parameter of every interior point of a range against a
 * fitted curve, the end points keep their parameter.
 *
 * @param curve - the four control points of the fitted Bézier
 * @param points - the points the curve was fitted to
 * @param parameters - the current parameter of every point
 * @returns the refined parameter of every point
 */
const reparameterize = (curve: Point[], points: Point[], parameters: number[]): number[] =>
  parameters.map((parameter, index) =>
    index === 0 || index === points.length - 1
      ? parameter
      : refineParameter(curve, points[index], parameter),
  );

/**
 * Converts the fitted Bézier curves into cubic path segments.
 *
 * @param curves - the control points of every fitted Bézier
 * @returns the cubic path segments of the fitted curves
 */
const toSegments = (curves: Point[][]): CSegment[] =>
  curves.map((curve) => [
    "C",
    curve[1].x,
    curve[1].y,
    curve[2].x,
    curve[2].y,
    curve[3].x,
    curve[3].y,
  ]);

/**
 * Fits a range of points with cubic Bézier segments, within a tolerance.
 *
 * The range is fitted with one cubic first; when the fit is not within
 * the tolerance, the parameters are refined a few times and the fit is
 * retried, and a range that still does not fit is split at its worst
 * point and the two halves are fitted on their own.
 *
 * @param points - the points to fit, at least two of them
 * @param tolerance - the maximum distance between the result and the source
 * @returns the cubic segments of the fitted curves
 */
export const fitCubic = (points: Point[], tolerance: number): CSegment[] => {
  const error = tolerance * tolerance;
  const curves: Point[][] = [];

  const fit = (range: Point[], leftTangent: Point, rightTangent: Point): void => {
    const parameters = chordParameters(range);
    let curve = generateCurve(range, parameters, leftTangent, rightTangent);
    let maximum = findMaxError(range, curve, parameters);

    if (maximum.error <= error || range.length === 2) {
      curves.push(curve);
      return;
    }

    let currentParameters = parameters;
    for (let i = 0; i < MAX_ITERATIONS; i += 1) {
      currentParameters = reparameterize(curve, range, currentParameters);
      curve = generateCurve(range, currentParameters, leftTangent, rightTangent);
      maximum = findMaxError(range, curve, currentParameters);
      if (maximum.error <= error) {
        curves.push(curve);
        return;
      }
    }

    const split = maximum.split;
    const centerTangent = normalize(subtract(range[split - 1], range[split + 1]));
    fit(range.slice(0, split + 1), leftTangent, centerTangent);
    fit(range.slice(split), negate(centerTangent), rightTangent);
  };

  fit(
    points,
    normalize(subtract(points[1], points[0])),
    normalize(subtract(points[points.length - 2], points[points.length - 1])),
  );
  return toSegments(curves);
};
