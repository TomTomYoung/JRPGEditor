#!/usr/bin/env python3
"""Verify the archived image-generation pixel conversion without changing it.

Requires Pillow and NumPy. The default operation only reads files and reports
RGBA equality against the saved 32px and derived 16px collections. The image
generation itself is not rerun: the saved original and crop rectangles are the
inputs. No manual correction, dithering, or palette change is applied.

Usage from any working directory:
  python assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py
  python assets/tilesets/method-comparison-r001/scripts/reproduce_generated.py \
      --output /tmp/dq1-generated-reproduction

--output must name a NEW directory outside this saved batch. Existing output
directories, even empty ones, are refused. Regenerated PNG compression bytes
may vary between Pillow versions; decoded RGBA pixels must match the archive.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

import numpy as np
import PIL
from PIL import Image


BATCH = Path(__file__).resolve().parents[1]
SOURCE = BATCH / "source" / "generated"
NORMALIZED_PROMPT_DESTINATIONS = frozenset({
    "source/generated/prompt.txt", "generated-32/original/prompt.txt",
    "generated-16/original/prompt.txt",
})


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def local_path(base: Path, value: str) -> Path:
    """Accept only local, non-traversing paths, including for verification."""
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_./-]+", value):
        raise ValueError(f"Invalid asset path: {value!r}")
    relative = Path(value)
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError(f"Path traversal is not permitted: {value!r}")
    path = (base / relative).resolve()
    if not path.is_relative_to(base.resolve()):
        raise ValueError(f"Asset resolves outside its collection: {value!r}")
    return path



def verify_preserved_record(record, original=None):
    """Check exact bytes, or the one explicitly permitted prompt normalization."""
    destination = record["destination"]
    payload = local_path(BATCH, destination).read_bytes()
    if (hashlib.sha256(payload).hexdigest() != record["sha256"]
            or len(payload) != record["bytes"]):
        raise ValueError(f"Saved file bytes changed: {destination}")
    mode = record.get("preservation", "byte-identical")
    if destination not in NORMALIZED_PROMPT_DESTINATIONS:
        if mode != "byte-identical":
            raise ValueError(f"Unexpected normalization: {destination}")
        if original is not None and payload != local_path(original, record["source"]).read_bytes():
            raise ValueError(f"Original source bytes differ: {record['source']}")
        return "byte-identical"
    if (mode != "normalized-text" or record["source"] != "prompt.txt"
            or record.get("normalization") != "trailing-lf-run-to-one"
            or record.get("original_archive") != "source/generated/prompt-original.json"):
        raise ValueError(f"Missing or unsupported prompt normalization: {destination}")
    archive = read_json(local_path(BATCH, record["original_archive"]))
    if (archive.get("format") != "dq1editor-original-text" or archive.get("version") != 1
            or archive.get("encoding") != "utf-8" or archive.get("source") != "prompt.txt"
            or not isinstance(archive.get("text"), str)):
        raise ValueError("Invalid original prompt archive")
    restored = archive["text"].encode("utf-8")
    if (len(restored) != record["original_bytes"] or archive["bytes"] != len(restored)
            or hashlib.sha256(restored).hexdigest() != record["original_sha256"]
            or archive["sha256"] != record["original_sha256"]):
        raise ValueError("Original prompt archive does not restore the recorded bytes")
    if not restored.endswith(b"\n") or payload != restored.rstrip(b"\n") + b"\n":
        raise ValueError(f"Prompt changes exceed final LF normalization: {destination}")
    if original is not None and restored != local_path(original, record["source"]).read_bytes():
        raise ValueError("Restored prompt differs from the original source")
    return "normalized-text"


def quantize(image: Image.Image, size: int, palette: np.ndarray) -> Image.Image:
    image = image.convert("RGB").resize((size, size), Image.Resampling.BOX)
    pixels = np.asarray(image, dtype=np.int32)
    distance = ((pixels[:, :, None, :] - palette[None, None, :, :]) ** 2).sum(axis=3)
    # argmin selects the first listed color in a tie, matching the original job.
    colors = palette[distance.argmin(axis=2)].astype(np.uint8)
    return Image.fromarray(colors).convert("RGBA")


def rebuild():
    palette_data = read_json(SOURCE / "palette.json")
    colors = palette_data["colors"]
    if len(colors) != 16 or any(not re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in colors):
        raise ValueError("The original ordered 16-color palette is required")
    palette = np.array([tuple(bytes.fromhex(c[1:])) for c in colors], dtype=np.int32)
    extraction = read_json(SOURCE / "extraction.json")
    layout = read_json(SOURCE / "sample-map-layout.json")
    with Image.open(SOURCE / "source-atlas.png") as image:
        original = image.convert("RGB")
    if list(original.size) != extraction["source_size"]:
        raise ValueError("Original source size does not match extraction.json")

    crops = extraction["crops"]
    names = [crop["id"] for crop in crops]
    if len(names) != 16 or len(set(names)) != 16 or names != layout["tiles"]:
        raise ValueError("The sixteen crop IDs and map layout must agree")
    if any(not re.fullmatch(r"[a-z][a-z0-9_]*", name) for name in names):
        raise ValueError("Unsafe tile ID in recorded extraction")
    master = []
    for crop in crops:
        box = crop["box_xyxy"]
        if (len(box) != 4 or any(type(n) is not int for n in box)
                or not 0 <= box[0] < box[2] <= original.width
                or not 0 <= box[1] < box[3] <= original.height):
            raise ValueError(f"Invalid crop rectangle for {crop['id']}")
        master.append(quantize(original.crop(box), 32, palette))
    sets = {32: master, 16: [quantize(tile, 16, palette) for tile in master]}

    width, height, rows = layout["width"], layout["height"], layout["rows"]
    if (type(width) is not int or type(height) is not int
            or not 0 < width <= 256 or not 0 < height <= 256
            or len(rows) != height or any(len(row) != width for row in rows)
            or any(type(n) is not int or not 0 <= n < 16 for row in rows for n in row)):
        raise ValueError("Invalid saved sample-map layout")
    expected_cells = [{"x": x, "y": y, "tile_id": tile_id}
                      for y, row in enumerate(rows) for x, tile_id in enumerate(row)]

    outputs = {}
    for size, tiles in sets.items():
        atlas = Image.new("RGBA", (size * 4, size * 4))
        for index, tile in enumerate(tiles):
            atlas.paste(tile, ((index % 4) * size, (index // 4) * size))
        sample = Image.new("RGBA", (width * size, height * size))
        for cell in expected_cells:
            sample.paste(tiles[cell["tile_id"]], (cell["x"] * size, cell["y"] * size))
        images = {f"source/{name}.png": tile for name, tile in zip(names, tiles)}
        images.update({"atlas.png": atlas, "sample-map.png": sample})
        outputs[size] = images
    return outputs, names, palette, expected_cells, original.size


def verify(outputs, names, palette, expected_cells, original_size):
    preserved = read_json(SOURCE / "preservation.json")
    copy_checks = 0
    normalized_prompts = set()
    for record in preserved["records"]:
        mode = verify_preserved_record(record)
        if mode == "byte-identical":
            copy_checks += 1
        else:
            normalized_prompts.add(record["destination"])
    if normalized_prompts != NORMALIZED_PROMPT_DESTINATIONS:
        raise ValueError("All three readable prompt copies must be checked")

    palette_set = {tuple(color) for color in palette.tolist()}
    image_checks = 0
    collections = {}
    for size, images in outputs.items():
        folder = BATCH / f"generated-{size}"
        manifest = read_json(folder / "manifest.json")
        production = read_json(folder / "production.json")
        expected_id = f"method-generated-{size}"
        if (manifest["format"] != "dq1editor-tileset" or manifest["version"] != 1
                or manifest["tileset_id"] != expected_id
                or manifest["tile_size"] != {"width": size, "height": size}
                or [tile["name"] for tile in manifest["tiles"]] != names):
            raise ValueError(f"Unexpected collection manifest: {expected_id}")
        if (production["status"] != "candidate" or production["user_approved"] is not False
                or production["user_selection_scope"] != "production_method_only"
                or production["derived"] != (size == 16)):
            raise ValueError(f"Candidate/derivation metadata changed: {expected_id}")
        for index, tile in enumerate(manifest["tiles"]):
            if (tile["id"] != index
                    or tile["rect"] != {"x": (index % 4) * size, "y": (index // 4) * size,
                                       "w": size, "h": size}
                    or tile["source"]["path"] != f"source/{names[index]}.png"):
                raise ValueError(f"Tile metadata mismatch: {expected_id} / {index}")
            for field in ("path", "original", "extraction", "palette", "prompt"):
                if not local_path(folder, tile["source"][field]).is_file():
                    raise ValueError(f"Missing local source reference: {expected_id} / {field}")
        sample_data = read_json(folder / "sample-map.json")
        if sample_data["cells"] != expected_cells:
            raise ValueError(f"Sample-map placement changed: {expected_id}")
        for relative, expected in images.items():
            path = local_path(folder, relative)
            with Image.open(path) as image:
                actual = image.convert("RGBA")
            if actual.size != expected.size or actual.tobytes() != expected.tobytes():
                raise ValueError(f"Recomputed RGBA differs: {expected_id} / {relative}")
            image_checks += 1
        atlas_pixels = np.asarray(images["atlas.png"])
        atlas_colors = {tuple(color) for color in atlas_pixels[:, :, :3].reshape(-1, 3).tolist()}
        if not atlas_colors <= palette_set or not np.all(atlas_pixels[:, :, 3] == 255):
            raise ValueError(f"Palette or opacity mismatch: {expected_id}")
        collections[expected_id] = {
            "tiles": 16, "tile_size": size, "derived_from_32px": size == 16,
            "palette_limit": 16, "used_colors": len(atlas_colors), "opaque": True,
            "atlas_png_sha256": sha256(folder / "atlas.png"),
        }
    return {
        "status": "ok", "source_size": list(original_size),
        "checks": {"preserved_file_hashes": copy_checks,
                   "normalized_text_copies": len(normalized_prompts), "original_text_archives": 1,
                   "preservation_records_checked": len(preserved["records"]),
                   "recomputed_rgba_images": image_checks, "sample_map_layouts": len(outputs)},
        "collections": collections, "runtime": {"Pillow": PIL.__version__, "NumPy": np.__version__},
    }


def export_new(output: Path, outputs):
    output = output.expanduser().resolve()
    if output == BATCH or output.is_relative_to(BATCH):
        raise ValueError("--output must be outside the saved comparison batch")
    if output.exists():
        raise ValueError("--output must be a new directory; existing paths are never replaced")
    output.mkdir(parents=True, exist_ok=False)
    for size, images in outputs.items():
        folder = output / f"generated-{size}"
        folder.mkdir()
        for relative, image in images.items():
            destination = local_path(folder, relative)
            destination.parent.mkdir(parents=True, exist_ok=True)
            image.save(destination)
        for name in ("manifest.json", "production.json", "sample-map.json"):
            shutil.copy2(BATCH / f"generated-{size}" / name, folder / name)
        shutil.copytree(BATCH / f"generated-{size}" / "original", folder / "original")
    prompt_archive = output / "source" / "generated" / "prompt-original.json"
    prompt_archive.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE / "prompt-original.json", prompt_archive)
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--output", type=Path, help="Reproduce into a new directory outside this batch")
    args = parser.parse_args()
    try:
        outputs, names, palette, cells, original_size = rebuild()
        report = verify(outputs, names, palette, cells, original_size)
        report.update({"mode": "verify", "written": False})
        if args.output is not None:
            destination = export_new(args.output, outputs)
            report.update({"mode": "reproduce", "written": True, "output": str(destination)})
        print(json.dumps(report, ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"Verification/reproduction failed: {error}\n")


if __name__ == "__main__":
    main()
