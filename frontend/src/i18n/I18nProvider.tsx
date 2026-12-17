import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CATALOGS, type Catalog } from './catalogs'
import { applyLanguage, localeOf, readLanguage, watchLanguage, type Language } from './languages'
import { translate } from './translate'
import { I18nContext, type Translate } from './useT'

type Props = { children: ReactNode; catalogs?: Record<Language, Catalog> }

/** Holds the chosen language. Changing it changes a context value only, so nothing remounts and open forms keep their text. */
export function I18nProvider({ children, catalogs = CATALOGS }: Props) {
  const [language, setCurrent] = useState(readLanguage)

  useEffect(() => watchLanguage(setCurrent), [])

  const setLanguage = useCallback((next: Language) => {
    applyLanguage(next)
    setCurrent(next)
  }, [])

  const t: Translate = useCallback(
    (key, values) => translate(catalogs[language], localeOf(language), key, values),
    [catalogs, language],
  )

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
