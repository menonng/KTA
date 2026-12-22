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

/** Per-frame noise phase; x is advanced by the post chain each frame. */
export const frameNoise = { x: 0, y: 0 };

const LIT = ['standard', 'physical', 'lambert', 'phong', 'toon', 'basic', 'matcap'] as const;

export function installUltraMaterials(renderer: THREE.WebGLRenderer) {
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
  const pcss = /* glsl */ `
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
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, fnStart) + pcss + chunk.slice(fnEnd);
}
