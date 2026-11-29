import { relative } from 'node:path';

import type { FullResult, Reporter, TestCase } from '@playwright/test/reporter';

/**
 * Rapporteur de la CI (#887, docs/PIEGES.md) : quand le délai global (`globalTimeout`) est
 * atteint, Playwright compte le test en cours parmi les « did not run » sans le nommer. Ce
 * rapporteur garde les tests commencés et pas finis, et les nomme à la fin d'une exécution
 * interrompue par le délai global, pour savoir lequel bloquait la part.
 */
export default class RapporteurDelaiGlobal implements Reporter {
  private readonly enCours = new Map<string, TestCase>();

  onTestBegin(test: TestCase): void {
    this.enCours.set(test.id, test);
  }

  onTestEnd(test: TestCase): void {
    this.enCours.delete(test.id);
  }

  onEnd(result: FullResult): void {
    if (result.status !== 'timedout') return;
    const titres = [...this.enCours.values()].map(titreComplet);
    const liste = titres.length > 0 ? titres.join('\n  ') : '(aucun test en cours)';
    process.stdout.write(
      `\nDélai global atteint (#887). Tests en cours à l'arrêt :\n  ${liste}\n\n`,
    );
  }

  printsToStdio(): boolean {
    return false;
  }
}

/** `[projet] › e2e/fichier.spec.ts:ligne › bloc › titre`, comme le rapporteur `list`. */
function titreComplet(test: TestCase): string {
  const [projet, , ...titres] = test.titlePath().filter((partie) => partie !== '');
  const fichier = relative(process.cwd(), test.location.file);
  return [`[${projet}]`, `${fichier}:${test.location.line}`, ...titres].join(' › ');
}
