/**
 * Catalogue français de l'aide au débutant et du bilan du bac (#1052, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. Les textes sont ceux de `sim/beginner-help.ts`
 * (explications « Pourquoi ? » et étapes du « Guide du débutant ») et de `sim/review-text.ts`
 * (`review.<clé>`, une clé par texte décrit du bilan), mot pour mot (un test le vérifie) : la
 * simulation garde les siens (tests, aides des alertes).
 *
 * Clés : explications (`help.why.<sujet>.title`, `.p1`… un paragraphe par clé, `.source`),
 * étapes (`help.step.<étape>.title`, `.text`, `.inGame`, `.source`), mention des textes qui
 * décrivent le jeu (`help.approximation`), textes du bilan (`review.*`). Le sujet ou l'étape est
 * l'identifiant de `sim/` en camelCase (`eau-trouble` → `eauTrouble`).
 */
export const HELP_FR = {
  'help.approximation': 'Approximation de jeu',
  'help.why.azote.title': 'Le cycle de l’azote',
  'help.why.azote.p1':
    'Les déchets des animaux et la nourriture oubliée donnent de l’ammoniaque, toxique. Les bactéries du filtre la changent en nitrites, toxiques aussi, puis en nitrates, bien moins nocifs.',
  'help.why.azote.p2':
    'Un filtre neuf n’a pas encore ces bactéries : il faut 6 à 8 semaines pour qu’il devienne efficace. Les nitrates, eux, s’accumulent : dans le jeu, seul un changement d’eau partiel les fait baisser ; dans un vrai bac, les plantes en absorbent aussi une partie.',
  'help.why.azote.p3':
    'En cas d’ammoniaque : nourrir moins et changer une partie de l’eau (25 à 50 %), jamais toute l’eau d’un coup.',
  'help.why.azote.source': 'Source : documentation du projet (UF/IFAS FA16)',
  'help.why.temperature.title': 'La température de l’eau',
  'help.why.temperature.p1':
    'Poissons et amphibiens ont la température de l’eau qui les entoure : trop chaude ou trop froide, leur corps fonctionne mal et ils tombent malades plus facilement.',
  'help.why.temperature.p2':
    'Un chauffage réglé (thermostat) garde l’eau stable. Une panne de thermostat peut être mortelle ; un changement brutal fait du tort, même vers une bonne valeur.',
  'help.why.temperature.source': 'Source : documentation du projet (Merck)',
  'help.why.ph.title': 'Le pH',
  'help.why.ph.p1':
    'Le pH dit si l’eau est acide (sous 7) ou basique (au-dessus de 7). Chaque espèce a sa plage : la jauge colore en vert la plage idéale commune aux espèces du bac.',
  'help.why.ph.p2':
    'Avec le temps, les bactéries du filtre acidifient l’eau ; un changement d’eau la ramène vers celle du robinet. Il vaut mieux des changements lents que de corriger brusquement.',
  'help.why.ph.source': 'Source : documentation du projet (Merck, UF/IFAS, VIN/WSAVA)',
  'help.why.eauTrouble.title': 'L’eau trouble',
  'help.why.eauTrouble.p1':
    'Dans le jeu, l’eau devient trouble et verdâtre quand sa qualité est mauvaise : trop d’ammoniaque, de nitrites ou de nitrates.',
  'help.why.eauTrouble.p2':
    'Elle redevient claire quand ces valeurs baissent : changer une partie de l’eau et nourrir moins. Dans un vrai bac, une eau trouble a plusieurs causes possibles : la faire analyser.',
  'help.why.acclimatation.title': 'L’acclimatation',
  'help.why.acclimatation.p1':
    'Un animal qui arrive passe d’une eau à une autre : température et pH différents. L’habitude est de l’y habituer peu à peu, en mélangeant lentement les deux eaux, plutôt que de le verser d’un coup.',
  'help.why.acclimatation.p2':
    'Dans le jeu, les nouveaux animaux arrivent sans délai ; ajoutez-les peu à peu, pour laisser le filtre suivre la quantité de déchets.',
  'help.why.nourriture.title': 'La faim et la nourriture',
  'help.why.nourriture.p1':
    'Dans le jeu, la faim monte avec le temps ; un animal affamé longtemps perd de la santé.',
  'help.why.nourriture.p2':
    'Trop nourrir n’aide pas : la nourriture oubliée pourrit et fait monter l’ammoniaque. Dans le jeu, un granulé que personne ne mange se décompose une demi-minute après s’être posé, et l’ammoniaque grimpe à chaque ration de trop. Peu, et souvent, vaut mieux.',
  'help.why.sante.title': 'La santé des animaux',
  'help.why.sante.p1':
    'Dans le jeu, la santé baisse quand quelque chose ne va pas (eau mauvaise, faim, pH hors plage) et remonte seule quand tout est corrigé.',
  'help.why.sante.p2':
    'Avec l’option « Mortalité », un animal resté longtemps très affaibli peut mourir : soigner tôt, nourrir et garder l’eau propre l’évite. Un corps laissé dans l’eau la pollue : le retirer d’un clic, à l’épuisette.',
  'help.why.sante.p3':
    'Un animal réellement malade justifie un vétérinaire : ce jeu n’est pas un avis vétérinaire.',
  'help.why.produits.title': 'Les produits de l’eau',
  'help.why.produits.p1':
    'Le chlore de l’eau du robinet est très toxique pour les poissons, même en faible quantité. Un conditionneur le neutralise : dans le jeu, le chlore tombe à zéro d’un coup.',
  'help.why.produits.p2':
    'Le charbon actif retire de l’eau les médicaments comme les impuretés : il faut l’enlever pendant tout traitement, sinon le médicament n’agit plus.',
  'help.why.produits.p3':
    'Un régulateur de pH corrige l’eau par petites doses, à utiliser avec prudence : un pH qui change brusquement fait du tort aux animaux. Le wiki détaille chaque produit à la page « Produits et traitements ».',
  'help.why.produits.source': 'Source : documentation du projet (Merck)',
  'help.why.cohabitation.title': 'Mélanger les espèces',
  'help.why.cohabitation.p1':
    'Certaines espèces ne vont pas ensemble : l’une mange l’autre, ou elles n’aiment pas la même eau. Le wiki des espèces indique, pour chacune, avec qui elle cohabite.',
  'help.step.installer.title': 'Installer le bac',
  'help.step.installer.text':
    'Choisir un milieu (bac tropical, bassin, paludarium, récif) et régler le chauffage à la température de ce milieu.',
  'help.step.installer.inGame': 'Réglages : Bac et milieu, puis Eau et matériel pour le chauffage.',
  'help.step.murir.title': 'Faire mûrir l’eau',
  'help.step.murir.text':
    'Un filtre neuf met 6 à 8 semaines à abriter assez de bactéries pour éliminer l’ammoniaque et les nitrites. Dans un vrai bac, on attend ce délai avant d’ajouter des poissons.',
  'help.step.murir.inGame': 'Tableau de bord Eau : surveiller ammoniaque et nitrites.',
  'help.step.murir.source': 'Source : documentation du projet (UF/IFAS FA16)',
  'help.step.especes.title': 'Choisir les espèces',
  'help.step.especes.text':
    'Prendre des espèces qui partagent la même eau et ne se mangent pas, puis les ajouter peu à peu.',
  'help.step.especes.inGame':
    'Wiki : fiche de chaque espèce, avec sa cohabitation ; Réglages : Population.',
  'help.step.nourrir.title': 'Nourrir',
  'help.step.nourrir.text': 'Peu et régulièrement : ce qui n’est pas mangé salit l’eau.',
  'help.step.nourrir.inGame': 'Bouton « Nourrir » ou touche G.',
  'help.step.entretenir.title': 'Entretenir',
  'help.step.entretenir.text':
    'Changer une partie de l’eau quand les nitrates montent, jamais toute l’eau d’un coup, et lire les alertes : chacune dit quoi faire.',
  'help.step.entretenir.inGame':
    'Réglages : Eau et matériel, « Changer l’eau » ; alertes au-dessus de la barre des vues. La lampe s’y règle aussi : 8 à 10 h par jour (approximation de jeu) ; au-delà, les algues poussent, en deçà, les plantes ralentissent.',
  'help.step.entretenir.source': 'Source : documentation du projet (UF/IFAS)',
  'review.invalid': 'mesure invalide (état de l’eau abîmé)',
  'review.changeWater': 'Changer l’eau ({percent} % renouvelés)',
  'review.join.semicolon': '{first} ; {second}',
  'review.density.title': 'Trop d’animaux pour ce bac',
  'review.density.measure':
    '{animals} animaux dans {liters} L : {share} % de ce que le filtre peut traiter',
  'review.density.action':
    'Retirer des animaux (Réglages, Population) ou choisir un bac plus grand',
  'review.ammonia.name': 'Ammoniaque',
  'review.ammonia.title': 'Ammoniaque trop présente',
  'review.ammonia.why': 'déchets toxiques que le filtre n’arrive pas à transformer',
  'review.nitrite.name': 'Nitrites',
  'review.nitrite.title': 'Nitrites trop présents',
  'review.nitrite.why': 'composé toxique, étape intermédiaire du travail du filtre',
  'review.nitrate.name': 'Nitrates',
  'review.nitrate.title': 'Nitrates accumulés',
  'review.nitrate.why': 'résidu du filtre, que seuls les changements d’eau retirent',
  'review.nitrogen.measure': '{name} à {value} mg/L (à garder sous {limit} mg/L) : {why}',
  'review.nitrogen.action': '{changeWater} et nourrir moins pendant quelques jours',
  'review.feeding.hungry': 'Animaux affamés',
  'review.feeding.hungryMeasure': 'Faim moyenne à {percent} %',
  'review.feeding.giveFood': 'Donner des granulés, un peu à la fois',
  'review.feeding.tooMuch': 'Trop de nourriture',
  'review.feeding.wait': 'Attendre que les granulés soient mangés',
  'review.feeding.pellets': '{count} granulés non mangés dans l’eau',
  'review.feeding.pelletsHunger':
    '{count} granulés non mangés dans l’eau, faim moyenne à {percent} %',
  'review.feeding.waitExcess':
    'Attendre que les granulés soient mangés : l’excès pollue l’eau (sous {percent} % de faim, les animaux n’ont pas besoin d’être nourris)',
  'review.compatibility.title': 'Espèces mal assorties',
  'review.compatibility.pair': '{first} et {second} ({reason})',
  'review.compatibility.measure.one': '{count} mélange à risque : {pairs}',
  'review.compatibility.measure.many': '{count} mélanges à risque : {pairs}',
  'review.compatibility.action': 'Retirer l’une des espèces : Réglages, Population',
  'review.hardness.title': 'Dureté de l’eau mal adaptée',
  'review.hardness.water': '{label} (minéraux dissous) à {value}',
  'review.hardness.range': '{species} : {range}',
  'review.hardness.rangeShort': '{species} ({range})',
  'review.hardness.measure.one': '{water}, {range}',
  'review.hardness.measure.many': '{water}, {count} espèces hors plage : {ranges}',
  'review.hardness.action': 'Choisir des espèces adaptées à cette eau (Réglages, Population)',
  'review.temperature.title': 'Température à corriger',
  'review.temperature.measure': 'Eau à {value} °C pour {expected} °C attendus',
  'review.temperature.action': 'Régler le chauffage (Réglages, Eau et matériel)',
  'review.fry.title': 'Alevins sans refuge suffisant',
  'review.fry.measure.one':
    '{sheltered} alevin sur {fry} à l’abri des plantes : il faut environ {cover} cm² de feuillage à moins de {radius} cm d’un alevin pour le cacher des adultes (approximation de jeu)',
  'review.fry.measure.many':
    '{sheltered} alevins sur {fry} à l’abri des plantes : il faut environ {cover} cm² de feuillage à moins de {radius} cm d’un alevin pour le cacher des adultes (approximation de jeu)',
  'review.fry.action':
    'Planter des touffes denses près des alevins ou laisser pousser les plantes (Réglages, Décor)',
} as const;
