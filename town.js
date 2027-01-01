// Little Wrenfield: a whole town under one roof, where the company let children try the toys. Only the big game is played here (crowd.js).
// North: play hall, arcade, café, toy shop, school. Middle: the High Street with twelve houses. South: car park and the yellow rooms.
export function town({ plan, dress, p }) {
  const b = plan('town', 'Little Wrenfield', 'a whole town'), R90 = { n: 0, s: 180, w: 90, e: -90 };
  Object.assign(b, { crowd: true, BOXES: [], STARTS: [], LAIRS: [], AT: {} });
  // a breaker box on a wall: switching enough of them on opens the way out
  const breaker = (key, side, t) => { const [x0, z0, x1, z1] = b.ROOMS[key].at, x = side === 'w' ? x0 + 0.2 : side === 'e' ? x1 + 0.8 : x0 + t, z = side === 'n' ? z0 + 0.2 : side === 's' ? z1 + 0.8 : z0 + t; b.PROPS.push(p('power_box_01', x, z, R90[side], 1.5, 1.5)); b.BOXES.push({ x, z, y: 1.5, room: key, name: b.BOXES.some((o) => o.name === b.ROOMS[key].name) ? `${b.ROOMS[key].name}, ${{ n: 'north', s: 'south', w: 'west', e: 'east' }[side]} side` : b.ROOMS[key].name }); };

  // ---------- outside, or what passes for it ----------
  const lamp = { light: ['street_lamp_01', 1, 0] }, road = { ...dress('brown_brick_02', 'asphalt_02', '#b9a58f', '#d8c8b4'), upper: 'facade', ceil: 'painted_concrete', ...lamp }, lane = { ...dress('brown_brick_02', 'concrete_pavement_02', '#a89a88', '#c4b6a4'), ceil: 'painted_concrete' };
  const street = (key, name, at, fill) => b.room(key, name, at, 10, road, fill, { way: true }), back = (key, name, at, fill) => b.room(key, name, at, 5, lane, fill, { way: true });
  const shutters = (k, side, list) => { for (const t of list) k[side]('shutter_win', t, 0, 1.15); };
  street('west', 'High Street, west end', [8, 38, 32, 47], (k) => {
    k.lamp(5, 1.2, 'm', 2.6); k.lamp(13, 8.8, 'f', 2.6); k.lamp(21, 1.2, 'm', 2.6); k.red(0.15, 5); k.m('covered_car', 8.4, 2, 88); k.m('covered_car', 17.6, 7.9, 92); k.m('covered_car', 2.6, 7.7, 84); k.m('fire_hydrant', 11.6, 0.9, 20); k.m('litter_bin', 6.4, 0.7); k.m('dumpster', 20.4, 9.3, 180); k.m('stop_sign', 23.6, 1, 90); k.m('postbox', 14.6, 0.6, 0);
    for (const [u, v] of [[11.4, 5.2], [12.3, 4.5], [13.1, 5.6]]) k.m('cone', u, v, u * 40); k.m('road_block', 12.2, 6.8, 12); shutters(k, 'n', [6.3, 14.3]); shutters(k, 's', [6.3, 14.3]); k.loot([1, 1, 0], [15.6, 5, 0]); k.fake('litter_bin', 18.8, 1, 0); k.fake('postbox', 5.6, 8.9, 180); });
  street('square', 'Market Square', [33, 34, 56, 51], (k) => {
    k.lamp(6, 4.5, 'm', 3); k.lamp(18, 4.5, 'f', 3); k.lamp(6, 13.5, 'f', 3); k.lamp(18, 13.5, 'm', 3); k.red(0.15, 2); k.red(23.85, 16); k.m('phonebox', 8.2, 1.2, 0); k.m('planter_box_02', 12, 9, 0); k.m('mall_tree', 12, 9, 30, 0.3, 1.5); k.m('planter_box_02', 10.6, 9, 90); k.m('planter_box_02', 13.4, 9, 90); k.m('mall_bench', 12, 10.6, 0); k.m('mall_bench', 12, 7.4, 180);
    k.m('outdoor_table_chair_set_01', 3, 14.6, 20); k.m('outdoor_table_chair_set_01', 2.6, 11.9, -30); k.m('CoffeeCart_01', 20.6, 15.8, 200); k.m('postbox', 16.6, 1, 0); k.m('traffic_light', 1.6, 3.4, 90); k.m('traffic_light', 22.4, 14.4, -90); k.m('wooden_picnic_table', 20.6, 9.2, 90); k.m('litter_bin', 17.3, 16.8); k.m('horse_statue_01', 9.5, 2.2, 20, 0, 9); k.n('GothicCabinet_01', 2.4); k.n('GothicCabinet_01', 21.4); k.s('GothicCabinet_01', 5.4); k.s('GothicCabinet_01', 19);
    b.SIGNS.push([35.4, 34.03, 3, 0, 'Play Hall, this way'], [53.4, 51.97, 3, 180, 'Yellow Rooms']); k.loot([14.7, 10.6, 0], [22.9, 1, 0]); k.fake('mall_bench', 16.5, 8, 90); k.fake('phonebox', 14.6, 1.4, 0);
    for (const [u, v] of [[6.5, 6.5], [8, 7.5], [8, 10.5], [6.5, 11.8], [16, 11.5], [17.6, 7], [15, 5], [9.6, 4.8], [12, 4.6], [10, 13], [14, 13], [12, 14.6], [8.2, 14.6], [16.2, 14.6], [18.4, 11]]) b.STARTS.push({ x: 33 + u, z: 34 + v }); });
  street('east', 'High Street, east end', [57, 38, 83, 47], (k) => {
    k.lamp(4, 8.8, 'm', 2.6); k.lamp(13, 1.2, 'm', 2.6); k.lamp(21.6, 8.8, 'f', 2.6); k.red(26.85, 5); k.m('covered_car', 9, 7.9, 90); k.m('covered_car', 18, 2, 86); k.m('covered_car', 23.6, 6.4, 62); k.m('fire_hydrant', 6.6, 0.9, -40); k.m('dumpster', 15.7, 9.3, 180); k.m('litter_bin', 14.6, 0.7); k.m('stop_sign', 1.4, 8.8, -90); k.m('old_tyre', 26.7, 2.6, 90); k.m('road_panel', 12.6, 4.6, 10); k.m('road_panel', 13.9, 5, -12); k.m('cone', 13.2, 5.7);
    shutters(k, 'n', [7.3, 15.3, 23.3]); shutters(k, 's', [7.3, 12.9, 23.3]); k.loot([26.2, 1, 0], [11, 5, 0]); k.fake('litter_bin', 2.4, 1, 0); k.fake('fire_hydrant', 19.6, 8.8, 0); });
  street('mill', 'Mill Lane', [42, 10, 47, 33], (k) => { k.lamp(5.2, 3.5, 'm', 2.4); k.lamp(0.8, 11.4, 'f', 2.4); k.lamp(5.2, 19.4, 'm', 2.4); k.red(5.85, 11); k.m('covered_car', 4.9, 7.2, 2); k.m('dumpster', 0.6, 5.3, 90); k.m('litter_bin', 0.6, 19.8); k.m('fire_hydrant', 5.3, 15.6, 90); k.w('GothicCabinet_01', 17.6); k.loot([5.3, 22.6, 0]); k.fake('cone', 1, 7.4, 0); });
  street('south', 'South Lane', [42, 52, 47, 82], (k) => { k.lamp(0.8, 4, 'm', 2.4); k.lamp(5.2, 13, 'f', 2.4); k.lamp(0.8, 22, 'm', 2.4); k.red(0.15, 16); k.red(5.85, 29); k.m('covered_car', 1.2, 12.6, -2); k.m('road_block', 3.6, 7.6, 20); k.m('cone', 4.9, 7); k.m('old_tyre', 5.7, 20.4, 90); k.m('old_tyre', 5.55, 20.45, 82, 0); k.m('hand_truck', 1, 26.4, 60); k.w('GothicCabinet_01', 16.4); k.e('dumpster', 28.9); k.loot([0.7, 29.6, 0]); b.SIGNS.push([44.5, 82.97, 3.5, 180, 'Exit']); k.fake('dumpster', 4.9, 24, -90); k.fake('road_block', 3, 20, 10); });
  back('backnw', 'Back Lane, north west', [4, 23, 41, 25], (k) => { for (let u = 5, i = 0; u < 37; u += 9, i++) k.lamp(u, 1.5, i % 2 ? 'f' : 'm', 1.5); k.red(0.15, 1.5); k.red(20, 0.15); k.n('litter_bin', 3); k.m('trashbag', 12.4, 2.6, 30); k.m('trashbag', 15.5, 2.5, 90); k.n('dumpster', 17); k.m('hand_truck', 24, 2.5, 190); k.m('wooden_crate_01', 30.5, 0.4, 4); k.n('GothicCabinet_01', 23); k.m('cardboard_box_01', 36.2, 0.5, 30); k.loot([0.6, 2.4, 0]); k.fake('trashbag', 28, 2.6, 60); });
  back('backne', 'Back Lane, north east', [48, 23, 89, 25], (k) => { for (let u = 5, i = 0; u < 40; u += 9, i++) k.lamp(u, 1.5, i % 2 ? 'f' : 'm', 1.5); k.red(41.85, 1.5); k.red(20, 0.15); k.n('dumpster', 14); k.m('trashbag', 17.2, 2.6, 30); k.m('old_tyre', 20, 2.7, 12); k.m('wooden_crate_01', 30, 0.4, 4); k.n('GothicCabinet_01', 20); k.m('litter_bin', 40.6, 2.4); k.loot([41.2, 0.7, 0]); k.fake('wooden_crate_01', 32.6, 2.5, 0); });
  back('backsw', 'Back Lane, south west', [8, 60, 41, 61], (k) => { for (let u = 4, i = 0; u < 33; u += 9, i++) k.lamp(u, 1, i % 2 ? 'f' : 'm', 1.5); k.red(0.15, 1); k.m('trashbag', 12, 0.4, 20); k.m('cardboard_box_01', 20.8, 1.6, 20); k.m('litter_bin', 30.5, 0.4); k.loot([1, 1.5, 0]); k.fake('cardboard_box_01', 22, 0.4, 50); });
  back('backse', 'Back Lane, south east', [48, 60, 83, 61], (k) => { for (let u = 4, i = 0; u < 35; u += 9, i++) k.lamp(u, 1, i % 2 ? 'f' : 'm', 1.5); k.red(35.85, 1); k.m('trashbag', 8, 0.4, 20); k.m('wooden_crate_01', 22, 1.65, 4); k.m('cone', 30.6, 0.4); k.loot([35.2, 1.5, 0]); k.fake('trashbag', 17, 0.4, 50); });

  // ---------- the houses. Front room to the street, back room to the lane, so nobody is ever cornered by one door ----------
  // f: the street side, r: the far side. Doors: street 2-4 m, between the rooms 4-6 m, lane 1-3 m from the west
  const FRONT = [
    (k, f, r) => { k.w('sofa_02', 2.5); k.m('WoodenTable_02', 1.9, 2.5, 0, 0, 1.6); k.e('modern_wooden_cabinet', 2.6); k.m('Television_01', 6.7, 2.6, -90, 0.68); k[r]('GothicCabinet_01', 1); k[f]('potted_plant_01', 6.4); },
    (k, f, r) => { k.m('round_wooden_table_01', 2, 2.5, 20, 0, 0.75); k.m('painted_wooden_chair_01', 1, 2.5, 90); k.m('painted_wooden_chair_01', 3, 2.6, -80); k.e('vintage_cabinet_01', 2.5); k[r]('GothicCabinet_01', 2.6); k[r]('vintage_grandfather_clock_01', 1.2); },
    (k, f, r) => { k.w('wooden_bookshelf_worn', 2); k.w('wooden_bookshelf_worn', 3.4); k.m('ArmChair_01', 5.7, 2.5, -80); k.e('side_table_tall_01', 3.5); k[r]('GothicCabinet_01', 2.6); k.m('Ottoman_01', 4.2, 2.5, 80); },
    (k, f, r) => { k.w('Sofa_01', 2.6); k.m('CoffeeTable_01', 2.4, 2.5, 90, 0, 0.7); k.e('GothicCommode_01', 2.4); k.m('mantel_clock_01', 6.7, 2.4, -90, 1.21); k[r]('GothicCabinet_01', 1); k.m('potted_plant_02', 6.5, 3.7); },
  ], BACK = [
    (k, f, r) => { k.w('electric_stove', 1.4); k.w('electric_stove', 1.9); k.w('painted_wooden_cabinet', 2.8); k[r]('GothicCabinet_01', 5.6); k.e('steel_frame_shelves_03', 2, 0, 0.7); },
    (k, f, r) => { k.m('GothicBed_01', 5.9, 2, r === 'n' ? 0 : 180, 0, 0.95); k.w('GothicCabinet_01', 2); k[f]('painted_wooden_nightstand', 2); },
    (k, f, r) => { k.m('old_bed_frame', 6.4, 2, r === 'n' ? 0 : 180); k.m('old_bed_frame', 4.8, r === 'n' ? 1.1 : 2.9, r === 'n' ? 0 : 180); k.w('GothicCabinet_01', 2); k[f]('treasure_chest', 1.4); k.m('rubber_duck_toy', 3, r === 'n' ? 3.4 : 0.6, 60, 0, 1.6); },
    (k, f, r) => { k[r]('metal_office_desk', 5); k.m('GreenChair_01', 5, r === 'n' ? 1.5 : 2.5, r === 'n' ? 170 : 10); k.w('Shelf_01', 2); k.e('GothicCabinet_01', r === 'n' ? 2.7 : 1.3); k[f]('vintage_suitcase', 2); },
  ];
  const LOOK = [['willow_paper', 'rectangular_parquet', '#8a6f58', '#efe6d0'], ['decrepit_wallpaper', 'wood_floor_worn', '#9a8a6a', '#dcd0b0'], ['white_wall', 'laminate_floor_02', '#7f9a98', '#e6dcc4'], ['green_rough_planks', 'dark_wooden_planks', '#c6cdbb', '#efe8d4']];
  let no = 0; const house = (x, north, side) => {
    const n = ++no, i = (n * 5 + 1) % 4, j = (n * 3) % 4, look = { ...dress(...LOOK[n % 4]), light: ['lantern_chandelier_01', 0.6] }, tiles = { ...dress('rounded_square_tiled_wall', 'checkered_pavement_tiles', '#b9c7b4', '#e6e0cb'), light: look.light }, [f, r] = north ? ['s', 'n'] : ['n', 's'], fz = north ? 32 : 49, bz = north ? 27 : 55, key = `h${n}`;
    b.room(key, `No. ${n}`, [x, fz, x + 6, fz + 4], 2.9, look, (k) => { FRONT[i](k, f, r); k.lamp(3.5, 2.5, n % 3 ? 'm' : 'f', 0.9); k.loot([6.4, north ? 0.6 : 4.4, 0]); k.pic('e', north ? 4.2 : 0.8, n % 4, 0.7); if (n % 2) k.fake('ArmChair_01', 4.6, 2.4, n * 50); });
    b.room(`${key}b`, `No. ${n} at the back`, [x, bz, x + 6, bz + 3], 2.9, j ? look : tiles, (k) => { BACK[j](k, f, r); k.lamp(3.5, 2, n % 4 ? 'm' : 'f', 0.7); k.loot([2.7, north ? 2.5 : 1.5, 0]); k.red(0.15, north ? 0.8 : 3.2); if (n % 3 === 0) k.fake('painted_wooden_chair_01', 3.3, 2, n * 40); });
    b.DOORS.push(north ? [x + 2, 37, x + 3, 37, key] : [x + 2, 48, x + 3, 48, key], north ? [x + 4, 31, x + 5, 31, key] : [x + 4, 54, x + 5, 54, key], north ? [x + 1, 26, x + 2, 26, `${key}b`] : [x + 1, 59, x + 2, 59, `${key}b`]);
  };
  for (const x of [8, 16, 24, 58, 66, 74]) house(x, true); for (const x of [8, 16, 24, 58, 66, 74]) house(x, false);

  // ---------- the play hall ----------
  const H = 'hanging_industrial_lamp';
  b.room('play', 'Play Hall', [4, 3, 39, 20], 6.6, { ...dress('painted_brick', 'rubber_tiles', '#2f7f96', '#e0b548'), ground: '#ffd9a8', light: [H, 1.1] }, (k) => {
    for (const [u, v, t] of [[5, 5, 'm'], [14, 4.5, 'f'], [23, 5, 'm'], [31.5, 5, 'f'], [5, 13.5, 'f'], [14, 13.5, 'm'], [23, 13.5, 'f'], [31.5, 13.5, 'm']]) k.lamp(u, v, t, 2.6); k.red(0.15, 9); k.red(18, 0.15); k.red(35.85, 6); k.red(12, 17.85);
    k.m('castle', 27.4, 6, -25, 0, 1); k.m('slide_wave', 5, 6, 200); k.m('swings', 14, 3.6, 90); k.m('carousel', 20.4, 11.5, 20); k.m('slide_green', 9.6, 12.4, 90); k.m('slide_old', 27, 15.2, 8); k.m('climber', 15.6, 8.4, 70); k.m('climber', 17.2, 15.6, 100); k.m('seesaw', 2.2, 13.5, 8); k.m('climber2', 32.8, 9.6, 10); k.m('rocket', 33.8, 15.6, -130); k.m('rocket', 1.9, 1.6, 40);
    for (const [u, v, t] of [[11, 7.4, 30], [12.4, 8.3, 80], [23.6, 14.6, -50], [22.4, 15.9, 10]]) k.m('spring_horse', u, v, t); k.m('rubber_duck_toy', 20, 2, 160, 0, 5); k.m('rubber_duck_toy', 6.4, 16.4, -60, 0, 4); k.m('garden_gnome', 31.4, 1.2, 10, 0, 2); k.m('garden_gnome', 32.3, 1.4, -14, 0, 2); k.m('football', 18.6, 6.4, 20); k.m('football', 12, 14.9, 60); k.m('wooden_picnic_table', 13, 16.2, 90); k.m('old_tyre', 24.6, 9.6, 30); k.m('old_tyre', 25.3, 9.9, -40);
    k.n('GothicCabinet_01', 9); k.n('GothicCabinet_01', 24); k.s('GothicCabinet_01', 4); k.s('GothicCabinet_01', 20.4); k.w('GothicCabinet_01', 9.8); k.e('GothicCabinet_01', 2.4); k.loot([0.7, 16.9, 0], [35.2, 17, 0], [17, 1, 0]); b.MURALS.push([21, 3.02, 3.4, 0, 7], [10, 20.98, 3.2, 180, 6]);
    k.fake('spring_horse', 17.6, 12.8, 40); k.fake('garden_gnome', 30.6, 13.2, 200, 2); k.fake('old_tyre', 7.6, 9.4, 50); k.note(13, 15.9, 0.75, 70, 'Play Hall, rules for children', 'Shoes off. Be kind. Take turns.\n\nOne grown-up counts you in. One grown-up counts you out.\n\nIf the numbers are different, do NOT tell the children. Go to the Market Square and wait for the lights.\n\nThe duck was not here yesterday.');
    b.LAIRS.push({ x: 8, z: 18.6 }); }, { walls: [[12, 0, 12, 0], [18, 8, 18, 9], [29, 11, 30, 11], [8, 9, 8, 9]] });
  breaker('play', 'n', 21.9);

  // ---------- arcade, café, toy shop, school, sick bay ----------
  b.room('arcade', 'Arcade', [50, 13, 65, 21], 3.4, { ...dress('painted_brick', 'dirty_carpet', '#4b2f63', '#7c4a86'), ceil: 'painted_concrete', light: [H, 0.6] }, (k) => {
    for (const [u, m] of [[6.8, 'a'], [7.7, 'b'], [8.6, 'c'], [9.5, 'a'], [10.4, 'b']]) k.n(`arcade_${m}`, u); for (const [u, m] of [[3, 'b'], [3.9, 'a'], [4.8, 'c'], [9.3, 'c'], [10.2, 'b'], [11.1, 'a']]) { k.m(`arcade_${m}`, u, 4.2, 180); k.m(`arcade_${{ a: 'b', b: 'c', c: 'a' }[m]}`, u, 4.95, 0); }
    k.e('claw', 2); k.e('claw', 3.1); k.e('fortune', 5.2); k.s('rocket', 13.6); k.m('metal_stool_01', 7.6, 1.5); k.m('metal_stool_01', 9.6, 1.6); k.m('metal_stool_01', 4, 5.9); k.w('GothicCabinet_01', 7.6); k.n('GothicCabinet_01', 12.6); k.s('GothicCabinet_01', 10.2);
    k.lamp(4, 2.4, 'f', 1.1); k.lamp(12, 2.4, 'm', 1.1); k.lamp(7.6, 7, 'f', 1.1); k.red(0.15, 6); k.loot([15.2, 8.2, 0], [0.7, 0.7, 0]); k.fake('arcade_a', 1.2, 4.6, 90); k.fake('metal_stool_01', 11.8, 6.4, 0); k.pic('s', 3, 0, 0.9); });
  breaker('arcade', 's', 12.2);
  b.take('canteen', 16, -20, { name: 'Café', bright: 1.1, ...dress('rounded_square_tiled_wall', 'terrazzo_tiles', '#b9583a', '#efe6cf'), drop: ['trashbag'] }); breaker('canteen', 'w', 5);
  b.room('dolls', 'Toy Shop', [62, 3, 71, 10], 3, dress('white_wall', 'laminate_floor_02', '#8c6f8f', '#ecd8b8'), (k) => {
    k.n('GothicCabinet_01', 1.15); k.n('Shelf_01', 4.2); k.n('Shelf_01', 5.3); k.n('drawer_cabinet', 7.4); k.e('Shelf_01', 2.4); k.e('Shelf_01', 3.5); k.e('GothicCabinet_01', 6.4); k.m('round_wooden_table_01', 5, 4.4, 20, 0, 0.75); k.m('carved_wooden_elephant', 5, 4.4, 30, 0.75, 4); k.m('rubber_duck_toy', 7.2, 6.6, -140, 0, 3); k.m('treasure_chest', 1.1, 6.9, 20); for (const [u, v, t] of [[3.9, 4.2, 78], [5.2, 5.5, 190], [6, 3.9, -70]]) k.m('garden_gnome', u, v, t, 0, 1.1); k.m('horse_statue_01', 7.6, 2.2, -60, 0, 5);
    k.lamp(2.8, 3.6); k.lamp(7.4, 4.4, 'f'); k.red(0.15, 5.4); k.loot([9.4, 7.3, 0]); k.fake('garden_gnome', 8.2, 4.6, -60, 1.6); });
  b.take('class', 67, -10, { name: 'Schoolroom' }); breaker('class', 'e', 3.4); b.take('ward', 78, 2, { name: 'Sick Bay' });

  // ---------- the car park ----------
  const pillars = []; for (const u of [6, 15, 24, 31]) for (const v of [4, 9, 14]) pillars.push([u, v, u, v]);
  b.room('park', 'Car Park', [4, 64, 40, 82], 3, { ...dress('painted_concrete', 'garage_floor', '#b8a23c', '#b9bcb6'), ceil: 'painted_concrete' }, (k) => {
    for (const [u, v, t] of [[3, 2], [3, 11], [10.5, 8.6], [10.6, 16.4], [19.6, 2.6], [19.8, 11.6], [27.6, 8.8], [28, 16.2], [35, 4.6], [34.8, 12]].map((q, i) => [...q, (i * 37) % 9 - 4 + (i % 3 ? 0 : 180)])) k.m('covered_car', u, v, t);
    for (const [u, v, t] of [[3, 7.2, 'f'], [11, 5, 'm'], [20, 7.4, 'f'], [28, 4.4, 'm'], [35, 9.2, 'f'], [11, 13, 'f'], [20, 16.4, 'm'], [28, 13, 'f'], [34.4, 16.6, 'm']]) k.lamp(u, v, t, 0.9); k.red(0.15, 15); k.red(18, 0.15); k.red(36.85, 2); k.red(24, 18.85);
    k.n('GothicCabinet_01', 7); k.n('GothicCabinet_01', 25); k.s('GothicCabinet_01', 14); k.s('GothicCabinet_01', 31.6); k.w('GothicCabinet_01', 15.6); k.m('old_tyre', 7.5, 17.9, 20); k.m('old_tyre', 8.2, 18.2, 70); k.m('cone', 16.4, 6.2); k.m('cone', 17.4, 6.5); k.m('road_block', 24.6, 6.4, 80); k.m('Barrel_01', 36.3, 17.8); k.m('Barrel_01', 35.7, 18.3, 60); k.m('wooden_crate_01', 0.6, 9, 90); k.s('tool_cart', 21); k.m('propane_tank', 36.5, 7); k.loot([0.7, 18.3, 0], [36.3, 0.8, 0], [23.4, 11.6, 0]);
    k.fake('Barrel_01', 15.4, 10.6, 40); k.fake('cone', 23.2, 3, 0); k.fake('old_tyre', 31.5, 7, 60); b.LAIRS.push({ x: 20, z: 79.5 }); }, { walls: pillars });
  breaker('park', 'w', 12.6);

  // ---------- the yellow rooms. Nobody remembers building them ----------
  const maze = [[4, 0, 4, 5], [4, 9, 4, 12], [0, 7, 1, 7], [8, 3, 12, 3], [8, 4, 8, 8], [12, 6, 12, 11], [7, 11, 9, 11], [7, 12, 7, 15], [10, 15, 14, 15], [3, 15, 4, 15], [16, 0, 16, 4], [16, 8, 20, 8], [16, 9, 16, 12], [20, 2, 20, 5], [19, 12, 19, 16], [23, 5, 27, 5], [23, 6, 23, 10], [22, 13, 26, 13], [26, 9, 26, 10], [26, 16, 26, 18], [29, 8, 29, 14], [30, 2, 33, 2], [33, 3, 33, 6], [32, 11, 35, 11], [32, 14, 32, 16], [35, 15, 35, 15], [36, 6, 37, 6], [30, 18, 30, 18], [13, 18, 13, 18]];
  const yellow = { ...dress('stained_wallpaper', 'dirty_carpet', '#b79a3c', '#cdb04c'), ceil: 'office_ceiling', ceilTile: 12, ground: '#e6c97a' };
  // two halves, so that only what can be seen is drawn
  for (const [key, u0, u1] of [['yellow', 0, 18], ['yellow2', 19, 37]]) b.room(key, 'Yellow Rooms', [49 + u0, 64, 49 + u1, 82], 2.7, yellow, (k) => {
    const at = (u) => u - u0, mine = (u) => u >= u0 && u < u1 + 1;
    for (const [u, v, t] of [[2.5, 3, 'm'], [6.5, 6.5, 'f'], [2.5, 11, 'm'], [6, 17, 'f'], [10.5, 9.5, 'm'], [13.5, 2, 'f'], [14.5, 13, 'm'], [18.2, 6, 'f'], [11, 17.3, 'm'], [17.5, 17.5, 'm'], [22, 3, 'm'], [25.5, 8, 'f'], [21.6, 11, 'm'], [27.5, 2.6, 'm'], [23, 16.5, 'f'], [28, 15.5, 'm'], [31.5, 5, 'm'], [31, 10, 'f'], [35.5, 9, 'm'], [34, 13.5, 'f'], [34.5, 17.5, 'm'], [36, 3, 'f']]) if (mine(u)) k.lamp(at(u), v, t, 0.9);
    for (const [u, v, side] of [[6, 0, 'n'], [1.4, 0, 's'], [14.4, 0, 'n'], [22.4, 0, 's'], [36.4, 0, 'n'], [34, 0, 's']]) if (mine(u)) k[side]('GothicCabinet_01', at(u)); if (!u0) { k.w('GothicCabinet_01', 9.6); k.m('SchoolChair_01', 10.2, 6.6, 40); k.m('SchoolChair_01', 6, 13.6, 200); k.m('WetFloorSign_01', 2.4, 5.6, 30); k.loot([11, 4.6, 0], [1, 17, 0]); k.fake('SchoolChair_01', 14.4, 9.6, 90); k.fake('painted_wooden_chair_01', 9.4, 13.4, 10); k.red(0.15, 3); } else { k.e('GothicCabinet_01', 8.4); k.m('SchoolChair_01', 5.6, 8.4, 130); k.m('painted_wooden_chair_01', 13.6, 6.6, -60); k.m('television_02', 11.6, 16.4, 30); k.loot([18.2, 17.9, 0], [9.4, 7.4, 0]); k.fake('SchoolChair_01', 15.4, 8.8, 20); k.fake('WetFloorSign_01', 4.6, 14.9, 0); k.red(18.85, 13); b.LAIRS.push({ x: 84, z: 73.4 });
      k.note(11.6, 15.6, 0, 20, 'On the carpet, in pencil', 'We did not build this part.\n\nThe plans stop at South Lane. Wren came down with a tape measure on Tuesday and said the tape ran out. He had brought the long one.\n\nThe lamps were on when we broke through. Somebody had been paying for them.'); }
  }, { walls: maze.map(([a, c, d, e]) => [Math.max(a, u0) - u0, c, Math.min(d, u1) - u0, e]).filter(([a, , d]) => a <= d) });
  breaker('yellow2', 'e', 4); breaker('yellow', 'n', 11);
  breaker('h3b', 'e', 0.7); breaker('h11b', 'e', 3.3);
  breaker('dolls', 'w', 3.2); breaker('ward', 'n', 4.5); breaker('h6b', 's', 3.2); breaker('h7b', 'e', 3.3); breaker('park', 'e', 2); breaker('h9', 'w', 0.8);

  b.take('bay', 3, 0, { name: 'Exit' });
  b.DOORS.push([44, 9, 45, 9, 'bay'], [40, 12, 41, 13, 'play'], [40, 18, 41, 19, 'play'], [10, 21, 11, 22, 'play'], [30, 21, 31, 22, 'play'], [48, 15, 49, 16, 'arcade'], [57, 22, 58, 22, 'arcade'], [48, 10, 49, 11, 'canteen'], [54, 12, 55, 12, 'canteen'], [60, 5, 61, 6, 'dolls'], [63, 11, 64, 12, 'dolls'], [66, 18, 68, 19, 'class'], [73, 22, 74, 22, 'class'], [79, 16, 79, 17, 'ward'], [84, 22, 85, 22, 'ward'],
    [14, 62, 15, 63, 'park'], [33, 62, 34, 63, 'park'], [41, 70, 41, 71, 'park'], [41, 78, 41, 79, 'park'], [48, 67, 48, 68, 'yellow'], [48, 77, 48, 78, 'yellow'], [60, 62, 61, 63, 'yellow'], [76, 62, 77, 63, 'yellow2']);
  Object.assign(b, { W: 92, H: 85, STAIRS: null, GLASS: null, EXIT: { x: 44.5, z: 2, w: 3 }, EXITS: [{ x: 44.5, z: 2, w: 3, name: 'north' }, { x: 44.5, z: 83, w: 3, south: true, name: 'south' }], PHOTOS: [[38.5, 34.05, 0, 2.5, 2.1]], CRATE: null, INTERCOM: { x: 42.02, z: 5.9, y: 1.45 }, START: { x: 45, z: 44.5, yaw: 0 }, PEN: { x: 84, z: 73.4 }, FAR: { x: 20, z: 79.5 }, CALL: { x: 8, z: 18.6 }, NEST: { x: 84, z: 24.4 }, BOX: { x: 45, z: 20 }, OTHER: { x: 45, z: 30 }, DESK: null, FUSE: null, CAMS: [], DUMMIES: [], TAPE_SPOTS: [] });
  b.AT.hall = [18.8, 19.6]; b.SPOTS = b.SPOTS.filter(([x, z]) => !(x > 43 && x < 50 && z < 9)); b.NOTES = b.NOTES.filter((n) => n.title !== 'Bay door: voice lock');
  return b;
}
