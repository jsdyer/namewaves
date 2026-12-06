export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').trim().toUpperCase();
}

export function findNames(entries, text) {
  const query = fold(text);
  if (!query) return [];
  return entries.filter(([name]) => fold(name).startsWith(query)).slice(0, 25);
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
