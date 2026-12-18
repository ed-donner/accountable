import type { Language } from '../languages'
import { de } from './de'
import { en, type Catalog } from './en'
import { es } from './es'
import { fr } from './fr'
import { nl } from './nl'

export type { Catalog }

export const CATALOGS: Record<Language, Catalog> = { en, es, fr, de, nl }
