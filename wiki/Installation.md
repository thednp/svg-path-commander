**SVGPathCommander** can be installed via NPM, or from the CDN.

## NPM

```sh
npm install svg-path-commander
# pnpm add svg-path-commander
# bun add svg-path-commander
# vp add svg-path-commander
```

The package ships two entry points: an ESM bundle with the class (`svg-path-commander`) and a tree-shakeable utility bundle (`svg-path-commander/util`) with every standalone tool, including the morphing and intersection engines. An IIFE bundle for the browser is available at `dist/index.min.js` with the global `SVGPathCommander`.

```ts
import SVGPathCommander from "svg-path-commander";
import { equalize, getPathBBox, pathsIntersection } from "svg-path-commander/util";
```

## CDN

**SVGPathCommander** can be used directly from a CDN, find it on [jsDelivr](https://www.jsdelivr.com/package/npm/svg-path-commander).

Version 2.2.0+:

```html
<script src="https://cdn.jsdelivr.net/npm/svg-path-commander/dist/index.min.js"></script>
```

Versions before 2.2.0:

```html
<script src="https://cdn.jsdelivr.net/npm/svg-path-commander/dist/svg-path-commander.js"></script>
```

The IIFE bundle exposes the library as the global `SVGPathCommander`.
