import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const layout = JSON.parse(readFileSync(new URL('../city-level-01-layout.json', import.meta.url), 'utf8'));
const expected = { districts: 9, streets: 14, buildings: 18, objectives: 7, props: 90 };
assert.equal(layout.mapId, 'CITY-01-KALDAR', 'Unexpected city map ID.');
assert.equal(layout.units, 'metres', 'City layout must use metres.');
assert.equal(layout.origin?.meaning, 'Civic Plaza centre', 'City origin must remain at Civic Plaza.');
assert.equal(layout.districts.length, expected.districts, 'Unexpected district count.');
assert.equal(layout.streets.length, expected.streets, 'Unexpected street segment count.');
assert.equal(layout.buildings.length, expected.buildings, 'Unexpected building footprint count.');
assert.equal(layout.objectives.length, expected.objectives, 'Unexpected objective count.');
assert.equal(layout.props?.length, expected.props, 'Unexpected Level 0 ground-prop count.');
const enclosedBuildings = layout.buildings.filter(building => !building.openSpace);
assert.ok(Math.max(...enclosedBuildings.map(building => building.footprint[0])) <= 30.1,
  'The compact Level 0 pass must keep enclosed buildings at or below 30 m frontage width.');
assert.ok(Math.max(...enclosedBuildings.map(building => building.height)) <= 11,
  'The compact Level 0 pass must keep building shell heights at or below 11 m.');

function intersects(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
}
function streetRect(street) {
  if (street.axis === 'x') {
    return {
      x0: street.centre - street.width / 2,
      x1: street.centre + street.width / 2,
      z0: street.zMin,
      z1: street.zMax
    };
  }
  assert.equal(street.axis, 'z', 'Street axis must be x or z.');
  return {
    x0: street.xMin,
    x1: street.xMax,
    z0: street.centre - street.width / 2,
    z1: street.centre + street.width / 2
  };
}
function sidewalkRects(street) {
  if (street.route === 'alley') return [];
  if (street.axis === 'x') {
    const left = street.centre - street.width / 2;
    const right = street.centre + street.width / 2;
    return [
      { x0: left - 2.5, x1: left, z0: street.zMin, z1: street.zMax },
      { x0: right, x1: right + 2.5, z0: street.zMin, z1: street.zMax }
    ];
  }
  const near = street.centre - street.width / 2;
  const far = street.centre + street.width / 2;
  if (street.sidewalkSide === 'north') {
    return [{ x0: street.xMin, x1: street.xMax, z0: near - 2.5, z1: near }];
  }
  if (street.sidewalkSide === 'south') {
    return [{ x0: street.xMin, x1: street.xMax, z0: far, z1: far + 2.5 }];
  }
  return [
    { x0: street.xMin, x1: street.xMax, z0: near - 2.5, z1: near },
    { x0: street.xMin, x1: street.xMax, z0: far, z1: far + 2.5 }
  ];
}
function buildingRect(building) {
  const [x, z] = building.centre;
  const [width, depth] = building.footprint;
  assert.ok(width > 0 && depth > 0, building.id + ' must have positive footprint dimensions.');
  return { x0: x - width / 2, x1: x + width / 2, z0: z - depth / 2, z1: z + depth / 2 };
}
function propRect(prop) {
  const [x,z] = prop.position;
  const [width,depth] = prop.size;
  assert.ok(width > 0 && depth > 0 && prop.height > 0, prop.id + ' must have positive dimensions.');
  assert.ok(typeof prop.collider === 'boolean', prop.id + ' must declare collider metadata.');
  assert.ok(['none','soft','hard'].includes(prop.coverClass), prop.id + ' has an invalid cover class.');
  return { x0:x-width/2, x1:x+width/2, z0:z-depth/2, z1:z+depth/2 };
}

const districtById = new Map(layout.districts.map(item => [item.id, item]));
const footprints = layout.buildings.map(building => ({ building, rect: buildingRect(building) }));
for (const item of footprints) {
  const { building, rect } = item;
  const district = districtById.get(building.district);
  assert.ok(district, building.id + ' references an unknown district.');
  const bounds = district.bounds;
  assert.ok(rect.x0 >= bounds.xMin && rect.x1 <= bounds.xMax &&
    rect.z0 >= bounds.zMin && rect.z1 <= bounds.zMax,
    building.id + ' must fit fully inside ' + building.district + '.');
}

for (let i = 0; i < footprints.length; i++) {
  for (let j = i + 1; j < footprints.length; j++) {
    assert.ok(!intersects(footprints[i].rect, footprints[j].rect),
      footprints[i].building.id + ' overlaps ' + footprints[j].building.id + '.');
  }
}

const roadRects = layout.streets.map(street => ({ street, rect: streetRect(street) }));
for (const { building, rect } of footprints) {
  for (const { street, rect: road } of roadRects) {
    assert.ok(!intersects(rect, road), building.id + ' overlaps road ' + street.id + '.');
    for (const sidewalk of sidewalkRects(street)) {
      assert.ok(!intersects(rect, sidewalk), building.id + ' overlaps sidewalk beside ' + street.id + '.');
    }
  }
}

const buildingsById = new Map(layout.buildings.map(building => [building.id, building]));
for (const objective of layout.objectives) {
  const [x, z] = objective.position;
  assert.ok(x >= layout.bounds.minX && x <= layout.bounds.maxX &&
    z >= layout.bounds.minZ && z <= layout.bounds.maxZ,
    objective.id + ' must remain within the city bounds.');
  for (const building of layout.buildings) {
    if (building.openSpace) continue;
    const rect = buildingRect(building);
    assert.ok(!(x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1),
      objective.id + ' is hidden inside building ' + building.id + '.');
  }
  if (districtById.has(objective.district)) {
    const b = districtById.get(objective.district).bounds;
    assert.ok(x >= b.xMin && x <= b.xMax && z >= b.zMin && z <= b.zMax,
      objective.id + ' must be inside its assigned district.');
  }
}

const propIds = new Set();
const propFootprints = layout.props.map(prop => ({ prop, rect: propRect(prop) }));
const propsByDistrict = new Map();
for (const { prop, rect } of propFootprints) {
  assert.ok(!propIds.has(prop.id), 'Duplicate ground-prop ID: ' + prop.id);
  propIds.add(prop.id);
  const district = districtById.get(prop.district);
  assert.ok(district, prop.id + ' references an unknown district.');
  const bounds = district.bounds;
  assert.ok(rect.x0 >= bounds.xMin && rect.x1 <= bounds.xMax &&
    rect.z0 >= bounds.zMin && rect.z1 <= bounds.zMax,
    prop.id + ' must fit inside ' + prop.district + '.');
  propsByDistrict.set(prop.district, (propsByDistrict.get(prop.district) || 0) + 1);

  for (const { building, rect: buildingBounds } of footprints) {
    if (building.openSpace) continue;
    assert.ok(!intersects(rect, buildingBounds),
      prop.id + ' overlaps building ' + building.id + '.');
  }
  for (const { street, rect: road } of roadRects) {
    assert.ok(!intersects(rect, road),
      prop.id + ' overlaps road ' + street.id + '.');
    for (const sidewalk of sidewalkRects(street)) {
      assert.ok(!intersects(rect, sidewalk),
        prop.id + ' overlaps sidewalk beside ' + street.id + '.');
    }
  }
  for (const objective of layout.objectives) {
    const [x,z] = objective.position;
    const dx = Math.max(rect.x0-x,0,x-rect.x1);
    const dz = Math.max(rect.z0-z,0,z-rect.z1);
    assert.ok(Math.hypot(dx,dz) >= 5,
      prop.id + ' is too close to objective ' + objective.id + '.');
  }
}
for (let i=0;i<propFootprints.length;i++) {
  for (let j=i+1;j<propFootprints.length;j++) {
    assert.ok(!intersects(propFootprints[i].rect,propFootprints[j].rect),
      propFootprints[i].prop.id + ' overlaps ' + propFootprints[j].prop.id + '.');
  }
}
const civicPlazaPlayerLane = { x0: -1, x1: 1, z0: -31, z1: 31 };
for (const { prop, rect } of propFootprints) {
  if (prop.district === 'D05') {
    assert.ok(!intersects(rect, civicPlazaPlayerLane),
      prop.id + ' blocks the central pedestrian traversal lane through Civic Plaza.');
  }
}
assert.equal(layout.props.filter(prop=>prop.type==='market-crate').length,3,'Old Market must contain three measured produce crates.');
assert.equal(layout.props.filter(prop=>prop.type==='roadside-planter').length,14,'Level 0 must contain fourteen measured roadside cover planters.');
assert.equal(layout.props.filter(prop=>prop.type==='roadside-planter'&&prop.collider&&prop.coverClass==='hard').length,14,'Roadside planters must be hard cover with collision.');
assert.equal(layout.props.filter(prop=>prop.type==='roadside-car'&&prop.collider&&prop.coverClass==='hard').length,8,'Eight roadside vehicles must be hard cover with collision.');
assert.equal(layout.props.filter(prop=>prop.type==='market-crate'&&prop.collider&&prop.coverClass==='soft').length,3,'Market crates must be soft cover with collision.');
assert.equal(propsByDistrict.size, 9, 'Every district must receive Level 0 ground props.');
assert.equal(layout.props.filter(prop => prop.coverClass !== 'none').length, 61,
  'The Level 0 detail pass must contain 53 hard/soft cover pieces.');
assert.equal(layout.props.filter(prop => prop.collider).length, 89,
  'The Level 0 detail pass must expose 81 collision candidates (gantry is visual-only).');

const adjacency = new Map(layout.streets.map(street => [street.id, new Set()]));
for (let i = 0; i < roadRects.length; i++) {
  for (let j = i + 1; j < roadRects.length; j++) {
    if (intersects(roadRects[i].rect, roadRects[j].rect)) {
      adjacency.get(roadRects[i].street.id).add(roadRects[j].street.id);
      adjacency.get(roadRects[j].street.id).add(roadRects[i].street.id);
    }
  }
}
const seen = new Set();
const pending = [layout.streets[0].id];
while (pending.length) {
  const id = pending.pop();
  if (seen.has(id)) continue;
  seen.add(id);
  for (const neighbour of adjacency.get(id) || []) pending.push(neighbour);
}
assert.equal(seen.size, layout.streets.length, 'The road network must be one connected traversable graph.');

const requiredPlazaConnectors = ['plaza-north-connector', 'plaza-south-connector'];
for (const id of requiredPlazaConnectors) {
  assert.ok(adjacency.has(id), 'Missing civic-plaza loop connector: ' + id);
}
assert.ok(adjacency.get('plaza-north-connector').has('central-avenue-north'),
  'North plaza connector must meet north Central Avenue.');
assert.ok(adjacency.get('plaza-south-connector').has('central-avenue-south'),
  'South plaza connector must meet south Central Avenue.');
assert.ok(adjacency.get('plaza-north-connector').has('plaza-west-bypass') &&
  adjacency.get('plaza-north-connector').has('plaza-east-bypass'),
  'North connector must join both plaza bypass lanes.');
assert.ok(adjacency.get('plaza-south-connector').has('plaza-west-bypass') &&
  adjacency.get('plaza-south-connector').has('plaza-east-bypass'),
  'South connector must join both plaza bypass lanes.');

console.log('Kaldar City layout validation passed:', JSON.stringify({
  districts: layout.districts.length,
  buildings: layout.buildings.length,
  streets: layout.streets.length,
  objectives: layout.objectives.length,
  props: layout.props.length,
  coverProps: layout.props.filter(prop => prop.coverClass !== 'none').length,
  marketCrates: layout.props.filter(prop=>prop.type==='market-crate').length,
  roadsideCoverPlanters: layout.props.filter(prop=>prop.type==='roadside-planter').length,
  roadsideCoverVehicles: layout.props.filter(prop=>prop.type==='roadside-car').length,
  colliderProps: layout.props.filter(prop => prop.collider).length,
  districtsWithProps: propsByDistrict.size,
  connectedStreetNetwork: seen.size,
  buildingRoadSidewalkDistrictChecks: 'passed',
  objectiveClearance: 'passed',
  civicPlazaLoop: 'connected'
}));
