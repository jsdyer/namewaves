import test from 'node:test';
import assert from 'node:assert/strict';
import {centuryPairs, centuryStreaks} from '../web/model.mjs';

test('calendars shift 100 years even across missing, suppressed and conflicting records', () => {
  const rows = [[1913,11,2],[1914,null,null,'<5'],[1915,null,null,[10,13]],
    [1917,14,1],[2013,11,81],[2014,8,2],[2015,5,40],[2017,7,20]];
  const {pairs, selected} = centuryPairs(rows, [1913,2017], 2014);
  assert.deepEqual(pairs.map(p=>p.gap), [0,null,null,null,-7]);
  assert.equal(selected.a.year, 1914);
  assert.equal(selected.a.note, 'Fewer than 5');
  assert.equal(pairs[2].a.note, 'Conflicting counts in the source');
  assert.equal(pairs[3].b.note, 'No published count');
  assert.equal(pairs[0].b.rank, 81);
  assert.equal(centuryPairs(rows, [1913,2017], NaN).selected.a.year, 1913);
  assert.equal(centuryPairs(rows, [1913,2017], 1917).selected.b.year, 2017);
  assert.equal(centuryPairs(rows, [1913,2012]).selected, undefined);
});

test('suggests a comparable pair for a new name and preserves partial histories', () => {
  assert.equal(centuryPairs([[1918,5],[2018,10],[2019,5]], [1917,2019]).selected.gap, 5);
  const {selected} = centuryPairs([[2017,10]], [1917,2019]);
  assert.equal(selected.a.value, null);
  assert.equal(selected.b.value, 10);
  assert.equal(selected.gap, null);
});

test('two matches must use the same spelling and series in adjacent years', () => {
  const matches = [['SUE','F',1924,16],['PAT','F',1924,14],['PÁT','F',1923,11],
    ['PAT','M',1923,11],['PAT','F',1922,9],['SUE','F',1923,8]];
  assert.deepEqual(centuryStreaks(matches), [['SUE','F',1923,8]]);
});
