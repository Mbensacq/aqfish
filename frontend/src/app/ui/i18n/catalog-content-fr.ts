/**
 * Catalogue français de la pharmacie, des nourritures, du partage par lien et de la sauvegarde
 * de la pièce (#1055, ADR 0212) : partie de `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont
 * ceux de `sim/pharmacy-text.ts` (`pharmacyText.<clé>`), de `sim/food-kind-catalog.ts`
 * (`foodText.family.<famille>`, `foodText.kind.<type>.label` et `.cartel`, type en camelCase) et
 * de `sim/save-refusal-text.ts` (`refusalText.<clé>`), mot pour mot (un test le vérifie) : la
 * simulation garde les siens (tests, sauvegardes, empreintes).
 */
export const CONTENT_FR = {
  'pharmacyText.status.disponible': 'Disponible',
  'pharmacyText.status.enCours': 'En cours',
  'pharmacyText.status.termine': 'Terminé',
  'pharmacyText.where.water': 'Réglages, Soins et produits',
  'pharmacyText.where.care': 'Réglages, Soins et produits (animal malade)',
  'pharmacyText.product.conditionneur.label': 'Conditionneur',
  'pharmacyText.product.conditionneur.use': 'neutralise le chlore',
  'pharmacyText.product.amorce.label': 'Amorce de bactéries',
  'pharmacyText.product.amorce.use': 'fait mûrir le filtre',
  'pharmacyText.product.medicament.label': 'Médicament',
  'pharmacyText.product.medicament.use': 'points blancs, velours et champignons',
  'pharmacyText.product.sel.label': 'Sel',
  'pharmacyText.product.sel.use': 'points blancs (5 g/L, 24 °C)',
  'pharmacyText.product.charbon.label': 'Charbon actif',
  'pharmacyText.product.charbon.use': 'retire les produits de l’eau',
  'pharmacyText.product.regulateurPh.label': 'Régulateur de pH',
  'pharmacyText.product.regulateurPh.use': 'corrige le pH pas à pas',
  'pharmacyText.product.catappa.label': 'Feuilles de catappa',
  'pharmacyText.product.catappa.use': 'acidifient l’eau doucement',
  'pharmacyText.advice.changeWater': 'changer l’eau (Réglages, Eau et matériel)',
  'pharmacyText.advice.starter.active':
    'Amorce déjà versée : le filtre mûrit, {changeWater} en attendant.',
  'pharmacyText.advice.starter.mature':
    'Filtre déjà mûr, l’amorce n’apporterait rien : {changeWater} et nourrir moins.',
  'pharmacyText.advice.starter':
    'Amorce de bactéries : le filtre mûrit plus vite ; {changeWater} en attendant.',
  'pharmacyText.advice.medication.active':
    'Médicament déjà dans l’eau : redoser tous les deux jours jusqu’à la guérison.',
  'pharmacyText.advice.salt.active':
    'Sel déjà dans l’eau : le monter à 5 g/L, eau à 24 °C au moins, jusqu’à la guérison.',
  'pharmacyText.advice.medication.orSalt':
    'Médicament, une dose tous les deux jours (ou sel à 5 g/L dans une eau à 24 °C).',
  'pharmacyText.advice.medication.only':
    'Médicament, une dose tous les deux jours : le sel et la chaleur n’y font rien.',
  'pharmacyText.advice.chlorine': 'Conditionneur : il neutralise le chlore aussitôt.',
  'pharmacyText.advice.carbon': 'Retirer le charbon actif : il retire le médicament de l’eau.',
  'pharmacyText.advice.noProduct': 'Aucun produit pour cette alerte : {action}.',
  'foodText.family.seche': 'Flottante ou coulante',
  'foodText.family.vegetale': 'Végétale',
  'foodText.family.vivante': 'Congelée ou vivante',
  'foodText.family.invertebres': 'Spéciale invertébrés',
  'foodText.kind.paillettes.label': 'Paillettes',
  'foodText.kind.paillettes.cartel':
    'Flottent quelques secondes puis coulent lentement : les nageurs rapides les prennent.',
  'foodText.kind.granulesFlottants.label': 'Granulés flottants',
  'foodText.kind.granulesFlottants.cartel':
    'Restent à la surface : rien pour les poissons de fond.',
  'foodText.kind.pastilles.label': 'Pastilles végétales',
  'foodText.kind.pastilles.cartel':
    'Coulent aussitôt et tiennent au fond : pour les brouteurs et les herbivores.',
  'foodText.kind.granulesCoulants.label': 'Granulés coulants',
  'foodText.kind.granulesCoulants.cartel':
    'Coulent aussitôt : la part des poissons de fond (corydoras, loches).',
  'foodText.kind.spiruline.label': 'Flocons de spiruline',
  'foodText.kind.spiruline.cartel':
    'Algue en flocons qui descend lentement : complément végétal de tous les bacs.',
  'foodText.kind.legumes.label': 'Légumes blanchis',
  'foodText.kind.legumes.cartel':
    'Courgette ou épinard ébouillanté, posé au fond : à retirer avant qu’il pourrisse.',
  'foodText.kind.artemias.label': 'Artémias',
  'foodText.kind.artemias.cartel':
    'Petits crustacés qui dérivent dans l’eau : proies des carnivores de pleine eau.',
  'foodText.kind.daphnies.label': 'Daphnies',
  'foodText.kind.daphnies.cartel':
    'Puces d’eau qui dérivent entre deux eaux : proies légères, riches en fibres.',
  'foodText.kind.proies.label': 'Proies congelées (vers de vase)',
  'foodText.kind.proies.cartel':
    'Larves rouges qui coulent : riches, pour les carnivores ; pourrissent vite.',
  'foodText.kind.crevettes.label': 'Nourriture pour crevettes',
  'foodText.kind.crevettes.cartel':
    'Granulés minuscules qui coulent : pour les crevettes, une pincée au fond.',
  'foodText.kind.calcium.label': 'Complément calcium',
  'foodText.kind.calcium.cartel':
    'Bloc minéral qui coule et tient au fond : pour les escargots et leur coquille.',
  'refusalText.empty': 'vide',
  'refusalText.save.notText': 'la sauvegarde doit être un texte',
  'refusalText.save.tooLarge': 'fichier trop volumineux ({size} Kio, {max} Kio au plus)',
  'refusalText.save.invalidJson': 'ce n’est pas un fichier JSON valide',
  'refusalText.save.unreadable': 'sauvegarde illisible',
  'refusalText.save.notObject': 'la sauvegarde doit être un objet JSON',
  'refusalText.save.notAqfish': 'ce fichier n’est pas une sauvegarde aqfish',
  'refusalText.save.unknownVersion':
    'version de sauvegarde inconnue ({schema}, version {v1}, {v2} ou {v3} attendue)',
  'refusalText.share.unreadable': 'lien de partage illisible',
  'refusalText.share.tooLong': 'lien trop long ({length} caractères, {max} au plus)',
  'refusalText.share.noAquarium': 'ce lien ne contient pas d’aquarium partagé',
  'refusalText.share.unknownVersion':
    'version de lien inconnue ({version}, version {expected} attendue) : mettez l’application à jour',
  'refusalText.share.malformed': 'lien de partage tronqué ou mal formé',
  'refusalText.share.unknownCodec': 'codage de lien inconnu ({codec})',
  'refusalText.share.noData': 'lien de partage tronqué (aucune donnée)',
  'refusalText.share.badCharacters': 'lien de partage corrompu (caractères invalides)',
  'refusalText.share.tooLarge': 'contenu trop volumineux ({max} Kio au plus)',
  'refusalText.share.invalidJson': 'lien corrompu (contenu JSON invalide)',
  'refusalText.share.notAqfish': 'ce lien ne contient pas d’aquarium aqfish',
  'refusalText.share.unknownContentVersion':
    'version de contenu inconnue (version {expected} attendue) : mettez l’application à jour',
  'refusalText.share.oneTank': 'un lien ne partage qu’un seul bac',
  'refusalText.share.tooManyAnimals': 'trop d’animaux ({animals}, {max} au plus)',
  'refusalText.share.unreadableText': 'lien corrompu (texte illisible)',
} as const;
