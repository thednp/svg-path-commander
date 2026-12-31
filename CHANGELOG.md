# Changelog

## [2.4.6] - 2026-12-31

### Fixed

- `getPathArea()` closes every open sub-path with a straight line back to its start, the way the browser fills an open path — the area was the shoelace sum of the drawn segments alone, so the answer missed the closing line and changed with the position of the path, and `getDrawDirection()` could flip an open path by moving it. An open square answers its full area now, every sub-path is closed on its own, and a straight line still has no area.
- `getPathBBox()` keeps both ends of a curve next to its extrema — the extremum of a quadratic replaced one of the two ends of the range whenever it coincided with the other end (a control point aligned with the start or the end point), so the box of a quadratic — or of the cubic converted from one — dropped the far end and did not contain the curve. The box spans the two ends and the extrema now.
- `pathsIntersection()` counts every intersection once, whichever path comes second — a moveto of the second path fell through to the comparison with the last curve of the previous sub-path, so the intersections of that curve were counted twice and the answer depended on the order of the two paths. A moveto draws nothing and is skipped now:
  ```js
  SVGPathCommander.pathsIntersection("M-10 25H310", "M0 0H100V50H0ZM200 0H300V50H200Z", true);
  // => 4 — the same count in both orders
  ```
- `equalize()` keeps the points of an open path in place — the alignment rotated the second path onto the first one even when the path was open, and the rotation shifts the sequence of the points, so the first point of the result was not the first point of the source and the morph moved the start of an open path. An open path is aligned only when its start and its end coincide now; a closed path rotates as before.
- `equalize()` leaves a sub-path that only has a moveto out of the matching — a moveto without anything drawn after it was paired with a real contour, and the equalization threw because a single point cannot be split. The empty sub-path is dropped from the classification now, so the result is the equalization of the contours that draw something.
- `getPolyPath()` accepts the `points` of a polygon or a polyline separated by more than one character — a comma followed by a space, two spaces or a newline left an empty entry between the numbers, the entry became a zero and every coordinate after it shifted, so `points="0, 0 100, 0"` drew the wrong shape. The runs of separators are collapsed now.
- `getEllipsePath()` follows the auto rules of the radius of the `<ellipse>` element — a missing `rx` fell back to zero and a missing `ry` to that zero, so `<ellipse ry="5">` answered a path with no size. A missing radius takes the value of the other one now, the same rule `getRectanglePath()` follows for the `<rect>` element, and an explicit zero still answers no shape.

### Performance

- `splitCubicSegment()` allocates nothing per split — the de Casteljau interpolation built a point tuple for every one of its six midpoints; the coordinates are interpolated as scalars now, with the same result. The splitter is the hot path of the resampler, so the `arcLength` strategy of a morph allocates a fraction of what it did.

### Changed

- The browser bundle is an IIFE instead of a UMD — `dist/index.min.js` still exposes the global `SVGPathCommander` for a `<script>` tag and the `browser` field of `package.json` is unchanged, but the bundle carries no module-system wrapper anymore.

## [2.4.5] - 2026-12-29

### Fixed

- `pathToCurve()` and `transformPath()` give an `S` that follows an `A` the control point the spec defines — the shorthand reflects the previous control point only after `C`, `S`, `Q` or `T`, but an arc is converted to one or more cubic Béziers first, so the converted arc looked like a `C` and the `S` reflected the control point of the converted arc, bending the shape. The first control point of the `S` is the current point now — in the curve conversion, in the 2D transform and in the 3D projection alike, across every cubic a long arc is split into — so a transform keeps the shape of the source:
  ```js
  SVGPathCommander.pathToCurve("M0 0A10 10 0 0 1 20 0S40 30 50 0");
  // the S becomes ["C", 20, 0, 40, 30, 50, 0] — the current point (20, 0)
  // is the first control point, not a reflection
  ```
- `simplifyPath()` keeps the straight sides of a path with curves within the tolerance — the straight segments and the close segment were sampled only at their ends, so a cubic fitted over a flat side could depart from it by more than the tolerance (the flat sides of a rounded rectangle, including a side closed by the `Z` segment). The lines are sampled along their length when the samples are fitted with curves; a path of straight lines only keeps the ends-only sampling, so its simplification is unchanged.

### Performance

- `boundingBoxIntersect()` allocates nothing per call — the test probed the eight corners of the two boxes with a point tuple built for every probe; the ranges are compared directly now, with the same answer.

### Changed

- The npm package is built with Vite+ 1.12.0, the vendored SvgPath benchmark harness was updated and the benchmark tables were refreshed with the measurements of 2026-12-27.

## [2.4.4] - 2026-12-20

### Fixed

- The morphing tools compute the winding of a path from its exact area (`getPathArea()`) instead of
  the area of the polygon sampled from the segment endpoints — `equalizeSegments()`,
  `equalizePaths()` and `classifyPaths()` no longer misread paths with arc commands as degenerate, so
  an arc-drawn circle keeps its draw direction against a rounded rectangle, and a contour with a hole
  is classified as the inner path of its arc outer.
- `equalizeSegments()` only reverses a pair of paths with opposite and non-zero windings, so a
  collapsed path with no area keeps the winding of the other path instead of flipping it.
- `getPathSplits()` distributes the requested splits across zero-length segments, so equalizing a
  collapsed path reaches the target segment count instead of warning and throwing.

### Changed

- The npm package is built and tested with Vite+ 1.11.1, Playwright 1.66.1 and TypeScript 7.1.2, the
  CI workflows run `vp check`, `vp pack` and `vp test`, and the redundant npm scripts (`format`,
  `lint`, `bench`, `fix:ts`, `lint:ts`, `check:ts`) were removed — the benchmark runs with
  `vpx ./scripts/bench.js`.
- The morphing demo loads a random pair of paths on every visit (random path 1 morphs into random
  path 2) and a Random button regenerates the pair from the demo shapes.
- The demo pages load [bootstrap.native](https://github.com/thednp/bootstrap.native) 5.2.0, describe
  their tooltips with the `title` attribute and ship the tooltip styles, so the tooltips now render
  and position properly on every page.

## [2.4.3] - 2026-12-06

- Removed deno/jsr from docs.

## [2.4.2] - 2026-12-06

- No changes, just confirm truested publishing.

## [2.4.1] - 2026-12-06

### Changed

- The npm package is built and tested with Vite+ 1.9.0 and Vitest 5.1.2 — the build and test configuration now lives in `vite.config.ts`, and the package depends on `@thednp/dommatrix` `^3.1.7`. The public path API and the `svg-path-commander` and `svg-path-commander/util` entry points are unchanged.
- The benchmark tables were refreshed with the measurements of 2026-12-06.

### Removed

- JSR publication and the Deno-specific manifests and tasks were removed — the release workflow now publishes to npm only.

## [2.4.0] - 2026-11-23

### Breaking

- The parser rejects a path that does not begin with a moveto command — `parsePathString()` relabelled the first segment of every path as an `M`, whatever it was, without touching its parameter list, so `"h10"` became `[["M",10]]` and `"C1 2 3 4 5 6"` became `[["M",1,2,3,4,5,6]]`; the damage downstream was silent and numeric (`getPathBBox("h10")` answered a box with a `NaN` height, `getTotalLength("A5 5 0 0 1 10 10")` answered zero for an arc that is 15.7 units long). The rewrite was written for one case — the leading relative moveto of PR #49, which is a pair of absolute coordinates — and it was over-generalised to every first command. The leading `m` is rewritten and every other first command is rejected with a `TypeError`, for a path string and for a path array alike, so the parser agrees with `isValidPath()` and with the SVG spec, where a path that does not begin with a moveto is in error:
  ```js
  SVGPathCommander.parsePathString("m10 10");
  // => [["M", 10, 10]] — the leading relative moveto is a pair of absolute coordinates
  SVGPathCommander.parsePathString("L10 10");
  // => TypeError: SVGPathCommanderError: path data must begin with a moveto command
  ```
- `segmentToCubic()` returns a `PathSegment` — the function declared that it returns an `MSegment` or a `CSegment`, but it returns every other segment unchanged: the smooth cubic, the smooth quadratic, the horizontal and the vertical lineto fall through to the last line of the function. The declaration was a lie that the cast at that line told the type system to believe.
- `resamplePath()` returns a `PathArray` — a multi-subpath result holds one `M` command for every source sub-path, so the narrower `MorphPathArray` type could not describe the result. The single-subpath helper keeps its morph-specific type.
- `equalize()` and `equalizePaths()` return `PathArray` tuples — a multi-subpath result holds one `M` command for every matched contour, so the narrower `MorphPathArray` type could not describe the result. `equalizeSegments()` keeps its morph-specific type because it only accepts single-subpath paths.
- `fixPath()` returns the fixed path instead of `void` — the helper documents that it removes an unnecessary closing segment, but `parsePathString()` clones an array input, so the old in-place splice never reached the caller's array and the return value was `undefined`. The helper now returns a fixed copy and leaves the source path unchanged; `equalizeSegments()` consumes that copy, so the redundant `Z` is actually removed before equalization.
- The morphing tools preserve input closure by default instead of leaving the result open — every closed contour now retains its `Z` command, open paths stay open, and a closed/open pair is closed on both sides to keep the commands compatible. Pass `close: false` to restore the previous open-result behavior.

### Added

- `offsetPath()` — the offsetting of a path along its normals: the path is sampled along its length, every sample is shifted along the normal of the path, and the result is a path of straight lines. The `side` option is literal — the left side is the left normal of the direction of travel, the same normal `getPropertiesAtLength()` returns — and the `both` side is the outline of the stroke, the band between the two sides of the path:
  ```js
  SVGPathCommander.offsetPath("M0 0L100 0", 10);
  // => [["M", 0, 10], ["L", 100, 10]]
  SVGPathCommander.offsetPath("M0 0L100 0", 10, { side: "both" });
  // => [["M", 0, 10], ["L", 100, 10], ["L", 100, -10], ["L", 0, -10], ["Z"]]
  ```
- The offset accepts the `join` option (`"miter"`, the default, `"bevel"` or `"round"`), the `miterLimit` option (the ratio of the miter length to the offset distance, `4` by default), the `cap` option (`"butt"`, the default, `"square"` or `"round"`), the `steps` option (the number of the intervals a curve is sampled with, `16` by default) and the `precision` option (the number of the decimals of the result, `4` by default). The defaults are the initial values of the SVG presentation attributes.
- `SVGPathCommander#offset(distance, options)` — the instance method of the offset, the counterpart of `simplify()`:
  ```js
  new SVGPathCommander("M0 0L100 0").offset(10).toString();
  // => "M0 10L100 10"
  ```
- `joinPath()` — the joining of two paths into a single path with two sub-paths:
  ```js
  SVGPathCommander.joinPath("M0 0L100 0", "M0 100L100 100");
  // => [["M", 0, 0], ["L", 100, 0], ["M", 0, 100], ["L", 100, 100]]
  ```
- `reverseSubPath()` — the reversing of one sub-path of a path, the other sub-paths are left untouched:
  ```js
  SVGPathCommander.reverseSubPath("M0 0L100 0ZM0 100L100 100", 1);
  // => [["M", 0, 0], ["L", 100, 0], ["Z"], ["M", 100, 100], ["L", 0, 100]]
  ```
- `SVGPathCommander#join(path)` and `SVGPathCommander#reverseSubPath(index)` — the instance methods of the two, chainable like the rest of the class API
- `isPointInPath()` — the hit test of a filled shape: the path is flattened into polygons and the point is tested against them with the `nonzero` or the `evenodd` fill rule, the two rules of the SVG `fill-rule` attribute:
  ```js
  SVGPathCommander.isPointInPath("M0 0L100 0L100 100L0 100Z", { x: 50, y: 50 });
  // => true
  SVGPathCommander.isPointInPath(
    "M0 0L100 0L100 100L0 100ZM25 25L75 25L75 75L25 75Z",
    { x: 50, y: 50 },
    {
      fillRule: "evenodd",
    },
  );
  // => false — the inner square is a hole with the evenodd rule
  ```
  A point on the boundary of the shape is inside of it, the way the browser answers it with `isPointInFill()`, and the curves of the path are approximated with chords, so the answer can differ from the exact geometry for the points that are within the `tolerance` (0.1 by default) of the boundary of a curve.
- `SVGPathCommander#isPointInPath(point, options)` — the instance method of the hit test, the counterpart of `isPointInStroke()`
- `isPointInStroke()` accepts the `width` option — the tool answered whether a point is _on_ the path, which is the path itself and not the band a stroke paints around it, so the hit test of a stroked shape was impossible. With a width the stroke is the band around the path: the point is in the stroke when it is at most half the width away from the path. The ends of an open path are treated as if the stroke had round caps:
  ```js
  SVGPathCommander.isPointInStroke("M0 0L100 0", { x: 50, y: 5 });
  // => false — the point is not on the path
  SVGPathCommander.isPointInStroke("M0 0L100 0", { x: 50, y: 5 }, { width: 10 });
  // => true — the point is inside the stroke
  ```
  The answer without a width is the same as before, so the change is additive.

### Fixed

- `equalize()` preserves the input closure by default — closed contours keep their `Z` command through both strategies, including every contour of a multi-subpath result, so the final morph frame no longer acquires a spurious open-path join. Open inputs stay open, a closed/open pair is closed on both sides to keep the commands compatible, and `close: false` remains the explicit opt-out
- Multi-subpath morphing matches outer contours only to outer contours and holes only to holes — an unmatched contour collapses at its own centroid instead of taking the opposite fill role, so target holes no longer disappear in the intermediate frames
- Morph rotation scores every corresponding coordinate, including Bézier control points, instead of scoring only the endpoints — the arc-length strategy no longer chooses a rotation with matching vertices but twisted curve handles
- `getPathBBox()` and `arcTools.getArcBBox()` answer the bounds of an arc correctly — the bounds were computed from the end point of the arc and the extrema of the ellipse, so the **start point of the arc was dropped** and the box of an arc did not contain the arc:
  ```js
  SVGPathCommander.arcTools.getArcBBox(0, 0, 50, 50, 0, 0, 1, 50, 50);
  // => [50, 50, 50, 50] — the start point (0, 0) was gone
  ```
  An extremum of the ellipse is on the arc when its angle is in the swept interval, and that was decided with two probe points inside the arc, so an extremum **between the probes and the end of the arc** was missed as well:
  ```js
  SVGPathCommander.getPathBBox("M-40 -20A10 10 30 0 0 -30 -40");
  // => x2: -30 — the rightmost point of the arc is at -23.82
  ```
  The bounds are the two end points and the extrema the sweep covers now. A degenerate arc — the same start and end point, which the spec omits — answers the box of its single point instead of the box of the ellipse, and an arc with a zero radius answers the box of the straight line to its end point, like the length does.
- The arc queries answer numbers for arcs whose ends are diametrically opposite — the cosine of the angle between the two ends of a diameter can land a hair outside of the `[-1-1]` range, and `acos()` of a value under `-1` is `NaN`, so the sweep of the arc was `NaN` and so were the length, the point at a length and the frame at a length:
  ```js
  SVGPathCommander.getTotalLength("M-40 -20A10 10 30 0 0 -30 -40");
  // => NaN
  ```
- `getRectanglePath()` builds the rounded corners of a rectangle with **elliptical arcs**, like the spec of the `<rect>` element — the corners were smooth cubic segments, and the reflected control point of a smooth cubic follows a line command, so it collapsed to the current point and the corner was a cusp: the length of the rectangle was 0.22 % too long and its area was 0.12 % too big
- `getRectanglePath()` follows the auto rules of the radius of the corners — a missing `rx` takes the value of `ry` and a missing `ry` takes the value of `rx`, so a `<rect ry="10">` is a rounded rectangle now; an explicit zero still disables the rounding and a radius bigger than half of the size of the rectangle is clamped to it
- `isMultiPath()` answers `false` for an empty or a malformed path array instead of throwing — `isPathArray()` rejects an empty array, so the predicate fell through to its `TypeError` and `equalize("", "")` and `equalizePaths("", "")` failed with "expected string or PathArray" for an input that is a path; a malformed segment is now answered `false` too, as the 2.3.6 entry of `isPathArray()` promised, and only a value that is not a path at all throws
- `getPropertiesAtPoint()`, `getClosestPoint()` and `isPointInStroke()` now find the closest point on the closing segment of a closed sub-path of a **multi-subpath** path — the coarse scan of the path samples the start of a closed sub-path twice, once at the start of the sub-path and once at the end of its closing segment, and it kept the first of the two equally close samples, so the refinement walked away from the closing segment and the point was reported at the distance of the start of the sub-path:
  ```js
  SVGPathCommander.getPropertiesAtPoint("M0 0L100 0L100 100L0 100ZM50 50L150 50", { x: 0, y: 1 });
  // => { closest: { x: 0, y: 1 }, distance: 0, segment: { segment: ["Z"], … } }
  ```
  The scan now collects the local minima of the distance and the search refines around every one of them, so a path that passes near the point more than once is searched at every one of those places. A path that runs at a constant distance from the point — a circle around it — has no minimum, and the noise of the samples is not read as one.
- `getPropertiesAtPoint()`, `getClosestPoint()` and `isPointInStroke()` now find the closest point on the closing segment of a closed path — the search starts at the beginning of the path and walks towards the end, so it could not walk over the end of a path that ends where it starts, and a point on the closing segment was reported at the distance of the start of the path:
  ```js
  SVGPathCommander.getPropertiesAtPoint("M0 0L100 0L100 100L0 100Z", { x: 0, y: 1 });
  // => { closest: { x: 0, y: 1 }, distance: 0, segment: { segment: ["Z"], … } }
  ```
  The length table of the path knows whether the path is a loop now, and the search walks over the end of a loop the way it walks over the end of a segment.
- `resamplePath()` resamples every sub-path on its own instead of flattening a multi-subpath path into one continuous polyline — the old implementation ignored the break between two sub-paths, so the result connected the body of an icon to its eyes and destroyed the shape. The `count` option is the number of points of every sub-path now, and the result keeps one `M` command for every source sub-path:
  ```js
  SVGPathCommander.resamplePath("M0 0L10 0M20 0L30 0", 2);
  // => [["M", 0, 0], ["L", 10, 0], ["M", 20, 0], ["L", 30, 0]]
  ```
- The `arcLength` strategy no longer bulges across the joints of the source path — the resampler fitted one cubic to a span that could cross several source segments, so the fitted curve departed from the source by as much as 0.456 units on the demo shapes. Each span is now the exact de Casteljau sub-curve of the source, and every source segment boundary is an arc-length knot, so the corners and the shape of the source are preserved.
- The `arcLength` strategy keeps every sub-path separate and complete — the number of points is chosen for each sub-path, the source segment boundaries are kept whenever the requested count allows it, and an explicitly under-sampled sub-path uses the documented best-effort fallback instead of dropping geometry.
- Multi-subpath morphing no longer drops an outer contour or a hole — outer contours only match outer contours and holes only match holes. The paths are reversed as whole paths, so the outer/hole relationships are preserved, and an unmatched contour receives a placeholder at its own centroid instead of taking the opposite fill role. All 42 ordered pairs of the demo shapes now keep their geometry and topology with both the `segment` and the `arcLength` strategy.
- `getPropertiesAtPoint()`, `getClosestPoint()` and `isPointInStroke()` no longer report a materially wrong distance on a very long path — the refinement precision had a relative floor, so a narrow curve feature could be missed on a path of millions of units. The refinement is now capped at an absolute precision of `1e-6` length units.
- The exact straight-segment projection no longer replaces a nearer result with a slightly farther tie, and a zero-length moveto point is considered as a point projection. The returned segment metadata now belongs to the same measured segment as the reported closest point, including at moveto and closing-segment boundaries.
- `getPropertiesAtPoint()`, `getClosestPoint()` and `isPointInStroke()` no longer miss the closest point of a path shorter than the old 8-unit scan step — the coarse scan is scaled with the length of the path, the end of the path is sampled explicitly, and a straight segment is answered with the exact projection of the query point:
  ```js
  SVGPathCommander.getPropertiesAtPoint("M7.759 2.722L12.968 3.144L5.288 5.065", {
    x: 1.083779092102759,
    y: 3.890545689621021,
  }).closest;
  // => { x: 5.288, y: 5.065 }
  ```

### Performance

- `parsePathString()` is **1.8x** faster on a 4 000 segment path (1.75 ms -> 0.95 ms) — the parser looked the number of the parameters of a command up in an object, by the lowercased command, for every segment it scanned; the lookup is now by character code, and the command is not lowercased twice per segment. The parser answers the same paths and the same errors.
- `normalizePath()` is **1.8x** faster on a 4 000 segment path (0.37 ms -> 0.21 ms) — the normalized segment was built with three arrays (a copy of the values, a map over them and a concatenation), and the map was computed for every segment, including the ones that never used it; the segment is now built in one pass. `optimizePath()` and `reversePath()` normalize a path too and get faster with it.
- `optimizePath()` is **2.3x** faster on a 4 000 segment path (4.1 ms -> 1.8 ms) — the rounded segment was built with three arrays (a copy, a map and a concatenation) and the absolute and the relative form of a segment were compared by building their strings; the rounded segment is now built in one pass and the length of the string of a segment is computed without building it. The optimizer answers the same paths.
- `getPropertiesAtPoint()`, `getClosestPoint()` and `isPointInStroke()` measure the path **once** — the search built a length table from a normalized copy of the path and then asked `getPropertiesAtLength()` for the segment at the answer, which measured the path a second time; the length table is now built from the shared measure pass, so the normalization and the second measurement are gone: **1.5x** faster on a 4 000 segment path (3.3 ms -> 2.2 ms), with the same answers — the two implementations agree on every path of a 1 000 case random corpus
- The length queries are much faster — `getTotalLength()` is **4x** faster on a path of 4 000 lines (1.3 ms -> 0.3 ms) and **2.3x** faster on a path of 4 000 curves (3.5 ms -> 1.5 ms), and `getPropertiesAtLength()` is **2.7x** faster on the lines (0.9 ms -> 0.3 ms) and **2.3x** faster on the curves (3.7 ms -> 1.6 ms). The measure pass copied every absolute segment, sliced the end point of every segment into a throw-away array and read the parameters of a segment with an array destructuring, which allocates an iterator for every segment; the parameters are read directly now and the copy is gone. The length of a line is computed without the two point arrays it needed, and the quadrature of the length of a curve computes the speed of the curve without a point per sample. The answers are the same: a differential harness over 2 000 random paths answers the same lengths, the same points and the same frames, bit for bit
- The closest point search builds one set of measures instead of two — the length table held a copy of every measure of the path, with the geometry of the measure in it; the table holds the measures of the path now, so a search of a 4 000 segment path is **1.5x** faster (1.7 ms -> 1.2 ms)

### Changed

- The demo in `docs/` covers the features of 2.4.0 — the process page has the simplification, the offsetting, the join, the reverse of a single sub-path, the hit test of the filled shape and of the stroke, and the frame at a length, and the morphing page has the resampling and the `equalize()` facade with its strategy and its point count
- The simplification tolerance of the demo is a percentage of the source shape's diagonal and the absolute tolerance is printed with the result — the old fixed value of `1` unit was about 6 % of a 16-unit icon and could destroy a small shape. The library API keeps its absolute tolerance in units
- `splitPath()`, `simplifyPath()` and `getPropertiesAtLength()` no longer add an implicit moveto to a path that does not begin with one — the parser rejects such a path now, so the three of them have nothing left to paper over
- `transformPath()` no longer keeps a leading relative moveto relative — the parser rewrites it as an absolute one, which is the same pair of coordinates
- The `svg-path-commander/util` entry holds every standalone tool, including the morphing and intersection engines; the package and JSR exports maps expose only the main entry and the utility entry
- Rebuilt `dist` and `docs` bundles

### Known limitations

- The offset of a path is not cleaned up: an offset distance larger than the local radius of curvature of the path produces a self-crossing curve, and an inner offset that overlaps itself is not trimmed. The removal of the self-intersections needs a polygon clipping pass, and it is not part of this release.
- A multi-subpath morph fallback that pairs an outer contour with a hole keeps their opposite winding, so that pair can interpolate with a twist. Matched contours are never reversed independently because reversing a hole on its own would change the fill topology of the path; the paths are reversed as whole paths instead.

## [2.3.6] - 2026-11-20

### Added

- `getPropertiesAtLength()` returns the frame of the path at the given length — the `point` at that length, the unit `tangent` vector, the unit `normal` vector (the left normal of the tangent) and the `angle` of the tangent in degrees; the result is the union of the segment metadata and the frame, so the existing destructuring of `{ segment, index, length, lengthAtSegment }` keeps working
- `SVGPathCommander#getPropertiesAtLength(length)` — the instance method of the frame, the counterpart of `getPointAtLength()`:
  ```js
  new SVGPathCommander("M0 0L100 0").getPropertiesAtLength(50);
  // => { segment: ["L", 100, 0], index: 1, length: 100, lengthAtSegment: 0,
  //      point: { x: 50, y: 0 }, tangent: { x: 1, y: 0 },
  //      normal: { x: 0, y: 1 }, angle: 0 }
  ```
- `simplifyPath()` — the curve-preserving simplification of a path: straight-line runs are reduced with Douglas-Peucker and curve runs are fitted with adaptive Schneider cubic Béziers. Arcs and original curves are retained whenever fitting would not reduce the segment count, and every source sub-path and closure is preserved:
  ```js
  SVGPathCommander.simplifyPath("M0 0L10 0L20 0L30 0", 1);
  // => [["M", 0, 0], ["L", 30, 0]]
  ```
- `SVGPathCommander#simplify(tolerance)` — the instance method of the simplification, the counterpart of `normalize()`:
  ```js
  new SVGPathCommander("M0 0L10 0L20 0L30 0").simplify(1).toString();
  // => "M0 0L30 0"
  ```
- `equalize()` — the recommended entry point for morphing two paths: it picks the right strategy for the paths, aligns their points and normalizes their winding, so the two paths hold the same number of segments of the same type:
  ```js
  const [eq1, eq2] = SVGPathCommander.equalize("M0 0L100 0L50 100Z", "M0 0L100 0L100 100L0 100Z", {
    strategy: "arcLength",
  });
  // eq1.length === eq2.length === 6 — ready for morphing
  ```
- `resamplePath()` — the resampling of a path to a given number of points, distributed along its length: the source segment boundaries and corners are points of the result too when the requested count allows it, so the shape of the path keeps its vertices:
  ```js
  SVGPathCommander.resamplePath("M0 0L100 0L100 100", 3);
  // => [["M", 0, 0], ["L", 100, 0], ["L", 100, 100]]
  ```
- `equalizeSegments()` and `equalizePaths()` accept the `strategy` option — `segment` (the default) splits the segments of the paths, so the points of the result are the points of the paths, while `arcLength` distributes the result points along the path length and keeps the source segment boundaries and corners when the requested count allows it
- `equalizeSegments()` and `equalizePaths()` accept the `align` option — the points of the second path are rotated onto the points of the first one by default, `align: false` keeps them where they are
- `equalizeSegments()` and `equalizePaths()` accept `reverse: "auto"` — the path that is reversed is the one that leaves the two paths closest to each other, instead of always the second one
- `equalizeSegments()` and `equalizePaths()` accept the `mode: "line"` option — the result of the equalization is a polyline, even when the paths hold curves

### Fixed

- `samplePolygon()` no longer throws on a quadratic segment — the winding of a path with a `Q` segment could not be read, so the equalization of such a path failed with `path command "Q" is not supported`
- `getPointAtLength()` no longer jumps to the end of a zero radius arc — the SVG spec treats a zero radius as a straight line to the end point, and the length of such an arc was already measured that way, but the point lookup returned the end point for every distance along it
- `reversePath()` no longer corrupts the geometry of a `T` segment — a reversed `T` was emitted as the `T` shorthand whenever the original predecessor was not a `Q`/`T`, but in the reversed path the predecessor of a segment is its original _successor_, so when that successor was a `Q` the shorthand reflected the `Q`'s control point instead of the `T`'s own control point and silently changed the curve; e.g. `M0 0L10 0T20 20Q30 30 40 40` was off by up to 21 units — the shorthand is now kept wherever it is provably safe and falls back to an explicit `Q` otherwise
- `arcToCubic()` no longer produces `NaN` control points for a zero radius arc — the SVG spec treats a zero radius as a straight line to the end point, which is what the conversion produces now
- `getArcLength()` measures a zero radius arc as the straight line to its end point, the same as `getPointAtArcLength()` already did
- `arcToCubic()` uses the absolute value of a negative radius, as the spec says — the converted curve used to be a different shape than the arc it came from, and the length of `pathToCurve(arc)` was 7.4 % off the length of the arc itself
- `getPathSplits()` no longer hangs when the target cannot be reached — a target below the segment count, a fractional target and a non-finite target all made the adjustment loop wrap around forever (the hang was live: `getPathSplits([['M',0,0],['L',10,0],['L',20,0]], 2)` never returned); the target is now clamped to the segment count, fractional targets are floored and non-finite targets are rejected with a `TypeError`
- `equalizeSegments()` and `equalizePaths()` no longer mutate the module level defaults — the options of the first call were written into the defaults object, so every later call without options inherited them (`mode: "curve"` leaked, and so did `reverse: false`, which `equalizePaths()` passes for every matched subpath pair and which permanently disabled the winding normalisation of every later `equalizeSegments()` call — two paths with an opposite winding were then morphed without being aligned)
- Empty input has a defined contract everywhere — `getPathBBox([])` returns a zeroed bounding box, `getPointAtLength([], 10)` returns `{ x: 0, y: 0 }`, `isClosedPath([])` returns `false`, `getPropertiesAtPoint([])` returns `{ closest: { x: 0, y: 0 }, distance: Infinity }`, `getSegmentOfPoint([])` returns `undefined`, `isPointInStroke([])` returns `false`, `getClosestPoint([])` returns `{ x: 0, y: 0 }`, `getPropertiesAtLength([])` returns a synthetic `["M", 0, 0]` segment and `isValidPath("   ")` returns `false`; `getPathBBox()` was the worst of them — the guard tested the truthiness of the _input_, so an empty array (which is truthy) slipped through and the result was `{ x: Infinity, y: Infinity, x2: -Infinity, cx: NaN }`
- `getPropertiesAtLength()` no longer returns `undefined` for a negative distance (which made `getSegmentAtLength(path, -5)` throw) — a negative distance takes the same early return as a distance of zero
- A malformed segment (`[[]]`, `[[1, 2, 3]]`) now throws a descriptive `TypeError` naming the offending index, instead of "Cannot read properties of undefined" from deep inside the iterator
- `roundPath()` no longer modifies the caller's array — it returned the caller's own array with the segments replaced in place
- `transformPath()` no longer writes the default origin into the caller's transform object, where it was the _same array_ as `SVGPathCommander.options.origin` — a caller who mutated the origin they passed in corrupted the library's global default for the rest of the process
- `getSVGMatrix()` falls back to the default origin instead of throwing "origin is not iterable"
- `splitLineToCount()` splits a line into equal lengths — the breakpoints were computed from the _original_ start point, so a 90 unit line split in three became 30, 15 and 45 units long; this is the point distribution `equalizeSegments()` is built on, so an edge split in ten used to bunch its points at the start instead of spreading them evenly
- `matchPaths()` no longer destroys the caller's arrays — it sorted them in place and emptied them with `shift()`
- `splitPath()` no longer drops the segments before the first `M` and always returns absolute segments, as its docstring promises
- `isPathArray()` — and with it `isMultiPath()`, `isAbsoluteArray()` and `isRelativeArray()` — answers `false` for a malformed segment instead of throwing
- `projection2d()` no longer returns `Infinity` or `NaN` when the relative position has no `z` — the guard `Math.abs(originZ) / Math.abs(relativePositionZ) || 1` returns `Infinity` for a zero denominator, and `Infinity` is truthy, so the fallback never applied
- `classifyPaths()` no longer inverts outer and inner paths — the classification was purely `signedArea > 0 ? outer : inner`, but in the SVG coordinate system (y pointing down) the usual outer contour has a _negative_ signed area, so a square and its hole both came back as holes; a path is now an inner path when another path of the same set contains it, which does not depend on the winding at all
- The parser accepts a leading zero again (`M09 09`) — the SVG path grammar defines a number as a digit sequence and every browser accepts it; the rejection came from a borrowed Esprima rule that belongs to the JavaScript numeric literal grammar
- The parser rejects a number it cannot represent (`M1e999 0`) with a descriptive `TypeError`, instead of parsing it into an infinite coordinate that propagated into every length, bounding box and transformation
- `pathToAbsolute()` absolutizes a leading relative moveto — the SVG spec says "If a relative moveto (m) appears as the first element of the path, then it is treated as a pair of absolute coordinates", but `absolutizeSegment()` returned the first segment untouched
- `getPolyPath()` drops an incomplete point pair instead of producing a segment with an `undefined` coordinate
- `getSegmentAtLength(path, Infinity)` clamps to the last segment like every other out of range distance, instead of returning the first one
- An explicit `origin: [x, y, 0]` is no longer overwritten by the instance origin — `originZ || cz` treated a zero as missing
- A non numeric transform value is ignored instead of being stored as `NaN` — `typeof Number(v) === "number"` is true for every value

### Performance

- `getPropertiesAtLength()` no longer measures the path O(n²) times — it truncated the path and called `getTotalLength()` on the truncated copy once per segment; it now reads the shared measure table and picks the segment with one scan: **16.7x** faster at 200 segments and **514x** at 4 000 (1 105 ms -> 2.15 ms)
- `getPropertiesAtPoint()` and `getPointAtLength()` are served from a length table — every sample of the closest point search walked the whole path from the start, so the search was quadratic: **21.5x** faster at 50 segments and **489x** at 1 600 (615 ms -> 1.26 ms)
- `getPropertiesAtPoint()` no longer normalizes the path again for every sample of its search — **2.7x - 3.1x** faster
- `getRotatedPath()` no longer materialises a copy of the path for every possible start segment — at 4 000 segments the search needed 145 MB of heap for the copies alone and 933 ms; it now needs 2 MB and 3 ms
- `getDrawDirection()` converts the path to a curve once instead of twice — **1.78x** faster on a 6 000 segment path (12.80 ms -> 7.19 ms)
- The parser no longer builds a 25 element array for every character it reads — **5.47x** faster (20.55 ms -> 3.75 ms per 1 000 000 calls)

### Changed

- The `mode` option of `equalizeSegments()` accepts `"line"` — the option was documented but not implemented: a `"line"` mode fell through to the curve branch, so the result of the equalization always held cubic segments
- The frame of `getPropertiesAtLength()` shares one `t` ratio between the point and the tangent — the point and the frame are computed from the very same spot on the curve, which is **1.9x - 3.7x** faster than looking both up separately
- The Douglas-Peucker simplification splits a range at its worst point _and_ in its middle when the worst point sits at the edge of the range — a split at the edge alone makes the recursion as deep as the range is long, which was quadratic on a path that alternates between two sides of a line: a 4 000 curve path went from **1 090 ms** to **17 ms**, and the result keeps the same shape within the tolerance
- `getTotalLength()` and `getPathSplits()` now share one length measurement pass — `measureSegments()` yields the length of every segment together with the length accumulated before it, so the two can no longer disagree and `getPathSplits()` no longer computes every segment length twice; the pass handles every command the way `getTotalLength()` does, where the old `getPathSplits()` measured `H`, `V` and `Z` segments as cubics and produced `NaN` for them
- `equalizeSegments("", "")` returns `[[], []]` instead of `[[], null]` — an empty path has no rotation, and the morph facade no longer reports a `null` one
- The benchmark harness (`scripts/bench.js`) measures with `performance.now()` instead of `new Date().getTime()` (1 ms resolution, on operations that take single-digit milliseconds), runs 30 times after 5 warmups and reports the **median** and the **best** of the runs in separate columns; it only rewrites the README when `--write` is passed, so `vpr bench` no longer leaves the working tree dirty
- `interHelper` imports `distanceEpsilon` directly instead of through the barrel, which removes the import cycle between the intersection engine and `src/util.ts`
- Nine `@example` blocks were corrected to match what the code returns (`getPathArea`, `getTotalLength`, `pathToCurve`, `toCurve`, `normalize`, `reversePath`, `optimizePath`, `transformPath`)
- Updated dev dependencies: `vite-plus` `1.7.0`, `vitest` / `@vitest/*` `5.1.0`, `vite` -> `@voidzero-dev/vite-plus-core` `8.3.8000`
- Rebuilt `dist` and `docs` bundles

## [2.3.5] - 2026-11-16

### Fixed

- `reversePath()` no longer loses the `Z` of a sub-path ([#65](https://github.com/thednp/svg-path-commander/issues/65)) — the reversal was applied to the whole path as a single shape, so the `M`/`Z` pairs of the sub-paths were mixed up and the closing command was dropped; e.g. `reversePath("M0 0L10 0L10 10Zm4 4")` returned `M4 4M0 0M10 10L10 0L0 0` instead of `M10 10L10 0L0 0ZM4 4`; every sub-path is now reversed on its own and the sub-paths keep their original order, so the static method returns the same result as the `reverse()` instance method (this was still broken in 2.3.4)
- `reversePath()` no longer throws for an empty path — it returns an empty array, like the other static methods
- No `dist` bundle contains `istanbul` comments anymore (except for the source maps) — the bundled `@thednp/dommatrix` shipped its coverage hints with the `@preserve` suffix, which the bundlers treat as a legal-comment marker, so the comment survived the minification of the UMD bundle

### Changed

- The `istanbul` coverage hints no longer carry the `@preserve` suffix — the suffix is a legal-comment marker for the bundlers, not a coverage hint
- Removed dependencies: `vite-plugin-strip-comments` — the comments are now stripped by the bundler itself through `outputOptions.comments`; the `vite` and `tsdown` packages are no longer direct dev dependencies (`vite-plus` provides them), and the browser provider comes from `vite-plus/test/browser-playwright`
- Updated dependencies: `@thednp/dommatrix` `^3.1.4` — the dependency is now published with its comments stripped, so the `dist` bundles no longer carry its `istanbul` comments
- Rebuilt `dist` and `docs` bundles

## [2.3.4] - 2026-11-15

### Fixed

- `getPathBBox()` returned mirrored extrema for elliptical arcs rotated by more than 90 degrees ([#65](https://github.com/thednp/svg-path-commander/issues/65)) — `getArcBBox()` (`src/math/arcTools.ts:440`) assumed the same extremum order for the X and Y axis, but the extrema swap sides when `cos(alpha) < 0`, so e.g. `M-4 0A22 5 156 0 0 3 -21` reported `[-34.21, -21, 3, 6.26]` instead of `[-4, -27.26, 33.21, 0]`
- `S`/`s` smooth-cubic shorthand no longer reflects a control point that does not exist ([#65](https://github.com/thednp/svg-path-commander/issues/65)) — per the SVG spec the control point of an `S` is only reflected when the previous command is a `C`/`c`/`S`/`s`, otherwise it coincides with the current point; `normalizePath()`, `pathToCurve()` and `optimizePath()` read the reflectable control point from the previous segment whatever its type, so an `S` after a `Q` or an `A` reflected a quadratic control point or even an arc flag, and a legitimate `0` coordinate was treated as a missing value
- `reversePath()` no longer produces `NaN` coordinates for a path with a trailing moveto or a segment following a `Z` ([#65](https://github.com/thednp/svg-path-commander/issues/65)) — the previous point was read from the previous segment, which has no coordinates for a `Z` segment
- `reverse()` no longer collapses the control points of an `S` segment that is not preceded by a cubic ([#66](https://github.com/thednp/svg-path-commander/issues/66)) — the reversed segment kept the `S` shorthand although the reflected control point cannot be recovered from the previous segment of the reversed path, so the control points collapsed onto the current point and the path length changed
- `optimize()` no longer rewrites a cubic as a smooth cubic when the control points do not match ([#66](https://github.com/thednp/svg-path-commander/issues/66)) — `shortenSegment()` (`src/process/shortenSegment.ts:54`) checked a second, unrelated condition that ignored the control points of the cubic, so any cubic following a segment whose control point matched its end point was shortened to an `s`, changing the shape of the path

### Changed

- `ParserParams.x2` / `ParserParams.y2` are now `number | null`, `null` marks a previous segment without a reflectable control point (the same sentinel used by `ParserParams.qx` / `ParserParams.qy`)
- `normalizeSegment()` accepts the command of the previous segment as an optional third argument, required to tell a reflectable control point from a missing one
- Migrated the toolchain from pnpm to Vite+ (`vp`) — the `package.json` scripts now run through `vp` / `vpr` (`vp test`, `vp pack`, `vp lint src`, `vp fmt src`), the docs are served with `vp dev docs --port 3000`, the shared dependencies are pinned through the `catalog:` in `pnpm-workspace.yaml` and the GitHub Actions workflows are driven by the `voidzero-dev/setup-vp` action (`vpr lint`, `vpr build`, `vpr test`, `vp pm publish`)
- The source is now formatted with oxfmt (`vp fmt src`) instead of `deno fmt src`, and linted with oxlint (`vp lint src`) instead of `deno lint src`; `deno lint` / `deno check` still gate the JSR publish
- The `lint` script now runs the type check as well (`vpr lint:ts && vpr check:ts`), so `vpr lint` covers both oxlint and `tsc --noEmit`
- Updated dev dependencies: `vitest` / `@vitest/*` `5.1.0`, `vite-plus` `1.6.0`, `happy-dom` `^21.0.4`, `playwright` `^1.65.1`, `@types/node` `^26.6.6` — `tsdown` is no longer a direct dev dependency, `vite-plus` provides it, and the browser provider comes from `vite-plus/test/browser-playwright`
- Updated dependencies: `@thednp/dommatrix` `^3.1.3`
- Rebuilt `dist` and `docs` bundles

## [2.3.3] - 2026-09-02

### Changed

- Updated dependencies: `@thednp/dommatrix` `^3.1.2`

## [2.3.2] - 2026-09-02

### Fixed

- `T`/`t` smooth-quadratic shorthand without a preceding `Q`/`q`/`T`/`t` now correctly uses the current point as control point per the SVG spec ([#64](https://github.com/thednp/svg-path-commander/pull/64), thanks @nattyluke) — `normalizeSegment` (`src/process/normalizeSegment.ts:4`), `getPathBBox` (`src/util/getPathBBox.ts:12`) and `getTotalLength` (`src/util/getTotalLength.ts:12`) previously reflected a `0`-defaulted control point, so a `t` following a non-`Q` command (e.g. Illustrator `c...t` output) produced an inflated control/bbox/length (thanks @nattyluke)

### Changed

- Updated dev dependencies: `@types/node` `^26.4.1`, `vitest` / `@vitest/*` `^4.1.11`, `happy-dom` `^20.12.2`, `vite` `^8.2.2`
- Rebuilt `dist` and `docs` bundles

## [2.3.1] - 2026-08-05

### Changed

- Updated `@thednp/dommatrix` to `^3.1.1` — the 3.1.x line carries the shim's matrix-math rework (specialized `translate` / `scale` / `skew` / `multiply` and constructor fast paths), which directly accelerates the 3D transform path through `getSVGMatrix()` and `projection2d()`; 3.1.1 makes `setMatrixValue()` mutate the instance in place and return `this`, matching native `DOMMatrix` (SVGPathCommander does not use `setMatrixValue()`, so output is byte-identical and the 2D single-pass fast path is untouched)
- Rebuilt `dist` and `docs` bundles

## [2.3.0] - 2026-08-04

### Added

- `pnpm bench` — head-to-head benchmark against the [SvgPath](https://github.com/fontello/svgpath) library (vendored reference in `scripts/svgpath/`), comparing parse / bbox / transform / string output, with results embedded in the README

### Changed

- **Performance**: allocation-free parsing — `scanParam()` converts validated number substrings without allocating new strings, `finalizeSegment()` builds segments with pre-sized arrays and index-based slicing instead of `splice()`
- **Performance**: single-pass 2D transforms — `transformPath()` now uses a dedicated `transform2D()` fast path that transforms segments in place (no per-segment absolutize / copy / DOMMatrix projection), falling back to the 3D-capable `iterate()` path for 3D matrices; output is byte-identical to the previous implementation (~2.8x faster 2D transforms)
- **Performance**: fast 2D branch in `projection2d()`, char-code based command detection in `iterate()` / `getPathBBox()`, allocation-free rounding in `pathToString()`, and a dedicated `C` case in `absolutizeSegment()`
- Rebuilt `dist` and `docs` bundles

## [2.2.4] - 2026-08-04

### Fixed

- Build warnings: UMD bundle now uses a dedicated `src/browser.ts` entry so the `SVGPathCommander` global remains the class itself (no mixed-exports namespace), and the `output.dir`/`output.file` conflict is resolved — tree-shaking, named exports and type declarations are unaffected
- ESM bundle exports the `SVGPathCommander` named export alongside the default, with all types available in `dist/index.d.ts`

## [2.2.3] - 2026-08-04

### Added

- Named `SVGPathCommander` export alongside the default export for better JSR documentation rendering
- Full JSDoc coverage for all class statics, instance properties, getters and every interface / type member — zero undocumented symbols per `deno doc --json` on both `index` and `util` entry points
- JSR `./util` subpath export in `deno.json`, mirroring the npm `svg-path-commander/util` entry

### Changed

- Documentation moved from the GitHub wiki into the repository `wiki/` folder — the GitHub-hosted wiki pages are no longer available, and the README and wiki pages now reference the local `wiki/` folder instead
- Merged `NPM.md` and `JSR.md` into a single `Installation.md` (npm, pnpm, bun, Deno/JSR and CDN installation)
- Updated `Usage-Examples.md` with corrected output values verified against the current implementation
- Rebuilt `dist` and `docs` bundles

## [2.2.2] - 2026-08-03

### Added

- `getBezierLengthAtT()` / `bezierLengthAtT()` — arc length up to a `t` ratio via Gauss-Legendre quadrature
- `arcLength()` / `arcLengthAtAngle()` / `arcLengthBetween()` — Gauss-Legendre ellipse arc length helpers
- Static-method cross-consistency tests (length/point lookup, conversions, transforms, geometry measurements, intersections)
- Native browser API parity tests — `getBBox()`, `getTotalLength()`, `getPointAtLength()` verified against real Chromium

### Fixed

- `getPointAtLength()` returning the start of the next segment at interior distances on a `Z` (closing line) segment (#61)
- `getPointAtLength()` returning stale coordinates for distances beyond the path end
- Arc length accuracy for `getTotalLength()` and `getPointAtLength()` (Gauss-Legendre quadrature)
- Bezier / quad length accuracy for arc-length sampling in `cubicTools` and `quadTools`
- Deno minimum-dependency-age policy blocking fresh `@thednp/dommatrix` releases — `minimumDependencyAge` disabled in `deno.json` (mirrors the pnpm `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`)

### Changed

- Migrated tests to Vitest browser mode (Playwright Chromium) with Istanbul coverage — 100% line, branch, function and statement coverage
- Updated test fixtures and expected values to match the current implementation
- Rebuilt `dist` and `docs` bundles
- Full Deno / JSR compatibility — `deno.json` publishing as `@thednp/svg-path-commander`, `deno task` equivalents for test / check / lint / build, `.ts` extensions on all relative imports and explicit return types across the public API; `deno check src`, `deno lint src` and `deno publish --dry-run` all clean
- Upgraded `@thednp/dommatrix` to v3.0.6 and toolchain (tsdown, Vite, Vitest, pnpm 11)

### Added

- `llms.txt` with an LLM-friendly project summary
- README installation section for JSR (`deno add jsr:@thednp/svg-path-commander`, raw TypeScript import) and JSR badge fix

## [2.2.1] - 2026-04-06

### Added

- Reorganized intersection tools into `src/intersect/` — `pathsIntersection()`, `boundingBoxIntersect()`, `isPointInsideBBox()`, `interHelper()`

### Changed

- tsdown config and CI workflow versions, `.npmignore` cleanup, demo fixes

## [2.2.0] - 2026-04-06

### Added

- **Path intersection** — `pathsIntersection()`, `boundingBoxIntersect()`, `isPointInsideBBox()`
- **Path equalization** — `equalizePaths()`, `equalizeSegments()` for matching segment counts
- Full JSDoc coverage with `@param`, `@returns`, `@example` tags
- New demo page for path morphing
- `polyonArea` utility
- `isMultiPath()`, `isClosedPath()`, `isPolygonArray()` and `isPolylineArray` utilities
- CHANGELOG.md and AGENTS.md

### Removed

- badge workflow and script in package.json

### Fixed

- **pathToCurve** inconsistencies
- reworked all exports as named exports

### Changed

- Added a separate export for utilities in `svg-path-commander/util`
- Migrated test runner from Playwright to happy-dom
- updated tests
- tsdown bundler
