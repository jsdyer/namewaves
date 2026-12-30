import test from 'node:test';
import assert from 'node:assert/strict';
import {exactName,findNames,initial,peak} from '../web/model.mjs';

test('selects the same spelling index for accent variants and never uses raw path characters',()=>{
  assert.equal(initial('  Éva '),'e');
  assert.equal(initial('E\u0301va'),'e');
  assert.equal(initial('eva'),'e');
  assert.equal(initial('/name'),'other');
  assert.equal(initial(''),'other');
});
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

import {pairedNames,nameChoices} from '../web/model.mjs';
test('a group may match separate Canadian spellings without duplicating its count',()=>{
  const lists=pairedNames([['EMILIA',477,52,'ab'],['EMELIA',58,507,'bb'],['NOEMIE',5,3100,'cd']],
                          [{group:'Emilía/Emelía',rank:'1',count:32},{group:'Katla',rank:'7-8',count:24}]);
  assert.equal(lists.canada.length,3);
  assert.equal(lists.shared.length,2);
  assert.equal(lists.iceland[0].matches.length,2);
  assert.equal(lists.iceland[0].count,32);
  assert.equal(lists.canada[1].matches[0],lists.canada[0].matches[0]);
  assert.deepEqual(lists.iceland[1].matches,[]);
  assert.deepEqual(lists.canada[2].matches,[]);
  assert.deepEqual(nameChoices(lists,'emilía'),['EMILIA','Emilía']);
  assert.deepEqual(nameChoices(lists,'kat'),['Katla']);
});

test('ties, alternate accent forms within one group and extra records are preserved',()=>{
  const groups=[{group:'Róbert/Robert',rank:'26-31',count:17},{group:'Sölvi',rank:'1',count:60}];
  const lists=pairedNames([['ROBERT',107,161,'ff'],['SOLVI',8,2029,'ae']],groups);
  assert.equal(lists.shared[0].matches.length,1);
  assert.equal(lists.shared[0].matches[0].rank,'26-31');
  assert.equal(lists.shared[1].matches[0].group,'Sölvi');
  assert.equal(lists.iceland[0].matches.length,1);
});

import {petListing} from '../web/model.mjs';
test('offer actual pet rankings for the same spelling, with the displayed fallback year',()=>{
  const groups={'2020-cat':{rows:[['LUNA',122,2]]},'2022-dog':{rows:[['LUNA',101,1]]}};
  assert.deepEqual(petListing(groups,'LUNA',2020),{date:'2020',ranks:['Cats #2'],url:'/petnamewaves/#name=LUNA&year=2020&mode=rank'});
  assert.equal(petListing(groups,'LUNA',1990).date,'2022');
  for(const v of ['LUN','LÚNA','LUNA & MIA']) assert.equal(petListing(groups,v,2020),null);
  assert.equal(petListing({'2020-dog':{rows:[['MAX',1,1],['MAX',1,2]]}},'MAX',2020),null);
});

import {matchedYears,rankPoints,seriesCSV} from '../web/model.mjs';
test('paired observations skip missing counts and retain tied distances in order',()=>{
  const left=annualPoints([[1995,18,1],[1996,50,2],[1997,3,4],[1998,20,1],[1999,11,2]],[1995,1999]);
  const right=annualPoints([[1995,8,2],[1996,null,null,'<5'],[1997,13,1],[1998,20,1],[1999,11,2]],[1995,1999]);
  assert.deepEqual(matchedYears(left,right),{
    first:1,second:1,tied:2,count:4,widest:[1995,1997],nearest:[1998,1999]
  });
  assert.deepEqual(matchedYears(left,annualPoints([],[1995,1999])),{
    first:0,second:0,tied:0,count:0,widest:[],nearest:[]
  });
  assert.throws(()=>matchedYears(left,right.slice(1)),/line up/);
});

test('smaller rank leads and two spellings can share one group',()=>{
  const rows={'2007':{F:['Jill / Jan','Pam']},'2008':{F:['Jan','Jill']},'2009':{F:['Jan']}};
  const [jill,jan]=['JILL','JAN'].map(name=>rankPoints(rankHistory(rows,'F',name)));
  assert.deepEqual(matchedYears(jill,jan,true),{
    first:0,second:1,tied:1,count:2,widest:[2008],nearest:[2007]
  });
  const csv=seriesCSV([{name:'Jill',points:jill}],{label:'Manitoba',url:'https://example.org/'},'F',true);
  assert.match(csv,/"2007","","","1","#1 Jill \/ Jan"/);
  assert.match(csv,/"2009","","","","Outside the published list"/);
});

test('CSV distinguishes a withheld count from a zero and protects spreadsheet cells',()=>{
  const points=annualPoints([[2000,null,null,'<5'],[2001,0,12]],[2000,2001]);
  const csv=seriesCSV([{name:'=A1',points}],{label:'Area',url:'https://example.org/'},'M',false);
  assert.match(csv,/"'=A1","Area","M","2000","","","","Fewer than 5"/);
  assert.match(csv,/"2001","0","12","",""/);
});
