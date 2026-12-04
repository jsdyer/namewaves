import json
import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from rankings import ROOT, positions, validate, manitoba


class RankingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT/'web/rankings.json').read_text())

    def test_manitoba(self):
        years = self.data['manitoba']['years']
        validate(years, 10)
        self.assertEqual(len(years), 15)
        self.assertEqual(years['2010']['F'][0], 'Chloé')
        self.assertEqual(years['2019']['M'][0], 'Liam')
        self.assertNotIn('2020', years)
        with self.assertRaises(ValueError):
            manitoba('TOP TEN NAMES BOYS 2019 2018\n1 Liam\nGIRLS 2019 2018')

    def test_nl_reversed_columns_and_multiple_positions(self):
        years = self.data['newfoundland-and-labrador']['years']
        validate(years, 100)
        self.assertEqual(len(years), 18)
        self.assertEqual(years['2010']['F'][0], 'EMMA')
        self.assertEqual(years['2010']['M'][0], 'JACOB')
        self.assertEqual([r for r,_ in positions(years['2017']['M'], 'Jaxon')], [3,40])
        self.assertEqual(positions(years['2020']['M'], 'Jackson'), [(1,'JAXSON/JAXON/JACKSON')])

    def test_missing_year_or_position_is_rejected(self):
        pair = dict(M=['a'], F=['b'])
        for years in ({'2010':pair,'2012':pair},{'2010':dict(M=[], F=['b'])}):
            with self.assertRaises(ValueError):
                validate(years, 1)
