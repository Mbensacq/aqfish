import type { AquariumView } from '../../render/aquarium-view';
import { firstOfSpecies, followedFish, shownPositionInto } from '../../render/follow-camera';
import { moodBilanInto, moodOf, type MoodBilan } from '../../sim/mood';
import type { Mutable, World } from '../../sim/world-types';
import type { FollowStore } from './follow-store';

/**
 * Mène le suivi demandé à `FollowStore` à chaque image (#893) : choisit l'animal à la première
 * image, lit sa position affichée et fait avancer la caméra (`CameraController.stepFollow`).
 * Le suivi s'arrête (la demande est effacée) si l'espèce n'a plus d'animal, si l'animal meurt
 * ou quitte le bac affiché, si un geste ou un préréglage l'a interrompu, ou en vue non
 * interactive (capture, fond d'écran). Publie aussi l'humeur de l'animal suivi (#909) et
 * contourne l'animal dans la scène (#919). Sans allocation par image.
 */
export class FollowDriver {
  /** Position affichée de l'animal suivi, réécrite à chaque image. */
  private readonly point: [number, number, number] = [0, 0, 0];
  /** Vrai entre le début du suivi par la caméra et son arrêt. */
  private active = false;
  /** Bilan d'humeur du bac (#909), réécrit à chaque image. */
  private readonly bilan: Mutable<MoodBilan> = {
    time: 0,
    glassTap: undefined,
    foodInWater: false,
    deadInTank: false,
  };

  constructor(private readonly store: FollowStore) {}

  /**
   * Un pas de suivi : `alpha` est l'interpolation du rendu des poissons, `realDt` le temps réel
   * écoulé (s), `smooth` faux avec « Réduire les mouvements ». Renvoie `true` si la caméra a
   * bougé.
   */
  step(
    view: AquariumView,
    world: World | null,
    alpha: number,
    realDt: number,
    smooth: boolean,
  ): boolean {
    const request = this.store.request();
    if (request === null) {
      // Demande effacée (« Arrêter de suivre », Échap) : la caméra reste où elle est.
      if (this.active) {
        this.active = false;
        view.cameras.stepFollow(null, 0, smooth);
        view.setFollowOutline(null);
      }
      return false;
    }
    if (world === null) {
      return false;
    }
    let id = request.id;
    if (id === null) {
      const first = firstOfSpecies(world.entities, request.species);
      if (first === null || !view.cameras.startFollow()) {
        this.store.stop();
        return false;
      }
      id = first.id;
      this.active = true;
      this.store.lock(request.species, id);
    }
    const fish = followedFish(world.entities, id);
    const point = fish === null ? null : shownPositionInto(fish, alpha, this.point);
    if (fish !== null) {
      // Humeur (#909) : lecture seule du monde ; le signal ne notifie qu'au changement.
      this.store.mood.set(moodOf(fish, moodBilanInto(world, this.bilan)));
    }
    if (!view.cameras.stepFollow(point, realDt, smooth)) {
      this.active = false;
      view.setFollowOutline(null);
      this.store.stop();
      return false;
    }
    // Contour de l'animal suivi (#919), reposé à chaque image : une vue neuve le reprend.
    view.setFollowOutline(id);
    return true;
  }
}
