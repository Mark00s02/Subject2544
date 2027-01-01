// The three buildings, as plain data: rooms, doors, furniture and what lies where. map.js loads one of them at a time.
// An upper floor is a second area of the same grid, UP cells further down, joined by a staircase that exists in both.
import { STORIES } from './stories.js';
import { SIZE } from './sizes.js';
import { town } from './town.js';

export const RISE = 3.4, UP = 40;
// ---------- 1: the toy works. The other two borrow some of its rooms ----------
const ROOMS = {
  lobby:    { name: 'Reception',      at: [17, 29, 28, 35], high: 3.2, wall: 'worn_plaster_wall', floor: 'checkered_pavement_tiles', dado: '#7d3b32', top: '#cdbf9f' },
  hall:     { name: 'Assembly Hall',      at: [16, 14, 29, 24], high: 4.4, wall: 'worn_plaster_wall', floor: 'dirty_carpet', dado: '#3f6d70', top: '#d8c48c' },
  class:    { name: 'Testing Room',      at: [2, 22, 11, 31],  high: 3.2, wall: 'decrepit_wallpaper', floor: 'wood_floor_worn', dado: '#6f7f56', top: '#d9cfae' },
  ward:     { name: 'Sick Bay',       at: [2, 13, 11, 19],  high: 3.0, wall: 'long_white_tiles', floor: 'interior_tiles', dado: '#9fb8ac', top: '#c9c8b8' },
  canteen:  { name: 'Works Canteen',     at: [34, 22, 43, 31], high: 3.2, wall: 'worn_plaster_wall', floor: 'old_linoleum_flooring_01', dado: '#b0632f', top: '#d5b9a0' },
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

const DOORS = [
  [22, 28, 23, 28, 'lobby'], [22, 25, 23, 25, 'hall'], [22, 12, 23, 13, 'hall'], [15, 18, 15, 19, 'hall'], [30, 18, 30, 19, 'hall'],
  [12, 25, 12, 26, 'class'], [12, 15, 12, 16, 'ward'], [5, 20, 6, 21, 'ward'],
  [33, 25, 33, 26, 'canteen'], [33, 15, 33, 16, 'store'], [40, 20, 41, 21, 'store'],
  [29, 33, 30, 34, 'security'], [17, 9, 18, 9, 'workshop'], [30, 9, 31, 9, 'lab'], [41, 9, 42, 9, 'bay'],
];

const EXIT = { x: 41.5, z: 2, w: 3 };          // roller shutter in the bay's north wall
const GLASS = { x: 31.5, z0: 2, z1: 6.5 };        // Observation window; the pen is to its left
const START = { x: 23, z: 34.3, yaw: 0 };
const PEN = { x: 28.6, z: 4 };                  // where 2544 waits
const OTHER = { x: 27.2, z: 3.2 };

// Furniture: model, x, z, turn in degrees (0 faces +z), height off the floor, scale
const p = (id, x, z, turn = 0, y = 0, s = 1) => ({ id, x, z, turn, y, s });
const chairs = (id, list) => list.map(([x, z, t]) => p(id, x, z, t));
const PROPS = [
  // Reception
  p('metal_office_desk', 19.4, 31.6, 90), p('GreenChair_01', 18, 31.4, 100), p('desk_lamp_arm_01', 19.5, 30.95, 60, 0.88), p('rubber_duck_toy', 19.5, 32.3, 70, 0.79),
  p('portable_cassette_player', 19.6, 31.7, 60, 0.85), p('sofa_02', 26.6, 35.3, 180), p('WoodenTable_01', 26.6, 33.8, 4), p('GothicCabinet_01', 28.35, 30.4, -90),
  p('WetFloorSign_01', 21.2, 30.4, 25), p('standing_chalkboard_01', 25.3, 29.75, -12), p('concrete_cat_statue', 27.1, 33.8, 20, 0.55), p('metal_trash_can', 18.2, 34.9, 90), p('Barrel_01', 17.5, 29.6),
  // Assembly Hall: the toys are bigger than you
  p('horse_statue_01', 23, 19.4, 30, 0, 11), p('rubber_duck_toy', 17.6, 15.5, 60, 0, 4.6), p('rubber_duck_toy', 28.4, 23.4, -140, 0, 3.4), p('carved_wooden_elephant', 27.9, 15.7, -60, 0, 14),
  p('treasure_chest', 20.2, 14.6, 5), p('garden_gnome', 19, 23.9, 170, 0, 1.6), p('garden_gnome', 20, 24.1, 185, 0, 1.6), p('garden_gnome', 21, 23.95, 172, 0, 1.6),
  p('Rockingchair_01', 18.4, 20.6, 100, -0.1), p('round_wooden_table_01', 26.6, 20.4, 15, 0, 0.8), p('boombox', 26.6, 20.4, -100, 0.8), p('GothicCabinet_01', 16.7, 22.6, 90), p('GothicCabinet_01', 29.3, 16.9 + 4.6, -90),
  p('sofa_02', 25.9, 14.6, 0), p('football', 21.4, 21.8, 40), p('Shelf_01', 17.6, 14.2, 0), p('Shelf_01', 18.7, 14.2, 0),
  ...chairs('painted_wooden_chair_01', [[25.5, 20.6, 80], [27.2, 21.5, 200], [26.9, 19.3, -10]]),
  // Classroom
  ...[3.6, 5.8, 8].flatMap((x) => [24.6, 26.7, 28.8].flatMap((z) => [p('SchoolDesk_01', x, z, 180), p('SchoolChair_01', x + 0.05, z - 0.75, (x * 37 + z * 13) % 24 - 12)])),
  p('standing_chalkboard_01', 4.4, 31.3, 172), p('standing_chalkboard_01', 5.7, 31.35, 184), p('ClassicConsole_01', 8.4, 31.3, 180), p('television_02', 8.1, 31.3, 176, 0.95), p('Shelf_01', 2.2, 26, 90), p('Shelf_01', 2.2, 27.2, 90),
  p('GothicCabinet_01', 11.25, 29.6, -90), p('painted_wooden_shelves', 10.7, 22.3, 0), p('garden_gnome', 11.4, 31.4, -140), p('cardboard_box_01', 2.7, 30.9, 30), p('cardboard_box_01', 2.7, 30.85, 12, 0.34),
  // Sick Bay
  ...[3.3, 6.2, 9.1].map((x) => p('vintage_day_bed', x, 13.6, 0)), p('painted_wooden_nightstand', 4.75, 13.4), p('painted_wooden_nightstand', 7.65, 13.4), p('painted_wooden_nightstand', 10.6, 13.4),
  p('wheelchair_01', 9.6, 18.4, -150), p('wheelchair_01', 3.2, 16.4, 60), p('vintage_crutches_01', 11.7, 18.6, -90), p('GothicCabinet_01', 2.7, 18.6, 90), p('medical_box', 7.65, 13.4, 5, 0.62), p('industrial_storage_cart', 8, 19.2, 0, 0, 0.8), p('chemistry_set', 8, 19.2, 0, 1.1, 0.9),
  // Works Canteen
  p('dining_table', 37.2, 27.4, 90), p('dining_table', 40.8, 27.4, 90), p('strawberry_chocolate_cake', 37.2, 27.7, 10, 0.88, 1.5), p('tea_set_01', 40.8, 27.2, 90, 0.88),
  ...chairs('plastic_monobloc_chair_01', [[36.1, 26.7, 90], [36, 28.1, 84], [38.3, 26.8, -90], [38.35, 28, -97], [39.7, 26.7, 92], [39.65, 28, 88], [41.95, 26.8, -88], [42, 28.1, -80]]),
  p('electric_stove', 35, 31.6, 180), p('electric_stove', 35.6, 31.6, 180), p('painted_wooden_cabinet', 36.8, 31.6, 180), p('vintage_microwave', 36.8, 31.6, 180, 1.18, 0.6), p('GothicCabinet_01', 43.35, 24, -90), p('metal_trash_can', 43.1, 30.6, 90), p('trashbag', 42.2, 31.4, 40), p('trashbag', 41.6, 31.5, 200), p('Television_01', 39, 31.4, 180, 0.76), p('painted_wooden_table', 39.2, 31.4, 0, 0, 0.8), p('boombox', 39.8, 31.4, 175, 0.77),
  // Stockroom
  ...[35.4, 36.6, 37.8].map((x) => p('steel_frame_shelves_01', x, 13.4, 0, 0, 0.1)), p('worn_metal_rack', 43.4, 18.2, -90), p('hand_truck', 38.8, 19.2, 190), p('wooden_crate_01', 35, 19.4, 0), p('wooden_crate_01', 35.1, 19.4, 8, 0.35), p('wooden_crate_01', 36.2, 19.35, 95),
  p('cardboard_box_01', 35.4, 13.4, 10, 0.86), p('cardboard_box_01', 36.6, 13.4, 80, 1.3), p('plastic_crate_01', 37.8, 13.4, 0, 0.44), p('plastic_crate_01', 37.8, 13.4, 0, 0.86), p('cardboard_box_01', 37.7, 13.45, 0, 1.3), p('Barrel_01', 43.4, 13.6), p('Barrel_01', 42.7, 13.5, 80), p('power_box_01', 43.945, 15.8, -90, 1.5), p('GothicCabinet_01', 40.2, 13.65, 0), p('cardboard_box_01', 38, 16.6, 30), p('cardboard_box_01', 38.45, 16.75, 75),
  // Security
  p('metal_office_desk', 37.3, 34.9, -90), p('Television_01', 37.45, 34.3, -78, 0.79), p('television_02', 37.5, 34.95, -90, 0.79), p('television_02', 37.45, 35.5, -104, 0.79), p('GreenChair_01', 36.1, 34.9, 70), p('GothicCabinet_01', 32, 36.4, 180), p('desk_lamp_arm_01', 37.2, 35.85, -120, 0.88), p('korean_fire_extinguisher_01', 32.7, 33.25, 0), p('vintage_suitcase', 34.8, 36.6, 180),
  // Workshop
  p('painted_wooden_table', 15.2, 2.75, 0, 0, 0.86), p('drill_press_01', 14.6, 2.6, 0, 0.83, 0.8), p('metal_tool_chest', 23.55, 3.2, -90), p('worn_metal_rack', 21, 2.4, 0), p('worn_metal_rack', 19.8, 2.4, 0), p('painted_wooden_table', 18.2, 5.6, 90, 0, 0.86), p('sledgehammer_01', 23.8, 4.4, 0, 0.76),
  p('concrete_cat_statue', 20.9, 2.4, 10, 0.42, 1.3), p('concrete_cat_statue', 19.6, 2.4, -14, 0.95, 1.3), p('concrete_cat_statue', 20, 2.4, 6, 0.95, 1.3), p('concrete_cat_statue', 21.2, 2.4, 0, 1.48, 1.3), p('GothicCabinet_01', 13.7, 6.6, 90), p('trashbag', 22.9, 8.4, 0), p('wooden_crate_01', 21.6, 8.4, 5), p('hand_truck', 13.5, 8.3, 130), p('WoodenTable_02', 17, 5.4, 0),
  // Observation
  p('metal_office_desk', 33.6, 2.7, 0), p('chemistry_set', 33.5, 2.7, 0, 0.79), p('vintage_microscope', 34.3, 2.75, 20, 0.79), p('GreenChair_01', 34.6, 4.1, 150), p('vintage_video_camera', 32.4, 5.6, -90, 1.02, 1.6), p('WoodenTable_02', 32.4, 5.6, 0, 0, 2.4), p('industrial_storage_cart', 36.2, 5.2, -90, 0, 0.9), p('medical_box', 36.2, 5.2, -80, 1.24), p('GothicCabinet_01', 36.3, 7.6, -90), p('wheelchair_01', 27.2, 7.7, 100),
  // Loading Bay
  p('wooden_crate_01', 39.7, 2.7, 90), p('wooden_crate_01', 39.7, 2.7, 82, 0.35), p('Barrel_01', 39.5, 4.1), p('trashbag', 39.5, 8.3, 10), p('GothicCabinet_01', 43.5, 4.5, -90), p('GothicCabinet_01', 43.5, 6.5, -90),
  // Corridors
  p('korean_fire_extinguisher_01', 13.3, 22.4, 90), p('wheelchair_01', 14.4, 12.8, -40), p('WetFloorSign_01', 26.4, 10.7, 60), p('metal_trash_can', 31.4, 22.3, 90), p('cardboard_box_01', 28.6, 26.3, 20), p('SchoolChair_01', 32.5, 20.3, -90), p('korean_fire_extinguisher_01', 36.5, 10.25, 0), p('trashbag', 16.2, 26.4, 0),
];

// Tapes: one place per room, four rooms are drawn each game
const TAPE_SPOTS = [
  { room: 'class', x: 5.8, z: 26.7, y: 0.89 }, { room: 'ward', x: 4.75, z: 13.4, y: 0.63 }, { room: 'canteen', x: 40.8, z: 28.1, y: 0.89 },
  { room: 'workshop', x: 18.2, z: 6.3, y: 0.84 }, { room: 'lab', x: 32.9, z: 2.9, y: 0.8 }, { room: 'hall', x: 20.2, z: 14.65, y: 0.63 },
];

// What 2544 can pass itself off as, and where
const FAKES = [
  { id: 'SchoolChair_01', x: 9.9, z: 25.4, turn: -100 }, { id: 'SchoolDesk_01', x: 9.9, z: 27.8, turn: 180 }, { id: 'wheelchair_01', x: 6.4, z: 17.6, turn: 200 }, { id: 'painted_wooden_nightstand', x: 10.7, z: 16.9, turn: -90 },
  { id: 'plastic_monobloc_chair_01', x: 37.4, z: 24.2, turn: 10 }, { id: 'metal_trash_can', x: 43.2, z: 29.2, turn: 90 }, { id: 'Barrel_01', x: 20.7, z: 7.2, turn: 20 }, { id: 'worn_metal_rack', x: 22.3, z: 2.4, turn: 0 },
  { id: 'GreenChair_01', x: 34.6, z: 6.8, turn: -120 }, { id: 'treasure_chest', x: 25.4, z: 23.6, turn: 170 }, { id: 'Rockingchair_01', x: 19.7, z: 17.3, turn: 130 }, { id: 'garden_gnome', x: 22.05, z: 23.95, turn: 178, s: 1.6 },
  { id: 'wooden_crate_01', x: 40.6, z: 17.8, turn: 30 }, { id: 'Barrel_01', x: 43.4, z: 8.4, turn: 0 }, { id: 'sofa_02', x: 23.6, z: 34, turn: 0 }, { id: 'wheelchair_01', x: 13.6, z: 19.8, turn: 170 }, { id: 'trashbag', x: 24.8, z: 26.5, turn: 70 },
];

const DUMMIES = [[19.9, 21.9], [27.7, 18.2], [21.9, 6.4], [15.2, 7.6], [31.6, 13.4]];
const CAMS = [
  { x: 29.6, z: 14.4, y: 3.7, to: [21.5, 0.6, 20.5] }, { x: 11.6, z: 22.4, y: 2.9, to: [6, 0.4, 28] }, { x: 11.6, z: 19.6, y: 2.7, to: [5.5, 0.3, 15] },
  { x: 34.4, z: 22.4, y: 2.9, to: [40, 0.4, 28.4] }, { x: 34.4, z: 17.8, y: 3, to: [40.5, 0.4, 16] }, { x: 13.4, z: 8.7, y: 3, to: [20, 0.5, 4] },
  { x: 33, z: 8.7, y: 2.9, to: [32, 0.3, 4.4] }, { x: 17.4, z: 35.6, y: 2.9, to: [24, 0.5, 31] },
  { x: 43.6, z: 10.3, y: 2.5, to: [30, 0.4, 11.3] }, { x: 14.7, z: 27.6, y: 2.5, to: [13.8, 0.4, 16] }, { x: 31.3, z: 27.6, y: 2.5, to: [32.2, 0.4, 16] }, { x: 15.3, z: 27.7, y: 2.5, to: [26, 0.4, 26.8] }, { x: 39.4, z: 8.6, y: 3.2, to: [42.2, 0.5, 3.5] },
];
const DESK = { x: 36.6, z: 34.9 };     // sit here to use the cameras
const FUSE = { x: 43.6, z: 15.8, y: 1.5 };
const CRATE = { x: 39.7, z: 2.7 };               // what goes in here gets sold
const INTERCOM = { x: 39.02, z: 5.9, y: 1.45 };

// Lamps. kind: 'e' emergency (works without power), 'm' mains, 'f' failing mains tube
const LAMPS = [
  ...[[23, 32.2, 3.1, 'm', 1.1], [18.2, 19.4, 4.2, 'm', 1.4], [27.4, 19.4, 4.2, 'f', 1.4], [5, 26.8, 3.1, 'm', 1.1], [9, 26.8, 3.1, 'f', 1.1], [4.4, 16.5, 2.9, 'f', 0.9], [9, 16.5, 2.9, 'm', 0.9], [37.2, 26.8, 3.1, 'm', 1.1], [41, 26.8, 3.1, 'f', 1.1],
    [36.8, 16.5, 3.3, 'm', 1], [41, 16.5, 3.3, 'f', 1], [34.4, 35, 2.6, 'm', 0.6], [16, 5.5, 3.3, 'm', 1.1], [21, 5.5, 3.3, 'f', 1.1], [34, 5.2, 3.1, 'm', 1], [28.4, 4.4, 3.1, 'f', 0.8], [41.5, 5.5, 3.7, 'm', 1.1],
    [17.5, 11, 2.7, 'm', 0.7], [26, 11, 2.7, 'f', 0.7], [36, 11, 2.7, 'm', 0.7], [14, 17, 2.7, 'f', 0.7], [14, 24, 2.7, 'm', 0.7], [32, 15.6, 2.7, 'm', 0.7], [32, 23, 2.7, 'f', 0.7], [19, 27, 2.7, 'f', 0.7], [27, 27, 2.7, 'm', 0.7]].map(([x, z, y, kind, power]) => ({ x, z, y, kind, power })),
  ...[[23, 29.15, 2.75], [23, 14.15, 3.2], [16.15, 21, 3], [11.85, 24, 2.7], [11.85, 17.4, 2.6], [34.15, 27.6, 2.7], [34.15, 14.3, 2.7], [33.6, 33.15, 2.3], [19.6, 8.85, 2.8], [33.2, 8.85, 2.7], [40.2, 8.85, 2.9], [13.15, 27.6, 2.4], [32.85, 10.15, 2.4], [20.4, 10.15, 2.4], [43.85, 10.9, 2.4], [32.85, 19.8, 2.4]].map(([x, z, y]) => ({ x, z, y, kind: 'e', power: 0.55 })),
];

// Notes to read. y is the surface they lie on.
const NOTES = [
  { x: 19.3, z: 31.25, y: 0.8, turn: 80, title: 'Left at the front desk', text: 'You\'re the clearance crew? The wreckers come Monday, so what\'s worth money goes tonight.\n\nTag anything that will sell: clocks, brass, china. Carry it to the sale crate in the loading bay. We need {quota} or nobody gets paid. You\'ll hear what it fetched once you\'re out.\n\nThe front doors lock behind you. Leave by the bay shutter. It needs power: fuse box, {fuse}. Do that FIRST. Nobody works in the dark in there. Don\'t ask me about the Doctor.\n\nDo NOT count the furniture. I mean it.\n\n– Pat, day shift' },
  { x: 43.35, z: 18.2, y: 1.0, turn: -90, title: 'Stockroom, inside the rack', text: 'Whoever is turning the power back on:\n\nThe pen in Observation is held by an electric lock. When the mains came back after the storm, the lock opened by itself for a second.\n\nA second was enough. We got it back in with a wheelchair and a birthday cake. Please don\'t ask.' },
  { x: 33.9, z: 2.95, y: 0.8, turn: 8, title: 'Observation log, 2544', text: 'Day 3. Repeats any word it hears.\nDay 9. Repeats footsteps.\nDay 16. We counted eleven chairs in here this morning. We own ten.\nDay 17. It breathes, if you watch long enough. It doesn\'t like being watched.\nDay 20. The cameras are not fooled. It only bothers to fool people.\n\n2543 still hasn\'t moved. We think it\'s afraid of its neighbour.\n\n– Dr. A. Wren' },
  { x: 36.95, z: 34.5, y: 0.8, turn: -80, title: 'Taped to the monitor', text: 'CHECK THE CAMERAS BEFORE YOU WALK INTO A ROOM.\n\nOn screen it looks like what it is.\n\nIf it\'s already after you: break its line of sight, THEN get in a cabinet. If it sees the door close, it knows how doors work.' },
  { x: 39.75, z: 6.6, y: 0.0, turn: 40, title: 'Bay door: voice lock', text: 'The shutter opens for Dr. Wren\'s voice and nobody else\'s.\n\nHe recorded four tapes before he stopped coming up from his table. Play all four into the intercom and it should be enough of him to pass.\n\nIt is loud and it is slow. Everything in the building will hear it.' },
  { x: 5.9, z: 24.65, y: 0.89, turn: 170, title: 'A child\'s handwriting', text: 'copycat copycat sitting on the mat\ni said this and he said that\ni sat down and he sat too\nnow there\'s two chairs\nand one is\n\n(the rest has been chewed off)' },
  { x: 32.2, z: 2.7, y: 0, turn: 30, title: 'Dr. Wren\'s notebook', text: '' }, // each building has its own page: stories.js
];

// What can be tagged: x, z, height of the surface
const SPOTS = [
  [26, 33.8, 0.56], [28.3, 34.2, 0], [26.22, 20.4, 0.81], [24.4, 16.3, 0], [19.2, 16.9, 0], [28.6, 19.4, 0], [3.6, 24.6, 0.89], [8, 28.8, 0.89], [8.9, 31.25, 0.96],
  [10.6, 13.4, 0.63], [2.5, 15.2, 0], [37.2, 26.6, 0.88], [40.8, 26.5, 0.88], [42.9, 22.8, 0], [35, 31.5, 0.87], [36.2, 19.35, 0.34], [42.6, 19.1, 0], [42.7, 13.5, 0.87],
  [33.4, 33.5, 0], [15.75, 2.75, 0.83], [18.2, 5, 0.83], [23.5, 3.2, 0.66], [16, 8.3, 0], [30.2, 2.7, 0], [35.2, 8.3, 0], [43.3, 2.6, 0], [14.3, 23.4, 0], [28.6, 10.6, 0], [32.4, 22, 0], [19.6, 27.6, 0],
];
// Pictures: x, z, turn, which one, width, height
const PICS = [[17.04, 33.6, 90, 0, 0.85], [20.2, 29.04, 0, 3, 1.1], [28.96, 32.4, -90, 1, 0.85], [15.04 - 0.02, 21.6, -90 + 180 - 180, 2, 0.95], [13.04, 14.4, 90, 0, 0.7], [30.96 + 0.08, 24.2, 90, 1, 0.75], [32.96, 13.6, -90, 2, 0.95], [2.04, 24.2, 90, 2, 1], [11.96, 23.6, -90, 0, 0.75], [34.04, 29.4, 90, 1, 0.8], [43.96, 28.4, -90, 0, 0.85], [24.6, 27.96, 180, 2, 1], [20, 26.04, 0, 1, 0.75], [38, 11.96, 180, 3, 1.1], [15.6, 10.04, 0, 0, 0.75], [31.04, 35.4, 90, 3, 0.8, 1.6]];

// ---------- tools for the rest ----------
const R90 = { n: 0, s: 180, w: 90, e: -90 };
// How a room is dressed: wall, floor, colour below and above the line
const dress = (wall, floor, dado, top) => ({ wall, floor, dado, top });
const HALLWAY = dress('worn_plaster_wall', 'old_linoleum_flooring_01', '#4d6157', '#c9bea2');

function plan(id, name, about) {
  const b = { id, name, about, ROOMS: {}, DOORS: [], PROPS: [], TAPE_SPOTS: [], FAKES: [], DUMMIES: [], CAMS: [], LAMPS: [], NOTES: [], SPOTS: [], PICS: [], MURALS: [], SIGNS: [], CLOCKS: [], ALARMS: [], AT: {}, STAIRS: null };
  // A new room. `fill` gets a kit that measures u from the west wall and v from the north wall, in metres
  b.room = (key, title, at, high, look, fill = () => {}, more = {}) => {
    b.ROOMS[key] = { name: title, at, high, ...look, ...more }; b.AT[key] ||= [at[0], at[1]]; // scenes in a room of its own are measured from its corner
    fill(kit(key));
  };
  const kit = (key) => {
    const { at, high, way } = b.ROOMS[key], [X, Z] = at, R = at[2] + 1, D = at[3] + 1, add = (q) => b.PROPS.push(q);
    const by = (side) => (m, t, y = 0, s = 1) => { const back = -SIZE[m][2] * s + (y > 0.4 ? 0.005 : 0.04); // what hangs touches the wall, what stands does not
      add(p(m, side === 'w' ? X + back : side === 'e' ? R - back : X + t, side === 'n' ? Z + back : side === 's' ? D - back : Z + t, R90[side], y, s)); };
    return { n: by('n'), s: by('s'), w: by('w'), e: by('e'), m: (m, u, v, turn = 0, y = 0, s = 1) => add(p(m, X + u, Z + v, turn, y, s)), wide: R - X, deep: D - Z,
      lamp: (u, v, kind = 'm', power = 1) => b.LAMPS.push({ x: X + u, z: Z + v, y: b.ROOMS[key].light?.[2] === 0 ? 3.45 : high - 0.1, kind, power }), red: (u, v) => b.LAMPS.push({ x: X + u, z: Z + v, y: Math.min(2.7, high - 0.4), kind: 'e', power: 0.55 }),
      tape: (u, v, y) => b.TAPE_SPOTS.push({ room: key, x: X + u, z: Z + v, y }), loot: (...l) => l.forEach(([u, v, y]) => b.SPOTS.push([X + u, Z + v, y || 0])), dummy: (u, v) => b.DUMMIES.push([X + u, Z + v]),
      fake: (m, u, v, turn, s) => b.FAKES.push({ id: m, x: X + u, z: Z + v, turn, ...(s ? { s } : {}) }), cam: (u, v, to) => b.CAMS.push({ x: X + u, z: Z + v, y: high - 0.3, to: [X + to[0], 0.4, Z + to[1]] }), note: (u, v, y, turn, title, text) => b.NOTES.push({ x: X + u, z: Z + v, y, turn, title, text }),
      pic: (side, t, i, w = 0.85) => b.PICS.push([side === 'w' ? X + 0.04 : side === 'e' ? R - 0.04 : X + t, side === 'n' ? Z + 0.04 : side === 's' ? D - 0.04 : Z + t, R90[side], i, w]), clock: (side, t) => b.CLOCKS.push({ x: side === 'w' ? X + 0.03 : side === 'e' ? R - 0.03 : X + t, z: side === 'n' ? Z + 0.03 : side === 's' ? D - 0.03 : Z + t, turn: R90[side], y: 2.4 }),
      // a shop that is shut: shutter, and its name above
      shop: (side, t, name, graffiti) => { const s = way ? 1.1 : 1.15; by(side)(graffiti ? 'shutter_win_g' : 'shutter_win', t, 0, s); b.SIGNS.push([side === 'w' ? X + 0.03 : side === 'e' ? R - 0.03 : X + t, side === 'n' ? Z + 0.03 : side === 's' ? D - 0.03 : Z + t, way ? 2.36 : 2.5, R90[side], name]); } };
  };
  // Changes a room that is there already: takes models out by name, puts others in
  b.fit = (key, { drop = [], fill, plain, bright = 1, ...more }) => {
    const [x0, z0, x1, z1] = b.ROOMS[key].at, here = (x, z) => x > x0 && x < x1 + 1 && z > z0 && z < z1 + 1;
    Object.assign(b.ROOMS[key], more); b.PROPS = b.PROPS.filter((q) => !(drop.includes(q.id) && here(q.x, q.z))); b.LAMPS = b.LAMPS.map((l) => l.kind !== 'e' && here(l.x, l.z) ? { ...l, power: l.power * bright } : l); if (plain) b.MURALS = b.MURALS.filter(([x, z]) => !here(x, z));
    fill?.(kit(key));
  };
  b.way = (key, title, at, fill, look = HALLWAY) => b.room(key, title, at, 2.8, look, fill, { way: true });
  // A room of the toy works, moved here with everything in it
  b.take = (key, dx, dz, more = {}) => {
    const r = ROOMS[key], [x0, z0, x1, z1] = r.at, here = (x, z) => x > x0 - 0.3 && x < x1 + 1.3 && z > z0 - 0.3 && z < z1 + 1.3, to = { PROPS, TAPE_SPOTS, FAKES, LAMPS, NOTES, CLOCKS, ALARMS };
    b.ROOMS[key] = { ...r, at: [x0 + dx, z0 + dz, x1 + dx, z1 + dz] }; b.AT[key] = [dx, dz];
    for (const [k, list] of Object.entries(to)) for (const q of list) if (here(q.x, q.z)) b[k].push({ ...q, x: q.x + dx, z: q.z + dz });
    for (const c of CAMS) if (here(c.x, c.z)) b.CAMS.push({ ...c, x: c.x + dx, z: c.z + dz, to: [c.to[0] + dx, c.to[1], c.to[2] + dz] });
    for (const [k, list] of Object.entries({ DUMMIES, SPOTS, PICS, MURALS })) for (const [x, z, ...q] of list) if (here(x, z)) b[k].push([x + dx, z + dz, ...q]);
    b.fit(key, more);
  };
  // Stairs: 5 wide, 8 deep. Up on the east side, a landing at the north end, up again on the west side. Exists on both floors
  b.stairs = (x, z) => {
    b.STAIRS = { x, z }; const look = { ...dress('worn_plaster_wall', 'dark_wooden_planks', '#6d6350', '#c9bea2'), stair: true };
    b.ROOMS.stair = { name: 'Stairs', at: [x, z, x + 4, z + 7], high: 6.2, ...look }; b.ROOMS.stairUp = { name: 'Stairs', at: [x, z + UP, x + 4, z + 7 + UP], high: 2.8, ...look };
    for (const [dz, y] of [[0, 0], [UP, -RISE]]) b.LAMPS.push({ x: x + 2.5, z: z + 1.2 + dz, y: y + 5.6, kind: 'm', power: 1.1 }, { x: x + 2.5, z: z + 0.15 + dz, y: y + 3.9, kind: 'e', power: 0.55 });
    b.CAMS.push({ x: x + 4.6, z: z + 0.4, y: 4.4, to: [x + 3.8, 0.4, z + 7] });
  };
  b.done = (fuse) => {
    const [bx] = b.AT.bay, [lx, lz] = b.AT.lab, [sx, sz] = b.AT.security, [fx, fz] = b.AT.lobby, [wx, wz] = b.AT.west, [hx, hz] = b.AT.hall, move = (o, x, z) => ({ ...o, x: o.x + x, z: o.z + z });
    Object.assign(b, { EXIT: move(EXIT, bx, 0), CRATE: move(CRATE, bx, 0), INTERCOM: move(INTERCOM, bx, 0), GLASS: { x: GLASS.x + lx, z0: GLASS.z0 + lz, z1: GLASS.z1 + lz, x0: 26 + lx }, PEN: move(PEN, lx, lz), OTHER: move(OTHER, lx, lz), FAR: { x: 28.5 + lx, z: 7.4 + lz },
      DESK: move(DESK, sx, sz), START: move(START, fx, fz), CALL: { x: 14 + wx, z: 17.5 + wz }, BOX: { x: 23 + hx, z: 19.4 + hz } });
    b.STORY = STORIES[id]; b.NOTES = b.NOTES.map((n) => { const m = { ...n, ...b.STORY.notes[n.title] }; return { ...m, text: m.text.replace('{fuse}', fuse) }; });
    b.CAMS = b.CAMS.map((c, i) => { const at = Object.values(b.ROOMS).find(({ at: a }) => c.x >= a[0] && c.x <= a[2] + 1 && c.z >= a[1] && c.z <= a[3] + 1); return { ...c, name: `${i + 1}  ${at.name}` }; });
    b.W = 46; b.H = Math.max(...Object.values(b.ROOMS).map((r) => r.at[3])) > UP ? 38 + UP : 38; return b;
  };
  return b;
}
const CLOCKS = [{ x: 23, z: 29.05, y: 2.75, turn: 0 }, { x: 7.5, z: 31.95, y: 2.5, turn: 180 }], ALARMS = [{ x: 12.98, z: 21.4, turn: 90 }, { x: 32.97, z: 17.8, turn: -90 }];
const MURALS = [[26.8, 14.02, 2.7, 0, 5.4], [38, 31.98, 2.1, 180, 4.2]]; // x, z, height, turn, width

// ---------- rooms that are new. Walls keep clear of the doors of every building that uses them ----------
const dolls = (k) => {
  k.n('GothicCabinet_01', 1.15); k.n('Shelf_01', 6.3); k.n('Shelf_01', 7.4); k.n('drawer_cabinet', 8.8);
  for (const [u, y, t] of [[6.1, 0.42, 8], [6.5, 0.42, -12], [7.2, 0.42, 4], [7.6, 1.28, -8], [6.3, 1.28, 10]]) k.m('concrete_cat_statue', u, 0.2, t, y, 1.1);
  k.m('round_wooden_table_01', 4, 4.6, 20, 0, 0.75); k.m('tea_set_01', 4, 4.55, 30, 0.75, 0.6);
  for (const [u, v, t] of [[3.05, 4.3, 78], [4.3, 5.6, 190], [4.95, 4.2, -70]]) { k.m('painted_wooden_chair_01', u, v, t); k.m('garden_gnome', u, v, t, 0.46, 0.85); }
  k.s('GothicCommode_01', 3.6); k.m('horse_statue_01', 3.4, k.deep - 0.35, 160, 1.21, 2); k.s('painted_wooden_shelves', 0.6); k.s('treasure_chest', 1.7); k.m('rubber_duck_toy', 8.9, k.deep - 1, -140, 0, 3.2); k.m('football', 6.6, 3.1, 30); k.w('Rockingchair_01', 6, -0.1);
  k.lamp(2.8, 3.6); k.lamp(7.4, 4.4, 'f'); k.red(0.15, 2.4); k.tape(4.15, k.deep - 0.3, 1.21); k.loot([1.7, k.deep - 0.3, 0.62], [9.4, 5.4, 0], [2.7, 0.6, 0]); k.cam(k.wide - 0.4, 0.4, [3.4, 5]); k.pic('w', 1.6, 3, 1); k.pic('n', 5.4, 1, 0.7);
  k.fake('garden_gnome', 8.2, 5.3, -60, 1.6); k.fake('painted_wooden_chair_01', 6.2, 5.6, 150);
};
const archive = (k) => {
  for (const u of [0.8, 2.25, 3.7, 5.15, 6.6]) k.n('wooden_bookshelf_worn', u);
  for (const [u, y] of [[0.8, 0.95], [2.2, 0.62], [3.8, 1.26], [5.2, 0.95], [6.5, 0.62]]) k.m('cardboard_box_01', u, 0.35, 90, y, 0.8);
  k.n('GothicCabinet_01', 8.95); k.m('drawer_cabinet', 2.6, 3.7, 0); k.m('drawer_cabinet', 3.8, 3.7, 0); k.m('wooden_display_shelves_01', 6.8, 3.7, 0); k.w('worn_metal_rack', 5.2); k.w('worn_metal_rack', 6.2);
  k.s('metal_office_desk', 7.6); k.m('desk_lamp_arm_01', 6.9, k.deep - 0.4, 150, 0.88); k.m('GreenChair_01', 7.7, k.deep - 1.4, 20); k.s('cardboard_box_01', 1.2); k.m('cardboard_box_01', 1.22, k.deep - 0.3, 170, 0.34); k.s('vintage_suitcase', 2.4);
  k.lamp(2.4, 2.4); k.lamp(7.4, 4.4, 'f'); k.red(5.6, k.deep - 0.15); k.tape(8.1, k.deep - 0.5, 0.8); k.loot([7.4, k.deep - 0.45, 0.79], [9.5, 6.9, 0], [5.2, 2.2, 0]); k.cam(0.4, k.deep - 0.4, [6, 2.6]); k.pic('e', 6.6, 0, 0.75); k.clock('s', 5.6);
  k.fake('vintage_suitcase', 5.2, 5.4, 60); k.fake('GreenChair_01', 1.5, 2.2, 140);
};
const brindle = (k) => {
  k.n('vintage_cabinet_01', 1.4); k.n('vintage_grandfather_clock_01', 3.2); k.m('dining_table', 5.6, 2.6, 0); k.m('ArmChair_01', 5.6, 1.4, 4); k.m('desk_lamp_arm_01', 6.4, 2.6, 200, 0.94); k.m('ArmChair_01', 4.6, 4.5, 165); k.m('ArmChair_01', 6.6, 4.6, 200);
  k.n('GothicCommode_01', 8.6); k.m('marble_bust_01', 8.6, 0.35, 0, 1.21, 1.2); k.e('GothicCabinet_01', 3.4); k.m('gothic_statue', 8.7, 6.3, -135); k.s('wooden_bookshelf_worn', 1); k.s('wooden_bookshelf_worn', 2.45); k.m('chinese_screen_panels', 4.6, 7.2, 172); k.w('ornate_mirror_01', 2.1, 1.7, 1.4);
  k.lamp(2.6, 3.4); k.lamp(7, 4.4, 'f'); k.red(5.6, k.deep - 0.15); k.tape(5.1, 2.7, 0.89); k.loot([5.95, 2.75, 0.87], [8.25, 0.35, 1.21], [0.5, 2.6, 0]); k.cam(0.4, k.deep - 0.4, [6.4, 2.6]); k.pic('n', 5.6, 0, 1.1); k.pic('e', 1.4, 2, 0.8);
  k.note(5.4, 2.35, 0.88, 12, 'Mr. Brindle, dictated', 'To the board.\n\nYou ask why Copycat costs more than the rest of the catalogue together. A doll says one sentence. Ours listens.\n\nDr. Wren says it has begun to answer before it is spoken to. I call that good service.\n\nPlease stop sending the children\'s letters up here. I know what they say. They all say the same thing now.');
  k.fake('ArmChair_01', 2.2, 5.2, 60);
};
const dorm = (k) => {
  for (const u of [0.7, 2.7, 7.1, 9.1]) { k.n('old_bed_frame', u); if (u > 1) k.s('old_bed_frame', u); }
  for (const [u, v, t] of [[1.7, 0.85, 0], [8.1, 0.85, 0], [8.1, k.deep - 0.85, 180]]) k.m('painted_wooden_nightstand', u, v, t); k.s('GothicCabinet_01', 1.15); k.m('vintage_suitcase', 3.8, 1.5, 80); k.m('Rockingchair_01', 6.1, 5.2, -150, -0.1); if (k.wide > 11) { k.n('GothicCommode_01', 11); k.s('drawer_cabinet', 11.1); }
  k.lamp(2.6, 4); k.lamp(7.6, 4, 'f'); k.red(3.6, 0.15); k.tape(1.7, 0.9, 0.63); k.loot([8.1, 0.9, 0.62], [8.1, k.deep - 0.9, 0.62], [9.4, 3.6, 0]); k.cam(k.wide - 0.4, 0.4, [3, 5]); k.pic('w', 2.4, 1, 0.8); k.pic('e', 5.8, 2, 0.8);
  k.fake('old_bed_frame', 4.2, 4.4, 90); k.fake('painted_wooden_nightstand', 9.5, 5.2, -90); k.dummy(6.2, 6.9);
};
const offices = (k) => {
  for (const [u, v] of [[2.2, 2.2], [7.6, 2.2], [2.2, 5.9], [7.6, 5.9]]) { k.m('metal_office_desk', u, v, 0); k.m('GreenChair_01', u + 0.1, v - 0.95, (u * 31 + v * 17) % 30 - 15); }
  k.m('Television_01', 7.9, 2.2, 10, 0.79); k.m('desk_lamp_arm_01', 1.5, 2.2, 40, 0.88); k.m('portable_cassette_player', 2.6, 5.9, 60, 0.85); k.m('television_02', 7.1, 5.9, -8, 0.79); k.s('GothicCabinet_01', 5); k.e('drawer_cabinet', 4); k.w('worn_metal_rack', 6.9); k.m('cardboard_box_01', 9.4, 6.6, 20);
  k.lamp(2.4, 4); k.lamp(7.4, 4, 'f'); k.red(3.6, 0.15); k.tape(2, 2.3, 0.8); k.loot([7.3, 2.25, 0.79], [2.1, 5.95, 0.79], [9.5, 0.6, 0]); k.cam(k.wide - 0.4, k.deep - 0.4, [3, 2.4]); k.clock('n', 7.6); k.pic('w', 1.7, 0, 0.75);
  k.fake('GreenChair_01', 5, 3.9, 200); k.fake('cardboard_box_01', 5.2, 6.1, 20);
};
const library = (k) => {
  for (const v of [0.9, 2.35, 3.8, 5.25]) k.e('wooden_bookshelf_worn', v); for (const v of [5.6, 7.05]) k.w('wooden_bookshelf_worn', v); k.m('wooden_display_shelves_01', 3.4, 7, 0); k.m('wooden_display_shelves_01', 3.9, 7, 180);
  k.m('ArmChair_01', 2.3, 2.6, 130); k.m('ArmChair_01', 4.5, 4.4, -50); k.m('round_wooden_table_01', 3.1, 3.9, 10, 0, 0.6); k.n('vintage_grandfather_clock_01', 0.7); k.s('GothicCabinet_01', 1.15); k.e('GothicCommode_01', 8.8); k.m('marble_bust_01', 6.65, 8.8, -90, 1.21, 1.1);
  k.lamp(3.5, 2.6); k.lamp(3.5, 7.4, 'f'); k.red(2.6, 0.15); k.tape(3.2, 3.9, 0.61); k.loot([6.6, 8.4, 1.21], [5.7, 9.4, 0], [0.7, 4.5, 0]); k.cam(0.4, 0.4, [4.6, 6]); k.pic('n', 1.7, 2, 0.75);
  k.fake('ArmChair_01', 5, 6.6, -90); k.fake('wooden_display_shelves_01', 2.1, 9.3, 90);
  k.note(2.95, 3.6, 0.6, -20, 'Slip inside a library book', 'Returned late: "What Shall We Call It?", a picture book.\n\nEvery page used to say "What does the cat say?" and then leave a space for the child.\n\nThe spaces have been filled in. It is not a child\'s writing. The last page asks what YOU say.\n\nTake it off the shelf, please.');
};
const parlour = (k) => {
  k.s('sofa_02', 3.6); k.m('WoodenTable_01', 3.6, 5.8, 4); k.m('ArmChair_01', 1.6, 5.5, 75); k.m('modern_arm_chair_01', 5.5, 5.4, -70); k.e('vintage_cabinet_01', 2.4); k.n('vintage_grandfather_clock_01', 0.8); k.n('GothicCommode_01', 5.8); k.m('mantel_clock_01', 5.5, 0.35, 0, 1.21); k.s('GothicCabinet_01', 1.15); k.m('spinning_wheel_01', 0.9, 4.7, 60); k.m('chinese_screen_panels', 5.7, k.deep - 0.4, 188); k.w('ornate_mirror_01', 1.2, 1.7, 1.3);
  k.lamp(3.5, 2.6); k.lamp(3.5, 6, 'f'); k.red(2.6, 0.15); k.tape(3.3, 5.8, 0.57); k.loot([4, 5.8, 0.56], [6.15, 0.35, 1.21], [6.5, 6.6, 0]); k.cam(6.6, 0.4, [3, 5.6]); k.pic('s', 3.7, 3, 1.1); k.fake('ArmChair_01', 2.6, 3, 160); k.fake('spinning_wheel_01', 5.2, 3.9, -40);
};
const theatre = (k) => {
  k.n('projector_screen', 2.5, 0, 1.25); for (const v of [3.2, 4.7]) for (const u of [0.75, 2.1]) k.m('painted_wooden_bench', u, v, 180); k.m('WoodenTable_02', 1.5, 7.6, 0, 0, 2); k.m('filmstrip_projector_8mm', 1.5, 7.6, 180, 0.84); k.w('GothicCabinet_01', 9.7); k.e('Shelf_01', 9.4); k.e('Shelf_01', 10.5); k.m('garden_gnome', 0.7, 4.7, 180, 0.45, 0.8); k.m('concrete_cat_statue', 2.2, 3.2, 180, 0.45, 1.3); k.e('GothicCommode_01', 3.2); k.m('horse_statue_01', 4.6, 3.2, -90, 1.21, 2);
  k.lamp(2.5, 3, 'f'); k.lamp(2.5, 9); k.red(4.85, 4.8); k.tape(4.65, 2.85, 1.21); k.loot([4.65, 3.6, 1.21], [0.6, 1, 0], [4.4, 11.4, 0]); k.cam(4.6, 11.6, [1.6, 4]); k.pic('w', 6.2, 0, 0.9); k.dummy(3.6, 1.6); k.fake('painted_wooden_bench', 3.8, 8.4, 200);
};
const chapel = (k) => {
  k.n('gothic_statue', 5, 0, 0.98); for (const v of [3.4, 4.7]) for (const u of [2.7, 4.1, 5.9, 7.3]) k.m('painted_wooden_bench', u, v, 180); k.n('GothicCommode_01', 2.2); k.n('GothicCommode_01', 7.8); k.m('marble_bust_01', 2.2, 0.35, 10, 1.21, 1.2); k.m('marble_bust_01', 7.8, 0.35, -10, 1.21, 1.2); k.s('GothicCabinet_01', 3); k.e('GothicCabinet_01', 4.6); k.m('garden_gnome', 7.4, 3.4, 180, 0.45, 0.8);
  k.lamp(3.2, 2.6); k.lamp(7, 4, 'f'); k.red(0.15, 4.6); k.tape(2.6, 0.35, 1.21); k.loot([8.2, 0.35, 1.21], [9.5, 1, 0], [1, k.deep - 0.5, 0]); k.cam(0.4, k.deep - 0.4, [5.4, 1.6]); k.pic('w', 1.2, 2, 0.75); k.fake('painted_wooden_bench', 8.6, 3, 150); k.fake('gothic_statue', 8.9, 6, -140, 0.9); k.dummy(1.2, 5.4);
};
const laundry = (k) => {
  k.n('electric_stove', 0.6); k.n('electric_stove', 1.2); k.n('electric_stove', 1.8); k.n('GothicCabinet_01', 3.6); k.e('worn_metal_rack', 2.2); k.e('worn_metal_rack', 3.2); k.m('industrial_storage_cart', 1, 4, 90, 0, 0.8); k.m('trashbag', 5.4, 5.6, 30); k.m('trashbag', 4.9, 6.4, 120); k.w('painted_wooden_cabinet', 5.7); k.m('plastic_crate_01', 5.6, 3.2, 90, 0.44); k.m('WetFloorSign_01', 3.6, 3.4, 30);
  k.lamp(3, 3.4, 'f'); k.red(1.6, k.deep - 0.15); k.tape(0.4, 5.6, 1.19); k.loot([1.8, 0.35, 0.87], [4.2, 4.6, 0]); k.cam(5.6, 6.6, [2, 2]); k.pic('w', 2.4, 1, 0.7); k.fake('trashbag', 2.4, 2.3, 60);
};
const stock = (k) => {
  for (const u of [1.3, 2.5, 3.7]) { k.n('steel_frame_shelves_01', u, 0, 0.1); k.m('cardboard_box_01', u, 0.4, u * 40, 0.86); k.m('plastic_crate_01', u + 0.1, 0.4, 0, 1.3); } k.n('GothicCabinet_01', 6); k.n('worn_metal_rack', 7.6); k.m('Barrel_01', 9.8, 0.5); k.m('Barrel_01', 10.5, 0.6, 80); k.w('wooden_crate_01', 4); k.m('wooden_crate_01', 0.3, 4, 98, 0.35); k.w('hand_truck', 5.4); k.e('power_box_01', 3, 1.5); k.s('wooden_crate_01', 8.4); k.s('wooden_crate_01', 9.4); k.m('cardboard_box_01', 7.2, 3.6, 30);
  k.lamp(2.8, 3.4); k.lamp(8, 3.4, 'f'); k.red(3.6, k.deep - 0.15); k.loot([9.4, k.deep - 0.3, 0.34], [4.9, 1, 0], [0.6, 6.4, 0]); k.cam(0.4, 6.6, [8, 2.4]); k.fake('Barrel_01', 9.7, 4.6, 40); k.fake('wooden_crate_01', 2.6, 5.6, 20);
};
const study = (k) => {
  k.n('wooden_bookshelf_worn', 0.8); k.n('wooden_bookshelf_worn', 2.25); k.n('GothicCabinet_01', 4.4); k.m('metal_office_desk', 2.6, 3.6, 0); k.m('ArmChair_01', 2.6, 2.4, 6); k.m('desk_lamp_arm_01', 1.8, 3.6, 30, 0.88); k.e('GothicCommode_01', 4.6); k.m('marble_bust_01', 5.65, 4.6, -90, 1.21, 1.1); k.w('vintage_grandfather_clock_01', 6); k.e('ornate_mirror_01', 2.6, 1.7, 1.2); k.m('SchoolChair_01', 2.8, 5.2, 175);
  k.lamp(3, 4); k.red(1.6, k.deep - 0.15); k.tape(3.1, 3.7, 0.8); k.loot([5.6, 4.15, 1.21], [5.4, 7.3, 0]); k.cam(5.6, 7.6, [2, 3]); k.pic('w', 2.6, 3, 0.9); k.fake('SchoolChair_01', 4.3, 6.2, 120);
  k.note(2.4, 3.45, 0.79, -8, 'Matron\'s book, last page', 'Lights out at eight. Twenty beds, twenty children. I count them twice.\n\nTuesday: twenty beds, twenty-one children. All asleep, all breathing. I counted the shoes instead. Twenty pairs.\n\nWednesday: I let the toy company take their cat back. They sent a van and would not get out of it.\n\nThursday: twenty-one again.');
};
const wash = (k) => {
  for (const u of [2.4, 4.5, 6.6]) { k.s('ornate_mirror_01', u, 1.7, 1.3); k.m('BarberShopChair_01', u, k.deep - 1.9, 0); } k.n('GothicCabinet_01', 1.2); k.n('painted_wooden_cabinet', 6.6); k.m('medical_box', 6.7, 0.35, 4, 1.18); k.m('industrial_storage_cart', 7.9, 6.6, 90, 0, 0.75); k.m('metal_trash_can', 8.2, 1, 90); k.m('WetFloorSign_01', 5.8, 3.6, 20); k.m('SchoolChair_01', 1, 6.6, 60);
  k.lamp(2.6, 4); k.lamp(6.4, 4, 'f'); k.red(2.6, 0.15); k.tape(6.3, 0.4, 1.19); k.loot([0.6, 5.6, 0], [8.4, 2.4, 0]); k.cam(0.4, k.deep - 0.4, [6, 3]); k.pic('e', 1.6, 1, 0.75); k.fake('BarberShopChair_01', 3.4, 2.4, 150); k.fake('SchoolChair_01', 7.2, 3, -60);
};
const playroom = (k) => {
  k.m('sofa_02', 7, 5, 180); k.m('Television_01', 7, 2.3, 0, 0.55); k.m('WoodenTable_01', 7, 2.3, 0); k.m('Rockingchair_01', 2.6, 2, 60, -0.1); k.m('horse_statue_01', 2.4, 5.4, 40, 0, 7); k.e('GothicCabinet_01', 6.6); k.s('Shelf_01', 5); k.s('Shelf_01', 6.1); k.s('treasure_chest', 3.6); k.n('painted_wooden_shelves', 0.8); k.m('rubber_duck_toy', 8.9, 1, -40, 0, 2.6); k.m('football', 4.6, 3.4, 20); k.m('carved_wooden_elephant', 0.9, 6.9, 60, 0, 7); k.m('garden_gnome', 5.6, 4.8, 170, 0, 1.4);
  k.lamp(2.6, 4, 'f'); k.lamp(7.2, 3.8); k.red(3.6, 0.15); k.tape(3.7, k.deep - 0.3, 0.63); k.loot([7.6, 2.3, 0.56], [9.4, 3.4, 0], [0.6, 2.4, 0]); k.cam(0.4, 0.4, [6.4, 5]); k.pic('e', 3.4, 0, 0.85); k.fake('garden_gnome', 4.8, 6.2, 190, 1.6); k.fake('Rockingchair_01', 3.9, 1.9, -60); k.dummy(8.6, 5.9);
};
const corridor = (...parts) => (k) => { const long = k.wide > k.deep, n = Math.max(k.wide, k.deep), at = (t, side) => long ? [t, side ? 1.85 : 0.15] : [side ? 1.85 : 0.15, t];
  for (let t = 4, i = 0; t < n - 2; t += 9, i++) k.lamp(...(long ? [t, 1] : [1, t]), i % 2 ? 'f' : 'm', 0.7);
  if (long) { k.cam(n - 0.4, 0.3, [n - 13, 1.4]); if (n > 24) k.cam(0.4, 1.7, [13, 0.7]); } else k.cam(1.7, n - 0.4, [0.8, n - 12]);
  for (const f of parts) f(k, at); };

const benches = (k) => { k.n('old_drill_press', 4.5); k.m('tool_cart', 7.3, 3.3, 82); k.e('portable_welding_cart', 3.3); k.m('bench_vice_01', 5.2, 3.7, 90, 0.92); k.m('metal_toolbox', 3.6, 0.4, 10); k.w('ladder_sectioned_01', 2.4); };

// ---------- the toy works, with an upper floor ----------
function works() {
  const b = plan('works', 'The toy works', 'two floors');
  Object.assign(b.ROOMS, ROOMS); for (const id of ['north', 'west', 'east', 'south']) b.ROOMS[id] = { ...ROOMS[id], way: true }; for (const id in ROOMS) b.ROOMS[id] = { ...b.ROOMS[id] };
  for (const [k, list] of Object.entries({ DOORS, PROPS, TAPE_SPOTS, FAKES, DUMMIES, CAMS, LAMPS, NOTES, SPOTS, PICS, MURALS, CLOCKS, ALARMS })) b[k].push(...list);
  for (const id of ['lobby', 'hall', 'lab', 'bay', 'security', 'west', 'north']) b.AT[id] = [0, 0];
  const brick = dress('painted_brick', 'concrete_floor_worn_001', '#54695e', '#cfc9b4'), hang = ['hanging_industrial_lamp', 0.7];
  b.fit('hall', { ...dress('factory_brick', 'garage_floor', '#a39b8c', '#ffffff'), high: 5.6, light: ['hanging_industrial_lamp', 1], bright: 2.2, drop: ['Rockingchair_01', 'sofa_02', 'round_wooden_table_01', 'painted_wooden_chair_01', 'Shelf_01'], fill(k) {
    k.m('overhead_crane', 7, 5.4, 0, 4.26, 1.08); k.m('airduct_run', 2.2, 2, 0, 5.2); k.n('old_drill_press', 1.4); k.n('old_drill_press', 2.4); k.m('metal_stool_01', 1.6, 1.5);
    k.m('painted_wooden_table', 10, 0.65, 0, 0, 0.86); k.m('bench_vice_01', 9.1, 0.75, 0, 0.92); k.m('metal_toolbox', 10.9, 0.6, -20, 0.83); k.m('garden_gnome', 9.7, 0.55, 10, 0.83); k.m('garden_gnome', 10.15, 0.6, -24, 0.83);
    k.m('painted_wooden_table', 10.6, 6.4, 0, 0, 0.84); k.m('old_military_compressor', 2.2, 6.9, 100); k.e('pipe_stack', 0.6); k.e('pipe_stack', 0.6, 2.8); k.e('pipe_elbow', 1.1); k.e('utility_box_02', 3.1); k.w('pipe_stack', 1.2); k.w('pipe_stack', 1.2, 2.8); k.m('barrel_03', 1, 10.5); } });
  b.fit('class', { ...brick, fill(k) { k.n('pipe_elbow', 4.6); k.n('pipe_stack', 6.4); k.w('utility_box_01', 1); } });
  b.fit('canteen', { ...dress('painted_brick', 'old_linoleum_flooring_01', '#b0632f', '#d5c5b0'), fill(k) { k.n('steel_frame_shelves_03', 3.7); k.m('industrial_pastic_container', 3.2, 0.4, 90, 0.94); } });
  b.fit('store', { ...dress('factory_wall', 'garage_floor', '#ffffff', '#ffffff'), light: hang, fill(k) { for (const [v, y, t] of [[3.2, 0, 4], [3.24, 0.18, -8], [3.18, 0.36, 10], [4.1, 0, 84]]) k.m('cement_bag', 8.7, v, t, y); k.m('propane_tank', 4.65, 0.35); k.m('propane_tank', 5.03, 0.4, 50); k.s('ladder_sectioned_01', 3.5); } });
  b.fit('workshop', { ...dress('factory_brick', 'concrete_floor_worn_001', '#c9c2b4', '#ffffff'), light: hang, fill: benches }); b.fit('bay', { wall: 'factory_wall' });
  b.fit('west', { ...brick, fill(k) { k.w('pipe_stack', 5.5, 0, 0.99); k.w('pipe_elbow', 12.2); k.e('pipe_stack', 5.3, 0, 0.99); } }); b.fit('south', { ...brick, fill(k) { k.n('pipe_stack', 3, 0, 0.99); k.n('pipe_stack', 3.3, 0, 0.99); k.s('pipe_elbow', 11.4); } });
  b.fit('east', { ...brick, fill(k) { k.e('pipe_stack', 9, 0, 0.99); k.e('pipe_stack', 9.3, 0, 0.99); } }); b.fit('north', { ...brick, fill(k) { k.m('airduct_run', 21.1, 0.63, 90, 2.5); k.m('airduct_run', 26.54, 0.63, 90, 2.5); k.n('pipe_stack', 13.4, 0, 0.99); k.n('pipe_elbow', 14.4); } });
  b.stairs(7, 4); const u = UP;
  b.way('upper', 'Upstairs Corridor', [2, 13 + u, 33, 14 + u], corridor((k) => { k.m('wheelchair_01', 12.6, 0.6, 100); k.m('cardboard_box_01', 24.5, 1.6, 20); k.m('SchoolChair_01', 31.4, 0.5, -60); k.m('korean_fire_extinguisher_01', 19.5, 0.2, 0); k.loot([1, 0.6, 0], [22.6, 0.5, 0]); k.red(31.85, 1); k.red(8, 0.15); k.fake('wheelchair_01', 26.6, 0.7, 80); k.pic('n', 17.6, 2, 0.8); k.pic('s', 9.2, 1, 0.8); k.m('airduct_run', 11.05, 0.63, 90, 2.5); k.m('airduct_run', 23.05, 0.63, 90, 2.5); k.n('pipe_stack', 21.2, 0, 0.99); }), brick);
  b.room('dolls', 'Doll Room', [2, 16 + u, 11, 23 + u], 3, dress('painted_brick', 'dark_wooden_planks', '#a77a78', '#dcc3ae'), dolls);
  b.room('dorm', 'Night Shift Beds', [13, 16 + u, 22, 23 + u], 3, dress('painted_brick', 'dark_wooden_planks', '#ffffff', '#ffffff'), dorm);
  b.room('offices', 'Offices', [24, 16 + u, 33, 23 + u], 3, dress('worn_plaster_wall', 'dirty_carpet', '#6b6a45', '#d3c79d'), offices);
  b.room('archive', 'Archive', [13, 4 + u, 22, 11 + u], 3.2, dress('green_rough_planks', 'dark_wooden_planks', '#cfd2c0', '#e6e4d2'), archive);
  b.room('brindle', 'Mr. Brindle\'s Office', [24, 4 + u, 33, 11 + u], 3.2, dress('decrepit_wallpaper', 'herringbone_parquet', '#5e3b30', '#c9a774'), brindle);
  b.DOORS.push([12, 10, 12, 11, 'stair'], [7, 12 + u, 8, 12 + u, 'stairUp'], [5, 15 + u, 6, 15 + u, 'dolls'], [17, 15 + u, 18, 15 + u, 'dorm'], [28, 15 + u, 29, 15 + u, 'offices'], [16, 12 + u, 17, 12 + u, 'archive'], [30, 12 + u, 31, 12 + u, 'brindle'], [23, 7 + u, 23, 8 + u, 'brindle'], [12, 19 + u, 12, 20 + u, 'dolls'], [23, 19 + u, 23, 20 + u, 'offices']);
  b.FUSE = FUSE; return b.done('Stockroom, east side');
}
// ---------- the shop: one floor, no long way round ----------
function shop() {
  const b = plan('shop', 'The toy shop', 'one floor'), wood = dress('green_rough_planks', 'laminate_floor_02', '#c6cdbb', '#efe8d4'), arcade = dress('white_wall', 'terrazzo_tiles', '#a8705a', '#eadcc0');
  b.take('lobby', -8, 0, { name: 'Mall Entrance', bright: 1.4, ...dress('white_wall', 'terrazzo_tiles', '#8a3a30', '#e6d3b0'), drop: ['Barrel_01'], fill(k) { k.n('planter_box_02', 2.5); k.m('mall_tree', 2.5, 0.75, 40, 0.3, 0.95); k.e('korean_public_payphone_01', 1.5, 1.05); } }); b.take('hall', -8, 0, { name: 'Atrium', bright: 1.9, ...dress('white_wall', 'large_floor_tiles_02', '#8a3a30', '#ecdcb4'), drop: ['Rockingchair_01', 'sofa_02', 'round_wooden_table_01', 'painted_wooden_chair_01', 'Shelf_01', 'garden_gnome'], fill(k) {
    k.shop('n', 1.9, 'Halloway Records'); k.shop('w', 2, 'Pearl & Daughter', true); k.shop('e', 1.7, 'The Shoe Rooms'); k.shop('s', 2, 'Sweet Counter'); k.shop('s', 4.6, 'Linens', true); k.shop('s', 9.6, 'Lamp & Shade'); k.shop('s', 12.3, 'Photo Hour');
    k.m('metal_office_desk', 10.6, 6.4, 0); k.m('planter_box_02', 5.3, 2); k.m('mall_tree', 5.3, 2, 20, 0.3, 1.05); k.m('planter_box_02', 8.8, 8.5, 90); k.m('mall_tree', 8.8, 8.5, 130, 0.3, 1.1); k.m('mall_bench', 10.9, 8.3, 180); k.e('korean_public_payphone_01', 3.4, 1.05); } }); b.take('security', -8, 0);
  b.take('lab', -6, 0, { name: 'Display Room' }); b.take('bay', -37, 0, { wall: 'red_brick_03' }); b.take('workshop', -5, 0, { name: 'Repair Shop', wall: 'red_brick_03', dado: '#ffffff', top: '#ffffff', fill: benches }); b.take('canteen', -8, 0, { name: 'Food Court', ...dress('rounded_square_tiled_wall', 'terrazzo_tiles', '#b9583a', '#efe6cf'), fill(k) { k.n('CoffeeCart_01', 3.4); k.m('cafe_table', 6.3, 1.6, 90); k.m('cafe_table', 1.3, 7, 8); k.m('potted_plant_01', 9.45, 3.6); } });
  b.AT.north = [0, 0]; b.AT.west = [10, 0];
  b.way('north', 'Service Corridor', [2, 10, 43, 11], corridor((k) => { k.s('pipe_stack', 26.4, 0, 0.99); k.s('pipe_stack', 26.7, 0, 0.99); k.n('utility_box_01', 24.6); k.m('hand_truck', 7.6, 0.4, 20); k.m('cardboard_box_01', 20.6, 0.4, 30); k.m('cardboard_box_01', 28.4, 1.6, 80); k.m('korean_fire_extinguisher_01', 34.5, 0.2, 0); k.loot([0.7, 1.5, 0], [31, 0.5, 0]); k.red(41.85, 1); k.red(12, 0.15); k.fake('cardboard_box_01', 17, 1.6, 10); k.pic('n', 14, 2, 0.8); k.pic('n', 26.6, 3, 1); }), dress('painted_concrete', 'concrete_floor_worn_001', '#8f9a94', '#ffffff'));
  b.way('west', 'Shopping Arcade', [23, 12, 24, 27], corridor((k) => { k.m('wheelchair_01', 0.5, 12.2, 170); k.loot([1.6, 9, 0]); k.red(1.85, 3); k.red(0.15, 9); k.fake('SchoolChair_01', 1.4, 1.2, -80); k.shop('w', 1.8, 'Gloves & Hats'); k.shop('w', 4.4, 'Miss Maud', true); k.shop('w', 10.4, 'Keys Cut'); k.shop('w', 12.8, 'Pets', true); k.shop('e', 1.6, 'Tobacco'); k.shop('e', 8, 'Wool Shop'); k.shop('e', 10.5, 'Travel'); }), arcade);
  b.way('front', 'Front Arcade', [2, 26, 22, 27], corridor((k) => { k.m('metal_trash_can', 16.6, 0.4, 0); k.m('trashbag', 19.6, 1.6, 40); k.loot([8, 1.6, 0]); k.red(0.15, 1); k.red(11, 0.15); k.fake('trashbag', 5.6, 0.4, 70); k.pic('s', 4, 2, 0.8); k.m('potted_plant_01', 10.8, 1.6); k.shop('n', 5, 'Bridal'); k.shop('n', 8.2, 'Shaves', true); k.shop('n', 16, 'Umbrellas'); k.shop('n', 18.6, 'Coins & Stamps', true); k.shop('s', 6.8, 'Hosiery'); k.shop('s', 9.2, 'Fancy Goods'); k.shop('s', 16.6, 'Clock House'); k.shop('s', 19.1, 'To Let', true); }), arcade);
  b.room('stock', 'Stockroom', [33, 2, 43, 8], 3.4, dress('damaged_plaster', 'garage_floor', '#ffffff', '#ffffff'), stock);
  b.room('dolls', 'Toy Store', [26, 13, 35, 19], 3, dress('white_wall', 'laminate_floor_02', '#8c6f8f', '#ecd8b8'), dolls);
  b.room('library', 'Bookshop', [37, 13, 43, 22], 3.2, wood, library);
  b.room('parlour', 'Furniture Store', [37, 24, 43, 31], 3, dress('white_wall', 'laminate_floor_02', '#7c5a3a', '#dcc9a0'), parlour);
  b.room('theatre', 'Picture House', [2, 13, 6, 24], 3, dress('painted_brick', 'dirty_carpet', '#7a3038', '#9c6a66'), theatre);
  b.DOORS.push([4, 9, 5, 9, 'bay'], [12, 9, 13, 9, 'workshop'], [24, 9, 25, 9, 'lab'], [37, 9, 38, 9, 'stock'], [14, 12, 15, 13, 'hall'], [14, 25, 15, 25, 'hall'], [7, 18, 7, 19, 'hall'], [22, 18, 22, 19, 'hall'], [14, 28, 15, 28, 'lobby'], [21, 33, 22, 34, 'security'],
    [25, 25, 25, 26, 'canteen'], [25, 16, 25, 17, 'dolls'], [32, 20, 33, 21, 'dolls'], [40, 12, 41, 12, 'library'], [36, 15, 36, 16, 'library'], [40, 23, 41, 23, 'parlour'], [36, 26, 36, 27, 'parlour'], [3, 25, 4, 25, 'theatre']);
  b.PICS = b.PICS.filter(([x, z]) => !(x > 35.9 && x < 36 && z > 28 && z < 29)); // a door is there now
  b.NEST = { x: 4.2, z: 22.6 }; b.FUSE = { x: 43.6, z: 5, y: 1.5 }; return b.done('Stockroom, at the far end of the service corridor');
}
// ---------- the children's home: two floors ----------
function home() {
  const b = plan('home', 'The children\'s home', 'two floors'), u = UP;
  const paper = { ...dress('willow_paper', 'rectangular_parquet', '#8a6f58', '#efe6d0'), low: 'dark_wooden_planks' }, small = { light: ['lantern_chandelier_01', 0.6] }, crystal = { light: ['Chandelier_01', 1] };
  b.take('lobby', -4, 0, { name: 'Front Hall', ...paper, ...crystal, floor: 'diagonal_parquet', drop: ['WetFloorSign_01', 'metal_trash_can', 'Barrel_01', 'standing_chalkboard_01', 'rubber_duck_toy'], fill(k) {
    k.n('chinese_console_table', 9.2); k.m('potted_plant_04', 8.8, 0.22, 0, 0.66); k.m('ceramic_vase_01', 9.7, 0.22, 0, 0.66); k.n('fancy_picture_frame_01', 9.2, 1.75, 1.5); k.w('fancy_picture_frame_01', 5.6, 1.7, 1.2); k.m('potted_plant_01', 0.6, 0.6); k.m('potted_plant_02', 7.8, 0.45); k.w('side_table_tall_01', 5.6); k.m('potted_plant_04', 0.24, 5.6, 0, 0.76); } }); b.take('hall', -4, 0, { name: 'Living Room', bright: 1.6, ...paper, floor: 'herringbone_parquet', light: ['Chandelier_01', 1.4], plain: true, drop: ['rubber_duck_toy', 'garden_gnome', 'Shelf_01', 'football', 'carved_wooden_elephant', 'sofa_02', 'horse_statue_01'], fill(k) {
    k.m('CoffeeTable_01', 7, 5.4); k.m('sofa_03', 7, 7.2, 180); k.m('Sofa_01', 4.5, 5.3, 90); k.m('modern_wooden_cabinet', 7, 3.3, 180); k.m('Television_01', 7, 3.3, 0, 0.68); k.m('Ottoman_01', 9.1, 4.4, 60); k.n('scandinavian_masonry_heater', 10.4); k.m('wicker_basket_02', 11.5, 0.6, 20); k.n('vintage_grandfather_clock_01', 12.5); k.n('wooden_bookshelf_worn', 1.5);
    k.s('chinese_console_table', 3.6); k.m('ceramic_vase_01', 3.1, 10.75, 0, 0.66); k.m('potted_plant_04', 4.1, 10.75, 0, 0.66); k.s('fancy_picture_frame_01', 3.6, 1.8, 1.9); k.e('fancy_picture_frame_01', 2.4, 1.8, 1.6); k.w('fancy_picture_frame_01', 2.2, 1.8, 1.3); k.m('potted_plant_01', 0.6, 10.4); k.m('potted_plant_01', 13.4, 10.4, 80); k.m('potted_plant_02', 13.4, 0.6); } }); b.take('security', -4, 0, { name: 'Night Porter' });
  b.take('lab', -24, 0, { name: 'Glass Room', fill(k) { k.m('potted_plant_01', 10.4, 0.6); k.m('potted_plant_02', 7.1, 6.4); } }); b.take('bay', -18, 0, { name: 'Loading Bay', wall: 'painted_brick' }); b.take('canteen', -3, 0, { name: 'Kitchen', ...dress('rounded_square_tiled_wall', 'checkered_pavement_tiles', '#b9c7b4', '#e6e0cb'), ...crystal, plain: true, drop: ['plastic_monobloc_chair_01', 'trashbag', 'boombox', 'metal_trash_can'], fill(k) {
    for (const [u, v, t] of [[2.2, 4.7, 90], [2.1, 6.1, 84], [4.3, 4.8, -90], [4.35, 6, -97], [5.95, 4.7, 92], [5.95, 6, 88], [7.95, 4.8, -88], [8, 6.1, -80]]) k.m('painted_wooden_chair_01', u, v, t);
    k.n('painted_wooden_cabinet_02', 3.4); k.n('painted_wooden_cabinet', 4.8); k.m('brass_pot_01', 4.6, 0.35, 0, 1.18); k.m('pot_enamel_01', 1.6, 9.5, 20, 0.87); k.m('potted_plant_02', 9.4, 9.4); k.m('wooden_bucket_01', 8.4, 9.6); k.w('fancy_picture_frame_01', 2, 1.7, 1.2); k.m('wicker_basket_01', 6.9, 5.4, 10, 0.88); } });
  b.AT.north = [-10, 0]; b.AT.west = [-5, 0]; b.stairs(2, 13);
  const hallway = { ...paper, ...small };
  b.way('north', 'Back Corridor', [2, 10, 38, 11], corridor((k) => { k.m('industrial_storage_cart', 25.4, 0.6, 0, 0, 0.7); k.m('trashbag', 10.6, 0.4, 40); k.m('WetFloorSign_01', 14.5, 1.4, 60); k.loot([0.8, 1.5, 0], [35.6, 0.5, 0]); k.red(36.85, 1); k.red(9, 0.15); k.fake('trashbag', 28.6, 1.6, 10); k.pic('n', 12.4, 1, 0.8); k.pic('s', 20.6, 2, 0.8); k.s('chinese_console_table', 11.6); k.m('potted_plant_04', 11.2, 1.8, 0, 0.66); k.s('fancy_picture_frame_01', 11.6, 1.7, 1.2); k.n('fancy_picture_frame_01', 18.8, 1.7, 1.2); k.n('fancy_picture_frame_01', 27, 1.7, 1.4); k.m('potted_plant_01', 20.2, 0.4); }), hallway);
  b.way('west', 'West Corridor', [8, 12, 9, 27], corridor((k) => { k.m('wheelchair_01', 0.5, 12.6, 170); k.loot([1.5, 13.8, 0]); k.red(0.15, 12); k.red(1.85, 3); k.fake('wheelchair_01', 1.4, 3.2, -80); k.pic('w', 3.2, 0, 0.8); k.e('side_table_tall_01', 10.8); k.m('ceramic_vase_01', 1.76, 10.8, 0, 0.76); k.e('fancy_picture_frame_01', 11.8, 1.7, 1.2); k.w('fancy_picture_frame_01', 10.4, 1.7, 1.3); }), hallway);
  b.way('east', 'East Corridor', [27, 12, 28, 25], corridor((k) => { k.m('SchoolChair_01', 1.5, 9.6, -90); k.loot([0.5, 9.4, 0]); k.red(1.85, 6); k.fake('SchoolChair_01', 1.5, 1.4, -100); k.w('fancy_picture_frame_01', 3, 1.7, 1.3); k.e('fancy_picture_frame_01', 7.4, 1.7, 1.5); k.m('potted_plant_01', 1.6, 8.2); }), hallway);
  b.way('south', 'South Corridor', [10, 26, 29, 27], corridor((k) => { k.m('korean_fire_extinguisher_01', 5.5, 0.2, 0); k.loot([14, 1.6, 0]); k.red(6, 0.15); k.red(16, 1.85); k.fake('metal_trash_can', 12.6, 0.4, 0); k.n('fancy_picture_frame_01', 3.8, 1.7, 1.3); k.s('chinese_console_table', 3.6); k.m('ceramic_vase_01', 3.2, 1.8, 0, 0.66); k.m('potted_plant_02', 17.6, 0.4); }), hallway);
  b.room('laundry', 'Laundry', [14, 2, 19, 8], 3, dress('rounded_square_tiled_wall', 'interior_tiles', '#c9cfc4', '#ded9c6'), laundry);
  b.room('stock', 'Boiler Room', [28, 2, 38, 8], 3.4, dress('red_brick_03', 'garage_floor', '#ffffff', '#ffffff'), (k) => { stock(k); k.s('scandinavian_masonry_heater', 7); k.n('pipe_stack', 4.6); k.n('pipe_elbow', 4.8); k.m('wooden_bucket_01', 6.2, 6.6); });
  b.room('chapel', 'Chapel', [31, 13, 40, 19], 4.2, dress('worn_plaster_wall', 'dark_wooden_planks', '#5a4637', '#cfc3a4'), chapel);
  const up = { ...paper, ...small, floor: 'dark_wooden_planks' };
  b.way('upper', 'Upstairs Corridor', [2, 22 + u, 39, 23 + u], corridor((k) => { k.m('wheelchair_01', 14.6, 0.5, 80); k.m('vintage_suitcase', 25.4, 0.3, 0); k.m('SchoolChair_01', 36.6, 0.5, -60); k.loot([22, 1.5, 0], [37, 1.4, 0]); k.red(37.85, 1); k.red(9, 1.85); k.fake('vintage_suitcase', 34, 1.7, 180); k.fake('wheelchair_01', 7, 0.6, 100); k.pic('n', 15.6, 1, 0.8); k.pic('s', 20.4, 0, 0.8); k.s('chinese_console_table', 26.6); k.m('ceramic_vase_01', 26.9, 1.8, 0, 0.66); k.s('fancy_picture_frame_01', 26.6, 1.7, 1.3); k.n('fancy_picture_frame_01', 22.4, 1.7, 1.3); k.n('fancy_picture_frame_01', 5, 1.7, 1.2); k.m('potted_plant_01', 21.2, 0.4); }), up);
  b.way('upwest', 'School Corridor', [13, 24 + u, 14, 33 + u], corridor((k) => { k.m('SchoolChair_01', 0.5, 8.6, 90); k.loot([1.5, 9.2, 0]); k.red(1.85, 2.6); k.pic('w', 2.4, 3, 0.9); }), up);
  b.take('class', 0, 3 + u, { name: 'Schoolroom', low: 'dark_wooden_planks', dado: '#8a6f58' }); b.take('ward', 14, 1 + u, { name: 'Sickroom', ...dress('decrepit_wallpaper', 'wood_floor_worn', '#9fb8ac', '#dcd4bc') });
  b.room('dorm', 'Dormitory', [28, 13 + u, 39, 20 + u], 3.2, { ...dress('decrepit_wallpaper', 'dark_wooden_planks', '#8a6f58', '#d8cdb4'), low: 'dark_wooden_planks' }, dorm);
  b.room('study', 'Matron\'s Study', [9, 13 + u, 14, 20 + u], 3, { ...paper, ...small }, study);
  b.room('wash', 'Washroom', [16, 25 + u, 24, 32 + u], 3, dress('long_white_tiles', 'interior_tiles', '#9fb8ac', '#c9c8b8'), wash);
  b.room('playroom', 'Playroom', [26, 25 + u, 35, 32 + u], 3, dress('decrepit_wallpaper', 'dirty_carpet', '#a5713e', '#dcc9a0'), playroom);
  b.DOORS.push([6, 9, 7, 9, 'lab'], [16, 9, 17, 9, 'laundry'], [23, 9, 24, 9, 'bay'], [32, 9, 33, 9, 'stock'], [7, 19, 7, 20, 'stair'], [10, 18, 11, 19, 'hall'], [18, 12, 19, 13, 'hall'], [18, 25, 19, 25, 'hall'], [26, 18, 26, 19, 'hall'], [18, 28, 19, 28, 'lobby'], [25, 33, 26, 34, 'security'], [30, 26, 30, 27, 'canteen'], [29, 15, 30, 16, 'chapel'], [37, 20, 38, 21, 'chapel'],
    [2, 21 + u, 3, 21 + u, 'stairUp'], [12, 28 + u, 12, 29 + u, 'class'], [19, 21 + u, 20, 21 + u, 'ward'], [26, 16 + u, 27, 17 + u, 'dorm'], [32, 21 + u, 33, 21 + u, 'dorm'], [11, 21 + u, 12, 21 + u, 'study'], [19, 24 + u, 20, 24 + u, 'wash'], [15, 28 + u, 15, 29 + u, 'wash'], [30, 24 + u, 31, 24 + u, 'playroom'], [25, 28 + u, 25, 29 + u, 'playroom']);
  b.FUSE = { x: 38.6, z: 5, y: 1.5 }; return b.done('Boiler Room, off the back corridor');
}
const wrenfield = town({ plan, dress, p }); wrenfield.STORY = STORIES.town;
export const MAPS = Object.fromEntries([works(), shop(), home(), wrenfield].map((b) => [b.id, b]));
