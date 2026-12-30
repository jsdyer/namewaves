"""Derive search-ready baby-name pages from the checked-in capture."""
from urllib.parse import urlencode
from publication import ROOT, SLUG, esc, link, load, publish
from refresh import bucket, normalized


def peak(rows):
    usable = [row for row in rows if isinstance(row[1], int)]
    if not usable:
        return [], None
    largest = max(row[1] for row in usable)
    return [row[0] for row in usable if row[1] == largest], largest


def pages(config, index):
    providers = {p['id']:p for p in config['sources']}
    for preset in config['pages']:
        name = normalized(preset['name'])
        area, sex = preset['area'], preset['sex']
        source = providers[area]
        checked = index.get('checked_by_source', {}).get(area, index['checked_at'])
        source_url = source['also'] if area == 'ontario' and sex == 'F' else source['url']
        histories = load(ROOT / 'web/data/names' / (bucket(name) + '.json'))[name]
        rows = histories[area + '/' + sex]
        years, maximum = peak(rows)
        if not years:
            raise ValueError('No published counts for ' + str(preset))
        period = index['coverage'][area + '/' + sex]
        year_text = ', '.join(map(str,years))
        unit = "children" if area == "quebec" else "registrations"
        summary = (f'{preset["name"]} reached its highest published count in {source["label"]} in {year_text}, '
                   f'with {maximum:,} {unit} in the {dict(M="male",F="female")[sex]} series. '
                   f'This source series covers {period[0]}–{period[1]}.')
        link_query = '../../?' + urlencode({'name':preset['name'],'area':area,'sex':sex})
        table = ['<div class="scroll"><table><thead><tr><th>Year</th><th>Published count</th><th>Rank</th></tr></thead><tbody>']
        for row in reversed(rows):
            count = f'{row[1]:,}' if row[1] is not None else 'Fewer than 5' if row[3] == '<5' else 'Conflicting counts: ' + ', '.join(map(str,row[3]))
            mark = ' class="high"' if row[0] in years else ''
            table.append(f'<tr{mark}><td>{row[0]}</td><td>{esc(count)}</td><td>{row[2] or "—"}</td></tr>')
        table.append('</tbody></table></div>')
        yield dict(preset, label=f'{preset["name"]} in {source["label"]}', metric='Highest published count',
                   answer=f'{maximum:,} {unit} in {year_text}' + (' · Family benefits' if area == 'quebec' else ''), period=f'{period[0]}–{period[1]}',
                   checked=checked[:10], publisher=link(source_url, source['source']), note=source['note'],
                   action=link(link_query, 'Compare regions'), table='Annual published counts'), summary, ''.join(table)

def build():
    publish(pages)

if __name__=='__main__':
    build()
