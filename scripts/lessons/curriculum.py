"""Junior pathway. Classroom questions keep their original number across all views."""
import re
from pathlib import Path
from compile import bilingual as b, exercise, lines, pair as t, question, records, slide
from figures import add, extract

TOTALS = (53, 848)
LABELS = {
    'worked':t('示範','Worked example'), 'guided':t('一起試','Guided attempt'),
    'prior':t('先備檢查','Warm-up'), 'exit':t('離堂題','Exit check'),
    'independent':t('獨立練習','Your turn'), 'supplement':t('補練','Follow-up'),
    'extension':t('延伸','Challenge')
}
LEVEL = {'prior':'foundation','worked':'foundation','guided':'foundation','extension':'extension',
         'independent':'standard','exit':'standard','supplement':'foundation'}
CHINESE = '一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十'.split()


def chapter(pack):
    source = pack['source']['chapter']
    text = b(source)['zh']
    digits = re.search(r'第(.+?)章',text)[1]
    return int(digits) if digits.isdigit() else CHINESE.index(digits)+1


def interactive(p):
    if p['id']=='g7-linear-inequalities':
        return [slide(t('端點要留嗎？','Keep the endpoint?'),
                      t('解 $-x\\le 4$。先判斷 0 和 −4 是否符合原式。','Solve $-x\\le 4$. Test 0 and −4 in the original statement.'),
                      t('0 和 −4 都可取。除以 −1 後，方向反轉。','Both work. Dividing by −1 reverses the inequality.'),
                      t('右向實心射線表示 $x\\ge -4$。','The closed ray to the right gives $x\\ge -4$.'),
                      notes=t('若寫 x ≤ −4，用 0 反證，再看第 4、13 題。若漏了等號，重試第 10、14 題。',
                              'For x ≤ −4 use 0 as a counterexample, then Q4 and Q13. For an open endpoint, try Q10 and Q14.'),
                      interaction='number')]
    if p['id']=='g8-perpendicular-bisector':
        return [slide(t('移動 P，甚麼不變？','Move P. What stays fixed?'),
                      t('P 在 AB 的垂直平分線上。改動 A 或 B，再比較 PA 和 PB。','Drag A or B. Keep P on the perpendicular bisector. Compare PA and PB.'),
                      t('若 P 不等於中點 M，則 AM = BM，PM 共用，夾角同為直角。','For P distinct from the midpoint M, AM = BM. PM is shared and both included angles are right angles.'),
                      t('由 SAS 得 PA = PB。若 P = M，直接用中點定義。','SAS gives PA = PB. At P = M use the midpoint definition directly.'),
                      notes=t('A、B 重合時不能唯一定出垂直平分線。反向推論用 SSS，須分開處理共線情況。',
                              'A and B must be distinct. For the converse, use SSS and treat the collinear case separately.'),
                      interaction='geometry')]
    return []


def read_inquiries():
    out = {}
    for line in Path(__file__).with_name('investigations.tsv').read_text(encoding='utf8').splitlines():
        if not line or line.startswith('#'):
            continue
        code, z1,e1,z2,e2,z3,e3,correct,z4,e4 = line.split('\t')
        assert code not in out
        out[code] = t(z1,e1),t(z2,e2),t(z3,e3),1-int(correct),t(z4,e4)
    return out


INQUIRIES=read_inquiries()


def model(code):
    if code in ('g8-triangles-angles','g8-triangles-sides','g8-congruence-sss-sas','g8-congruence-angle-hl'):
        return 'triangle',t('拖動一個頂點。記錄三邊和三角，再說明哪些條件能固定三角形的形狀和大小。','Move a vertex. Record the sides and angles. Which measurements determine both shape and size?'),t('三邊長能固定形狀和大小，三角的度數只能固定形狀。','Three lengths fix shape and size. Three angles determine only shape.')
    if code in ('g8-isosceles-equilateral','g8-symmetry-axis-construction','g8-symmetry-recognition'):
        return 'geometry',t('把 P 移到不同位置，連接 PA、PB，找出反射軸。','Move P, trace PA and PB, then identify the mirror line.'),t('垂直平分線交換 A、B 並固定 P。P 在中點時，三點不再形成三角形。','The perpendicular bisector swaps A and B and fixes P. At the midpoint the triangle degenerates.')
    if code=='g8-data-centres':
        return 'stats', t('只把最大值再提高，平均數和中位數如何改變？','Raise just the largest value. What changes in the mean and median?'),t('數值總和上升，排序後中間兩項不變。','The sum rises while the two middle entries stay fixed.')
    if code=='g8-linear-functions-properties':
        return 'linear',t('固定 b，改動 m，找所有直線的共同點。','Fix b and vary m. Which point lies on every line?'),t('代 x = 0，得共同點 (0,b)。','At x = 0 every line passes through (0,b).')
    if code=='g7-inequality-systems-applications':
        return dict(type='number',a=2,b=0,op='<=',c=25,xmin=0,xmax=16,x=12),t('用 x 表示方案 A 的使用次數。解預算限制後，檢查 12 和 13。','Use x for plan A. Test 12 and 13 against the budget.'),t('12 次需 24 元，13 次需 26 元。再加上最低 8 次的條件。','12 uses cost 24, while 13 cost 26. Apply the lower limit of 8 as well.')
    probes={
        'g7-rational-number-line':('abs(x)',-4,t('比較 4 和 −4 到零的距離。','Compare distances to zero at 4 and −4.'),t('距離相同，方向相反。','Equal distances, opposite directions.')),
        'g8-functions-representations':('x^2',1,t('有多個輸入能得到 1 嗎？','Can more than one input yield 1?'),t('1 和 −1 都可以，但每個輸入仍只配一個輸出。','Both 1 and −1 work. Each input still has one output.')),
        'g8-linear-functions-models':('2*x-(x+6)',6,t('把費用差 A − B 畫出來。哪邊對應 A 較便宜？','Plot the cost difference A − B. Where is A cheaper?'),t('橫軸下方表示費用差為負，對應 0 ≤ x < 6 的整數。','Below the axis the difference is negative, giving integers 0 ≤ x < 6.')),
        'g8-radicals-meaning':('sqrt(x^2)',-3,t('x 取負值時，圖像會走到橫軸下方嗎？','Does the graph dip below the axis for negative x?'),t('算術平方根永遠非負。','The principal square root is nonnegative.')),
        'g8-rational-expressions':('(x^2-9)/(x-3)',2,t('試 2、2.9 和 3。圖像的外觀足以判定所有可取值嗎？','Test 2, 2.9 and 3. Does the plot establish every permitted input?'),t('畫面可能看似連續，但原分母排除了 x = 3。','The line may appear continuous, but the original denominator rules out 3.')),
        'g8-factorisation':('(x-3)*(x+3)',3,t('找出橫軸上的兩個零點。','Locate both zeros on the horizontal axis.'),t('任一因式為零都使乘積為零，故 x = 3 或 −3。','Either zero factor makes the product zero, giving x = 3 or −3.')),
    }
    if code in probes:
        expr,x,body,step=probes[code]
        bounds = dict(xmin=0,xmax=10,ymin=-7,ymax=4) if code=='g8-linear-functions-models' else {}
        if code=='g8-rational-expressions':
            bounds=dict(marks=[dict(x='3',y='6',open=True,color=2,label='')])
        if code=='g8-factorisation':
            bounds=dict(ymin=-10,ymax=8)
        return dict(type='graph',expr=expr,x=x,probe=True,params=[],**bounds),body,step


def deck(p, bank):
    def qs(*roles):
        for q in bank:
            if q['role'] in roles:
                yield exercise(q,LABELS[q['role']])
    yield slide(p['title'],p['summary'],p['prerequisites'],notes=lines(p['sourceNavigation'],p['taskTeacher']))
    yield from qs('prior')
    prompt,result,claim,key,reason = INQUIRIES[p['id']]
    yield slide(t('預測與驗證','Predict and check'),prompt,result,notes=p['inquiry'])
    experiment=model(p['id'])
    if experiment:
        interaction,body,step=experiment
        yield slide(t('動手驗證','Explore'),body,step,interaction=interaction,notes=p['concept'])
    yield from qs('worked','guided')
    yield from interactive(p)
    yield from qs('independent')
    feedback=t('判斷正確。','Correct.'),t('再檢查條件。','Check the conditions again.')
    choices=[t('成立','True'),t('不成立','False')]
    # Keep the quiz feedback plain. Formula-bearing claims belong on the stage.
    follow=lines(choices[key],reason,sep=' · ')
    yield slide(t('這句話成立嗎？','Does the claim hold?'),claim,reason,notes=lines(follow,bank[10]['hints'][0]),
                interaction=dict(type='quiz',choices=choices,correct=key,
                                 feedback=[lines(feedback[int(i!=key)],reason,sep=' ') for i in (0,1)]))
    yield from qs('exit')
    yield from qs('supplement','extension')


def lessons():
    caps = records('teaching/classroom-packs', 'data-practice-configuration')
    for p,path,zh,en in sorted(caps,key=lambda x: (chapter(x[0]),x[0]['id'])):
        item = dict(id=p['id'], chapter=p['grade']+'-'+str(chapter(p)), kind='pack', title=b(p['title']),
                    path=path,count=len(p['questions']),summary=b(p['summary']))
        pictures = extract(zh),extract(en)
        bank=[]
        for i,q in enumerate(p['questions'],1):
            result = question(item,q,i,q['role'],LEVEL[q['role']])
            add(result,q,*pictures)
            bank.append(result)
        yield dict(item,questions=bank,slides=list(deck(p,bank)))
