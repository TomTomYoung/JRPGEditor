"""Build the map hero's chest-level item gesture using the matching idle pose as its anchor."""
import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageColor, ImageDraw

BATCH = Path(__file__).resolve().parent
sys.path.insert(0, str(BATCH.parent))
from hero_sprite import DIRECTIONS, collection_files
from static_sprite import json_bytes, png, quantize


def verified(path, expected):
    data = path.read_bytes()
    assert hashlib.sha256(data).hexdigest() == expected, path
    return data


def make_pose(sheet, frame, idle, recipe, walking, palette):
    threshold = walking['alpha_source_threshold']
    quadrant = frame['quadrant']
    tile = sheet.crop(quadrant)
    mask = tile.getchannel('A').point(lambda a: 255 if a >= threshold else 0)
    bounds = mask.getbbox()
    assert bounds and [v + quadrant[i % 2] for i, v in enumerate(bounds)] == frame['crop']
    tile.putalpha(mask)
    crop = tile.crop(bounds)
    height = walking['height32']
    width = round(crop.width * height / crop.height)
    reduced = quantize(crop.resize((width, height), Image.Resampling.BOX),
                       palette, rgb_weights=(1, 1, 1))
    layer = Image.new('RGBA', idle.size)
    layer.paste(reduced, (frame['left32'], walking['baseline32'] - height))
    first, end = recipe['gesture_rows32']
    box = (0, first, 32, end)
    primary = idle.copy()
    primary.paste(layer.crop(box), box)
    colors = [(*rgb, 255) for rgb in palette] + [(0, 0, 0, 0)]
    for x, y, before, after in frame['pixel_edits']:
        assert first <= y < end and primary.getpixel((x, y)) == colors[before], (frame['direction'], x, y)
        primary.putpixel((x, y), colors[after])
    small = quantize(primary.resize((16, 16), Image.Resampling.BOX), palette, rgb_weights=(1, 1, 1))
    return {32: primary, 16: small}


def inspect(pose, idle, rows, palette, direction):
    size = pose.width
    # Inspect all four channels so an opaque colour change also counts.
    difference = ImageChops.difference(pose, idle).getbbox(alpha_only=False)
    assert difference and difference[1] >= rows[0] * size // 32
    assert difference[3] <= (rows[1] * size + 31) // 32
    bounds = pose.getchannel('A').getbbox()
    assert bounds and bounds[0] > 0 and bounds[2] < size
    assert bounds[3] == idle.getchannel('A').getbbox()[3] == 15 * size // 16
    colors = set(pose.get_flattened_data())
    assert {p[3] for p in colors} == {0, 255}
    assert all(p[:3] in palette if p[3] else p == (0, 0, 0, 0) for p in colors)
    # At 16px the front hands are still distinct, and the profiles point forward.
    skin = {(*rgb, 255) for rgb in palette[11:14]}
    hands = [(x, y) for y in range(11 * size // 32, 20 * size // 32)
             for x in range(size) if pose.getpixel((x, y)) in skin]
    mid = size // 2
    assert all(y < 15 * size // 32 for x, y in hands)
    if direction == 'up':
        assert not hands
        elbow_y = 12 * size // 32
        row = (0, elbow_y, size, elbow_y + 1)
        elbows = pose.crop(row).getchannel('A').getbbox()
        shoulders = idle.crop(row).getchannel('A').getbbox()
        assert elbows[0] < shoulders[0] and elbows[2] > shoulders[2]
    elif direction == 'down':
        assert any(x < mid for x, _ in hands) and any(x > mid for x, _ in hands)
    elif direction == 'left':
        assert hands and max(x for x, _ in hands) < mid
    else:
        assert hands and min(x for x, _ in hands) > mid
    changed = sum(a != b for a, b in zip(pose.get_flattened_data(), idle.get_flattened_data()))
    return dict(bounds=bounds, foot_anchor=[size // 2, bounds[3]], changed_pixels=changed,
                difference_bounds=difference, visible_hand_pixels=len(hands),
                rgba_sha256=hashlib.sha256(pose.tobytes()).hexdigest())


def comparison(size, idle, use):
    sheet = Image.new('RGB', (384, 303), '#353e49')
    draw = ImageDraw.Draw(sheet)
    for column, direction in enumerate(DIRECTIONS):
        x = 68 + 78 * column
        draw.text((x, 6), direction, fill='#f4f3e8')
        for j, (label, group) in enumerate((('Idle', idle), ('Use', use), ('Idle', idle))):
            y = 24 + 73 * j
            sprite = group[direction].resize((64, 64), Image.Resampling.NEAREST)
            sheet.paste(sprite, (x, y), sprite)
            if column == 0:
                draw.text((8, y + 25), label, fill='#e8dbc4')
        sprite = use[direction]
        sheet.paste(sprite, (x + (64-size)//2, 252), sprite)
    draw.text((8, 259), f'{size}px use', fill='#e8dbc4')
    return sheet


def transition(size, idle, use):
    # On loop, the idle interval is both the return pose and the beginning of the next use.
    frames = []
    for group in (idle, use):
        row = Image.new('RGB', (size * 4, size), '#626975')
        for i, direction in enumerate(DIRECTIONS):
            sprite = group[direction]
            row.paste(sprite, (i * size, 0), sprite)
        frames.append(row.resize((256, 64), Image.Resampling.NEAREST))
    data = io.BytesIO()
    frames[0].save(data, 'GIF', save_all=True, append_images=frames[1:], duration=[800, 450], loop=0)
    return data.getvalue()


def build():
    recipe = json.loads((BATCH / 'source/conversion.json').read_bytes())
    source = verified(BATCH / 'source' / recipe['source'], recipe['source_sha256'])
    sheet = Image.open(io.BytesIO(source)).convert('RGBA')
    idle_batch = BATCH.parent / recipe['idle_batch']
    verified(idle_batch / recipe['generation_reference'], recipe['reference_sha256'])
    walk_recipe = BATCH.parent / 'hero-generated-r001/source/conversion.json'
    walking = json.loads(verified(walk_recipe, recipe['walk_recipe_sha256']))
    palette = [ImageColor.getrgb(rgb) for rgb in walking['palette']]
    assert [f['direction'] for f in recipe['frames']] == list(DIRECTIONS)
    use, idle, report = ({32: {}, 16: {}} for _ in range(3))
    for frame in recipe['frames']:
        direction = frame['direction']
        for size in idle:
            path = idle_batch / f'generated-{size}/source/hero_idle_{direction}.png'
            data = verified(path, frame['idle_sha256'][str(size)])
            idle[size][direction] = Image.open(io.BytesIO(data)).convert('RGBA')
        poses = make_pose(sheet, frame, idle[32][direction], recipe, walking, palette)
        for size, pose in poses.items():
            use[size][direction] = pose
            report[size][direction] = inspect(pose, idle[size][direction], recipe['gesture_rows32'], palette, direction)
    outputs = {}
    for size in use:
        assert len({pose.tobytes() for pose in use[size].values()}) == len(DIRECTIONS)
        outputs.update(collection_files(BATCH, 'item_use', '道具使用', size, use[size]))
        outputs[f'evidence/idle-use-{size}.png'] = png(comparison(size, idle[size], use[size]))
        outputs[f'evidence/transition-{size}.gif'] = transition(size, idle[size], use[size])
    outputs['evidence/pixels.json'] = json_bytes(report)
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    outputs = build()
    for name, data in outputs.items():
        target = BATCH / name
        if check:
            assert target.read_bytes() == data, name
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
    print(f'{len(outputs)} outputs {"verified" if check else "written"} for hero item use')
