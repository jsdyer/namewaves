import {petListing, annualPoints, exactName, findNames, peak, rankHistory, bestRank, spellings} from './model.mjs';
const $ = id => document.getElementById(id);
const base = new URL('./', import.meta.url);
const number = new Intl.NumberFormat('en-CA');
function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}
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

function plot(points, ranked, limit, source, checked){
  const plot=$('plot'), slider=$('year-slider');
  const peak=ranked ? Math.min(...points.map(p=>p.value??Infinity)) : Math.max(...points.map(p=>p.value??-Infinity));
  $('wave').hidden=!Number.isFinite(peak);
  if($('wave').hidden)return;
  const first=points[0].year,last=points.at(-1).year;
  $('metric').textContent=ranked?'Best listed position each year':'Published count each year';
  $('scale').textContent=(ranked?'Taller bars mean a better position, with #1 at the top.':'The tallest bar represents '+number.format(peak)+'.')+
    ' Grey marks indicate years without a plotted value. Select a year below or tap its bar.';
  $('first-year').textContent=first;
  $('last-year').textContent=last;
  $('publisher').href=source.url;
  $('publisher').textContent=source.source;
  $('checked').textContent=' · Checked '+checked.slice(0,10);
  slider.min=first;slider.max=last;
  const requested=points.find(p=>String(p.year)===initialYear && p.value!==null);
  slider.value=(requested || points.find(p=>p.value===peak)).year;
  function detail(p){
    if(p.value===null)return p.note;
    if(ranked)return p.note;
    return number.format(p.value)+(p.rank?' · Rank '+p.rank:'');
  }
  const bars=points.map(p=>{
    const bar=node('span');
    bar.title=p.year+' · '+detail(p);
    if(p.value===null)bar.className='gap';
    else bar.style.height=(100*(ranked?(limit+1-p.value)/limit:p.value/Math.max(peak,1)))+'%';
    return bar;
  });
  plot.replaceChildren(...bars);
  function select(){
    const i=Number(slider.value)-first,p=points[i];
    const label=p.year+' · '+detail(p);
    bars.forEach((bar,j)=>bar.classList.toggle('chosen',j===i));
    $('reading').textContent=label;
    showPetListing(p.year);
    const url=new URL(location.href);
    if(url.searchParams.has('year')) {
      url.searchParams.set('year',String(p.year));
      history.replaceState(null,'',url);
    }
    slider.setAttribute('aria-valuetext',label);
    $('year-row').href='#annual-'+p.year;
  }
  slider.oninput=select;
  plot.onclick=event=>{
    const rect=plot.getBoundingClientRect();
    slider.value=first+Math.floor(points.length*(event.clientX-rect.left)/rect.width);
    select();
  };
  select();
}

function showRankings(config, archives, area, sex, name) {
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
    $('status').textContent = 'Historical top '+source.limit+' · '+history.filter(row=>row.matches.length).length+
      ' of '+history.length+' years listed. The source gives positions only.';
    plot(history.slice().reverse().map(({year,matches})=>({
      year:Number(year),value:matches[0]?.rank??null,
      note:matches.map(m=>'#'+m.rank+' '+m.group).join(' / ')||'Outside the published list'
    })),true,source.limit,source,archive.checked_at);
    const annual=[];
    for (const {year,matches} of history) {
      for (const m of matches.length ? matches : [null]) {
        const row=node('tr');
        if(m===matches[0] || !m)row.id='annual-'+year;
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
  const [config,index,names,archiveFile] = await Promise.all([data('config.json'),data('data/index.json'),data('data/names.json'),data('rankings.json').catch(()=>null)]);
  const archives=archiveFile || {};
  if (!archiveFile) {
    $('rank-notice').textContent='The historical rankings could not load. Reload or try the saved histories below.';
    config.rankings=[];
  }
  const known=new Set(names.map(([name])=>name));
  for (const archive of Object.values(archives)) {
    for (const pair of Object.values(archive.years)) {
      for (const group of [...pair.F,...pair.M]) {
        for (const name of spellings(group)) {
          if (!known.has(name)) { names.push([name,null]); known.add(name); }
        }
      }
    }
  }
  const regions=[...config.sources,...(config.rankings || [])];
  const params = new URLSearchParams(location.search);
  const areas = new Map(regions.map(s => [s.id,s]));
  $('area').replaceChildren(...regions.map(s => new Option(s.label+(archives[s.id] ? " · rankings" : ""),s.id)));
  $('area').value = areas.has(params.get('area')) ? params.get('area') : config.default.area;
  $('sex').value = ['F','M'].includes(params.get('sex')) ? params.get('sex') : config.default.sex;
  $('name').value = params.get('name') || config.default.name;
  const cache = new Map();
  let recency = 0;
  function setOptions() {
    $('suggestions').replaceChildren(...findNames(names,$('name').value).map(([n]) => new Option(n)));
  }
  async function search() {
    const request = ++recency;
    let match = exactName(names,$('name').value);
    const area = $('area').value, sex = $('sex').value;
    if (!match && archives[area]) match=[$('name').value.trim().toUpperCase(),null];
    selectedName=null;
    $('pet-match').hidden=true;
    initialYear=request===1 ? params.get('year') : '';
    const u = new URL(location.href);
    u.search = new URLSearchParams({name:$('name').value.trim(),area,sex});
    if(/^\d{4}$/.test(initialYear)) u.searchParams.set('year',initialYear);
    history.replaceState(null,'',u);
    if (params.has('name') || $('name').value.trim()!==config.default.name || sex!==config.default.sex) {
      $('iceland-tab').href='?'+new URLSearchParams({view:'iceland',name:$('name').value.trim(),sex});
    } else $('iceland-tab').href='?view=iceland';
    $('result').hidden = true;
    $('annual').replaceChildren();$('rank-annual').replaceChildren();
    if (!match) {
      $('status').textContent = 'No exact published name matches this spelling. Try a suggested name or check its accents.';
      return;
    }
    $('status').textContent = 'Loading name history…';
    try {
      if (match[1] && !cache.has(match[1])) cache.set(match[1],await data('data/names/'+match[1]+'.json'));
      if (request !== recency) return;
      const histories = match[1] ? cache.get(match[1])[match[0]] : {}, source = areas.get(area);
      const rows = histories[area+'/'+sex] || [];
      const years = index.coverage[area+'/'+sex];
      const best = peak(rows);
      $('result-title').textContent = match[0] + ' in ' + source.label+' · '+(sex==='F'?'Female':'Male');
      const ranked = Boolean(archives[area]);
      selectedName=known.has(match[0]) ? match[0] : null;
      showPetListing();
      $('count-table').hidden = ranked;
      $('rank-table').hidden = $('browse').hidden = !ranked;
      $('selected-source').href = '#source-'+area;
      showRankings(config,archives,area,sex,match[0]);
      const comp = [];
      for (const s of config.sources) {
        const tr = node('tr'), high = peak(histories[s.id+'/'+sex]);
        const td = node('td'), a = node('a',s.label);
        const other = new URL(location.href);other.searchParams.set('area',s.id);a.href=other;
        td.append(a);tr.append(td,node('td',high ? high.years.join(', ') : '—'),node('td',high ? number.format(high.count) : '—'));comp.push(tr);
      }
      $('comparison').replaceChildren(...comp);
      if (ranked) {
        $('result').hidden=false;
        return;
      }
      $('peak').textContent = best ? 'Highest published count: ' + number.format(best.count) + ' in ' + best.years.join(', ') + '.' :
        'This source has no comparable count for this name and sex at birth.';
      $('interpret').textContent = source.note;
      $('coverage').textContent = years.join('–') + '. A dash means no published count. It does not mean zero. Rank 1 is the largest published count in the same sex and year. Ties share a rank.';
      plot(annualPoints(rows,years),false,null,source,index.checked_at);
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
        tr.id='annual-'+y;
        tr.append(node('td',y),node('td',displayed),node('td',r?.[2] || '—'),barCell);
        annual.push(tr);
      }
      $('annual').replaceChildren(...annual);
      $('status').textContent = rows.length + ' published year records in the selected series.';
      $('result').hidden = false;
    } catch {
      if (request === recency) $('status').textContent = 'The saved name file could not be loaded. Submit the search to retry.';
    }
  }
  $('name').addEventListener('input',setOptions);
  $('lookup').addEventListener('submit',async event=>{
    event.preventDefault();
    await search();
    const target=$('result').hidden ? $('status') : $('result-title');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });
  for (const id of ['sex','area']) $(id).addEventListener('change',search);
  setOptions();await search();
}
if (new URLSearchParams(location.search).get('view') === 'iceland') {
  $('home-view').hidden=true;
  $('iceland-view').hidden=false;
  $('iceland-tab').setAttribute('aria-current','page');
  $('home-tab').removeAttribute('aria-current');
  document.querySelector('h1').textContent='Baby names in Canada and Iceland';
  document.querySelector('.intro').textContent='Which names were popular in both countries for babies born in 2021?';
  Promise.all([import('./iceland.mjs'),data('config.json'),data('data/index.json'),
               data('data/birth-cohort.json'),data('data/iceland.json')])
    .then(([module,config,index,cohort,iceland]) =>
      module.explore(config,index,cohort,iceland,{data,node,$}))
    .catch(()=>{$('ice-status').textContent='The comparison could not load. Reload or open Canadian histories.';});
} else {
  start().catch(()=>{$('status').textContent='The lookup could not load. The saved name histories below are available.';});
}
