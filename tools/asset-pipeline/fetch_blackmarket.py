"""CC0 textures (Poly Haven) for the underground black markets: albedo, OpenGL normal and
roughness at 1k, resized to 512 px and written as WebP to web/public/textures/bm/<id>_{d,n,r}.webp.
Usage: python3 tools/asset-pipeline/fetch_blackmarket.py"""
import json, os, subprocess
from io import BytesIO
from PIL import Image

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
}
get = lambda url: subprocess.run(['curl', '-sSfL', '-A', UA, url], check=True, capture_output=True).stdout
os.makedirs(OUT, exist_ok=True)
for tid in IDS:
    files = json.loads(get(f'https://api.polyhaven.com/files/{tid}'))
    for kind, key in (('d', 'Diffuse'), ('n', 'nor_gl'), ('r', 'Rough')):
        if key not in files:
            continue
        img = Image.open(BytesIO(get(files[key]['1k']['jpg']['url']))).convert('RGB').resize((512, 512), Image.LANCZOS)
        img.save(os.path.join(OUT, f'{tid}_{kind}.webp'), 'WEBP', quality=82 if kind == 'd' else 75, method=6)
    print(tid)
