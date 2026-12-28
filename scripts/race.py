"""Resolve only reviewed, single-spelling matches from the two published lists."""
import unicodedata
import re


def key(text):
    return ''.join(c for c in unicodedata.normalize('NFD', text.upper().strip())
                   if not unicodedata.category(c).startswith('M'))


def race_data(specs, cohort, edition):
    """Keep counts, positions and ties together. Rows sort by published rank."""
    rounds = {}
    for spec in specs:
        slug, sex, target, rank, *names = spec
        if (not re.fullmatch(r'[a-z0-9-]+', slug) or slug in rounds
                or sex not in ('M', 'F') or target not in ('both', 'ca', 'is')
                or type(rank) is not int or rank < 1 or len(names) != 3
                or len(set(map(key, names))) != 3):
            raise ValueError(f'Check race setup {spec}')
        rows, winners = [], []
        for name in names:
            canadian = [r for r in cohort[sex] if key(r[0]) == key(name)]
            ice = [r for r in edition[sex] if key(name) in map(key, r['group'].split('/'))]
            if len(canadian) != 1 or len(ice) != 1 or '/' in ice[0]['group']:
                raise ValueError(f'Review ambiguous or absent match for {name}')
            label, count, position, _ = canadian[0]
            other = ice[0]
            bounds = [int(n) for n in other['rank'].split('-')]
            if (not all(type(n) is int and n > 0 for n in (count, position, other['count'], *bounds))
                    or len(bounds) > 2 or bounds != sorted(bounds)):
                raise ValueError(f'Review counts and ranks for {name}')
            if (target == 'is' or position == rank) and (target == 'ca' or bounds == [rank]):
                winners.append(len(rows))
            rows.append(dict(ca=label.title(), caRank=position, caCount=count, isName=other['group'],
                             isRank=bounds, isCount=other['count']))
        # Only use three distinct positions within each list. The chart preserves
        # a published range if the entry shares a rank with other names.
        spans = sorted(row['isRank'] for row in rows)
        if (len(winners) != 1 or len({row['caRank'] for row in rows}) != 3
                or any(a[-1] >= b[0] for a, b in zip(spans, spans[1:]))):
            raise ValueError(f'Review winning rank and distinct positions for {slug}')
        rounds[slug] = dict(sex=sex, target=target, rank=rank, rows=rows, winner=winners[0])
    if not rounds:
        raise ValueError('Missing name races')
    return rounds
