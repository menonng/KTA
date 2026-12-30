// Korean place and street names in Latin letters, by the Revised Romanization as street signs
// use it (국어의 로마자 표기법; 도로명 주소 안내시설 규칙): 을지로 → Eulji-ro, 세종대로 → Sejong-daero,
// 당산로27길 → Dangsan-ro 27-gil. The part before -ro/-gil does not blend with it.

const INI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const VOW = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
// final consonants at the end, and carried over to a vowel
const FIN = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const CARRY = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'ps', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];

export function roman(s: string): string {
  let out = '';
  const c = [...s];
  let ini = ''; // what the previous final made of this initial
  let set = false;
  for (let i = 0; i < c.length; i++) {
    const k = c[i].charCodeAt(0) - 0xac00;
    if (k < 0 || k > 11171) {
      out += c[i];
      set = false;
      continue;
    }
    const a = Math.floor(k / 588), v = Math.floor((k % 588) / 28), f = k % 28;
    out += (set ? ini : INI[a]) + VOW[v];
    set = false;
    if (!f) continue;
    const n = i + 1 < c.length ? c[i + 1].charCodeAt(0) - 0xac00 : -1;
    if (n < 0 || n > 11171) {
      out += FIN[f];
      continue;
    }
    const b = Math.floor(n / 588);
    let e = FIN[f];
    let g = INI[b];
    if (b === 11) {
      e = CARRY[f];
      g = '';
    } else if (b === 2 || b === 6) {
      if (e === 'k') e = 'ng';
      else if (e === 't') e = 'n';
      else if (e === 'p') e = 'm';
      else if (e === 'l' && b === 2) g = 'l';
    } else if (b === 5) {
      if (e === 'n' || e === 'l') e = g = 'l';
      else {
        g = 'n';
        if (e === 'k') e = 'ng';
        else if (e === 't') e = 'n';
        else if (e === 'p') e = 'm';
      }
    }
    out += e;
    ini = g;
    set = true;
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function romanStreet(s: string): string {
  const m = /^(.+?)(대로|로|길)(?:(\d+)([가-힣]*)길)?$/.exec(s);
  if (!m) return cap(roman(s));
  const tail = m[2] === '대로' ? '-daero' : m[2] === '로' ? '-ro' : '-gil';
  return cap(roman(m[1])) + tail + (m[3] ? ` ${m[3]}${m[4] ? roman(m[4]) + '-' : '-'}gil` : '');
}
