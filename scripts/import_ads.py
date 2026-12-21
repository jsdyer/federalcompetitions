"""Read PSC source files. Use an exact local archive or re-download reviewed releases."""
import argparse
import csv
import gzip
import hashlib
import io
import json
from datetime import date
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
TYPES = {'Regular Advertisement': 'Regular', 'Inventory Advertisement': 'Inventory',
         'Alternate Recruitment Advertisement': 'Alternate'}


def count(s):
    if s in ('*', ''):
        return s
    if not s.isascii() or not s.isdigit() or int(s)<5:
        raise ValueError('Review unexpected small or non-numeric cell')
    return int(s)


def record(r, year):
    r = {k: v.strip() for k,v in r.items()}
    if r['FISCAL_YEAR'] != f'{year}-{year+1}' or not r['CAR_CHC_ID'].isdigit():
        raise ValueError('Unexpected year or record ID')
    if (r['INTERNAL_INDICATOR'],r['EXTERNAL_INDICATOR']) not in [('1','0'),('0','1')]:
        raise ValueError('Check audience')
    for field in ('OPEN_DATE','CLOSE_DATE'):
        if r[field]:
            date.fromisoformat(r[field])
    return [year, r['CAR_CHC_ID'], r['REFERENCE_NUMBER'], r['SELECTION_PROCESS_NUMBER'],
            r['CLASSIFICATIONS'], int(r['CLASSIFICATION_COUNT'] or 0), r['POSITION_TITLE_E'],
            r['POSITION_TITLE_F'], r['organization_e'], r['organization_code'], r['city_name_e'],
            r['province_name_e'], r['OPEN_DATE'], r['CLOSE_DATE'], r['status_e'],
            'External' if r['EXTERNAL_INDICATOR']=='1' else 'Internal', TYPES[r['advertisement_type_e']],
            count(r['TOTAL_SUBMITTED_SUP']), count(r['TOTAL_IN_SUP'])]


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--input',type=Path,help='Directory containing original CSV files')
    args=cli.parse_args()
    config=json.loads((ROOT/'data/editions.json').read_text())
    records,seen=[],set()
    for entry in config['archives']:
        url=entry['url']
        if not url.startswith('https://open.canada.ca/data/dataset/e61c8587-2cc9-4775-b34e-f1041ad00410/'):
            raise ValueError('Only the specified PSC dataset is supported')
        if args.input:
            body=(args.input/url.split('/')[-1]).read_bytes()
        else:
            with urlopen(url,timeout=60) as r:
                body=r.read(25_000_001)
        if len(body)>25_000_000:
            raise ValueError('Oversize CSV')
        rows=list(csv.DictReader(io.StringIO(body.decode('utf-8-sig'),newline='')))
        if not rows:
            raise ValueError('Empty source')
        entry.update(size=len(rows),sha256=hashlib.sha256(body).hexdigest())
        for row in rows:
            ad=record(row,entry['year'])
            key=f'{ad[0]}-{ad[1]}'
            if key in seen:
                raise ValueError('Duplicate ID within a year')
            records.append(ad)
            seen.add(key)
        print(entry['year'],len(rows))
    if config['opening'] not in seen:
        raise ValueError('Choose a current opening example')
    payload=json.dumps(dict(config,rows=records),ensure_ascii=False,separators=(',',':')).encode()
    (ROOT/'web/ads.json.gz').write_bytes(gzip.compress(payload,mtime=0))


if __name__=='__main__':
    main()
