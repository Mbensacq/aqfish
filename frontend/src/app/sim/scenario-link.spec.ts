// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { CLASSROOM_SCENARIOS, OVERSTOCK_SCENARIO } from './classroom-scenarios';
import {
  MAX_SCENARIO_ID_LENGTH,
  parseScenarioLink,
  scenarioLinkUrl,
  SCENARIO_PARAM,
} from './scenario-link';

describe('parseScenarioLink', () => {
  it('reconnaît chaque scénario proposé, avec ou sans « ? »', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(parseScenarioLink(`?scenario=${scenario.id}`)).toEqual({ kind: 'ok', scenario });
      expect(parseScenarioLink(`scenario=${scenario.id}`)).toEqual({ kind: 'ok', scenario });
    }
  });

  it('lit le paramètre parmi d’autres', () => {
    expect(parseScenarioLink('?vitesse=4&scenario=trop-de-poissons&heure=8')).toEqual({
      kind: 'ok',
      scenario: OVERSTOCK_SCENARIO,
    });
  });

  it('sans paramètre, vide ou fait d’espaces : aucun scénario', () => {
    expect(parseScenarioLink('')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?seed=3')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?scenario=')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?scenario')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?scenario=%20%20')).toEqual({ kind: 'none' });
    expect(parseScenarioLink('?scenario=+++')).toEqual({ kind: 'none' });
  });

  it('identifiant inconnu : renvoyé tel quel, décodé', () => {
    expect(parseScenarioLink('?scenario=marée-noire')).toEqual({
      kind: 'unknown',
      id: 'marée-noire',
    });
    expect(parseScenarioLink('?scenario=mar%C3%A9e%20noire')).toEqual({
      kind: 'unknown',
      id: 'marée noire',
    });
    // La casse compte : les identifiants sont en minuscules.
    expect(parseScenarioLink('?scenario=Trop-de-poissons').kind).toBe('unknown');
  });

  it('enlève les espaces de bord avant de chercher', () => {
    expect(parseScenarioLink('?scenario=%20trop-de-poissons+')).toEqual({
      kind: 'ok',
      scenario: OVERSTOCK_SCENARIO,
    });
  });

  it('paramètre répété : seul le premier compte', () => {
    expect(parseScenarioLink('?scenario=trop-de-poissons&scenario=inconnu')).toEqual({
      kind: 'ok',
      scenario: OVERSTOCK_SCENARIO,
    });
    expect(parseScenarioLink('?scenario=inconnu&scenario=trop-de-poissons')).toEqual({
      kind: 'unknown',
      id: 'inconnu',
    });
  });

  it('identifiant trop long : inconnu, borné, sans recherche', () => {
    const long = 'a'.repeat(10_000);
    const result = parseScenarioLink(`?scenario=${long}`);
    expect(result).toEqual({ kind: 'unknown', id: `${'a'.repeat(MAX_SCENARIO_ID_LENGTH)}…` });
    // Juste à la limite : cherché normalement.
    const atLimit = 'b'.repeat(MAX_SCENARIO_ID_LENGTH);
    expect(parseScenarioLink(`?scenario=${atLimit}`)).toEqual({ kind: 'unknown', id: atLimit });
  });

  it('pourcentage mal formé : ne lève pas', () => {
    expect(() => parseScenarioLink('?scenario=%E0%A4%A')).not.toThrow();
    expect(parseScenarioLink('?scenario=%E0%A4%A').kind).toBe('unknown');
  });
});

describe('scenarioLinkUrl', () => {
  it('ajoute le paramètre à l’adresse du bac complet', () => {
    expect(scenarioLinkUrl('https://exemple.fr/aqfish/', 'trop-de-poissons')).toBe(
      'https://exemple.fr/aqfish/?scenario=trop-de-poissons',
    );
  });

  it('encode l’identifiant', () => {
    expect(scenarioLinkUrl('https://exemple.fr/', 'a b&c')).toBe(
      'https://exemple.fr/?scenario=a%20b%26c',
    );
  });

  it('aller-retour : chaque lien produit relance son scénario', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      const url = new URL(scenarioLinkUrl('https://exemple.fr/aqfish/', scenario.id));
      expect(url.hash).toBe('');
      expect(url.searchParams.get(SCENARIO_PARAM)).toBe(scenario.id);
      expect(parseScenarioLink(url.search)).toEqual({ kind: 'ok', scenario });
    }
  });
});
