from pathlib import Path
import json
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from century import century_index
from refresh import ROOT, bucket, ontario


class OntarioTests(unittest.TestCase):
    def test_only_count_pairs_in_one_series_with_two_known_values(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data/'names').mkdir()
            path = data/'names'/'ff.json'
            coverage = {'ontario/F': [1915,2016], 'ontario/M': [1915,2016]}
            names = {
                'FILLER': {key: [[y,y,1] for y in range(1915,2017)] for key in coverage},
                'JUNE': {'ontario/F': [[1915,9,2],[2015,9,3],[1916,6,5],[2016,5,6]]},
                'PAT': {'ontario/M': [[1915,8,2]], 'ontario/F': [[2015,8,2]]},
                'PÁT': {'ontario/M': [[2015,8,2]]},
                'UNCERTAIN': {'ontario/F': [[1915,None,None,[5,8]],[2015,None,None,'<5']]},
                'OTHER': {'canada/F': [[1915,7,3],[2015,7,4]]}
            }
            path.write_text(json.dumps(names))
            result = century_index(data, coverage)
            self.assertIn(['JUNE','ff'], result['names']['F'])
            self.assertNotIn(['OTHER','ff'], result['names']['F'])
            self.assertEqual(result['matches'], [['JUNE','F',1915,9]])
            self.assertEqual(result['comparable'], 6)
            self.assertEqual(result['cohorts']['M'][1915], 2)
            with self.assertRaisesRegex(ValueError, 'coverage'):
                century_index(data, {**coverage,'ontario/M':[1915,2017]})
            names['JUNE']['ontario/F'].append([1915,9,2])
            path.write_text(json.dumps(names))
            with self.assertRaisesRegex(ValueError, 'Duplicate'):
                century_index(data, coverage)

    def test_ontario_refresh_rejects_regressions_gaps_and_unusually_small_counts(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'names.csv'
            coverage = {'ontario/F':[1923,1925],'ontario/M':[1923,1925]}
            def check(years, count=8):
                path.write_text('Year/Année,Name/Nom,Frequency/Fréquence\n' +
                                ''.join(f'{y},Pat,{count}\n' for y in years))
                return ontario([(path, 'F'),(path, 'M')], coverage)
            self.assertEqual(len(check(range(1923,1927))), 8)
            for dates in ([1923,1924], [1924,1925], [1923,1925], []):
                with self.assertRaisesRegex(ValueError, 'coverage'):
                    check(dates)
            with self.assertRaisesRegex(ValueError, 'threshold'):
                check(range(1923,1926), 4)

    def test_rosie_consecutive_matches_and_2025_update(self):
        data = ROOT/'web/data'
        index = json.loads((data/'index.json').read_text())
        for sex in 'FM':
            self.assertGreaterEqual(index['coverage']['ontario/'+sex][1], 2025)
        history = json.loads((data/'names'/(bucket('ROSIE')+'.json')).read_text())['ROSIE']['ontario/F']
        self.assertEqual([r for r in history if 1923<=r[0]<=1925 or 2023<=r[0]<=2025],
                         [[1923,29,162], [1924,46,128], [1925,32,152],
                          [2023,29,413], [2024,46,273], [2025,46,274]])
