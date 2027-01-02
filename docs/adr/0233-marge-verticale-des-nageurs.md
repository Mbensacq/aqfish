# 0233 — Marge verticale distincte ; koï de 17 cm

- Statut : acceptée ; complète l'ADR 0027 (taille du koï, marge aux parois)
- Date : 2027-01-02
- Auteur : Dev, cycle 602, issue #99 (point 2)

## Contexte

`wallMargin` éloigne le centre d'un nageur des parois, du fond et de la surface. Elle couvre au
moins la demi-longueur du corps : dans les 30 cm d'eau du bassin, un koï plus long que 14 cm
perdait sa bande de nage en hauteur (ADR 0027). Or un nageur reste presque à l'horizontale :
il lui faut bien moins de place au-dessus du fond que devant une paroi.

## Décision

- **`SpeciesDefinition.verticalMargin`**, facultative : distance du centre au fond et à la
  surface. Absente, c'est `wallMargin`, et les bornes sont les mêmes au bit près
  (`sim/swim-margins.ts`). Réservée aux nageurs. Elle couvre au moins la hauteur du museau sous le
  centre à la plus forte inclinaison de l'espèce (`steepestDive`, fouille tête en bas comprise).
- **Koï de 17 cm** (14 auparavant), `verticalMargin` de 7 cm : la bande de nage garde 16 cm. Tête
  en bas au plancher de nage, le coin le plus bas du modèle en voxels reste 5 mm au-dessus
  du fond (1 mm à 18 cm, dans le fond à 19 cm).
- **`wallMargin` du koï à 8,5 cm** : la demi-longueur, du museau au pédoncule, comme les autres
  espèces. Elle sert aussi à éviter les pierres.
- Espacement du banc mis à la même échelle : séparation 36 cm, distance minimale 19 cm (sinon
  deux koïs de 17 cm pouvaient se recouvrir à 16 cm).

- **Sauvegardes d'avant** : un koï enregistré entre 7 et 8,5 cm du bord serait refusé, et le bac
  avec lui. À la relecture, il est ramené dans ses bornes actuelles
  (`sim/save-former-margins.ts`) ; une position hors des anciennes bornes reste refusée.

## Options écartées

- **Marge verticale calculée pour toutes les espèces** : les trajectoires de tous les bacs
  changeraient sans besoin.
- **`wallMargin` qui couvre aussi la caudale** (12,5 cm) : plus rien ne dépasse du bord, mais les
  koïs évitent alors les pierres de trop loin. Mesure sur 24 graines : sur un fond rocheux, un
  koï fouille tête en bas dans 3 mondes au lieu de 24 ; un objet nouveau n'attire plus le koï
  que dans 1 monde au lieu de 24. À 8,5 cm, 24 et 24, comme avant.
- **Bassin plus profond** : change le décor, le volume, la capacité et toutes les captures.

## Conséquences

- Seuls changent le bassin et un bac en mode décor qui contient un koï. La charge des koïs dans l'eau et leur besoin de
  capacité ne bougent pas : ils ont leur propre longueur (ADR 0201).
- La caudale, que `wallMargin` n'a jamais comptée, peut dépasser du bord quand le koï
  s'en détourne : 3,4 cm au plus, contre 2,4 cm à 14 cm (deux jours de jeu, graines 1 à 3,
  rectangle et haricot). L'éviter demanderait une marge au bord distincte de celle aux pierres.
- Un koï mort pèse davantage dans l'eau (cube de la longueur du modèle, `sim/mortality.ts`) : 1,8
  fois plus d'ammoniaque.
