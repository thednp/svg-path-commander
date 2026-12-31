import type { Rolldown, UserConfig } from "vite-plus/pack";
import { resolve } from "node:path";
import process from "node:process";
import { playwright } from "vite-plus/test/browser-playwright";

import { defineConfig } from "vite-plus";

const pkg = await import("./package.json", { with: { type: "json" } }).then((m) => m.default);

const year = new Date().getFullYear();
const miniBanner = `/*! SVGPathCommander $package v${pkg.version} | ${pkg.author} © ${year} | ${pkg.license}-License */`;
/**
 * Removes only Istanbul coverage directives from library source before bundling.
 * This is build-time only: tests continue using the source-level directives.
 * The filter is intentionally narrow and preserves legal, JSDoc, and annotation
 * comments such as \`@__PURE__\`, \`@__NO_SIDE_EFFECTS__\`, and \`@vite-ignore\`.
 */
// const stripCoverageDirectives = () => ({
const stripCoverageDirectives: Rolldown.Plugin = {
  name: "strip-coverage-comments",
  renderChunk(code) {
    const stripped = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (comment) => {
      if (!/(?:istanbul|c8)\s+ignore|__coverage__|\bcov_[a-z0-9_]+\b/i.test(comment)) {
        return comment;
      }
      return comment.replace(/[^\r\n]/g, " ");
    });

    return {
      code: stripped,
      map: null,
    };
  },
};

const config: UserConfig = {
  exports: {
    inlinedDependencies: false,
    packageJson: true,
  },
  dts: {
    sourcemap: true,
    sideEffects: false,
  },
  // clean: true,
  sourcemap: true,
  globalName: "SVGPathCommander",
};

/**
 * The config of an ESM entry point.
 *
 * Every entry point is built on its own, so the bundle of one entry point
 * never depends on a chunk of another one.
 *
 * @param entry the entry point source
 * @param label the label of the banner
 * @returns the config of the entry point
 */
const esmConfig = (entry: string): UserConfig => ({
  ...config,
  entry,
  format: ["esm"],
  platform: "neutral",
  target: "esnext",
  treeshake: true,
  plugins: [stripCoverageDirectives],
  outputOptions(options) {
    return {
      ...options,
      comments: { legal: true, annotation: true, jsdoc: true }, // temp
    };
  },
});

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: ["dist/**", "docs/index.min.js", "docs/index.min.js.map"],
  },
  lint: {
    ignorePatterns: ["dist/**"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        // the chai assertions are property getters (`to.be.true`, `to.exist`),
        // the base rule reports them as unused expressions
        files: ["test/**"],
        rules: { "no-unused-expressions": "off" },
      },
    ],
  },
  pack: [
    {
      // iife
      ...config,
      entry: "src/browser.ts",
      format: "iife",
      plugins: [stripCoverageDirectives],
      clean: true,
      minify: true,
      target: "esnext",
      platform: "browser",
      banner: miniBanner.replace("$package", "IIFE"),
      deps: {
        alwaysBundle: ["@thednp/dommatrix"],
        onlyBundle: false,
      },
      dts: false,
      outputOptions(options) {
        return {
          ...options,
          comments: false, // temp
          dir: undefined,
          file: "dist/index.min.js",
          exports: "default",
        };
      },
    },
    {
      // ESM
      ...esmConfig("src/index.ts"),
      deps: {
        neverBundle: ["@thednp/dommatrix"],
      },
    },
    // UTIL
    esmConfig("src/util.ts"),
  ],
  resolve: {
    alias: {
      "~": resolve(process.cwd(), "src"),
    },
  },

  test: {
    css: true,
    globals: true,
    include: ["test/**.test.ts"],
    exclude: ["**/node_modules/**", "**/dist/**", "**/coverage/**"],
    coverage: {
      provider: "istanbul",
      reporter: ["html", "text", "lcov"],
      enabled: true,
      include: ["src/**/*.{ts,js}"],
    },
    browser: {
      provider: playwright(),
      enabled: true,
      headless: true,
      instances: [
        {
          name: "chromium",
          browser: "chromium",
          headless: true,
        },
      ],
    },
  },
});
