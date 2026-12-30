# 0221 — Des algues au récif, picorées par le chirurgien bleu

- Statut : acceptée
- Date : 2026-12-26
- Auteur : Dev, cycle 549, issue #1394

## Contexte

L'issue #1394 demande un chirurgien bleu qui broute les algues contre les roches, et des algues
qui diminuent à chaque coup de bec. Or l'ADR 0109 n'en fait pousser que dans les bacs vitrés d'eau
douce : au récif, seul bac du chirurgien, `WaterState.algae` restait toujours vide et le geste
n'aurait jamais été vu en jeu. Les algues sont des plaques sur les vitres ; la roche n'en porte
pas, et l'issue écarte toute nouvelle donnée.

## Décision

1. **Les algues poussent aussi au récif** (`hasAlgae`), avec les règles de l'ADR 0109 : rien en eau
   propre, pousse au-delà de 20 mg/L de nitrates. Raclette, alerte et sauvegarde inchangées. La
   lampe à régler et le voile d'encrassement restent réservés à l'eau douce (`isFreshwaterTank`).
2. **Le chirurgien picore les roches** (`sim/rock-graze.ts`), un épisode au plus par fenêtre de
   40 s, de jour, s'il a faim, s'il y a des algues et aucune nourriture dans le bac. Il s'arrête à un
   point calculé sur les voxels de la roche ; chaque coup de bec retire 1 % d'une plaque, réparti
   sur les plaques des vitres.
3. **Posture partagée** : la simulation incline le poisson jusqu'à `maxPitch` (20°, borne vérifiée
   par les sauvegardes) ; le rendu penche le corps à 34°, museau sur la pierre, comme pour le guet
   du gobie.
4. À gros pas, sans nage, il mange à son rythme moyen (`PECK_DUTY`).

## Options écartées

- **L'ajouter à `GRAZERS`** : il mangerait en continu, où qu'il nage, sans lien avec le geste.
- **Des plaques d'algues sur les roches** : nouvelle donnée et nouveau rendu, hors périmètre.
- **Picorer sans algues dans l'eau** : contraire au critère « pas d'algues, pas de geste ».

## Conséquences

- Un récif aux nitrates élevés verdit, ce qui était réservé à l'eau douce. Ses chirurgiens
  freinent les algues sans remplacer le changement d'eau.
- Récif par défaut en eau propre : nage et empreintes inchangées. Seule l'empreinte de
  « Le récif et ses anémones » change (nitrates de départ à 25 mg/L).
- L'alerte « algues » du récif a ses propres textes, sans éclairage à réduire (#1405).
