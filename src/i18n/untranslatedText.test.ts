import ts from 'typescript';
import { expect, it } from 'vitest';

// UI text belongs in src/i18n/resources. Comments may contain Chinese; strings and JSX text may not, except here:
const ALLOWED = [
  // Public pages stay in Chinese
  /^\.\.\/components\/(home|pricing)\//,
  /^\.\.\/pages\/(HomePage|PricingPage)\.tsx$/,
  /^\.\.\/(components\/SEO\.tsx|lib\/siteMeta\.ts|lib\/billingPlans\.ts|hooks\/useTrialRequest\.ts)$/,
  // Translated in phase 3 (docs/requirements/MULTI_LANGUAGE.md)
  /^\.\.\/components\/query\//,
  /^\.\.\/(hooks\/useQuery(Chat|Feedback)\.ts|lib\/(queryApi|auditLabels|permissionLabels)\.ts)$/,
  // Values stored in Chinese, and each language's own name
  /^\.\.\/lib\/api\/products\.ts$/,
  /^\.\/locales\.ts$/,
];
const CHINESE = /[\u4e00-\u9fff]/;

const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../test/**', '!../integrations/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const chineseTexts = (path: string, source: string): string[] => {
  const found: string[] = [];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node: ts.Node) => {
    if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) && CHINESE.test(node.text)) {
      found.push(`${path}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.text.trim()}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};

it('components and helpers hold no Chinese text', () => {
  const files = Object.entries(sources).filter(([path, source]) => CHINESE.test(source) && !ALLOWED.some((pattern) => pattern.test(path)));
  expect(Object.keys(sources).length).toBeGreaterThan(100);
  expect(files.flatMap(([path, source]) => chineseTexts(path, source))).toEqual([]);
});
