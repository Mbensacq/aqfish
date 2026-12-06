import { composeAlertText, type AlertText, type AlertTextKey } from '../../sim/alert-text';
import type { AlertSeverity, DashboardAlert } from '../../sim/dashboard-alerts';
import type { MaintenanceItem, MaintenanceReadout, MaintenanceTask } from '../../sim/maintenance';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes du tableau de bord dans la langue de l'interface (#1051, ADR 0212) : alertes
 * (`sim/dashboard-alerts.ts`, décrites par `sim/alert-text.ts`) et calendrier d'entretien
 * (`sim/maintenance.ts`). Fonctions pures, la traduction en premier paramètre ; le français
 * du catalogue est celui de la simulation, mot pour mot (`dashboard-texts.spec.ts`).
 */

/** Clé du catalogue d'un texte d'alerte décrit (une clé absente du catalogue ne compile pas). */
export function alertKey(key: AlertTextKey): MessageKey {
  return `alerts.${key}`;
}

/** Texte d'alerte décrit, composé dans la langue de `t`. */
export function alertTextIn(t: Translate, text: AlertText): string {
  return composeAlertText(text, (key, params) => t(alertKey(key), params));
}

/** Libellé d'une gravité (« Critique », « Attention »). */
export function severityLabel(t: Translate, severity: AlertSeverity): string {
  return t(`alerts.severity.${severity}`);
}

/** « 1 animal », « 3 animaux », comme `animalCount`. */
export function animalCountLabel(t: Translate, count: number): string {
  return t(count > 1 ? 'alerts.animals.many' : 'alerts.animals.one', { count });
}

/** Annonce aux lecteurs d'écran (`alertsAnnouncement`) : sujets et gravités des alertes. */
export function alertsAnnouncementText(t: Translate, alerts: readonly DashboardAlert[]): string {
  if (alerts.length === 0) {
    return t('alerts.announcement.none');
  }
  const items = alerts.map((alert) =>
    t('alerts.announcement.item', {
      message: alertTextIn(t, alert.texts.message),
      severity: severityLabel(t, alert.severity).toLowerCase(),
    }),
  );
  const list = items.reduce((first, second) => t('alerts.join.comma', { first, second }));
  return t(alerts.length > 1 ? 'alerts.announcement.many' : 'alerts.announcement.one', {
    count: alerts.length,
    list,
  });
}

/** Libellé d'une tâche d'entretien (`MAINTENANCE_LABELS`). */
export function maintenanceTaskLabel(t: Translate, task: MaintenanceTask): string {
  return t(`maintenance.task.${task}`);
}

/** Échéance d'une tâche (`MaintenanceItem.text`) : « Dans 3 j », « À faire », « En retard de 2 j ». */
export function maintenanceItemText(t: Translate, item: MaintenanceItem): string {
  if (!item.overdue) {
    return t('maintenance.in', { days: item.days });
  }
  return item.days === 0 ? t('maintenance.due') : t('maintenance.late', { days: item.days });
}

/** Résumé du bouton (`maintenanceSummary`) : tâche échue, nombre de tâches, ou « à jour ». */
export function maintenanceSummaryText(t: Translate, readout: MaintenanceReadout): string {
  const [first] = readout.due;
  if (first === undefined) {
    return t('maintenance.upToDate');
  }
  if (readout.due.length === 1) {
    return maintenanceTaskLabel(t, first).toLowerCase();
  }
  return t('maintenance.dueMany', { count: readout.due.length });
}
