/**
 * The one place that decides what the product is called and how it looks.
 *
 * Read by the app, the emails and `tailwind.config.ts`, so keep it free of
 * imports and environment variables.
 *
 * To rebrand: edit this file, `public/static/manifest.json`, replace the two
 * SVGs in `public/static/brand/` and run
 * `node scripts/generate-brand-assets.mjs`.
 */

/** Brand colour scale, used as Tailwind's `primary` */
const primary = {
  DEFAULT: "#2563EB",
  25: "#F5F9FF",
  50: "#EFF6FF",
  100: "#DBEAFE",
  200: "#BFDBFE",
  300: "#93C5FD",
  400: "#60A5FA",
  500: "#2563EB",
  600: "#2563EB",
  700: "#1D4ED8",
  800: "#1E40AF",
  900: "#1E3A8A",
};

export const brand = {
  name: "Asset Tracker",
  /** How app emails are signed */
  emailSignOff: "The Asset Tracker Team",
  logoPath: {
    fullLogo: "/static/brand/logo-full.png",
    symbol: "/static/brand/symbol.png",
  },
  faviconPath: "/static/favicon.ico",
  appleTouchIconPath: "/static/brand/apple-touch-icon.png",
  colors: { primary },
  /**
   * Where users of this instance get its source (AGPL section 13). `netling`
   * is the branch that is built and deployed.
   */
  sourceCodeUrl: "https://github.com/dipesh-batheja/shelf.nu/tree/netling",
  /**
   * Whether to show links and promotions that lead to the upstream vendor:
   * help articles, label store and mobile app.
   */
  vendorLinks: false as boolean,
};
