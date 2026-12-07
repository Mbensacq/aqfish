import {
  helpStatusText,
  whyTopic,
  type GuideStep,
  type WhyTopic,
  type WhyTopicId,
} from '../../sim/beginner-help';
import type { DescribedReviewPoint, ReviewPoint } from '../../sim/bilan';
import type { FieldStatus } from '../../sim/sheet-field';
import { statusDocuments } from '../../sim/source-reference';
import { composeReviewText, type ReviewText, type ReviewTextKey } from '../../sim/review-text';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { entryKeyPart } from '../species-wiki/guide-texts';

/**
 * Aide au débutant et bilan du bac dans la langue de l'interface (#1052, ADR 0212).
 * `sim/beginner-help.ts` garde ses textes français ; l'interface associe à chaque explication
 * et à chaque étape, par son identifiant, les clés `help.why.<sujet>.…` et `help.step.<étape>.…`
 * du catalogue (une clé absente laisse le texte de `sim/`). Les points du bilan sont décrits par
 * `sim/review-text.ts` et composés ici avec les clés `review.<clé>`. Module sans Angular.
 */

/** Explication « Pourquoi ? » prête à afficher. */
export interface WhyTopicView {
  readonly id: WhyTopicId;
  readonly title: string;
  readonly paragraphs: readonly string[];
  /** Statut de sourçage affiché (« Source : … » ou « Approximation de jeu »). */
  readonly status: string;
  /** Documents cités par le statut (cibles des liens), ceux de `sim/`. */
  readonly documents: readonly string[];
}

/** Étape du « Guide du débutant » prête à afficher. */
export interface GuideStepView {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly inGame: string;
  readonly status: string;
  readonly documents: readonly string[];
}

/** Titre, mesure et action d'un point du bilan, composés. */
export interface ReviewPointView {
  readonly title: string;
  readonly measure: string;
  readonly action: string;
}

/** Vrai si `key` est une clé du catalogue de référence. */
function isMessageKey(key: string): key is MessageKey {
  return Object.hasOwn(FR, key);
}

/** Texte de `key` traduit par `t`, ou `fallback` (texte de `sim/`) si la clé n'existe pas. */
function textOf(t: Translate, key: string, fallback: string): string {
  return isMessageKey(key) ? t(key) : fallback;
}

/** Statut affiché : la source de `prefix` (`….source`) ou la mention d'approximation. */
function statusOf(t: Translate, status: FieldStatus, prefix: string): string {
  return status.kind === 'source'
    ? textOf(t, `${prefix}.source`, helpStatusText(status))
    : t('help.approximation');
}

/** Préfixe des clés de l'explication `id` (`help.why.eauTrouble`). */
export function whyTopicPrefix(id: WhyTopicId): string {
  return `help.why.${entryKeyPart(id)}`;
}

/** Préfixe des clés de l'étape `id` (`help.step.murir`). */
export function guideStepPrefix(id: string): string {
  return `help.step.${entryKeyPart(id)}`;
}

/** Explication `topic` traduite par `t`. */
export function whyTopicView(t: Translate, topic: WhyTopic): WhyTopicView {
  const prefix = whyTopicPrefix(topic.id);
  return {
    id: topic.id,
    title: textOf(t, `${prefix}.title`, topic.title),
    paragraphs: topic.paragraphs.map((text, index) => textOf(t, `${prefix}.p${index + 1}`, text)),
    status: statusOf(t, topic.status, prefix),
    documents: statusDocuments(topic.status),
  };
}

/** Titre de l'explication `id` traduit par `t` (bouton « Pourquoi ? » d'une alerte). */
export function whyTopicTitle(t: Translate, id: WhyTopicId): string {
  return textOf(t, `${whyTopicPrefix(id)}.title`, whyTopic(id).title);
}

/** Étape `step` traduite par `t`. */
export function guideStepView(t: Translate, step: GuideStep): GuideStepView {
  const prefix = guideStepPrefix(step.id);
  return {
    id: step.id,
    title: textOf(t, `${prefix}.title`, step.title),
    text: textOf(t, `${prefix}.text`, step.text),
    inGame: textOf(t, `${prefix}.inGame`, step.inGame),
    status: statusOf(t, step.status, prefix),
    documents: statusDocuments(step.status),
  };
}

/** Clé du catalogue d'un texte du bilan (une clé absente du catalogue ne compile pas). */
export function reviewKey(key: ReviewTextKey): MessageKey {
  return `review.${key}`;
}

/** Texte du bilan décrit, composé dans la langue de `t`. */
export function reviewTextIn(t: Translate, text: ReviewText): string {
  return composeReviewText(text, (key, params) => t(reviewKey(key), params));
}

/**
 * Titre, mesure et action de `point` dans la langue de `t` ; un point sans textes décrits garde
 * ceux de `sim/`.
 */
export function reviewPointView(
  t: Translate,
  point: ReviewPoint | DescribedReviewPoint,
): ReviewPointView {
  if (!('texts' in point)) {
    return point;
  }
  return {
    title: reviewTextIn(t, point.texts.title),
    measure: reviewTextIn(t, point.texts.measure),
    action: reviewTextIn(t, point.texts.action),
  };
}
