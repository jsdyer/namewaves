import {annualPoints, fold, nameChoices, pairedNames} from './model.mjs';

const format = n => n.toLocaleString('en-CA');
const rank = value => '#' + String(value).replace('-', '–');
const title = value => value.toLowerCase().replace(/(^|[- '])\p{L}/gu, s => s.toUpperCase());

export function explore(config,index,cohort,edition,{data,node,$,spell}) {
  const params=new URLSearchParams(location.search);
  const setup=config.iceland;
  const sex=$('ice-sex'), input=$('ice-name'), order=$('ice-order');
  const source=config.sources.find(s=>s.id==='canada');
  const pageSize=setup.pageSize;
  document.title='Canada and Iceland baby name rankings in 2021 · Name Waves · CoolCode';
  let lists, page=0, request=0;
  sex.value=params.get('sex')==='F'?'F':'M';
  $('ca-evidence').href=source.url;
  $('ice-checked').textContent='Statistics Canada checked '+index.checked_at.slice(0,10)+
    ' · Statistics Iceland checked '+edition.checked+' · Comparisons by CoolCode.';
  $('ice-lists').hidden=false;

  function choose(label) {
    const button=node('button',label);
    button.type='button';
    button.className='name-choice';
    button.addEventListener('click',()=>select(label,true));
    return button;
  }

  function browse() {
    const rows=lists[order.value];
    const first=page*pageSize,last=Math.min(first+pageSize,rows.length);
    const icelandic=order.value==='iceland';
    $('ice-tally').textContent=(rows.length ? (first+1)+'–'+last+' of '+format(rows.length) :
      'No matching')+(icelandic?' Icelandic entries':' Canadian spellings')+
      '. Select a name to compare. Tied positions and spelling groups stay together.';
    const body=document.querySelector('#ice-table tbody');
    body.replaceChildren();
    for (const entry of rows.slice(first,last)) {
      const row=node('tr');
      const ca=node('td'),is=node('td');
      function option(cell,item,country) {
        const line=node('div');
        const label=country==='CA'?title(item.name):item.group;
        line.append(node('span',rank(item.rank)),choose(label));
        cell.append(line);
      }
      for (const item of (icelandic ? entry.matches : [entry.ca])) option(ca,item,'CA');
      for (const item of (icelandic ? [entry] : entry.matches)) option(is,item,'IS');
      if (!ca.childElementCount) ca.textContent='—';
      if (!is.childElementCount) is.textContent='—';
      row.append(ca,is);
      body.append(row);
    }
    $('ice-prev').disabled=first===0;
    $('ice-next').disabled=last===rows.length;
  }

  function trend(rows,ca,years) {
    const points=annualPoints(rows,years);
    const slider=$('cohort-slider');
    const bars=$('cohort-bars');
    const maximum=Math.max(...points.map(p=>p.value || 0));
    $('cohort-subject').textContent=title(ca.name)+' in Canada · annual registrations';
    $('cohort-first').textContent=years[0];
    $('cohort-last').textContent=years[1];
    slider.min=years[0];
    slider.max=years[1];
    const marks=points.map(item=>{
      const bar=node('span');
      if (item.value===null) bar.className='gap';
      else bar.style.height=100*item.value/maximum+'%';
      bar.title=item.year+' · '+(item.value===null ? item.note : format(item.value));
      return bar;
    });
    bars.replaceChildren(...marks);
    function show(year) {
      slider.value=year;
      const idx=Number(slider.value)-years[0], p=points[idx];
      marks.forEach((bar,i)=>bar.classList.toggle('chosen',i===idx));
      const note=p.value===null?p.note:format(p.value)+' registrations · '+rank(p.rank);
      $('cohort-year').textContent='Canada in '+p.year+' · '+note;
      slider.setAttribute('aria-valuetext',p.year+' · '+note);
      $('reset-year').disabled=p.year===edition.year;
    }
    bars.onclick=e=>{
      const rect=bars.getBoundingClientRect();
      const index=Math.min(marks.length-1,Math.max(0,Math.floor((e.clientX-rect.left)*marks.length/rect.width)));
      show(points[index].year);
    };
    slider.oninput=()=>show(slider.value);
    $('reset-year').onclick=()=>show(edition.year);
    show(edition.year);
    $('cohort-wave').hidden=false;
  }

  function select(raw,focus=false) {
    const id=++request;
    const group=sex.value;
    const key=fold(raw);
    const caEntry=lists.canada.find(item=>fold(item.ca.name)===key);
    const ca=caEntry?.ca;
    const items=caEntry?.matches || lists.iceland.filter(item=>
      fold(item.group)===key || item.group.split('/').some(s=>fold(s)===key));
    const selected=items.length===1 ? items[0] : undefined;
    const canShow=Boolean(ca || selected);
    $('home-tab').href='./';
    const status=$('ice-status');
    $('ice-detail').hidden=!canShow;
    $('cohort-wave').hidden=true;
    $('cohort-error').textContent='';
    input.value=raw;
    $('ice-options').replaceChildren();
    // Clicking a group selects that published row. If several Canadian spellings
    // match, the visitor can choose among them without inventing a combined rank.
    const paired=ca || (selected?.matches.length===1 ? selected.matches[0] : null);
    const display=paired ? title(paired.name) : selected?.group || raw;
    spell(selected?.group || paired?.name);
    const query=new URLSearchParams({view:'iceland',name:display,sex:group});
    history.replaceState(null,'','?'+query);
    $('ice-share').href='?'+query;
    if (focus) {
      status.tabIndex=-1;
      status.focus({preventScroll:true});
      status.scrollIntoView({block:'start'});
    }
    if (!canShow) {
      status.textContent='No published match in these lists. Try another spelling or browse below. A missing entry can reflect either list’s publication limits.';
      return;
    }
    const tied=selected && paired && String(paired.rank)===selected.rank;
    const grouped=selected?.group.includes('/');
    status.textContent=tied && !grouped ? 'Same position in both countries · '+rank(paired.rank)+' in 2021' :
      (group==='M'?'Male':'Female')+' first names · babies born in 2021';
    function card(prefix,label,entry) {
      $(prefix+'-name').textContent=label;
      const info=$(prefix+'-detail');
      info.replaceChildren();
      if (!entry) return;
      info.append(node('strong',rank(entry.rank)), node('span',format(entry.count)+
        (prefix==='ca'?' registrations':grouped?' births across this group':' births')));
    }
    card('ca',paired ? paired.name : selected?.matches.length?'Choose a spelling':'No published match',paired);
    if (!paired && selected?.matches.length) {
      for (const choice of selected.matches) $('ca-detail').append(choose(title(choice.name)));
    }
    card('is',selected ? selected.group : 'Outside the published list',selected);
    if (selected) $('is-detail').append(node('small','2020 position · '+rank(selected.previous)));
    $('is-evidence').href=group==='F'?setup.also:setup.url;
    $('ice-history').hidden=!paired;
    $('ice-history').href='?'+new URLSearchParams({name:display,area:'canada',sex:group});
    $('home-tab').href=paired ? $('ice-history').href : './';
    const note=[];
    if (paired && selected) {
      note.push(selected.group.split('/').some(s=>s.toUpperCase()===paired.name)
        ? 'This spelling appears in both lists.'
        : 'Canada removes accents. CoolCode matched '+paired.name+' to '+selected.group.split('/').find(s=>fold(s)===fold(paired.name))+' on that basis.');
    }
    if (grouped) note.push('Iceland’s rank and count cover the entire spelling group.');
    if (selected?.rank.includes('-')) note.push('The range shows the positions tied in Iceland.');
    if (!selected) note.push('Iceland lists leading names only. A missing entry does not mean zero births.');
    if (!paired && !selected?.matches.length) note.push('Canada withholds counts below five. A missing entry can also mean no registrations.');
    $('ice-note').textContent=note.join(' ');
    if (!paired) return;
    data('data/names/'+paired.shard+'.json').then(shard=>{
      if (id!==request) return;
      const rows=shard[paired.name]['canada/'+group];
      const previous=rows.find(row=>row[0]===edition.year-1);
      if (previous) $('ca-detail').append(node('small','2020 position · '+rank(previous[2])));
      trend(rows,paired,index.coverage['canada/'+group]);
    }).catch(()=>{
      if (id===request) $('cohort-error').textContent='Could not load the Canadian history. Try the full history link.';
    });
  }

  function changeList(name) {
    const group=sex.value;
    lists=pairedNames(cohort[group],edition[group]);
    page=0;
    browse();
    const defaults=setup.examples[group];
    $('ice-examples').replaceChildren(...defaults.map(choose));
    select(name || setup.default[group]);
  }
  input.addEventListener('input',()=>{
    const labels=nameChoices(lists,input.value);
    $('ice-options').replaceChildren(...labels.map(label=>new Option(label)));
  });
  $('ice-search').onsubmit=e=>{e.preventDefault(); select(input.value.trim() || setup.default[sex.value]);};
  sex.onchange=()=>{
    const previous=sex.value==='F'?'M':'F';
    changeList(input.value===setup.default[previous]?null:input.value);
  };
  $('random-name').onclick=()=>{
    const choices=lists.shared.filter(item=>fold(input.value)!==fold(item.ca.name));
    if (choices.length) select(title(choices[Math.floor(Math.random()*choices.length)].ca.name));
  };
  order.onchange=()=>{page=0;browse();};
  for (const [button,step] of [['ice-next',1],['ice-prev',-1]]) {
    $(button).onclick=()=>{
      page+=step;
      browse();
      $('ice-lists').scrollIntoView({block:'start'});
    };
  }
  changeList(params.get('name'));
}
