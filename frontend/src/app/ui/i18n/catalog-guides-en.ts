import type { GUIDES_FR } from './catalog-guides-fr';

/**
 * Catalogue anglais des guides de soins du wiki (#1046) : mêmes clés que
 * `catalog-guides-fr.ts`. Les noms scientifiques, les produits et les références
 * bibliographiques (Merck, UF/IFAS…) ne se traduisent pas ; « documentation du projet » devient
 * « project documentation », mis en lien de même (`ui/source-text`).
 */
export const GUIDES_EN: Readonly<Record<keyof typeof GUIDES_FR, string>> = {
  'sourceText.projectDocumentation': 'project documentation',

  'guides.title.produits': 'Products and treatments',
  'guides.title.maladies': 'Diseases',
  'guides.title.entretien': 'Maintenance',
  'guides.disclaimer':
    'This game is not veterinary advice: a really sick animal needs a veterinarian.',
  'guides.label.usage': 'Use',
  'guides.label.dose': 'Dose',
  'guides.label.risks': 'Risks',
  'guides.label.inGame': 'In the game',
  'guides.label.advice': 'Advice',
  'guides.label.unverified': 'Not verified',
  'guides.label.effect': 'Effect',
  'guides.label.franceStatus': 'Status in France',
  'guides.label.evidence': 'Evidence',
  'guides.label.symptoms': 'Symptoms',
  'guides.label.cause': 'Cause',
  'guides.label.actions': 'What to do',
  'guides.label.causes': 'Causes',
  'guides.label.avoid': 'Prevention',

  // Products and treatments.
  'guides.produits.conditionneur.name': 'Thiosulfate water conditioner (dechlorinator)',
  'guides.produits.conditionneur.usage': 'neutralise chlorine and chloramine in tap water',
  'guides.produits.conditionneur.dose': 'as per the label',
  'guides.produits.conditionneur.risks':
    'with chloramine, releases ammonia: spike in a tank without a mature biofilter',
  'guides.produits.conditionneur.source': 'Source: project documentation (Merck)',
  'guides.produits.conditionneurAmmoniaque.name': 'Ammonia-binding water conditioner',
  'guides.produits.conditionneurAmmoniaque.usage':
    'dechlorinate and temporarily detoxify ammonia and nitrite',
  'guides.produits.conditionneurAmmoniaque.dose': '5 mL per 200 L (label reproduced by retailers)',
  'guides.produits.conditionneurAmmoniaque.risks':
    'falsely high ammonia reading with Nessler tests',
  'guides.produits.conditionneurAmmoniaque.source':
    'Source: project documentation (Seachem label via retailers, secondary; UF/IFAS FA16)',
  'guides.produits.bacteries.name': 'Bottled nitrifying bacteria',
  'guides.produits.bacteries.usage': 'speed up the cycling of a new tank (6 to 8 weeks unaided)',
  'guides.produits.bacteries.risks': 'variable effectiveness, not independently verified',
  'guides.produits.bacteries.inGame':
    '“Bacteria” button in the settings: 7 simulated days (Stability label), filter gain as a game approximation',
  'guides.produits.bacteries.source':
    'Source: project documentation (labels via retailers, secondary; UF/IFAS)',
  'guides.produits.tests.name': 'Water tests (reagents or strips)',
  'guides.produits.tests.usage': 'measure ammonia, nitrite, nitrate, pH, KH, GH, chlorine, copper',
  'guides.produits.tests.advice': 'for ammonia, prefer salicylate to Nessler',
  'guides.produits.tests.unverified': 'compared reliability of strips and reagents',
  'guides.produits.tests.inGame':
    'pH, ammonia, nitrite, nitrate and hardness kits in the pharmacy: result after 10 simulated seconds, rounded to the colour steps of the kit (game approximation)',
  'guides.produits.tests.source': 'Source: project documentation (UF/IFAS FA16; Merck)',
  'guides.produits.charbon.name': 'Activated carbon',
  'guides.produits.charbon.usage': 'remove medicines, dyes, tannins and chlorine',
  'guides.produits.charbon.risks':
    'take it out of the filter during any treatment: it removes the medicine',
  'guides.produits.charbon.source': 'Source: project documentation (Merck; PubMed 18817004)',
  'guides.produits.sel.name': 'Non-iodised salt',
  'guides.produits.sel.usage': 'external parasites, stress, protection against nitrite',
  'guides.produits.sel.dose': '0.1 to 0.3% for transport; 0.5 to 1% as a bath of several hours',
  'guides.produits.sel.risks':
    'tetras (neons) and electric fish tolerate it poorly; it does not evaporate',
  'guides.produits.sel.source': 'Source: project documentation (UF/IFAS VM86; Merck)',
  'guides.produits.catappa.name': 'Catappa leaves',
  'guides.produits.catappa.usage': 'tannins, slight acidification, amber water',
  'guides.produits.catappa.dose': '1 to 2 leaves per 20 L',
  'guides.produits.catappa.effect': 'modest, buffered by KH; strong only in poorly buffered water',
  'guides.produits.catappa.source': 'Source: project documentation (Seachem; Nugroho et al.)',
  'guides.produits.bicarbonate.name': 'Sodium bicarbonate',
  'guides.produits.bicarbonate.usage': 'raise KH and pH',
  'guides.produits.bicarbonate.dose':
    'about 30 mg/L per degree of KH (a calculation, not a label dose)',
  'guides.produits.bicarbonate.risks': 'a higher pH makes ammonia more toxic',
  'guides.produits.bicarbonate.source':
    'Source: project documentation (stoichiometric calculation)',
  'guides.produits.praziquantel.name': 'Praziquantel',
  'guides.produits.praziquantel.usage': 'flatworms of the gills and skin, tapeworms',
  'guides.produits.praziquantel.dose': '5 mg/L as a prolonged bath',
  'guides.produits.praziquantel.risks':
    'wide safety margin reported; no effect on parasitic crustaceans',
  'guides.produits.praziquantel.source': 'Source: project documentation (Merck)',
  'guides.produits.formol.name': 'Formalin',
  'guides.produits.formol.usage': 'protozoa, flatworms, oomycetes',
  'guides.produits.formol.dose':
    '15 to 25 mg/L as a prolonged bath; half dose for sensitive species',
  'guides.produits.formol.risks': 'carcinogenic; uses up oxygen (aerate); never stored below 7 °C',
  'guides.produits.formol.source': 'Source: project documentation (Merck; UF/IFAS FA006)',
  'guides.produits.cuivre.name': 'Copper (copper sulfate, chelated copper)',
  'guides.produits.cuivre.usage': 'white spot and other protozoa',
  'guides.produits.cuivre.risks':
    'toxic to invertebrates, snails, corals and amphibians; never in poorly buffered fresh water (alkalinity below 50 mg/L)',
  'guides.produits.cuivre.source': 'Source: project documentation (Merck; Texas A&M)',
  'guides.produits.antibiotiques.name': 'Antibiotics and metronidazole',
  'guides.produits.antibiotiques.usage': 'bacterial infections, intestinal flagellates',
  'guides.produits.antibiotiques.franceStatus':
    'prescription only (EU regulation 2019/6); diagnosis required',
  'guides.produits.antibiotiques.source': 'Source: project documentation (Merck; Vetofish)',
  'guides.produits.melaleuca.name': 'Melaleuca oil (“natural antibacterial”)',
  'guides.produits.melaleuca.usage': 'sold against infections',
  'guides.produits.melaleuca.evidence':
    'effectiveness not shown in the sources consulted: a belief',
  'guides.produits.melaleuca.source': 'Source: project documentation (API label, DailyMed)',

  // Diseases.
  'guides.maladies.pointsBlancs.name': 'White spot (Ichthyophthirius)',
  'guides.maladies.pointsBlancs.symptoms':
    'white spots on the skin and fins; sudden high mortality',
  'guides.maladies.pointsBlancs.cause': 'protozoan; a treatment only kills the free-living stages',
  'guides.maladies.pointsBlancs.actions':
    'repeated treatments (formalin, or salt 5 g/L for a week at 24 °C or more if the species tolerates it); do not stop as soon as the spots disappear',
  'guides.maladies.pointsBlancs.source':
    'Source: project documentation (Merck; Texas A&M CIR920; UF/IFAS FA006)',
  'guides.maladies.velours.name': 'Velvet (Oodinium)',
  'guides.maladies.velours.symptoms':
    'fine golden veil or golden dust on the skin and fins (common description, not verified)',
  'guides.maladies.velours.cause': 'parasite (dinoflagellate), contagious; favoured by stress',
  'guides.maladies.velours.inGame':
    'appears in unstable water and slowly spreads from one fish to another; only medicine makes it recede, the salt and heat used for white spot do nothing; timings: game approximation',
  'guides.maladies.velours.actions':
    'in sea water: free copper 0.15 to 0.20 mg/L; in fresh water: specific treatments not verified, follow the leaflet of an anti-velvet product',
  'guides.maladies.velours.source': 'Source: project documentation (UF/IFAS FA165)',
  'guides.maladies.protozoaires.name': 'Costia, Chilodonella, Trichodina',
  'guides.maladies.protozoaires.symptoms':
    'rapid breathing, gasping at the surface, excess mucus, flashing, weight loss',
  'guides.maladies.protozoaires.cause': 'external protozoa',
  'guides.maladies.protozoaires.actions':
    'formalin or copper sulfate in fresh water; salt 0.5 to 1% as a bath of several hours',
  'guides.maladies.protozoaires.source': 'Source: project documentation (Merck; UF/IFAS)',
  'guides.maladies.versPlats.name': 'Flatworms (Dactylogyrus, Gyrodactylus)',
  'guides.maladies.versPlats.symptoms': 'excess mucus, flashing, weight loss; koi are predisposed',
  'guides.maladies.versPlats.cause': 'parasitic worms of the gills and skin',
  'guides.maladies.versPlats.actions':
    'praziquantel 5 mg/L as a prolonged bath; formalin as an alternative',
  'guides.maladies.versPlats.source': 'Source: project documentation (Merck)',
  'guides.maladies.crustaces.name': 'Anchor worms and lice (Lernaea, Argulus)',
  'guides.maladies.crustaces.symptoms': 'not verified',
  'guides.maladies.crustaces.cause': 'parasitic crustaceans with free-living stages',
  'guides.maladies.crustaces.actions':
    'lufenuron (clinical case in koi), which also kills shrimp; praziquantel has no effect',
  'guides.maladies.crustaces.source': 'Source: project documentation (Merck; Mayer et al. 2013)',
  'guides.maladies.champignons.name': 'Fungus (Saprolegnia)',
  'guides.maladies.champignons.symptoms':
    'white cottony tufts on the skin or fins (common description, not verified)',
  'guides.maladies.champignons.cause':
    'opportunistic oomycetes: damaged skin, weakened animal; favoured by a low or unsuitable temperature',
  'guides.maladies.champignons.inGame':
    'never on a healthy animal: only on an injured (white spot, frayed fins, velvet) or weakened one; medicine in clean water makes it recede, salt and heat do nothing; timings: game approximation',
  'guides.maladies.champignons.actions':
    'formalin (some effectiveness); acriflavine; treat the cause (water, injury)',
  'guides.maladies.champignons.source': 'Source: project documentation (Merck; Sera leaflet)',
  'guides.maladies.aeromonas.name': 'Aeromonas, fin rot',
  'guides.maladies.aeromonas.symptoms':
    'blood spots, ulcers, swollen abdomen (pinecone scales), frayed fins, bulging eyes',
  'guides.maladies.aeromonas.cause': 'most common bacterium in fresh water; stress and poor water',
  'guides.maladies.aeromonas.inGame':
    'frayed fins when ammonia or nitrite stays too high; they grow back once the water is fixed, without medicine; timings: game approximation',
  'guides.maladies.aeromonas.actions':
    'fix the water first (water changes, less food); antibiotic chosen by a veterinarian after a test, prescription only in the EU; advanced dropsy: guarded prognosis',
  'guides.maladies.aeromonas.source': 'Source: project documentation (Merck)',
  'guides.maladies.hydropisie.name': 'Dropsy',
  'guides.maladies.hydropisie.symptoms':
    'swollen abdomen, then raised “pinecone” scales; sign of an internal infection (most often Aeromonas)',
  'guides.maladies.hydropisie.cause': 'stress and poor water: a weakened fish, not a contagion',
  'guides.maladies.hydropisie.inGame':
    'only in a weakened fish in water where ammonia or nitrite stays too high; swollen belly, then raised scales; caught early, clean water makes it recede slowly; at the advanced stage, no more recovery; salt, heat and medicine do nothing; timings: game approximation',
  'guides.maladies.hydropisie.actions':
    'isolate in quarantine and fix the water; real treatment by a veterinarian (antibiotic, prescription only in the EU); advanced stage: guarded prognosis, painless euthanasia is decided with a veterinarian',
  'guides.maladies.hydropisie.source': 'Source: project documentation (Merck)',
  'guides.maladies.columnaris.name': 'Columnaris',
  'guides.maladies.columnaris.symptoms': 'cottony or slimy lesions, “saddleback”',
  'guides.maladies.columnaris.cause': 'Flavobacterium columnare; organic load, injuries',
  'guides.maladies.columnaris.actions':
    'early on: permanganate or hydrogen peroxide; if widespread: veterinarian',
  'guides.maladies.columnaris.source': 'Source: project documentation (Merck)',
  'guides.maladies.yeux.name': 'Pop-eye, cloudy eyes',
  'guides.maladies.yeux.symptoms': 'bulging eye or cloudy cornea',
  'guides.maladies.yeux.causes':
    'infection, poor water, gas supersaturation, injury, chronic chlorine',
  'guides.maladies.yeux.actions':
    'depending on the cause: aerate, fix the water, veterinarian; there is no standard eye drop for fish',
  'guides.maladies.yeux.source': 'Source: project documentation (Merck)',
  'guides.maladies.ammoniaque.name': 'Ammonia poisoning',
  'guides.maladies.ammoniaque.symptoms':
    'lethargy, loss of appetite, convulsive swimming, darkened fish',
  'guides.maladies.ammoniaque.cause': 'NH₃ above 1 mg/L, pH above 8; uncycled tank',
  'guides.maladies.ammoniaque.actions':
    'change 25 to 50% of the water; do not raise the pH abruptly',
  'guides.maladies.ammoniaque.source': 'Source: project documentation (Merck; UF/IFAS)',
  'guides.maladies.nitrite.name': 'Nitrite poisoning',
  'guides.maladies.nitrite.symptoms': 'gasping at the surface, dark brown gills and blood',
  'guides.maladies.nitrite.cause': 'nitrite above 0.1 mg/L',
  'guides.maladies.nitrite.actions': 'salt (chloride) and a water change',
  'guides.maladies.nitrite.source': 'Source: project documentation (Merck)',
  'guides.maladies.maladieDuNeon.name': 'Neon tetra disease (microsporidiosis)',
  'guides.maladies.maladieDuNeon.symptoms': 'not verified',
  'guides.maladies.maladieDuNeon.cause':
    'microsporidian; commercial strain weakened by years of breeding',
  'guides.maladies.maladieDuNeon.actions': 'almost incurable once advanced',
  'guides.maladies.maladieDuNeon.source':
    'Source: project documentation (neon tetra, Seriously Fish)',
  'guides.maladies.khv.name': 'Koi herpesvirus (KHV)',
  'guides.maladies.khv.symptoms': 'high mortality',
  'guides.maladies.khv.cause': 'virus that koi carry and spread',
  'guides.maladies.khv.actions': 'no treatment: 4 to 6 weeks of quarantine before any introduction',
  'guides.maladies.khv.source':
    'Source: project documentation (koi, USGS); project documentation (UC Davis)',

  // Maintenance.
  'guides.entretien.algues.name': 'Green algae on the glass',
  'guides.entretien.algues.causes':
    'lighting on too long (more than 10 h a day in the game) or high nitrate',
  'guides.entretien.algues.actions':
    'wipe the glass with the scraper, reduce the lighting, change the water to lower nitrate',
  'guides.entretien.algues.inGame':
    'game approximation: no light, no growth; the coating only recedes with the scraper',
  'guides.entretien.algues.source':
    'Source: project documentation (game approximation; lighting duration not verified)',
  'guides.entretien.animalMort.name': 'Dead animal',
  'guides.entretien.animalMort.causes':
    'with the “Mortality” option, an animal left very weak for a long time: untreated disease, hunger, ammonia or nitrite too high',
  'guides.entretien.animalMort.avoid':
    'treat at the first signs, feed little but regularly, keep the water clean',
  'guides.entretien.animalMort.actions':
    'remove the body with the net (click on it): left in the water, it makes ammonia rise',
  'guides.entretien.animalMort.source':
    'Source: game approximation (timings and pollution not verified in project documentation)',
};
