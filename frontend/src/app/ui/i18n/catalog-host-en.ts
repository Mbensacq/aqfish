import type { HOST_FR } from './catalog-host-fr';

/**
 * Catalogue anglais de l'hôte du bac, du tableau de bord et des petits composants de `ui/`
 * (#1038) : mêmes clés que `catalog-host-fr.ts`. Les noms d'espèces et les raisons venues de
 * `sim/` restent français (#1028).
 */
export const HOST_EN: Readonly<Record<keyof typeof HOST_FR, string>> = {
  // 3D scene of the host (#16).
  'host.scene':
    '3D aquarium: drag to rotate, scroll to zoom, right-click to move around, click the water to feed the fish',

  // "Tanks and furniture" catalogue: refusals and places (#305).
  'layout.refusal.noSpace': 'No free space for this item.',
  'layout.refusal.full': 'The room is full.',
  'layout.refusal.unknownTank': 'This tank no longer exists.',
  'layout.refusal.unknownSupport': 'This piece of furniture no longer exists.',
  'layout.refusal.outside': 'Outside the room.',
  'layout.refusal.offSupport': 'The tank overhangs the furniture.',
  'layout.refusal.overlap': 'A piece of furniture or a tank already takes this place.',
  'layout.refusal.supportBusy': 'A tank stands on this piece of furniture.',
  'layout.refusal.tooHigh': 'The tank is too tall for this place.',
  'layout.refusal.garden': 'The pond is in the garden.',
  'layout.refusal.lastTank': 'The room keeps at least one tank.',
  'layout.refusal.invalid': 'Invalid choice.',
  'layout.floor': 'floor',
  'layout.level': '{support}, level {level}',

  // Save, export, import and sharing (#70, #426).
  'saveShare.unreadable': 'Previous save unreadable, new aquarium ({reason}).',
  'saveShare.exported': 'Aquarium exported.',
  'saveShare.exportFailed': 'Export not possible in this browser.',
  'saveShare.importRefused': 'Import refused: {reason}.',
  'saveShare.imported': 'Aquarium imported.',
  'saveShare.eraseFailed': "Could not erase this browser's save: aquarium kept.",
  'saveShare.shareFailed': 'Sharing not possible for this tank.',
  'saveShare.tooRich':
    'Aquarium too rich for a link ({reason}): share the file with "Export" instead.',
  'saveShare.copied': 'Share link copied to the clipboard.',
  'saveShare.ready': 'Share link ready: copy it below.',
  'saveShare.sharedImported': 'Shared aquarium imported.',
  'saveShare.linkRefused': 'Share link refused: {reason}.',

  // Tanks of the room: name, selection, transfer, quarantine (#306, #316, #547).
  'tankRoom.nameRefused': 'Name refused: 1 to {max} characters',
  'tankRoom.placed': '“{name}” stands in the room: not selectable yet',
  'tankRoom.noAnimal': 'No animal of this species here',
  'tankRoom.moved': '{species} moved to “{tank}”',
  'tankRoom.moved.feminine': '{species} moved to “{tank}”',
  'tankRoom.back': '{species} brought back to “{tank}”',
  'tankRoom.back.feminine': '{species} brought back to “{tank}”',
  'tankRoom.thisTank': 'this tank',
  'tankRoom.quarantineGarden':
    'The pond is in the garden: set up the quarantine from a tank in the room',
  'tankRoom.quarantineNoSpace': 'No free floor space for the quarantine',
  'tankRoom.quarantineInstalled':
    '“{name}” tank set up: let its filter mature before adding an animal',

  // Automatic feeder (#583).
  'feeder.label': 'Feeder:',
  'feeder.stock': '{stock} / {capacity} portions',
  'feeder.empty': '(empty)',
  'feeder.perDay': 'Per day',
  'feeder.hour': 'Time of portion {index}',
  'feeder.refillLabel': 'Refill the feeder (14 portions)',
  'feeder.refill': 'Refill',
  'feeder.removeLabel': 'Remove the feeder',
  'feeder.remove': 'Remove',
  'feeder.none': 'Feeder: none',
  'feeder.install': 'Install a feeder',
  'feeder.idle': 'No animal in this tank eats pellets: the feeder drops nothing.',

  // Tank journal (#581, #655, #894).
  'journal.views': 'Journal layout',
  'journal.filters': 'Filter the journal',
  'journal.day': 'Day {day}:',

  // 24 h mini chart of a gauge (#511).
  'curve.label': '24 h chart: {name}',
  'curve.start': '-24 h',
  'curve.now': 'now',
  'curve.legend': 'Hatching: tolerated range · Line: water change',
  'curve.noReading': 'no reading yet',
  'curve.summary.empty': '{name}: no reading yet over the last 24 h.',
  'curve.summary':
    '{name} over the last 24 h: {current} now, minimum {min}, maximum {max}, {changes}.',
  'curve.changes.none': 'no water change',
  'curve.changes.one': '1 water change',
  'curve.changes.many': '{count} water changes',
  'curve.export': 'Export measurements (CSV)',
  'curve.exportHint': 'Downloads the readings of the last 24 h, for a spreadsheet',
  'curve.exported': 'Measurements exported',
  'curve.exportFailed': 'Could not export the measurements',

  // Columns of the CSV export of the measurements (#1116).
  'waterCsv.time': 'Game time (h)',
  'waterCsv.temperature': 'Temperature (°C)',
  'waterCsv.ammonia': 'Ammonia NH₃/NH₄⁺ (mg/L)',
  'waterCsv.nitrite': 'Nitrite NO₂⁻ (mg/L)',
  'waterCsv.nitrate': 'Nitrate NO₃⁻ (mg/L)',
  'waterCsv.ph': 'pH',
  'waterCsv.event': 'Event',
  'waterCsv.waterChange': 'Water change',

  // Time of day indicator (#73).
  'dayPhase.label': 'Time of day: {phase}',
  'dayPhase.jour': 'day',
  'dayPhase.aube': 'dawn',
  'dayPhase.crepuscule': 'dusk',
  'dayPhase.nuit': 'night',

  // Following an animal (#893, #909).
  'follow.label': 'Follow a {species}',
  'follow.label.feminine': 'Follow a {species}',
  'follow.following': 'Camera: following a {species}',
  'follow.following.feminine': 'Camera: following a {species}',
  'follow.mood': 'Mood: {mood}',
  'follow.stop': 'Stop following',

  // Free camera and hidden interface (#344, #725, #775).
  'freeCamera.pad': 'Free camera movement',
  'freeCamera.forward': 'Forward',
  'freeCamera.back': 'Back',
  'hiddenHint.touch': 'Long press to come back',
  'hiddenHint.key': '{key} or Esc to come back',

  // Low capacity mode suggestion (ADR 0194).
  'lowCapacity.title': 'The image is lagging',
  'lowCapacity.text':
    'Low capacity mode switches to simpler graphics, smoother on modest computers. The page reloads, the tank is kept.',
  'lowCapacity.accept': 'Switch to low capacity',
  'lowCapacity.later': 'Later',

  // Population filters, sorts and summary (#723), species still possible.
  'populationView.filter.toutes': 'All',
  'populationView.filter.bac': 'In the tank',
  'populationView.filter.poissons': 'Fish',
  'populationView.filter.invertebres': 'Invertebrates',
  'populationView.sort.milieu': 'Habitat order',
  'populationView.sort.nom': 'Name',
  'populationView.sort.nombre': 'Number in the tank',
  'populationView.sort.taille': 'Adult size',
  'populationView.summary': '{animals}, {species}',
  'populationView.animals.none': '0 animals',
  'populationView.animals.one': '1 animal',
  'populationView.animals.many': '{count} animals',
  'populationView.species.none': '0 species',
  'populationView.species.one': '1 species',
  'populationView.species.many': '{count} species',
  'possible.toggle': 'Species still possible ({possible} of {total})',
};
