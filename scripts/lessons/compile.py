"""Compile the bilingual lesson catalog from the local, independently editable site.

Run with Python 3.10+ from any directory. HTML is read-only. No network or packages.
The current site supplies curriculum.py for its own sequence and teacher content.
"""
from pathlib import Path
import argparse
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'public'
OUTPUT = PUBLIC / 'teacher'
LANGUAGES = ('zh','en')


def pair(zh, en):
    return dict(zh=zh, en=en)


def normalize(s):
    return re.sub(r'\\\((.*?)\\\)', r'$\1$', s.strip())


def bilingual(x):
    if isinstance(x, str):
        return pair(normalize(x), normalize(x))
    assert isinstance(x, dict) and 'en' in x and ('zh' in x or 'zh-Hant' in x), x
    return pair(normalize(x.get('zh', x.get('zh-Hant'))), normalize(x['en']))


def lines(*fields, sep='\n'):
    return {lang: sep.join(bilingual(x)[lang] for x in fields if x) for lang in LANGUAGES}


def formula(tex):
    if not tex:
        return ''
    # The inline math parser requires braces around signed and compound powers.
    tex = tex.replace('^(k+1)', '^{k+1}').replace('^+', '^{+}').replace('^-', '^{-}')
    return '$'+tex+'$'


def compact(s):
    return re.sub(r'[\s$]', '', unicodedata.normalize('NFKC', s)).replace('−','-')


def value(x):
    if isinstance(x,str):
        return bilingual(x)
    text = bilingual(x.get('body',x))
    if x.get('math'):
        if text['en'] in ('Calculate or simplify this relation.', 'Establish and simplify this mathematical relation.'):
            return bilingual(formula(x['math']))
        return lines(text,formula(x['math']))
    return text


def stem(q):
    prompt = bilingual(q['prompt'])
    expr = q.get('expression','')
    if expr:
        for lang, s in prompt.items():
            if compact(expr) not in compact(s):
                prompt[lang] += '\n' + formula(expr)
    choices = []
    for opt in q.get('choices',[]):
        text = None if opt['label']['en'] == 'Option '+opt['id'] and opt.get('expression') else opt['label']
        choices.append(lines(opt['id']+'.',text,formula(opt.get('expression')),sep=' '))
    for i, label in enumerate(q.get('options',[])):
        choices.append(lines(chr(65+i)+'.',label,sep=' '))
    return lines(prompt,*choices,*q.get('scaffold',[]))


def slide(title, body, *steps, notes='', interaction=None):
    out = dict(title=bilingual(title), body=bilingual(body), steps=[value(x) for x in steps if x], notes=bilingual(notes))
    if interaction:
        out['interactive'] = {'type':interaction} if isinstance(interaction,str) else interaction
    return out


def exercise(question, label, notes=None):
    out = slide(lines(label,str(question['number']),sep=' · '), '', notes=notes or question['hints'][0])
    out['questionId'] = question['id']
    return out


def question(item, q, number, role, level):
    answer = bilingual(q.get('result') or q['answer'])
    if 'correctChoice' in q:
        answer = lines(chr(65+q['correctChoice'])+'.',answer,sep=' ')
    if q.get('resultMath'):
        answer = lines(answer,formula(q['resultMath']))
    hints = list(map(value,q['hints']))
    steps = list(map(value,q['steps']))
    if q.get('explanation') and bilingual(q['explanation']) not in steps:
        steps.append(bilingual(q['explanation']))
    result = dict(id=q['id'], number=number, lessonId=item['id'], chapter=item['chapter'],
                  level=level, role=role, stem=stem(q), answer=answer, steps=steps, hints=hints)
    if 'rubric' in q:
        result['rubric'] = list(map(value, q['rubric']))
    return result


def records(path, tag):
    for p in sorted((PUBLIC/'zh'/path).glob('*/index.html')):
        text = p.read_text(encoding='utf8')
        data = re.search(r'<script type="application/json" '+tag+r'>(.*?)</script>', text, re.S)
        if not data:
            continue
        relative = p.parent.relative_to(PUBLIC/'zh')
        en = (PUBLIC/relative/'index.html').read_text(encoding='utf8')
        x = json.loads(data.group(1))
        record = x['pack'] if 'pack' in x else x[0]
        yield record, relative.as_posix()+'/', text, en


def dump(path, data, check):
    if check:
        if json.loads(path.read_text(encoding='utf8')) != data:
            raise ValueError(f'Stale lesson content: {path}')
        return
    path.write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify the generated data without writing to public/.')
    args=parser.parse_args()
    import curriculum
    lessons = list(curriculum.lessons())
    catalog = []
    all_ids = set()
    for lesson in lessons:
        qids = {q['id'] for q in lesson['questions']}
        assert len(qids)==lesson['count'] and all_ids.isdisjoint(qids)
        all_ids.update(qids)
        shown = {s['questionId'] for s in lesson['slides'] if 'questionId' in s}
        assert qids==shown, (lesson['id'], qids ^ shown)
        catalog.append({key:val for key,val in lesson.items() if key not in ('questions','slides')})
    assert (len(catalog),len(all_ids)) == curriculum.TOTALS
    target = OUTPUT/'lessons'
    if not args.check:
        target.mkdir(parents=True,exist_ok=True)
    for lesson in lessons:
        dump(target/(lesson['id']+'.json'),lesson,args.check)
    dump(OUTPUT/'catalog.json',catalog,args.check)
    print(ROOT.name, len(lessons),'lessons,',len(all_ids),'questions,',sum(len(x['slides']) for x in lessons),'slides')


if __name__ == '__main__':
    main()
