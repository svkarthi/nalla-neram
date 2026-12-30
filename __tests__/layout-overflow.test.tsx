import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Provider } from 'react-redux';
import ts from 'typescript';

import '../src/core/i18n';
import i18n from '../src/core/i18n';
import { Button, PillButton } from '../src/core/components/ui';
import * as useNowMod from '../src/core/hooks/useNow';
import profile from '../src/core/store/profileSlice';
import settings, { setLanguage, setSeniorMode } from '../src/core/store/settingsSlice';
import NallaNaalScreen from '../src/features/nalla-naal/screens/NallaNaalScreen';
import NallaNeramScreen from '../src/features/nalla-neram/screens/NallaNeramScreen';
import padhigam from '../src/features/padhigam/store/padhigamSlice';
import compass from '../src/features/vastu/store/compassSlice';
import plan from '../src/features/vastu/store/planSlice';

const SRC_ROOT = path.resolve(__dirname, '..', 'src');

const makeStore = (lang: 'ta' | 'en' = 'ta', seniorMode = false) => {
  const store = configureStore({ reducer: { settings, profile, plan, compass, padhigam } });
  store.dispatch(setLanguage(lang));
  store.dispatch(setSeniorMode(seniorMode));
  return store;
};

const flattenNodeStyle = (node: { props?: Record<string, unknown> } | null | undefined): ViewStyle => {
  if (!node?.props) return {};
  const raw = node.props.style;
  const resolved = typeof raw === 'function' ? raw({ pressed: false }) : raw;
  return (StyleSheet.flatten(resolved as ViewStyle) ?? {}) as ViewStyle;
};

const getAncestors = (node: any): any[] => {
  const out: any[] = [];
  let cur = node?.parent;
  while (cur) {
    out.push(cur);
    cur = cur.parent;
  }
  return out;
};

const firstCommonAncestor = (a: any, b: any): any | null => {
  const aSet = new Set(getAncestors(a));
  for (const anc of getAncestors(b)) {
    if (aSet.has(anc)) return anc;
  }
  return null;
};

// ── Static TypeScript AST helpers ──────────────────────────────────────────

type StyleMeta = {
  flexDirection?: string;
  flexWrap?: string;
  flexShrink?: number;
  maxWidth?: string | number;
  flex?: number;
};

const walkFiles = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(full));
    else if (entry.name.endsWith('.tsx')) files.push(full);
  }
  return files;
};

const extractLiteralString = (node: ts.Expression): string | undefined => {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return undefined;
};

const extractLiteralNumber = (node: ts.Expression): number | undefined => {
  if (ts.isNumericLiteral(node)) return Number(node.text);
  return undefined;
};

const parseStyleObject = (obj: ts.ObjectLiteralExpression): StyleMeta => {
  const meta: StyleMeta = {};
  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = ts.isIdentifier(prop.name)
      ? prop.name.text
      : ts.isStringLiteral(prop.name)
        ? prop.name.text
        : undefined;
    if (!key) continue;
    if (key === 'flexDirection') meta.flexDirection = extractLiteralString(prop.initializer);
    else if (key === 'flexWrap') meta.flexWrap = extractLiteralString(prop.initializer);
    else if (key === 'flexShrink') meta.flexShrink = extractLiteralNumber(prop.initializer);
    else if (key === 'flex') meta.flex = extractLiteralNumber(prop.initializer);
    else if (key === 'maxWidth') {
      meta.maxWidth = extractLiteralString(prop.initializer) ?? extractLiteralNumber(prop.initializer);
    }
  }
  return meta;
};

const parseStyleSheet = (source: ts.SourceFile): Record<string, StyleMeta> => {
  const styles: Record<string, StyleMeta> = {};
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.expression.getText(source) === 'StyleSheet' &&
      node.expression.name.text === 'create' &&
      node.arguments.length >= 1 &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      for (const prop of node.arguments[0].properties) {
        if (ts.isPropertyAssignment(prop) && ts.isObjectLiteralExpression(prop.initializer)) {
          const name = ts.isIdentifier(prop.name)
            ? prop.name.text
            : ts.isStringLiteral(prop.name)
              ? prop.name.text
              : undefined;
          if (name) styles[name] = parseStyleObject(prop.initializer);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return styles;
};

const resolveJsxStyleAttr = (
  attrExpr: ts.Expression,
  sheet: Record<string, StyleMeta>,
  source: ts.SourceFile,
): StyleMeta => {
  const merged: StyleMeta = {};
  const apply = (expr: ts.Expression) => {
    if (ts.isObjectLiteralExpression(expr)) {
      Object.assign(merged, parseStyleObject(expr));
    } else if (ts.isArrayLiteralExpression(expr)) {
      for (const el of expr.elements) apply(el);
    } else if (ts.isPropertyAccessExpression(expr) && expr.expression.getText(source) === 'styles') {
      Object.assign(merged, sheet[expr.name.text] ?? {});
    } else if (ts.isConditionalExpression(expr)) {
      // Only take inline object props if both branches agree on wrap/direction; safe conservative skip otherwise
      if (ts.isObjectLiteralExpression(expr.whenTrue) && ts.isObjectLiteralExpression(expr.whenFalse)) {
        const t = parseStyleObject(expr.whenTrue);
        const f = parseStyleObject(expr.whenFalse);
        if (t.flexDirection === f.flexDirection) merged.flexDirection = t.flexDirection;
        if (t.flexWrap === f.flexWrap) merged.flexWrap = t.flexWrap;
      }
    }
  };
  apply(attrExpr);
  return merged;
};

const getJsxTagName = (node: ts.JsxOpeningLikeElement, source: ts.SourceFile) => node.tagName.getText(source);

const getStyleAttr = (node: ts.JsxOpeningLikeElement): ts.Expression | undefined => {
  for (const attr of node.attributes.properties) {
    if (ts.isJsxAttribute(attr) && ts.isIdentifier(attr.name) && attr.name.text === 'style' && attr.initializer && ts.isJsxExpression(attr.initializer)) {
      return attr.initializer.expression;
    }
  }
  return undefined;
};

const getPropBool = (node: ts.JsxOpeningLikeElement, propName: string): boolean => {
  for (const attr of node.attributes.properties) {
    if (ts.isJsxAttribute(attr) && ts.isIdentifier(attr.name) && attr.name.text === propName) {
      if (!attr.initializer) return true;
      if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression?.kind === ts.SyntaxKind.TrueKeyword) {
        return true;
      }
    }
  }
  return false;
};

const collectDirectPillButtons = (
  children: ts.NodeArray<ts.JsxChild>,
  sheet: Record<string, StyleMeta>,
  source: ts.SourceFile,
): { node: ts.JsxOpeningLikeElement; style: StyleMeta }[] => {
  const pills: { node: ts.JsxOpeningLikeElement; style: StyleMeta }[] = [];

  const inspectExpr = (expr: ts.Expression) => {
    if (ts.isParenthesizedExpression(expr)) {
      inspectExpr(expr.expression);
      return;
    }
    if (ts.isJsxSelfClosingElement(expr)) {
      if (getJsxTagName(expr, source) === 'PillButton') {
        const sExpr = getStyleAttr(expr);
        pills.push({ node: expr, style: sExpr ? resolveJsxStyleAttr(sExpr, sheet, source) : {} });
      }
      return;
    }
    if (ts.isJsxElement(expr)) {
      if (getJsxTagName(expr.openingElement, source) === 'PillButton') {
        const sExpr = getStyleAttr(expr.openingElement);
        pills.push({ node: expr.openingElement, style: sExpr ? resolveJsxStyleAttr(sExpr, sheet, source) : {} });
      }
      return;
    }
    if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      inspectExpr(expr.right);
      return;
    }
    if (ts.isConditionalExpression(expr)) {
      inspectExpr(expr.whenTrue);
      inspectExpr(expr.whenFalse);
    }
  };

  for (const child of children) {
    if (ts.isJsxSelfClosingElement(child)) {
      if (getJsxTagName(child, source) === 'PillButton') {
        const sExpr = getStyleAttr(child);
        pills.push({ node: child, style: sExpr ? resolveJsxStyleAttr(sExpr, sheet, source) : {} });
      }
    } else if (ts.isJsxElement(child)) {
      if (getJsxTagName(child.openingElement, source) === 'PillButton') {
        const sExpr = getStyleAttr(child.openingElement);
        pills.push({ node: child.openingElement, style: sExpr ? resolveJsxStyleAttr(sExpr, sheet, source) : {} });
      }
    } else if (ts.isJsxExpression(child) && child.expression) {
      inspectExpr(child.expression);
    }
  }
  return pills;
};

const PINNED_NOW = new Date('2026-12-22T06:00:00Z');

describe('layout overflow & wrapping guards', () => {
  beforeAll(() => {
    jest.spyOn(useNowMod, 'useNow').mockReturnValue(PINNED_NOW);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it.each(['ta', 'en'] as const)('keeps long action labels inside the icon button (%s)', async (lang) => {
    const title = lang === 'ta' ? 'இந்த திசையில் அறையை அமைக்க' : 'Assign a room in this direction';
    await render(
      <Provider store={makeStore(lang, true)}>
        <View style={{ width: 240 }}>
          <Button title={title} icon="map-marker-plus-outline" onPress={jest.fn()} />
        </View>
      </Provider>,
    );
    const label = screen.getByText(title);
    expect(flattenNodeStyle(label).flexShrink).toBe(1);
    expect(getAncestors(label).some(node => flattenNodeStyle(node).maxWidth === '100%')).toBe(true);
  });

  describe('PillButton containment', () => {
    it.each([
      ['ta', false],
      ['ta', true],
      ['en', false],
      ['en', true],
    ] as const)('constrains long labels inside parent width (%s, seniorMode=%s)', async (lang, seniorMode) => {
      await i18n.changeLanguage(lang);
      const label =
        lang === 'ta'
          ? 'நாட்காட்டியில் சேர் — மிகவும் நீளமான பொத்தான் உரை'
          : 'Add to calendar — very long action button label';

      await render(
        <Provider store={makeStore(lang, seniorMode)}>
          <View style={{ width: 320 }}>
            <PillButton icon="calendar-plus" compact label={label} onPress={jest.fn()} />
          </View>
        </Provider>,
      );

      const button = screen.getByRole('button', { name: label });
      const buttonStyle = flattenNodeStyle(button);
      expect(buttonStyle.maxWidth).toBe('100%');
      expect(buttonStyle.flexShrink).toBe(1);

      const textStyle = flattenNodeStyle(screen.getByText(label));
      expect(textStyle.flexShrink).toBe(1);
    });
  });

  describe('rendered card wrapping checks', () => {
    it.each([
      ['ta', false, /பௌர்ணமி/, 'நாட்காட்டியில் சேர்க்க', /நினைவூட்டல்/],
      ['ta', true, /பௌர்ணமி/, 'நாட்காட்டியில் சேர்க்க', /நினைவூட்டல்/],
      ['en', false, /Pournami/, 'Add to calendar', /Remind/],
      ['en', true, /Pournami/, 'Add to calendar', /Remind/],
    ] as const)(
      'NallaNaalScreen Viratham card puts action pills in a wrapping row separate from the title (%s, seniorMode=%s)',
      async (lang, seniorMode, titleRe, calendarLabel, reminderRe) => {
        await i18n.changeLanguage(lang);
        await render(
          <Provider store={makeStore(lang, seniorMode)}>
            <NallaNaalScreen route={{ params: { initialFilter: 'viratham' } }} />
          </Provider>,
        );

        const titles = await screen.findAllByText(titleRe, {}, { timeout: 8000 });
        const calendarBtns = screen.getAllByRole('button', { name: calendarLabel });
        const reminderBtns = screen.getAllByRole('button', { name: reminderRe });
        expect(titles.length).toBeGreaterThan(0);
        expect(calendarBtns.length).toBeGreaterThan(0);
        expect(reminderBtns.length).toBeGreaterThan(0);

        // Find the Pournami card's calendar + reminder buttons (share the nearest common row).
        let matchedActionRow: any = null;
        for (const rBtn of reminderBtns) {
          for (const cBtn of calendarBtns) {
            const common = firstCommonAncestor(rBtn, cBtn);
            if (!common) continue;
            const style = flattenNodeStyle(common);
            if (style.flexDirection === 'row') {
              const titleInCard = titles.find((t) => {
                const titleAncestors = new Set(getAncestors(t));
                return getAncestors(common).some((anc) => titleAncestors.has(anc));
              });
              if (titleInCard) {
                matchedActionRow = common;
                // The observance title must NOT sit inside the same horizontal action row.
                expect(getAncestors(titleInCard).includes(common)).toBe(false);
                // The action row itself MUST wrap so long Tamil labels cannot overflow.
                expect(style.flexWrap).toBe('wrap');
                break;
              }
            }
          }
          if (matchedActionRow) break;
        }
        expect(matchedActionRow).not.toBeNull();
      },
      15000,
    );

    it.each([
      ['ta', /விநாயகர் சதுர்த்தி/, 'நாட்காட்டியில் சேர்க்க', 'பகிர்க'],
      ['en', /Vinayagar Chaturthi/, 'Add to calendar', 'Share'],
    ] as const)(
      'NallaNeramScreen festival card puts action pills in a wrapping row separate from the heading (%s)',
      async (lang, titleRe, calendarLabel, shareLabel) => {
        await i18n.changeLanguage(lang);
        await render(
          <Provider store={makeStore(lang)}>
            <NallaNeramScreen route={{ params: { date: { y: 2026, m: 9, d: 14 } } }} />
          </Provider>,
        );

        const headings = await screen.findAllByText(titleRe, {}, { timeout: 5000 });
        const calendarBtns = screen.getAllByRole('button', { name: calendarLabel });
        const shareBtns = screen.getAllByRole('button', { name: shareLabel });

        let foundWrappingRow = false;
        for (const cBtn of calendarBtns) {
          for (const sBtn of shareBtns) {
            const common = firstCommonAncestor(cBtn, sBtn);
            if (!common) continue;
            const style = flattenNodeStyle(common);
            if (style.flexDirection === 'row') {
              expect(style.flexWrap).toBe('wrap');
              for (const heading of headings) {
                expect(getAncestors(heading).includes(common)).toBe(false);
              }
              foundWrappingRow = true;
            }
          }
        }
        expect(foundWrappingRow).toBe(true);
      },
    );
  });

  describe('static source scan across src/**/*.tsx', () => {
    it('flags any non-wrapping row containing 2+ direct PillButton siblings', () => {
      const violations: string[] = [];
      for (const file of walkFiles(SRC_ROOT)) {
        const text = fs.readFileSync(file, 'utf8');
        const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const sheet = parseStyleSheet(source);
        const rel = path.relative(path.resolve(__dirname, '..'), file);

        const visit = (node: ts.Node, inHorizontalScroll: boolean) => {
          if (ts.isJsxElement(node)) {
            const tag = getJsxTagName(node.openingElement, source);
            const nextHorizontal = inHorizontalScroll || (tag === 'ScrollView' && getPropBool(node.openingElement, 'horizontal'));
            if (tag === 'View' && !nextHorizontal) {
              const sExpr = getStyleAttr(node.openingElement);
              const style = sExpr ? resolveJsxStyleAttr(sExpr, sheet, source) : {};
              if (style.flexDirection === 'row' && style.flexWrap !== 'wrap') {
                const pills = collectDirectPillButtons(node.children, sheet, source);
                const allEqualFlex = pills.every((p) => p.style.flex === 1);
                if (pills.length >= 2 && !allEqualFlex) {
                  const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
                  violations.push(`${rel}:${line + 1} has ${pills.length} PillButtons in a non-wrapping row`);
                }
              }
            }
            for (const child of node.children) visit(child, nextHorizontal);
            return;
          }
          ts.forEachChild(node, (c) => visit(c, inHorizontalScroll));
        };

        visit(source, false);
      }

      expect(violations).toEqual([]);
    });

    it('keeps known crowded header/action styles wrapping', () => {
      const required: [string, string][] = [
        ['src/features/vastu/screens/ManaiyadiScreen.tsx', 'sideHeader'],
        ['src/features/vastu/screens/HomeChecklistScreen.tsx', 'summaryActions'],
        ['src/features/vastu/screens/HomeChecklistScreen.tsx', 'answerRow'],
        ['src/features/nalla-naal/screens/NallaNaalScreen.tsx', 'wrap'],
        ['src/features/nalla-naal/screens/NallaNaalScreen.tsx', 'topActions'],
        ['src/features/nalla-neram/screens/NallaNeramScreen.tsx', 'topBar'],
        ['src/features/nalla-neram/screens/NallaNeramScreen.tsx', 'festivalActions'],
      ];

      for (const [rel, styleName] of required) {
        const full = path.resolve(__dirname, '..', rel);
        const source = ts.createSourceFile(full, fs.readFileSync(full, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const sheet = parseStyleSheet(source);
        expect(sheet[styleName]).toBeDefined();
        expect(sheet[styleName].flexWrap).toBe('wrap');
      }
    });
  });
});
