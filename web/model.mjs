export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').trim().toUpperCase();
}

// Match spelling_indexes in publication.py, including composed initials and punctuation.
export function initial(value) {
  const key=fold(value)[0];
  return key && /[A-Z]/.test(key) ? key.toLowerCase() : 'other';
}

export function findNames(entries, text) {
  const query = fold(text);
  if (!query) return [];
  const matches=[];
  for(const entry of entries) {
    if (fold(entry[0]).startsWith(query)) matches.push(entry);
    if (matches.length===25) break;
  }
  return matches;
}

export function exactName(entries, text) {
  const raw = text.normalize('NFC').trim().toUpperCase();
  const exact = entries.find(([name]) => name === raw);
  if (exact) return exact;
  const aliases = entries.filter(([name]) => fold(name) === fold(raw));
  return aliases.length === 1 ? aliases[0] : undefined;
}

export function peak(rows = []) {
  const counts = rows.map(row => row[1]).filter(Number.isInteger);
  if (!counts.length) return null;
  const count = Math.max(...counts);
  return {count, years: rows.filter(row => row[1] === count).map(row => row[0])};
}

// A position belongs to the complete published group. A spelling can appear
// twice in one group, or in several different groups in the same year.
export function spellings(group) {
  return [...new Set(group.split('/').map(part => part.trim().normalize('NFC').toUpperCase()))];
}

export function rankHistory(years, sex, name) {
  return Object.entries(years).reverse().map(([year,pair]) => ({
    year,
    matches: pair[sex].flatMap((group,i) => spellings(group).includes(name) ? [{rank:i+1,group}] : [])
  }));
}

export function bestRank(history) {
  const ranks = history.flatMap(row=>row.matches.map(m=>m.rank));
  if (!ranks.length) return null;
  const rank = Math.min(...ranks);
  return {rank,years:history.filter(row=>row.matches.some(m=>m.rank===rank)).map(row=>row.year).reverse()};
}

// Preserve every calendar year. A withheld value or a gap must never plot as zero.
export function annualPoints(rows,[first,last]){
  const byYear=new Map(rows.map(row=>[row[0],row]));
  return Array.from({length:last-first+1},(_,i)=>{
    const year=first+i, row=byYear.get(year);
    if(Number.isInteger(row?.[1]))return {year,value:row[1],rank:row[2]};
    return {year,value:null,note:row?.[3]==='<5'?'Fewer than 5':row?.[3]?'Conflicting counts in the source':'No published count'};
  });
}

// Match the Canadian accent convention without merging original Icelandic labels.
export function pairedNames(records, groups) {
  const bySpelling = new Map();
  const iceland = groups.map(group => {
    const entry = {...group, matches:[]};
    for (const label of spellings(group.group)) {
      const key = fold(label);
      if (!bySpelling.has(key)) bySpelling.set(key, []);
      if (!bySpelling.get(key).includes(entry)) bySpelling.get(key).push(entry);
    }
    return entry;
  });
  const canada = records.map(([name,count,rank,shard]) => {
    const ca = {name,count,rank,shard};
    const matches=bySpelling.get(fold(name)) || [];
    matches.forEach(item=>item.matches.push(ca));
    return {ca, matches};
  });
  return {canada, iceland, shared:canada.filter(item=>item.matches.length)};
}

export function nameChoices(lists, query) {
  const key = fold(query);
  const choices = new Set();
  const starts = new Set();
  function add(label) {
    const value = fold(label);
    if (value===key) choices.add(label);
    else if (starts.size<20 && value.startsWith(key)) starts.add(label);
  }
  for (const {ca} of lists.canada) add(ca.name);
  for (const {group} of lists.iceland) group.split('/').forEach(add);
  return [...choices, ...starts];
}

// Match only the actual printed name. Never guess an animal from a baby series.
export function petListing(groups, name, year) {
  const lists=new Map();
  for (const [key,group] of Object.entries(groups)) {
    const [,date,animal]=/^(\d{4})-(cat|dog)$/.exec(key) || [];
    if (!date || !Array.isArray(group?.rows)) continue;
    const hits=group.rows.filter(r=>r?.[0]===name);
    if(hits.length!==1 || !Number.isSafeInteger(hits[0][2]) || hits[0][2]<1) continue;
    if(!lists.has(date)) lists.set(date,[]);
    lists.get(date).push((animal==='cat'?'Cats':'Dogs')+' #'+hits[0][2]);
  }
  if(!lists.size) return null;
  const date=lists.has(String(year)) ? String(year) : [...lists.keys()].sort().at(-1);
  return {date, ranks:lists.get(date),url:'/petnamewaves/#'+new URLSearchParams({name,year:date,mode:'rank'})};
}

// Both spellings must come from the same source, sex and year window.
export function matchedYears(left,right,ranked=false) {
  const rows=[];
  let first=0,second=0;
  for (const [i,a] of left.entries()) {
    const b=right[i];
    if(!b || b.year!==a.year) throw Error('The calendar years must line up.');
    if(a.value===null || b.value===null) continue;
    const diff=(a.value-b.value)*(ranked?-1:1);
    if(diff>0) first++;
    if(diff<0) second++;
    rows.push({year:a.year,gap:Math.abs(diff)});
  }
  function extreme(pick) {
    if(!rows.length)return [];
    const gap=pick(...rows.map(row=>row.gap));
    return rows.filter(row=>row.gap===gap).map(row=>row.year);
  }
  return {first,second,tied:rows.length-first-second,count:rows.length,
    widest:extreme(Math.max),nearest:extreme(Math.min)};
}

export function rankPoints(history) {
  return history.slice().reverse().map(({year,matches})=>({
    year:Number(year),value:matches[0]?.rank??null,
    note:matches.map(m=>'#'+m.rank+' '+m.group).join(' / ')||'Outside the published list'
  }));
}

export function seriesCSV(lines,source,sex,ranked) {
  const escape=value=>{
    const raw=String(value??'');
    return '"'+(/^[\t\r\n =+@-]/.test(raw)?"'":"")+raw.replaceAll('"','""')+'"';
  };
  const records=[['Spelling','Region','Sex at birth','Year','Published count','Count rank','Best listed position','Entry or coverage note','Source']];
  for (const {name,points} of lines) {
    for (const {year,value,rank,note} of points) {
      records.push([name,source.label,sex,year,ranked?null:value,rank,ranked?value:null,note,source.url]);
    }
  }
  return records.map(record=>record.map(escape).join(',')).join('\r\n')+'\r\n';
}

// A century comparison can include a gap at either end of the pair.
// Map incoming links with either calendar year to the earlier year.
export function centuryPairs(rows, coverage, requested) {
  const points = annualPoints(rows, coverage);
  const pairs = points.slice(0, Math.max(0, points.length - 100)).map((a,i) => {
    const b = points[i+100];
    return {a,b,gap:a.value === null || b.value === null ? null : b.value-a.value};
  });
  const selected = pairs.find(p=>p.a.year===requested) || pairs.find(p=>p.b.year===requested)
    || pairs.find(p=>p.gap===0) || pairs.findLast(p=>p.gap!==null)
    || pairs.findLast(p=>p.a.value!==null || p.b.value!==null) || pairs.at(-1);
  return {pairs,selected};
}

export function centuryStreaks(matches) {
  const keys = new Set(matches.map(([name,sex,year])=>[sex,year,name].join('/')));
  return matches.filter(([name,sex,year])=>keys.has([sex,year+1,name].join('/')));
}
