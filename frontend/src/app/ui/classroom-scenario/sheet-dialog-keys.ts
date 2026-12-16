/** Ce dont a besoin le clavier d'une feuille modale à deux boutons (fiche, bilan de la classe). */
export interface SheetDialogKeys {
  /** Premier bouton (« Imprimer »). */
  readonly first: HTMLElement | undefined;
  /** Dernier bouton (« Fermer »). */
  readonly last: HTMLElement | undefined;
  /** Élément qui a le focus. */
  readonly active: Element | null;
  /** Fermeture demandée par Échap. */
  close(): void;
}

/**
 * Touche frappée dans une feuille modale posée sur le guide (#1146, #1212) : ni le guide ni les
 * raccourcis de l'application ne la reçoivent ; Échap ferme la feuille ; Tab et Maj+Tab tournent
 * entre ses deux boutons, seuls éléments du dialogue.
 */
export function onSheetKeydown(event: KeyboardEvent, keys: SheetDialogKeys): void {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    keys.close();
    return;
  }
  if (event.key !== 'Tab') {
    return;
  }
  if (event.shiftKey && keys.active !== keys.last) {
    event.preventDefault();
    keys.last?.focus();
  } else if (!event.shiftKey && keys.active !== keys.first) {
    event.preventDefault();
    keys.first?.focus();
  }
}
