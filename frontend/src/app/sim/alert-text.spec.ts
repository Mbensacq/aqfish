// @vitest-environment node
import {
  ALERT_TEXTS,
  alertText,
  animalCountText,
  composeAlertText,
  joinAlertTexts,
  type AlertTextKey,
} from './alert-text';

describe('textes décrits des alertes (#1051)', () => {
  it('compose une clé sans valeur, puis avec ses valeurs', () => {
    expect(composeAlertText(alertText('ph.abnormal'))).toBe('pH anormal');
    expect(composeAlertText(alertText('changeWater', { percent: 30 }))).toBe(
      'Changer l’eau (30 % renouvelés)',
    );
  });

  it('compose les valeurs décrites avant de les insérer', () => {
    const text = alertText('hunger.starvingCause', { animals: animalCountText(3) });
    expect(composeAlertText(text)).toBe('3 animaux sans repas depuis longtemps');
  });

  it('accorde le nombre d’animaux : 0 et 1 au singulier, au-delà au pluriel', () => {
    expect(composeAlertText(animalCountText(0))).toBe('0 animal');
    expect(composeAlertText(animalCountText(1))).toBe('1 animal');
    expect(composeAlertText(animalCountText(2))).toBe('2 animaux');
  });

  it('lie une liste deux à deux ; une liste vide ne donne rien', () => {
    expect(joinAlertTexts([], 'join.comma')).toBeNull();
    const one = joinAlertTexts([alertText('health.hunger')], 'join.comma');
    expect(one && composeAlertText(one)).toBe('faim');
    const three = joinAlertTexts(
      [alertText('health.badWater'), alertText('health.hunger'), alertText('health.ph')],
      'join.comma',
    );
    expect(three && composeAlertText(three)).toBe('eau mauvaise, faim, pH hors plage');
    const pairs = joinAlertTexts(
      [alertText('health.hunger'), alertText('health.ph')],
      'join.semicolon',
    );
    expect(pairs && composeAlertText(pairs)).toBe('faim ; pH hors plage');
  });

  it('compose avec une autre langue, valeurs décrites comprises', () => {
    const upper = (key: AlertTextKey, params: Readonly<Record<string, string | number>>) =>
      `${key}(${Object.values(params).join('|')})`;
    const text = alertText('hunger.starvingCause', { animals: animalCountText(1) });
    expect(composeAlertText(text, upper)).toBe('hunger.starvingCause(animals.one(1))');
  });

  it('une valeur manquante est une erreur de développeur, jamais un texte troué', () => {
    expect(() => composeAlertText(alertText('changeWater'))).toThrow(RangeError);
  });

  it('aucun texte vide ni blanc au bord', () => {
    for (const text of Object.values(ALERT_TEXTS)) {
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
    }
  });
});
