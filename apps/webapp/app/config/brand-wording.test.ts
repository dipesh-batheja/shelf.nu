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

const FLAG = "brand.vendorLinks";

/** True when the condition can only hold if vendor links are on */
function trueNeedsFlag(node: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(node)) return trueNeedsFlag(node.expression);
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
  ) {
    return trueNeedsFlag(node.left) || trueNeedsFlag(node.right);
  }
  return node.getText() === FLAG;
}

/** True when the condition can only fail if vendor links are on */
function falseNeedsFlag(node: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(node)) {
    return falseNeedsFlag(node.expression);
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.BarBarToken
  ) {
    return falseNeedsFlag(node.left) || falseNeedsFlag(node.right);
  }
  return node.getText() === `!${FLAG}`;
}

/** Whether `parent` only renders or uses `child` when vendor links are on */
function hides(parent: ts.Node, child: ts.Node): boolean {
  if (ts.isConditionalExpression(parent)) {
    return (
      (child === parent.whenTrue && trueNeedsFlag(parent.condition)) ||
      (child === parent.whenFalse && falseNeedsFlag(parent.condition))
    );
  }
  if (ts.isBinaryExpression(parent)) {
    return (
      parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
      child === parent.right &&
      trueNeedsFlag(parent.left)
    );
  }
  // A menu item marked `hidden: !brand.vendorLinks`
  if (ts.isObjectLiteralExpression(parent)) {
    return parent.properties.some(
      (property) =>
        ts.isPropertyAssignment(property) &&
        property.name.getText() === "hidden" &&
        falseNeedsFlag(property.initializer)
    );
  }
  // An earlier `if (!brand.vendorLinks) return …` in the same block
  if (ts.isBlock(parent)) {
    return parent.statements
      .slice(0, parent.statements.indexOf(child as ts.Statement))
      .some(
        (statement) =>
          ts.isIfStatement(statement) &&
          falseNeedsFlag(statement.expression) &&
          ts.isReturnStatement(statement.thenStatement)
      );
  }
  return false;
}

type Source = { file: string; text: string };

const parse = ({ file, text }: Source) =>
  ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

/** Every use of a constant in one file, apart from declaring or importing it */
function usesIn(tree: ts.SourceFile, name: string) {
  const uses: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node) && node.text === name) {
      const { parent } = node;
      const declares = ts.isVariableDeclaration(parent) && parent.name === node;
      // `import { URL }` is not a use. A renamed import or a re-export cannot
      // be followed, so it counts as a use that nothing hides
      const imports = ts.isImportSpecifier(parent) && !parent.propertyName;
      if (!declares && !imports) uses.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return uses;
}

function isExported(declaration: ts.VariableDeclaration) {
  return (
    (ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Export) !== 0
  );
}

function isHidden(node: ts.Node, app: Source[]): boolean {
  for (let child = node; child.parent; child = child.parent) {
    const { parent } = child;
    if (hides(parent, child)) return true;
    // A link kept in a constant is hidden if every use of the constant is,
    // including uses in other files when it is exported
    if (ts.isVariableDeclaration(parent) && child === node) {
      const name = parent.name.getText();
      const home = node.getSourceFile();
      const others = isExported(parent)
        ? app
            .filter(
              ({ file, text }) => file !== home.fileName && text.includes(name)
            )
            .map(parse)
        : [];
      const uses = [home, ...others].flatMap((tree) => usesIn(tree, name));
      return uses.length > 0 && uses.every((use) => isHidden(use, app));
    }
  }
  return false;
}

function visibleWording(file: string, text: string, app: Source[]) {
  if (!/shelf/i.test(text)) return [];

  const tree = parse({ file, text });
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
      // A shelf.nu link or address is fine only if this very one is hidden
      // behind `brand.vendorLinks`
      const isGatedLink = VENDOR_LINK.test(text) && isHidden(node, app);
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
    const app = sourceFiles(appDir).map((file) => ({
      file,
      text: readFileSync(file, "utf8"),
    }));

    const found = app
      .filter(({ file }) => {
        const relative = path.relative(appDir, file);
        return !KEPT_PATHS.some((kept) => relative.startsWith(kept));
      })
      .flatMap(({ file, text }) => visibleWording(file, text, app));

    expect(found).toEqual([]);
  }, 60_000);
});

/** A snippet standing in for an app file */
function source(name: string, text: string) {
  return { file: path.join(appDir, name), text };
}

/** Lines the guard reports for `lines`, given the other files in the app */
function reportedLines(
  lines: string[],
  others: ReturnType<typeof source>[] = []
) {
  const { file, text } = source("x.tsx", lines.join("\n"));
  return visibleWording(file, text, [{ file, text }, ...others]).map((found) =>
    Number(found.split(":")[1])
  );
}

const LINK = '"https://www.shelf.nu/help"';

describe("white-label guard", () => {
  it.each([
    ["a ternary", `const a = brand.vendorLinks ? <a href=${LINK} /> : null;`],
    ["&&", `const a = brand.vendorLinks && <a href=${LINK} />;`],
    [
      "a negated ternary",
      `const a = !brand.vendorLinks || x ? null : ${LINK};`,
    ],
    [
      "an early return",
      `function A() { if (!brand.vendorLinks) return null; return ${LINK}; }`,
    ],
    ["a hidden menu item", `[{ to: ${LINK}, hidden: !brand.vendorLinks }];`],
    [
      "a constant used only when gated",
      `const URL = ${LINK}; const a = brand.vendorLinks ? URL : null;`,
    ],
  ])("accepts a vendor link hidden by %s", (_, code) => {
    expect(reportedLines([code])).toEqual([]);
  });

  it("reports a second, unhidden link in a file that hides another", () => {
    expect(
      reportedLines([
        `const a = brand.vendorLinks ? <a href=${LINK} /> : null;`,
        `const b = <a href=${LINK} />;`,
      ])
    ).toEqual([2]);
  });

  it.each([
    ["every file that imports it hides it", "brand.vendorLinks && URL;", []],
    ["a file that imports it shows it", "<a href={URL} />;", [1]],
  ])("follows an exported link: %s", (_, use, lines) => {
    const other = source(
      "y.tsx",
      `import { URL } from "./x"; const a = ${use}`
    );

    expect(reportedLines([`export const URL = ${LINK};`], [other])).toEqual(
      lines
    );
  });

  it("reports an exported link that is imported under another name", () => {
    const other = source(
      "y.tsx",
      'import { URL as help } from "./x"; brand.vendorLinks && help;'
    );

    expect(reportedLines([`export const URL = ${LINK};`], [other])).toEqual([
      1,
    ]);
  });

  it.each([
    [
      "in the branch shown without links",
      `brand.vendorLinks ? null : ${LINK};`,
    ],
    ["behind an either-or condition", `(brand.vendorLinks || x) && ${LINK};`],
    [
      "in a constant also used unhidden",
      `const URL = ${LINK}; [brand.vendorLinks && URL, URL];`,
    ],
    ["in an exported constant", `export const URL = ${LINK};`],
  ])("reports a vendor link %s", (_, code) => {
    expect(reportedLines([code])).toEqual([1]);
  });
});
