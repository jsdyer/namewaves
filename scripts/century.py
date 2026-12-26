"""Pair one Ontario spelling with itself exactly 100 years later."""
from collections import Counter
import json


def century_index(directory, coverage):
    # Keep the small Ontario spelling index separate from the 180k+ name file.
    names = {'F': [], 'M': []}
    matches = []
    comparable = 0
    cohorts = {key: Counter() for key in names}
    for path in sorted((directory / 'names').glob('*.json')):
        for name, groups in json.loads(path.read_text()).items():
            for sex, entries in names.items():
                rows = groups.get('ontario/' + sex)
                if not rows:
                    continue
                entries.append([name, path.stem])
                years = {row[0]: row[1] for row in rows}
                if len(years) != len(rows):
                    raise ValueError('Duplicate Ontario name year')
                cohorts[sex].update(years.keys())
                for year, value in years.items():
                    later = years.get(year + 100)
                    if not all(type(count) is int and count >= 5 for count in (value, later)):
                        continue
                    comparable += 1
                    if later == value:
                        matches.append([name, sex, year, value])
    for sex, entries in names.items():
        start, end = coverage['ontario/' + sex]
        if end - start < 100 or set(cohorts[sex]) != set(range(start, end + 1)):
            raise ValueError('Check Ontario series coverage')
        entries.sort()
    matches.sort(key=lambda row: (-row[3], row[0], row[2]))
    return dict(names=names, matches=matches, comparable=comparable, cohorts=cohorts)
