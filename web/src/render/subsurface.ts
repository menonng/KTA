// Light that goes into a thing and comes out elsewhere (quality field `sss`, 높음·최상): skin and leaves.
//
//  - Skin: the light's edge on a face is soft and reddish, because red light travels a few millimetres
//    under the skin and blue hardly any. Per channel, the shading leans from the pores' normal to the
//    smooth one and wraps a little past the edge (after the pre-integrated skin of Penner 2011); thin
//    parts (ears, the wings of the nose, fingers) let the sun behind them through, red.
//  - Leaves: a crown between the eye and the sun glows in the leaf's own colour, yellower than from the
//    front, instead of turning into a grey cut-out.
//
// Both are a second look at each light in the shader the material already has: no pass, no texture, no
// program more. `s`: the shader of an onBeforeCompile; the fragment shader sets kSkinK (or kLeafK), the
// share of the pixel that is skin (leaf), before the lights.
import * as THREE from 'three';
import { Q } from '../settings';

export const SSS_ON = Q.sss && Q.shader >= 2;
/** Debug and pictures: the strength of both, 0..1. */
export const SSS_U = { uKtaSss: { value: 1 } };
const PARS = '#include <lights_physical_pars_fragment>', BEGIN = '#include <lights_fragment_begin>';

const SKIN = /* glsl */ `
uniform float uKtaSss;
float kSkinK = 0.0;
vec3 kSkinN = vec3(0.0, 0.0, 1.0);
void kSkinDirect( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	if ( kSkinK > 0.01 ) {
		float sharp = dot( geometryNormal, directLight.direction ), smooth_ = dot( kSkinN, directLight.direction );
		const vec3 wrap = vec3( 0.2, 0.1, 0.07 );
		vec3 nl = mix( vec3( sharp ), vec3( smooth_ ), vec3( 0.55, 0.38, 0.26 ) );
		vec3 soft = max( nl + wrap, 0.0 ) / ( ( 1.0 + wrap ) * ( 1.0 + wrap ) );
		// (the wrapped light is spread over more of the face: brought back to the same at the brightest point)
		soft *= mix( vec3( 1.0 ), 1.0 + wrap, 0.7 );
		vec3 skin = material.diffuseContribution * RECIPROCAL_PI * directLight.color * kSkinK;
		reflectedLight.directDiffuse += skin * ( soft - saturate( sharp ) );
		// through thin parts, seen against the light: the grazing rim of the smooth surface
		float thin = pow( 1.0 - abs( dot( kSkinN, geometryViewDir ) ), 3.0 );
		float against = pow( saturate( - dot( directLight.direction, geometryViewDir ) ), 3.0 );
		reflectedLight.directDiffuse += skin * vec3( 1.0, 0.38, 0.22 ) * thin * against * 0.8;
	}
}
#undef RE_Direct
#define RE_Direct kSkinDirect
`;

const LEAF = /* glsl */ `
uniform float uKtaSss;
float kLeafK = 0.0;
void kLeafDirect( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	if ( kLeafK > 0.01 ) {
		// the side away from the light passes on about a third of it, most of that towards the light's far side
		float back = saturate( - dot( geometryNormal, directLight.direction ) );
		float ahead = saturate( - dot( directLight.direction, geometryViewDir ) );
		vec3 c = material.diffuseContribution;
		c *= mix( vec3( 1.0 ), vec3( 1.25, 1.12, 0.45 ), 0.7 );
		reflectedLight.directDiffuse += c * RECIPROCAL_PI * directLight.color * kLeafK * ( back * 0.35 + pow( ahead, 4.0 ) * 0.9 )
			// (past the shadow maps no leaf shades the next, and a whole far crown would shine like a lamp)
			* mix( 1.0, 0.16, smoothstep( 50.0, 170.0, length( geometryPosition ) ) );
	}
}
#undef RE_Direct
#define RE_Direct kLeafDirect
`;

/**
 * The sun reaches a little way round a head: its shadow starts SINK metres in, or the head's own shadow
 * map would cut the soft edge off again. (And the sun's lookup must run on the side turned away too.)
 */
const SINK = 0.02, SPAN = 319;
function lightsFor(share: string) {
  const c = THREE.ShaderChunk.lights_fragment_begin;
  return c
    .replace('( directLight.visible && receiveShadow && max( dot( geometryNormal, directLight.direction ), dot( geometryClearcoatNormal, directLight.direction ) ) > 0.0 )', '( directLight.visible && receiveShadow )')
    .replace('vDirectionalShadowCoord[ i ]', `( vDirectionalShadowCoord[ i ] - vec4( 0.0, 0.0, ${(SINK / SPAN).toFixed(8)} * ${share}, 0.0 ) )`);
}

type Shader = { fragmentShader: string; uniforms: Record<string, THREE.IUniform> };
/** Skin: `where` GLSL that sets kSkinK (0..1), after the colour is final. */
export function skinLight(s: Shader, where: string) {
  if (!SSS_ON) return;
  Object.assign(s.uniforms, SSS_U);
  s.fragmentShader = s.fragmentShader
    .replace(PARS, `${PARS}\n${SKIN}`)
    .replace(BEGIN, `kSkinN = nonPerturbedNormal;\n${where}\nkSkinK *= uKtaSss;\n${lightsFor('kSkinK')}`);
}

/** Leaves on cards: `where` sets kLeafK. */
export function leafLight(s: Shader, where: string) {
  if (!SSS_ON) return;
  Object.assign(s.uniforms, SSS_U);
  s.fragmentShader = s.fragmentShader
    .replace(PARS, `${PARS}\n${LEAF}`)
    .replace(BEGIN, `${where}\nkLeafK *= uKtaSss;\n${lightsFor('0.0')}`);
}
