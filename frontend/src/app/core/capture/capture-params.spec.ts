import {
  MAX_CAPTURE_FURNITURE,
  MAX_CAPTURE_LAYOUT,
  CAMERA_PRESETS,
  hasWorldParams,
  DEFAULT_CAPTURE_PARAMS,
  MAX_CAPTURE_FEEDINGS,
  MAX_CAPTURE_POPULATION_ENTRIES,
  MAX_CAPTURE_TIME_SECONDS,
  MAX_CAPTURE_WOODS,
  parseCaptureParams,
} from './capture-params';

describe('parseCaptureParams', () => {
  it('renvoie les valeurs par défaut pour une URL sans paramètre', () => {
    expect(parseCaptureParams('')).toEqual(DEFAULT_CAPTURE_PARAMS);
  });

  it('lit test-eau= tel quel (kit vérifié par l’application, #564)', () => {
    expect(parseCaptureParams('?test-eau=ph').waterTest).toBe('ph');
    expect(parseCaptureParams('?capture=1&test-eau=durete').waterTest).toBe('durete');
    expect(parseCaptureParams('?test-eau=').waterTest).toBe('');
    expect(parseCaptureParams('?test-eau=inconnu').waterTest).toBe('inconnu');
    expect(parseCaptureParams('?capture=1').waterTest).toBeNull();
  });

  it('lit forme= tel quel (vérifié par l’application, #190)', () => {
    expect(parseCaptureParams('?capture=1&forme=ovale').shape).toBe('ovale');
    expect(parseCaptureParams('?capture=1&forme=haricot').shape).toBe('haricot');
    expect(parseCaptureParams('?capture=1').shape).toBeNull();
  });

  it('lit une URL de capture complète', () => {
    expect(parseCaptureParams('?capture=1&seed=7&camera=bottom&time=12.5')).toEqual({
      capture: true,
      seed: 7,
      camera: 'bottom',
      cameraGiven: true,
      environment: null,
      time: 12.5,
      filter: null,
      hour: null,
      moonPhase: null,
      feedings: [],
      population: [],
      foodStyle: null,
      rain: false,
      room: false,
      water: null,
      algae: 0,
      fouling: 0,
      shape: null,
      starved: false,
      glassTap: false,
      novelty: false,
      bubbleNest: false,
      ich: false,
      waterTest: null,
      finRot: false,
      velvet: false,
      dead: false,
      fungus: false,
      dropsy: null,
      fry: false,
      juveniles: false,
      eggs: false,
      current: null,
      season: null,
      catappa: 0,
      feeder: null,
      editSelection: null,
      editRoomSelection: null,
      woods: [],
      plant: null,
      tank: null,
      furniture: [],
      roomLayout: [],
      speed: null,
      decorMode: false,
      wallpaper: false,
      fps: null,
      freeCamera: null,
    });
  });

  it('lit la pose libre libre=x:y:z:cap:inclinaison (#343)', () => {
    expect(parseCaptureParams('?capture=1&piece=1&libre=1.5:0.6:-0.1:30:-12.5').freeCamera).toEqual(
      { x: 1.5, y: 0.6, z: -0.1, yawDeg: 30, pitchDeg: -12.5 },
    );
    expect(parseCaptureParams('?libre=0:0:0:0:0').freeCamera).toEqual({
      x: 0,
      y: 0,
      z: 0,
      yawDeg: 0,
      pitchDeg: 0,
    });
    for (const value of ['', '1:2:3:4', '1:2:3:4:5:6', 'a:0:0:0:0', '1e3:0:0:0:0', '1.:0:0:0:0']) {
      expect(parseCaptureParams(`?libre=${value}`).freeCamera, value).toBeNull();
    }
    expect(parseCaptureParams('?libre=1000:0:0:0:0').freeCamera).toBeNull();
  });

  it('lit la vue fond d’écran : fond=1 seulement, et fps= borné à [15, 60] (#279)', () => {
    expect(parseCaptureParams('?fond=1').wallpaper).toBe(true);
    for (const value of ['0', 'oui', 'true', '', '01']) {
      expect(parseCaptureParams(`?fond=${value}`).wallpaper).toBe(false);
    }
    expect(parseCaptureParams('?fond=1&fps=24').fps).toBe(24);
    expect(parseCaptureParams('?fps=5').fps).toBe(15);
    expect(parseCaptureParams('?fps=240').fps).toBe(60);
    expect(parseCaptureParams('?fps=24.5').fps).toBeNull();
    expect(parseCaptureParams('?fond=1').fps).toBeNull();
  });

  it('lit le mode décor : mode=decor seulement, sinon mode soins (#278)', () => {
    expect(parseCaptureParams('?capture=1&mode=decor').decorMode).toBe(true);
    for (const value of ['soins', 'Decor', 'décor', '1', '']) {
      expect(parseCaptureParams(`?capture=1&mode=${value}`).decorMode).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').decorMode).toBe(false);
  });

  it('lit les bacs et meubles de la pièce de N bacs : bacs= (#305)', () => {
    expect(parseCaptureParams('?capture=1&bacs=commode,moyen@0,petit@sol').roomLayout).toEqual([
      { kind: 'commode' },
      { size: 'moyen', on: 0 },
      { size: 'petit', on: null },
    ]);
    // Entrées mal formées ignorées ; type ou taille inconnus gardés (vérifiés par l'application).
    expect(
      parseCaptureParams('?bacs=Commode,moyen@,moyen@-1,moyen@100,@0,a@b,lit,nano@12').roomLayout,
    ).toEqual([{ kind: 'lit' }, { size: 'nano', on: 12 }]);
    const many = Array.from({ length: MAX_CAPTURE_LAYOUT + 2 }, () => 'commode');
    expect(parseCaptureParams(`?bacs=${many.join(',')}`).roomLayout).toHaveLength(
      MAX_CAPTURE_LAYOUT,
    );
    expect(parseCaptureParams('').roomLayout).toEqual([]);
  });

  it('lit les éléments de la pièce : meubles=type:x:z:quart (#188)', () => {
    expect(
      parseCaptureParams('?capture=1&meubles=etagere:-1.25:-0.17:0,plante-pot:-1.4:-0.17:3')
        .furniture,
    ).toEqual([
      { kind: 'etagere', x: -1.25, z: -0.17, quarter: 0 },
      { kind: 'plante-pot', x: -1.4, z: -0.17, quarter: 3 },
    ]);
    // Entrées mal formées ignorées ; type inconnu gardé (vérifié par l'application).
    expect(
      parseCaptureParams(
        '?meubles=etagere:1:2,etagere:a:0:0,etagere:0:0:4,ETAGERE:0:0:0,:0:0:0,lit:0.5:-1:1',
      ).furniture,
    ).toEqual([{ kind: 'lit', x: 0.5, z: -1, quarter: 1 }]);
    const many = Array.from({ length: MAX_CAPTURE_FURNITURE + 3 }, () => 'canape:0:0:0');
    expect(parseCaptureParams(`?meubles=${many.join(',')}`).furniture).toHaveLength(
      MAX_CAPTURE_FURNITURE,
    );
    expect(parseCaptureParams('').furniture).toEqual([]);
  });

  it('lit les bois flottés ajoutés : bois=x:z:rotation:echelle:graine (#169)', () => {
    expect(parseCaptureParams('?capture=1&bois=0.05:-0.02:0.3:1.5:7').woods).toEqual([
      { x: 0.05, z: -0.02, rotation: 0.3, scale: 1.5, seed: 7 },
    ]);
    expect(parseCaptureParams('?bois=0:0:0:1:1,0.2:0.1:1:2:4294967295').woods).toEqual([
      { x: 0, z: 0, rotation: 0, scale: 1, seed: 1 },
      { x: 0.2, z: 0.1, rotation: 1, scale: 2, seed: 4294967295 },
    ]);
    expect(parseCaptureParams('').woods).toEqual([]);
    expect(DEFAULT_CAPTURE_PARAMS.woods).toEqual([]);
  });

  it('bac= (#171) : trois réels positifs longueur:hauteur:profondeur, sinon null', () => {
    expect(parseCaptureParams('?bac=0.8:0.45:0.35').tank).toEqual({
      width: 0.8,
      height: 0.45,
      depth: 0.35,
    });
    expect(parseCaptureParams('?bac=2:1:1').tank).toEqual({ width: 2, height: 1, depth: 1 });
    for (const bad of ['', '0.8:0.45', '0.8:0.45:0.35:1', '-0.8:0.45:0.35', 'a:b:c', '1e3:1:1']) {
      expect(parseCaptureParams(`?bac=${bad}`).tank).toBeNull();
    }
    expect(DEFAULT_CAPTURE_PARAMS.tank).toBeNull();
    // Entrées mal formées ignorées, les autres gardées.
    for (const bad of [
      '',
      '0:0:0:1',
      '0:0:0:1:1:1',
      'a:0:0:1:1',
      '0:0:0:1:1.5',
      '0:0:0:1:-1',
      '0:0:0:1e1:1',
    ]) {
      expect(parseCaptureParams(`?bois=${encodeURIComponent(`${bad},0:0:0:1:3`)}`).woods).toEqual([
        { x: 0, z: 0, rotation: 0, scale: 1, seed: 3 },
      ]);
    }
    // Au plus MAX_CAPTURE_WOODS bois.
    const many = Array.from({ length: MAX_CAPTURE_WOODS + 2 }, (_, n) => `0:0:0:1:${n}`).join(',');
    expect(parseCaptureParams(`?bois=${many}`).woods).toHaveLength(MAX_CAPTURE_WOODS);
  });

  it('lit l’élément sélectionné en édition : edition=<indice> (#167)', () => {
    expect(parseCaptureParams('?capture=1&edition=2').editSelection).toBe(2);
    expect(parseCaptureParams('?edition=0').editSelection).toBe(0);
    expect(parseCaptureParams('?edition=999').editSelection).toBe(999);
    expect(parseCaptureParams('').editSelection).toBeNull();
    for (const bad of ['', '-1', '1.5', '1000', 'a', ' 2', '0x2']) {
      expect(parseCaptureParams(`?edition=${encodeURIComponent(bad)}`).editSelection).toBeNull();
    }
  });

  it('lit l’élément de la pièce sélectionné : edition-meuble=<indice> (#188)', () => {
    expect(parseCaptureParams('?edition-meuble=1').editRoomSelection).toBe(1);
    expect(parseCaptureParams('?edition=1').editRoomSelection).toBeNull();
    for (const bad of ['', '-1', '1000', 'a']) {
      expect(parseCaptureParams(`?edition-meuble=${bad}`).editRoomSelection).toBeNull();
    }
  });

  it('lit la pluie : pluie=1 seulement, sinon pas de pluie (#106)', () => {
    expect(parseCaptureParams('?pluie=1').rain).toBe(true);
    expect(parseCaptureParams('?capture=1&environnement=bassin&pluie=1').rain).toBe(true);
    for (const bad of ['', '0', 'oui', 'true', '1 ', '01', '2']) {
      expect(parseCaptureParams(`?pluie=${encodeURIComponent(bad)}`).rain).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').rain).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.rain).toBe(false);
  });

  it('lit la couverture d’algues d’exemple : algues=… dans ]0, 1], sinon 0 (#476)', () => {
    expect(parseCaptureParams('?capture=1&algues=0.8').algae).toBe(0.8);
    expect(parseCaptureParams('?capture=1&algues=1').algae).toBe(1);
    for (const bad of ['0', '-0.5', '1.5', 'abc', '', 'NaN']) {
      expect(parseCaptureParams(`?capture=1&algues=${bad}`).algae).toBe(0);
    }
    expect(parseCaptureParams('?capture=1').algae).toBe(0);
  });

  it('lit le niveau d’encrassement d’exemple : encrassement=… dans ]0, 1], sinon 0 (#607)', () => {
    expect(parseCaptureParams('?capture=1&encrassement=0.6').fouling).toBe(0.6);
    expect(parseCaptureParams('?capture=1&encrassement=1').fouling).toBe(1);
    for (const bad of ['0', '-1', '2', 'sale', '']) {
      expect(parseCaptureParams(`?capture=1&encrassement=${bad}`).fouling).toBe(0);
    }
    expect(parseCaptureParams('?capture=1').fouling).toBe(0);
  });

  it('lit le niveau d’eau d’exemple : eau=…, non vérifié ici ; absent, null (#207)', () => {
    expect(parseCaptureParams('?capture=1&eau=mauvaise').water).toBe('mauvaise');
    expect(parseCaptureParams('?capture=1&eau=autre').water).toBe('autre');
    expect(parseCaptureParams('?capture=1').water).toBeNull();
    expect(DEFAULT_CAPTURE_PARAMS.water).toBeNull();
  });

  it('lit la saison de saison= telle quelle, null si absente (#864)', () => {
    expect(parseCaptureParams('?capture=1&saison=hiver').season).toBe('hiver');
    expect(parseCaptureParams('?capture=1&saison=canicule').season).toBe('canicule');
    expect(parseCaptureParams('?capture=1').season).toBeNull();
    expect(DEFAULT_CAPTURE_PARAMS.season).toBeNull();
  });

  it('lit la force du courant de courant= telle quelle, null si absente (#460)', () => {
    expect(parseCaptureParams('?capture=1&courant=fort').current).toBe('fort');
    expect(parseCaptureParams('?capture=1&courant=x').current).toBe('x');
    expect(parseCaptureParams('?capture=1').current).toBeNull();
  });

  it('lit les jeunes : alevins=jeunes seulement, sans alevins=1 (#876)', () => {
    const params = parseCaptureParams('?capture=1&alevins=jeunes');
    expect(params.juveniles).toBe(true);
    expect(params.fry).toBe(false);
    for (const value of ['1', 'jeune', 'JEUNES', '']) {
      expect(parseCaptureParams(`?capture=1&alevins=${value}`).juveniles).toBe(false);
    }
    expect(DEFAULT_CAPTURE_PARAMS.juveniles).toBe(false);
  });

  it('lit les alevins : alevins=1 seulement (#459)', () => {
    expect(parseCaptureParams('?capture=1&alevins=1').fry).toBe(true);
    for (const value of ['0', 'oui', 'true', '', '2']) {
      expect(parseCaptureParams(`?capture=1&alevins=${value}`).fry).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').fry).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.fry).toBe(false);
  });

  it('lit les œufs : oeufs=1 seulement (#478)', () => {
    expect(parseCaptureParams('?capture=1&oeufs=1').eggs).toBe(true);
    for (const value of ['0', 'oui', 'true', '', '2']) {
      expect(parseCaptureParams(`?capture=1&oeufs=${value}`).eggs).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').eggs).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.eggs).toBe(false);
  });

  it('lit les points blancs : points-blancs=1 seulement, en capture comme hors capture (#366)', () => {
    expect(parseCaptureParams('?capture=1&points-blancs=1').ich).toBe(true);
    expect(parseCaptureParams('?seed=42&points-blancs=1').ich).toBe(true);
    for (const value of ['0', 'oui', 'true', '', '2']) {
      expect(parseCaptureParams(`?capture=1&points-blancs=${value}`).ich).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').ich).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.ich).toBe(false);
  });

  it('lit le corps : mort=1 seulement (#582)', () => {
    expect(parseCaptureParams('?capture=1&mort=1').dead).toBe(true);
    expect(parseCaptureParams('?mort=1').dead).toBe(true);
    for (const value of ['0', 'oui', '', '2']) {
      expect(parseCaptureParams(`?capture=1&mort=${value}`).dead).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').dead).toBe(false);
  });

  it('lit le velours : velours=1 seulement (#532)', () => {
    expect(parseCaptureParams('?capture=1&velours=1').velvet).toBe(true);
    for (const value of ['0', 'oui', '']) {
      expect(parseCaptureParams(`?capture=1&velours=${value}`).velvet).toBe(false);
    }
    expect(DEFAULT_CAPTURE_PARAMS.velvet).toBe(false);
  });

  it('lit les champignons : champignons=1 seulement (#548)', () => {
    expect(parseCaptureParams('?capture=1&champignons=1').fungus).toBe(true);
    for (const value of ['0', 'oui', '']) {
      expect(parseCaptureParams(`?capture=1&champignons=${value}`).fungus).toBe(false);
    }
    expect(DEFAULT_CAPTURE_PARAMS.fungus).toBe(false);
  });

  it('lit l’hydropisie : hydropisie=1 (avancée) ou gonfle, sinon aucune (#565)', () => {
    expect(parseCaptureParams('?capture=1&hydropisie=1').dropsy).toBe('herisse');
    expect(parseCaptureParams('?capture=1&hydropisie=gonfle').dropsy).toBe('gonfle');
    for (const value of ['0', 'oui', '', 'herisse', 'GONFLE']) {
      expect(parseCaptureParams(`?capture=1&hydropisie=${value}`).dropsy).toBeNull();
    }
    expect(parseCaptureParams('?capture=1').dropsy).toBeNull();
    expect(DEFAULT_CAPTURE_PARAMS.dropsy).toBeNull();
  });

  it('lit les animaux affamés : affames=1 seulement, sinon nourris (#208)', () => {
    expect(parseCaptureParams('?capture=1&affames=1').starved).toBe(true);
    for (const value of ['0', 'oui', 'true', '']) {
      expect(parseCaptureParams(`?capture=1&affames=${value}`).starved).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').starved).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.starved).toBe(false);
  });

  it('lit la pose récente : nouveaute=1 seulement, sinon aucune (#908)', () => {
    expect(parseCaptureParams('?capture=1&nouveaute=1').novelty).toBe(true);
    for (const value of ['0', 'oui', '']) {
      expect(parseCaptureParams(`?capture=1&nouveaute=${value}`).novelty).toBe(false);
    }
    expect(DEFAULT_CAPTURE_PARAMS.novelty).toBe(false);
  });

  it('lit le tapotement : tapotement=1 seulement, sinon aucun (#905)', () => {
    expect(parseCaptureParams('?capture=1&tapotement=1').glassTap).toBe(true);
    for (const value of ['0', 'oui', 'true', '']) {
      expect(parseCaptureParams(`?capture=1&tapotement=${value}`).glassTap).toBe(false);
    }
    expect(DEFAULT_CAPTURE_PARAMS.glassTap).toBe(false);
  });

  it('lit le distributeur : distributeur=h1,h2… (1 à 4 heures), sinon aucun (#583)', () => {
    expect(parseCaptureParams('?capture=1&distributeur=9').feeder).toEqual([9]);
    expect(parseCaptureParams('?capture=1&distributeur=18,9,9').feeder).toEqual([9, 18]);
    for (const value of ['', '24', '9,', '1,2,3,4,5', 'a', '-1', '9.5']) {
      expect(parseCaptureParams(`?capture=1&distributeur=${value}`).feeder).toBeNull();
    }
    expect(parseCaptureParams('?capture=1').feeder).toBeNull();
  });

  it('lit les feuilles de catappa : catappa=1 à 5, sinon aucune (#239)', () => {
    expect(parseCaptureParams('?capture=1&catappa=3').catappa).toBe(3);
    expect(parseCaptureParams('?capture=1&catappa=5').catappa).toBe(5);
    for (const value of ['0', '6', '12', '2.5', '-1', 'x', '']) {
      expect(parseCaptureParams(`?capture=1&catappa=${value}`).catappa).toBe(0);
    }
    expect(DEFAULT_CAPTURE_PARAMS.catappa).toBe(0);
  });

  it('lit la pièce : piece=1 seulement, sinon pièce masquée (#187)', () => {
    expect(parseCaptureParams('?capture=1&piece=1').room).toBe(true);
    for (const bad of ['', '0', 'oui', 'true', '1 ', '01', '2']) {
      expect(parseCaptureParams(`?capture=1&piece=${encodeURIComponent(bad)}`).room).toBe(false);
    }
    expect(parseCaptureParams('?capture=1').room).toBe(false);
    expect(DEFAULT_CAPTURE_PARAMS.room).toBe(false);
  });

  it('lit le rendu des granulés : points ou voxels, sinon null (#117)', () => {
    expect(parseCaptureParams('?granules=voxels').foodStyle).toBe('voxels');
    expect(parseCaptureParams('?granules=points').foodStyle).toBe('points');
    for (const bad of ['', 'Voxels', 'cubes', 'voxels ']) {
      expect(parseCaptureParams(`?granules=${encodeURIComponent(bad)}`).foodStyle).toBeNull();
    }
    expect(parseCaptureParams('?capture=1').foodStyle).toBeNull();
  });

  it('lit l’environnement : identifiant en minuscules, sinon null (#87)', () => {
    expect(parseCaptureParams('?environnement=bassin').environment).toBe('bassin');
    expect(parseCaptureParams('?environnement=recif').environment).toBe('recif');
    for (const bad of ['', 'Bassin', 'bassin2', 'bas sin', 'a'.repeat(21)]) {
      expect(parseCaptureParams(`?environnement=${encodeURIComponent(bad)}`).environment).toBe(
        null,
      );
    }
    expect(parseCaptureParams('').environment).toBe(null);
  });

  it('signale si camera= est donné et valide (sinon vue de l’environnement)', () => {
    expect(parseCaptureParams('?camera=top').cameraGiven).toBe(true);
    expect(parseCaptureParams('?camera=three-quarter').cameraGiven).toBe(true);
    expect(parseCaptureParams('?camera=diagonal').cameraGiven).toBe(false);
    expect(parseCaptureParams('').cameraGiven).toBe(false);
  });

  it.each(['pixel', 'aucun'] as const)('lit le filtre de rendu filtre=%s', (filter) => {
    expect(parseCaptureParams(`?capture=1&camera=three-quarter&filtre=${filter}`).filter).toBe(
      filter,
    );
  });

  it.each(['', 'none', 'AUCUN', 'pixel art', '1'])(
    'ignore le filtre invalide « %s » (null : choix par défaut)',
    (filter) => {
      expect(parseCaptureParams(`?filtre=${encodeURIComponent(filter)}`).filter).toBeNull();
    },
  );

  it.each(CAMERA_PRESETS)('accepte le préréglage de caméra « %s »', (preset) => {
    expect(parseCaptureParams(`?camera=${preset}`).camera).toBe(preset);
  });

  it('ignore un préréglage de caméra inconnu', () => {
    expect(parseCaptureParams('?camera=diagonal').camera).toBe(DEFAULT_CAPTURE_PARAMS.camera);
  });

  it.each(['-1', '1.5', 'abc', '4294967296', ''])('rejette la graine invalide « %s »', (seed) => {
    expect(parseCaptureParams(`?seed=${seed}`).seed).toBe(DEFAULT_CAPTURE_PARAMS.seed);
  });

  it('accepte la graine maximale sur 32 bits', () => {
    expect(parseCaptureParams('?seed=4294967295').seed).toBe(4294967295);
  });

  it.each(['-3', 'NaN', 'Infinity', 'x', ' '])('rejette le temps invalide « %s »', (time) => {
    expect(parseCaptureParams(`?time=${encodeURIComponent(time)}`).time).toBe(
      DEFAULT_CAPTURE_PARAMS.time,
    );
  });

  it('lit la vitesse de départ : vitesse=…, réel décimal non vérifié ici ; sinon null (#232)', () => {
    expect(parseCaptureParams('?vitesse=0').speed).toBe(0);
    expect(parseCaptureParams('?vitesse=0.5').speed).toBe(0.5);
    expect(parseCaptureParams('?vitesse=4').speed).toBe(4);
    // Bien formée mais hors de SIM_SPEEDS : transmise, l'application l'ignore.
    expect(parseCaptureParams('?vitesse=3').speed).toBe(3);
    for (const bad of ['', '-1', '10', '1e1', ' 1', '1 ', '0.', '.5', 'NaN', 'x', '0,5']) {
      expect(parseCaptureParams(`?vitesse=${encodeURIComponent(bad)}`).speed).toBeNull();
    }
    expect(parseCaptureParams('?seed=42').speed).toBeNull();
    expect(DEFAULT_CAPTURE_PARAMS.speed).toBeNull();
  });

  it('plafonne le temps de simulation', () => {
    expect(parseCaptureParams('?time=999999').time).toBe(MAX_CAPTURE_TIME_SECONDS);
  });

  it("n'active le mode capture que pour capture=1", () => {
    expect(parseCaptureParams('?capture=true').capture).toBe(false);
    expect(parseCaptureParams('?capture=0').capture).toBe(false);
    expect(parseCaptureParams('?capture=1').capture).toBe(true);
  });

  it.each([
    ['0', 0],
    ['12', 12],
    ['6.5', 6.5],
    ['23.99', 23.99],
    ['07', 7],
  ])('lit l’heure figée heure=%s', (raw, hour) => {
    expect(parseCaptureParams(`?capture=1&heure=${raw}`).hour).toBe(hour);
  });

  it.each(['', '24', '25', '-1', 'midi', '12h', '1e1', ' 12', '12.', '.5', 'NaN', '100'])(
    'ignore l’heure invalide « %s » (null : midi en capture)',
    (raw) => {
      expect(parseCaptureParams(`?capture=1&heure=${encodeURIComponent(raw)}`).hour).toBeNull();
    },
  );

  it('sans heure= : null', () => {
    expect(parseCaptureParams('?capture=1&camera=top').hour).toBeNull();
  });
});

describe('lune= (issue #856)', () => {
  it.each([
    ['0', 0],
    ['0.5', 0.5],
    ['0.25', 0.25],
    ['0.999', 0.999],
  ])('lit la phase de lune=%s', (raw, phase) => {
    expect(parseCaptureParams(`?capture=1&lune=${raw}`).moonPhase).toBe(phase);
  });

  it.each(['', '1', '1.5', '-0.5', 'pleine', '.5', '0.', 'NaN', '1e-1'])(
    'ignore la phase invalide « %s »',
    (raw) => {
      expect(parseCaptureParams(`?capture=1&lune=${encodeURIComponent(raw)}`).moonPhase).toBeNull();
    },
  );

  it('sans lune= : null', () => {
    expect(parseCaptureParams('?capture=1').moonPhase).toBeNull();
  });
});

describe('nourrir= (issue #67)', () => {
  it('lit des dépôts « t » (centre du bac) et « t:x:z »', () => {
    expect(parseCaptureParams('?capture=1&nourrir=10,25.5:0.2:-0.05').feedings).toEqual([
      { time: 10, x: 0, z: 0 },
      { time: 25.5, x: 0.2, z: -0.05 },
    ]);
  });

  it('ignore les entrées invalides, garde les autres', () => {
    expect(
      parseCaptureParams('?nourrir=,abc,-1,5:1,5:1:2:3,1e3,7:0.1:x,99999,3:-0.1:0.1').feedings,
    ).toEqual([{ time: 3, x: -0.1, z: 0.1 }]);
  });

  it('absent ou vide : aucun dépôt ; au plus MAX_CAPTURE_FEEDINGS', () => {
    expect(parseCaptureParams('?capture=1').feedings).toEqual([]);
    expect(parseCaptureParams('?nourrir=').feedings).toEqual([]);
    const many = Array.from({ length: MAX_CAPTURE_FEEDINGS + 5 }, (_, i) => String(i)).join(',');
    expect(parseCaptureParams(`?nourrir=${many}`).feedings).toHaveLength(MAX_CAPTURE_FEEDINGS);
  });
});

describe('population= (issue #69)', () => {
  it('lit les effectifs dans l’ordre de l’URL', () => {
    expect(
      parseCaptureParams('?capture=1&population=neon:12,guppy:2,corydora:0').population,
    ).toEqual([
      { species: 'neon', count: 12 },
      { species: 'guppy', count: 2 },
      { species: 'corydora', count: 0 },
    ]);
  });

  it('ignore les entrées mal formées (espèce inconnue gardée : l’application la refuse)', () => {
    expect(
      parseCaptureParams(
        '?population=,neon,neon:,neon:-1,neon:1.5,neon:1e2,Neon:3,neon:3:4,guppy:1234567,:4,koi:3,guppy:07',
      ).population,
    ).toEqual([
      { species: 'koi', count: 3 },
      { species: 'guppy', count: 7 },
    ]);
  });

  it('grands effectifs (jusqu’à 6 chiffres) lus tels quels : l’application les borne (#95)', () => {
    expect(parseCaptureParams('?population=neon:9999,guppy:1000,koi:999999').population).toEqual([
      { species: 'neon', count: 9999 },
      { species: 'guppy', count: 1000 },
      { species: 'koi', count: 999999 },
    ]);
  });

  it('absent ou vide : aucun effectif', () => {
    expect(parseCaptureParams('?capture=1').population).toEqual([]);
    expect(parseCaptureParams('?population=').population).toEqual([]);
  });

  it(`au plus ${MAX_CAPTURE_POPULATION_ENTRIES} entrées`, () => {
    const many = Array.from({ length: 30 }, () => 'neon:1').join(',');
    expect(parseCaptureParams(`?population=${many}`).population).toHaveLength(
      MAX_CAPTURE_POPULATION_ENTRIES,
    );
  });
});

describe('hasWorldParams', () => {
  it.each([
    ['', false],
    ['?camera=top&filtre=aucun&heure=12', false],
    ['?seed=7', true],
    ['?environnement=bassin', true],
    ['?population=neon:3', true],
    ['?seed=abc', true],
  ])('%s → %s', (search, expected) => {
    expect(hasWorldParams(search)).toBe(expected);
  });
});
