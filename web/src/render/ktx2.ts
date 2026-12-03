// One KTX2 loader (and one transcoder worker pool) for every texture in the game:
// several loaders running at once each start their own workers.
import type * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

let shared: KTX2Loader | null = null;
export function ktx2Loader(renderer: THREE.WebGLRenderer): KTX2Loader {
  shared ??= new KTX2Loader().setTranscoderPath('basis/').detectSupport(renderer);
  return shared;
}
