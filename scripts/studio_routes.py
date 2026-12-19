"""Install or refresh presenter links in the editable public tree. No framework or network."""
from pathlib import Path
from html import escape
from urllib.parse import quote
import json
import re

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
SITE = (ROOT / 'site.txt').read_text().strip()
assert SITE in ('junior-math', 'senior-math')
CATALOG = json.loads((PUBLIC / 'teacher/catalog.json').read_text('utf8'))
menus = ['teaching/classroom-packs/'] if SITE == 'junior-math' else [
    'teaching/senior-math/' + slug for slug in ('', 'lessons/', 'skills/', 'teacher/', 'classroom/')]
for zh in (False, True):
    prefix = 'zh/' if zh else ''
    lang = 'zh-Hant' if zh else 'en'
    title = '教師備課室' if zh else 'Teaching studio'
    desc = '編輯互動簡報、下載離線課堂及製作工作紙。' if zh else 'Edit presentations, teach offline and create worksheets.'
    root = PUBLIC / prefix
    (root / 'teacher').mkdir(exist_ok=True)
    shell = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="/{SITE}/teacher/">
<title>{title} · Learning Maths</title>
<meta name="description" content="{desc}">
<link rel="icon" href="../favicon.svg">
<link rel="stylesheet" href="../math-shared/formulas/authored-math.css">
<link rel="stylesheet" href="studio.css">
<link rel="stylesheet" href="math-lab.css">
</head>
<body data-site="{SITE}">
<main id="studio"><h1>{title}</h1><p>{desc}</p></main>
<div role="status" id="notice"></div><dialog id="modal"></dialog>
<script src="../math-shared/formulas/authored-math.js"></script>
<script src="math-lab.js"></script>
<script src="library.js"></script>
<script src="studio.js"></script>
</body></html>
'''
    # Absolute asset paths keep build-time link validators and both language routes aligned.
    shell = shell.replace('href="../', f'href="/{SITE}/').replace('src="../', f'src="/{SITE}/')
    for name in ('studio.css', 'math-lab.css', 'library.js', 'math-lab.js', 'studio.js'):
        shell = shell.replace(f'="{name}"', f'="/{SITE}/teacher/{name}"')
    (root / 'teacher/index.html').write_text(shell, encoding='utf8', newline='\n')
    paths = {d['path']: d['id'] for d in CATALOG}
    paths.update({m: '' for m in ['', *menus] if (root / m / 'index.html').exists()})
    for route, lesson in paths.items():
        file = root / route / 'index.html'
        text = file.read_bytes().decode('utf8')
        base = f'/{SITE}/{prefix}teacher/'
        target = base + ('?lesson=' + quote(lesson, safe='') if lesson else '')
        label = ('編輯本課簡報' if zh else 'Edit lesson') if lesson else title
        live = '直接授課' if zh else 'Present'
        style = 'display:inline-flex;align-items:center;gap:8px;padding:8px 14px;font:600 15px/1.45 system-ui,sans-serif;border-radius:6px;text-decoration:none;'
        box = '<div data-learning-studio style="display:flex;flex-wrap:wrap;gap:9px;margin:14px 0">'
        box += f'<a href="{escape(target)}" style="{style}background:#096955;color:white">▤ {label}</a>'
        if lesson:
            box += f'<a href="{escape(target)}&amp;play=1" style="{style}background:#deefe7;color:#06493d">▷ {live}</a>'
        box += '</div>'
        if 'data-learning-studio' in text:
            new = re.sub(r'<div data-learning-studio [^>]*>.*?</div>', lambda _: box, text, count=1)
        else:
            assert '</h1>' in text, file
            new = text.replace('</h1>', '</h1>'+box, 1)
        assert new.count('data-learning-studio') == 1
        if new != text:
            file.write_bytes(new.encode('utf8'))
    print(SITE, lang, 'linked', len(paths), 'pages including', len(CATALOG), 'lessons')
