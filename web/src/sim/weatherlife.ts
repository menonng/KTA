// What the weather does to the city's life (2026-12-11): the grip of the roads, how fast traffic
// dares drive, how many people are out and how many carry umbrellas, what the crowd dresses for,
// and the weather's sounds and the HUD's sky icon. The calendar and the air themselves are
// sim/climate.ts; this reads them once a frame and hands the results on, so main.ts needs one
// call (`WeatherLife.update`) and a few reads.
//
// Every number in the tables below is an estimate (no measured source was used): road grip
// on wet asphalt, snow and black ice is in the range driving manuals give (wet about 0.7-0.8 of
// dry, packed snow 0.3-0.5, ice 0.1-0.3), kept on the mild side so the game stays drivable;
// how much the street empties in rain, snow, heat and cold, and how many open umbrellas at each
// rain rate, are guesses tuned by eye.
import { feelsLike, normal, type Air, type Climate, type Ground } from './climate';
import type { Audio } from '../audio/audio';
import type { WeatherAudio } from '../audio/weather';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * Road grip against dry asphalt (1), and how traffic answers. One table, like play/ragdoll.ts
 * `RAG`: change a number here and the player's car (play.ts `drive`), the police and the traffic
 * all follow. Estimates (see the head of this file).
 */
export const TRACTION = {
  /** Wet surface (ground.wet 1). */
  wet: 0.8,
  /** Standing water at speed (aquaplaning from `aquaFrom` to `aquaFull` km/h). */
  puddle: 0.68,
  aquaFrom: 45,
  aquaFull: 95,
  /** Snow on the carriageway: grip at `snowFull` cm and more (from a dusting at 0.1 cm). */
  snow: 0.5,
  snowFull: 2,
  /** Black ice (ground.ice 1). */
  ice: 0.3,
  /** Traffic: lowest free-flow speed factor in snow, in a downpour, in thick fog. */
  trafficSnow: 0.7,
  trafficRain: 0.85,
  trafficFog: 0.8,
  trafficIce: 0.65,
  /** Traffic never brakes softer than this share of its dry deceleration (it would run into things). */
  trafficBrakeMin: 0.5,
};

/** Grip of the road (0.3..1) under ground `g` for a car at `kmh`. */
export function traction(g: Ground, kmh = 0): number {
  const T = TRACTION;
  let k = lerp(1, T.wet, clamp01(g.wet));
  const aqua = sstep(T.aquaFrom, T.aquaFull, kmh);
  k = Math.min(k, lerp(1, lerp(T.wet, T.puddle, aqua), clamp01(g.puddle)));
  k = Math.min(k, lerp(1, T.snow, sstep(0.1, T.snowFull, g.roadSnow)));
  k = Math.min(k, lerp(1, T.ice, clamp01(g.ice)));
  return k;
}

/** Traffic's free-flow speed factor in this weather (snow, ice, heavy rain, fog). */
export function trafficSpeed(a: Air, g: Ground): number {
  const T = TRACTION;
  const liquid = a.rate * (1 - a.snowShare);
  let k = 1;
  k = Math.min(k, lerp(1, T.trafficRain, sstep(6, 25, liquid)));
  k = Math.min(k, lerp(1, T.trafficSnow, sstep(0.2, 3, g.roadSnow)));
  k = Math.min(k, lerp(1, T.trafficIce, clamp01(g.ice)));
  k = Math.min(k, lerp(1, T.trafficFog, sstep(0.45, 0.95, a.fog)));
  return k;
}

/**
 * Share of the usual street crowd out in this weather (0.45..1): rain and snow keep people in,
 * as do the heat of a 33 °C afternoon (폭염), a hard frost and yellow dust. Estimates.
 */
export function crowdFactor(a: Air): number {
  const liquid = a.rate * (1 - a.snowShare), snow = a.rate * a.snowShare;
  let k = 1;
  k *= 1 - 0.42 * sstep(0.5, 14, liquid);
  k *= 1 - 0.3 * sstep(0.4, 4, snow);
  k *= 1 - 0.12 * a.storm;
  const day = a.hour >= 10 && a.hour < 18 ? 1 : 0.4;
  k *= 1 - 0.22 * sstep(31, 36, a.temp) * day;
  k *= 1 - 0.18 * sstep(-4, -13, feelsLike(a));
  k *= 1 - 0.12 * clamp01(a.yellow);
  return Math.max(0.45, k);
}

/**
 * Share of adults with an umbrella open (0..0.93): a few in a drizzle, most in steady rain, nearly
 * everyone in a downpour; fewer in snow (many go without in light snow) and in a gale.
 */
export function umbrellaShare(a: Air): number {
  if (a.rate <= 0) return 0;
  let p = 0.12 + 0.81 * sstep(0.08, 3.5, a.rate);
  p *= lerp(1, 0.5, a.snowShare) + 0.25 * a.snowShare * sstep(1, 4, a.rate);
  p *= 1 - 0.25 * sstep(9, 15, a.wind);
  return Math.min(0.93, p);
}

/** The crowd's two wardrobes (render/garment/crowd.ts): one for the cold half of the year, one for the warm. */
export type WearSet = 'cold' | 'warm';
/** What the crowd dresses for: the wardrobe of the season and the temperature they feel (°C, smoothed). */
export interface Dress {
  set: WearSet;
  temp: number;
}

/** Mean of the day's normal high and low (°C) on a day of the year. */
export const normalMean = (doy: number) => (normal('hi', doy) + normal('lo', doy)) / 2;

/**
 * What people dress for. The wardrobe (cold / warm) follows the season by the normals (warm from a
 * normal daily mean of 13.5 °C up, cold from 11.5 down: about mid-April and early November in
 * Seoul), so it changes twice a year and the clothes meshes are rebuilt only then. The temperature
 * is felt now and the day's afternoon, eased over a few game hours (people dress in the morning
 * for the day, and do not change at every gust).
 */
export class DressClimate implements Dress {
  set: WearSet = 'cold';
  temp = 10;
  private doy = -999;
  private dayHigh = 10;
  private highAt = -1;
  update(c: Climate, dtHours: number) {
    const doy = c.doy;
    // A jump in the calendar (a load, F8, the console) is not the season turning: dress at once.
    const gap = Math.abs(((((doy - this.doy) % 365) + 365 + 182) % 365) - 182);
    const jump = this.doy < 0 || gap > 3 * Math.max(1, c.pace);
    const m = normalMean(doy);
    if (jump) this.set = m >= 12.5 ? 'warm' : 'cold';
    else if (m >= 13.5) this.set = 'warm';
    else if (m <= 11.5) this.set = 'cold';
    // The afternoon's feel, asked once a game hour.
    const hourT = Math.floor(c.t * 24);
    if (hourT !== this.highAt || jump) {
      this.highAt = hourT;
      this.dayHigh = feelsLike(c.sample(Math.floor(c.t) + 14.5 / 24));
    }
    const want = 0.55 * feelsLike(c.air) + 0.45 * this.dayHigh;
    if (jump || !Number.isFinite(this.temp)) this.temp = want;
    else this.temp += (want - this.temp) * (1 - Math.exp(-Math.max(0, dtHours) / 3));
    this.doy = doy;
  }
}

/** Kinds of sky the HUD and the weather app draw (hud/skyicon.ts). */
export type Sky = 'sun' | 'moon' | 'fewDay' | 'fewNight' | 'cloud' | 'rain' | 'shower' | 'storm' | 'sleet' | 'snow' | 'fog' | 'dust';

/** The icon for this air (night: the sun is down). */
export function skyOf(a: Air, night: boolean): Sky {
  if (a.falling === 'snow') return 'snow';
  if (a.falling === 'sleet') return 'sleet';
  if (a.falling === 'rain') return a.storm > 0.3 ? 'storm' : a.showery > 0.8 && a.cloud < 0.97 ? 'shower' : 'rain';
  if (a.fog > 0.45) return 'fog';
  if (a.yellow > 0.5) return 'dust';
  if (a.cloud < 0.2) return night ? 'moon' : 'sun';
  if (a.cloud < 0.62) return night ? 'fewNight' : 'fewDay';
  return 'cloud';
}

/** What `WeatherLife` drives (structural, so nothing here imports the renderers). */
export interface WeatherLifeDeps {
  climate: Climate;
  play: { traction: number; car: { v: number } | null };
  traffic: { speedK: number; brakeK: number };
  /** Bulky winter bodies swapped for others as it warms (render/humans.ts `seasonSwap`). */
  people?: { seasonSwap?(temp: number): void };
  /** The game's sound: the weather's own voices (audio/weather.ts) load once it has started. */
  audio?: Audio;
  /** The HUD's sky icon. */
  sky?(s: Sky): void;
}

/** Where the player hears the weather from this frame. */
export interface WeatherHere {
  air: Air;
  ground: Ground;
  flashes: readonly { dist: number; age: number }[];
  /** Day of the year and clock hour. */
  doy: number;
  hour: number;
  /** 0 out in the open .. 1 shut in (a station, a building, the subway); `car` in a car (or a bus) with the windows up. */
  cover: number;
  car: boolean;
  /** On foot, the protagonist's speed (m/s), for snow crunching under his steps. */
  walk: number;
}

export class WeatherLife {
  /** Share of the usual crowd out (multiplies streetActivity), umbrellas open, the dress. */
  crowdK = 1;
  umbrella = 0;
  readonly dress = new DressClimate();
  /** This frame's road grip (also play.traction). */
  grip = 1;
  private swapT = 0;
  private skyNow: Sky | null = null;
  private lastHours = NaN;
  /** The weather's sounds, loaded after the sound has started (a small module, nothing fetched but it). */
  sound: WeatherAudio | null = null;
  private soundAsked = false;

  constructor(private d: WeatherLifeDeps) {}

  /**
   * Every frame. `hours`: the clock; `here`: whether the player is under cover, in a car, walking.
   */
  update(dt: number, hours: number, here: { cover: number; car: boolean; walk: number; night: boolean }) {
    const c = this.d.climate, a = c.air, g = c.ground;
    const dh = Number.isFinite(this.lastHours) ? (((hours - this.lastHours) % 24) + 24) % 24 : 0;
    this.lastHours = hours;
    this.dress.update(c, dh < 2 ? dh : 0);
    const car = this.d.play.car;
    this.grip = traction(g, car ? Math.abs(car.v) * 3.6 : 0);
    this.d.play.traction = this.grip;
    this.d.traffic.speedK = trafficSpeed(a, g);
    this.d.traffic.brakeK = Math.max(TRACTION.trafficBrakeMin, traction(g, 40));
    this.crowdK = crowdFactor(a);
    this.umbrella = umbrellaShare(a);
    this.swapT -= dt;
    if (this.swapT <= 0) {
      this.swapT = 1;
      this.d.people?.seasonSwap?.(this.dress.temp);
    }
    const sky = skyOf(a, here.night);
    if (sky !== this.skyNow) {
      this.skyNow = sky;
      this.d.sky?.(sky);
    }
    const au = this.d.audio;
    if (au?.ctx && !this.soundAsked) {
      this.soundAsked = true;
      void import('../audio/weather').then((m) => (this.sound = new m.WeatherAudio(au))).catch((e) => console.warn('[weather sound]', e));
    }
    this.sound?.update(dt, { air: a, ground: g, flashes: c.flashes, doy: c.doyAt(c.t), hour: hours, cover: here.cover, car: here.car, walk: here.walk });
  }

  /** Debug (`__kta.seasonLife`). */
  state() {
    return { grip: this.grip, crowdK: this.crowdK, umbrella: this.umbrella, dress: { set: this.dress.set, temp: this.dress.temp }, sky: this.skyNow, sound: this.sound?.stats() ?? null };
  }
}
