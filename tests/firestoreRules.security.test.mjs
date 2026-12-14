import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const maintenanceBlock = rules.match(/match \/maintenanceRecords\/\{recordId\} \{([\s\S]*?)\n    \}/)?.[1];

test('maintenance records are restricted to staff for both get and list', () => {
  assert.ok(maintenanceBlock, 'maintenanceRecords rules block must exist');
  assert.match(maintenanceBlock, /allow get: if isValidId\(recordId\) && isStaff\(\);/);
  assert.match(
    maintenanceBlock,
    /allow list: if isValidId\(recordId\) && isStaff\(\) && existing\(\)\.status in/,
    'ordinary signed-in members must not list internal maintenance records',
  );
});
