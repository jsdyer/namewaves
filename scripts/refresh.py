"""Read published counts, preserving source gaps and tied ranks."""
from collections import defaultdict
import csv
from hashlib import sha1
import io
import json
import unicodedata
from zipfile import ZipFile
from capture import ROOT, capture, write_json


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


def refresh():
    cfg = json.loads((ROOT / 'web/config.json').read_text())
    with capture(cfg) as (stage, sources, checked):
        grouped = defaultdict(lambda: defaultdict(list))
        years = defaultdict(set)
        count = 0
        readers = [national(sources['national.zip']),
                   provincial([(sources['ns.csv'], None)], 'nova-scotia', 'FIRST NAME', 'YEAR', 'COUNT', 'SEX'),
                   provincial([(sources['on-m.csv'], 'M'), (sources['on-f.csv'], 'F')],
                              'ontario', 'Name/Nom', 'Year/Année', 'Frequency/Fréquence')]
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
        write_json(stage / 'names.json', entries)
        write_json(stage / 'index.json', {'checked_at':checked,'count':count,'names':len(entries),
                 'coverage':{key:[min(y), max(y)] for key,y in sorted(years.items())}})


if __name__ == '__main__':
    refresh()
