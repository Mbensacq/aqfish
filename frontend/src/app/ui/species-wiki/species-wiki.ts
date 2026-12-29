import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import { type EnvironmentId, DEFAULT_ENVIRONMENT_ID, environmentById } from '../../sim/environment';
import { GUIDE_PAGES, type GuidePage } from '../../sim/care-guide';
import { NO_AGES, type AgeReadout } from '../../sim/aging-text';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { type SpeciesId } from '../../sim/species';
import { addWarnings } from '../../sim/add-warnings';
import { addWarningTextIn } from '../arrival-texts/arrival-texts';
import { wikiSheet } from '../../sim/species-wiki';
import { ageRowsIn, feedingLineIn } from '../advice-texts/advice-texts';
import { BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import { wikiCareIn } from '../care-texts/care-texts';
import { tankComparisonIn } from '../care-texts/tank-texts';
import { GUIDE_DISCLAIMER_KEY, guideTexts, guideTitleKey } from './guide-texts';
import { PH_ZONE_COLORS } from '../dashboard-frame/dashboard-frame';
import type { PopulationRequest } from '../control-panel/control-panel';
import { I18n } from '../i18n/i18n';
import { detailRowsIn, sheetNotesIn, sheetRowsIn } from '../sheet-texts/sheet-texts';
import { SourceText } from '../source-text/source-text';
import { cartelLineIn, speciesNameIn, wikiListsIn } from '../species-texts/species-texts';

/** Identifiant du panneau (cible de `aria-controls`). */
export const SPECIES_WIKI_ID = 'wiki-especes';

/**
 * Effectif demandé par « Ajouter » dans la fiche de `id` : un individu de plus, comme le
 * bouton « + » du panneau « Population » ; `null` si le bac est plein pour cette espèce.
 */
export function wikiAddCount(
  id: SpeciesId,
  counts: PopulationCounts,
  max: PopulationCounts,
): number | null {
  const next = counts[id] + 1;
  return next <= max[id] ? next : null;
}

/**
 * Wiki des espèces (issues #287 et #291, ADR 0066 et 0068) : bouton discret (en bas à droite, dans la
 * ligne des boutons du haut sur écran étroit), panneau flottant avec une recherche, la liste
 * des espèces du bac et de celles qu'on peut y ajouter, et la fiche de chacune
 * (`sim/species-wiki.ts`) : besoins, comparaison avec l'eau du bac, alimentation, cohabitation ;
 * deux pages transversales, « Produits et traitements » et « Maladies » (`sim/care-guide.ts`),
 * et l'accès au « Guide du débutant » (#240).
 * Exclusif avec « Réglages » et « Commandes » : c'est l'application
 * qui replie les autres (`opened`, `close`). Échap ferme la fiche ou la page, puis le wiki, où que soit
 * le focus (#289) : après un clic sur la scène, il n'est plus dans le wiki.
 */
@Component({
  selector: 'app-species-wiki',
  template: `<button
      type="button"
      class="species-wiki__toggle"
      [class.species-wiki__toggle--open]="open()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="panelId"
      [attr.aria-label]="t('wiki.toggleLabel')"
      data-wiki-toggle
      (click)="toggle()"
    >
      {{ t('wiki.toggle') }}
    </button>
    @if (open()) {
      <section class="species-wiki" [id]="panelId" aria-labelledby="wiki-especes-titre">
        <div class="species-wiki__header">
          <h2 class="species-wiki__title" id="wiki-especes-titre">{{ t('wiki.title') }}</h2>
          <button type="button" class="species-wiki__button" (click)="close(true)">
            {{ t('wiki.close') }}
          </button>
        </div>
        @if (sheet(); as view) {
          <article
            class="species-wiki__sheet"
            role="region"
            [attr.aria-labelledby]="'wiki-fiche-' + view.species"
            [attr.data-wiki-sheet]="view.species"
          >
            <!-- Cartel (#724, docs/INTERFACE.md) : nom courant en gras, nom scientifique en
                 italique, une ligne utile avec ses unités. -->
            <h3 class="species-wiki__name" [id]="'wiki-fiche-' + view.species">
              {{ view.name }}
              <span class="species-wiki__latin">{{ view.scientificName }}</span>
            </h3>
            <p class="species-wiki__cartel" data-wiki-cartel>{{ view.cartel }}</p>
            <p class="species-wiki__cartel" data-wiki-feeding-line>{{ view.feeding }}</p>
            @for (item of view.notes; track item.text) {
              <p class="species-wiki__note" [attr.data-wiki-note]="item.kind">
                @if (item.kind === 'caution') {
                  <strong class="species-wiki__caution">{{ t('sheet.caution') }}</strong>
                }
                {{ item.text }}
                <small class="species-wiki__status"
                  ><app-source-text [text]="item.status" [documents]="item.documents"
                /></small>
              </p>
            }
            <h4 class="species-wiki__section">{{ t('wiki.compareTitle') }}</h4>
            <dl class="species-wiki__rows">
              @for (row of comparison(); track row.parameter) {
                <div
                  class="species-wiki__row"
                  [attr.data-wiki-compare]="row.parameter"
                  [attr.data-fit]="row.fit"
                >
                  <dt>{{ row.label }}</dt>
                  <dd>
                    {{ t('wiki.compare.tank', { value: row.tank }) }}
                    <strong class="species-wiki__fit">{{ row.fitLabel }}</strong>
                    <small class="species-wiki__status"
                      >{{
                        t('wiki.compare.range', { label: row.rangeLabel, value: row.preferred })
                      }}
                      @if (row.fit !== 'dans-la-plage') {
                        ; {{ row.gap }}
                      }
                    </small>
                  </dd>
                </div>
              }
            </dl>
            <h4 class="species-wiki__section">{{ t('wiki.needs') }}</h4>
            <dl class="species-wiki__rows">
              @for (row of view.rows; track row.field) {
                <div class="species-wiki__row" [attr.data-wiki-field]="row.field">
                  <dt>{{ row.label }}</dt>
                  <dd>
                    {{ row.value }}
                    <small class="species-wiki__status" data-wiki-status
                      ><app-source-text [text]="row.status" [documents]="row.documents"
                    /></small>
                  </dd>
                </div>
              }
              @for (row of view.details; track row.field) {
                <div class="species-wiki__row" [attr.data-wiki-detail]="row.field">
                  <dt>{{ row.label }}</dt>
                  <dd>
                    {{ row.value }}
                    <small class="species-wiki__status" data-wiki-detail-status
                      ><app-source-text [text]="row.status" [documents]="row.documents"
                    /></small>
                  </dd>
                </div>
              }
              @for (row of ageRows(); track row.field) {
                <div class="species-wiki__row" [attr.data-wiki-age]="row.field">
                  <dt>{{ row.label }}</dt>
                  <dd>
                    {{ row.value }}
                    <small class="species-wiki__status"
                      ><app-source-text [text]="row.status" [documents]="row.documents"
                    /></small>
                  </dd>
                </div>
              }
            </dl>
            @if (care(); as care) {
              <h4 class="species-wiki__section">{{ t('wiki.feeding') }}</h4>
              <dl class="species-wiki__rows">
                @for (row of care.feeding; track row.field) {
                  <div class="species-wiki__row" [attr.data-wiki-feeding]="row.field">
                    <dt>{{ row.label }}</dt>
                    <dd>
                      {{ row.value }}
                      <small class="species-wiki__status"
                        ><app-source-text [text]="row.status" [documents]="row.documents"
                      /></small>
                    </dd>
                  </div>
                }
              </dl>
              <h4 class="species-wiki__section">{{ t('wiki.cohabitation') }}</h4>
              <ul class="species-wiki__mates" data-wiki-cohabitation>
                @for (mate of care.cohabitation.avoid; track mate.species) {
                  <li data-wiki-mate="avoid" [attr.data-species]="mate.species">
                    <strong>{{ t('wiki.mate.avoid', { name: mate.name }) }}</strong
                    >{{ colon() }}{{ mate.reason }}
                  </li>
                }
                @for (mate of care.cohabitation.together; track mate.species) {
                  <li data-wiki-mate="together" [attr.data-species]="mate.species">
                    {{ t('wiki.mate.together', { name: mate.name, reason: mate.reason }) }}
                  </li>
                }
                @if (care.cohabitation.elsewhere.length > 0) {
                  <li data-wiki-mate="elsewhere">
                    {{
                      t('wiki.mate.elsewhere', { names: care.cohabitation.elsewhere.join(', ') })
                    }}
                  </li>
                }
              </ul>
              <small class="species-wiki__status" data-wiki-cohabitation-status
                ><app-source-text [text]="care.cohabitation.status" />
                {{ t('wiki.cohabitationAdr') }}</small
              >
            }
            @if (lastAdded() === view.species) {
              @for (text of addTexts(); track text) {
                <p class="species-wiki__warning" data-wiki-add-warning>{{ text }}</p>
              }
            }
            <div class="species-wiki__actions">
              @if (addable(view.species)) {
                <button
                  type="button"
                  class="species-wiki__button species-wiki__button--add"
                  [attr.aria-disabled]="addCount(view.species) === null"
                  (click)="add(view.species)"
                >
                  {{ t('wiki.add') }}
                </button>
              }
              <button type="button" class="species-wiki__button" data-wiki-back (click)="back()">
                {{ t('wiki.back') }}
              </button>
            </div>
          </article>
        } @else if (page(); as current) {
          <article
            class="species-wiki__sheet"
            role="region"
            aria-labelledby="wiki-page-titre"
            [attr.data-wiki-page-view]="current"
          >
            <h3 class="species-wiki__name" id="wiki-page-titre">{{ t(titleKey(current)) }}</h3>
            <p class="species-wiki__warning">{{ t(disclaimer) }}</p>
            @for (item of guide(); track item.id) {
              <section class="species-wiki__entry" [attr.data-wiki-entry]="item.id">
                <h4 class="species-wiki__section">{{ item.name }}</h4>
                <dl class="species-wiki__rows">
                  @for (line of item.lines; track line.label) {
                    <div class="species-wiki__row">
                      <dt>{{ line.label }}</dt>
                      <dd>{{ line.text }}</dd>
                    </div>
                  }
                </dl>
                <small class="species-wiki__status" data-wiki-status
                  ><app-source-text [text]="item.status" [documents]="item.documents"
                /></small>
              </section>
            }
            <div class="species-wiki__actions">
              <button type="button" class="species-wiki__button" data-wiki-back (click)="back()">
                {{ t('wiki.back') }}
              </button>
            </div>
          </article>
        } @else {
          <label class="species-wiki__search">
            <span>{{ t('wiki.search') }}</span>
            <input
              type="search"
              [placeholder]="t('wiki.searchPlaceholder')"
              autocomplete="off"
              [value]="query()"
              (input)="onSearch($event)"
            />
          </label>
          @let parts = lists();
          <h3 class="species-wiki__group">{{ t('wiki.present') }}</h3>
          <ul class="species-wiki__list" data-wiki-list="present">
            @for (entry of parts.present; track entry.species) {
              <li>
                <button
                  type="button"
                  class="species-wiki__item"
                  [attr.data-wiki-species]="entry.species"
                  (click)="select(entry.species)"
                >
                  <span>{{ entry.name }}</span>
                  <span class="species-wiki__count">{{ entry.count }}</span>
                </button>
              </li>
            } @empty {
              <li class="species-wiki__empty">{{ t('wiki.empty') }}</li>
            }
          </ul>
          <h3 class="species-wiki__group">{{ t('wiki.addable') }}</h3>
          <ul class="species-wiki__list" data-wiki-list="addable">
            @for (entry of parts.addable; track entry.species) {
              <li>
                <button
                  type="button"
                  class="species-wiki__item"
                  [attr.data-wiki-species]="entry.species"
                  (click)="select(entry.species)"
                >
                  <span>{{ entry.name }}</span>
                  <span class="species-wiki__latin">{{ entry.scientificName }}</span>
                </button>
              </li>
            } @empty {
              <li class="species-wiki__empty">{{ t('wiki.empty') }}</li>
            }
          </ul>
          <h3 class="species-wiki__group">{{ t('wiki.guides') }}</h3>
          <ul class="species-wiki__list">
            @for (id of pages; track id) {
              <li>
                <button
                  type="button"
                  class="species-wiki__item"
                  [attr.data-wiki-page]="id"
                  (click)="openPage(id)"
                >
                  <span>{{ t(titleKey(id)) }}</span>
                </button>
              </li>
            }
            <li>
              <button
                type="button"
                class="species-wiki__item"
                data-wiki-beginner-guide
                aria-haspopup="dialog"
                (click)="beginnerGuide.show()"
              >
                <span>{{ t('wiki.beginnerGuide') }}</span>
              </button>
            </li>
          </ul>
        }
      </section>
    }`,
  imports: [SourceText],
  styleUrl: './species-wiki.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
    // Couleurs de l'avis « dans la plage / limite / hors plage » : celles des zones de la
    // jauge pH du tableau de bord, définies une seule fois (#296).
    '[style.--wiki-fit-dans-la-plage]': 'fitColors.ideal',
    '[style.--wiki-fit-limite]': 'fitColors.tolere',
    '[style.--wiki-fit-hors-plage]': 'fitColors.horsPlage',
  },
})
export class SpeciesWiki {
  protected readonly fitColors = PH_ZONE_COLORS;
  /** Environnement affiché : ses espèces sont les seules ajoutables. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Effectifs du bac. */
  readonly population = input<PopulationCounts>(NO_FISH);
  /** Effectif maximal de chaque espèce, place restante comprise. */
  readonly populationMax = input<PopulationCounts>(NO_FISH);
  /** Âges extrêmes de chaque espèce du bac (#857), pour la fiche affichée. */
  readonly ages = input<AgeReadout>(NO_AGES);
  /** Volume d'eau du bac, en litres (`null` : inconnu), pour les avertissements d'ajout. */
  readonly tankLiters = input<number | null>(null);
  /** Température de l'eau du bac, en °C (`NaN` : inconnue), pour la comparaison (#291). */
  readonly waterTemperature = input<number>(Number.NaN);
  /** pH de l'eau du bac (`NaN` : inconnu), pour la comparaison (#291). */
  readonly waterPh = input<number>(Number.NaN);
  /** Dureté générale de l'eau du bac, en °dGH (#484) ; inconnue par défaut. */
  readonly waterGh = input<number>(Number.NaN);
  /** Dureté carbonatée de l'eau du bac, en °dKH (#484) ; inconnue par défaut. */
  readonly waterKh = input<number>(Number.NaN);

  /** « Ajouter au bac » : un individu de plus (borné par `populationMax`). */
  readonly populationChanged = output<PopulationRequest>();
  /** Ouvert par l'utilisateur : l'application replie les autres panneaux. */
  readonly opened = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  /** « Guide du débutant » (#240), ouvert depuis la liste des guides. */
  protected readonly beginnerGuide = inject(BeginnerGuideState);
  /** Textes du wiki (#1026, ADR 0212) ; les fiches viennent de `sim/`. */
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  /** Deux-points de la langue : précédé d'une espace en français, collé en anglais. */
  protected readonly colon = computed(() => (this.i18n.locale() === 'fr' ? ' : ' : ': '));

  /** Wiki ouvert (fermé par défaut : captures et premier regard inchangés). */
  readonly open = signal(false);
  protected readonly panelId = SPECIES_WIKI_ID;
  protected readonly pages = GUIDE_PAGES;
  /** Titres et avertissement des guides de soins, traduits (#1046). */
  protected readonly titleKey = guideTitleKey;
  protected readonly disclaimer = GUIDE_DISCLAIMER_KEY;
  /** Page transversale affichée (`null` : la liste). */
  protected readonly page = signal<GuidePage | null>(null);
  protected readonly query = signal('');
  /** Espèce dont la fiche est affichée, oubliée au changement d'environnement. */
  protected readonly selected = linkedSignal<EnvironmentId, SpeciesId | null>({
    source: this.environment,
    computation: () => null,
  });
  /** Espèce ajoutée depuis sa fiche, pour ses avertissements (#237). */
  protected readonly lastAdded = linkedSignal<EnvironmentId, SpeciesId | null>({
    source: this.environment,
    computation: () => null,
  });

  /** Listes du wiki, noms dans la langue et recherche aussi par nom traduit (#1069). */
  protected readonly lists = computed(() =>
    wikiListsIn(this.t, this.environment(), this.population(), this.query()),
  );
  /**
   * Fiche affichée ; nom, cartel (#1069), lignes, fiche complète et mises en garde (#1068),
   * conseil de nourrissage (#1093) dans la langue.
   */
  protected readonly sheet = computed(() => {
    const id = this.selected();
    if (id === null) {
      return null;
    }
    const t = this.t;
    return {
      ...wikiSheet(id),
      name: speciesNameIn(t, id),
      cartel: cartelLineIn(t, id),
      feeding: feedingLineIn(t, id),
      rows: sheetRowsIn(t, id),
      details: detailRowsIn(t, id),
      notes: sheetNotesIn(t, id),
    };
  });
  /** Âge dans le bac et durée de vie moyenne de l'espèce affichée (#857), dans la langue. */
  protected readonly ageRows = computed(() => {
    const id = this.selected();
    return id === null ? [] : ageRowsIn(this.t, id, this.ages()[id]);
  });
  /** Comparaison de l'espèce affichée avec l'eau du bac (#291), dans la langue (#1070). */
  protected readonly comparison = computed(() => {
    const id = this.selected();
    return id === null
      ? []
      : tankComparisonIn(this.t, id, this.waterTemperature(), this.waterPh(), {
          gh: this.waterGh(),
          kh: this.waterKh(),
        });
  });
  /** Alimentation et cohabitation de l'espèce affichée (#291), dans la langue (#1069, #1070). */
  protected readonly care = computed(() => {
    const id = this.selected();
    return id === null ? null : wikiCareIn(this.t, id);
  });
  protected readonly guide = computed(() => {
    const current = this.page();
    return current === null ? [] : guideTexts(current, this.t);
  });
  /** Avertissements de l'espèce ajoutée, recalculés sur le bac courant (#237). */
  protected readonly addTexts = computed(() => {
    const id = this.lastAdded();
    if (id === null) {
      return [];
    }
    const population = this.population();
    return addWarnings(
      id,
      population[id],
      this.tankLiters() ?? Number.NaN,
      population,
      environmentById(this.environment()).species,
    ).map((warning) => addWarningTextIn(this.t, warning));
  });

  toggle(): void {
    if (this.open()) {
      this.close();
    } else {
      this.open.set(true);
      this.opened.emit();
    }
  }

  /**
   * Ouvre le wiki directement sur la page transversale `id` (lien d'une alerte, #366), focus
   * sur son bouton « Retour ». Signale l'ouverture (`opened`) s'il était fermé, pour que
   * l'application replie les autres panneaux.
   */
  showPage(id: GuidePage): void {
    const wasOpen = this.open();
    this.selected.set(null);
    this.lastAdded.set(null);
    this.query.set('');
    this.open.set(true);
    if (!wasOpen) {
      this.opened.emit();
    }
    this.openPage(id);
  }

  /**
   * Ouvre le wiki directement sur la fiche de `id` (« Fiche » du cartel d'un animal, #919),
   * focus sur son bouton « Retour ». Signale l'ouverture (`opened`) s'il était fermé.
   */
  showSpecies(id: SpeciesId): void {
    const wasOpen = this.open();
    this.page.set(null);
    this.query.set('');
    this.open.set(true);
    if (!wasOpen) {
      this.opened.emit();
    }
    this.select(id);
  }

  /** Ferme le wiki (fiche et recherche oubliées) ; `focusToggle` rend le focus au bouton. */
  close(focusToggle = false): void {
    this.open.set(false);
    this.selected.set(null);
    this.lastAdded.set(null);
    this.page.set(null);
    this.query.set('');
    if (focusToggle) {
      this.focus('[data-wiki-toggle]');
    }
  }

  /** Espèce de l'environnement absente du bac (seule à avoir « Ajouter au bac »). */
  protected addable(id: SpeciesId): boolean {
    return this.lists().addable.some((entry) => entry.species === id) || this.lastAdded() === id;
  }

  protected addCount(id: SpeciesId): number | null {
    return wikiAddCount(id, this.population(), this.populationMax());
  }

  /** Ouvre une page transversale, focus sur son bouton « Retour ». */
  protected openPage(id: GuidePage): void {
    this.page.set(id);
    this.focus('[data-wiki-back]');
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected select(id: SpeciesId): void {
    this.selected.set(id);
    this.lastAdded.set(null);
    this.focus('[data-wiki-back]');
  }

  /** Retour à la liste, focus sur l'espèce ou la page qu'on quittait. */
  protected back(): void {
    const id = this.selected();
    const page = this.page();
    this.selected.set(null);
    this.lastAdded.set(null);
    this.page.set(null);
    this.focus(
      id !== null
        ? `[data-wiki-species="${id}"]`
        : page !== null
          ? `[data-wiki-page="${page}"]`
          : 'input[type="search"]',
    );
  }

  protected add(id: SpeciesId): void {
    const count = this.addCount(id);
    if (count !== null) {
      this.lastAdded.set(id);
      this.populationChanged.emit({ species: id, count });
    }
  }

  /**
   * Échap, écouté sur le document (#289) : ferme la fiche ou la page ouverte, sinon le wiki, même si le
   * focus a quitté le wiki (clic sur la scène). Sans effet wiki fermé, ou si un autre élément
   * a déjà traité la touche (`defaultPrevented`, comme l'éditeur de décor).
   */
  protected onEscape(event: Event): void {
    if (!this.open() || event.defaultPrevented) {
      return;
    }
    if (this.selected() !== null || this.page() !== null) {
      this.back();
    } else {
      this.close(true);
    }
  }

  /** Donne le focus au premier élément `selector` du wiki, une fois la vue à jour. */
  private focus(selector: string): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>(selector)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }
}
