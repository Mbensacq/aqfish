import type { FieldStatus, ValueRange } from '../../sim/sheet-field';
import { SEMI_TERRESTRIAL_NEEDS } from '../../sim/semi-terrestrial-needs';
import {
  PROJECT_DOCUMENTATION,
  publicReference,
  SHEET_FIELDS,
  SPECIES_BEHAVIOR_TEXT,
  speciesSheet,
  type DetailRow,
  type NoteRow,
  type SheetFieldName,
  type SheetRow,
  type SpeciesSheet,
} from '../../sim/species-sheet';
import type { SpeciesId } from '../../sim/species';
import { NO_DOCUMENTS, statusDocuments, type StatusView } from '../../sim/source-reference';
import { COMPOUND_THRESHOLDS, type WaterCompound } from '../../sim/water-quality';
import { confidenceTextIn, legalTextIn } from '../care-texts/legal-texts';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { sourceNotesIn } from '../source-text/source-notes';

/**
 * Fiche des espèces dans la langue de l'interface (#1068, ADR 0212) : lignes, fiche complète du
 * wiki et mises en garde de `sim/species-sheet.ts`, recomposées avec les clés `sheetText.*` du
 * catalogue à partir des données de la fiche (`speciesSheet`). La simulation garde ses textes
 * français, identiques à ceux composés ici en français (un test le vérifie). Restent tels quels :
 * adresses et noms des sources (leurs précisions se traduisent, #1094) et noms d'espèces de « À éviter
 * avec » (#1028). Le statut légal et sa confiance viennent de `legal-texts.ts` (#1070). Module
 * sans Angular.
 */

/** Comportement décrit d'une espèce (ligne « Comportement », #427). */
type BehaviorKey =
  'digs' | 'digsHeadDown' | 'grazes' | 'territory' | 'courts' | 'watches' | 'pecks';

/** Clé du comportement de chaque espèce qui en a un (`SPECIES_BEHAVIOR_TEXT`). */
export const BEHAVIOR_KEYS: Readonly<Partial<Record<SpeciesId, BehaviorKey>>> = Object.freeze({
  corydora: 'digs',
  ancistrus: 'grazes',
  otocinclus: 'grazes',
  gourami: 'territory',
  gramma: 'territory',
  guppy: 'courts',
  gobie: 'watches',
  chirurgien: 'pecks',
  koi: 'digsHeadDown',
  rouge: 'digsHeadDown',
});

/** Nombre écrit avec le séparateur décimal de la langue de `t` (« 37,9 », « 37.9 »). */
export function sheetNumber(t: Translate, value: number): string {
  return String(value).replace('.', t('sheetText.decimal'));
}

/** Plage écrite dans la langue de `t` : « 6,8 – 7,2 », ou une seule valeur, puis l'unité. */
export function rangeIn(t: Translate, { min, max }: ValueRange, unit = ''): string {
  const text =
    min === max ? sheetNumber(t, min) : `${sheetNumber(t, min)} – ${sheetNumber(t, max)}`;
  return unit === '' ? text : `${text} ${unit}`;
}

/**
 * Référence dans la langue de `t` : ses précisions (`sourceNotesIn`, #1094), puis chaque
 * « documentation du projet ».
 */
function referenceIn(t: Translate, reference: string): string {
  return sourceNotesIn(t, publicReference(reference)).replaceAll(
    PROJECT_DOCUMENTATION,
    t('sourceText.projectDocumentation'),
  );
}

/** Texte du statut `status` (« Source : … », « Approximation de jeu ») dans la langue de `t`. */
export function sheetStatusText(t: Translate, status: FieldStatus): string {
  return status.kind === 'source'
    ? t('sheetText.status.source', { reference: referenceIn(t, status.reference) })
    : t('sheetText.status.approximation');
}

/** Statut affiché de `status` : texte traduit et documents cités (cibles des liens). */
export function sheetStatusView(t: Translate, status: FieldStatus): StatusView {
  return { status: sheetStatusText(t, status), documents: statusDocuments(status) };
}

/** Volume conseillé : « 60 L », ou « 37,9 L de milieu » pour un amphibien semi-terrestre. */
function litersIn(t: Translate, sheet: SpeciesSheet): string {
  const liters = sheetNumber(t, sheet.minLiters.value);
  return SEMI_TERRESTRIAL_NEEDS[sheet.species] === undefined
    ? t('sheetText.value.liters', { liters })
    : t('sheetText.value.milieuLiters', { liters });
}

/** Valeur affichée de chaque champ de la fiche, dans la langue de `t`. */
const FIELD_VALUES: Readonly<
  Record<SheetFieldName, (t: Translate, sheet: SpeciesSheet) => string>
> = {
  adultSize: (t, s) => t('sheetText.value.size', { size: sheetNumber(t, s.adultSize.value) }),
  temperaturePreferred: (t, s) => rangeIn(t, s.temperaturePreferred.value, '°C'),
  temperatureTolerated: (t, s) => rangeIn(t, s.temperatureTolerated.value, '°C'),
  phPreferred: (t, s) => rangeIn(t, s.phPreferred.value),
  phTolerated: (t, s) => rangeIn(t, s.phTolerated.value),
  diet: (t, s) => t(`sheetText.diet.${s.diet.value}`),
  temperament: (t, s) => t(`sheetText.temperament.${s.temperament.value}`),
  minGroup: (t, s) =>
    s.minGroup.value <= 1
      ? t('sheetText.value.alone')
      : t('sheetText.value.group', { count: s.minGroup.value }),
  minLiters: litersIn,
  avoid: (t, s) =>
    s.avoid.value.length === 0
      ? t('sheetText.value.avoidNone')
      : s.avoid.value.map((id) => t(`careText.plural.${id}`)).join(', '),
  legal: (t, s) => legalTextIn(t, s.legal.value),
};

/** Ligne d'un champ de la fiche ; le statut légal ajoute sa confiance au statut. */
function fieldRow(t: Translate, sheet: SpeciesSheet, field: SheetFieldName): SheetRow {
  const view = sheetStatusView(t, sheet[field].status);
  const status =
    field === 'legal'
      ? t('sheetText.status.legal', {
          status: view.status,
          confidence: confidenceTextIn(t, sheet.legal.value.confidence),
        })
      : view.status;
  return {
    field,
    label: t(`sheetText.label.${field}`),
    value: FIELD_VALUES[field](t, sheet),
    ...view,
    status,
  };
}

/** Lignes de la fiche de `id` (`sheetRows`), puis « Comportement », dans la langue de `t`. */
export function sheetRowsIn(t: Translate, id: SpeciesId): readonly SheetRow[] {
  const sheet = speciesSheet(id);
  const rows = SHEET_FIELDS.map((field) => fieldRow(t, sheet, field));
  const behavior = SPECIES_BEHAVIOR_TEXT[id];
  const key = BEHAVIOR_KEYS[id];
  if (behavior === undefined || key === undefined) {
    return rows;
  }
  const row: SheetRow = {
    field: 'behavior',
    label: t('sheetText.label.behavior'),
    value: t(`sheetText.behavior.${key}`),
    ...sheetStatusView(t, behavior.status),
  };
  return [...rows, row];
}

/** Seuils d'un composé azoté (`thresholdText`) dans la langue de `t`. */
function thresholdIn(t: Translate, compound: WaterCompound): string {
  const { watch, bad } = COMPOUND_THRESHOLDS[compound];
  return t('sheetText.value.threshold', {
    watch: sheetNumber(t, watch),
    bad: sheetNumber(t, bad),
  });
}

/** Lignes de la fiche complète de `id` (`detailRows`) dans la langue de `t`. */
export function detailRowsIn(t: Translate, id: SpeciesId): readonly DetailRow[] {
  const sheet = speciesSheet(id);
  const hardness = sheet.hardness.value;
  const { min, max } = sheet.lifespan.value;
  const lifespan =
    min === max
      ? t('sheetText.value.lifespan', { years: sheetNumber(t, min) })
      : t('sheetText.value.lifespanRange', { min: sheetNumber(t, min), max: sheetNumber(t, max) });
  return [
    {
      field: 'hardness',
      label: t(`sheetText.label.hardness.${hardness.kind}`),
      value: rangeIn(t, hardness, hardness.kind === 'gh' ? '°dGH' : '°dKH'),
      ...sheetStatusView(t, sheet.hardness.status),
    },
    {
      field: 'lifespan',
      label: t('sheetText.label.lifespan'),
      value: lifespan,
      ...sheetStatusView(t, sheet.lifespan.status),
    },
    ...(['ammonia', 'nitrite', 'nitrate'] as const).map((compound) => ({
      field: compound,
      label: t(`sheetText.label.${compound}`),
      value: thresholdIn(t, compound),
      status: t('sheetText.status.threshold'),
      documents: NO_DOCUMENTS,
    })),
  ];
}

/** Vrai si `key` est une clé du catalogue de référence. */
function isMessageKey(key: string): key is MessageKey {
  return Object.hasOwn(FR, key);
}

/**
 * Mise en garde du milieu des amphibiens semi-terrestres (`milieuNote`, #846), composée avec
 * leurs volumes ; `null` pour les autres espèces.
 */
function milieuNoteIn(t: Translate, id: SpeciesId): string | null {
  const need = SEMI_TERRESTRIAL_NEEDS[id];
  return need === undefined
    ? null
    : t('sheetText.note.milieu', {
        first: sheetNumber(t, need.firstAdultLiters.value),
        extra: sheetNumber(t, need.extraLitersPerAdult.value),
        min: sheetNumber(t, need.minLiters.value),
      });
}

/**
 * Mises en garde de la fiche de `id` (`sheetNotes`) dans la langue de `t` : celle du milieu en
 * tête pour un amphibien semi-terrestre, puis les autres par leur numéro dans la fiche. Une clé
 * absente laisse le texte de `sim/` : aucune mise en garde ne disparaît.
 */
export function sheetNotesIn(t: Translate, id: SpeciesId): readonly NoteRow[] {
  const milieu = milieuNoteIn(t, id);
  const offset = milieu === null ? 1 : 0;
  return speciesSheet(id).notes.map((entry, index) => {
    const key = `sheetText.note.${id}.${index + offset}`;
    const text = index === 0 && milieu !== null ? milieu : isMessageKey(key) ? t(key) : entry.text;
    return { text, ...sheetStatusView(t, entry.status) };
  });
}
