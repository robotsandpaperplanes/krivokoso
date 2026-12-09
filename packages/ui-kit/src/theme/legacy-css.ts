import { resolve } from 'node:path';
import type { Plugin } from 'postcss';

const componentSelector = /(^|[\s>+~,(])nota-[a-z][\w-]*\b|\.nk-[\w-]+|\[data-nk-/;
const legacyFiles = new Set([
  'kit.css',
  'kit-tokens.css',
  'instrument-viewport.css',
  'kit-explainer.css',
  'course.css',
  'course-fonts.css',
  'workspace-identities.css',
  'workspace-instruments.css',
]);

/**
 * Reuse the production materials while keeping the legacy cascade out of the
 * manager, Docs and unrelated React controls. Only process the listed files.
 */
export function scopeLegacyCss(legacyDirectory: string): Plugin {
  const sources = new Map([...legacyFiles].map(name => [resolve(legacyDirectory, name), name]));
  const scope = ':where(.nota-legacy)';

  return {
    postcssPlugin: 'nota-scope-legacy-css',
    Once(root) {
      root.walkAtRules(rule => {
        if (!sources.has(rule.source?.input.file ?? '')) return;
        // The preview defines the existing local typefaces once. External fonts
        // are optional in production and are unnecessary in the offline preview.
        if (rule.name === 'font-face' || (rule.name === 'import' && /https?:/.test(rule.params))) {
          rule.remove();
        }
      });

      root.walkRules(rule => {
        const source = sources.get(rule.source?.input.file ?? '');
        if (!source) return;
        const parent = rule.parent;
        if (parent?.type === 'atrule' && parent.name.endsWith('keyframes')) return;

        const selectors = rule.selectors.flatMap(selector => {
          if (selector === '#course-app') return [scope];
          if (selector === ':root' || selector.startsWith('body')) return [];
          if (source === 'kit.css' && !componentSelector.test(selector)) return [];
          return [`${scope} ${selector}`];
        });
        if (selectors.length) rule.selectors = selectors;
        else rule.remove();
      });
    },
  };
}
