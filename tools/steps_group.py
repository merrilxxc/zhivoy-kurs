# Ужимает кадры шага до ≤4 карточек: подписи склеиваются, картинка и рамки — последнего кадра группы. Лишние файлы удаляет.
# Запуск: node tools/steps_capture.js <html> <id> <g|x> <уроки|all> <out>; затем python3 tools/steps_group.py <out> <id>; out/<id>.js + out/<id>/ → course/steps/
import json, os, re, sys
OUT, CID = sys.argv[1], sys.argv[2]
LEAD = re.compile(r'Enter|Формула готова|Формула готова|Натискаємо|Тиснемо', re.I)
d = json.load(open(f'{OUT}/{CID}.json')); keep = set()
for mode, steps in d.items():
    for key, cards in steps.items():
        groups, pend = [], []
        for j, c in enumerate(cards):
            if j < len(cards) - 1 and c.get('c') and LEAD.search(c['c']): pend.append(c); continue
            groups.append(pend + [c]); pend = []
        if pend: groups[-1] += pend
        if len(groups) > 5:
            body, last = groups[:-1], groups[-1]; n = len(body); cuts = [round(j * n / 4) for j in range(5)]
            groups = [sum(body[cuts[j]:cuts[j + 1]], []) for j in range(4)] + [last]
        res = []
        for g in groups:
            if not g: continue
            m = dict(g[-1]); m['c'] = list(dict.fromkeys(x['c'] for x in g if x.get('c'))); res.append(m)
        steps[key] = res; keep |= {mode + '/' + c['f'] for c in res}
    for f in os.listdir(f'{OUT}/{CID}/{mode}'):
        if mode + '/' + f not in keep: os.remove(f'{OUT}/{CID}/{mode}/{f}')
json.dump(d, open(f'{OUT}/{CID}.json', 'w'), ensure_ascii=False)
open(f'{OUT}/{CID}.js', 'w').write(f'window.__STEPS_{CID}=' + json.dumps(d, ensure_ascii=False) + ';')
print(sum(len(v) for s in d.values() for v in s.values()), 'карточек')
