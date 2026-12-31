// The building: rooms, furniture and everything that needs to know where walls are.
// One grid cell is one metre. No Three.js here, so the tests can run it.
import { SIZE } from './sizes.js';

export const W = 46, H = 38;

// x0, z0, x1, z1 are cells, both ends included. `high` is the ceiling.
export const ROOMS = {
  lobby:    { name: 'Reception',      at: [17, 29, 28, 35], high: 3.2, wall: 'worn_plaster_wall', floor: 'checkered_pavement_tiles', dado: '#7d3b32', top: '#cdbf9f' },
  hall:     { name: 'Play Hall',      at: [16, 14, 29, 24], high: 4.4, wall: 'worn_plaster_wall', floor: 'dirty_carpet', dado: '#3f6d70', top: '#d8c48c' },
  class:    { name: 'Classroom',      at: [2, 22, 11, 31],  high: 3.2, wall: 'decrepit_wallpaper', floor: 'wood_floor_worn', dado: '#6f7f56', top: '#d9cfae' },
  ward:     { name: 'Nap Ward',       at: [2, 13, 11, 19],  high: 3.0, wall: 'long_white_tiles', floor: 'interior_tiles', dado: '#9fb8ac', top: '#c9c8b8' },
  canteen:  { name: 'Party Room',     at: [34, 22, 43, 31], high: 3.2, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#b0632f', top: '#d5b9a0' },
  store:    { name: 'Stockroom',      at: [34, 13, 43, 19], high: 3.4, wall: 'damaged_plaster', floor: 'garage_floor', dado: '#ffffff', top: '#ffffff' },
  security: { name: 'Security',       at: [31, 33, 37, 36], high: 2.7, wall: 'painted_concrete', floor: 'concrete_floor_worn_001', dado: '#ffffff', top: '#ffffff' },
  workshop: { name: 'Workshop',       at: [13, 2, 23, 8],   high: 3.4, wall: 'damaged_plaster', floor: 'wood_floor_worn', dado: '#c8b79b', top: '#e8dcc6' },
  lab:      { name: 'Observation',    at: [26, 2, 36, 8],   high: 3.2, wall: 'long_white_tiles', floor: 'concrete_floor_worn_001', dado: '#a9bdbb', top: '#d3d6cc' },
  bay:      { name: 'Loading Bay',    at: [39, 2, 43, 8],   high: 3.8, wall: 'painted_concrete', floor: 'garage_floor', dado: '#ffffff', top: '#ffffff' },
  north:    { name: 'North Corridor', at: [13, 10, 43, 11], high: 2.8, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#4d6157', top: '#c9bea2' },
  west:     { name: 'West Corridor',  at: [13, 12, 14, 27], high: 2.8, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#4d6157', top: '#c9bea2' },
  east:     { name: 'East Corridor',  at: [31, 12, 32, 27], high: 2.8, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#4d6157', top: '#c9bea2' },
  south:    { name: 'South Corridor', at: [15, 26, 30, 27], high: 2.8, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#4d6157', top: '#c9bea2' },
};

// Openings through walls. They take their look from the room named last.
export const DOOR_HIGH = 2.45;
export const DOORS = [
  [22, 28, 23, 28, 'lobby'], [22, 25, 23, 25, 'hall'], [22, 12, 23, 13, 'hall'], [15, 18, 15, 19, 'hall'], [30, 18, 30, 19, 'hall'],
  [12, 25, 12, 26, 'class'], [12, 15, 12, 16, 'ward'], [5, 20, 6, 21, 'ward'],
  [33, 25, 33, 26, 'canteen'], [33, 15, 33, 16, 'store'], [40, 20, 41, 21, 'store'],
  [29, 33, 30, 34, 'security'], [17, 9, 18, 9, 'workshop'], [30, 9, 31, 9, 'lab'], [41, 9, 42, 9, 'bay'],
];

export const EXIT = { x: 41.5, z: 2, w: 3 };          // roller shutter in the bay's north wall
export const GLASS = { x: 31.5, z0: 2, z1: 6.5 };        // Observation window; the pen is to its left
export const START = { x: 23, z: 34.3, yaw: 0 };
export const PEN = { x: 28.6, z: 4 };                  // where 2544 waits
export const OTHER = { x: 27.2, z: 3.2 };

const cells = new Array(W * H).fill(null);
const at = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? null : cells[z * W + x];
for (const [id, r] of Object.entries(ROOMS)) for (let z = r.at[1]; z <= r.at[3]; z++) for (let x = r.at[0]; x <= r.at[2]; x++) cells[z * W + x] = { room: id, high: r.high };
for (const [x0, z0, x1, z1, room] of DOORS) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells[z * W + x] = { room, high: DOOR_HIGH, door: true };
export const cell = at;
export const roomAt = (x, z) => at(Math.floor(x), Math.floor(z))?.room ?? null;

// Furniture: model, x, z, turn in degrees (0 faces +z), height off the floor, scale
const p = (id, x, z, turn = 0, y = 0, s = 1) => ({ id, x, z, turn, y, s });
const chairs = (id, list) => list.map(([x, z, t]) => p(id, x, z, t));
export const PROPS = [
  // Reception
  p('metal_office_desk', 19.4, 31.6, 90), p('GreenChair_01', 18, 31.4, 100), p('desk_lamp_arm_01', 19.5, 30.95, 60, 0.88), p('rubber_duck_toy', 19.5, 32.3, 70, 0.79),
  p('portable_cassette_player', 19.6, 31.7, 60, 0.85), p('sofa_02', 26.6, 35.3, 180), p('WoodenTable_01', 26.6, 33.8, 4), p('GothicCabinet_01', 28.35, 30.4, -90),
  p('WetFloorSign_01', 21.2, 30.4, 25), p('standing_chalkboard_01', 25.3, 29.75, -12), p('concrete_cat_statue', 27.1, 33.8, 20, 0.55), p('metal_trash_can', 18.2, 34.9, 90), p('Barrel_01', 17.5, 29.6),
  // Play Hall: the toys are bigger than you
  p('horse_statue_01', 23, 19.4, 30, 0, 11), p('rubber_duck_toy', 17.6, 15.5, 60, 0, 4.6), p('rubber_duck_toy', 28.4, 23.4, -140, 0, 3.4), p('carved_wooden_elephant', 27.9, 15.7, -60, 0, 14),
  p('treasure_chest', 20.2, 14.6, 5), p('garden_gnome', 19, 23.9, 170, 0, 1.6), p('garden_gnome', 20, 24.1, 185, 0, 1.6), p('garden_gnome', 21, 23.95, 172, 0, 1.6),
  p('Rockingchair_01', 18.4, 20.6, 100, -0.1), p('round_wooden_table_01', 26.6, 20.4, 15, 0, 0.8), p('boombox', 26.6, 20.4, -100, 0.8), p('GothicCabinet_01', 16.7, 22.6, 90), p('GothicCabinet_01', 29.3, 16.9 + 4.6, -90),
  p('sofa_02', 25.9, 14.6, 0), p('football', 21.4, 21.8, 40), p('Shelf_01', 17.6, 14.2, 0), p('Shelf_01', 18.7, 14.2, 0),
  ...chairs('painted_wooden_chair_01', [[25.5, 20.6, 80], [27.2, 21.5, 200], [26.9, 19.3, -10]]),
  // Classroom
  ...[3.6, 5.8, 8].flatMap((x) => [24.6, 26.7, 28.8].flatMap((z) => [p('SchoolDesk_01', x, z, 180), p('SchoolChair_01', x + 0.05, z - 0.75, (x * 37 + z * 13) % 24 - 12)])),
  p('standing_chalkboard_01', 4.4, 31.3, 172), p('standing_chalkboard_01', 5.7, 31.35, 184), p('ClassicConsole_01', 8.4, 31.3, 180), p('television_02', 8.1, 31.3, 176, 0.95), p('Shelf_01', 2.2, 26, 90), p('Shelf_01', 2.2, 27.2, 90),
  p('GothicCabinet_01', 11.25, 29.6, -90), p('painted_wooden_shelves', 10.7, 22.3, 0), p('garden_gnome', 11.4, 31.4, -140), p('cardboard_box_01', 2.7, 30.9, 30), p('cardboard_box_01', 2.7, 30.85, 12, 0.34),
  // Nap Ward
  ...[3.3, 6.2, 9.1].map((x) => p('vintage_day_bed', x, 13.6, 0)), p('painted_wooden_nightstand', 4.75, 13.4), p('painted_wooden_nightstand', 7.65, 13.4), p('painted_wooden_nightstand', 10.6, 13.4),
  p('wheelchair_01', 9.6, 18.4, -150), p('wheelchair_01', 3.2, 16.4, 60), p('vintage_crutches_01', 11.7, 18.6, -90), p('GothicCabinet_01', 2.7, 18.6, 90), p('medical_box', 7.65, 13.4, 5, 0.62), p('industrial_storage_cart', 8, 19.2, 0, 0, 0.8), p('chemistry_set', 8, 19.2, 0, 1.1, 0.9),
  // Party Room
  p('dining_table', 37.2, 27.4, 90), p('dining_table', 40.8, 27.4, 90), p('strawberry_chocolate_cake', 37.2, 27.7, 10, 0.88, 1.5), p('tea_set_01', 40.8, 27.2, 90, 0.88),
  ...chairs('plastic_monobloc_chair_01', [[36.1, 26.7, 90], [36, 28.1, 84], [38.3, 26.8, -90], [38.35, 28, -97], [39.7, 26.7, 92], [39.65, 28, 88], [41.95, 26.8, -88], [42, 28.1, -80]]),
  p('electric_stove', 35, 31.6, 180), p('electric_stove', 35.6, 31.6, 180), p('painted_wooden_cabinet', 36.8, 31.6, 180), p('vintage_microwave', 36.8, 31.6, 180, 1.18, 0.6), p('GothicCabinet_01', 43.35, 24, -90), p('metal_trash_can', 43.1, 30.6, 90), p('trashbag', 42.2, 31.4, 40), p('trashbag', 41.6, 31.5, 200), p('Television_01', 39, 31.4, 180, 0.76), p('painted_wooden_table', 39.2, 31.4, 0, 0, 0.8), p('boombox', 39.8, 31.4, 175, 0.77),
  // Stockroom
  ...[35.4, 36.6, 37.8].map((x) => p('steel_frame_shelves_01', x, 13.4, 0, 0, 0.1)), p('worn_metal_rack', 43.4, 18.2, -90), p('hand_truck', 38.8, 19.2, 190), p('wooden_crate_01', 35, 19.4, 0), p('wooden_crate_01', 35.1, 19.4, 8, 0.35), p('wooden_crate_01', 36.2, 19.35, 95),
  p('cardboard_box_01', 35.4, 13.4, 10, 0.86), p('cardboard_box_01', 36.6, 13.4, 80, 1.3), p('plastic_crate_01', 37.8, 13.4, 0, 0.44), p('plastic_crate_01', 37.8, 13.4, 0, 0.86), p('cardboard_box_01', 37.7, 13.45, 0, 1.3), p('Barrel_01', 43.4, 13.6), p('Barrel_01', 42.7, 13.5, 80), p('power_box_01', 43.8, 15.8, -90, 1.5), p('GothicCabinet_01', 40.2, 13.65, 0), p('cardboard_box_01', 38, 16.6, 30), p('cardboard_box_01', 38.45, 16.75, 75),
  // Security
  p('metal_office_desk', 37.3, 34.9, -90), p('Television_01', 37.45, 34.3, -78, 0.79), p('television_02', 37.5, 34.95, -90, 0.79), p('television_02', 37.45, 35.5, -104, 0.79), p('GreenChair_01', 36.1, 34.9, 70), p('GothicCabinet_01', 32, 36.4, 180), p('desk_lamp_arm_01', 37.2, 35.85, -120, 0.88), p('korean_fire_extinguisher_01', 31.3, 33.3, 90), p('vintage_suitcase', 34.8, 36.6, 180),
  // Workshop
  p('painted_wooden_table', 15.2, 2.75, 0, 0, 0.86), p('drill_press_01', 14.6, 2.6, 0, 0.83, 0.8), p('metal_tool_chest', 23.55, 3.2, -90), p('worn_metal_rack', 21, 2.4, 0), p('worn_metal_rack', 19.8, 2.4, 0), p('painted_wooden_table', 18.2, 5.6, 90, 0, 0.86), p('sledgehammer_01', 23.8, 4.4, 0, 0.76),
  p('concrete_cat_statue', 20.9, 2.4, 10, 0.42, 1.3), p('concrete_cat_statue', 19.6, 2.4, -14, 0.95, 1.3), p('concrete_cat_statue', 20, 2.4, 6, 0.95, 1.3), p('concrete_cat_statue', 21.2, 2.4, 0, 1.48, 1.3), p('GothicCabinet_01', 13.7, 6.6, 90), p('trashbag', 22.9, 8.4, 0), p('wooden_crate_01', 21.6, 8.4, 5), p('hand_truck', 13.5, 8.3, 130), p('WoodenTable_02', 17, 5.4, 0),
  // Observation
  p('metal_office_desk', 33.6, 2.7, 0), p('chemistry_set', 33.5, 2.7, 0, 0.79), p('vintage_microscope', 34.3, 2.75, 20, 0.79), p('GreenChair_01', 34.6, 4.1, 150), p('vintage_video_camera', 32.4, 5.6, -90, 1.02, 1.6), p('WoodenTable_02', 32.4, 5.6, 0, 0, 2.4), p('industrial_storage_cart', 36.2, 5.2, -90, 0, 0.9), p('medical_box', 36.2, 5.2, -80, 1.24), p('GothicCabinet_01', 36.3, 7.6, -90), p('wheelchair_01', 27.2, 7.7, 100),
  // Loading Bay
  p('wooden_crate_01', 39.7, 2.7, 90), p('wooden_crate_01', 39.7, 2.7, 82, 0.35), p('Barrel_01', 39.5, 4.1), p('hand_truck', 43.4, 6.8, -90), p('trashbag', 39.5, 8.2, 10), p('plastic_crate_01', 43.6, 8.3, 0),
  // Corridors
  p('korean_fire_extinguisher_01', 13.3, 22.4, 90), p('wheelchair_01', 14.4, 12.8, -40), p('WetFloorSign_01', 26.4, 10.7, 60), p('metal_trash_can', 31.4, 22.3, 90), p('cardboard_box_01', 28.6, 26.3, 20), p('SchoolChair_01', 32.5, 20.3, -90), p('korean_fire_extinguisher_01', 36.5, 10.25, 0), p('trashbag', 16.2, 26.4, 0),
];

export const HIDES = PROPS.filter((q) => q.id === 'GothicCabinet_01').map((q) => {
  const a = q.turn * Math.PI / 180;
  return { x: q.x, z: q.z, yaw: a, outX: q.x + Math.sin(a) * 1.05, outZ: q.z + Math.cos(a) * 1.05 };
});

// Tapes: one place per room, four rooms are drawn each game
export const TAPE_SPOTS = [
  { room: 'class', x: 5.8, z: 26.7, y: 0.89 }, { room: 'ward', x: 4.75, z: 13.4, y: 0.63 }, { room: 'canteen', x: 40.8, z: 28.1, y: 0.89 },
  { room: 'workshop', x: 18.2, z: 6.3, y: 0.84 }, { room: 'lab', x: 32.9, z: 2.9, y: 0.8 }, { room: 'hall', x: 20.2, z: 14.65, y: 0.63 },
];

// What 2544 can pass itself off as, and where
export const FAKES = [
  { id: 'SchoolChair_01', x: 9.9, z: 25.4, turn: -100 }, { id: 'SchoolDesk_01', x: 9.9, z: 27.8, turn: 180 }, { id: 'wheelchair_01', x: 6.4, z: 17.6, turn: 200 }, { id: 'painted_wooden_nightstand', x: 10.7, z: 16.9, turn: -90 },
  { id: 'plastic_monobloc_chair_01', x: 37.4, z: 24.2, turn: 10 }, { id: 'metal_trash_can', x: 43.2, z: 29.2, turn: 90 }, { id: 'Barrel_01', x: 20.7, z: 7.2, turn: 20 }, { id: 'worn_metal_rack', x: 22.3, z: 2.4, turn: 0 },
  { id: 'GreenChair_01', x: 34.6, z: 6.8, turn: -120 }, { id: 'treasure_chest', x: 25.4, z: 23.6, turn: 170 }, { id: 'Rockingchair_01', x: 19.7, z: 17.3, turn: 130 }, { id: 'garden_gnome', x: 22.05, z: 23.95, turn: 178, s: 1.6 },
  { id: 'wooden_crate_01', x: 40.6, z: 17.8, turn: 30 }, { id: 'Barrel_01', x: 43.3, z: 5.2, turn: 0 }, { id: 'sofa_02', x: 23.6, z: 34, turn: 0 }, { id: 'wheelchair_01', x: 13.6, z: 19.8, turn: 170 }, { id: 'trashbag', x: 24.8, z: 26.5, turn: 70 },
];

export const DUMMIES = [[19.9, 21.9], [27.7, 18.2], [21.9, 6.4], [15.2, 7.6], [31.6, 13.4]];
export const CAMS = [
  { name: '1  Play Hall', x: 29.6, z: 14.4, y: 3.7, to: [21.5, 0.6, 20.5] }, { name: '2  Classroom', x: 11.6, z: 22.4, y: 2.9, to: [6, 0.4, 28] }, { name: '3  Nap Ward', x: 11.6, z: 19.6, y: 2.7, to: [5.5, 0.3, 15] },
  { name: '4  Party Room', x: 34.4, z: 22.4, y: 2.9, to: [40, 0.4, 28.4] }, { name: '5  Stockroom', x: 34.4, z: 17.8, y: 3, to: [40.5, 0.4, 16] }, { name: '6  Workshop', x: 13.4, z: 8.7, y: 3, to: [20, 0.5, 4] },
  { name: '7  Observation', x: 33, z: 8.7, y: 2.9, to: [32, 0.3, 4.4] }, { name: '8  Reception', x: 17.4, z: 35.6, y: 2.9, to: [24, 0.5, 31] },
];
export const DESK = { x: 36.6, z: 34.9 };     // sit here to use the cameras
export const FUSE = { x: 43.6, z: 15.8, y: 1.5 };
export const CRATE = { x: 39.7, z: 2.7 };               // what goes in here gets sold
export const INTERCOM = { x: 39.02, z: 5.9, y: 1.45 };

// Lamps. kind: 'e' emergency (works without power), 'm' mains, 'f' failing mains tube
export const LAMPS = [
  ...[[23, 32.2, 3.1, 'm', 1.1], [18.2, 19.4, 4.2, 'm', 1.4], [27.4, 19.4, 4.2, 'f', 1.4], [5, 26.8, 3.1, 'm', 1.1], [9, 26.8, 3.1, 'f', 1.1], [4.4, 16.5, 2.9, 'f', 0.9], [9, 16.5, 2.9, 'm', 0.9], [37.2, 26.8, 3.1, 'm', 1.1], [41, 26.8, 3.1, 'f', 1.1],
    [36.8, 16.5, 3.3, 'm', 1], [41, 16.5, 3.3, 'f', 1], [34.4, 35, 2.6, 'm', 0.6], [16, 5.5, 3.3, 'm', 1.1], [21, 5.5, 3.3, 'f', 1.1], [34, 5.2, 3.1, 'm', 1], [28.4, 4.4, 3.1, 'f', 0.8], [41.5, 5.5, 3.7, 'm', 1.1],
    [17.5, 11, 2.7, 'm', 0.7], [26, 11, 2.7, 'f', 0.7], [36, 11, 2.7, 'm', 0.7], [14, 17, 2.7, 'f', 0.7], [14, 24, 2.7, 'm', 0.7], [32, 15.6, 2.7, 'm', 0.7], [32, 23, 2.7, 'f', 0.7], [19, 27, 2.7, 'f', 0.7], [27, 27, 2.7, 'm', 0.7]].map(([x, z, y, kind, power]) => ({ x, z, y, kind, power })),
  ...[[23, 29.15, 2.75], [23, 14.15, 3.2], [16.15, 21, 3], [11.85, 24, 2.7], [11.85, 17.4, 2.6], [34.15, 27.6, 2.7], [34.15, 14.3, 2.7], [31.15, 35.8, 2.4], [19.6, 8.85, 2.8], [33.2, 8.85, 2.7], [40.2, 8.85, 2.9], [13.15, 27.6, 2.4], [32.85, 11, 2.4], [20.4, 10.15, 2.4], [43.85, 10.9, 2.4], [32.85, 19.8, 2.4]].map(([x, z, y]) => ({ x, z, y, kind: 'e', power: 0.55 })),
];

// Notes to read. y is the surface they lie on.
export const NOTES = [
  { x: 19.3, z: 31.25, y: 0.8, turn: 80, title: 'Left at the front desk', text: 'You\'re the clearance crew? The wreckers come Monday, so what\'s worth money goes tonight.\n\nTag anything that will sell: clocks, brass, china. Carry it to the sale crate in the loading bay. We need {quota} or nobody gets paid. You\'ll hear what it fetched once you\'re out.\n\nThe front doors lock behind you. Leave by the bay shutter. It needs power: fuse box, Stockroom, east side.\n\nDo NOT count the furniture. I mean it.\n\n– Pat, day shift' },
  { x: 43.35, z: 18.2, y: 1.0, turn: -90, title: 'Stockroom, inside the rack', text: 'Whoever is turning the power back on:\n\nThe pen in Observation is held by an electric lock. When the mains came back after the storm, the lock opened by itself for a second.\n\nA second was enough. We got it back in with a wheelchair and a birthday cake. Please don\'t ask.' },
  { x: 33.9, z: 2.95, y: 0.8, turn: 8, title: 'Observation log, 2544', text: 'Day 3. Repeats any word it hears.\nDay 9. Repeats footsteps.\nDay 16. We counted eleven chairs in here this morning. We own ten.\nDay 17. It breathes, if you watch long enough. It doesn\'t like being watched.\nDay 20. The cameras are not fooled. It only bothers to fool people.\n\n2543 still hasn\'t moved. We think it\'s afraid of its neighbour.\n\n– Dr. A. Wren' },
  { x: 36.95, z: 34.5, y: 0.8, turn: -80, title: 'Taped to the monitor', text: 'CHECK THE CAMERAS BEFORE YOU WALK INTO A ROOM.\n\nOn screen it looks like what it is.\n\nIf it\'s already after you: break its line of sight, THEN get in a cabinet. If it sees the door close, it knows how doors work.' },
  { x: 39.75, z: 6.6, y: 0.0, turn: 40, title: 'Bay door: voice lock', text: 'The shutter opens for Dr. Wren\'s voice and nobody else\'s.\n\nShe recorded four tapes before she stopped coming in. Play all four into the intercom and it should be enough of her to pass.\n\nIt is loud and it is slow. Everything in the building will hear it.' },
  { x: 5.9, z: 24.65, y: 0.89, turn: 170, title: 'A child\'s handwriting', text: 'copycat copycat sitting on the mat\ni said this and he said that\ni sat down and he sat too\nnow there\'s two chairs\nand one is\n\n(the rest has been chewed off)' },
];

// ---------- collision ----------
export const solids = [];
for (const q of PROPS) {
  const s = SIZE[q.id], a = q.turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
  const top = q.y + s[4] * q.s;
  if (q.y > 0.4 || top < 0.24 || q.id === 'football') continue;
  solids.push(box(q, s, c, n));
}
function box(q, s, c, n) {
  const xs = [], zs = [];
  for (const x of [s[0], s[3]]) for (const z of [s[2], s[5]]) { xs.push(q.x + (x * c + z * n) * q.s); zs.push(q.z + (-x * n + z * c) * q.s); }
  const k = 0.06; // props are rarely square to their box
  return { x0: Math.min(...xs) + k, x1: Math.max(...xs) - k, z0: Math.min(...zs) + k, z1: Math.max(...zs) - k };
}
solids.push({ x0: GLASS.x - 0.06, x1: GLASS.x + 0.06, z0: GLASS.z0, z1: GLASS.z1, glass: true }, { x0: 26, x1: GLASS.x, z0: GLASS.z1 - 0.06, z1: GLASS.z1 + 0.06, pen: true });

const near = Array.from({ length: W * H }, () => []);
for (const s of solids) for (let z = Math.max(0, Math.floor(s.z0 - 0.6)); z <= Math.min(H - 1, Math.floor(s.z1 + 0.6)); z++) for (let x = Math.max(0, Math.floor(s.x0 - 0.6)); x <= Math.min(W - 1, Math.floor(s.x1 + 0.6)); x++) near[z * W + x].push(s);

export const world = { penOpen: false, exitOpen: false };
const wall = (x, z) => {
  if (at(x, z)) return false;
  return !(world.exitOpen && z < EXIT.z && z >= 0 && Math.abs(x + 0.5 - EXIT.x) < EXIT.w / 2);
};
const active = (s) => !(s.pen && world.penOpen);

// Push a circle out of walls and furniture
export function collide(o, r) {
  for (let pass = 0; pass < 2; pass++) {
    const cx = Math.floor(o.x), cz = Math.floor(o.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) if (wall(x, z)) push(o, r, x, z, x + 1, z + 1);
    for (const s of near[cz * W + cx] || []) if (active(s)) push(o, r, s.x0, s.z0, s.x1, s.z1);
  }
}
function push(o, r, x0, z0, x1, z1) {
  const px = Math.max(x0, Math.min(o.x, x1)), pz = Math.max(z0, Math.min(o.z, z1)), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d > 1e-6) { o.x = px + dx / d * r; o.z = pz + dz / d * r; return; }
  const out = [o.x - x0, x1 - o.x, o.z - z0, z1 - o.z], m = Math.min(...out), i = out.indexOf(m);
  if (i === 0) o.x = x0 - r; else if (i === 1) o.x = x1 + r; else if (i === 2) o.z = z0 - r; else o.z = z1 + r;
}

// Can you see from a to b? Walls block, furniture does not.
export function sees(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) if (!at(Math.floor(ax + (bx - ax) * i / n), Math.floor(az + (bz - az) * i / n))) return false;
  return true;
}

// ---------- path finding (breadth first; every step costs the same) ----------
const free = new Uint8Array(W * H);
export function buildPaths() {
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    let ok = !!at(x, z);
    if (ok) for (const s of near[z * W + x]) if (active(s) && s.x0 < x + 0.82 && s.x1 > x + 0.18 && s.z0 < z + 0.82 && s.z1 > z + 0.18) ok = false;
    free[z * W + x] = ok ? 1 : 0;
  }
}
buildPaths();
export const walkable = (x, z) => !!free[Math.floor(z) * W + Math.floor(x)];
export function nearestFree(x, z) {
  let best = null, bd = 1e9;
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let j = Math.max(0, cz - 3); j <= Math.min(H - 1, cz + 3); j++) for (let i = Math.max(0, cx - 3); i <= Math.min(W - 1, cx + 3); i++) if (free[j * W + i]) {
    const d = Math.hypot(i + 0.5 - x, j + 0.5 - z) + (sees(x, z, i + 0.5, j + 0.5) ? 0 : 5);
    if (d < bd) { bd = d; best = j * W + i; }
  }
  return best;
}
const from = new Int32Array(W * H);
export function path(ax, az, bx, bz) {
  const a = nearestFree(ax, az), b = nearestFree(bx, bz);
  if (a == null || b == null) return null;
  from.fill(-1); from[b] = b;
  const q = [b];
  for (let i = 0; i < q.length && from[a] < 0; i++) {
    const c = q[i], x = c % W, z = c / W | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz, k = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || !free[k] || from[k] >= 0) continue;
      if (dx && dz && (!free[z * W + nx] || !free[nz * W + x])) continue;
      from[k] = c; q.push(k);
    }
  }
  if (from[a] < 0) return null;
  const out = [];
  for (let c = a; c !== b; c = from[c]) out.push([from[c] % W + 0.5, (from[c] / W | 0) + 0.5]);
  return out;
}
