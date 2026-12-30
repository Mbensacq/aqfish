/**
 * Catalogue français de la fiche des espèces (#1068, ADR 0212) : partie de `catalog-fr.ts`,
 * fusionnée dans `FR`. Intitulés, valeurs, statuts et mises en garde de `sim/species-sheet.ts`
 * (`sheetText.<clé>`), mot pour mot (un test le vérifie) : la simulation garde les siens
 * (tests, verdicts, empreintes). Les mises en garde sont numérotées par espèce
 * (`sheetText.note.<espèce>.<n>`), dans l'ordre de la fiche, hors celle du milieu des
 * amphibiens semi-terrestres (`sheetText.note.milieu`), composée avec ses volumes.
 */
export const SHEET_FR = {
  'sheetText.label.adultSize': 'Taille adulte',
  'sheetText.label.temperaturePreferred': 'Température préférée',
  'sheetText.label.temperatureTolerated': 'Température tolérée',
  'sheetText.label.phPreferred': 'pH préféré',
  'sheetText.label.phTolerated': 'pH toléré',
  'sheetText.label.diet': 'Régime',
  'sheetText.label.temperament': 'Caractère',
  'sheetText.label.minGroup': 'Groupe minimal',
  'sheetText.label.minLiters': 'Volume conseillé',
  'sheetText.label.avoid': 'À éviter avec',
  'sheetText.label.legal': 'Statut légal en France',
  'sheetText.label.behavior': 'Comportement',
  'sheetText.label.hardness.gh': 'Dureté (GH)',
  'sheetText.label.hardness.kh': 'Dureté carbonatée (KH)',
  'sheetText.label.lifespan': 'Durée de vie',
  'sheetText.label.ammonia': 'Ammoniaque (seuils du jeu)',
  'sheetText.label.nitrite': 'Nitrite (seuils du jeu)',
  'sheetText.label.nitrate': 'Nitrate (seuils du jeu)',
  'sheetText.diet.omnivore': 'omnivore',
  'sheetText.diet.carnivore': 'carnivore',
  'sheetText.diet.herbivore': 'herbivore',
  'sheetText.temperament.paisible': 'paisible',
  'sheetText.temperament.territorial': 'territorial',
  'sheetText.temperament.predateur': 'prédateur des plus petits',
  'sheetText.behavior.digs': 'fouille le sable à la recherche de la nourriture tombée',
  'sheetText.behavior.digsHeadDown':
    'fouille le fond tête en bas, queue relevée, à la recherche de la nourriture tombée',
  'sheetText.behavior.grazes': 'broute les algues des vitres',
  'sheetText.behavior.territory': 'défend un petit territoire, sans blesser ses voisins',
  'sheetText.behavior.courts':
    'le mâle parade devant les femelles : il se place à leur flanc et frémit, caudale déployée',
  'sheetText.behavior.watches':
    "guette à l'entrée de son terrier, tête dehors, et jaillit sur la nourriture toute proche",
  'sheetText.behavior.pecks': 'picore les algues, penché museau contre les roches',
  'sheetText.value.size': '{size} cm',
  'sheetText.value.alone': 'peut vivre seul',
  'sheetText.value.group': '{count} individus',
  'sheetText.value.liters': '{liters} L',
  'sheetText.value.milieuLiters': '{liters} L de milieu',
  'sheetText.value.avoidNone': 'aucune espèce du jeu',
  'sheetText.value.lifespan': '{years} ans',
  'sheetText.value.lifespanRange': '{min} à {max} ans',
  'sheetText.value.threshold':
    'à surveiller dès {watch}, eau mauvaise dès {bad} mg/L (toutes espèces)',
  'sheetText.status.source': 'Source : {reference}',
  'sheetText.status.approximation': 'Approximation de jeu',
  'sheetText.status.threshold': 'Approximation de jeu (ADR 0052)',
  'sheetText.status.legal': '{status} ; {confidence}',
  'sheetText.decimal': ',',
  'sheetText.note.milieu':
    'Volume compté sur le milieu entier, berge comprise : {first} L pour un adulte, {extra} L par adulte en plus, {min} L au moins',
  'sheetText.note.neon.1':
    'Les néons d’élevage s’adaptent mieux que les néons sauvages, venus de ruisseaux à l’eau acide et très douce',
  'sheetText.note.guppy.1':
    'Reproduction : vivipare, la femelle nourrie dans une eau saine met bas 2 à 6 alevins, qui grandissent cachés dans les plantes en trois étapes, pâles puis colorés, et se reproduisent adultes',
  'sheetText.note.corydora.1':
    'Reproduction : ovipare, un groupe nourri dans une eau saine pond 4 à 10 œufs sur la vitre et les plantes ; les adultes mangent ceux de la vitre, les autres éclosent en alevins',
  'sheetText.note.corydora.2':
    'Respiration : de temps en temps, il file à la surface avaler une bulle d’air, puis replonge aussitôt au fond',
  'sheetText.note.koi.1':
    'Fiche non vérifiée : aucun paramètre chiffré confirmé (FishBase et source vétérinaire à consulter)',
  'sheetText.note.grenouille.1':
    'Semi-aquatique : un quart de berge sèche environ, eau peu profonde (une dizaine de cm)',
  'sheetText.note.grenouille.2':
    'Espèce choisie faute d’anoure vérifié dans la documentation du projet : paramètres à recouper',
  'sheetText.note.triton.1':
    'Sans poissons ; éviter au-dessus de 23 °C ; préférer les sujets nés en captivité',
  'sheetText.note.triton.2':
    'Reproduction : de mars à juillet, entre 15 et 23 °C, la femelle pond ses œufs un à un et replie une feuille de plante aquatique sur chacun ; dans le jeu (approximation), un couple nourri pond un œuf à la fois dans une feuille libre d’une plante, et la larve n’est pas simulée',
  'sheetText.note.clown.1':
    'Vit très bien sans anémone ; les anémones hôtes sont déconseillées au débutant',
  'sheetText.note.clown.2':
    'Reproduction : couple monogame, œufs gardés par le mâle ; dans le jeu, petite ponte orange près de l’anémone, qu’un clown garde jusqu’à l’éclosion, et dont les larves partent avec le plancton (approximation de jeu)',
  'sheetText.note.chirurgien.1':
    'Pas pour débutant : 31 cm adulte, 300 L au moins, sujets surtout prélevés dans la nature',
  'sheetText.note.kuhli.1':
    'Se cache dans le sable et les racines : sol fin et cachettes indispensables',
  'sheetText.note.gourami.1':
    'Un couple plutôt qu’un groupe ; mâle parfois agressif envers les autres poissons à labyrinthe',
  'sheetText.note.gourami.2':
    'Respiration : poisson à labyrinthe, il monte régulièrement toucher la surface pour respirer l’air, puis reprend sa nage',
  'sheetText.note.platy.1':
    'Plusieurs femelles pour un mâle, qui sinon les harcèle ; eau plutôt dure (pH 7 à 8,2)',
  'sheetText.note.platy.2':
    'Reproduction : vivipare, la femelle nourrie dans une eau saine met bas 2 à 6 alevins, qui grandissent cachés dans les plantes en trois étapes ; durée de gestation du jeu',
  'sheetText.note.ancistrus.1':
    'Ne se nourrit pas seul d’algues : régime varié avec des légumes ; territorial envers ses congénères',
  'sheetText.note.otocinclus.1':
    'Pas pour un bac neuf : sujets presque tous prélevés dans la nature, fragiles à l’arrivée ; bac mûr, planté et riche en algues',
  'sheetText.note.braise.1':
    'Très paisible mais minuscule : à éviter avec des poissons turbulents ou bien plus grands',
  'sheetText.note.molly.1':
    'Eau dure et alcaline (pH 7 à 8,5, 15 à 30 °dGH) : déconseillé en bac communautaire ordinaire ; lignées d’élevage souvent fragiles',
  'sheetText.note.molly.2':
    'S’hybride avec le molly voile (P. latipinna) : une seule des deux espèces par bac',
  'sheetText.note.molly.3':
    'Reproduction : vivipare, la femelle nourrie dans une eau dure et saine met bas 2 à 6 alevins, qui grandissent cachés dans les plantes en trois étapes ; durée de gestation du jeu',
  'sheetText.note.miel.1':
    'Lent, vite intimidé : éviter les espèces territoriales ou agressives ; couvert de plantes en surface et couvercle (il saute)',
  'sheetText.note.miel.2':
    'Respiration : poisson à labyrinthe, il monte régulièrement toucher la surface pour respirer l’air, puis reprend sa nage',
  'sheetText.note.chromis.1': 'Vit en groupe ; proie des grands poissons prédateurs',
  'sheetText.note.gobie.1':
    'Vit dans un terrier qu’il partage avec une crevette Alpheus : sable profond nécessaire',
  'sheetText.note.gramma.1':
    'Territorial dans les roches ; agressif envers ses voisins en petit bac',
  'sheetText.note.crevette.1':
    'Nettoie les poissons de leurs parasites ; pas plus de deux par bac, elles s’entretuent à la mue',
  'sheetText.note.crevette.2':
    'Sensible aux variations de salinité : acclimatation lente ; jamais de sel ni de médicament',
  'sheetText.note.blennie.1':
    'Solitaire ; vit dans des tubes abandonnés, sur des roches couvertes d’algues',
  'sheetText.note.xipho.1':
    'Bac de 90 cm de long au moins ; un seul mâle dans un petit bac, les mâles se disputent ; plus de femelles que de mâles',
  'sheetText.note.xipho.2':
    'Poisson communautaire, mais sans très petites espèces : mange alevins et crevettes naines',
  'sheetText.note.xipho.3':
    'Eau dure (pH 7 à 8, 8 à 20 °dH) ; nuisible potentiel hors de son aire : ne jamais relâcher',
  'sheetText.note.cerise.1':
    'Seulement avec de petits poissons paisibles : les compagnons plus grands la prennent pour un en-cas',
  'sheetText.note.cerise.2': 'Intolérante aux médicaments à base de cuivre et aux nitrates élevés',
  'sheetText.note.neritine.1':
    'Eau dure et alcaline (pH 7,2 à 8,2) pour protéger la coquille ; intolérante au cuivre ; bac bien couvert, elle sort de l’eau',
  'sheetText.note.neritine.2':
    'Reproduction : de petites capsules blanches et dures collées sur le décor, qui n’éclosent pas en eau douce ; dans le jeu (approximation), un couple nourri entre 22 et 26 °C en colle quelques-unes sur les rochers à chaque période, et elles s’effacent sans éclore',
  'sheetText.note.rouge.1':
    'Poisson d’eau froide : sans chauffage, pas avec les poissons tropicaux ; bassin d’au moins 60 cm de profondeur par endroits',
  'sheetText.note.rouge.2':
    'Grand adulte : 100 L pour le premier, 50 L de plus par adulte ; ne jamais relâcher dans la nature',
  'sheetText.note.rouge.3':
    'Reproduction : fraie dès 15 °C, quand l’eau se réchauffe ; œufs déposés dans la végétation aquatique, éclosion en 48 à 72 h ; dans le jeu, le groupe nourri pond sous les nénuphars ou au pied des plantes, et les adultes mangent les œufs qu’ils croisent',
  'sheetText.note.nuage.1':
    'Poisson d’eau fraîche : sans chauffage ; une chaleur permanente raccourcit sa vie',
  'sheetText.note.nuage.2': 'Pas avec le poisson rouge, qui finit par le manger',
  'sheetText.note.nuage.3':
    'Rare à l’état sauvage (Chine, Viêt Nam) ; les sujets du commerce sont tous issus d’élevages : ne jamais relâcher dans la nature',
} as const satisfies Readonly<Record<string, string>>;
