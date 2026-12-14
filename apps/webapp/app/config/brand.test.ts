// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { brand } from "./brand";
import { config } from "./shelf.config";

const publicDir = path.resolve(__dirname, "../../public");
const readPublic = (file: string) => readFileSync(path.join(publicDir, file));

/** Width and height from the IHDR chunk of a PNG */
function pngSize(file: string) {
  const data = readPublic(file);
  return `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`;
}

describe("brand", () => {
  it("names the product Asset Tracker", () => {
    expect(brand.name).toBe("Asset Tracker");
    expect(brand.emailSignOff).toBe("The Asset Tracker Team");
  });

  it("ends every page title with the brand name", () => {
    expect(appendToMetaTitle("Assets")).toBe("Assets | Asset Tracker");
    expect(appendToMetaTitle(null)).toBe("Not found | Asset Tracker");
  });

  it("drives the logo, favicon and email colour in the app config", () => {
    expect(config.logoPath).toEqual(brand.logoPath);
    expect(config.faviconPath).toBe(brand.faviconPath);
    expect(config.emailPrimaryColor).toBe(brand.colors.primary.DEFAULT);
  });

  it("points at files that exist in public/", () => {
    const files = [
      brand.logoPath.fullLogo,
      brand.logoPath.symbol,
      brand.faviconPath,
      brand.appleTouchIconPath,
    ];
    for (const file of files) {
      expect(existsSync(path.join(publicDir, file)), file).toBe(true);
    }
  });

  it("brands the web app manifest, with icons of the declared size", () => {
    const manifest = JSON.parse(readPublic("static/manifest.json").toString());

    expect(manifest.name).toBe(brand.name);
    expect(manifest.short_name).toBe(brand.name);
    expect(manifest.description).not.toMatch(/shelf/i);
    expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
      ["192x192", "512x512"]
    );
    for (const icon of manifest.icons) {
      expect(pngSize(icon.src), icon.src).toBe(icon.sizes);
    }
  });

  it("offers the source of this fork (AGPL section 13)", () => {
    expect(brand.sourceCodeUrl).toMatch(
      /^https:\/\/github\.com\/dipesh-batheja\/shelf\.nu(\/|$)/
    );
  });

  it("paints nothing in the upstream orange", () => {
    const appDir = path.resolve(__dirname, "..");
    const orange = readdirSync(appDir, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.(tsx?|css)$/.test(file) && !/\.test\./.test(file))
      .filter((file) =>
        /#(EF6820|FEF6EE|FDEAD7)/i.test(
          readFileSync(path.join(appDir, file), "utf8")
        )
      );

    expect(orange).toEqual([]);
  });

  it("uses the brand icon for the home screen shortcut", () => {
    const root = readFileSync(path.resolve(__dirname, "../root.tsx"), "utf8");

    expect(root).toContain("brand.appleTouchIconPath");
  });

  it("offers import templates that carry no upstream name", () => {
    const templates = readdirSync(path.join(publicDir, "static")).filter(
      (file) => file.endsWith(".csv")
    );

    expect(templates).toHaveLength(3);
    for (const file of templates) {
      expect(file).toMatch(/^asset-tracker-/);
      expect(readPublic(`static/${file}`).toString(), file).not.toMatch(
        /shelf/i
      );
    }
  });
});
