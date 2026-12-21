import unittest,gzip,json
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from import_ads import count
from levels import curate

class Records(unittest.TestCase):
    def test_confidentiality(self):
        for bad in ['1','4','-3','unknown','5.0']:
            with self.assertRaises(ValueError): count(bad)
        self.assertEqual(count('*'),'*')
        self.assertEqual(count(''),'')
        self.assertEqual(count('65'),65)

    def test_editions(self):
        data=json.loads(gzip.decompress((ROOT/'web/ads.json.gz').read_bytes()))
        self.assertEqual(len(data['rows']),sum(f['size'] for f in data['archives']))
        self.assertEqual(len(data['rows']),len({(r[0],r[1])for r in data['rows']}))
        for r in data['rows']:
            self.assertEqual(len(r),19)
            self.assertTrue(all(n in ('*','') or type(n)==int and n>=5 for n in r[17:]))
        g=curate(data)
        self.assertIn('IT02',g)
        self.assertTrue(all(x[5]==1 and x[16]=='Regular' for group in g.values() for pool in group.values() for x in pool))
