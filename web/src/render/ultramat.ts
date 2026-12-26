// Top-tier (최상) changes to the shared material chunks of three.js, made once before any shader
// is compiled. Only the chunk text changes (one text for every material), so no program
// variant is added on any tier, and the lower tiers keep the stock chunks.
//
//  - Contact-hardening soft sun shadows (PCSS, Fernando 2005). The shadow map is switched to raw
//    depth (BasicShadowMap) so the filter can read the occluders' depth: a blocker search finds
//    how far above the receiver the caster is, and the filter widens with that distance at the
//    sun's real angular size. Feet, pole bases and kerb edges stay sharp; the far end of a
//    building's shadow goes soft, as outdoors.
//  - Hashed alpha test for cut-outs (leaves, hair, cards) under TAA: the single-sampled scene
//    has no alpha-to-coverage, so each pixel keeps the cut-out with the probability the coverage
//    mask would have given it, and TAA averages the frames into the same soft edge.
//
// Both rotate their noise per frame through one shared uniform object (plain {x, y}: three's
// uniform cloning keeps such objects by reference), advanced by the post chain.

import * as THREE from 'three';
import { Q } from '../settings';
import { FAR_ON, FAR_SPAN, farMatrix } from './farshadow';

/** Per-frame noise phase; x is advanced by the post chain each frame. */
export const frameNoise = { x: 0, y: 0 };

const LIT = ['standard', 'physical', 'lambert', 'phong', 'toon', 'basic', 'matcap'] as const;

/**
 * Every tier: the sun's shadow map is looked up only where it can matter, for the same picture.
 * A surface turned away from the sun takes none of its light, shadowed or not; and past the map's
 * edge the lookup sat in an `if` the card could not skip, because a lookup that picks its own mip
 * level needs its neighbours' coordinates (the map has one level: named here).
 */
export function installShadowLookups() {
  const pars = THREE.ShaderChunk.shadowmap_pars_fragment;
  const at = pars.indexOf('float getShadow( sampler2DShadow'), end = pars.indexOf('return mix(', at);
  if (at >= 0 && end >= 0) {
    const f = pars.slice(at, end).replace(/texture\( shadowMap, (vec3\( .*?, shadowCoord\.z \)) \)/g, 'textureLod( shadowMap, $1, 0.0 )');
    THREE.ShaderChunk.shadowmap_pars_fragment = pars.slice(0, at) + f + pars.slice(end);
  }
  // (the soft lookup takes screen derivatives, which must not sit in a branch: it tests the side itself)
  if (Q.pcss && Q.shadow > 0) return;
  const lit = '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(
    lit,
    '( directLight.visible && receiveShadow && max( dot( geometryNormal, directLight.direction ), dot( geometryClearcoatNormal, directLight.direction ) ) > 0.0 ) ? getShadow( directionalShadowMap[ i ]',
  );
}

/** Routes the sun's lookup (not the lamps' or the searchlight's) through both halves of its map. */
function sunThroughHalves() {
  for (const k of [...LIT, 'shadow'] as const) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).uKtaFar = { value: farMatrix };
  const call = 'getShadow( directionalShadowMap[ i ]', end = 'vDirectionalShadowCoord[ i ] )';
  for (const [name, nl] of [['lights_fragment_begin', 'max( dot( geometryNormal, directLight.direction ), dot( geometryClearcoatNormal, directLight.direction ) )'], ['shadowmask_pars_fragment', '1.0']] as const) {
    const c = THREE.ShaderChunk[name];
    if (!c.includes(call) || !c.includes(end)) throw new Error(`three changed: ${name}`);
    THREE.ShaderChunk[name] = c.replace(call, 'ktaSunShadow( directionalShadowMap[ i ]').replace(end, `vDirectionalShadowCoord[ i ], ${nl} )`);
  }
}

/**
 * 높음: the plain filtered lookup over both halves (render/farshadow.ts). Five taps of four in the near
 * half as before; past it five over 1.5 texels of the far one, and a mix of the two in the band between.
 */
function farPlain() {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  const at = chunk.indexOf('float getShadow( sampler2DShadow');
  if (at < 0) return false;
  const tap = (i: number, uv: string, z: string) => `textureLod( shadowMap, vec3( ktaHalf( ${uv} + vogelDiskSample( ${i}, 5, phi ) * r, side, tx ), ${z} ), 0.0 )`;
  const five = (uv: string, z: string) => [0, 1, 2, 3, 4].map((i) => tap(i, uv, z)).join(' + ');
  const fn = /* glsl */ `
		uniform mat4 uKtaFar;
		vec2 ktaHalf( vec2 q, float side, float tx ) { return vec2( ( clamp( q.x, tx, 1.0 - tx ) + side ) * 0.5, q.y ); }
		float ktaSunShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float nl ) {
			vec3 c = shadowCoord.xyz / shadowCoord.w;
			vec3 f = ( uKtaFar * vec4( c, 1.0 ) ).xyz;
			c.z += shadowBias;
			vec2 e = abs( c.xy - 0.5 ) * 2.0;
			float away = c.z > 1.0 ? 1.0 : smoothstep( 0.86, 0.98, max( e.x, e.y ) );
			float tx = 1.0 / shadowMapSize.x, phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			float near = 1.0, far = 1.0;
			if ( away < 1.0 ) {
				float side = 0.0, r = shadowRadius * tx;
				near = ( ${five('c.xy', 'c.z')} ) * 0.2;
			}
			vec2 g = abs( f.xy - 0.5 ) * 2.0;
			if ( away > 0.0 && g.x < 1.0 && g.y < 1.0 && f.z < 1.0 ) {
				float side = 1.0, r = 1.5 * tx;
				// The taps and their filter reach 2.5 texels: as much depth as the surface can slope over them.
				float slope = min( sqrt( max( 1.0 - nl * nl, 0.0 ) ) / max( nl, 0.05 ), 8.0 );
				float z = f.z - ${(Q.farShadow * 2).toFixed(1)} * tx * ( 0.5 + 2.5 * slope ) / ${FAR_SPAN.toFixed(1)};
				far = mix( ( ${five('f.xy', 'z')} ) * 0.2, 1.0, smoothstep( 0.88, 1.0, max( g.x, g.y ) ) );
			}
			return mix( 1.0, mix( near, far, away ), shadowIntensity );
		}
		`;
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, at) + fn + chunk.slice(at);
  return true;
}

export function installUltraMaterials(renderer: THREE.WebGLRenderer) {
  if (FAR_ON && !Q.pcss && farPlain()) sunThroughHalves();
  if (!Q.taa && !(Q.pcss && Q.shadow > 0)) return;
  for (const k of LIT) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).uKtaFrame = { value: frameNoise };
  // Declared once, in a chunk every material that samples it includes (common is in all of them).
  THREE.ShaderChunk.common += '\nuniform vec2 uKtaFrame;\nfloat ktaNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))) + uKtaFrame.x * 0.618034); }\n';
  if (Q.taa) hashedAlpha();
  if (Q.pcss && Q.shadow > 0) softShadows(renderer);
}

function hashedAlpha() {
  THREE.ShaderChunk.alphatest_fragment = /* glsl */ `
#ifdef USE_ALPHATEST
	#if defined( DEPTH_PACKING ) || defined( DISTANCE )
	if ( diffuseColor.a < alphaTest ) discard;
	#else
	// The coverage alpha-to-coverage would give (three's own formula), kept with that probability.
	float ktaCov = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( ktaCov < clamp( ktaNoise( gl_FragCoord.xy ), 0.004, 0.996 ) ) discard;
	diffuseColor.a = 1.0;
	#endif
#endif
`;
}

function softShadows(renderer: THREE.WebGLRenderer) {
  // Filter radius per unit of shadow depth, in shadow-map uv: depth span of the shadow camera
  // (m) over its width (m), times half the sun's apparent diameter (0.53°, widened 1.3x for the
  // haze round the disc). A twig 8 m up casts a 15-20 cm penumbra, as in photographs.
  const span = 320 - 1;
  const width = Q.shadowBox * 2;
  const scale = ((span / width) * Math.tan((0.53 * 1.3 * Math.PI) / 180)) / 2;
  // Largest filter radius: 0.4 m (a 0.8 m penumbra, the far end of a tall building's shadow).
  const search = 0.4 / width;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  // The plain-depth getShadow is the one after the VSM variant, in the chunk's #else branch
  // (found by structure: the built three.js strips the GLSL comments).
  const vsm = chunk.indexOf('SHADOWMAP_TYPE_VSM');
  const vsmFn = vsm < 0 ? -1 : chunk.indexOf('float getShadow(', vsm);
  const fnStart = vsmFn < 0 ? -1 : chunk.indexOf('float getShadow(', vsmFn + 1);
  const ret = fnStart < 0 ? -1 : chunk.indexOf('return mix( 1.0, shadow, shadowIntensity );', fnStart);
  const fnEnd = ret < 0 ? -1 : chunk.indexOf('}', ret) + 1;
  if (fnStart < 0 || fnEnd <= 0 || !chunk.slice(vsmFn, fnStart).includes('#else')) return; // three changed: keep the stock shadows
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const pcss = /* glsl */ `${FAR_ON ? '\n\t\tuniform mat4 uKtaFar;' : ''}
		vec2 ktaVogel( int i, int n, float phi ) {
			float r = sqrt( ( float( i ) + 0.5 ) / float( n ) );
			float th = float( i ) * 2.399963229728653 + phi;
			return vec2( cos( th ), sin( th ) ) * r;
		}
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			// Receiver plane depth bias: the depth of the receiver itself under each filter tap
			// (a wide filter on a sloped receiver would otherwise shadow the receiver by itself).
			vec3 sdx = dFdx( shadowCoord.xyz ), sdy = dFdy( shadowCoord.xyz );
			float det = sdx.x * sdy.y - sdx.y * sdy.x;
			vec2 dzuv = abs( det ) > 1e-14 ? vec2( sdy.y * sdx.z - sdx.y * sdy.z, sdx.x * sdy.z - sdy.x * sdx.z ) / det : vec2( 0.0 );
			dzuv *= min( 1.0, 2.0 / max( length( dzuv ), 1e-6 ) );
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			// (explicit level 0 in the loops: an implicit-derivative lookup there makes ANGLE flatten the
			// ifs round them, and every pixel then pays for both loops: tools/checks/flatcheck.mjs)
			if ( inFrustum && shadowCoord.z <= 1.0 ) {
				float phi = ktaNoise( gl_FragCoord.xy ) * 6.2831853;
				float texel = 1.0 / shadowMapSize.x;
				float searchR = ${search.toFixed(6)};
				float bSum = 0.0, bN = 0.0;
				for ( int i = 0; i < 12; i ++ ) {
					vec2 o = ktaVogel( i, 12, phi ) * searchR;
					float d = textureLod( shadowMap, shadowCoord.xy + o, 0.0 ).r;
					float zr = shadowCoord.z + dot( dzuv, o ) - 0.0004;
					if ( d < zr ) { bSum += zr - d; bN += 1.0; }
				}
				if ( bN > 0.0 ) {
					float pen = ( bSum / bN ) * ${scale.toFixed(5)};
					float r = clamp( pen, texel * 1.25, searchR );
					float s = 0.0;
					for ( int i = 0; i < 16; i ++ ) {
						vec2 o = ktaVogel( i, 16, phi + 1.7 ) * r;
						s += step( shadowCoord.z + dot( dzuv, o ) - 0.00008, textureLod( shadowMap, shadowCoord.xy + o, 0.0 ).r );
					}
					shadow = s / 16.0;
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	`;
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, fnStart) + pcss + (FAR_ON ? withFar(pcss) : '') + chunk.slice(fnEnd);
  if (!FAR_ON) return;
  sunThroughHalves();
}

/**
 * The sun's shadow over both halves of its map (render/farshadow.ts): the soft near lookup in the
 * left half, eight taps over 1.6 texels in the right one past it. In the band between them each
 * pixel takes one or the other by its noise, which TAA averages into a blend.
 */
function withFar(near: string) {
  const texel = (Q.farShadow * 2).toFixed(1);
  return (
    near
      .slice(near.indexOf('float getShadow('))
      .replace('float getShadow(', 'float ktaSunShadow(')
      .replace('vec4 shadowCoord )', 'vec4 shadowCoord, float ktaNL )')
      .replace('shadowCoord.z += shadowBias;', `vec3 ktaF = ( uKtaFar * vec4( shadowCoord.xyz, 1.0 ) ).xyz;
			vec2 ktaE = abs( shadowCoord.xy - 0.5 ) * 2.0;
			bool ktaFar = ktaNoise( gl_FragCoord.xy + 17.0 ) < smoothstep( 0.84, 0.98, max( ktaE.x, ktaE.y ) ) || shadowCoord.z > 1.0;
			shadowCoord.z += shadowBias;`)
      .replace('bool inFrustum =', 'bool inFrustum = ! ktaFar && ktaNL > 0.0 &&')
      .replaceAll('textureLod( shadowMap, shadowCoord.xy + o, 0.0 )', 'textureLod( shadowMap, vec2( clamp( shadowCoord.x + o.x, 0.0, 1.0 - 0.5 * texel ) * 0.5, shadowCoord.y + o.y ), 0.0 )')
      .replace('return mix( 1.0, shadow, shadowIntensity );', `if ( ktaFar && ktaNL > 0.0 && ktaF.x > 0.0 && ktaF.x < 1.0 && ktaF.y > 0.0 && ktaF.y < 1.0 && ktaF.z < 1.0 ) {
				float tx = 1.0 / shadowMapSize.x, phi = ktaNoise( gl_FragCoord.xy ) * 6.2831853;
				// The taps reach 1.6 texels: as much depth as the surface can slope over them.
				float slope = min( sqrt( max( 1.0 - ktaNL * ktaNL, 0.0 ) ) / max( ktaNL, 0.05 ), 8.0 );
				float zr = ktaF.z - ${texel} * tx * ( 0.5 + 1.6 * slope ) / ${FAR_SPAN.toFixed(1)};
				float s = 0.0;
				for ( int i = 0; i < 8; i ++ ) {
					vec2 q = ktaF.xy + ktaVogel( i, 8, phi ) * tx * 1.6;
					s += step( zr, textureLod( shadowMap, vec2( 0.5 + 0.5 * clamp( q.x, 0.5 * tx, 1.0 ), q.y ), 0.0 ).r );
				}
				vec2 e = abs( ktaF.xy - 0.5 ) * 2.0;
				shadow = mix( s / 8.0, 1.0, smoothstep( 0.88, 1.0, max( e.x, e.y ) ) );
			}
			return mix( 1.0, shadow, shadowIntensity );`)
  );
}
