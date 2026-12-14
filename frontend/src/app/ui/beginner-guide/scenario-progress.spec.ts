import { TestBed } from '@angular/core/testing';

import { ScenarioProgress } from './scenario-progress';

/** Barre d'avancement rendue pour `done` réussis sur `total`, prochain `nextTitle`. */
async function render(done: number, total: number, nextTitle: string | null): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(ScenarioProgress);
  fixture.componentRef.setInput('done', done);
  fixture.componentRef.setInput('total', total);
  fixture.componentRef.setInput('nextTitle', nextTitle);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const fillWidth = (root: HTMLElement): string =>
  root.querySelector<HTMLElement>('.progress__fill')?.style.width ?? '';

describe('Avancement du parcours des scénarios (#1179)', () => {
  it('largeur de la barre proportionnelle aux réussis', async () => {
    expect(fillWidth(await render(0, 12, 'A'))).toBe('0%');
    expect(fillWidth(await render(3, 12, 'A'))).toBe('25%');
    expect(fillWidth(await render(12, 12, null))).toBe('100%');
  });

  it('cas limites : liste vide, plus de réussis que de scénarios, valeur négative', async () => {
    expect(fillWidth(await render(0, 0, null))).toBe('0%');
    expect(fillWidth(await render(15, 12, null))).toBe('100%');
    expect(fillWidth(await render(-1, 12, 'A'))).toBe('0%');
  });

  it('prochain conseillé ou message de fin, jamais les deux', async () => {
    const pending = await render(1, 12, 'Trop de poissons');
    expect(pending.querySelector('[data-guide-scenario-next-text]')?.textContent?.trim()).toBe(
      'Prochain conseillé : « Trop de poissons »',
    );
    expect(pending.querySelector('[data-guide-scenarios-all-done]')).toBeNull();

    const finished = await render(12, 12, null);
    expect(finished.querySelector('[data-guide-scenario-next-text]')).toBeNull();
    expect(finished.querySelector('[data-guide-scenarios-all-done]')).not.toBeNull();
  });
});
