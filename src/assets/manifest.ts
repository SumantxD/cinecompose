export type SurfaceKind = 'wood' | 'plaster' | 'denim' | 'terrazzo' | 'wall_paint' | 'dado_paint' | 'dirt' | 'brick' | 'peeling' | 'asphalt'
export const SURFACES: Record<SurfaceKind, {
  id: string
  source: string
  license: 'CC0-1.0'
  resolution: '1K'
  optimized: true
  /** Linear-RGB mean of this local 1K albedo (verified 2026-11-13). */
  linearMean: readonly [number, number, number]
  sourceUrl: string
  maps: { color: string; normal: string; roughness: string }
}> = {
  wood: { id: 'old_wood_floor', source: 'Poly Haven — Old Wood Floor', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.0958435, 0.0674457, 0.0492188], sourceUrl: 'https://polyhaven.com/a/old_wood_floor', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  plaster: { id: 'damaged_plaster', source: 'Poly Haven — Damaged Plaster', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.3017678, 0.2329064, 0.1761296], sourceUrl: 'https://polyhaven.com/a/damaged_plaster', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  terrazzo: { id: 'terrazzo_tiles', source: 'Poly Haven — Terrazzo Tiles', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.2513322, 0.1533048, 0.0960683], sourceUrl: 'https://polyhaven.com/a/terrazzo_tiles', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  wall_paint: { id: 'painted_plaster_wall', source: 'Poly Haven — Painted Plaster Wall', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.4066608, 0.3655851, 0.3504999], sourceUrl: 'https://polyhaven.com/a/painted_plaster_wall', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  dado_paint: { id: 'painted_concrete_02', source: 'Poly Haven — Painted Concrete 02', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.0925615, 0.0864089, 0.0732598], sourceUrl: 'https://polyhaven.com/a/painted_concrete_02', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  dirt: { id: 'dirt', source: 'Poly Haven — Dirt', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.1254018, 0.0852377, 0.0487804], sourceUrl: 'https://polyhaven.com/a/dirt', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  brick: { id: 'painted_worn_brick', source: 'Poly Haven — Painted Worn Brick', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.4056445, 0.3378439, 0.1874783], sourceUrl: 'https://polyhaven.com/a/painted_worn_brick', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  peeling: { id: 'peeling_painted_wall', source: 'Poly Haven — Peeling Painted Wall', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.3048342, 0.1501923, 0.1090004], sourceUrl: 'https://polyhaven.com/a/peeling_painted_wall', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  asphalt: { id: 'asphalt_02', source: 'Poly Haven — Asphalt 02', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.1038488, 0.1023393, 0.0903861], sourceUrl: 'https://polyhaven.com/a/asphalt_02', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
  denim: { id: 'denim_fabric', source: 'Poly Haven — Denim Fabric', license: 'CC0-1.0', resolution: '1K', optimized: true, linearMean: [0.0855631, 0.1763435, 0.2813996], sourceUrl: 'https://polyhaven.com/a/denim_fabric', maps: { color: 'color', normal: 'normal', roughness: 'roughness' } },
}

export type SceneModelId = 'roll_call_furniture' | 'tree_small_02' | 'tree_small_02_detail' | 'tree_stump_01' | 'rock_moss_set_01' | 'dead_tree_trunk' | 'brass_diya_lantern' | 'dry_branches_medium_01' | 'radio' | 'street_lamp' | 'caged_sconce' | 'shrub_02' | 'trash_can' | 'bookshelf' | 'fern_02' | 'house_family' | 'house_hair' | 'school_desk' | 'school_chair' | 'ceiling_fan' | 'tube_fixture' | 'wall_clock' | 'iron_gate' | 'picture_frame' | 'drawer_cabinet'
export const SCENE_MODELS: Record<SceneModelId, { file: string; source: string; license: 'CC0-1.0' | 'CC-BY-4.0' | 'QAL-1.0' }> = {
  roll_call_furniture: { file: '/models/roll-call/furniture.glb', source: 'https://opengameart.org/content/furniture-kit', license: 'CC0-1.0' },
  tree_small_02: { file: '/models/forest/tree_small_02.glb', source: 'https://polyhaven.com/a/tree_small_02', license: 'CC0-1.0' },
  tree_small_02_detail: { file: '/models/forest/tree_small_02_detail.glb', source: 'https://polyhaven.com/a/tree_small_02', license: 'CC0-1.0' },
  tree_stump_01: { file: '/models/forest/tree_stump_01.glb', source: 'https://polyhaven.com/a/tree_stump_01', license: 'CC0-1.0' },
  rock_moss_set_01: { file: '/models/forest/rock_moss_set_01.glb', source: 'https://polyhaven.com/a/rock_moss_set_01', license: 'CC0-1.0' },
  dead_tree_trunk: { file: '/models/forest/dead_tree_trunk.glb', source: 'https://polyhaven.com/a/dead_tree_trunk', license: 'CC0-1.0' },
  brass_diya_lantern: { file: '/models/forest/brass_diya_lantern.glb', source: 'https://polyhaven.com/a/brass_diya_lantern', license: 'CC0-1.0' },
  dry_branches_medium_01: { file: '/models/forest/dry_branches_medium_01.glb', source: 'https://polyhaven.com/a/dry_branches_medium_01', license: 'CC0-1.0' },
  fern_02: { file: '/models/forest/fern_02.glb', source: 'https://polyhaven.com/a/fern_02', license: 'CC0-1.0' },
  house_family: { file: '/models/house/family-house.glb', source: 'https://vinish.dev/free-3d-models/#family-house', license: 'CC-BY-4.0' },
  school_desk: { file: '/models/school/schooldesk_01.glb', source: 'https://polyhaven.com/a/SchoolDesk_01', license: 'CC0-1.0' },
  school_chair: { file: '/models/school/schoolchair_01.glb', source: 'https://polyhaven.com/a/SchoolChair_01', license: 'CC0-1.0' },
  ceiling_fan: { file: '/models/school/ceiling_fan.glb', source: 'https://polyhaven.com/a/ceiling_fan', license: 'CC0-1.0' },
  tube_fixture: { file: '/models/school/mounted_fluorescent_lights.glb', source: 'https://polyhaven.com/a/mounted_fluorescent_lights', license: 'CC0-1.0' },
  wall_clock: { file: '/models/school/wall_clock.glb', source: 'https://polyhaven.com/a/wall_clock', license: 'CC0-1.0' },
  iron_gate: { file: '/models/school/large_iron_gate.glb', source: 'https://polyhaven.com/a/large_iron_gate', license: 'CC0-1.0' },
  picture_frame: { file: '/models/school/hanging_picture_frame_01.glb', source: 'https://polyhaven.com/a/hanging_picture_frame_01', license: 'CC0-1.0' },
  radio: { file: '/models/school/boombox.glb', source: 'https://polyhaven.com/a/boombox', license: 'CC0-1.0' },
  street_lamp: { file: '/models/school/street_lamp_01.glb', source: 'https://polyhaven.com/a/street_lamp_01', license: 'CC0-1.0' },
  caged_sconce: { file: '/models/school/industrial_caged_sconce.glb', source: 'https://polyhaven.com/a/industrial_caged_sconce', license: 'CC0-1.0' },
  shrub_02: { file: '/models/school/shrub_02.glb', source: 'https://polyhaven.com/a/shrub_02', license: 'CC0-1.0' },
  trash_can: { file: '/models/school/metal_trash_can.glb', source: 'https://polyhaven.com/a/metal_trash_can', license: 'CC0-1.0' },
  bookshelf: { file: '/models/school/wooden_bookshelf_worn.glb', source: 'https://polyhaven.com/a/wooden_bookshelf_worn', license: 'CC0-1.0' },
  drawer_cabinet: { file: '/models/school/drawer_cabinet.glb', source: 'https://polyhaven.com/a/drawer_cabinet', license: 'CC0-1.0' },
  house_hair: { file: '/models/head-proxies/house-hair.glb', source: 'https://quaternius.com/packs/ultimatedanimatedcharacter.html', license: 'QAL-1.0' },
}
