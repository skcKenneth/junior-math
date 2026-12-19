"""Independent read-only integrity check. Does not import the lesson compiler."""
from pathlib import Path
from collections import Counter
from xml.etree.ElementTree import fromstring
from base64 import b64decode
import json
import re
import unicodedata

SITE = Path(__file__).resolve().parents[2] / 'public'
DATA = SITE / 'teacher'
JUNIOR = (SITE/'teaching/classroom-packs').is_dir()
LANGS = ('zh','en')


def source(path, lang):
    p = SITE / ('zh' if lang=='zh' else '') / path / 'index.html'
    raw = p.read_text(encoding='utf8')
    config = raw.split('data-practice-configuration>' if JUNIOR else 'data-jae-data>',1)[1].split('</script>',1)[0]
    obj = json.loads(config)
    return (obj['pack'] if JUNIOR else obj[0]), raw


def clean(s):
    out = unicodedata.normalize('NFKC',s).replace('−','-')
    for a,b in (('\\(','$'),('\\)','$'),('^{+}','^+'),('^{-}','^-'),('^{k+1}','^(k+1)')):
        out = out.replace(a,b)
    return ''.join(out.replace('$','').split())


def check_pair(pair, allow_empty=False):
    assert isinstance(pair,dict) and set(pair)==set(LANGS),str(pair)[:120]
    for lang in LANGS:
        txt = pair[lang]
        assert isinstance(txt,str) and (allow_empty or txt.strip()),pair
        assert '\ufffd' not in txt and '\x00' not in txt and txt.count('$')%2==0
        assert '\\' not in re.sub(r'\$[^$]*\$','',txt),txt
        assert not re.search(r'<(?:img|script|iframe)\b',txt,re.I)


def check_svg(uri):
    assert uri.startswith('data:image/svg+xml;base64,')
    doc = fromstring(b64decode(uri.split(',',1)[1],validate=True))
    assert doc.tag == '{http://www.w3.org/2000/svg}svg'
    assert len(doc.get('viewBox','').split())==4
    assert any(e.tag.endswith('style') for e in doc.iter())
    assert not any(e.tag.endswith(('script','a','image','foreignObject')) for e in doc.iter())
    assert not any(re.search(r'(?:href|^on)',key,re.I) for e in doc.iter() for key in e.attrib)
    return [x.text for x in doc.iter() if x.tag.endswith('text')]


def assert_problem(original,q,lang,html):
    src = 'zh-Hant' if JUNIOR and lang=='zh' else lang
    assert q['id']==original['id']
    stem = clean(q['stem'][lang])
    assert clean(original['prompt'][src]) in stem,q['id']
    assert clean(original.get('expression','')) in stem,q['id']
    for opt in original.get('options',[]):
        assert clean(opt[src]) in stem
    for opt in original.get('choices',[]):
        assert opt['id']+'.' in stem
        if opt.get('expression'):
            assert clean(opt['expression']) in stem
        else:
            assert clean(opt['label'][src]) in stem
    assert clean((original.get('result') or original['answer'])[src]) in clean(q['answer'][lang]),q['id']
    assert len(q['steps'])>=len(original['steps'])>0 and len(q['hints'])==len(original['hints'])>0
    for authored,actual in zip(original['steps'],q['steps']):
        text = clean(actual[lang])
        if authored.get('math'):
            assert clean(authored['math']) in text,q['id']
        else:
            assert clean(authored.get('body',authored)[src]) in text
    if 'diagram' in original:
        article = html.split('data-practice-question data-question-id="'+q['id']+'"',1)[1].split('</article>',1)[0]
        figures = re.findall(r'<figure[^>]*>(.*?)</figure>',article,re.S)
        assert figures
        for index,fig in enumerate(figures):
            if '<svg' in fig:
                field = 'answerImage' if index and 'answerImage' in q else 'image'
                image = q[field]
                labels = check_svg(image[lang] if isinstance(image,dict) else image)
                # Every original visible text label must survive extraction.
                import html as entities
                assert labels==[entities.unescape(s) or None for s in re.findall(r'<text[^>]*>(.*?)</text>',fig,re.S)]
            else:
                for cell in re.findall(r'<td[^>]*>(.*?)</td>',fig,re.S):
                    assert clean(cell) in clean(q['stem'][lang]+q['answer'][lang])


def main():
    if not __debug__:
        raise RuntimeError('Run without -O')
    catalog=json.loads((DATA/'catalog.json').read_text(encoding='utf8'))
    expected=(53,848) if JUNIOR else (129,1761)
    assert len(catalog)==expected[0]
    ids={p['id'] for p in catalog}
    assert len(ids)==len(catalog)
    assert {p.stem for p in (DATA/'lessons').glob('*.json')}==ids
    qids=set()
    count=Counter()
    chapters=Counter()
    for item in catalog:
        lesson=json.loads((DATA/'lessons'/(item['id']+'.json')).read_text(encoding='utf8'))
        assert all(lesson[k]==v for k,v in item.items())
        check_pair(lesson['title'])
        check_pair(lesson['summary'])
        count[item['kind']]+=1
        qs=lesson['questions']
        ordered=[q['id'] for q in qs]
        assert len(ordered)==len(set(ordered))==item['count']
        assert qids.isdisjoint(ordered)
        qids.update(ordered)
        chapters[item['chapter']]+=len(qs)
        for lang in LANGS:
            obj,html=source(item['path'],lang)
            assert obj['id']==item['id']
            originals=obj['questions']+obj.get('diagnostics',[])
            assert ordered==[q['id'] for q in originals]
            for original,q in zip(originals,qs):
                assert_problem(original,q,lang,html)
        for i,q in enumerate(qs,1):
            assert q['chapter']==item['chapter'] and q['lessonId']==item['id'] and q['number']==i
            assert q['level'] in ('foundation','standard','extension')
            for x in [q['stem'],q['answer'],*q['steps'],*q['hints']]:
                check_pair(x)
            if q['role']=='diagnostic':
                count['diagnostics']+=1
            for k in ('image','answerImage'):
                count[k]+=int(k in q)
            count['tabular']+=int('  |  ' in q['stem']['en'])
        count['questions']+=len(qs)
        count['slides']+=len(lesson['slides'])
        assert Counter(x['questionId'] for x in lesson['slides'] if 'questionId' in x)==Counter(ordered)
        assert any(x.get('interactive',{}).get('type')=='quiz' for x in lesson['slides'])
        assert any('Exit check' in x['title']['en'] for x in lesson['slides'])
        if not JUNIOR:
            assert any(x['title']['en']=='Two approaches' and len(x['steps'])==2 for x in lesson['slides'])
        for x in lesson['slides']:
            check_pair(x['title'])
            check_pair(x['notes'])
            check_pair(x['body'],allow_empty='questionId' in x)
            for v in x['steps']:
                check_pair(v)
            if 'interactive' in x:
                kind=x['interactive']['type']
                count[kind]+=1
                obj=x['interactive']
                if kind=='quiz':
                    assert len(obj['feedback'])==len(obj['choices'])==2 and obj['correct'] in (0,1)
                    for v in obj['choices']+obj['feedback']:
                        check_pair(v)
    assert len(qids)==expected[1]
    if JUNIOR:
        assert count['pack']==53 and count['image']+count['tabular']==260 and chapters['g7-9']==32
    else:
        assert count['lesson']==105 and count['skill']==24 and chapters['c1-2']==99 and count['diagnostics']==48
    print(json.dumps(dict(sorted(count.items())),ensure_ascii=False))


if __name__=='__main__':
    main()
