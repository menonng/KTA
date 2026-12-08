"""CC0 textures (Poly Haven) for the underground black markets and the public facilities
(police, fire station, hospital, school, university): albedo, OpenGL normal and roughness
at 1k, resized to 512 px and written as WebP to web/public/textures/bm/<id>_{d,n,r}.webp.
Usage: python3 tools/asset-pipeline/fetch_blackmarket.py"""
import json, os, subprocess
from io import BytesIO
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'web', 'public', 'textures', 'bm')
UA = 'kta-asset-pipeline/0.1'
IDS = {
    'concrete_wall_006': 'stained concrete walls',
    'damaged_concrete_floor': 'cracked wet floor',
    'green_metal_rust': 'rusted steel (door, cabinets, counter)',
    'corrugated_iron_02': 'rusty corrugated sheets on the walls',
    'metal_grate_rusty': 'rusty grating (counter cage, stair treads)',
    'old_planks_02': 'crates and shelving',
    'metal_plate': 'worn steel plate (counter top)',
    # Facilities and the campus (tools/asset-pipeline/blender/facilities.py)
    'brick_wall_001': 'red brick (university gate, school and campus walls)',
    'granite_tile': 'grey granite (plinths, gate posts, copings)',
    'painted_metal_shutter': 'sectional doors (fire station), steel gates',
    'blue_metal_plate': 'painted steel (canopies, sign bands)',
    'brushed_concrete': 'concrete frames, canopies, podium',
    'playground_sand': 'school yard',
    'rubberized_track': 'running track',
    'sparse_grass': 'campus lawn',
    'baseball_playground': 'decomposed-granite (마사토) sports fields of schools and the campus',
    'patterned_concrete_pavers': 'interlocking concrete pavers (campus plazas and walks)',
    'painted_concrete': 'green painted hard courts (basketball, multi-sport)',
    'rubber_tiles': 'rubber safety tiles (playgrounds)',
    # Landmarks (tools/asset-pipeline/blender/landmarks.py)
    'stone_block_wall': 'dressed granite blocks (city gate base, plinths)',
    'granite_wall': 'granite ashlar (bank, station bands)',
    'grey_roof_tiles_02': 'dark fired roof tiles (기와)',
    'roof_slates_02': 'slate roofs (cathedral, station)',
    'plastered_wall_04': 'render (old city hall)',
    'wood_planks_grey': 'timber (gate pavilion, doors)',
    # Subway stations (web/src/render/stationfinish.ts): finishes seen in photos of the real halls
    'exterior_wall_cladding_02': 'red brick tile (서울역 Line 4 columns, 시청 Line 2 piers)',
    'brick_wall_10': 'dark red-brown brick (시청 Line 2 concourse walls and arches)',
    'long_white_tiles': 'white glazed tiles laid upright (Line 1 round columns)',
    'rounded_square_tiled_wall': 'small square wall tiles (1980s Line 4 walls)',
    'floor_pattern_02': 'fan-pattern setts (시청 Line 2 concourse floor)',
    'terrazzo_tiles': 'terrazzo floor slabs',
    'granite_tile_03': 'speckled granite wall slabs',
    'floor_tiles_02': 'pale stone slabs (walls and floors of the 1990s lines)',
}
# Diffuse maps regraded after download: (darkest, brightest, colour cast).
GRADE = {'stone_block_wall': (96, 214, (1.0, 0.985, 0.95))}
get = lambda url: subprocess.run(['curl', '-sSfL', '-A', UA, url], check=True, capture_output=True).stdout
os.makedirs(OUT, exist_ok=True)
for tid in IDS:
    if os.path.exists(os.path.join(OUT, f'{tid}_d.webp')):
        continue
    files = json.loads(get(f'https://api.polyhaven.com/files/{tid}'))
    for kind, key in (('d', 'Diffuse'), ('n', 'nor_gl'), ('r', 'Rough')):
        if key not in files:
            continue
        img = Image.open(BytesIO(get(files[key]['1k']['jpg']['url']))).convert('RGB').resize((512, 512), Image.LANCZOS)
        if kind == 'd' and tid in GRADE:
            # Same stonework, another stone: keep the joints and the mottling, change the colour.
            lo, hi, tint = GRADE[tid]
            g = ImageOps.autocontrast(img.convert('L'), cutoff=1)
            g = g.point(lambda v: int(lo + (hi - lo) * v / 255))
            img = Image.merge('RGB', [g.point(lambda v, k=k: min(255, int(v * k))) for k in tint])
        img.save(os.path.join(OUT, f'{tid}_{kind}.webp'), 'WEBP', quality=82 if kind == 'd' else 75, method=6)
    print(tid)
