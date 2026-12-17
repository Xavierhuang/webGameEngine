const { test } = require('node:test');
const assert = require('node:assert/strict');
const { editorPosition, storedPosition, placementFor, duplicatePosition } = require('../.build/lib/editor/sceneCoordinates');
const { groupRows } = require('../.build/lib/projects/groupRows');
const { matchesStarter } = require('../.build/lib/editor/starterSearch');

test('moving a template object preserves fractional coordinates and depth', () => {
  const object = { position_x: -2.65, position_y: 0.45, position_z: 0 };
  const [x, y, z] = editorPosition(object, false);
  assert.deepEqual([x,y,z], [-2.65, 0.45, 0]);
  assert.deepEqual(storedPosition({ x, y, z }, false), { x: -2.65, y: 0.45, z: 0 });
});

test('legacy positions round trip through the player coordinate system', () => {
  const object = { position_x: 625, position_y: 158, position_z: -2 };
  const [x, y, z] = editorPosition(object, true);
  assert.deepEqual(storedPosition({ x, y, z }, true), { x: 625, y: 158, z: -2 });
  assert.deepEqual(editorPosition({ position_x: 0, position_y: 0 }, true), [0, 0, 0]);
});

test('grouping preserves block order and skips rows without a parent', () => {
  const rows = [{ id: 'a', seq: 3 }, { id: 'b', seq: 2 }, { id: null, seq: 0 }, { id: 'a', seq: 1 }];
  const groups = groupRows(rows, row => row.id);
  assert.equal(groups.size, 2);
  assert.deepEqual(groups.get('a'), [rows[0], rows[3]]);
  assert.deepEqual(groups.get('b'), [rows[1]]);
});

test('non-Latin starter search narrows by localized aliases', () => {
  const fox = { id: 'fox', name: 'Fox', aliases: ['狐狸'] };
  assert.equal(matchesStarter(fox, '狐狸'), true);
  assert.equal(matchesStarter(fox, '小狗'), false);
});

test('editing a modern key stack repeatedly never adds a second action', () => {
  const { normalizeDbBlocks, logicToBlockly, blocklyToLogic } = require('../.build/lib/blockly/serializer');
  let program = [
    { id: 'h1', block_type: 'on_key_press', inputs: { key: 'ArrowLeft' } },
    { id: 'm1', block_type: 'move', inputs: { direction: 'left', distance: 125 } },
    { id: 'h2', block_type: 'on_key_press', inputs: { key: 'Space' } },
    { id: 'j1', block_type: 'jump' },
  ];
  for (let i = 0; i < 3; i++) {
    program = blocklyToLogic(logicToBlockly(normalizeDbBlocks(program)));
    assert.deepEqual(program.map(block => block.block_type), ['on_key_press', 'move', 'on_key_press', 'jump']);
    assert.equal(program[1].inputs.distance, 125);
  }
  const legacy = normalizeDbBlocks([{ id: 'old', block_type: 'on_key_press', block_data: { key: 'LEFT' } }]);
  assert.equal(legacy[1].inputs.direction, 'left');
});

test('copies stay near the source in template and legacy scenes', () => {
  assert.deepEqual(duplicatePosition({ position_x: 5.25, position_y: 2, position_z: 1 }, false), { x: 6.25, y: 2, z: 1.5 });
  assert.deepEqual(duplicatePosition({ position_x: 500, position_y: 300, position_z: 1 }, true), { x: 600, y: 300, z: 1.5 });
});

test('new objects leave room around the hero in both coordinate systems', () => {
  const hero = { type: 'character', position_x: 500, position_y: 300, position_z: 0 };
  const first = placementFor([hero], true, 'collectible');
  assert.deepEqual(first, { x: 660, y: 220, z: 0 });
  const coin = { type: 'collectible', position_x: first.x, position_y: first.y, position_z: first.z };
  assert.deepEqual(placementFor([hero, coin], true, 'collectible'), { x: 340, y: 220, z: 0 });
  const other = { ...hero, position_x: 0, position_y: -2 };
  assert.deepEqual(placementFor([other], false, 'character'), { x: 2.65, y: -2, z: 0 });
  assert.deepEqual(placementFor([other], false, 'obstacle'), { x: 1.6, y: -2, z: 0 });
});
