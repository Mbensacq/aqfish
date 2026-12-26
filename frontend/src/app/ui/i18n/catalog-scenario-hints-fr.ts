/**
 * Indices des consignes des scénarios guidés (#1180), en français : mot pour mot ceux de la
 * simulation (`hint` de chaque consigne, vérifié par `scenario-texts.spec.ts`). Un indice dit où
 * chercher, jamais la valeur à régler : aucun chiffre (vérifié par le même test).
 */
export const SCENARIO_HINTS_FR = {
  'scenario.cycleAzote.addFish.hint':
    'Ouvrez Réglages, partie Population : choisissez une petite espèce, puis augmentez son effectif.',
  'scenario.cycleAzote.feed.hint':
    'Il faut au moins un poisson dans le bac : la consigne se coche dès que des granulés tombent dans l’eau.',
  'scenario.cycleAzote.ammonia.hint':
    'L’ammoniaque monte lentement, sur plusieurs jours de jeu : accélérez le temps et nourrissez chaque jour.',
  'scenario.cycleAzote.nitrite.hint':
    'Les nitrites ne montent qu’après l’ammoniaque : continuez à nourrir chaque jour et laissez passer le temps.',
  'scenario.cycleAzote.testWater.hint':
    'La consigne se coche quand le test est noté au journal : dans le panneau Entretien, cliquez sur « Fait ».',
  'scenario.cycleAzote.changeWater.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel : un seul changement suffit.',
  'scenario.tropDePoissons.feed.hint':
    'Un clic sur « Nourrir » suffit : la consigne se coche dès que des granulés tombent dans l’eau.',
  'scenario.tropDePoissons.ammonia.hint':
    'Avec autant de poissons, l’ammoniaque monte vite : accélérez le temps et nourrissez chaque jour.',
  'scenario.tropDePoissons.testWater.hint':
    'Dans le panneau Entretien, en bas de l’écran, cherchez la ligne « Test de l’eau » et cliquez sur « Fait ».',
  'scenario.tropDePoissons.remove.hint':
    'Dans Réglages, Population, baissez l’effectif de chaque espèce : le total compte toutes les espèces ensemble.',
  'scenario.tropDePoissons.changeWater.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel.',
  'scenario.panneChauffage.cooling.hint':
    'Rien à régler pour l’instant : accélérez le temps et regardez le thermomètre baisser.',
  'scenario.panneChauffage.testWater.hint':
    'Notez la température, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.panneChauffage.spots.hint':
    'Approchez la caméra des poissons avec la molette ; si rien n’apparaît encore, laissez passer un peu de temps.',
  'scenario.panneChauffage.heater.hint':
    'Le chauffage se règle dans Réglages, partie Eau et matériel : remettez la température où vivent les poissons tropicaux.',
  'scenario.panneChauffage.warm.hint':
    'Le chauffage est réglé : accélérez le temps, l’eau se réchauffe peu à peu.',
  'scenario.plantesNitrates.testWater.hint':
    'Lisez la jauge des nitrates, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.plantesNitrates.plant.hint':
    'Dans l’éditeur de décor, choisissez une plante, puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
  'scenario.plantesNitrates.feed.hint':
    'Les poissons ont toujours faim : un clic sur « Nourrir », comme d’habitude.',
  'scenario.plantesNitrates.nitrate.hint':
    'Plus il y a de plantes, plus les nitrates baissent vite : accélérez le temps, ou ajoutez des plantes flottantes.',
  'scenario.phDerive.testWater.hint':
    'Lisez la jauge pH, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.phDerive.changeWater.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel : l’eau neuve fait remonter le pH.',
  'scenario.phDerive.tolerated.hint':
    'Si la jauge pH reste au rouge, changez encore une partie de l’eau.',
  'scenario.phDerive.ideal.hint':
    'Avancez pas à pas : un changement d’eau ou une dose de « pH + », puis regardez la jauge avant de recommencer.',
  'scenario.poissonMalade.spots.hint':
    'Les points blancs mettent un peu de temps à se voir : accélérez le temps et approchez la caméra des poissons.',
  'scenario.poissonMalade.heat.hint':
    'Le bouton « Chaleur » est dans Réglages, partie Soins et produits : chaque clic monte l’eau d’un degré.',
  'scenario.poissonMalade.treat.hint':
    'Le « Médicament » est dans Réglages, partie Soins et produits : une dose suffit pour commencer la cure.',
  'scenario.poissonMalade.cured.hint':
    'La cure dure plusieurs jours de jeu : accélérez le temps et redonnez une dose quand la précédente s’épuise.',
  'scenario.tropDeLumiere.light.hint':
    'Le réglage « Éclairage » est dans Réglages, partie Eau et matériel : baissez la durée jusqu’à la limite de la consigne.',
  'scenario.tropDeLumiere.note.hint':
    'Comptez les taches vertes sur les vitres, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.tropDeLumiere.scrape.hint':
    'Prenez la raclette dans la barre du bas, puis cliquez sur chaque tache ; tournez autour du bac pour voir toutes les vitres.',
  'scenario.tropDeLumiere.coverage.hint':
    'Raclez les taches qui restent ; regardez aussi les vitres de côté et de derrière en tournant la caméra.',
  'scenario.filtreEncrasse.test.hint':
    'Lisez les jauges d’ammoniaque et de nitrites, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.filtreEncrasse.rinse.hint':
    'Lancez « Entretenir le bac » dans le panneau Entretien et passez les étapes jusqu’au filtre : choisissez l’eau du bac, pas le robinet.',
  'scenario.filtreEncrasse.ammonia.hint':
    'L’éponge est rincée : il suffit d’attendre. Accélérez le temps et suivez la courbe de l’ammoniaque.',
  'scenario.filtreEncrasse.nitrite.hint':
    'Les nitrites baissent après l’ammoniaque : laissez encore passer du temps.',
  'scenario.amorceBacteries.test.hint':
    'Lisez la jauge d’ammoniaque, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.amorceBacteries.dose.hint':
    'Le produit « Bactéries » est dans Réglages, partie Soins et produits : une seule dose suffit.',
  'scenario.amorceBacteries.feed.hint':
    'Un clic sur « Nourrir » ou la touche G : il faut au moins un poisson dans le bac.',
  'scenario.amorceBacteries.maturity.hint':
    'Le filtre mûrit sur plusieurs jours de jeu : accélérez le temps et nourrissez chaque jour.',
  'scenario.partirEnVacances.change.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel.',
  'scenario.partirEnVacances.feeder.hint':
    'Ouvrez le panneau Entretien, en bas de l’écran : le bouton « Poser un distributeur » s’y trouve.',
  'scenario.partirEnVacances.away.hint':
    'Ne nourrissez pas à la main : accélérez le temps et laissez le distributeur travailler.',
  'scenario.partirEnVacances.test.hint':
    'Lisez la jauge d’ammoniaque, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.nouvelArrivant.isolate.hint':
    'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le guppy à l’épuisette.',
  'scenario.nouvelArrivant.treat.hint':
    'Le médicament se donne dans le groupe « Quarantaine » de Réglages, Bac et milieu, pas dans Soins et produits.',
  'scenario.nouvelArrivant.observe.hint':
    'Accélérez le temps et redonnez une dose de médicament quand la cure s’arrête.',
  'scenario.nouvelArrivant.healthy.hint':
    'Approchez la caméra des néons ; s’ils sont sains, ramenez le guppy depuis le groupe « Quarantaine ».',
  'scenario.tropAManger.siphon.hint':
    'Dans « Entretenir le bac », à l’étape du siphon, passez le tuyau sur les granulés du sol, puis « Étape terminée ».',
  'scenario.tropAManger.ration.hint':
    'Un seul clic sur « Nourrir » : cliquer plusieurs fois donne une poignée.',
  'scenario.tropAManger.eaten.hint':
    'Attendez que les poissons mangent ; s’il reste des granulés au sol, repassez le siphon.',
  'scenario.tropAManger.ammonia.hint':
    'Accélérez le temps et ne donnez qu’une petite ration par jour : l’ammoniaque baisse peu à peu.',
  'scenario.rocheCalcaire.test.hint':
    'La pharmacie s’ouvre par son bouton à l’écran ; une fois les kits lus, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.rocheCalcaire.inert.hint':
    'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
  'scenario.rocheCalcaire.limestone.hint':
    'L’éditeur de décor est dans Réglages, partie Décor ; plus la roche est grande, plus l’eau change vite.',
  'scenario.rocheCalcaire.ph.hint':
    'Le pH monte avec la dureté, un peu chaque jour : accélérez le temps.',
  'scenario.hiverBassin.test.hint':
    'La saison et la température sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.hiverBassin.cold.hint':
    'Rien à régler : accélérez le temps et regardez le thermomètre, puis les koïs.',
  'scenario.hiverBassin.ration.hint':
    'Un seul clic sur « Nourrir », puis attendez le lendemain de jeu avant de recommencer.',
  'scenario.hiverBassin.winter.hint':
    'Accélérez le temps et ne donnez qu’un clic de nourriture par jour, ou rien du tout ; après un excès, attendez que la moyenne redescende.',
  'scenario.courantRiviere.calm.hint':
    'Prenez le temps de regarder, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.courantRiviere.gentle.hint':
    'Le bouton du courant est dans Réglages, sur la ligne du titre de la partie Eau.',
  'scenario.courantRiviere.strong.hint':
    'Le même bouton change la force du courant à chaque clic ; regardez de quel côté du bac se tiennent les poissons.',
  'scenario.courantRiviere.food.hint':
    'Un seul clic sur « Nourrir » suffit ; suivez des yeux les granulés.',
  'scenario.oeufsTriton.test.hint':
    'La température est en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.oeufsTriton.feed.hint':
    'Attendez qu’un triton soit dans l’eau, puis cliquez sur l’eau tout près de lui ; recommencez pour l’autre.',
  'scenario.oeufsTriton.egg.hint':
    'Accélérez le temps et regardez de près les plantes à tige, côté eau ; si rien ne vient, nourrissez de nouveau chaque triton.',
  'scenario.oeufsTriton.hatch.hint':
    'Accélérez le temps et gardez l’œuf en vue : il disparaît quand il éclôt.',
  'scenario.caniculeBassin.test.hint':
    'La saison et la température sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.caniculeBassin.ration.hint':
    'Un seul clic sur « Nourrir », puis attendez le lendemain de jeu avant de recommencer.',
  'scenario.caniculeBassin.cool.hint':
    'Rien à régler : accélérez le temps et regardez le thermomètre.',
  'scenario.caniculeBassin.heatwave.hint':
    'Accélérez le temps et ne donnez qu’un clic de nourriture par jour ; après un excès, attendez que la moyenne redescende.',
  'scenario.nageoiresEffilochees.observe.hint':
    'Les nageoires abîmées se voient de près : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.nageoiresEffilochees.change.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel. Le médicament ne soigne pas cette maladie.',
  'scenario.nageoiresEffilochees.nitrite.hint':
    'Un deuxième « Changer l’eau » fait passer les nitrites sous la valeur de la consigne ; suivez la jauge NO₂⁻.',
  'scenario.nageoiresEffilochees.heal.hint':
    'Rien à régler : accélérez le temps et regardez les nageoires.',
  'scenario.veloursDore.observe.hint':
    'Le voile se voit de près, sous la lumière : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.veloursDore.treat.hint':
    'Le « Médicament » est dans Réglages, partie Soins et produits. Le sel et la chaleur ne soignent pas le velours.',
  'scenario.veloursDore.watch.hint':
    'Accélérez le temps ; si le médicament s’épuise avant la fin, redonnez une dose.',
  'scenario.veloursDore.check.hint':
    'Si le voile est revenu, redonnez une dose de « Médicament » et attendez qu’il reparte.',
  'scenario.cotonBlanc.observe.hint':
    'Le coton se voit de près : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.cotonBlanc.change.hint':
    'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel. Le médicament seul ne fera pas partir le coton.',
  'scenario.cotonBlanc.nitrite.hint':
    'Un deuxième « Changer l’eau » fait passer les nitrites sous la valeur de la consigne ; suivez la jauge NO₂⁻.',
  'scenario.cotonBlanc.treat.hint':
    'Le « Médicament » est dans Réglages, partie Soins et produits. S’il s’épuise avant la fin, redonnez une dose.',
  'scenario.mueCrevettes.spot.hint':
    'Accélérez le temps et approchez la caméra du sable : l’exuvie est pâle et transparente, sans couleur rouge.',
  'scenario.mueCrevettes.test.hint':
    'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ». « Changer l’eau » ne coche pas cette consigne.',
  'scenario.mueCrevettes.leave.hint':
    'Accélérez le temps et comptez les carapaces claires au sable, jusqu’au nombre de la consigne. N’en retirez aucune.',
  'scenario.mueCrevettes.check.hint':
    'Accélérez le temps : la consigne se coche seule au bout du délai. Recomptez les crevettes pendant ce temps.',
  'scenario.nidBulles.test.hint':
    'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.nidBulles.heat.hint': 'Le chauffage se règle dans Réglages, partie Eau et matériel.',
  'scenario.nidBulles.feed.hint':
    'Un seul clic sur « Nourrir » suffit ; regardez les gouramis monter manger.',
  'scenario.nidBulles.nest.hint':
    'Accélérez le temps et regardez la surface au-dessus du mâle. Ne mettez pas le courant fort.',
  'scenario.eauRobinet.test.hint':
    'L’alerte rouge est en bas, sous la santé des poissons ; le test se coche dans le panneau Entretien.',
  'scenario.eauRobinet.dose.hint':
    'Le conditionneur est dans Réglages, partie Soins et produits, à la ligne de l’eau du robinet.',
  'scenario.eauRobinet.change.hint':
    'Le bouton « Robinet » enfoncé signifie une eau non traitée : relâchez-le avant de changer l’eau.',
  'scenario.eauRobinet.check.hint':
    'Si l’alerte du chlore est revenue, l’eau versée n’était pas traitée.',
  'scenario.hydropisie.observe.hint':
    'L’alerte est en bas du tableau de bord, sous la santé des poissons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.hydropisie.isolate.hint':
    'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le guppy à l’épuisette. Le sel, la chaleur et le médicament ne le soignent pas.',
  'scenario.hydropisie.water.hint':
    'Un changement d’eau ne suffit pas : faites-en un deuxième et suivez la jauge NO₂⁻.',
  'scenario.hydropisie.check.hint':
    'Rien à régler : accélérez le temps et regardez le guppy de près dans la quarantaine.',
  'scenario.alevins.observe.hint':
    'Regardez près du fond, à côté des femelles : les alevins sont minuscules et pâles. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.alevins.plant.hint':
    'Dans l’éditeur de décor, choisissez « Salvinia flottante », puis cliquez dans le bac pour la poser ; recommencez à plusieurs endroits.',
  'scenario.alevins.feed.hint':
    'Les femelles ont faim : un clic sur « Nourrir », comme d’habitude.',
  'scenario.alevins.check.hint':
    'Rien à régler : accélérez le temps et regardez sous les salvinias. Si les alevins disparaissent encore, ajoutez des plantes là où ils nagent.',
  'scenario.quarantaine.isolate.hint':
    'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le platy à l’épuisette.',
  'scenario.quarantaine.observe.hint':
    'Cochez « Afficher la pièce » puis reculez la caméra pour voir la quarantaine à côté du bac.',
  'scenario.quarantaine.wait.hint':
    'Rien à régler : accélérez le temps et laissez le platy dans la quarantaine jusqu’au bout.',
  'scenario.quarantaine.test.hint':
    'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.catappa.test.hint':
    'La pharmacie s’ouvre par son bouton à l’écran ; une fois le kit lu, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.catappa.leaves.hint':
    'Le bouton est dans Réglages, partie Soins et produits ; chaque clic pose une feuille neuve au fond. Deux feuilles posées avant le test de l’eau s’épuisent en un jour et demi de jeu : posez-en alors une troisième.',
  'scenario.catappa.ph.hint': 'Rien à régler : accélérez le temps et suivez la jauge pH.',
  'scenario.catappa.low.hint':
    'Rien à régler : accélérez le temps et regardez la jauge pH ralentir.',
  'scenario.charbonMedicament.spots.hint':
    'Les points blancs mettent quelques minutes de jeu à se voir : accélérez le temps et approchez la caméra des poissons.',
  'scenario.charbonMedicament.dose.hint':
    'Le « Médicament » est dans Réglages, partie Soins et produits ; l’alerte « Charbon actif pendant un traitement » s’affiche aussitôt.',
  'scenario.charbonMedicament.carbon.hint':
    'Le bouton « Charbon » est dans Réglages, partie Soins et produits, à côté des boutons du pH.',
  'scenario.charbonMedicament.treat.hint':
    'Si la consigne ne se coche pas, la dose d’essai est déjà épuisée : donnez-en une nouvelle.',
  'scenario.charbonMedicament.cured.hint':
    'La cure dure plusieurs jours de jeu : accélérez le temps et redonnez une dose quand la précédente s’épuise.',
  'scenario.phUneDose.test.hint':
    'Lisez la jauge pH, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.phUneDose.first.hint':
    'Le bouton « pH − » est dans Réglages, partie Soins et produits : un seul clic.',
  'scenario.phUneDose.second.hint':
    'Si la dose est refusée (« attendre avant de corriger encore le pH »), le pH ne bouge pas : accélérez le temps et réessayez plus tard.',
  'scenario.phUneDose.check.hint':
    'La consigne se coche si deux doses au plus ont été versées depuis le début ; sinon, recommencez le scénario.',
  'scenario.vitreTapotee.observe.hint':
    'Un seul clic sur « Nourrir » suffit ; suivez des yeux le banc.',
  'scenario.vitreTapotee.tap.hint':
    'Un clic sur la surface de l’eau nourrit : visez la vitre, plus bas. Un double clic ne compte pas pour un coup de trop ; après plus de cinq coups rapprochés, recommencez le scénario.',
  'scenario.vitreTapotee.calm.hint':
    'Rien à faire : accélérez le temps, et résistez à l’envie de tapoter encore.',
  'scenario.vitreTapotee.health.hint':
    'La consigne se coche si les tapotements n’ont jamais été trop rapprochés depuis le début ; sinon, recommencez le scénario.',
  'scenario.colonieCrevettes.shelter.hint':
    'Dans l’éditeur de décor, choisissez une plante, puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
  'scenario.colonieCrevettes.feed.hint': 'Un clic sur « Nourrir », comme d’habitude.',
  'scenario.colonieCrevettes.hatch.hint':
    'Accélérez le temps et regardez le fond, près des femelles : les jeunes sont minuscules et pâles.',
  'scenario.colonieCrevettes.count.hint':
    'Un repas par jour de jeu suffit : nourrir plus ne fait pas pondre plus. N’ajoutez pas de crevettes : ce sont les naissances qu’on veut voir.',
  'scenario.bacBouche.test.hint':
    'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.bacBouche.siphon.hint':
    'Passez le tuyau au-dessus de chaque tas de granulés ; la consigne se coche quand il n’en reste plus au fond.',
  'scenario.bacBouche.rinse.hint':
    'À l’étape « Le filtre », choisissez l’eau du bac, pas le robinet.',
  'scenario.bacBouche.check.hint':
    'Accélérez le temps et ne donnez qu’une petite ration par jour : l’ammoniaque baisse peu à peu.',
  'scenario.nettoyeursFond.look.hint':
    'Faites tourner la vue vers le sol du bac, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.nettoyeursFond.add.hint':
    'Dans Population, augmentez « Crevette cerise » ou « Néritine zèbre » d’un cran. Un néon ou un guppy de plus ne nettoie pas le fond.',
  'scenario.nettoyeursFond.feed.hint': 'Un seul clic sur « Nourrir » : pas plus.',
  'scenario.nettoyeursFond.check.hint':
    'Laissez tourner le bac quelques instants et regardez le sol.',
  'scenario.recifAnemones.test.hint':
    'La température et la jauge des nitrates sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.recifAnemones.water.hint':
    'Un seul changement d’eau suffit ici ; suivez la jauge des nitrates.',
  'scenario.recifAnemones.guests.hint':
    'Dans Population, augmentez « Poisson-clown » de deux crans. Un chirurgien ou une crevette nettoyeuse de plus ne s’installe pas dans une anémone.',
  'scenario.recifAnemones.feed.hint':
    'Un seul clic sur « Nourrir » ; après une poignée, attendez le lendemain de jeu.',
  'scenario.nuitRepos.test.hint':
    'La jauge de santé est dans le tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.nuitRepos.feed.hint':
    'Un seul clic sur « Nourrir » ; après une poignée, attendez le lendemain de jeu.',
  'scenario.nuitRepos.dusk.hint':
    'Regardez l’indicateur du moment de la journée ; la simulation doit tourner, sans figer l’heure en plein jour.',
  'scenario.nuitRepos.night.hint':
    'Attendez que la lune remplace le soleil dans l’indicateur, puis survolez un néon. Les corydoras qui nagent encore sont normaux.',
  'scenario.bacTransfert.compare.hint':
    'Le bouton « Isoler en quarantaine » est dans Réglages, partie Bac et milieu ; la température et le pH du bac affiché sont dans le tableau de bord.',
  'scenario.bacTransfert.match.hint':
    'Ne transférez pas encore : si le platy est déjà parti, ramenez-le au bac du magasin. Accélérez le temps, l’eau se réchauffe peu à peu ; la seconde dose de « pH − » n’est acceptée qu’après une attente.',
  'scenario.bacTransfert.transfer.hint':
    'Choisissez le platy, puis le bac « Quarantaine » comme destination.',
  'scenario.bacTransfert.watch.hint':
    'Cochez « Afficher la pièce » puis reculez la caméra pour voir le bac de transfert à côté du bac du magasin.',
  'scenario.brouteurPlante.measure.hint':
    'Faites tourner la vue pour voir toutes les vitres, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.brouteurPlante.add.hint':
    'Dans Population, augmentez d’un cran une espèce qui mange les algues. Un néon de plus ne broute pas.',
  'scenario.brouteurPlante.wait.hint':
    'Accélérez le temps et suivez le brouteur ; les taches pâlissent l’une après l’autre.',
  'scenario.brouteurPlante.check.hint':
    'Laissez encore tourner le bac sans changer l’éclairage ; regardez la ludwigia grandir vers la surface.',
  'scenario.filtreRobinet.read.hint':
    'Repérez l’alerte « Filtre encrassé » dans le tableau de bord, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.filtreRobinet.rinse.hint':
    'Lancez « Entretenir le bac » et passez les étapes jusqu’au filtre : choisissez « Dans l’eau du bac », pas « À l’eau du robinet ».',
  'scenario.filtreRobinet.wait.hint':
    'Accélérez le temps et nourrissez les néons une fois par jour de jeu.',
  'scenario.filtreRobinet.check.hint':
    'Si la consigne reste fausse, l’éponge a été rincée au robinet : ses bactéries mettront des semaines de jeu à revenir.',
  'scenario.lampeAlgues.measure.hint':
    'Faites tourner la vue pour voir toutes les vitres, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.lampeAlgues.light.hint':
    'Le réglage « Éclairage » est dans Réglages, partie Eau et matériel : baissez la durée jusque dans la plage de la consigne, sans aller au minimum.',
  'scenario.lampeAlgues.scrape.hint':
    'Prenez la raclette dans la barre du bas, puis cliquez sur chaque tache ; tournez autour du bac pour voir toutes les vitres.',
  'scenario.lampeAlgues.wait.hint':
    'Accélérez le temps et nourrissez les néons une fois par jour de jeu.',
  'scenario.lampeAlgues.check.hint':
    'Si la consigne reste fausse, vérifiez l’éclairage dans Réglages et raclez les taches qui restent ; laissez encore tourner le bac.',
  'scenario.distributeurWeekEnd.feeder.hint':
    'Ouvrez le panneau Entretien, en bas de l’écran : le bouton « Poser un distributeur » s’y trouve.',
  'scenario.distributeurWeekEnd.rations.hint':
    'Le réglage « Par jour » est dans le panneau Entretien, à la ligne du distributeur : choisissez une petite valeur.',
  'scenario.distributeurWeekEnd.away.hint':
    'Ne nourrissez pas à la main : accélérez le temps et regardez la réserve du distributeur dans le panneau Entretien.',
  'scenario.distributeurWeekEnd.check.hint':
    'Si la consigne reste fausse, vérifiez le réglage « Par jour » du distributeur : trop de rations ont vidé la réserve.',
  'scenario.eauDure.test.hint':
    'La pharmacie s’ouvre par son bouton à l’écran ; une fois le kit lu, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.eauDure.choose.hint':
    'Dans le wiki, la fiche de chaque espèce compare sa plage de dureté avec le bac ; « Ajouter au bac » se trouve sous la fiche.',
  'scenario.eauDure.wait.hint':
    'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
  'scenario.eauDure.check.hint':
    'Si la consigne reste fausse, ouvrez la fiche de chaque espèce du bac dans le wiki : retirez celles dont la plage ne couvre pas la mesure (Réglages, Population).',
  'scenario.plantesBoiventNitrates.measure.hint':
    'Lisez la jauge des nitrates, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
  'scenario.plantesBoiventNitrates.plant.hint':
    'Dans l’éditeur de décor, choisissez « Salvinia flottante », puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
  'scenario.plantesBoiventNitrates.wait.hint':
    'Accélérez le temps et nourrissez les néons une fois par jour de jeu ; ne changez pas l’eau, pour voir ce que font les plantes seules.',
  'scenario.plantesBoiventNitrates.check.hint':
    'Si la consigne reste fausse, ajoutez des plantes flottantes et laissez encore tourner le bac ; les algues déjà posées ne partent qu’à la raclette.',
  'scenario.bancSeul.count.hint':
    'Un seul clic sur « Nourrir » suffit ; comptez les poissons pendant qu’ils mangent.',
  'scenario.bancSeul.complete.hint':
    'Dans le wiki, « Ajouter au bac » se trouve sous la fiche ; le panneau Population (Réglages) règle aussi l’effectif.',
  'scenario.bancSeul.wait.hint':
    'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
  'scenario.bancSeul.check.hint':
    'Si la consigne reste fausse, ouvrez dans le wiki la fiche de chaque espèce du bac et comparez son « Groupe minimal » avec l’effectif.',
  'scenario.quiMangeQui.observe.hint':
    'Un seul clic sur « Nourrir » suffit ; regardez le fond du bac pendant le repas.',
  'scenario.quiMangeQui.choose.hint':
    'Dans le wiki, « Ajouter au bac » se trouve sous la fiche ; le platy convient, le xipho et le molly mangent les crevettes.',
  'scenario.quiMangeQui.wait.hint':
    'Rien à faire : accélérez le temps et laissez passer une journée de jeu.',
  'scenario.quiMangeQui.check.hint':
    'Si la consigne reste fausse, ouvrez la fiche de chaque espèce du bac dans le wiki et retirez celle qui en mange une autre (Réglages, Population).',
  'scenario.chacunSonRegime.read.hint':
    'Le type de nourriture se choisit avec le bouton placé à côté de « Nourrir » ; la famille végétale convient à un herbivore.',
  'scenario.chacunSonRegime.relief.hint':
    'Pas de proies : chaque granulé animal fait remonter la carence. Les paillettes, mixtes, la résorbent aussi, mais plus lentement : la séance peut ne pas suffire.',
  'scenario.chacunSonRegime.keep.hint':
    'Rien de nouveau : gardez la même nourriture et le même rythme de repas.',
  'scenario.chacunSonRegime.check.hint':
    'Si la consigne reste fausse, continuez les repas avec le bouton « Nourrir » ou la touche G, qui déposent la nourriture au centre du bac. N’ajoutez pas d’autres poissons : ils prendraient les pastilles.',
  'scenario.poissonsRougesEtroit.read.hint':
    'La ligne de capacité indique la part occupée : quand elle dépasse la capacité, le bac est trop petit pour ses habitants adultes.',
  'scenario.poissonsRougesEtroit.resize.hint':
    'Retirer des poissons ne coche pas la consigne : il faut un bac plus grand. Allonger un peu ne suffit pas : le décor prend aussi de la place.',
  'scenario.poissonsRougesEtroit.test.hint':
    'Cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
  'scenario.poissonsRougesEtroit.check.hint':
    'Si la consigne reste fausse, rouvrez « Dimensions du bac » et allongez encore, ou remettez les poissons rouges retirés.',
} as const;
