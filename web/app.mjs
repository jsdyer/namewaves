import {petListing, annualPoints, exactName, findNames, peak, rankHistory, bestRank, spellings} from './model.mjs';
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
document.querySelector('header').append(document.querySelector('.views'));
document.querySelector('.intro').textContent='Compare peak years and rankings across Canada and seven provinces.';
// Leave space for the hub’s examples without pushing the search below them.
const comparing = new URLSearchParams(location.search).get('view') === 'iceland';
$(comparing ? 'ice-search' : 'lookup').after(document.querySelector('.guide'));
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

function plot(points, ranked, limit, source, checked){
  const plot=$('plot'), slider=$('year-slider');
  const peak=ranked ? Math.min(...points.map(p=>p.value??Infinity)) : Math.max(...points.map(p=>p.value??-Infinity));
  $('wave').hidden=!Number.isFinite(peak);
  if($('wave').hidden)return;
  const first=points[0].year,last=points.at(-1).year;
  $('metric').textContent=ranked?'Best listed position each year':'Published count each year';
  $('scale').textContent=(ranked?'Taller bars mean a better position, with #1 at the top.':'The tallest bar represents '+number.format(peak)+'.')+
    ' Grey marks show gaps. Use the slider for any year, or the arrows to skip gaps.';
  $('first-year').textContent=first;
  $('last-year').textContent=last;
  $('publisher').href=source.url;
  $('publisher').textContent=source.source;
  $('checked').textContent=' · Checked '+checked.slice(0,10);
  slider.min=first;slider.max=last;
  const requested=points.find(p=>String(p.year)===initialYear && p.value!==null);
  const highest=points.find(p=>p.value===peak).year;
  slider.value=(requested || {year:highest}).year;
  $('to-peak').textContent=ranked?'Best rank':'Peak year';
  $('to-peak').onclick=()=>jump(highest);
  function jump(year) {
    slider.value=year;
    select();
  }
  function adjacent(i,step) {
    for (let j=i+step;j>=0 && j<points.length;j+=step) {
      if (points[j].value!==null) return points[j].year;
    }
  }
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
    plot.style.setProperty('--cursor',100*(i+.5)/bars.length+'%');
    for (const [id,step] of [['prev-point',-1],['next-point',1]]) {
      const target=adjacent(i,step);
      $(id).disabled=target===undefined;
      $(id).onclick=target===undefined?null:()=>jump(target);
    }
    $('to-peak').disabled=p.year===highest;
    showPetListing(p.year);
    const url=new URL(location.href);
    if(url.searchParams.has('year')) {
      url.searchParams.set('year',String(p.year));
      history.replaceState(null,'',url);
    }
    // Preserve the default URL and offer a shareable year only for published entries.
    const link=$('year-link');
    link.hidden=p.value===null;
    url.hash='';
    url.searchParams.set('year',String(p.year));
    link.href=url.href;
    link.textContent='Link to '+p.year;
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
    spell(match && known.has(match[0]) ? match[0] : null);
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
      $('status').textContent = years.join('–')+' · '+rows.length+(rows.length===1?' year':' years')+' with published records.';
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
if (comparing) {
  $('home-view').hidden=true;
  $('iceland-view').hidden=false;
  $('iceland-tab').setAttribute('aria-current','page');
  $('home-tab').removeAttribute('aria-current');
  document.querySelector('h1').textContent='Baby names in Canada and Iceland';
  document.querySelector('.intro').textContent='Which names were popular in both countries for babies born in 2021?';
  Promise.all([import('./iceland.mjs'),data('config.json'),data('data/index.json'),
               data('data/birth-cohort.json'),data('data/iceland.json')])
    .then(([module,config,index,cohort,iceland]) =>
      module.explore(config,index,cohort,iceland,{data,node,$,spell}))
    .catch(()=>{$('ice-status').textContent='The comparison could not load. Reload or open Canadian histories.';});
} else {
  start().catch(()=>{$('status').textContent='The lookup could not load. The saved name histories below are available.';});
}
