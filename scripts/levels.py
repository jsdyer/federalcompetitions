"""Create a browsable directory of single-level, regular PSC ads with publishable counts."""
from collections import defaultdict
from statistics import median
import gzip
import json
import re
from html import escape as h
from search_metadata import add_search_metadata

ORIGIN='https://coolcode.ca'
DATA='https://open.canada.ca/data/en/dataset/e61c8587-2cc9-4775-b34e-f1041ad00410'
ROOT='/federalcompetitions/'


def label(name):
    return name[:-2]+'-'+name[-2:]


def fiscal(year):
    return str(year)+'–'+str(year+1)[-2:]


def file_links(data):
    return '<ul>'+''.join(f'<li><a href="{h(r["url"])}">{fiscal(r["year"])} CSV</a> · {"partial · " if r["partial"] else ""}{r["size"]:,} entries · file updated {r["modified"]}</li>' for r in data['archives'])+'</ul>'


def curate(data):
    groups=defaultdict(lambda:defaultdict(list))
    for row in data['rows']:
        if row[5]==1 and row[16]=='Regular' and row[14] in ('Closed','Archived') and re.fullmatch('[A-Z]{2,6}[0-9]{2}',row[4]):
            groups[row[4]][row[0],row[15]].append(row)
    return {k:g for k,g in sorted(groups.items()) if sum(isinstance(r[17],int) for a in g.values() for r in a)>=data['minimumDirectory']
            and any(sum(isinstance(r[17],int) for r in a)>=data['minPeers'] for a in g.values())}


def landing(page,data):
    r=next(row for row in data['rows'] if str(row[0])+'-'+row[1]==data['opening'])
    def display(v):
        return str(v) if isinstance(v,int) else 'withheld' if v=='*' else 'unavailable'
    example=(f'<div class="eyebrow meta">Example · {h(r[2])}</div><h2>{h(r[6])}</h2><p>{h(r[8])} · {h(r[13])}</p>'
             f'<p>Applications · {display(r[17])}</p><p>Filtered in · {display(r[18])}</p>'
             '<p>Use the interactive search to compare individual records or <a href="./classifications/">browse levels without JavaScript</a>.</p>')
    return page.replace('<!-- files -->',file_links(data)).replace('<!-- first-record -->',example)


def generate(stage,tool):
    data=json.loads(gzip.decompress((stage/'ads.json.gz').read_bytes()))
    groups=curate(data)
    data['guides']=list(groups)
    (stage/'ads.json.gz').write_bytes(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
    urls=[ROOT]
    ds={'@type':'Dataset','@id':DATA+'#advertisements','name':'Advertisements to the Public Service','url':DATA,
        'description':'Federal advertisements by fiscal year, including reference numbers, job classifications and published application counts.',
        'creator':{'@type':'Organization','name':'Public Service Commission of Canada'},
        'license':'https://open.canada.ca/en/open-government-licence-canada',
        'distribution':[{'@type':'DataDownload','contentUrl':f['url'],'encodingFormat':'text/csv','name':fiscal(f['year'])} for f in data['archives']]}
    def add(sub,title,description,body):
        url=ROOT+'classifications/'+sub
        urls.append(url)
        dest=stage/'classifications'/sub
        dest.mkdir(exist_ok=True,parents=True)
        page=f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{h(title)} · Federal Competitions</title>
<meta name="description" content="{h(description)}"><link rel="stylesheet" href="{ROOT}style.css">
<link rel="icon" type="image/svg+xml" href="{ROOT}mark.svg"><script defer src="/assets/tool-finder.js" referrerpolicy="no-referrer"></script></head>
<body><header><nav class="wrap"><a href="{ROOT}">← Federal Competitions</a><a href="{ROOT}classifications/">Job levels</a><a href="/">CoolCode</a></nav>
<div class="wrap"><div class="eyebrow">Application counts · Public Service Commission</div><h1>{h(title)}</h1><p class="deck">{h(description)}</p></div></header>
<main class="wrap"><article class="sheet">{body}</article>
<section id="sources"><h2>Check the comparison</h2>
<p>Each median uses published application counts for regular, single-level postings, separated by audience and file year. At least {data['minPeers']} published totals are required per group. Inventories, alternate recruiting and open postings are excluded. Smaller or suppressed groups cannot tell us the typical count across all ads.</p>
<p>Examples link to the individual records. These are applications, not distinct people, appointments or probabilities of selection. The most popular ad may be recruiting for multiple positions.</p>{file_links(data)}
<p><a href="{DATA}">Original data</a> · <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a> · <a href="{ROOT}#sources">Fields and limitations</a></p></section></main>
<footer class="wrap">By Jeffrey Dyer <a href="{tool['source']}">Source code</a><a href="/report/?tool=federalcompetitions">Report an issue</a></footer></body></html>'''
        (dest/'index.html').write_text(add_search_metadata(page,dict(tool,title=title,description=description,url=url),category='BusinessApplication',datasets=[ds]))
    directory=''
    for code,g in groups.items():
        name=label(code)
        sub=name.lower()+'/'
        count=sum(len(values)for values in g.values())
        directory+=f'<a href="{sub}"><b>{name}</b>{count} regular ads</a>'
        detail=f'<p><a href="{ROOT}?class={name}">Search all {name} ads, including inventories →</a></p>'
        if name.lower() in data['pay']:
            detail+=f'<p><a href="/paygrid/{sub}">Compare {name} pay steps by agreement date</a></p>'
        samples=[]
        for (year,audience),ads in sorted(g.items(),key=lambda x:(-x[0][0],x[0][1])):
            known=sorted((r for r in ads if isinstance(r[17],int)),key=lambda r:r[17])
            edition=next(f for f in data['archives'] if f['year']==year)
            detail+=f'<section><h2>{fiscal(year)}{" · partial" if edition["partial"] else ""} · {audience}</h2>'
            detail+=f'<p>{len(known)} of {len(ads)} advertisements with a published count.</p>'
            if len(known)>=data['minPeers']:
                mid=median(r[17] for r in known)
                samples.append((year,audience,mid,len(known)))
                detail+=f'<p><b>Median · {mid:,g} applications</b> · Published range from {known[0][17]:,} to {known[-1][17]:,}</p><ul>'
                for r in [known[0],known[len(known)//2],known[-1]]:
                    detail+=f'<li><a href="{ROOT}?ad={year}-{r[1]}">{h(r[6])}</a> · {h(r[8])}, {h(r[13])} · {r[17]:,} applications</li>'
                detail+='</ul>'
            else:
                detail+='<p>Too few published counts to calculate a median.</p>'
            detail+='</section>'
        y,a,m,n=next((s for s in samples if s[0]==2025 and s[1]=='External'),samples[0])
        suffix=' partial file' if next(f for f in data['archives'] if f['year']==y)['partial'] else ' file'
        add(sub,name+' federal job applications',f'The {fiscal(y)}{suffix} shows a median of {m:,g} applications across {n} {a.lower()} {name} ads with published counts. Compare individual records and fiscal years.',detail)
    add('','Federal job applications by classification',f'Explore {len(groups)} job levels with at least {data["minimumDirectory"]} published counts across the files. Compare external and internal competitions separately.',f'<div class="guides">{directory}</div>')
    (stage/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
                                      ''.join(f'<url><loc>{ORIGIN+url}</loc></url>\n' for url in urls)+'</urlset>\n')
    return data,ds
