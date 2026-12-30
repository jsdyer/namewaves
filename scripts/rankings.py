"""Import fixed historical lists separately from the monthly count series."""
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlencode
from urllib.request import urlopen

from capture import ROOT, write_json


def workbook(path):
    from openpyxl import load_workbook
    book = load_workbook(path, read_only=True, data_only=True)
    years = {}
    try:
        for sheet in book:
            year = int(sheet.title)
            columns = None
            result = {'M': [], 'F': []}
            for row in sheet.values:
                labels = {str(v).upper().split()[0]: i for i, v in enumerate(row) if str(v or '').strip()}
                if 'GIRLS' in labels and 'BOYS' in labels:
                    columns = {'M': labels['BOYS'], 'F': labels['GIRLS']}
                    continue
                if not columns or not any(row):
                    continue
                if row[1] != len(result['M']) + 1:
                    raise ValueError(f'Unexpected rank in {year}')
                for sex, col in columns.items():
                    result[sex].append(row[col].strip())
            years[str(year)] = result
    finally:
        book.close()
    return years


def manitoba(text):
    table = re.split(r'TOP TEN (?:BABY )?NAMES\s+BOYS\s+', text)[-1]
    years = {}
    groups = re.split(r'\s+GIRLS\s+', table, maxsplit=1)
    if len(groups) != 2:
        raise ValueError('Missing Manitoba table')
    for sex, group in zip(('M', 'F'), groups):
        lines = [line.split() for line in group.splitlines() if line.strip()]
        header = lines[0]
        for position, row in enumerate(lines[1:11], 1):
            if row[0] != str(position) or len(row) != len(header) + 1:
                raise ValueError('Unexpected Manitoba column or rank')
            for year, name in zip(header, row[1:]):
                years.setdefault(year, {'M': [], 'F': []})[sex].append(name)
    return years


def validate(years, limit):
    dates = sorted(map(int, years))
    if not dates or dates != list(range(dates[0], dates[-1] + 1)):
        raise ValueError('Missing ranking year')
    for pair in years.values():
        if set(pair) != {'M', 'F'}:
            raise ValueError('Missing series')
        for names in pair.values():
            if len(names) != limit or any(not part.strip() for name in names for part in name.split('/')):
                raise ValueError('Incomplete name list')


def capture(cache=None):
    config = json.loads((ROOT/'web/config.json').read_text())
    archives = {}
    with TemporaryDirectory() as tmp:
        for source in config['rankings']:
            years = {}
            for filename, url in source['files'].items():
                path = Path(cache or tmp)/filename
                if cache is None:
                    with urlopen(url, timeout=90) as response:
                        path.write_bytes(response.read())
                if source['id'] == 'manitoba':
                    text = subprocess.check_output(['pdftotext', '-layout', path, '-'], encoding='utf8')
                    # The later report takes precedence for overlapping years.
                    years.update(manitoba(text))
                elif source['id'] == 'newfoundland-and-labrador':
                    years.update(workbook(path))
                else:
                    raise ValueError('Configure a reader for this source')
            validate(years, source['limit'])
            archives[source['id']] = dict(checked_at=datetime.now(timezone.utc).date().isoformat(),
                                          years=dict(sorted(years.items())))
    write_json(ROOT/'web/rankings.json', archives)


def positions(names, name):
    return [(rank, group) for rank, group in enumerate(names, 1)
            if name.upper() in {part.strip().upper() for part in group.split('/')}]


def ranking_pages(config, esc, link):
    archives = json.loads((ROOT/'web/rankings.json').read_text())
    for source in config.get('rankings', []):
        archive = archives[source['id']]
        years = archive['years']
        validate(years, source['limit'])
        preset = source['example']
        name, sex = preset['name'], preset['sex']
        listed = {year: positions(pair[sex], name) for year, pair in years.items()}
        best = min(rank for rows in listed.values() for rank, _ in rows)
        dates = ', '.join(y for y, rows in listed.items() if any(r == best for r, _ in rows))
        label = source['label']
        series = {'M':'boys', 'F':'girls'}[sex]
        summary = (f'{name} appears as high as #{best} in the {series} lists for {label} ({dates}). '
                   f'The {min(years)}–{max(years)} archive gives positions only. A missing name can still have been used.')
        href = '../../?' + urlencode(dict(name=name, sex=sex, area=source['id']))
        table = ['<div class="scroll"><table><thead><tr><th>Year</th><th>Position</th><th>Published spelling or group</th></tr></thead><tbody>']
        for year, rows in reversed(list(listed.items())):
            for rank, group in rows or [('—','Outside the published list')]:
                mark = ' class="high"' if rank == best else ''
                table.append(f'<tr{mark}><td>{year}</td><td>{rank}</td><td>{esc(group)}</td></tr>')
        table.append('</tbody></table></div>')
        title = f'How did {name} rank in {label}?'
        yield dict(preset, title=title, label=f'{name} in {label}', metric='Best listed position',
                   answer=f'#{best} in {dates}', period=f'{min(years)}–{max(years)}',
                   checked=archive['checked_at'], publisher=link(source['url'], source['source']),
                   note=source['note'] + ' A missing name can still have been used.',
                   action=link(href, 'Explore rankings'), table='Annual rankings'), summary, ''.join(table)


if __name__ == '__main__':
    capture()
