import type {
  CubicCoordinates,
  CubicPoints,
  DeriveCallback,
  DerivedCubicPoints,
  DerivedPoint,
  DerivedQuadPoints,
  PointTuple,
  QuadCoordinates,
  QuadPoints,
} from "../types.ts";

/**
 * Tools from bezier.js by Mike 'Pomax' Kamermans
 * @see https://github.com/Pomax/bezierjs
 */

/** The sample parameters of the 32-point Gauss-Legendre quadrature. */
const Tvalues = [
  -0.06405689286260563, 0.06405689286260563, -0.1911188674736163, 0.1911188674736163,
  -0.3150426796961634, 0.3150426796961634, -0.4337935076260451, 0.4337935076260451,
  -0.5454214713888396, 0.5454214713888396, -0.6480936519369755, 0.6480936519369755,
  -0.7401241915785544, 0.7401241915785544, -0.820001985973903, 0.820001985973903,
  -0.8864155270044011, 0.8864155270044011, -0.9382745520027328, 0.9382745520027328,
  -0.9747285559713095, 0.9747285559713095, -0.9951872199970213, 0.9951872199970213,
];

/** The weights for the 32-point Gauss-Legendre quadrature. */
const Cvalues = [
  0.12793819534675216, 0.12793819534675216, 0.1258374563468283, 0.1258374563468283,
  0.12167047292780339, 0.12167047292780339, 0.1155056680537256, 0.1155056680537256,
  0.10744427011596563, 0.10744427011596563, 0.09761865210411388, 0.09761865210411388,
  0.08619016153195327, 0.08619016153195327, 0.0733464814110803, 0.0733464814110803,
  0.05929858491543678, 0.05929858491543678, 0.04427743881741981, 0.04427743881741981,
  0.028531388628933663, 0.028531388628933663, 0.0123412297999872, 0.0123412297999872,
];

/**
 * Returns the derivative points of a Bézier, one list for every order.
 *
 * @param points - the control points of the Bézier
 * @returns the derivative points of every order of the Bézier
 */
const deriveBezier = (
  points: QuadPoints | CubicPoints,
): (DerivedQuadPoints | DerivedCubicPoints)[] => {
  const dpoints = [] as (DerivedCubicPoints | DerivedQuadPoints)[];
  for (let p = points, d = p.length, c = d - 1; d > 1; d -= 1, c -= 1) {
    const list = [] as unknown as DerivedCubicPoints | DerivedQuadPoints;
    for (let j = 0; j < c; j += 1) {
      list.push({
        x: c * (p[j + 1].x - p[j].x),
        y: c * (p[j + 1].y - p[j].y),
        t: 0,
      });
    }
    dpoints.push(list);
    p = list;
  }
  return dpoints;
};

/**
 * Evaluates a Bézier at a parameter.
 *
 * @param points - the control points of the Bézier
 * @param t - the parameter to evaluate at
 * @returns the point of the Bézier at the parameter
 */
const computeBezier = (points: DerivedQuadPoints | DerivedCubicPoints, t: number): DerivedPoint => {
  // shortcuts
  /* istanbul ignore next */
  if (t === 0) {
    points[0].t = 0;
    return points[0];
  }

  const order = points.length - 1;

  /* istanbul ignore next */
  if (t === 1) {
    points[order].t = 1;
    return points[order];
  }

  const mt = 1 - t;
  let p = points as typeof points | [DerivedPoint, DerivedPoint, DerivedPoint, DerivedPoint];

  // constant?
  /* istanbul ignore next */
  if (order === 0) {
    points[0].t = t;
    return points[0];
  }

  // linear?
  /* istanbul ignore else */
  if (order === 1) {
    return {
      x: mt * p[0].x + t * p[1].x,
      y: mt * p[0].y + t * p[1].y,
      t,
    };
  }

  // quadratic/cubic curve?
  const mt2 = mt * mt;
  const t2 = t * t;
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  /* istanbul ignore else */
  if (order === 2) {
    p = [p[0], p[1], p[2], { x: 0, y: 0 } as DerivedPoint];
    a = mt2;
    b = mt * t * 2;
    c = t2;
  } else if (order === 3) {
    a = mt2 * mt;
    b = mt2 * t * 3;
    c = mt * t2 * 3;
    d = t * t2;
  }
  return {
    x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x,
    y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y,
    t,
  };
};

/**
 * Calculates the speed (derivative magnitude) of a Bezier curve at parameter `t`.
 *
 * @param derivativeFn the curve derivative function
 * @param t the sampled point ratio in `[0-1]`
 * @returns the curve speed at parameter `t`
 */
const calculateBezier = (derivativeFn: DeriveCallback, t: number): number => {
  const d = derivativeFn(t);
  const l = d.x * d.x + d.y * d.y;

  return Math.sqrt(l);
};

/**
 * Returns the total arc length of a Bezier segment.
 *
 * @param derivativeFn the curve derivative function
 * @returns the total arc length
 */
const bezierLength = (derivativeFn: DeriveCallback): number => {
  return bezierLengthAtT(derivativeFn, 1);
};

/**
 * Returns the arc length of a Bezier segment from its start point
 * up to a given `t` ratio, by integrating the curve speed `|B'(t)|`
 * over the `[0, t]` interval with Gauss-Legendre quadrature.
 *
 * @param derivativeFn the curve derivative function
 * @param t the sampled point ratio in `[0-1]`
 * @returns the arc length up to parameter `t`
 */
const bezierLengthAtT = (derivativeFn: DeriveCallback, t: number): number => {
  const z = t / 2;
  const len = Tvalues.length;

  let sum = 0;

  for (let i = 0, tMid; i < len; i++) {
    tMid = z * Tvalues[i] + z;
    sum += Cvalues[i] * calculateBezier(derivativeFn, tMid);
  }
  return z * sum;
};

/**
 * Returns the speed of a Bezier segment at a given ratio, without allocating
 * a point for it.
 *
 * The quadrature of the length samples the speed of the curve at every one of
 * its points, and a point per sample is a lot of garbage for a long path. The
 * arithmetic is the one of `computeBezier`, so the length of a curve is the
 * same.
 *
 * @param points the control points of the derivative of the curve
 * @param t the sampled point ratio
 * @returns the speed of the curve at the ratio
 */
const bezierSpeed = (points: DerivedQuadPoints | DerivedCubicPoints, t: number): number => {
  const order = points.length - 1;
  const mt = 1 - t;

  // a linear derivative, the derivative of a quadratic
  if (order === 1) {
    const x = mt * points[0].x + t * points[1].x;
    const y = mt * points[0].y + t * points[1].y;
    return Math.sqrt(x * x + y * y);
  }

  // a quadratic derivative, the derivative of a cubic
  if (order === 2) {
    const mt2 = mt * mt;
    const t2 = t * t;
    const a = mt2;
    const b = mt * t * 2;
    const c = t2;
    const x = a * points[0].x + b * points[1].x + c * points[2].x;
    const y = a * points[0].y + b * points[1].y + c * points[2].y;
    return Math.sqrt(x * x + y * y);
  }

  // any other derivative is computed the general way
  const d = computeBezier(points, t);
  return Math.sqrt(d.x * d.x + d.y * d.y);
};

/**
 * Returns the arc length of a Bezier segment from its start point
 * up to a given `t` ratio, from the control points of its derivative.
 *
 * The integration of the speed `|B'(t)|` over the `[0, t]` interval is done
 * with the Gauss-Legendre quadrature, and the speed is computed without
 * allocating a point for it.
 *
 * @param points the control points of the derivative of the curve
 * @param t the sampled point ratio in `[0-1]`
 * @returns the arc length up to parameter `t`
 */
const bezierLengthAtPoints = (
  points: DerivedQuadPoints | DerivedCubicPoints,
  t: number,
): number => {
  const z = t / 2;
  const len = Tvalues.length;

  let sum = 0;

  for (let i = 0, tMid; i < len; i++) {
    tMid = z * Tvalues[i] + z;
    sum += Cvalues[i] * bezierSpeed(points, tMid);
  }
  return z * sum;
};

/**
 * Builds the Bezier points array from a curve coordinates array.
 * @param curve cubic / quad bezier segment
 * @returns the control points of the Bézier
 */
const getBezierPoints = (curve: CubicCoordinates | QuadCoordinates): CubicPoints | QuadPoints => {
  const points = [] as unknown as CubicPoints | QuadPoints;
  for (let idx = 0, len = curve.length, step = 2; idx < len; idx += step) {
    points.push({
      x: curve[idx],
      y: curve[idx + 1],
    });
  }
  return points;
};

/**
 * Returns the arc length of a Bezier segment from its start point
 * up to a given `t` ratio, for the segment given by its coordinates.
 *
 * @param curve cubic / quad bezier segment
 * @param t the sampled point ratio in `[0-1]`
 * @returns the arc length up to parameter `t`
 */
const getBezierLengthAtT = (curve: CubicCoordinates | QuadCoordinates, t: number): number => {
  const dpoints = deriveBezier(getBezierPoints(curve));
  return bezierLengthAtPoints(dpoints[0], t);
};

/**
 * Returns the `t` parameter of a Bezier segment at which the cumulative
 * arc length equals the given `distance`, found by interval bisection.
 *
 * @param curve cubic / quad bezier segment
 * @param distance the distance along the segment in `[0, length]`
 * @returns the `t` parameter in `[0-1]`
 */
const getTAtBezierLength = (
  curve: CubicCoordinates | QuadCoordinates,
  distance: number,
): number => {
  const dpoints = deriveBezier(getBezierPoints(curve));
  const points = dpoints[0];
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 25; i += 1) {
    const mid = (lo + hi) / 2;
    if (bezierLengthAtPoints(points, mid) < distance) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
};

/**
 * Returns the length of CubicBezier / Quad segment.
 * @param curve cubic / quad bezier segment
 * @returns the length of the segment
 */
const getBezierLength = (curve: CubicCoordinates | QuadCoordinates): number => {
  const points = getBezierPoints(curve);
  const dpoints = deriveBezier(points);
  return bezierLengthAtPoints(dpoints[0], 1);
};

// Precision for consider cubic polynom as quadratic one
/** The precision threshold to consider a cubic polynomial as quadratic. */
const CBEZIER_MINMAX_EPSILON = 0.00000001;

/**
 * Returns the most extreme points in a Quad Bezier segment.
 *
 * @param A an array which consist of X/Y values
 * @returns the minimum and the maximum of the segment
 * @see https://github.com/kpym/SVGPathy/blob/acd1a50c626b36d81969f6e98e8602e128ba4302/lib/box.js#L89
 */
const minmaxQ = ([v1, cp, v2]: [number, number, number]): PointTuple => {
  const min = Math.min(v1, v2);
  const max = Math.max(v1, v2);

  /* istanbul ignore next */
  if (cp >= v1 ? v2 >= cp : v2 <= cp) {
    // if no extremum in ]0,1[
    return [min, max] as PointTuple;
  }

  // check if the extremum E is min or max
  const E = v1 - (v1 - cp) ** 2 / (v1 - 2 * cp + v2);
  // the extremum can be an end of the curve, give or take a rounding error
  return [Math.min(min, E), Math.max(max, E)] as PointTuple;
};

/**
 * Returns the most extreme points in a Cubic Bezier segment.
 * @param A an array which consist of X/Y values
 * @returns the minimum and the maximum of the segment
 * @see https://github.com/kpym/SVGPathy/blob/acd1a50c626b36d81969f6e98e8602e128ba4302/lib/box.js#L127
 */
const minmaxC = ([v1, cp1, cp2, v2]: [number, number, number, number]): PointTuple => {
  const K = v1 - 3 * cp1 + 3 * cp2 - v2;

  // if the polynomial is (almost) quadratic and not cubic
  /* istanbul ignore next */
  if (Math.abs(K) < CBEZIER_MINMAX_EPSILON) {
    if (v1 === v2 && v1 === cp1) {
      // no curve, point targeting same location
      return [v1, v2] as PointTuple;
    }

    return minmaxQ([v1, -0.5 * v1 + 1.5 * cp1, v1 - 3 * cp1 + 3 * cp2]);
  }

  // the reduced discriminant of the derivative
  const T = -v1 * cp2 + v1 * v2 - cp1 * cp2 - cp1 * v2 + cp1 * cp1 + cp2 * cp2;

  // if the polynomial is monotone in [0,1]
  if (T <= 0) {
    return [Math.min(v1, v2), Math.max(v1, v2)] as PointTuple;
  }
  const S = Math.sqrt(T);

  // potential extrema
  let min = Math.min(v1, v2);
  let max = Math.max(v1, v2);

  const L = v1 - 2 * cp1 + cp2;
  // check local extrema
  for (let R = (L + S) / K, i = 1; i <= 2; R = (L - S) / K, i++) {
    // istanbul ignore next
    if (R > 0 && R < 1) {
      // if the extrema is for R in [0,1]
      const Q =
        v1 * (1 - R) * (1 - R) * (1 - R) +
        cp1 * 3 * (1 - R) * (1 - R) * R +
        cp2 * 3 * (1 - R) * R * R +
        v2 * R * R * R;
      if (Q < min) {
        min = Q;
      }
      if (Q > max) {
        max = Q;
      }
    }
  }

  return [min, max] as PointTuple;
};
/** The tools for Bezier curve computation. */
const bezierTools = {
  bezierLength,
  bezierLengthAtT,
  calculateBezier,
  CBEZIER_MINMAX_EPSILON,
  computeBezier,
  Cvalues,
  deriveBezier,
  getBezierLength,
  getBezierLengthAtT,
  getBezierPoints,
  getTAtBezierLength,
  minmaxC,
  minmaxQ,
  Tvalues,
};

export {
  bezierLength,
  bezierLengthAtT,
  bezierTools,
  calculateBezier,
  CBEZIER_MINMAX_EPSILON,
  computeBezier,
  Cvalues,
  deriveBezier,
  getBezierLength,
  getBezierLengthAtT,
  getBezierPoints,
  getTAtBezierLength,
  minmaxC,
  minmaxQ,
  Tvalues,
};
