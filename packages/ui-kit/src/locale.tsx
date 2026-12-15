import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createKitLocale } from './elements/kit-i18n.js';

export { createKitLocale, kitText, kitSemitones } from './elements/kit-i18n.js';

export interface NotaLocale {
  language: 'en' | 'ru' | 'es';
  notation: 'letters' | 'solfege';
}

const LocaleContext = createContext(createKitLocale());

/** One immutable formatter per subtree, independent of persistence and document language. */
export function NotaLocaleProvider({ value, children }: { value: NotaLocale; children: ReactNode }) {
  const { language, notation } = value;
  const locale = useMemo(() => createKitLocale({ language, notation }), [language, notation]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useNotaLocale() {
  return useContext(LocaleContext);
}
