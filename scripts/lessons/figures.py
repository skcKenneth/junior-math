"""Keep student and answer graphics separate, including in a portable lesson."""
import base64
import html
import re
from xml.etree import ElementTree as ET
from compile import lines, pair

STYLE = """
svg{font-family:Arial,system-ui,sans-serif;color:#173e3a;background:white}
line,path{stroke:currentColor;stroke-width:2}
.auxiliary{stroke:#718478;stroke-dasharray:5 4}
.axis{stroke:#a25c31;stroke-dasharray:8 4;stroke-width:2.3}
.distance{stroke:#28543d;stroke-width:2.5}
.slanted{stroke:#a26c43;stroke-dasharray:3 4}
.construction{stroke:#8b8d85;stroke-width:1.2}
.right{stroke-width:1.5}
.grid{stroke:#cbd8ce;stroke-width:.7}
ellipse{stroke:currentColor;stroke-width:2;fill:none}
"""
LOWER = """
line,path,rect,circle{stroke:currentColor;stroke-width:1.6}
text{fill:currentColor;stroke:none}
.graph-frame{fill:none;stroke:#9caf9f}
.graph-axis{stroke-width:1.8}
.function-line,.interval-segment{stroke-width:3}
.solution-layer{stroke-dasharray:6 3}
.chart-fill{fill:#c6d8ca}
.shade-1{fill:#edf1e7}
.shade-2{fill:#a0baa7}
.shade-3{fill:white}
"""


def extract(page):
    questions = re.findall(r'<article [^>]*data-practice-question data-question-id="([^"]+)"[^>]*>(.*?)</article>',page,re.S)
    assert len(questions)==16, len(questions)
    return {qid:re.findall(r'<figure class="guided-diagram[^>]*>.*?</figure>',article,re.S)
            for qid,article in questions}


def svg(fig):
    match = re.search(r'<svg .*?</svg>',fig,re.S)
    if not match:
        return None
    x = re.sub(r' data-astro-cid-[a-z0-9]+| class(?=[ >])','',match[0])
    if 'xmlns=' not in x:
        x = x.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ',1)
    start = x.index('>')+1
    style = STYLE + (LOWER if 'lower-practice-diagram' in fig else '')
    x = x[:start]+'<style>'+style+'</style>'+x[start:]
    # XML parsing catches invalid shorthand attributes tolerated by HTML.
    root = ET.fromstring(x)
    for node in root.iter():
        assert node.tag.split('}')[-1] in {'svg','title','style','line','circle','rect','path','text','g','polygon','ellipse'}
        assert all(not k.lower().startswith('on') and 'href' not in k.lower() for k in node.attrib)
    return 'data:image/svg+xml;base64,'+base64.b64encode(x.encode()).decode()


def table(fig):
    rows = []
    for row in re.findall(r'<tr[^>]*>(.*?)</tr>',fig,re.S):
        cells = re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>',row,re.S)
        rows.append('  |  '.join(html.unescape(re.sub('<[^>]*>','',cell)).strip() for cell in cells))
    assert rows
    return '\n'.join(rows)


def add(q, raw, zh, en):
    if 'diagram' not in raw:
        return
    both = (zh[q['id']],en[q['id']])
    assert 0<len(both[0])==len(both[1])<=2, q['id']
    for index,(z,e) in enumerate(zip(*both)):
        a,b = svg(z),svg(e)
        key = 'answerImage' if index else 'image'
        if a and b:
            if index==0 or (a,b)!=prior:
                q[key] = a if a==b else pair(a,b)
            prior = a,b
        else:
            data = pair(table(z),table(e))
            if index==0 or data!=prior:
                prop = 'answer' if index else 'stem'
                q[prop] = lines(q[prop],data)
            prior = data
    d = raw['diagram']
    if d.get('caption'):
        q['stem']=lines(q['stem'],d['caption'])
