"""Rebuild the static front-facing sprite collections from their retained original."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from static_sprite import run

if __name__ == '__main__':
    run(__file__, 'king', '王', [('soldier-generated-r001', 'soldier_down_0', 1), ('elder-generated-r001', 'elder_down_0', 5)])
