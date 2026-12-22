// The side activities in one place (play/acts.ts imports this some seconds after the start): the
// taxi shift (taxijob.ts), the night races (races.ts) and the repair and paint shop (bodyshop.ts).
// Each costs a comparison or two a frame while it is not running.
import type { Walker } from '../render/humans';
import type { PhoneApp } from '../phone/phone';
import { recordsApp } from '../phone/records';
import { BodyShop, type ShopDeps } from './bodyshop';
import { Bubbles } from './jobkit';
import { records } from './jobrecords';
import { Races, type RaceDeps } from './races';
import { TaxiJob, type TaxiJobDeps } from './taxijob';

export type SideDeps = Omit<TaxiJobDeps, 'bubbles'> & RaceDeps & ShopDeps & {
  /** Badges for the maps: the race starts and the shops (hud.ts badgeOf). */
  pins: (list: { x: number; z: number; k: string; name: string }[]) => void;
  /** The records page goes on the phone. */
  app: (a: PhoneApp) => void;
};

export class SideJobs {
  readonly bubbles = new Bubbles();
  readonly taxi: TaxiJob;
  readonly races: Races;
  readonly shop: BodyShop;
  readonly records = records;

  private at: [number, number] = [0, 0];

  constructor(private d: SideDeps) {
    this.taxi = new TaxiJob({ ...d, bubbles: this.bubbles });
    const pins = { race: [] as { x: number; z: number; k: string; name: string }[], shop: [] as { x: number; z: number; k: string; name: string }[] };
    const placed = () => d.pins([...pins.race, ...pins.shop]);
    this.races = new Races(d, (list) => {
      pins.race = list.map((q) => ({ ...q, k: 'race', name: `야행 · ${q.name}` }));
      placed();
    });
    this.shop = new BodyShop(d, (list) => {
      pins.shop = list.map((q) => ({ x: q.x, z: q.z, k: 'bodyshop', name: '새얼굴공업사' }));
      placed();
    });
    d.app(
      recordsApp({
        courses: () => this.races.courses.map((l) => ({ id: l.c.id, name: l.c.name, m: l.c.m, x: l.x[0], z: l.z[0] })),
        shops: () => this.shop.sites,
        at: () => ({ x: this.at[0], z: this.at[1] }),
        go: (p, name) => {
          if (this.taxi.aboard || this.races.racing) return d.toast('지금 일을 마친 뒤에 찾아가세요', 1800);
          d.waypoint(p);
          d.toast(`${name} · 길 안내를 시작합니다`, 2200);
        },
      }),
    );
  }

  key(code: string): boolean {
    if (this.d.play.state !== 'play') return false;
    // (in a race its keys only: R must not open a taxi shift, G gives up)
    if (this.races.racing) return this.races.key(code);
    return this.shop.key(code) || (!this.taxi.on && this.races.key(code)) || this.taxi.key(code);
  }

  update(dt: number, pv: ArrayLike<number>) {
    this.at[0] = pv[0];
    this.at[1] = pv[2];
    this.taxi.update(dt, pv);
    this.races.quiet = this.taxi.on;
    this.races.update(dt, pv);
    this.shop.update(dt, pv, this.races.racing || !!this.taxi.aboard);
    this.bubbles.update(dt, this.d.camera);
  }

  walkers(): Walker[] {
    return this.taxi.fares.length ? this.taxi.walkers() : [];
  }
}
