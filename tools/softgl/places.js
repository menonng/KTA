// TC=4,-2 run.sh ev <dist> "$(cat tools/softgl/places.js)": builds every place made after photographs and
// lists what fails and the materials no table has (they show as plain concrete).
K.teleport(4534, -1900);
for (let i = 0; i < 60 && !K.photoPlaces?.(); i++) await run(20);
const P = K.photoPlaces?.(), bad = [];
if (!P) return 'no places here';
for (const p of P.list) {
  try {
    for (const _ of P.make(p));
  } catch (e) {
    bad.push([p.id, String(e).slice(0, 140)]);
  }
}
return { places: P.list.length, bad, missing: [...P.mats.missing] };
