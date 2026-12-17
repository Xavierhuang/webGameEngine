// Exercise the gallery's persisted block shape with the real interpreter.
// Only scene movement, rendering and the keyboard are simulated here.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EXAMPLE_GAMES, exampleBlockData, examplePosition, examplePlayerControlled } = require('../.build/lib/examples/catalog');
const { legacyPlayerPosition } = require('../.build/lib/player/objectPlacement');
const { ObjectRuntime, RuntimeWorld } = require('../.build/lib/runtime/interpreter');

function play(slug) {
  const game = EXAMPLE_GAMES.find(g => g.id === slug);
  const world = new RuntimeWorld();
  const actors = new Map();
  const keys = {};
  function add(object, id = object.name) {
    const [position_x, position_y, position_z] = examplePosition(object);
    const [x, y, z] = legacyPlayerPosition({ position_x, position_y, position_z });
    const pos = { x, y, z };
    const actor = { object, pos, visible: true };
    const context = {
      getPosition: () => pos,
      setPosition: (x, y, z) => Object.assign(pos, { x, y, z }),
      changePosition(dx, dy, dz) { pos.x += dx; pos.y += dy; pos.z += dz; },
      move(dx, dz) { pos.x += dx; pos.z += dz; },
      getKeys: () => keys,
      setVisible: value => { actor.visible = value; },
      playSound() {}, rotate() {},
    };
    const hooks = {
      name: object.name, isClone: world.isClone(id), getPosition: context.getPosition,
      getRadius: () => 0.65, isTouchable: () => actor.visible,
    };
    world.register(id, hooks);
    if (hooks.isClone) {
      // React replays registration on mount in the development preview.
      world.unregister(id);
      world.register(id, hooks);
      assert.ok(world.isClone(id), 'remounting must preserve clone identity');
    }
    const blocks = object.blocks.map(block => ({
      block_type: block.block_type,
      block_data: JSON.stringify(exampleBlockData(block)),
    }));
    actor.runtime = new ObjectRuntime(id, blocks, world.vars, context, world, {
      isClone: world.isClone(id),
      playerControlled: examplePlayerControlled(object),
    });
    actors.set(id, actor);
    world.attachRuntime(id, actor.runtime);
  }
  world.onSpawnClone = (source, id) => add(actors.get(source).object, id);
  world.onDespawnClone = id => { world.unregister(id); actors.delete(id); };
  for (const obj of game.objects) add(obj);
  let time = 0;
  function step(frames = 1) {
    for (let i = 0; i < frames && world.gameOutcome().state === 'playing'; i++) {
      for (const actor of [...actors.values()]) actor.runtime.step(0.05, time);
      time += 0.05;
    }
    assert.deepEqual(world.scriptErrors, []);
  }
  step(12);
  const player = game.objects[0].name;
  return {
    world, keys, step, player: actors.get(player).pos,
    clones: name => [...actors].filter(([id, a]) => world.isClone(id) && a.object.name === name).map(([, a]) => a.pos),
    value: name => world.vars.get(player, name),
    outcome: () => world.gameOutcome().state,
  };
}

for (const [slug, pickup, counter, count] of [
  ['coin-rush', 'Coin', 'score', 6],
  ['star-racer', 'Ring', 'rings', 5],
]) {
  test(slug + ' starts clear and wins only after the last pickup', () => {
    const game = play(slug);
    const targets = game.clones(pickup);
    assert.equal(targets.length, count);
    assert.equal(new Set(targets.map(p => p.x + ',' + p.z)).size, count);
    for (const [i, target] of targets.entries()) {
      assert.equal(game.outcome(), 'playing');
      assert.equal(game.value(counter), i);
      Object.assign(game.player, { x: target.x, z: target.z });
      game.step(3);
    }
    assert.equal(game.value(counter), count);
    assert.equal(game.outcome(), 'won');
  });
  test(slug + ' times out if the player stays still', () => {
    const game = play(slug);
    game.step(1100);
    assert.equal(game.value(counter), 0);
    assert.equal(game.value('seconds'), 0);
    assert.equal(game.outcome(), 'lost');
  });
}

test('one touch-pad press moves the same distance as an arrow or WASD', () => {
  const travel = keys => {
    const game = play('coin-rush');
    Object.assign(game.keys, keys);
    game.step(6);
    return game.player.x;
  };
  const arrow = travel({ arrowright: true });
  assert.ok(arrow > 0);
  assert.equal(travel({ d: true }), arrow);
  assert.equal(travel({ d: true, arrowright: true }), arrow);
});

test('Maze Escape requires the key, then the chest', () => {
  const game = play('maze-escape');
  assert.deepEqual(game.player, { x: -4, y: -2, z: -3 });
  Object.assign(game.player, { x: 4, z: 3 });
  game.step(2);
  assert.equal(game.outcome(), 'playing');
  game.player.z = -3;
  game.step(24);
  assert.equal(game.value('keys'), 1);
  game.player.z = 3;
  game.step();
  assert.equal(game.outcome(), 'won');
});

test('Star Tapper accepts individual clicks and wins on tap 25', () => {
  const game = play('star-tapper');
  for (let i = 0; i < 25; i++) {
    assert.equal(game.outcome(), 'playing');
    game.world.notifyClicked('Star');
    game.step();
  }
  assert.equal(game.value('taps'), 25);
  assert.equal(game.outcome(), 'won');
});

test('Asteroid Dodge ends on contact with a falling rock', () => {
  const game = play('asteroid-dodge');
  game.step(8);
  game.player.x = game.clones('Rock')[0].x;
  game.step(65);
  assert.equal(game.outcome(), 'lost');
});

test('Space Defender counts visible clone hits and reaches the win condition', t => {
  // Spawn in one predictable lane, so shots cannot miss due to a random turn.
  t.mock.method(Math, 'random', () => 0.5);
  const game = play('space-defender');
  game.keys[' '] = true;
  game.step(600);
  assert.equal(game.value('shot down'), 12);
  assert.equal(game.outcome(), 'won');
});
