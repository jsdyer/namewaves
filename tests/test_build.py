from pathlib import Path
import json
import sys
import tempfile
import unittest
from xml.etree import ElementTree
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build import build, pages, peak, ROOT
from refresh import nova_scotia, provincial
from publication import spelling_indexes

class NameWavesTests(unittest.TestCase):
    def test_nova_scotia_rejects_partial_csv_and_lost_years(self):
        source = next(s for s in json.loads((ROOT/'web/config.json').read_text())['sources'] if s['id'] == 'nova-scotia')
        self.assertEqual(source['files']['ns.csv'], 'https://data.novascotia.ca/api/v3/views/emf8-vmuy/export.csv')
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'ns.csv'
            rows = [f'{year},{sex},NAME{i},10' for year in (1920, 1921) for sex in 'FM' for i in range(20)]
            def sample(lines):
                path.write_text('YEAR,SEX,FIRST NAME,COUNT\n' + '\n'.join(lines) + '\n')
                return nova_scotia(path, 1920)
            self.assertEqual(len(sample(rows[::-1])), 80)
            self.assertEqual(len(sample(rows + ['1921,M,EXTRA,10'])), 81)
            with self.assertRaisesRegex(ValueError, 'coverage'):
                nova_scotia(path, 1922)
            with self.assertRaisesRegex(ValueError, 'Incomplete'):
                sample(rows[:-1])
            with self.assertRaisesRegex(ValueError, 'Incomplete'):
                sample(rows[40:])
            conflicts = sample(rows[:-1] + ['1921,M,NAME0,8'])
            self.assertIn(('NAME0','nova-scotia','M',[1921,None,None,[8,10]]), conflicts)

    def test_conflict_does_not_create_a_rank_or_peak(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'sample.csv'
            path.write_text('year,name,count\n1960,PETER,147\n1960,PETER,149\n1960,JEFFREY,9\n1961,JEFFREY,7\n1961,JOE,7\n')
            rows=list(provincial([(path,'M')],'province','name','year','count'))
            self.assertIn(('PETER','province','M',[1960,None,None,[147,149]]),rows)
            self.assertIn(('JEFFREY','province','M',[1960,9,None]),rows)
            self.assertIn(('JOE','province','M',[1961,7,1]),rows)
        self.assertEqual(peak([[2001,None,None,[9,12]],[2002,4,3]]),([2002],4))

    def test_initial_buckets_preserve_accents_and_order(self):
        rows = [['ÉVA','11'],['EVA','22'],['ÈVE','33'],["'ANELA",'44']]
        groups = spelling_indexes(rows)
        self.assertEqual(groups['e'], rows[:3])
        self.assertEqual(groups['other'], rows[3:])

    def test_newly_configured_result_and_static_publication(self):
        cfg=json.loads((ROOT/'web/config.json').read_text())
        index=json.loads((ROOT/'web/data/index.json').read_text())
        cfg['pages']=[{'slug':'new-example','title':'Mary in Canada','name':'Mary','area':'canada','sex':'F'}]
        self.assertIn('Mary reached',next(pages(cfg,index))[1])
        build()
        sm=ElementTree.parse(ROOT/'dist/sitemap.xml')
        url='https://coolcode.ca/namewaves/results/jeffrey-in-nova-scotia/'
        self.assertIn(url,[e.text for e in sm.findall('.//{*}loc')])
        body=(ROOT/'dist/results/jeffrey-in-nova-scotia/index.html').read_text()
        self.assertIn('103 registrations',body)
        self.assertIn('1967',body)
        self.assertIn(f'rel="canonical" href="{url}"',body)

        self.assertIn('<h1>Jeffrey in Nova Scotia</h1>', body)
        self.assertIn('<strong>103 registrations in 1967</strong>', body)
        self.assertIn('<tr class="high"><td>1967</td>', body)
        self.assertIn('href="../../#lookup"', body)
        self.assertIn('href="../../?name=Jeffrey&amp;area=nova-scotia&amp;sex=M"', body)
        self.assertIn('href="../"', body)
        rank=(ROOT/'dist/results/liam-in-manitoba/index.html').read_text()
        self.assertIn('Best listed position', rank)
        self.assertIn('<tr class="high"><td>2019</td>', rank)
        entries=json.loads((ROOT/'web/data/names.json').read_text())
        generated=[row for path in (ROOT/'dist/data/initials').glob('*.json')
                   for row in json.loads(path.read_text())]
        self.assertEqual(sorted(entries),sorted(generated))
