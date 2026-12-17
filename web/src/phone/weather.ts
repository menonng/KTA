// 하늘기별 (docs/brand-bible.md): the phone's weather app. Only its icon is here; the screen
// (phone/weatherApp.ts) is loaded the first time the app is opened.
import type { PhoneApp } from './phone';
import type { Climate } from '../sim/climate';

export interface WeatherAppDeps {
  climate: Climate;
  /** The sun is down (moon icons). */
  night(): boolean;
  /** Game weekday 0 (Sunday) .. 6, for the daily list; the game's own count when absent. */
  weekday?(): number;
  /** Where the player is (district and neighbourhood), for the header. */
  place?(): string;
}

const ICON =
  '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.6" fill="#f6cf74"/><g stroke="#f6cf74" stroke-width="1.5" stroke-linecap="round"><line x1="9" y1="2.2" x2="9" y2="3.6"/><line x1="2.2" y1="9" x2="3.6" y2="9"/><line x1="4.2" y1="4.2" x2="5.2" y2="5.2"/><line x1="13.8" y1="4.2" x2="12.8" y2="5.2"/></g><path d="M8 20h10a3.6 3.6 0 0 0 .5-7.15A5 5 0 0 0 9 11.6 4.2 4.2 0 0 0 8 20z" fill="#fff"/></svg>';

export function weatherApp(d: WeatherAppDeps): PhoneApp {
  let screen: { close(): void } | null = null;
  let token = 0;
  return {
    id: 'sky',
    name: '하늘기별',
    icon: ICON,
    color: 'linear-gradient(160deg, #4f8fd4, #23508f)',
    open(el) {
      const my = ++token;
      el.innerHTML = '<div class="hk-wait">하늘기별</div>';
      void import('./weatherApp').then((m) => {
        if (my === token) screen = m.openWeather(el, d);
      });
    },
    close() {
      token++;
      screen?.close();
      screen = null;
    },
  };
}
