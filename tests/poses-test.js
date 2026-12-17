const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const motion = {};
vm.runInNewContext(fs.readFileSync(require.resolve('../motion.js'), 'utf8'), motion);
const {pose} = motion.CezMotion;

for (const mode of ['wink', 'heart', 'landing', 'success', 'error', 'notification']) {
  const rest = pose(mode, 0, false, 0);
  let changed = false;
  for (let frame=1; frame<=180; frame++) {
    const current = pose(mode, frame/60, false, 0);
    for (const [field,value] of Object.entries(current)) {
      assert.ok(Number.isFinite(value));
      if (Math.abs(value-rest[field]) > .01) changed=true;
    }
    assert.deepEqual(pose(mode, frame/60, true, 1), pose(mode, 0, true, 0));
  }
  assert.ok(changed, mode);
  const end = pose(mode, 3, false, 0);
  for (const field of Object.keys(rest)) assert.ok(end[field] === rest[field], mode + " " + field);
}
assert.ok(pose('turbo', .4, false, -1).tilt < 0);
assert.ok(pose('turbo', .4, false, 1).tilt > 0);
assert.equal(pose('working', .4, true, 0).focus, 1);
console.log('PASS finite poses, one-shot reactions, direction and reduced motion');
