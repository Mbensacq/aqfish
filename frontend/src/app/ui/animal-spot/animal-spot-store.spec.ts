import { AnimalSpotStore, SPOT_LINGER_MS, type AnimalSpot } from './animal-spot-store';

const spotOf = (id: number, clientX = 10, clientY = 20): AnimalSpot => ({
  id,
  species: 'neon',
  clientX,
  clientY,
});

describe('AnimalSpotStore (#919)', () => {
  let store: AnimalSpotStore;

  beforeEach(() => {
    vi.useFakeTimers();
    store = new AnimalSpotStore();
  });

  afterEach(() => vi.useRealTimers());

  it('montre l’animal ; le même animal garde la place de son cartel, un autre la prend', () => {
    store.show(spotOf(1, 10, 20));
    store.show(spotOf(1, 50, 60));
    expect(store.spot()).toEqual(spotOf(1, 10, 20));
    store.show(spotOf(2, 50, 60));
    expect(store.spot()).toEqual(spotOf(2, 50, 60));
  });

  it('pointeur parti : le cartel reste SPOT_LINGER_MS, puis s’efface', () => {
    store.show(spotOf(1));
    store.leave();
    vi.advanceTimersByTime(SPOT_LINGER_MS - 1);
    expect(store.spot()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(store.spot()).toBeNull();
  });

  it('pointeur revenu sur un animal avant l’effacement : le cartel reste', () => {
    store.show(spotOf(1));
    store.leave();
    vi.advanceTimersByTime(SPOT_LINGER_MS - 1);
    store.show(spotOf(1));
    vi.advanceTimersByTime(SPOT_LINGER_MS);
    expect(store.spot()?.id).toBe(1);
  });

  it('pointeur sur le cartel : il ne s’efface pas ; sorti, l’effacement reprend', () => {
    store.show(spotOf(1));
    store.leave();
    store.hold(true);
    vi.advanceTimersByTime(SPOT_LINGER_MS * 3);
    store.leave();
    vi.advanceTimersByTime(SPOT_LINGER_MS * 3);
    expect(store.spot()?.id).toBe(1);
    store.hold(false);
    vi.advanceTimersByTime(SPOT_LINGER_MS);
    expect(store.spot()).toBeNull();
  });

  it('effacement immédiat ; sans cartel, quitter ne prévoit rien', () => {
    store.leave();
    expect(vi.getTimerCount()).toBe(0);
    store.show(spotOf(1));
    store.leave();
    store.clear();
    expect(store.spot()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
