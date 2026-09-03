import { assertUnifiedMap } from "./unified-map.mjs";

export function createUnifiedPreviewModel(map) {
  assertUnifiedMap(map);
  const visualByCoordinate = new Map(map.visual.cells.map(cell => [`${cell.x},${cell.y}`, cell]));
  const cells = [...map.cells]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map(gameplay => {
      const visual = visualByCoordinate.get(`${gameplay.x},${gameplay.y}`);
      return {
        x: gameplay.x,
        y: gameplay.y,
        tileId: gameplay.tile_id,
        terrain: gameplay.terrain,
        passable: gameplay.passable,
        eventType: typeof gameplay.event?.type === "string" ? gameplay.event.type : "",
        encounterZone: typeof gameplay.encounter_zone === "string" ? gameplay.encounter_zone : "",
        bakedImage: visual?.baked?.data || "",
        layerCount: visual?.layers?.length || 0,
      };
    });
  return {
    title: `${map.metadata.name} (${map.metadata.map_id})`,
    type: map.metadata.type,
    width: map.size.width,
    height: map.size.height,
    cellResolution: map.visual.cell_resolution,
    cells,
  };
}
