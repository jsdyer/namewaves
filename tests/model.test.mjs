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

import {rankHistory,bestRank} from '../web/model.mjs';
test('a spelling can share a position and appear in a second group without creating a count',()=>{
  const data={'2011':{M:['John']},'2012':{M:['Jay / Joe / Jay','Jay']}};
  const rows=rankHistory(data,'M','JAY');
  assert.deepEqual(rows[0].matches,[{rank:1,group:'Jay / Joe / Jay'},{rank:2,group:'Jay'}]);
  assert.deepEqual(rows[1].matches,[]);
  assert.deepEqual(bestRank(rows),{rank:1,years:['2012']});
  assert.equal(bestRank(rankHistory(data,'M','JANE')),null);
});
import {annualPoints} from '../web/model.mjs';
test('the chart distinguishes withheld, missing, disputed and numeric years',()=>{
  const rows=[[2000,5,1],[2002,null,null,'<5'],[2003,null,null,[5,6]]];
  const points=annualPoints(rows,[2000,2003]);
  assert.deepEqual(points.map(p=>p.value),[5,null,null,null]);
  assert.deepEqual(points.slice(1).map(p=>p.note),['No published count','Fewer than 5','Conflicting counts in the source']);
});
