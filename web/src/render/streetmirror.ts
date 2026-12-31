// What a vehicle's paint and glass reflect in a street. The sky's map alone shines from below as
// bright as from above, which washed every flank out: here the road darkens what is reflected
// downward, house fronts of uneven height stand along the horizon, and by night their shops and
// signs run along the panels as warm and cold streaks. In the material's own program (a few lines
// after the environment is read, no texture).

/** Put it into a standard or physical material's fragment shader; `night`: the name of its night uniform (0..1). */
export const streetMirror = (fs: string, night: string) =>
  fs.replace(
    '#include <lights_fragment_maps>',
    `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
{
  vec3 kR = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
  float kAz = atan(kR.z, kR.x);
  float kTop = 0.24 + 0.1 * sin(kAz * 5.0) + 0.07 * sin(kAz * 11.0 + 1.0);
  float kUp = smoothstep(-0.06, 0.03, kR.y), kSky = smoothstep(kTop - 0.05, kTop + 0.05, kR.y);
  vec3 kM = mix(vec3(0.2, 0.205, 0.215), mix(vec3(0.42, 0.4, 0.38), vec3(1.0), kSky), kUp);
  float kRow = smoothstep(-0.03, 0.02, kR.y) * (1.0 - smoothstep(0.07, 0.17, kR.y));
  float kLamp = max(0.0, sin(kAz * 9.0) * 0.6 + sin(kAz * 23.0 + 2.0) * 0.5);
  vec3 kShops = mix(vec3(1.0, 0.72, 0.42), vec3(0.6, 0.78, 1.0), 0.5 + 0.5 * sin(kAz * 7.0 + 0.6)) * kRow * kLamp * ${night} * 0.55;
  radiance = radiance * kM + kShops;
  #ifdef USE_CLEARCOAT
  clearcoatRadiance = clearcoatRadiance * kM + kShops;
  #endif
}
#endif`,
  );
