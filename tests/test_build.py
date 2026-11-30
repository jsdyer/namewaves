from pathlib import Path
import json
import sys
import tempfile
import unittest
from xml.etree import ElementTree
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build import build, pages, peak, ROOT
from refresh import provincial

class NameWavesTests(unittest.TestCase):
    def test_conflict_does_not_create_a_rank_or_peak(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'sample.csv'
            path.write_text('year,name,count\n1960,PETER,147\n1960,PETER,149\n1960,JEFFREY,9\n1961,JEFFREY,7\n1961,JOE,7\n')
            rows=list(provincial([(path,'M')],'province','name','year','count'))
            self.assertIn(('PETER','province','M',[1960,None,None,[147,149]]),rows)
            self.assertIn(('JEFFREY','province','M',[1960,9,None]),rows)
            self.assertIn(('JOE','province','M',[1961,7,1]),rows)
        self.assertEqual(peak([[2001,None,None,[9,12]],[2002,4,3]]),([2002],4))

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
