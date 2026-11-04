"""Rebuild the static front-facing sprite collections from their retained original."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from static_sprite import run

if __name__ == '__main__':
    run(__file__, 'princess', '姫', [('king-generated-r001', 'king_down_0', 2),
                                ('villager-female-generated-r001', 'villager_female_down_0', 4)])
