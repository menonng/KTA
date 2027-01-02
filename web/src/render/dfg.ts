// One texture fewer in every lit program. three reads the share of the sky a surface mirrors (by roughness and the angle of view)
// from a table in a texture, `dfgLUT`; here it is worked out by the fit three itself used until it had the table (Karis 2014).
// Why: a fragment stage takes 16 textures under Direct3D, the ground's program held 17 and did not link on a real card
// (docs/notes/graphics.md, 2027-01-02); Mesa's linker drops an unused one, so nothing here showed it.
// Imported before any material is made.
import * as THREE from 'three';

const FIT = /* glsl */ `
vec2 ktaDFG( float roughness, float dotNV ) {
	const vec4 c0 = vec4( - 1.0, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1.0, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	return vec2( - 1.04, 1.04 ) * a004 + r.zw;
}
`;
const C = THREE.ShaderChunk as Record<string, string>;
const swap = (chunk: string, from: string, to: string) => {
  if (!C[chunk].includes(from)) throw new Error(`render/dfg.ts: three's ${chunk} no longer has "${from}"`);
  C[chunk] = C[chunk].replace(from, to);
};
swap('lights_physical_pars_fragment', 'uniform sampler2D dfgLUT;', FIT);
swap('lights_physical_pars_fragment', 'texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg', 'ktaDFG( roughness, dotNV )');
swap('lights_fragment_begin', 'texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg', 'ktaDFG( material.roughness, dotNVms )');
for (const k of Object.keys(C)) if (C[k].includes('dfgLUT')) throw new Error(`render/dfg.ts: dfgLUT is still read in three's ${k}`);
