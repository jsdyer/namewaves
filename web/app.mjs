import {exactName, findNames, peak} from './model.mjs';
const $ = id => document.getElementById(id);
const base = new URL('./', import.meta.url);
const number = new Intl.NumberFormat('en-CA');
function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}
async function data(path) {
  const response = await fetch(new URL(path,base));
  if (!response.ok) throw new Error('Could not load source data');
  return response.json();
}
async function start() {
  const [config,index,names] = await Promise.all([data('config.json'),data('data/index.json'),data('data/names.json')]);
  const params = new URLSearchParams(location.search);
  const areas = new Map(config.sources.map(s => [s.id,s]));
  $('area').replaceChildren(...config.sources.map(s => new Option(s.label,s.id)));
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
    const match = exactName(names,$('name').value);
    const area = $('area').value, sex = $('sex').value;
    const u = new URL(location.href);
    u.search = new URLSearchParams({name:$('name').value.trim(),area,sex});
    history.replaceState(null,'',u);
    $('result').hidden = true;
    if (!match) {
      $('status').textContent = 'No exact published name matches this spelling. Try a suggested name or check its accents.';
      return;
    }
    $('status').textContent = 'Loading name history…';
    try {
      if (!cache.has(match[1])) cache.set(match[1],await data('data/names/'+match[1]+'.json'));
      if (request !== recency) return;
      const histories = cache.get(match[1])[match[0]], source = areas.get(area);
      const rows = histories[area+'/'+sex] || [];
      const years = index.coverage[area+'/'+sex];
      const best = peak(rows);
      $('result-title').textContent = match[0] + ' in ' + source.label;
      $('peak').textContent = best ? 'Highest published count: ' + number.format(best.count) + ' in ' + best.years.join(', ') + '.' :
        'This source has no comparable count for this name and sex at birth.';
      $('interpret').textContent = source.note;
      $('coverage').textContent = years.join('–') + '. A missing count is shown as a gap. Rank 1 is the largest published count in the same sex and year. Ties share a rank.';
      const comp = [];
      for (const s of config.sources) {
        const tr = node('tr'), high = peak(histories[s.id+'/'+sex]);
        const td = node('td'), a = node('a',s.label);
        const other = new URL(location.href);other.searchParams.set('area',s.id);a.href=other;
        td.append(a);tr.append(td,node('td',high ? high.years.join(', ') : '—'),node('td',high ? number.format(high.count) : '—'));comp.push(tr);
      }
      $('comparison').replaceChildren(...comp);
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
  $('lookup').addEventListener('submit',event=>{event.preventDefault();search();});
  for (const id of ['sex','area']) $(id).addEventListener('change',search);
  setOptions();await search();
}
start().catch(()=>{$('status').textContent='The lookup could not load. The saved name histories below are available.';});
