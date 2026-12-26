import {centuryPairs, centuryStreaks, exactName, findNames} from './model.mjs';

const format = n => n.toLocaleString('en-CA');
const labels = {F:'Female',M:'Male'};
const title = name => name.replace(/\p{L}+/gu,word=>word.slice(0,1)+word.slice(1).toLowerCase());
const years = year => year+' & '+(year+100);

export function explore(config,index,archive,{data,node,$}) {
  const source=config.sources.find(s=>s.id==='ontario');
  const {names,matches,cohorts}=archive;
  const start=config.century.default;
  const params=new URLSearchParams(location.search);
  const slider=$('century-slider'), field=$('century-name'), series=$('century-group');
  const menu=$('century-matches'), status=$('century-status'), card=$('century-card');
  const cache=new Map();
  let revision=0;

  function drawCalendar(id,point,sex,name) {
    const year=node('strong',point.year);
    const value=node('span',point.value===null ? '—' : format(point.value));
    const subject=node('span',point.value===null ? point.note : 'registrations');
    const rank=node('span',point.rank ? 'Rank '+format(point.rank) : 'Rank unavailable');
    const detail=node('a','Check '+point.year);
    detail.href='?'+new URLSearchParams({name,sex,area:'ontario',year:point.year});
    detail.hidden=point.value===null;
    $(id).replaceChildren(year,value,subject,rank,detail);
  }

  function render(rows,sex,name,requested) {
    const {pairs,selected}=centuryPairs(rows,index.coverage['ontario/'+sex],requested);
    const filename=sex==='F'?'on-f.csv':'on-m.csv';
    $('century-title').textContent=title(name)+' · 100 years apart';
    $('century-sex').textContent='Ontario · '+labels[sex]+' series';
    $('century-csv').href=source.files[filename];
    $('century-source').href=sex==='F'?source.also:source.url;
    slider.min=pairs[0].a.year;
    slider.max=pairs.at(-1).a.year;
    slider.value=selected.a.year;
    function move() {
      const i=Number(slider.value)-Number(slider.min);
      const {a,b,gap}=pairs[i];
      const prev=$('century-prev'),next=$('century-next');
      prev.disabled=i===0;
      next.disabled=i===pairs.length-1;
      slider.setAttribute('aria-valuetext',a.year+' and '+b.year);
      drawCalendar('century-before',a,sex,name);
      drawCalendar('century-after',b,sex,name);
      let result;
      if (gap===null) {
        result='No comparison for this pair. A missing count is different from zero.';
        if (pairs.some(p=>p.gap!==null)) {
          const nearest=pairs.filter(p=>p.gap!==null)
            .sort((p,q)=>Math.abs(p.a.year-a.year)-Math.abs(q.a.year-a.year))[0];
          result+=' Try '+years(nearest.a.year)+'.';
        } else result+=' See the full history below.';
      } else if(gap===0) {
        const again=pairs[i-1]?.gap===0?'earlier':pairs[i+1]?.gap===0?'later':null;
        result='Exactly '+format(a.value)+' in both years. '+(again
          ? 'Move one year '+again+' to see if it happens again.'
          : 'The counts match. How do the ranks compare?');
      } else {
        result=format(Math.abs(gap))+(gap>0?' more':' fewer')+' in '+b.year+' than in '+a.year+'.';
        if(pairs[i-1]?.gap===0) result+=' One year earlier the counts matched.';
      }
      $('century-result').textContent=result;
      $('century-history').href='?'+new URLSearchParams({name,sex,area:'ontario',
        ...(a.value!==null ? {year:a.year} : b.value!==null ? {year:b.year} : {})});
      $('century-evidence').textContent=[a,b].map(p=>p.year+' · '+
        (p.value===null?p.note:format(p.value)+' registrations')+
        (p.rank?' · '+format(p.rank-1)+' higher counts':'')+
        ' · '+format(cohorts[sex][p.year])+' spelling rows.').join(' ');
      $('century-recipe').textContent='Open the '+labels[sex].toLowerCase()+' file. Trim spaces, ignore case and filter Name/Nom to '+name+
        ' and Year/Année to '+a.year+' or '+b.year+'. Read Frequency/Fréquence. To reproduce a rank, count every spelling in the same year with a larger frequency and add one. Ties share a rank.';
      const query=new URLSearchParams({view:'century',name:title(name),sex,year:a.year});
      history.replaceState(null,'','?'+query);
      $('century-share').href='?'+query;
      const match=matches.findIndex(([n,s,y])=>name===n && sex===s && a.year===y);
      menu.value=match<0?'':String(match);
    }
    slider.oninput=move;
    for (const [id,step] of [['century-prev',-1],['century-next',1]]) {
      $(id).onclick=()=>{
        slider.value=Number(slider.value)+step;
        move();
        if ($(id).disabled) slider.focus({preventScroll:true});
      };
    }
    move();
    card.hidden=false;
  }

  async function open(name,sex,year,scroll=true) {
    const request=++revision;
    field.value=name;
    series.value=sex;
    $('century-options').replaceChildren();
    const entry=exactName(names[sex],name);
    card.hidden=true;
    status.hidden=false;
    if(!entry) {
      status.textContent='No published Ontario match in this series. Try a suggested spelling or switch series.';
      status.focus();
      return;
    }
    status.textContent='Opening the two calendars…';
    const [spelling,shard]=entry;
    try {
      if(!cache.has(shard))cache.set(shard,data('data/names/'+shard+'.json').catch(err=>{
        cache.delete(shard);throw err;
      }));
      const records=await cache.get(shard);
      if(request!==revision)return;
      render(records[spelling]['ontario/'+sex],sex,spelling,year);
      status.hidden=true;
      if(scroll) {
        $('century-title').focus({preventScroll:true});
        card.scrollIntoView({block:'start'});
      }
    } catch {
      if(request===revision)status.textContent='The Ontario counts could not load. Try this name again.';
    }
  }

  $('century-find').hidden=false;
  $('match-number').textContent=format(matches.length)+' exact matches · both series';
  menu.add(new Option('Choose a pair',''));
  matches.forEach(([name,sex,year,count],i)=>{
    menu.add(new Option(title(name)+' · '+labels[sex]+' · '+years(year)+' · '+count+' each',i));
  });
  function choose(i) {
    const [name,sex,year]=matches[i];
    open(title(name),sex,year);
  }
  menu.onchange=()=>{if(menu.value!=='')choose(Number(menu.value));};
  $('century-random').disabled=matches.length<2;
  $('century-random').onclick=()=>{
    const options=matches.map((_,i)=>i).filter(i=>String(i)!==menu.value);
    choose(options[Math.floor(Math.random()*options.length)]);
  };
  const range=sex=>index.coverage['ontario/'+sex].join('–');
  $('century-scope').textContent=format(matches.length)+' of '+format(archive.comparable)+
    ' pairs had identical counts. We compared every pair with two published counts in the female ('+
    range('F')+') and male ('+range('M')+') series.';
  const streaks=centuryStreaks(matches);
  $('century-streak').textContent=streaks.length===1
    ? 'Only '+title(streaks[0][0])+' in the '+labels[streaks[0][1]].toLowerCase()+
      ' series matched in two consecutive pairs. Each spelling can appear more than once.'
    : format(streaks.length)+' matches are immediately followed by another for the same spelling and series.';
  $('century-form').onsubmit=e=>{e.preventDefault();open(field.value.trim(),series.value);};
  field.oninput=()=>$('century-options').replaceChildren(...findNames(names[series.value],field.value).map(([name])=>new Option(name)));
  series.onchange=field.oninput;
  for(const item of config.century.examples) {
    const button=node('button',item.name);
    button.type='button';
    button.onclick=()=>open(item.name,item.sex,item.year);
    $('century-examples').append(button);
  }
  open(params.get('name') || start.name, Object.hasOwn(labels,params.get('sex'))?params.get('sex'):start.sex,
    params.has('year')?Number(params.get('year')):params.has('name')?undefined:start.year,false);
}
