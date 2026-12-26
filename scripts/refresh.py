"""Read published counts, preserving source gaps and tied ranks."""
from collections import defaultdict
import csv
from hashlib import sha1
import io
import json
import unicodedata
from zipfile import ZipFile
from capture import ROOT, capture, write_json
from iceland import stage_iceland


def normalized(name):
    return unicodedata.normalize('NFC', name.strip().upper())


def bucket(name):
    return sha1(name.encode('utf-8')).hexdigest()[:2]


def provincial(files, series, name_field, year_field, count_field, sex_field=None):
    cohorts = defaultdict(lambda: defaultdict(set))
    for path, sex in files:
        with path.open(encoding='utf-8-sig', newline='') as file:
            for row in csv.DictReader(file):
                group = row[sex_field] if sex_field else sex
                name = normalized(row[name_field])
                count = int(row[count_field])
                if not name or group not in ('M', 'F') or count < 1:
                    raise ValueError('Unexpected provincial name record')
                cohorts[(int(row[year_field]), group)][name].add(count)
    for (year, sex), name_counts in sorted(cohorts.items()):
        conflict = any(len(counts) > 1 for counts in name_counts.values())
        frequencies = sorted({v for counts in name_counts.values() for v in counts}, reverse=True)
        ranks = {}
        rank = 1
        if not conflict:
            ties = defaultdict(int)
            for counts in name_counts.values():
                ties[next(iter(counts))] += 1
            for freq in frequencies:
                ranks[freq] = rank
                rank += ties[freq]
        for name, counts in sorted(name_counts.items()):
            if len(counts) > 1:
                yield name, series, sex, [year, None, None, sorted(counts)]
            else:
                count = next(iter(counts))
                yield name, series, sex, [year, count, ranks.get(count)]


def nova_scotia(path, last_year):
    """Validate both top-twenty lists per year, allowing ties and conflicting counts."""
    entries = list(provincial([(path, None)], 'nova-scotia', 'FIRST NAME', 'YEAR', 'COUNT', 'SEX'))
    sizes = defaultdict(int)
    for _, _, sex, row in entries:
        # The province lists Peter twice in 1960 with different frequencies.
        # Both entries count towards list coverage. Neither becomes a chosen count.
        sizes[row[0], sex] += len(row[3]) if len(row) > 3 else 1
    latest = max((year for year, _ in sizes), default=0)
    if latest < last_year or any(year < 1920 or year > 9999 for year, _ in sizes):
        raise ValueError('Review Nova Scotia name coverage')
    for year in range(1920, latest + 1):
        for sex in ('F', 'M'):
            if sizes[year, sex] < 20:
                raise ValueError(f'Incomplete Nova Scotia top twenty for {year} / {sex}')
    return entries


def ontario(files, coverage):
    rows = list(provincial(files, 'ontario', 'Name/Nom', 'Year/Année', 'Frequency/Fréquence'))
    for sex in ('F', 'M'):
        years = {row[0] for _, _, group, row in rows if group == sex}
        first, last = coverage.get('ontario/' + sex, (1913 if sex == 'F' else 1917, 2025))
        if not years or max(years) < last or min(years) > first or len(years) != max(years) - min(years) + 1:
            raise ValueError(f'Check Ontario {sex} coverage before replacing the archive')
    if any(row[1] is not None and row[1] < 5 for _, _, _, row in rows):
        raise ValueError('Check Ontario publication threshold')
    return rows


def national(path):
    with ZipFile(path) as z, z.open('17100147.csv') as raw, io.TextIOWrapper(raw, encoding='utf-8-sig', newline='') as file:
        reader = csv.reader(file)
        header = next(reader)
        year, geo, sex, name, indicator, value = [header.index(key) for key in
            ['REF_DATE', 'GEO', 'Sex at birth', 'First name at birth', 'Indicator', 'VALUE']]
        by_name = defaultdict(dict)
        for row in reader:
            if not row[value] or row[indicator] not in ('Frequency', 'Rank'):
                continue
            group = {'Male': 'M', 'Female': 'F'}[row[sex]]
            if row[geo] != 'Canada':
                raise ValueError('Unexpected Statistics Canada geography')
            key = (normalized(row[name]), group, int(row[year]))
            if row[indicator] in by_name[key]:
                raise ValueError('Duplicate Statistics Canada indicator')
            by_name[key][row[indicator]] = int(row[value])
        for (first, group, date), values in by_name.items():
            if values.get('Frequency', 0) < 1 or 'Rank' not in values:
                raise ValueError('Incomplete national name indicators')
            yield first, 'canada', group, [date, values['Frequency'], values['Rank']]


def wide_province(files, area):
    """The BC and Québec CSVs give one row per name and one column per year."""
    for path, sex in files:
        counts = defaultdict(dict)
        with path.open(encoding='utf-8-sig', newline='') as stream:
            reader = csv.DictReader(stream)
            name_key = 'NAME' if area == 'british-columbia' else 'PRENOMS'
            years = {key: int(key.removeprefix('A_')) for key in reader.fieldnames
                     if key and key.removeprefix('A_').isdigit()}
            if not years or name_key not in reader.fieldnames:
                raise ValueError('Unrecognized provincial name table')
            for row in reader:
                name = normalized(row[name_key])
                for column, year in years.items():
                    value = row[column].strip()
                    if value in ('.', '0', ''):
                        continue
                    if value == '<5' and area == 'quebec':
                        yield name, area, sex, [year, None, None, '<5']
                    elif value.isdigit() and int(value) >= 5:
                        if not name or name in counts[year]:
                            raise ValueError(f'Duplicate name in {area}: {name}, {year}')
                        counts[year][name] = int(value)
                    else:
                        raise ValueError(f'Unexpected frequency in {area}: {value}')
        for year, values in counts.items():
            previous, rank = None, None
            for position, (name, count) in enumerate(sorted(values.items(), key=lambda x: -x[1]), 1):
                if count != previous:
                    rank, previous = position, count
                yield name, area, sex, [year, count, rank]


def alberta(paths):
    from openpyxl import load_workbook
    seen = {}
    for path in paths:
        book = load_workbook(path, read_only=True, data_only=True)
        try:
            records = iter(book.active.values)
            next(records)
            if list(next(records)) != ['Ranking by Gender & Year', 'First Name', 'Frequency', 'Gender', 'Year']:
                raise ValueError('Unexpected Alberta workbook headers')
            for rank, raw_name, count, label, year in records:
                if not any((raw_name, label, count, year)):
                    continue
                sex = {'Boy':'M', 'Girl':'F'}[label]
                name = normalized(raw_name)
                year, count, rank = int(year), int(count), int(rank)
                key = (name, year, sex)
                if not name or not isinstance(year, int) or min(rank, count) < 1:
                    raise ValueError(f'Unexpected Alberta observation: {key}')
                if key in seen:
                    prior = seen[key]
                    variants = prior[3] if len(prior) > 3 else [prior[1]]
                    seen[key] = [year, None, None, sorted([*variants, count])]
                else:
                    seen[key] = [year, count, rank]
        finally:
            book.close()
    for (name, _, sex), row in seen.items():
        yield name, 'alberta', sex, row


def refresh():
    cfg = json.loads((ROOT / 'web/config.json').read_text())
    with capture(cfg) as (stage, sources, checked):
        grouped = defaultdict(lambda: defaultdict(list))
        years = defaultdict(set)
        count = 0
        prior = ROOT / 'web/data/index.json'
        coverage = json.loads(prior.read_text())['coverage'] if prior.exists() else {}
        last_year = max(coverage.get('nova-scotia/' + sex, [1920, 2025])[1] for sex in ('F', 'M'))
        readers = [national(sources['national.zip']),
                   nova_scotia(sources['ns.csv'], last_year),
                   ontario([(sources['on-m.csv'], 'M'), (sources['on-f.csv'], 'F')], coverage)]
        readers.extend([wide_province([(sources['bc-f.csv'], 'F'), (sources['bc-m.csv'], 'M')], 'british-columbia'),
                        alberta([sources['ab-1.xlsx'], sources['ab-0.xlsx']]),
                        wide_province([(sources['qc-f.csv'], 'F'), (sources['qc-m.csv'], 'M')], 'quebec')])
        for reader in readers:
            for name, area, sex, row in reader:
                grouped[name][area + '/' + sex].append(row)
                years[area + '/' + sex].add(row[0])
                count += 1
        expected = {p['id'] + '/' + s for p in cfg['sources'] for s in ('M','F')}
        if years.keys() != expected:
            raise ValueError('A configured series is missing')
        buckets = defaultdict(dict)
        entries = []
        for name, histories in sorted(grouped.items()):
            shard = bucket(name)
            entries.append([name, shard])
            buckets[shard][name] = {k: sorted(v) for k,v in histories.items()}
        for shard, records in buckets.items():
            write_json(stage / 'names' / (shard + '.json'), records)
        stage_iceland(stage, cfg['iceland'])
        write_json(stage / 'names.json', entries)
        write_json(stage / 'index.json', {'checked_at':checked,'count':count,'names':len(entries),
                 'coverage':{key:[min(y), max(y)] for key,y in sorted(years.items())}})


if __name__ == '__main__':
    refresh()
