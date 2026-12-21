// @vitest-environment node
import { frenchTransferText, tenthValue, transferText, transferTextSubject } from './transfer-text';

/** Valeur composée en français (texte décrit ou valeur insérée telle quelle). */
function french(value: ReturnType<typeof tenthValue>): string {
  return typeof value === 'object' ? frenchTransferText(value) : String(value);
}

describe('textes d’un transfert refusé (#1102)', () => {
  it('dixièmes : virgule en français, entier et valeur non finie tels quels', () => {
    expect(french(tenthValue(25))).toBe('25');
    expect(french(tenthValue(25.04))).toBe('25');
    expect(french(tenthValue(25.46))).toBe('25,5');
    expect(french(tenthValue(-1.25))).toBe('-1,2');
    expect(french(tenthValue(0))).toBe('0');
    expect(french(tenthValue(Number.NaN))).toBe('NaN');
    expect(french(tenthValue(Number.POSITIVE_INFINITY))).toBe('Infinity');
  });

  it('espèce, milieu ou phrase selon la clé', () => {
    expect(transferTextSubject('plural.neon')).toEqual({ species: 'neon' });
    expect(transferTextSubject('environment.recif')).toEqual({ environment: 'recif' });
    expect(transferTextSubject('environment')).toBeNull();
    expect(frenchTransferText(transferText('plural.neon'))).toBe('néons');
  });
});
