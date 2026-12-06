/**
 * Catalogue français des guides de soins du wiki (#1046, ADR 0212) : partie de `catalog-fr.ts`,
 * fusionnée dans `FR`. Les textes sont ceux de `sim/care-guide.ts`, mot pour mot (un test le
 * vérifie) : la simulation garde les siens (sauvegardes, tests, messages de soin).
 *
 * Clés : `guides.title.<page>`, `guides.disclaimer`, `guides.label.<ligne>` (intitulés des
 * lignes), puis, pour chaque entrée, `guides.<page>.<entrée>.name`, une clé par ligne
 * (`guides.<page>.<entrée>.<ligne>`, même suffixe que l'intitulé) et `.source` (statut de
 * sourçage tel qu'affiché). L'entrée est l'identifiant de `sim/` écrit en camelCase.
 * `sourceText.projectDocumentation` est la mention mise en lien par `ui/source-text`.
 */
export const GUIDES_FR = {
  'sourceText.projectDocumentation': 'documentation du projet',

  'guides.title.produits': 'Produits et traitements',
  'guides.title.maladies': 'Maladies',
  'guides.title.entretien': 'Entretien',
  'guides.disclaimer':
    'Ce jeu n’est pas un avis vétérinaire : un animal réellement malade justifie un vétérinaire.',
  'guides.label.usage': 'Usage',
  'guides.label.dose': 'Dose',
  'guides.label.risks': 'Risques',
  'guides.label.inGame': 'Dans le jeu',
  'guides.label.advice': 'Conseil',
  'guides.label.unverified': 'Non vérifié',
  'guides.label.effect': 'Effet',
  'guides.label.franceStatus': 'Statut en France',
  'guides.label.evidence': 'Preuve',
  'guides.label.symptoms': 'Symptômes',
  'guides.label.cause': 'Cause',
  'guides.label.actions': 'Gestes',
  'guides.label.causes': 'Causes',
  'guides.label.avoid': 'Éviter',

  // produits
  'guides.produits.conditionneur.name': 'Conditionneur au thiosulfate (déchloreur)',
  'guides.produits.conditionneur.usage':
    'neutraliser le chlore et la chloramine de l’eau du robinet',
  'guides.produits.conditionneur.dose': 'selon l’étiquette',
  'guides.produits.conditionneur.risks':
    'avec la chloramine, libère de l’ammoniaque : pic dans un bac sans biofiltre mûr',
  'guides.produits.conditionneur.source': 'Source : documentation du projet (Merck)',
  'guides.produits.conditionneurAmmoniaque.name': 'Conditionneur liant l’ammoniaque',
  'guides.produits.conditionneurAmmoniaque.usage':
    'déchlorer et détoxifier temporairement l’ammoniaque et le nitrite',
  'guides.produits.conditionneurAmmoniaque.dose':
    '5 mL pour 200 L (étiquette reproduite par des revendeurs)',
  'guides.produits.conditionneurAmmoniaque.risks':
    'fausse lecture élevée d’ammoniaque avec les tests de Nessler',
  'guides.produits.conditionneurAmmoniaque.source':
    'Source : documentation du projet (étiquette Seachem via revendeurs, secondaire ; UF/IFAS FA16)',
  'guides.produits.bacteries.name': 'Bactéries nitrifiantes en bouteille',
  'guides.produits.bacteries.usage':
    'accélérer le cyclage d’un bac neuf (6 à 8 semaines sans aide)',
  'guides.produits.bacteries.risks': 'efficacité variable, non vérifiée de façon indépendante',
  'guides.produits.bacteries.inGame':
    'bouton « Bactéries » des réglages : 7 journées simulées (étiquette Stability), gain du filtre en approximation de jeu',
  'guides.produits.bacteries.source':
    'Source : documentation du projet (étiquettes via revendeurs, secondaire ; UF/IFAS)',
  'guides.produits.tests.name': 'Tests d’eau (réactifs ou bandelettes)',
  'guides.produits.tests.usage': 'mesurer ammoniaque, nitrite, nitrate, pH, KH, GH, chlore, cuivre',
  'guides.produits.tests.advice': 'pour l’ammoniaque, préférer le salicylate au Nessler',
  'guides.produits.tests.unverified': 'fiabilité comparée des bandelettes et des réactifs',
  'guides.produits.tests.inGame':
    'kits pH, ammoniaque, nitrites, nitrates et dureté dans la pharmacie : résultat après 10 s simulées, arrondi aux paliers de couleur du kit (approximation de jeu)',
  'guides.produits.tests.source': 'Source : documentation du projet (UF/IFAS FA16 ; Merck)',
  'guides.produits.charbon.name': 'Charbon actif',
  'guides.produits.charbon.usage': 'retirer médicaments, colorants, tanins et chlore',
  'guides.produits.charbon.risks':
    'à retirer du filtre pendant tout traitement : il retire le médicament',
  'guides.produits.charbon.source': 'Source : documentation du projet (Merck ; PubMed 18817004)',
  'guides.produits.sel.name': 'Sel non iodé',
  'guides.produits.sel.usage': 'parasites externes, stress, protection contre le nitrite',
  'guides.produits.sel.dose':
    '0,1 à 0,3 % pour un transport ; 0,5 à 1 % en bain de plusieurs heures',
  'guides.produits.sel.risks':
    'tétras (néons) et poissons électriques le tolèrent mal ; il ne s’évapore pas',
  'guides.produits.sel.source': 'Source : documentation du projet (UF/IFAS VM86 ; Merck)',
  'guides.produits.catappa.name': 'Feuilles de catappa',
  'guides.produits.catappa.usage': 'tanins, légère acidification, eau ambrée',
  'guides.produits.catappa.dose': '1 à 2 feuilles pour 20 L',
  'guides.produits.catappa.effect':
    'modeste, amorti par le KH ; fort seulement en eau peu tamponnée',
  'guides.produits.catappa.source': 'Source : documentation du projet (Seachem ; Nugroho et al.)',
  'guides.produits.bicarbonate.name': 'Bicarbonate de sodium',
  'guides.produits.bicarbonate.usage': 'remonter le KH et le pH',
  'guides.produits.bicarbonate.dose':
    'environ 30 mg/L par degré de KH (calcul, pas une dose d’étiquette)',
  'guides.produits.bicarbonate.risks': 'un pH plus haut rend l’ammoniaque plus toxique',
  'guides.produits.bicarbonate.source': 'Source : documentation du projet (calcul stœchiométrique)',
  'guides.produits.praziquantel.name': 'Praziquantel',
  'guides.produits.praziquantel.usage': 'vers plats des branchies et de la peau, cestodes',
  'guides.produits.praziquantel.dose': '5 mg/L en bain prolongé',
  'guides.produits.praziquantel.risks':
    'large marge de sécurité rapportée ; sans effet sur les crustacés parasites',
  'guides.produits.praziquantel.source': 'Source : documentation du projet (Merck)',
  'guides.produits.formol.name': 'Formol',
  'guides.produits.formol.usage': 'protozoaires, vers plats, oomycètes',
  'guides.produits.formol.dose':
    '15 à 25 mg/L en bain prolongé ; demi-dose pour les espèces sensibles',
  'guides.produits.formol.risks':
    'cancérogène ; consomme l’oxygène (aérer) ; jamais gardé sous 7 °C',
  'guides.produits.formol.source': 'Source : documentation du projet (Merck ; UF/IFAS FA006)',
  'guides.produits.cuivre.name': 'Cuivre (sulfate de cuivre, cuivre aminé)',
  'guides.produits.cuivre.usage': 'points blancs et autres protozoaires',
  'guides.produits.cuivre.risks':
    'toxique pour invertébrés, escargots, coraux et amphibiens ; jamais en eau douce peu tamponnée (alcalinité sous 50 mg/L)',
  'guides.produits.cuivre.source': 'Source : documentation du projet (Merck ; Texas A&M)',
  'guides.produits.antibiotiques.name': 'Antibiotiques et métronidazole',
  'guides.produits.antibiotiques.usage': 'infections bactériennes, flagellés intestinaux',
  'guides.produits.antibiotiques.franceStatus':
    'sur ordonnance (règlement UE 2019/6) ; diagnostic nécessaire',
  'guides.produits.antibiotiques.source': 'Source : documentation du projet (Merck ; Vetofish)',
  'guides.produits.melaleuca.name': 'Huile de mélaleuca (« antibactérien naturel »)',
  'guides.produits.melaleuca.usage': 'vendu contre les infections',
  'guides.produits.melaleuca.evidence':
    'efficacité non démontrée dans les sources consultées : une croyance',
  'guides.produits.melaleuca.source': 'Source : documentation du projet (étiquette API, DailyMed)',

  // maladies
  'guides.maladies.pointsBlancs.name': 'Points blancs (Ichthyophthirius)',
  'guides.maladies.pointsBlancs.symptoms':
    'points blancs sur la peau et les nageoires ; mortalité soudaine élevée',
  'guides.maladies.pointsBlancs.cause': 'protozoaire ; un traitement ne tue que les formes libres',
  'guides.maladies.pointsBlancs.actions':
    'traitements répétés (formol, ou sel 5 g/L une semaine à 24 °C au moins si l’espèce le tolère) ; ne pas arrêter dès que les points disparaissent',
  'guides.maladies.pointsBlancs.source':
    'Source : documentation du projet (Merck ; Texas A&M CIR920 ; UF/IFAS FA006)',
  'guides.maladies.velours.name': 'Velours (Oodinium)',
  'guides.maladies.velours.symptoms':
    'voile fin doré ou poussière dorée sur la peau et les nageoires (description d’usage, non vérifiée)',
  'guides.maladies.velours.cause': 'parasite (dinoflagellé), contagieux ; favorisé par le stress',
  'guides.maladies.velours.inGame':
    'apparaît dans une eau instable et passe lentement d’un poisson à l’autre ; seul le médicament le fait reculer, le sel et la chaleur des points blancs n’y font rien ; délais : approximation de jeu',
  'guides.maladies.velours.actions':
    'en mer : cuivre libre 0,15 à 0,20 mg/L ; en eau douce : traitements spécifiques non vérifiés, suivre la notice d’un produit contre le velours',
  'guides.maladies.velours.source': 'Source : documentation du projet (UF/IFAS FA165)',
  'guides.maladies.protozoaires.name': 'Costia, Chilodonella, Trichodina',
  'guides.maladies.protozoaires.symptoms':
    'respiration rapide, bouche en surface, excès de mucus, frottements, amaigrissement',
  'guides.maladies.protozoaires.cause': 'protozoaires externes',
  'guides.maladies.protozoaires.actions':
    'formol ou sulfate de cuivre en eau douce ; sel 0,5 à 1 % en bain de plusieurs heures',
  'guides.maladies.protozoaires.source': 'Source : documentation du projet (Merck ; UF/IFAS)',
  'guides.maladies.versPlats.name': 'Vers plats (Dactylogyrus, Gyrodactylus)',
  'guides.maladies.versPlats.symptoms':
    'excès de mucus, frottements, amaigrissement ; koïs prédisposées',
  'guides.maladies.versPlats.cause': 'vers parasites des branchies et de la peau',
  'guides.maladies.versPlats.actions':
    'praziquantel 5 mg/L en bain prolongé ; formol en alternative',
  'guides.maladies.versPlats.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.crustaces.name': 'Vers de l’ancre et poux (Lernaea, Argulus)',
  'guides.maladies.crustaces.symptoms': 'non vérifié',
  'guides.maladies.crustaces.cause': 'crustacés parasites à stades libres',
  'guides.maladies.crustaces.actions':
    'lufénuron (cas clinique chez la koï), qui tue aussi les crevettes ; le praziquantel n’agit pas',
  'guides.maladies.crustaces.source':
    'Source : documentation du projet (Merck ; Mayer et al. 2013)',
  'guides.maladies.champignons.name': 'Champignons (Saprolegnia)',
  'guides.maladies.champignons.symptoms':
    'touffes blanches cotonneuses sur la peau ou les nageoires (description d’usage, non vérifiée)',
  'guides.maladies.champignons.cause':
    'oomycètes opportunistes : peau abîmée, animal affaibli ; favorisés par une température basse ou inadaptée',
  'guides.maladies.champignons.inGame':
    'jamais sur un animal sain : seulement sur un animal blessé (points blancs, nageoires effilochées, velours) ou affaibli ; le médicament dans une eau propre les fait reculer, le sel et la chaleur n’y font rien ; délais : approximation de jeu',
  'guides.maladies.champignons.actions':
    'formol (une certaine efficacité) ; acriflavine ; soigner la cause (eau, blessure)',
  'guides.maladies.champignons.source': 'Source : documentation du projet (Merck ; notice Sera)',
  'guides.maladies.aeromonas.name': 'Aeromonas, pourriture des nageoires',
  'guides.maladies.aeromonas.symptoms':
    'taches de sang, ulcères, abdomen gonflé (écailles en pomme de pin), nageoires effilochées, yeux exorbités',
  'guides.maladies.aeromonas.cause':
    'bactérie la plus courante en eau douce ; stress et mauvaise eau',
  'guides.maladies.aeromonas.inGame':
    'nageoires effilochées quand l’ammoniaque ou les nitrites restent trop hauts ; elles repoussent une fois l’eau corrigée, sans médicament ; délais : approximation de jeu',
  'guides.maladies.aeromonas.actions':
    'corriger l’eau d’abord (changements d’eau, moins de nourriture) ; antibiotique choisi par un vétérinaire après un test, sur ordonnance dans l’UE ; hydropisie avancée : pronostic réservé',
  'guides.maladies.aeromonas.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.hydropisie.name': 'Hydropisie',
  'guides.maladies.hydropisie.symptoms':
    'abdomen gonflé, puis écailles hérissées « en pomme de pin » ; signe d’une infection interne (Aeromonas le plus souvent)',
  'guides.maladies.hydropisie.cause':
    'stress et mauvaise eau : un poisson affaibli, pas une contagion',
  'guides.maladies.hydropisie.inGame':
    'seulement chez un poisson affaibli dans une eau où l’ammoniaque ou les nitrites restent trop hauts ; ventre gonflé, puis écailles hérissées ; prise tôt, une eau propre la fait reculer lentement ; au stade avancé, plus de recul ; sel, chaleur et médicament n’y font rien ; délais : approximation de jeu',
  'guides.maladies.hydropisie.actions':
    'isoler en quarantaine et corriger l’eau ; vrai traitement par un vétérinaire (antibiotique sur ordonnance dans l’UE) ; stade avancé : pronostic réservé, l’euthanasie sans souffrance se décide avec un vétérinaire',
  'guides.maladies.hydropisie.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.columnaris.name': 'Columnaris',
  'guides.maladies.columnaris.symptoms': 'lésions cotonneuses ou visqueuses, « dos de selle »',
  'guides.maladies.columnaris.cause': 'Flavobacterium columnare ; charge organique, blessures',
  'guides.maladies.columnaris.actions':
    'au début : permanganate ou peroxyde d’hydrogène ; si généralisé : vétérinaire',
  'guides.maladies.columnaris.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.yeux.name': 'Exophtalmie, yeux troubles',
  'guides.maladies.yeux.symptoms': 'œil exorbité ou cornée trouble',
  'guides.maladies.yeux.causes':
    'infection, mauvaise eau, sursaturation gazeuse, choc, chlore chronique',
  'guides.maladies.yeux.actions':
    'selon la cause : aérer, corriger l’eau, vétérinaire ; il n’existe pas de collyre standard pour poissons',
  'guides.maladies.yeux.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.ammoniaque.name': 'Intoxication à l’ammoniaque',
  'guides.maladies.ammoniaque.symptoms':
    'léthargie, perte d’appétit, nage convulsive, poisson assombri',
  'guides.maladies.ammoniaque.cause': 'NH₃ au-delà de 1 mg/L, pH au-dessus de 8 ; bac non cyclé',
  'guides.maladies.ammoniaque.actions':
    'changer 25 à 50 % de l’eau ; ne pas remonter brutalement le pH',
  'guides.maladies.ammoniaque.source': 'Source : documentation du projet (Merck ; UF/IFAS)',
  'guides.maladies.nitrite.name': 'Intoxication au nitrite',
  'guides.maladies.nitrite.symptoms': 'bouche en surface, branchies et sang brun foncé',
  'guides.maladies.nitrite.cause': 'nitrite au-delà de 0,1 mg/L',
  'guides.maladies.nitrite.actions': 'sel (chlorure) et changement d’eau',
  'guides.maladies.nitrite.source': 'Source : documentation du projet (Merck)',
  'guides.maladies.maladieDuNeon.name': 'Maladie du néon (microsporidiose)',
  'guides.maladies.maladieDuNeon.symptoms': 'non vérifié',
  'guides.maladies.maladieDuNeon.cause':
    'microsporidie ; souche commerciale affaiblie par des années d’élevage',
  'guides.maladies.maladieDuNeon.actions': 'quasi incurable une fois avancée',
  'guides.maladies.maladieDuNeon.source': 'Source : documentation du projet (néon, Seriously Fish)',
  'guides.maladies.khv.name': 'Herpèsvirus de la koï (KHV)',
  'guides.maladies.khv.symptoms': 'fortes mortalités',
  'guides.maladies.khv.cause': 'virus dont la koï est porteuse et vectrice',
  'guides.maladies.khv.actions':
    'aucun traitement : quarantaine de 4 à 6 semaines avant toute introduction',
  'guides.maladies.khv.source':
    'Source : documentation du projet (koï, USGS) ; documentation du projet (UC Davis)',

  // entretien
  'guides.entretien.algues.name': 'Algues vertes sur les vitres',
  'guides.entretien.algues.causes':
    'éclairage trop long (plus de 10 h par jour dans le jeu) ou nitrates élevés',
  'guides.entretien.algues.actions':
    'passer la raclette sur les vitres, réduire l’éclairage, changer l’eau pour baisser les nitrates',
  'guides.entretien.algues.inGame':
    'approximation de jeu : sans lumière, aucune pousse ; la plaque ne recule qu’à la raclette',
  'guides.entretien.algues.source':
    'Source : documentation du projet (approximation de jeu ; durée d’éclairage non vérifiée)',
  'guides.entretien.animalMort.name': 'Animal mort',
  'guides.entretien.animalMort.causes':
    'avec l’option « Mortalité », un animal resté longtemps très affaibli : maladie non soignée, faim, ammoniaque ou nitrites trop hauts',
  'guides.entretien.animalMort.avoid':
    'soigner dès les premiers signes, nourrir peu mais régulièrement, garder l’eau propre',
  'guides.entretien.animalMort.actions':
    'retirer le corps à l’épuisette (un clic dessus) : laissé dans l’eau, il fait monter l’ammoniaque',
  'guides.entretien.animalMort.source':
    'Source : approximation de jeu (délais et pollution non vérifiés dans documentation du projet)',
} as const;
