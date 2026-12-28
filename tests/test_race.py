"""Independently check the selected rankings against the historical files."""
from pathlib import Path
import json
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from iceland import canadian_index
from race import race_data


class RankingsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.specs = json.loads((ROOT / 'web/config.json').read_text())['iceland']['races']
        cls.ice = json.loads((ROOT / 'web/data/iceland.json').read_text())
        cls.ca = canadian_index(ROOT / 'web/data', cls.ice['year'])

    def test_opening_and_replay(self):
        deck = race_data(self.specs, self.ca, self.ice)
        self.assertGreaterEqual(len(deck), 8)
        opening = deck['iceland']
        self.assertEqual(opening['winner'], 1)
        self.assertEqual(opening['rows'][1], dict(
            ca='Oliver', caCount=1326, caRank=9, isName='Óliver', isCount=25, isRank=[9]))
        self.assertEqual([(row['caRank'], row['isRank']) for row in opening['rows']],
                         [(1109, [1]), (9, [9]), (28, [3])])
        self.assertEqual(deck['same-year']['rows'][1]['caRank'], 2021)
        self.assertEqual(deck['third']['rows'][0]['isRank'], [11, 14])

    def test_extra_round_is_resolved_without_hardcoded_choices(self):
        spec = ['sample', 'F', 'is', 3, 'Sara', 'Anna', 'Eva']
        added = race_data([spec], self.ca, self.ice)
        self.assertEqual(added['sample']['winner'], 0)

    def test_no_false_matches(self):
        for item in [
            ['test', 'M', 'both', 1, 'Oliver', 'Aron', 'Alexander'],
            ['test', 'M', 'ca', 9, 'Óliver', 'Oliver', 'Alexander'],
            ['test', 'M', 'is', 9, 'NoSuchName', 'Oliver', 'Aron'],
            ['test', 'F', 'ca', 2021, 'Elin', 'Una', 'Loa'],  # tied alternatives
            ['test', 'F', 'is', 11, 'Emma', 'Sara', 'Anna'],  # Emma is 11–14
        ]:
            with self.subTest(item=item), self.assertRaises(ValueError):
                race_data([item], self.ca, self.ice)
        mixed = dict(self.ice)
        mixed['M'] = [dict(r, group='Óliver/Oliver') if r['group'] == 'Óliver' else r
                      for r in self.ice['M']]
        with self.assertRaisesRegex(ValueError, 'ambiguous'):
            race_data(self.specs, self.ca, mixed)
