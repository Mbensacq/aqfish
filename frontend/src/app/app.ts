import {
  computed,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';

import { parseCaptureParams } from './core/capture/capture-params';
import { readWallpaperGlobal } from './core/wallpaper/wallpaper';
import { AquariumHost } from './ui/aquarium-host/aquarium-host';
import { AboutPage } from './ui/about-page/about-page';
import { BeginnerGuide } from './ui/beginner-guide/beginner-guide';
import { BeginnerGuideState } from './ui/beginner-guide/beginner-guide-state';
import { CommandsHelp } from './ui/commands-help/commands-help';
import { ControlPanel } from './ui/control-panel/control-panel';
import { DashboardFrame } from './ui/dashboard-frame/dashboard-frame';
import { DashboardStatus } from './ui/dashboard-frame/dashboard-status';
import { DayIndicator } from './ui/day-indicator/day-indicator';
import { DecorBadge } from './ui/decor-badge/decor-badge';
import { DecorEditor } from './ui/decor-editor/decor-editor';
import {
  EXCLUSIVE_CURVE,
  EXCLUSIVE_PANELS,
  firstTankPathVisible,
} from './ui/exclusive-panels/exclusive-panels';
import { FirstTankPath } from './ui/first-tank-path/first-tank-path';
import { ClassroomScenarioPanel } from './ui/classroom-scenario/classroom-scenario';
import { ClassroomScenarioSession } from './ui/classroom-scenario/classroom-scenario-session';
import { GuidedTour } from './ui/welcome/guided-tour';
import { Welcome } from './ui/welcome/welcome';
import { WelcomeState } from './ui/welcome/welcome-state';
import { Pharmacy } from './ui/pharmacy/pharmacy';
import { PhotoAlbum } from './ui/photo-album/photo-album';
import { ShareOffer } from './ui/share-offer/share-offer';
import { CareSessionPanel } from './ui/care-session/care-session';
import { SpeciesWiki } from './ui/species-wiki/species-wiki';
import { ViewPresetsBar } from './ui/view-presets-bar/view-presets-bar';
import { FreeCameraPad } from './ui/free-camera-pad/free-camera-pad';
import { FollowBadge } from './ui/follow/follow-badge';
import { AnimalCartel } from './ui/animal-spot/animal-cartel';
import { SpeciesLegend } from './ui/animal-spot/species-legend';
import { HiddenInterfaceHint } from './ui/hidden-interface/hidden-interface-hint';
import { LowCapacitySuggestion } from './ui/render-quality/low-capacity-suggestion';
import { RenderQualityState } from './ui/render-quality/render-quality-state';
import {
  HiddenInterfaceState,
  listenToHiddenInterface,
} from './ui/hidden-interface/hidden-interface-state';
import type { GuidePage } from './sim/care-guide';
import type { SpeciesId } from './sim/species';

/**
 * Racine de l'application : le bac en 3D plein écran et, hors mode capture, l'interface
 * (barre des préréglages de vue, reliée à l'hôte du canvas, indicateur du moment de la
 * journée, tableau de bord (eau et simulation en haut, santé et alertes en bas), panneau de contrôle et aide-mémoire des commandes).
 * Sur écran étroit, « Réglages » et « Commandes » sont exclusifs : ouvrir l'un replie
 * l'autre, pour que leurs textes ne se superposent pas (#136, `EXCLUSIVE_PANELS`). Plus
 * large, la fenêtre des réglages (#722) replie « Commandes » le temps d'être ouverte, et
 * « Commandes » ouvert (touche `?`) la referme.
 * La pharmacie du bac (#533) l'est de même.
 * Le wiki des espèces (#287) est exclusif avec tous les autres panneaux, à toute largeur : il
 * occupe la droite de l'écran, comme « Commandes », et la place de « Réglages » sur téléphone.
 * À la toute première visite, l'accueil à deux portes s'ouvre (#917, ADR 0210) ; sinon, à la
 * première visite d'avant l'accueil, le « Guide du débutant » s'ouvre une fois (#240, ADR 0072).
 * Le signal « prêt » du contrat de capture est émis par `AquariumHost` après la première
 * image complète (docs/ARCHITECTURE.md, « Contrat de capture »).
 * « Masquer l'interface » (#725, ADR 0166) cache tout sauf le bac : la racine relaie le
 * clavier et le pointeur à `HiddenInterfaceState` et cache ses enfants (`app.scss`).
 */
@Component({
  selector: 'app-root',
  imports: [
    AboutPage,
    AquariumHost,
    BeginnerGuide,
    CommandsHelp,
    ControlPanel,
    DashboardFrame,
    DashboardStatus,
    DayIndicator,
    DecorBadge,
    DecorEditor,
    FirstTankPath,
    ClassroomScenarioPanel,
    GuidedTour,
    Pharmacy,
    PhotoAlbum,
    ShareOffer,
    CareSessionPanel,
    SpeciesWiki,
    ViewPresetsBar,
    Welcome,
    FreeCameraPad,
    FollowBadge,
    AnimalCartel,
    SpeciesLegend,
    HiddenInterfaceHint,
    LowCapacitySuggestion,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.app--ui-hidden]': 'hiddenInterface.hidden()',
    '[class.app--cursor-hidden]': 'hiddenInterface.cursorHidden()',
    '[attr.data-interface-hidden]': 'hiddenInterface.hidden()',
  },
})
export class App {
  private readonly win = inject(DOCUMENT).defaultView;
  /** Qualité du rendu (ADR 0194), réglée avant la création de la vue. */
  private readonly renderQuality = inject(RenderQualityState);
  private readonly params = parseCaptureParams(this.win?.location.search ?? '');
  /** Mode capture : interface masquée. */
  private readonly capture = this.params.capture;
  /**
   * Vue fond d'écran (#279, ADR 0079) : `fond=1` ou globale `aqfishFond` du paquet ; aucune
   * interface, seul le canvas est affiché.
   */
  private readonly wallpaper = this.params.wallpaper || readWallpaperGlobal(this.win) !== null;
  /** Interface affichée : ni en capture, ni en fond d'écran. */
  protected readonly interfaceShown = !this.capture && !this.wallpaper;

  private readonly exclusivePanels = inject(EXCLUSIVE_PANELS);
  private readonly exclusiveCurve = inject(EXCLUSIVE_CURVE);
  // Requêtes par nom de référence (`#help`, `#panel`), pas par classe : une référence à
  // `ControlPanel` comme valeur le chargerait hors du bloc `@defer`.
  private readonly help = viewChild<CommandsHelp>('help');
  private readonly panel = viewChild<ControlPanel>('panel');
  private readonly status = viewChild<DashboardStatus>('status');
  private readonly frame = viewChild<DashboardFrame>('frame');
  private readonly legend = viewChild<SpeciesLegend>('legend');
  /**
   * Languette du parcours : masquée tant que « Réglages » est ouvert (#527) ou qu'un détail
   * du bandeau santé et alertes est déplié (#592).
   */
  protected readonly firstTankPathShown = computed(() =>
    firstTankPathVisible(this.panel()?.open() ?? false, this.status()?.detailOpen() ?? false),
  );
  private readonly aquarium = viewChild<AquariumHost>('aquarium');
  /** Scénario guidé en cours (#1117) : son panneau prend la place du parcours. */
  protected readonly scenario = inject(ClassroomScenarioSession);
  /** Nom du bac affiché, repris dans le nom du fichier des mesures exportées (#1116). */
  protected readonly shownTankName = computed(
    () =>
      this.aquarium()
        ?.tankList()
        .find((tank) => tank.selected)?.name ?? '',
  );
  private readonly wiki = viewChild<SpeciesWiki>('wiki');
  private readonly pharmacy = viewChild<Pharmacy>('pharmacy');
  private readonly album = viewChild<PhotoAlbum>('album');
  /** « Masquer l'interface » (#725) : interrupteur dans « Affichage », touche `I`. */
  protected readonly hiddenInterface = inject(HiddenInterfaceState);

  constructor() {
    this.renderQuality.applyStartup();
    // Accueil, guide et scénarios : jamais en mode capture ni en fond d'écran (#279).
    if (this.interfaceShown) {
      // Lien d'un scénario (#1119) : le scénario se lance dès que le bac est prêt ; l'accueil et
      // le guide de première visite ne le recouvrent pas (ils restent dus à la visite suivante).
      const link = this.scenario.openFromLink(this.win?.location.search ?? '');
      if (link.kind !== 'ok') {
        this.startWelcome();
      }
      this.scenario.follow(() => this.aquarium());
      // Scénario lancé depuis le guide (#1117) : le wiki d'où vient le guide se referme, pour
      // laisser voir le bac et le panneau du scénario (sur téléphone, il couvre tout l'écran).
      effect(() => {
        if (this.scenario.launched() > 0) {
          untracked(() => this.wiki()?.close());
        }
      });
      const stop = listenToHiddenInterface(inject(DOCUMENT), this.hiddenInterface);
      inject(DestroyRef).onDestroy(stop);
    }
    // Au masquage, la fenêtre des réglages (où est l'interrupteur) se referme et le focus
    // quitte les contrôles cachés : `I` doit marcher tout de suite.
    effect(() => {
      if (this.hiddenInterface.hidden()) {
        untracked(() => this.onInterfaceHidden());
      }
    });
  }

  /**
   * Première visite (#240, ADR 0072) : le guide s'ouvre une fois. Toute première visite (#917,
   * ADR 0210) : l'accueil à deux portes prend sa place, et le guide est compté comme vu (il
   * reste dans le wiki). À appeler dans le constructeur (contexte d'injection).
   */
  private startWelcome(): void {
    const guide = inject(BeginnerGuideState);
    if (inject(WelcomeState).startup(guide.firstVisit())) {
      guide.markSeen();
    } else {
      guide.showOnFirstVisit();
    }
  }

  /** Interface masquée : referme la fenêtre des réglages et rend le focus à la page. */
  private onInterfaceHidden(): void {
    this.panel()?.close();
    const active = this.win?.document.activeElement;
    if (active instanceof HTMLElement && active !== this.win?.document.body) {
      active.blur();
    }
  }

  /**
   * « Commandes » replié par l'ouverture de la fenêtre des réglages (#722), à redéplier à sa
   * fermeture.
   */
  private helpFoldedForSettings = false;

  /**
   * « Commandes » déplié (bouton ou touche `?`, même fenêtre des réglages ouverte) : referme
   * la fenêtre des réglages à toute largeur (#722) ; sur écran étroit, quitte aussi l'éditeur
   * de décor (#136, #167).
   */
  protected onHelpOpened(): void {
    this.album()?.close();
    this.wiki()?.close();
    this.pharmacy()?.close();
    this.panel()?.close();
    this.helpFoldedForSettings = false;
    if (this.exclusivePanels()) {
      this.aquarium()?.decorEdit.setEditing(false);
    }
    this.foldCurveIfExclusive();
  }

  /** Légende dépliée : replie la courbe d'une jauge, qui la recouvrirait (#1479). */
  protected onLegendOpened(): void {
    this.foldCurveIfExclusive();
  }

  /**
   * Courbe d'une jauge dépliée : sur écran étroit, replie « Commandes » et la légende, qui la
   * recouvriraient ou qu'elle recouvrirait (#1479, #1480), sans mémoriser ce repli.
   */
  protected onCurveOpened(): void {
    if (this.exclusiveCurve()) {
      this.help()?.fold();
      this.legend()?.fold();
    }
  }

  private foldCurveIfExclusive(): void {
    if (this.exclusiveCurve()) {
      this.frame()?.foldCurve();
    }
  }

  /**
   * « Réglages » déplié : quitte l'éditeur de décor, qui occupe la même place (#167), et
   * replie « Commandes » à toute largeur, sans mémoriser ce repli (#136, #722 : fenêtre
   * exclusive avec les autres panneaux).
   */
  protected onPanelOpened(): void {
    this.album()?.close();
    this.wiki()?.close();
    this.pharmacy()?.close();
    this.aquarium()?.decorEdit.setEditing(false);
    // Écran étroit : repli définitif, comme avant (#136) ; plus large, l'aide-mémoire revient
    // à la fermeture de la fenêtre, l'écran d'avant est retrouvé.
    const help = this.help();
    this.helpFoldedForSettings = !this.exclusivePanels() && (help?.open() ?? false);
    help?.fold();
  }

  /** Fenêtre des réglages refermée par l'utilisateur : « Commandes » revient s'il était là. */
  protected onPanelClosed(): void {
    if (this.helpFoldedForSettings) {
      this.helpFoldedForSettings = false;
      this.help()?.unfold();
    }
  }

  /**
   * Raclette ou sécateur pris ou posé dans la barre du bas (#722) : la fenêtre des réglages se
   * referme, pour que le bac reste cliquable.
   */
  protected onToolToggled(): void {
    this.panel()?.close();
  }

  /**
   * « Éditer le décor » (#167) : l'éditeur prend la place de « Réglages », replié, et, sur
   * écran étroit, celle de « Commandes ».
   */
  protected onEditRequested(): void {
    this.album()?.close();
    this.wiki()?.close();
    this.pharmacy()?.close();
    this.panel()?.close();
    if (this.exclusivePanels()) {
      this.help()?.fold();
    }
    this.aquarium()?.decorEdit.setEditing(true);
  }

  /**
   * Wiki des espèces déplié (#287) : replie « Réglages » et « Commandes » (sans mémoriser ce
   * repli) et quitte l'éditeur de décor, à toute largeur.
   */
  protected onWikiOpened(): void {
    this.album()?.close();
    this.pharmacy()?.close();
    this.panel()?.close();
    this.help()?.fold();
    this.aquarium()?.decorEdit.setEditing(false);
  }

  /**
   * Bouton « Wiki » d'une alerte (#366, points blancs) : ouvre le wiki sur la page demandée ;
   * le wiki signale son ouverture (`onWikiOpened`), qui replie les autres panneaux.
   */
  protected onWikiPageRequested(page: GuidePage): void {
    this.wiki()?.showPage(page);
  }

  /** « Fiche » du cartel d'un animal (#919) : le wiki s'ouvre sur la fiche de son espèce. */
  protected onWikiSpeciesRequested(species: SpeciesId): void {
    this.wiki()?.showSpecies(species);
  }

  /**
   * Pharmacie du bac dépliée (#533) : exclusive avec tous les autres panneaux, comme le wiki,
   * dont elle occupe la place.
   */
  protected onPharmacyOpened(): void {
    this.album()?.close();
    this.wiki()?.close();
    this.panel()?.close();
    this.help()?.fold();
    this.aquarium()?.decorEdit.setEditing(false);
  }

  /**
   * Album photo ouvert (#860) : fenêtre modale, exclusive avec tous les autres panneaux, comme
   * la pharmacie.
   */
  protected onAlbumOpened(): void {
    this.wiki()?.close();
    this.pharmacy()?.close();
    this.panel()?.close();
    this.help()?.fold();
    this.aquarium()?.decorEdit.setEditing(false);
  }
}
