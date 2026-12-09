/**
 * Self-hosted fonts (next/font/local). These used to be next/font/google (Poppins, Inter, Playfair Display,
 * Kaushan Script); the Docker build container (Coolify) has no reliable access to fonts.googleapis.com, so
 * `next build` failed there with "An error occurred in `next/font`" / "Cannot read properties of null
 * (reading '1')" — the google loader's fetch at build time didn't get a usable response. The files below are
 * the very same Google Fonts (fetched once from fonts.gstatic.com, kept here), so the build never needs the
 * network. Nothing else about how they look or are used changes.
 */
import localFont from "next/font/local";

export const poppins = localFont({
  src: [
    { path: "./poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins-next",
  display: "swap",
});

// A variable font: one file covers every weight (Google itself serves the same file for 400/500/600 too)
export const interNext = localFont({
  src: [{ path: "./inter-variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-inter-next",
  display: "swap",
});

export const playfair = localFont({
  src: [
    { path: "./playfair-display-normal.woff2", weight: "400 700", style: "normal" },
    { path: "./playfair-display-italic.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-playfair-next",
  display: "swap",
  preload: false,
});

// Used only for their .className (app/feedback and app/thank-you)
export const interPage = localFont({
  src: [{ path: "./inter-variable.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
});

export const kaushanScript = localFont({
  src: [{ path: "./kaushan-script-400.woff2", weight: "400", style: "normal" }],
  display: "swap",
});

// The chat widget's own font (components/chatbot/chatFont.ts): not preloaded, so it never competes with the
// page's own font
export const chatFont = localFont({
  src: [{ path: "./inter-variable.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  preload: false,
});
