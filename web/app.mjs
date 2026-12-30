import {matchedYears,rankPoints,seriesCSV,petListing, annualPoints, exactName, findNames, initial, peak, rankHistory, bestRank, spellings} from './model.mjs';
import {mountRace} from './race.mjs';
const $ = id => document.getElementById(id);
const base = new URL('./', import.meta.url);
const number = new Intl.NumberFormat('en-CA');
function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}
// Only names found in the published lists are drawn on the blocks.
function spell(name) {
  const letters = Array.from((name || 'ABC').normalize('NFC').toUpperCase());
  const tiles = $('tiles');
  tiles.replaceChildren();
  function add(parent, tag, attributes) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,value] of Object.entries(attributes)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }
  if (letters.length > 12) {
    // Long spellings stay intact on a single strip.
    add(tiles,'rect',{x:44,y:42,width:512,height:95,rx:14,fill:'#fff4cb',stroke:'#2e3e77','stroke-width':4});
    add(tiles,'text',{x:300,y:94,textLength:470,lengthAdjust:'spacingAndGlyphs',fill:'#233363',
      'text-anchor':'middle','font-size':51}).textContent=letters.join('');
    return;
  }
  const palette = [
    ['#ff796e','#953444'], ['#ffd470','#ad5b28'], ['#57cdb5','#095755'],
    ['#bea7ff','#533d8e'], ['#ffabbc','#96344a'], ['#7ccafb','#265c9d']
  ];
  const pitch = Math.min(94,520/letters.length);
  letters.forEach((letter,i)=>{
    if (!letter.trim()) return;
    const x=300+(i-(letters.length-1)/2)*pitch;
    const y=86+Math.sin(x/42)*7;
    const tilt=[-10,5,-6,10,-9,4][i%6];
    const group=add(tiles,'g',{transform:'translate('+x+' '+y+') rotate('+tilt+')'});
    const [face,edge]=palette[i%palette.length];
    const width=pitch*.91;
    const height=Math.max(64,width);
    const rect={x:-width/2,y:-height/2,width,height,rx:width*.105};
    add(group,'rect',{...rect,transform:'translate(0,6)',fill:edge,stroke:edge,'stroke-width':3});
    add(group,'rect',{...rect,fill:face,stroke:edge,'stroke-width':3});
    add(group,'rect',{x:rect.x+5,y:rect.y+5,width:width-10,height:height-10,rx:4,
      fill:'none',stroke:'#fff4db','stroke-width':2});
    const fontSize=Math.min(width*.79,height*.79);
    add(group,'text',{x:0,y:fontSize*.3,fill:'#172e55','font-size':fontSize,
      'text-anchor':'middle'}).textContent=letter;
  });
}
const view = new URLSearchParams(location.search).get('view');
const comparing = view === 'iceland';
if (comparing) $('ice-art').append(document.querySelector('.name-art'));
spell();

async function data(path) {
  const url=new URL(path,base);
  url.search=new URL(import.meta.url).search;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load source data');
  return response.json();
}
function nameLink(label, name, area, sex) {
  const link = node('a',label);
  link.href = '?' + new URLSearchParams({name,area,sex});
  return link;
}

let petData, selectedName, initialYear;
function showPetListing(year) {
  const name=selectedName, result=$('pet-match');
  result.hidden=true;
  if (!name) return;
  petData ??= fetch('/petnamewaves/data/names.json',{credentials:'omit',referrerPolicy:'no-referrer'})
    .then(r=>r.ok?r.json():null).catch(()=>null);
  petData.then(groups=>{
    if(!groups || selectedName!==name) return;
    const found=petListing(groups,name,year);
    if(!found) return;
    const a=node('a','See '+name+' in Toronto’s pet rankings →');
    a.href=found.url;
    a.referrerPolicy='no-referrer';
    result.replaceChildren(a,node('br'),found.date+' · '+found.ranks.join(' · ')+' by licence count');
    result.hidden=false;
  });
}

let csvURL, shareURL;
$('copy').onclick=async()=>{
  const url=shareURL;
  try{
    await navigator.clipboard.writeText(url);
    if(shareURL===url)$('copy-status').textContent='Link copied';
  } catch {
    if(shareURL!==url)return;
    $('manual').hidden=false;
    $('manual').value=url;
    $('manual').select();
    $('copy-status').textContent='Copy the selected link.';
  }
};

function plot(lines,ranked,source,checked,sex,searchURL=location.href){
  const [{points}]=lines;
  const paired=lines.length===2;
  const slider=$('year-slider');
  const first=points[0].year,last=points.at(-1).year;
  const values=lines.flatMap(line=>line.points.map(p=>p.value).filter(Number.isFinite));
  const available=year=>lines.some(line=>line.points[year-first]?.value!=null);
  const peak=ranked ? Math.min(...values) : Math.max(...values);
  const primary=points.map(p=>p.value).filter(Number.isFinite);
  const best=ranked?Math.min(...primary):Math.max(...primary);
  const highest=points.find(p=>p.value===best)?.year;
  $('wave').hidden=!Number.isFinite(peak);
  $('pair-story').hidden=!paired;
  $('second-plot').hidden=$('label-first').hidden=$('label-second').hidden=!paired;
  $('wave').classList.toggle('paired',paired);
  $('copy-status').textContent='';
  $('manual').hidden=true;
  shareURL=searchURL;
  if(csvURL) URL.revokeObjectURL(csvURL);
  csvURL=URL.createObjectURL(new Blob([seriesCSV(lines,source,sex,ranked)],{type:'text/csv;charset=utf-8'}));
  $('csv').href=csvURL;
  $('csv').download='name-waves-'+source.id+'-'+sex+'.csv';
  function detail(p){
    if(p.value===null || ranked)return p.note;
    return number.format(p.value)+(p.rank?' · Rank '+p.rank:'');
  }
  if(paired){
    const [a,b]=lines;
    const stats=matchedYears(points,b.points,ranked);
    const names=[a.name,b.name];
    const summary=stats.count+' of '+points.length+' years with '+(ranked?'both spellings listed':'counts for both names');
    $('paired-total').textContent=summary+(stats.count?'.':' in this series. Try another region or spelling.');
    $('paired-tally').replaceChildren();
    if(stats.count){
      [stats.first,stats.second,stats.tied].forEach((count,i)=>{
        const label=i===2?'Tied':names[i]+(ranked?' ranked higher':' had more');
        const card=node('div');
        card.append(node('span',label),node('strong',count+(count===1?' year':' years')));
        $('paired-tally').append(card);
      });
    }
    for(const id of ['widest','nearest']){
      const target=stats[id];
      $(id).hidden=!target.length;
      $(id).onclick=()=>{
        const current=target.indexOf(Number(slider.value));
        jump(target[(current+1)%target.length]);
      };
    }
    $('first-col').textContent=a.name;
    $('second-col').textContent=b.name;
    $('both-annual').replaceChildren(...points.map((p,i)=>{
      const row=node('tr');
      row.id='annual-'+p.year;
      row.append(node('td',p.year),node('td',detail(p)),node('td',detail(b.points[i])));
      return row;
    }).reverse());
  }
  if($('wave').hidden) {
    const link=new URL(location.href);
    link.hash='';
    link.searchParams.delete('year');
    shareURL=link.href;
    $('copy').textContent='Copy search link';
    return;
  }
  $('metric').textContent=ranked?'Best listed position each year':'Published count each year';
  $('scale').textContent=(ranked?'Taller bars mean a better position. First place fills the chart.':
    (paired?'Both scales':'The bars')+' run from 0 to '+number.format(peak)+'.')+
    ' Grey marks show gaps. Choose a bar or move the slider. Arrows skip empty years.';
  $('first-year').textContent=first;
  $('last-year').textContent=last;
  $('publisher').href=source.url;
  $('publisher').textContent=source.source;
  $('checked').textContent=' · Checked '+checked.slice(0,10);
  slider.min=first;slider.max=last;
  const requested=points.find(p=>String(p.year)===initialYear && available(p.year));
  const firstPeak=highest??lines[1].points.find(p=>p.value===peak).year;
  slider.value=requested?.year??firstPeak;
  $('to-peak').textContent=ranked?'Best rank':'Peak year';
  $('to-peak').hidden=paired;
  $('to-peak').onclick=()=>jump(firstPeak);
  function jump(year) {
    slider.value=year;
    select();
  }
  function adjacent(i,step) {
    for(let j=i+step;j>=0 && j<points.length;j+=step) {
      if(available(points[j].year))return points[j].year;
    }
  }
  const strips=lines.map((line,n)=>{
    const area=$(n?'second-plot':'plot');
    const label=$(n?'label-second':'label-first');
    const bars=line.points.map(p=>{
      const bar=node('span');
      bar.title=line.name+' · '+p.year+' · '+detail(p);
      if(p.value===null)bar.className='gap';
      else bar.style.height=(100*(ranked?(source.limit+1-p.value)/source.limit:p.value/Math.max(peak,1)))+'%';
      return bar;
    });
    area.replaceChildren(...bars);
    area.onclick=event=>{
      const rect=area.getBoundingClientRect();
      jump(first+Math.floor(points.length*(event.clientX-rect.left)/rect.width));
    };
    return i=>{
      bars.forEach((bar,j)=>bar.classList.toggle('chosen',j===i));
      area.style.setProperty('--cursor',100*(i+.5)/bars.length+'%');
      label.textContent=line.name+' · '+detail(line.points[i]);
    };
  });
  function select(){
    const year=Number(slider.value), i=year-first, p=points[i];
    let label=year+' · '+detail(p);
    strips.forEach(render=>render(i));
    if(paired){
      const b=lines[1].points[i];
      const gap=Math.abs(p.value-b.value);
      const difference=p.value===null || b.value===null ? 'No comparison this year' :
        gap===0?'Tied':number.format(gap)+(ranked?(gap===1?' place':' places'):'')+' apart';
      label=year+' · '+difference;
    }
    $('reading').textContent=label;
    const back=$('century-return');
    back.hidden=true;
    if(source.id==='ontario' && !paired && p.value!==null) {
      const earlier=year+100<=last ? year : year-100;
      if(points[earlier-first]?.value!=null && points[earlier+100-first]?.value!=null) {
        back.textContent='Compare '+lines[0].name+' in '+earlier+' and '+(earlier+100)+' →';
        back.href='?'+new URLSearchParams({view:'century',name:lines[0].name,sex,year:earlier});
        back.hidden=false;
      }
    }
    for(const [id,step] of [['prev-point',-1],['next-point',1]]){
      const target=adjacent(i,step);
      $(id).disabled=target===undefined;
      $(id).onclick=target===undefined?null:()=>jump(target);
    }
    $('to-peak').disabled=year===firstPeak;
    showPetListing(year);
    const link=$('year-link');
    const url=new URL(searchURL);
    url.hash='';
    if(available(year))url.searchParams.set('year',String(year));
    else url.searchParams.delete('year');
    if(new URL(location.href).searchParams.has('year'))history.replaceState(null,'',url);
    link.hidden=!available(year);
    link.href=url.href;
    link.textContent='Link to '+year;
    shareURL=url.href;
    $('copy').textContent=available(year)?'Copy year link':'Copy search link';
    $('copy-status').textContent='';
    $('manual').hidden=true;
    slider.setAttribute('aria-valuetext',paired?label+' · '+$('label-first').textContent+' · '+$('label-second').textContent:label);
    $('year-row').href='#annual-'+year;
  }
  slider.oninput=select;
  select();
}

function showRankings(config, archives, area, sex, name, other) {
  const comparison = [];
  for (const source of config.rankings || []) {
    const archive = archives[source.id];
    const history = rankHistory(archive.years,sex,name);
    const best = bestRank(history);
    const range = history.at(-1).year+'–'+history[0].year;
    const tr = node('tr'), td = node('td');
    td.append(nameLink(source.label,name,source.id,sex),node('br'),range);
    tr.append(td,node('td',best ? '#'+best.rank : 'Unlisted'),node('td',best ? best.years.join(', ') : '—'));
    comparison.push(tr);
    if (source.id !== area) continue;
    $('peak').textContent = best ? 'Highest listed position · #'+best.rank+' in '+best.years.join(', ')+'.' :
      'This spelling does not appear in these lists. Try another name from the annual list below.';
    $('interpret').textContent = source.note;
    $('coverage').textContent = range+' · Archive checked '+archive.checked_at+'. Each position belongs to the full entry. Missing years can still have births with this name.';
    $('period').textContent = 'Historical top '+source.limit+' · '+history.filter(row=>row.matches.length).length+
      ' of '+history.length+' years listed. The source gives positions only.';
    const lines=[{name,points:rankPoints(history)}];
    if(other){
      const second=rankHistory(archive.years,sex,other);
      lines.push({name:other,points:rankPoints(second)});
      const bestOther=bestRank(second);
      $('second-best').textContent=other+(bestOther?' · Best position #'+bestOther.rank+' in '+bestOther.years.join(', '):' · Outside the published lists');
      $('peak').textContent=name+' · '+$('peak').textContent;
      $('period').textContent=range+' · Historical top '+source.limit+' by position';
    }
    plot(lines,true,source,archive.checked_at,sex);
    const annual=[];
    for (const {year,matches} of history) {
      for (const m of matches.length ? matches : [null]) {
        const row=node('tr');
        if(!other && (m===matches[0] || !m))row.id='annual-'+year;
        row.append(node('td',year),node('td',m ? '#'+m.rank : '—'),node('td',m ? m.group : 'Outside the list'));
        annual.push(row);
      }
    }
    $('rank-annual').replaceChildren(...annual);
    const yearSelect=$('list-year');
    const old=yearSelect.value;
    yearSelect.replaceChildren(...history.map(({year})=>new Option(year,year)));
    if (archive.years[old]) yearSelect.value=old;
    function browse(){
      const names=archive.years[yearSelect.value][sex];
      $('year-list').replaceChildren(...names.map(group=>{
        const li=node('li');
        group.split('/').forEach((part,i)=>{
          if (i) li.append(' / ');
          li.append(nameLink(part.trim(),part.trim(),area,sex));
        });
        return li;
      }));
    }
    yearSelect.onchange=browse;
    browse();
  }
  $('rank-comparison').replaceChildren(...comparison);
}

async function start() {
  const params = new URLSearchParams(location.search);
  if (params.get('name')) $('name').value=params.get('name');
  $('compare').value=params.get('compare')||'';
  $('compare-options').open=!!$('compare').value;
  const [config,index,archiveFile] = await Promise.all([data('config.json'),data('data/index.json'),data('rankings.json').catch(()=>null)]);
  const archives=archiveFile || {};
  if (!archiveFile) {
    $('rank-notice').textContent='The historical rankings could not load. Reload or try the saved histories below.';
    config.rankings=[];
  }
  // Each index contains all spellings with one folded initial. Keep the
  // archive-only names after the count series, just like the full index.
  const archived = new Set();
  for (const archive of Object.values(archives)) {
    for (const pair of Object.values(archive.years)) {
      for (const group of [...pair.F,...pair.M]) {
        for (const name of spellings(group)) archived.add(name);
      }
    }
  }
  const indexes=new Map();
  function namesFor(value) {
    if(!value) return [];
    const key=initial(value);
    if (!indexes.has(key)) indexes.set(key,data('data/initials/'+key+'.json').then(entries=>{
      const known=new Set(entries.map(entry=>entry[0]));
      for (const name of archived) {
        if (initial(name)===key && !known.has(name)) entries.push([name,null]);
      }
      return entries;
    }).catch(err=>{indexes.delete(key); throw err;}));
    return indexes.get(key);
  }
  const regions=[...config.sources,...(config.rankings || [])];
  const areas = new Map(regions.map(s => [s.id,s]));
  $('area').replaceChildren(...regions.map(s => new Option(s.label+(archives[s.id] ? " · rankings" : ""),s.id)));
  $('area').value = areas.has(params.get('area')) ? params.get('area') : config.default.area;
  $('sex').value = ['F','M'].includes(params.get('sex')) ? params.get('sex') : config.default.sex;
  const cache = new Map();
  for(const item of config.examples||[]){
    if (!areas.has(item.area)) continue;
    const link=node('a',item.name+' & '+item.compare+' · '+areas.get(item.area).label);
    link.href='?'+new URLSearchParams(item);
    link.onclick=event=>{
      if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      for(const id of ['name','compare','area','sex'])$(id).value=item[id];
      $('lookup').requestSubmit();
    };
    $('quick-pairs').append(link);
  }
  $('unpair').onclick=()=>{
    $('compare').value='';
    $('compare-options').open=false;
    $('lookup').requestSubmit();
  };
  async function fetchHistory(entry){
    if(!entry?.[1])return {};
    const [name,bucket]=entry;
    if(!cache.has(bucket)) cache.set(bucket,data('data/names/'+bucket+'.json').catch(err=>{
      cache.delete(bucket);throw err;
    }));
    return (await cache.get(bucket))[name];
  }
  let recency = 0;
  async function setOptions(id) {
    const value=$(id).value;
    let names;
    try { names=await namesFor(value); } catch { return; }
    if ($(id).value===value) $(id==='name'?'suggestions':'alternatives')
      .replaceChildren(...findNames(names,value).map(([n])=>new Option(n)));
  }
  async function search() {
    const request = ++recency;
    const term=$('name').value.trim();
    const otherName=$('compare').value.trim();
    if (otherName) $('compare-options').open=true;
    $('try-default').hidden=true;
    $('other-series').hidden=true;
    $('result').hidden=true;
    $('status').textContent='Loading name history…';
    let names, alternatives;
    try {
      [names,alternatives]=await Promise.all([namesFor(term),namesFor(otherName)]);
    } catch {
      if (request !== recency) return;
      $('try-default').hidden=false;
      $('status').textContent='The spelling list could not load. Try again or open a saved history.';
      return;
    }
    if (request !== recency) return;
    let match=exactName(names,term);
    const publishedName=match?.[0] || null;
    const other=otherName?exactName(alternatives,otherName):null;
    const area = $('area').value, sex = $('sex').value;
    if (term && !match && archives[area] && !otherName) match=[term.toUpperCase(),null];
    selectedName=null;
    $('pet-match').hidden=true;
    initialYear=request===1 ? params.get('year') : '';
    const u = new URL(location.href);
    u.hash='';
    u.search = new URLSearchParams({name:term,area,sex});
    if(otherName)u.searchParams.set('compare',otherName);
    if(/^\d{4}$/.test(initialYear)) u.searchParams.set('year',initialYear);
    // Keep a quiz link intact while the default Canadian history loads below it.
    if (request > 1 || (location.search && !location.hash)) {
      $('name-race').hidden = true;
      history.replaceState(null,'',u);
    }
    if (params.has('name') || term!==config.default.name || sex!==config.default.sex) {
      $('iceland-tab').href='?'+new URLSearchParams({view:'iceland',name:term,sex});
    } else $('iceland-tab').href='?view=iceland';
    $('annual').replaceChildren();$('rank-annual').replaceChildren();$('both-annual').replaceChildren();
    spell(publishedName);
    if (!match) {
      $('try-default').hidden=false;
      $('status').textContent = 'No exact published name matches this spelling. Try a suggested name or check its accents.';
      return;
    }
    if(otherName && !other){
      $('status').textContent='No exact published match for the second name. Choose a suggestion or clear the comparison.';
      return;
    }
    if(other && other[0]===match[0]){
      $('status').textContent='Both spellings match the same entry. Try a different second name or clear the comparison.';
      return;
    }
    try {
      const [histories,second]=await Promise.all([fetchHistory(match),fetchHistory(other)]);
      if (request !== recency) return;
      $('status').textContent='';
      const provider = areas.get(area);
      const source = area==='ontario' && sex==='F' ? {...provider,url:provider.also} : provider;
      const rows = histories[area+'/'+sex] || [];
      const years = index.coverage[area+'/'+sex];
      const best = peak(rows);
      $('result-title').textContent = match[0] + (other?' & '+other[0]:'') + ' in ' + source.label+' · '+(sex==='F'?'Female':'Male');
      const ranked = Boolean(archives[area]);
      selectedName=publishedName;
      showPetListing();
      $('count-table').hidden = ranked || !!other;
      $('rank-table').hidden = !ranked || !!other;
      $('browse').hidden = !ranked;
      $('both-table').hidden=$('second-best').hidden=!other;
      $('region-subject').textContent=match[0]+' · '+(sex==='F'?'Female':'Male')+'. Each region has its own coverage. Canadian counts include the provinces.';
      $('result').classList.toggle('dual',!!other);
      $('selected-source').href = '#source-'+area;
      showRankings(config,archives,area,sex,match[0],other?.[0]);
      const comp = [];
      for (const s of config.sources) {
        const tr = node('tr'), high = peak(histories[s.id+'/'+sex]);
        const td = node('td'), a = node('a',s.label);
        const link = new URL(u);link.searchParams.set('area',s.id);
        link.searchParams.delete('compare');link.searchParams.delete('year');link.hash='';a.href=link;
        td.append(a);tr.append(td,node('td',high ? high.years.join(', ') : '—'),node('td',high ? number.format(high.count) : '—'));comp.push(tr);
      }
      $('comparison').replaceChildren(...comp);
      if (ranked) {
        $('result').hidden=false;
        return;
      }
      if (best) {
        $('peak').replaceChildren('Peak count · ',node('strong',number.format(best.count)+' in '+best.years.join(', ')));
      } else {
        $('peak').textContent='No published count for this selection. A missing count does not mean zero.';
        // Show an available series without inferring sex or changing the selected filters.
        const alternate=sex==='F'?'M':'F';
        const high=peak(histories[area+'/'+alternate]);
        if(high && !other){
          const link=$('other-series');
          link.href='?'+new URLSearchParams({name:term,area,sex:alternate});
          link.textContent=(alternate==='F'?'Female':'Male')+' peak · '+number.format(high.count)+' in '+high.years.join(', ')+' →';
          link.hidden=false;
        }
      }
      $('interpret').textContent = source.note;
      $('coverage').textContent = years.join('–') + '. A dash means no published count. It does not mean zero. Rank 1 is the largest published count in the same sex and year. Ties share a rank.';
      const series=[{name:match[0],points:annualPoints(rows,years)}];
      if(other) {
        const otherRows=second[area+'/'+sex]||[];
        const bestOther=peak(otherRows);
        series.push({name:other[0],points:annualPoints(otherRows,years)});
        $('peak').textContent=match[0]+' · '+$('peak').textContent;
        $('second-best').textContent=other[0]+(bestOther?' · Highest published count · '+number.format(bestOther.count)+' in '+bestOther.years.join(', '):' · No comparable published count.');
      }
      plot(series,false,source,index.checked_by_source?.[area] || index.checked_at,sex,u.href);
      const byYear = new Map(rows.map(row=>[row[0],row]));
      const annual = [];
      for (let y=years[1]; y>=years[0]; y--) {
        const r = byYear.get(y), tr = node('tr'), barCell = node('td');
        let displayed = '—';
        if (r && r[1] !== null) {
          displayed = number.format(r[1]);
          const bar = node('span');bar.className = 'bar';bar.setAttribute('aria-hidden','true');
          bar.style.width = (100 * r[1]/best.count) + '%';barCell.append(bar);
        } else if (r?.[3] === '<5') displayed = 'Fewer than 5';
        else if (r?.[3]) displayed = 'Conflicting source counts: ' + r[3].join(' and ');
        if(!other)tr.id='annual-'+y;
        tr.append(node('td',y),node('td',displayed),node('td',r?.[2] || '—'),barCell);
        annual.push(tr);
      }
      $('annual').replaceChildren(...annual);
      $('period').textContent = years.join('–')+' · '+rows.length+(rows.length===1?' year':' years')+' with published records.';
      if(other)$('period').textContent=years.join('–')+' · Published counts by year';
      $('result').hidden = false;
    } catch {
      if (request === recency) $('status').textContent = 'The saved name file could not be loaded. Submit the search to retry.';
    }
  }
  for(const id of ['name','compare']) $(id).addEventListener('input',()=>setOptions(id));
  $('lookup').addEventListener('submit',async event=>{
    event.preventDefault();
    await search();
    const target=$('result').hidden ? $('status') : $('result-title');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    ($('result').hidden ? target : $('peak')).scrollIntoView({block:'nearest'});
  });
  for (const id of ['sex','area']) $(id).addEventListener('change',search);
  await search();
}
if (comparing) {
  $('home-view').hidden=true;
  $('iceland-view').hidden=false;
  $('iceland-tab').setAttribute('aria-current','page');
  $('home-tab').removeAttribute('aria-current');
  document.querySelector('.intro').textContent='Canada and Iceland in 2021';
  Promise.all([import('./iceland.mjs'),data('config.json'),data('data/index.json'),
               data('data/birth-cohort.json'),data('data/iceland.json')])
    .then(([module,config,index,cohort,iceland]) =>
      module.explore(config,index,cohort,iceland,{data,node,$,spell}))
    .catch(()=>{$('ice-status').textContent='The comparison could not load. Reload or open Canadian histories.';});
} else if(view==='century') {
  $('home-view').hidden=true;
  $('century-view').hidden=false;
  $('century-tab').setAttribute('aria-current','page');
  $('home-tab').removeAttribute('aria-current');
  document.querySelector('.intro').textContent='Ontario names 100 years apart';
  Promise.all([import('./century.mjs'),data('config.json'),data('data/index.json'),data('data/century.json')])
    .then(([module,config,index,century]) => module.explore(config,index,century,{data,node,$}))
    .catch(()=>{$('century-status').textContent='The calendars could not load. Reload or open Canadian histories.';});
} else {
  if (!location.search) mountRace($,node);
  start().catch(()=>{$('status').textContent='The lookup could not load. The saved name histories below are available.';});
}
