// @vitest-environment node
/**
 * Guard for the white-label: no screen or email may show the upstream product
 * name. It reads every source file with the TypeScript parser, so only strings
 * and JSX text count; identifiers such as `ShelfError` are ignored.
 *
 * When an upstream merge trips it, use `brand.name` in the new text, or add the
 * file or string below with the reason it can stay.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const appDir = path.resolve(__dirname, "..");

/** Screens the demo cannot reach (premium features and SCIM are off) */
const KEPT_PATHS = [
  // Billing and subscription marketing
  "emails/stripe/",
  "modules/stripe-webhook/",
  "utils/stripe.server.ts",
  "components/subscription/",
  "routes/_layout+/account-details.subscription.tsx",
  "routes/_layout+/account-details.workspace.new.tsx",
  // Instance operator's admin dashboard
  "routes/_layout+/admin-dashboard+/",
  // Enterprise SCIM provisioning, off by default
  "modules/scim/discovery.server.ts",
];

/** Identifiers that happen to be strings; renaming them would break data */
const KEPT_STRINGS = [
  "@deleted.shelf.nu",
  "com.shelf.companion",
  "shelf://auth-callback",
  "shelf:scan-draft:",
  "shelf:hydration-failure",
  "shelf:hydration-reloaded-at",
  // Column headers recognised when importing a spreadsheet
  "shelf qr",
  "shelf qr id",
  // Sent to third-party sites and to operator logs, never shown in the app
  "Mozilla/5.0 (compatible; ShelfLinkPreview/1.0; +https://www.shelf.nu)",
  "Upgrade guide: https://docs.shelf.nu/upgrading/supabase-api-keys",
];

const PRODUCT_NAME =
  /(^|[^A-Za-z@_/-])shelf(?![A-Za-z_/-])|(@|\/\/)([a-z]+\.)*shelf\.nu/i;
/** A link to the vendor's site, or an email to one of its addresses */
const VENDOR_LINK =
  /^(https:\/\/([a-z]+\.)?shelf\.nu\/\S*|mailto:[a-z]+@shelf\.nu(\?.*)?)$/;
/** "on the shelf" is the piece of furniture, not the product */
const FURNITURE = /\b(on|off) the shelf\b/gi;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.tsx?$/.test(entry.name) && !/\.(test|spec)\.|\.d\.ts$/.test(file)
      ? [file]
      : [];
  });
}

function visibleWording(file: string) {
  const source = readFileSync(file, "utf8");
  if (!/shelf/i.test(source)) return [];

  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  // A shelf.nu link or address is fine where the file hides it behind
  // `brand.vendorLinks`
  const gatesVendorLinks = source.includes("brand.vendorLinks");
  const found: string[] = [];

  const visit = (node: ts.Node) => {
    const isText =
      ts.isStringLiteralLike(node) ||
      ts.isJsxText(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node);
    const isModulePath =
      ts.isImportDeclaration(node.parent ?? node) ||
      ts.isExportDeclaration(node.parent ?? node);

    if (isText && !isModulePath) {
      const text = node.text.replace(/\s+/g, " ").trim();
      const isGatedLink = gatesVendorLinks && VENDOR_LINK.test(text);
      if (
        PRODUCT_NAME.test(text.replace(FURNITURE, "")) &&
        !KEPT_STRINGS.includes(text) &&
        !isGatedLink
      ) {
        const { line } = tree.getLineAndCharacterOfPosition(node.getStart());
        found.push(`${path.relative(appDir, file)}:${line + 1}: ${text}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);

  return found;
}

describe("white-label wording", () => {
  it("shows no upstream product name in the screens and emails the demo uses", () => {
    const found = sourceFiles(appDir)
      .filter((file) => {
        const relative = path.relative(appDir, file);
        return !KEPT_PATHS.some((kept) => relative.startsWith(kept));
      })
      .flatMap(visibleWording);

    expect(found).toEqual([]);
  }, 60_000);
});
