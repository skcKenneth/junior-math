"""Build static pack links and searchable metadata from both bundled curricula.
Run python scripts/lesson_filters.py [--check] after changing the course lists.
"""
from pathlib import Path
import html
import re
import sys

root = Path(__file__).resolve().parents[1] / 'public'
languages = ('zh/', '')
folder = 'teaching/classroom-packs/'
grids = {}
cards = {}
volumes = {}
updates = {}

def source(path):
    return path.read_bytes().decode('utf8')

def update(path, data):
    if source(path) == data:
        return
    if '--check' in sys.argv:
        raise AssertionError('Regenerate lesson filters: '+str(path))
    updates[path] = data

def slugs(s):
    return set(re.findall(r'classroom-packs/(g[78][-a-z0-9]+)/',s))

def text(s):
    return html.unescape(re.sub('<[^>]*>', ' ', s)).strip()

for lang in languages:
    d = root / lang / folder
    upper = slugs(source(d/'curriculum/index.html'))
    lower = slugs(source(d/'curriculum/lower/index.html'))
    assert len(upper)==28 and len(lower)==25 and not upper & lower
    order = dict.fromkeys(re.findall(r'classroom-packs/(g[78][-a-z0-9]+)/',
                       source(d/'curriculum/index.html')+source(d/'curriculum/lower/index.html')))
    volumes[lang] = {k:'upper' if k in upper else 'lower' for k in order}
    grids[lang] = source(d / 'index.html')
    cards[lang] = dict(re.findall(r'<article class="classroom-card" data-classroom-card="([^"]+)"[^>]*>(.*?)</article>', grids[lang], re.S))
    assert set(cards[lang]) == upper|lower|{'sampling-bias','mixing-tank'}
assert volumes['zh/']==volumes['']

for lang in languages:
    zh = bool(lang)
    def T(en,cn):
        return cn if zh else en
    p = '/junior-math/'+lang
    d = root / lang / folder
    screen = grids[lang]
    fields = (
        '<form id="pack-filters" aria-labelledby="classroom-choose" data-pagefind-ignore hidden>'
        '<label>'+T('Year','年級')+'<select name="year"><option value="">'+T('All years','全部年級')+'</option>'
        '<option value="7">'+T('Year 7','初一')+'</option><option value="8">'+T('Year 8','初二')+'</option></select></label>'
        '<label>'+T('Volume','冊別')+'<select name="volume"><option value="">'+T('Both volumes','上下冊')+'</option>'
        '<option value="upper">'+T('Upper','上冊')+'</option><option value="lower">'+T('Lower','下冊')+'</option></select></label>'
        '<label>'+T('Topic','課題')+'<input type="search" name="topic" maxlength="96" placeholder="'+T('e.g. linear equations','例如移項、方差')+'"></label>'
        '<button class="button secondary" type="reset">'+T('Reset','重設')+'</button></form>'
        '<div class="pack-summary"><span role="status" id="pack-count" aria-live="polite"></span>'
        '<a href="#other-activities">'+T('Cross-topic activities','跨課題活動')+' ↓</a></div>'
        '<div class="classroom-card-grid" id="lesson-packs">'
    )
    for slug, vol in volumes[lang].items():
        item = cards[lang][slug]
        other = cards['' if zh else 'zh/'][slug]
        year = slug[1]
        path = d / slug / 'index.html'
        h = source(path)
        assert 'data-practice-volume="'+vol+'"' in h and '?lesson='+slug+'&amp;play=1' in h and (path.parent/'teacher/index.html').exists(),slug
        if 'id="student-sheet"' not in h:
            h,n = re.subn(r'<section class="guided-output" data-pagefind-ignore>',
                '<section class="guided-output" data-pagefind-ignore id="student-sheet" style="scroll-margin-top:var(--reader-header-offset,7rem)">',h)
            assert n==1,slug
        update(path,h)
        link = p+folder+slug+'/'
        subject = html.escape(' '.join(text(re.search('<h3>.*?</h3>', v, re.S)[0]) for v in (item,other)), quote=True)
        tag = T('Year '+year+' · '+('Upper' if vol=='upper' else 'Lower')+' volume',
                ('初一' if year=='7' else '初二')+' · '+('上冊' if vol=='upper' else '下冊'))
        item = item.split('<div class="pack-actions"')[0].split('<a class="button secondary"')[0]
        item = re.sub('<p class="eyebrow">.*?</p>', '<p class="eyebrow">'+tag+'</p>',item)
        fields += ('<article class="classroom-card" data-classroom-card="'+slug+'" data-year="'+year+'" data-volume="'+vol+'" data-topic="'+subject+'">'
                   +item+'<div class="pack-actions" data-pagefind-ignore>'
                   '<a href="'+link+'">'+T('Lesson','練習課堂')+' →</a>'
                   '<a href="'+link+'?route=inquiry">'+T('Inquiry','探究課堂')+'</a>'
                   '<a href="'+p+'teacher/?lesson='+slug+'&amp;play=1">'+T('Present','投影')+'</a>'
                   '<a href="'+link+'#student-sheet">'+T('Student worksheet','學生工作紙')+'</a>'
                   '<a href="'+link+'teacher/">'+T('Teacher reference','教師參考')+'</a>'
                   '</div></article>')
    fields += '</div><h2 id="other-activities">'+T('Cross-topic activities','跨課題活動')+'</h2><div class="classroom-card-grid">'
    for slug in ('sampling-bias', 'mixing-tank'):
        item = cards[lang][slug]
        if slug=='mixing-tank':
            item = item.replace('href="/'+lang+folder+'mixing-tank/"','href="/modeling-class/legacy/'+lang+folder+'mixing-tank/"')
            item = item.replace(T('Open classroom pack','開啟課堂包'),T('Open in Modelling class','前往建模班'))
        fields += '<article class="classroom-card" data-classroom-card="'+slug+'">'+item+'</article>'
    fields += '</div>'
    if 'id="pack-filters"' not in screen:
        screen = screen.replace('</head>', '<link rel="stylesheet" href="/junior-math/directory/pack-filters.css"><script defer src="/junior-math/directory/pack-filters.js"></script></head>',1)
    start = screen.index('<form id="pack-filters"') if 'id="pack-filters"' in screen else screen.index('<div class="classroom-card-grid">')
    end = screen.index('</section>',start)
    update(d/'index.html',screen[:start]+fields+screen[end:])
for path, contents in updates.items():
    path.write_bytes(contents.encode('utf8'))
print('53 bilingual packs, 28 upper, 25 lower, plus 2 cross-topic activities. Updated',len(updates),'files.')
