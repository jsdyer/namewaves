import test from 'node:test';
import assert from 'node:assert/strict';
import {selectRace, nameHash, order} from '../web/race.mjs';

const rows = [
  {ca:'Aron',caRank:1109,isRank:[1]},
  {ca:'Oliver',caRank:9,isRank:[9]},
  {ca:'Alexander',caRank:28,isRank:[3]}
];
const rounds = {iceland:{rows,winner:1},extra:{rows,winner:0}};

test('cards follow each country’s order without changing the choices',()=>{
  assert.deepEqual(order(rows,'ca'),[1,2,0]);
  assert.deepEqual(order(rows,'is'),[0,2,1]);
  assert.equal(rows[0].ca,'Aron');
});

test('shared questions omit the selected name and results restore the highlighted line',()=>{
  assert.equal(nameHash(selectRace(rounds,'')),'#race=iceland&view=play');
  const answer='#race=iceland&view=answer&pick=Aron';
  const result=selectRace(rounds,answer);
  assert.equal(result.active,0);
  assert.equal(nameHash(result),answer);
  assert.equal(nameHash(selectRace(rounds,'#race=extra&view=play&pick=Oliver')),'#race=extra&view=play');
});

test('unrecognized rounds and labels only select existing matches',()=>{
  assert.equal(nameHash(selectRace(rounds,'#race=__proto__&view=answer&pick=Outside')),
    '#race=iceland&view=answer');
  assert.equal(nameHash(selectRace(rounds,'#race=extra&view=submit')),'#race=extra&view=play');
});
