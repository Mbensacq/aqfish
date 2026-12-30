import { SCENARIO_HINTS_FR } from './catalog-scenario-hints-fr';

/** Indices des consignes des scénarios guidés (#1180), en anglais : aucun chiffre non plus. */
export const SCENARIO_HINTS_EN: Readonly<Record<keyof typeof SCENARIO_HINTS_FR, string>> = {
  'scenario.cycleAzote.addFish.hint':
    'Open Settings, Population section: pick a small species, then raise its count.',
  'scenario.cycleAzote.feed.hint':
    'There must be at least one fish in the tank: the step is ticked as soon as pellets drop into the water.',
  'scenario.cycleAzote.ammonia.hint':
    'Ammonia rises slowly, over several game days: speed up time and feed every day.',
  'scenario.cycleAzote.nitrite.hint':
    'Nitrite only rises after ammonia: keep feeding every day and let time pass.',
  'scenario.cycleAzote.testWater.hint':
    'The step is ticked when the test is written in the log: in the Maintenance panel, click “Done”.',
  'scenario.cycleAzote.changeWater.hint':
    'The “Change the water” button is in Settings, Water and equipment section: a single change is enough.',
  'scenario.tropDePoissons.feed.hint':
    'One click on “Feed” is enough: the step is ticked as soon as pellets drop into the water.',
  'scenario.tropDePoissons.ammonia.hint':
    'With so many fish, ammonia rises quickly: speed up time and feed every day.',
  'scenario.tropDePoissons.testWater.hint':
    'In the Maintenance panel, at the bottom of the screen, find the “Water test” row and click “Done”.',
  'scenario.tropDePoissons.remove.hint':
    'In Settings, Population, lower the count of each species: the total counts all species together.',
  'scenario.tropDePoissons.changeWater.hint':
    'The “Change the water” button is in Settings, Water and equipment section.',
  'scenario.panneChauffage.cooling.hint':
    'Nothing to set for now: speed up time and watch the thermometer go down.',
  'scenario.panneChauffage.testWater.hint':
    'Write down the temperature, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.panneChauffage.spots.hint':
    'Bring the camera close to the fish with the mouse wheel; if nothing shows yet, let a little time pass.',
  'scenario.panneChauffage.heater.hint':
    'The heater is set in Settings, Water and equipment section: set it back to the temperature tropical fish live at.',
  'scenario.panneChauffage.warm.hint':
    'The heater is set: speed up time, the water warms up little by little.',
  'scenario.plantesNitrates.testWater.hint':
    'Read the nitrate gauge, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.plantesNitrates.plant.hint':
    'In the decor editor, pick a plant, then click in the tank to place it; repeat until you reach the requested count.',
  'scenario.plantesNitrates.feed.hint': 'The fish are still hungry: one click on “Feed”, as usual.',
  'scenario.plantesNitrates.nitrate.hint':
    'The more plants, the faster nitrates fall: speed up time, or add floating plants.',
  'scenario.phDerive.testWater.hint':
    'Read the pH gauge, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.phDerive.changeWater.hint':
    'The “Change the water” button is in Settings, Water and equipment section: fresh water raises the pH.',
  'scenario.phDerive.tolerated.hint': 'If the pH gauge stays red, change part of the water again.',
  'scenario.phDerive.ideal.hint':
    'Go step by step: a water change or a dose of “pH +”, then check the gauge before doing it again.',
  'scenario.poissonMalade.spots.hint':
    'White spots take a little time to show: speed up time and bring the camera close to the fish.',
  'scenario.poissonMalade.heat.hint':
    'The “Heat” button is in Settings, Care and products section: each click warms the water by one degree.',
  'scenario.poissonMalade.treat.hint':
    '“Medication” is in Settings, Care and products section: one dose is enough to start the treatment.',
  'scenario.poissonMalade.cured.hint':
    'The treatment lasts several game days: speed up time and give another dose when the previous one runs out.',
  'scenario.tropDeLumiere.light.hint':
    'The “Lighting” setting is in Settings, Water and equipment section: lower the duration down to the limit in the step.',
  'scenario.tropDeLumiere.note.hint':
    'Count the green patches on the glass, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.tropDeLumiere.scrape.hint':
    'Take the scraper from the bottom bar, then click each patch; turn around the tank to see every pane.',
  'scenario.tropDeLumiere.coverage.hint':
    'Scrape the remaining patches; also check the side and back panes by turning the camera.',
  'scenario.filtreEncrasse.test.hint':
    'Read the ammonia and nitrite gauges, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.filtreEncrasse.rinse.hint':
    'Start “Look after the tank” in the Maintenance panel and go through the steps to the filter: choose the tank water, not the tap.',
  'scenario.filtreEncrasse.ammonia.hint':
    'The sponge is rinsed: you only need to wait. Speed up time and follow the ammonia curve.',
  'scenario.filtreEncrasse.nitrite.hint': 'Nitrite falls after ammonia: let some more time pass.',
  'scenario.amorceBacteries.test.hint':
    'Read the ammonia gauge, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.amorceBacteries.dose.hint':
    'The “Bacteria” product is in Settings, Care and products section: a single dose is enough.',
  'scenario.amorceBacteries.feed.hint':
    'One click on “Feed” or the G key: there must be at least one fish in the tank.',
  'scenario.amorceBacteries.maturity.hint':
    'The filter matures over several game days: speed up time and feed every day.',
  'scenario.partirEnVacances.change.hint':
    'The “Change the water” button is in Settings, Water and equipment section.',
  'scenario.partirEnVacances.feeder.hint':
    'Open the Maintenance panel, at the bottom of the screen: the “Install a feeder” button is there.',
  'scenario.partirEnVacances.away.hint':
    'Do not feed by hand: speed up time and let the feeder do the work.',
  'scenario.partirEnVacances.test.hint':
    'Read the ammonia gauge, then in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.nouvelArrivant.isolate.hint':
    'First create the quarantine tank in Settings, Tank and setting, then move the guppy with the net.',
  'scenario.nouvelArrivant.treat.hint':
    'The medication is given in the “Quarantine” group of Settings, Tank and setting, not in Care and products.',
  'scenario.nouvelArrivant.observe.hint':
    'Speed up time and give another dose of medication when the treatment stops.',
  'scenario.nouvelArrivant.healthy.hint':
    'Bring the camera close to the neons; if they are healthy, bring the guppy back from the “Quarantine” group.',
  'scenario.tropAManger.siphon.hint':
    'In “Look after the tank”, at the siphon step, move the hose over the pellets on the floor, then “Step done”.',
  'scenario.tropAManger.ration.hint':
    'A single click on “Feed”: clicking several times gives a handful.',
  'scenario.tropAManger.eaten.hint':
    'Wait for the fish to eat; if pellets are left on the floor, use the siphon again.',
  'scenario.tropAManger.ammonia.hint':
    'Speed up time and give only a small ration per day: ammonia falls little by little.',
  'scenario.rocheCalcaire.test.hint':
    'The pharmacy opens with its on-screen button; once the kits are read, click “Done” on the “Water test” row of the Maintenance panel.',
  'scenario.rocheCalcaire.inert.hint': 'Nothing to do: speed up time and let one game day pass.',
  'scenario.rocheCalcaire.limestone.hint':
    'The decor editor is in Settings, Decor section; the bigger the rock, the faster the water changes.',
  'scenario.rocheCalcaire.ph.hint':
    'The pH rises with the hardness, a little each day: speed up time.',
  'scenario.hiverBassin.test.hint':
    'The season and the temperature are at the top of the dashboard; then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.hiverBassin.cold.hint':
    'Nothing to set: speed up time and watch the thermometer, then the koi.',
  'scenario.hiverBassin.ration.hint':
    'A single click on “Feed”, then wait for the next game day before doing it again.',
  'scenario.hiverBassin.winter.hint':
    'Speed up time and give only one click of food per day, or none at all; after too much food, wait for the average to come down.',
  'scenario.courantRiviere.calm.hint':
    'Take time to watch, then click “Done” on the “Water test” row of the Maintenance panel.',
  'scenario.courantRiviere.gentle.hint':
    'The current button is in Settings, on the title line of the Water section.',
  'scenario.courantRiviere.strong.hint':
    'The same button changes the current strength at each click; watch which side of the tank the fish keep to.',
  'scenario.courantRiviere.food.hint':
    'One click on “Feed” is enough; follow the pellets with your eyes.',
  'scenario.oeufsTriton.test.hint':
    'The temperature is at the top of the dashboard; then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.oeufsTriton.feed.hint':
    'Wait until a newt is in the water, then click on the water right next to it; do it again for the other one.',
  'scenario.oeufsTriton.egg.hint':
    'Speed up time and look closely at the stem plants, on the water side; if nothing comes, feed each newt again.',
  'scenario.oeufsTriton.hatch.hint':
    'Speed up time and keep the egg in view: it disappears when it hatches.',
  'scenario.caniculeBassin.test.hint':
    'The season and the temperature are at the top of the dashboard; then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.caniculeBassin.ration.hint':
    'A single click on “Feed”, then wait for the next game day before doing it again.',
  'scenario.caniculeBassin.cool.hint': 'Nothing to set: speed up time and watch the thermometer.',
  'scenario.caniculeBassin.heatwave.hint':
    'Speed up time and give only one click of food per day; after too much, wait for the average to come back down.',
  'scenario.nageoiresEffilochees.observe.hint':
    'Damaged fins show up close: zoom in on the neons. Then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.nageoiresEffilochees.change.hint':
    'The “Change the water” button is in Settings, Water and equipment section. The medication does not cure this disease.',
  'scenario.nageoiresEffilochees.nitrite.hint':
    'A second “Change the water” brings the nitrites below the value of this step; follow the NO₂⁻ gauge.',
  'scenario.nageoiresEffilochees.heal.hint': 'Nothing to set: speed up time and watch the fins.',
  'scenario.veloursDore.observe.hint':
    'The veil shows up close, under the light: zoom in on the neons. Then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.veloursDore.treat.hint':
    'The “Medication” is in Settings, Care and products section. Salt and heat do not cure velvet.',
  'scenario.veloursDore.watch.hint':
    'Speed up time; if the medication runs out before the end, give another dose.',
  'scenario.veloursDore.check.hint':
    'If the veil has come back, give another dose of “Medication” and wait for it to go.',
  'scenario.cotonBlanc.observe.hint':
    'The cotton shows up close: zoom in on the neons. Then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.cotonBlanc.change.hint':
    'The “Change the water” button is in Settings, Water and equipment section. The medication alone will not make the cotton go.',
  'scenario.cotonBlanc.nitrite.hint':
    'A second “Change the water” brings the nitrites below the value of this step; follow the NO₂⁻ gauge.',
  'scenario.cotonBlanc.treat.hint':
    'The “Medication” is in Settings, Care and products section. If it runs out before the end, give another dose.',
  'scenario.mueCrevettes.spot.hint':
    'Speed up time and bring the camera close to the sand: the molted shell is pale and see-through, with no red colour.',
  'scenario.mueCrevettes.test.hint':
    'In the Maintenance panel, click “Done” on the “Water test” row. “Change the water” does not tick this step.',
  'scenario.mueCrevettes.leave.hint':
    'Speed up time and count the pale shells on the sand, up to the number of this step. Remove none of them.',
  'scenario.mueCrevettes.check.hint':
    'Speed up time: the step ticks on its own once the delay is over. Count the shrimp again meanwhile.',
  'scenario.nidBulles.test.hint': 'In the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.nidBulles.heat.hint': 'The heater is set in Settings, Water and equipment section.',
  'scenario.nidBulles.feed.hint':
    'A single click on “Feed” is enough; watch the gouramis come up to eat.',
  'scenario.nidBulles.nest.hint':
    'Speed up time and watch the surface above the male. Do not set the current to strong.',
  'scenario.eauRobinet.test.hint':
    'The red alert is at the bottom, under the fish health; the test is ticked in the Maintenance panel.',
  'scenario.eauRobinet.dose.hint':
    'The conditioner is in Settings, Care and products section, on the tap water row.',
  'scenario.eauRobinet.change.hint':
    'The “Tap” button pressed down means untreated water: release it before changing the water.',
  'scenario.eauRobinet.check.hint':
    'If the chlorine alert has come back, the water poured in was not treated.',
  'scenario.hydropisie.observe.hint':
    'The alert is at the bottom of the dashboard, under the fish health. Then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.hydropisie.isolate.hint':
    'First create the quarantine tank in Settings, Tank and setting, then move the guppy with the net. Salt, heat and medication do not cure it.',
  'scenario.hydropisie.water.hint':
    'One water change is not enough: do a second one and watch the NO₂⁻ gauge.',
  'scenario.hydropisie.check.hint':
    'Nothing to set: speed up time and watch the guppy closely in the quarantine tank.',
  'scenario.alevins.observe.hint':
    'Look near the bottom, next to the females: the fry are tiny and pale. Then, in the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.alevins.plant.hint':
    'In the decor editor, choose the “Salvinia flottante” tool (floating salvinia), then click in the tank to place it; repeat in several spots.',
  'scenario.alevins.feed.hint': 'The females are hungry: one click on “Feed”, as usual.',
  'scenario.alevins.check.hint':
    'Nothing to set: speed up time and look under the salvinias. If fry still vanish, add plants where they swim.',
  'scenario.quarantaine.isolate.hint':
    'First create the quarantine tank in Settings, Tank and setting, then move the platy with the net.',
  'scenario.quarantaine.observe.hint':
    'Tick “Show the room” then pull the camera back to see the quarantine next to the tank.',
  'scenario.quarantaine.wait.hint':
    'Nothing to set: speed up time and leave the platy in quarantine until the end.',
  'scenario.quarantaine.test.hint':
    'In the Maintenance panel, click “Done” on the “Water test” row.',
  'scenario.catappa.test.hint':
    'The pharmacy opens with its button on screen; once the kit is read, click “Done” on the “Water test” row of the Maintenance panel.',
  'scenario.catappa.leaves.hint':
    'The button is in Settings, Care and products; each click drops a fresh leaf to the bottom. Two leaves dropped before the water test wear out after a day and a half of play: then drop a third one.',
  'scenario.catappa.ph.hint': 'Nothing to set: speed up time and follow the pH gauge.',
  'scenario.catappa.low.hint': 'Nothing to set: speed up time and watch the pH gauge slow down.',
  'scenario.charbonMedicament.spots.hint':
    'White spots take a few game minutes to show: speed up time and bring the camera close to the fish.',
  'scenario.charbonMedicament.dose.hint':
    '“Medication” is in Settings, Care and products; the “Activated carbon during a treatment” alert shows at once.',
  'scenario.charbonMedicament.carbon.hint':
    'The “Carbon” button is in Settings, Care and products, next to the pH buttons.',
  'scenario.charbonMedicament.treat.hint':
    'If the step does not tick, the trial dose has already run out: give a new one.',
  'scenario.charbonMedicament.cured.hint':
    'The cure takes several game days: speed up time and give another dose when the previous one runs out.',
  'scenario.phUneDose.test.hint':
    'Read the pH gauge, then in the Maintenance panel, click “Done” on the “Water test” line.',
  'scenario.phUneDose.first.hint':
    'The “pH −” button is in Settings, Care and products: a single click.',
  'scenario.phUneDose.second.hint':
    'If the dose is refused (“wait before correcting the pH again”), the pH does not move: speed up time and try again later.',
  'scenario.phUneDose.check.hint':
    'The step ticks if at most two doses were given since the start; otherwise, restart the scenario.',
  'scenario.vitreTapotee.observe.hint':
    'A single click on “Feed” is enough; follow the shoal with your eyes.',
  'scenario.vitreTapotee.tap.hint':
    'A click on the water surface feeds: aim at the glass, lower down. A double click does not count as one tap too many; after more than five taps in quick succession, restart the scenario.',
  'scenario.vitreTapotee.calm.hint':
    'Nothing to do: speed up time, and resist the urge to tap again.',
  'scenario.vitreTapotee.health.hint':
    'The step ticks if the taps were never too close together since the start; otherwise, restart the scenario.',
  'scenario.colonieCrevettes.shelter.hint':
    'In the decor editor, pick a plant, then click in the tank to place it; repeat up to the requested count.',
  'scenario.colonieCrevettes.feed.hint': 'A click on “Feed”, as usual.',
  'scenario.colonieCrevettes.hatch.hint':
    'Speed up time and look at the bottom, near the females: the young are tiny and pale.',
  'scenario.colonieCrevettes.count.hint':
    'One meal per game day is enough: feeding more does not make them breed more. Do not add shrimp: it is the births we want to see.',
  'scenario.bacBouche.test.hint':
    'In the Maintenance panel, click “Done” on the “Water test” line.',
  'scenario.bacBouche.siphon.hint':
    'Pass the hose over each pile of pellets; the step ticks when none are left on the bottom.',
  'scenario.bacBouche.rinse.hint': 'At the “The filter” step, choose tank water, not the tap.',
  'scenario.bacBouche.check.hint':
    'Speed up time and give only a small ration per day: ammonia goes down little by little.',
  'scenario.nettoyeursFond.look.hint':
    'Turn the view towards the tank floor, then click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.nettoyeursFond.add.hint':
    'In Population, raise “Cherry shrimp” or “Zebra nerite snail” by one. One more neon or guppy does not clean the bottom.',
  'scenario.nettoyeursFond.feed.hint': 'A single click on “Feed”: no more.',
  'scenario.nettoyeursFond.check.hint': 'Let the tank run for a few moments and watch the ground.',
  'scenario.recifAnemones.test.hint':
    'The temperature and the nitrate gauge are at the top of the dashboard; then, in the Maintenance panel, click “Done” on the “Water test” line.',
  'scenario.recifAnemones.water.hint':
    'A single water change is enough here; follow the nitrate gauge.',
  'scenario.recifAnemones.guests.hint':
    'In Population, raise “Clownfish” by two. One more blue tang or cleaner shrimp does not settle in an anemone.',
  'scenario.recifAnemones.feed.hint':
    'A single click on “Feed”; after a handful, wait for the next game day.',
  'scenario.nuitRepos.test.hint':
    'The health gauge is in the dashboard; then, in the Maintenance panel, click “Done” on the “Water test” line.',
  'scenario.nuitRepos.feed.hint':
    'A single click on “Feed”; after a handful, wait for the next game day.',
  'scenario.nuitRepos.dusk.hint':
    'Watch the time-of-day indicator; the simulation must run, without freezing the time in broad daylight.',
  'scenario.nuitRepos.night.hint':
    'Wait for the moon to replace the sun in the indicator, then hover over a neon. Corydoras still swimming are normal.',
  'scenario.bacTransfert.compare.hint':
    'The “Quarantine” button is in Settings, Tank and setting section; the temperature and pH of the displayed tank are in the dashboard.',
  'scenario.bacTransfert.match.hint':
    'Do not transfer yet: if the platy has already left, bring it back to the shop tank. Speed up time, the water warms up little by little; the second dose of “pH −” is only accepted after a wait.',
  'scenario.bacTransfert.transfer.hint':
    'Choose the platy, then the “Quarantine” tank as the destination.',
  'scenario.bacTransfert.watch.hint':
    'Tick “Show the room” then pull the camera back to see the transfer tank next to the shop tank.',
  'scenario.brouteurPlante.measure.hint':
    'Turn the view to see all the glass, then click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.brouteurPlante.add.hint':
    'In Population, raise by one step a species that eats algae. One more neon does not graze.',
  'scenario.brouteurPlante.wait.hint':
    'Speed up time and follow the grazer; the spots fade one after another.',
  'scenario.brouteurPlante.check.hint':
    'Let the tank run longer without changing the lighting; watch the ludwigia grow towards the surface.',
  'scenario.filtreRobinet.read.hint':
    'Find the “Clogged filter” alert on the dashboard, then click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.filtreRobinet.rinse.hint':
    'Start “Look after the tank” and go through the steps up to the filter: choose “In tank water”, not “Under the tap”.',
  'scenario.filtreRobinet.wait.hint': 'Speed up time and feed the neons once per game day.',
  'scenario.filtreRobinet.check.hint':
    'If the step stays unticked, the sponge was rinsed under the tap: its bacteria will take weeks of game time to come back.',
  'scenario.lampeAlgues.measure.hint':
    'Rotate the view to see all the glass, then click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.lampeAlgues.light.hint':
    'The “Lighting” setting is in Settings, Water and equipment section: lower the duration into the range of the step, without going to the minimum.',
  'scenario.lampeAlgues.scrape.hint':
    'Take the scraper from the bottom bar, then click each spot; walk around the tank to see all the glass.',
  'scenario.lampeAlgues.wait.hint': 'Speed up time and feed the neons once per game day.',
  'scenario.lampeAlgues.check.hint':
    'If the step stays unticked, check the lighting in Settings and scrape the remaining spots; let the tank run a little longer.',
  'scenario.distributeurWeekEnd.feeder.hint':
    'Open the Maintenance panel at the bottom of the screen: the “Install a feeder” button is there.',
  'scenario.distributeurWeekEnd.rations.hint':
    'The “Per day” setting is in the Maintenance panel, on the feeder line: pick a small value.',
  'scenario.distributeurWeekEnd.away.hint':
    'Do not feed by hand: speed up time and watch the feeder store in the Maintenance panel.',
  'scenario.distributeurWeekEnd.check.hint':
    'If the step stays unticked, check the “Per day” setting of the feeder: too many rations emptied the store.',
  'scenario.eauDure.test.hint':
    'The pharmacy opens with its on-screen button; once the kit is read, click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.eauDure.choose.hint':
    'In the wiki, each species sheet compares its hardness range with the tank; “Add to the tank” is below the sheet.',
  'scenario.eauDure.wait.hint': 'Nothing to do: speed up time and let one game day go by.',
  'scenario.eauDure.check.hint':
    'If the step stays unticked, open the sheet of each species in the tank in the wiki: remove those whose range does not cover the measurement (Settings, Population).',
  'scenario.plantesBoiventNitrates.measure.hint':
    'Read the nitrate gauge, then in the Maintenance panel, click “Done” on the “Water test” line.',
  'scenario.plantesBoiventNitrates.plant.hint':
    'In the decor editor, choose “Floating salvinia”, then click in the tank to place it; repeat until the requested count.',
  'scenario.plantesBoiventNitrates.wait.hint':
    'Speed up time and feed the neons once per game day; do not change the water, to see what the plants do on their own.',
  'scenario.plantesBoiventNitrates.check.hint':
    'If the step stays unticked, add floating plants and let the tank run longer; algae already on the glass only go with the scraper.',
  'scenario.bancSeul.count.hint': 'One click on “Feed” is enough; count the fish while they eat.',
  'scenario.bancSeul.complete.hint':
    'In the wiki, “Add to the tank” is below the sheet; the Population panel (Settings) also sets the number.',
  'scenario.bancSeul.wait.hint': 'Nothing to do: speed up time and let one game day go by.',
  'scenario.bancSeul.check.hint':
    'If the step stays unticked, open in the wiki the sheet of each species in the tank and compare its “Minimum group” with the number.',
  'scenario.quiMangeQui.observe.hint':
    'One click on “Feed” is enough; watch the bottom of the tank during the meal.',
  'scenario.quiMangeQui.choose.hint':
    'In the wiki, “Add to the tank” is below the sheet; the platy fits, the swordtail and the molly eat the shrimps.',
  'scenario.quiMangeQui.wait.hint': 'Nothing to do: speed up time and let one game day go by.',
  'scenario.quiMangeQui.check.hint':
    'If the step stays unticked, open the sheet of each species in the tank in the wiki and remove the one that eats another (Settings, Population).',
  'scenario.chacunSonRegime.read.hint':
    'The food type is chosen with the button next to “Feed”; the plant family suits a herbivore.',
  'scenario.chacunSonRegime.relief.hint':
    'No prey: each animal pellet raises the deficiency again. Flakes, a mixed food, clear it too, but more slowly: the session may not be long enough.',
  'scenario.chacunSonRegime.keep.hint': 'Nothing new: keep the same food and the same meal rhythm.',
  'scenario.chacunSonRegime.check.hint':
    'If the step stays unticked, keep up the meals with the “Feed” button or the G key, which drop the food in the centre of the tank. Do not add other fish: they would take the wafers.',
  'scenario.poissonsRougesEtroit.read.hint':
    'The capacity line shows the share in use: when it goes over the capacity, the tank is too small for its adult inhabitants.',
  'scenario.poissonsRougesEtroit.resize.hint':
    'Removing fish does not tick the step: a bigger tank is needed. Lengthening it a little is not enough: the decor takes room too.',
  'scenario.poissonsRougesEtroit.test.hint':
    'Click “Done” on the “Water test” line of the Maintenance panel.',
  'scenario.poissonsRougesEtroit.check.hint':
    'If the step stays unticked, open “Tank size” again and make the tank longer, or put back the goldfish removed.',
};
