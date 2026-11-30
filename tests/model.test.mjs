import test from 'node:test';
import assert from 'node:assert/strict';
import {exactName,findNames,peak} from '../web/model.mjs';

test('preserves distinct source spellings while offering accent-insensitive suggestions',()=>{
  const entries=[['JOSÉ','1'],['JOSE','2'],['JOY','3']];
  assert.equal(exactName(entries,'josé')[0],'JOSÉ');
  assert.equal(exactName(entries,'Jose')[0],'JOSE');
  assert.deepEqual(findNames(entries,'jo'),entries);
  assert.equal(exactName(entries,'Nova'),undefined);
});
test('preserves equal peak years and excludes unresolved values',()=>{
  assert.deepEqual(peak([[1920,10,2],[1921,null,null,[11,12]],[1922,10,3]]),{count:10,years:[1920,1922]});
  assert.equal(peak([[1960,null,null,[149,147]]]),null);
});
