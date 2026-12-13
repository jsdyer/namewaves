import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from iceland import ROOT, parse, stage_iceland, canadian_index


def fixture():
    labels = {"0":"1 Óliver (4-5)"}
    labels.update({str(n):f"2-50 Test{n} ({n})" for n in range(1,50)})
    return {"id":["Rank","Unit"],"size":[50,2],"label":"Male names born in 2021 by Rank and Unit",
            "dimension":{"Rank":{"category":{"label":labels,"index":{k:int(k) for k in reversed(labels)}}},
                         "Unit":{"category":{"label":{"0":"Numer","1":"Frequency"},"index":{"0":0,"1":1}}}},
            "value":[25,1.2]+[22,1.05]*49}


class IcelandTests(unittest.TestCase):
    def test_counts_are_distinct_from_frequency_and_year(self):
        doc=fixture()
        self.assertEqual(parse(doc,'M',2021)[0],dict(group='Óliver',previous='4-5',rank='1',count=25))
        self.assertEqual(parse(doc,'M',2021)[1]['rank'],'2-50')
        with self.assertRaises(ValueError):
            parse(doc,'F',2021)
        with self.assertRaises(ValueError):
            parse(doc,'M',2022)

    def test_reject_unexpected_units_partial_ties_and_missing_counts(self):
        doc=fixture()
        doc['dimension']['Unit']['category']['index']={'0':1,'1':0}
        with self.assertRaises(ValueError):
            parse(doc,'M',2021)
        for value in (21,None,30,1.23):
            doc=fixture()
            doc['value'][-2]=value
            with self.assertRaises(ValueError):
                parse(doc,'M',2021)

    def test_canadian_year_uses_national_records_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            (folder/'names').mkdir()
            rows={'AMY':{'canada/F':[[2021,100,1],[2022,130,1]],'alberta/F':[[2021,28,2]]},
                  'JON':{'canada/M':[[2021,145,1]]}}
            (folder/'names/ef.json').write_text(json.dumps(rows))
            self.assertEqual(canadian_index(folder,2021),{'M':[['JON',145,1,'ef']],'F':[['AMY',100,1,'ef']]})
            with self.assertRaises(ValueError):
                canadian_index(folder,2022)

    @patch.dict('os.environ',{'COOLCODE_SOURCE_CACHE':''})
    @patch('iceland.collect',side_effect=OSError('unavailable'))
    def test_source_outage_retains_both_tables_with_real_check_date(self, _collect):
        with tempfile.TemporaryDirectory() as tmp:
            folder=Path(tmp)
            stage_iceland(folder,{'year':2021})
            self.assertEqual((folder/'iceland.json').read_bytes(),(ROOT/'web/data/iceland.json').read_bytes())
            with self.assertRaises(OSError):
                stage_iceland(folder,{'year':2025})


if __name__=='__main__':
    unittest.main()
