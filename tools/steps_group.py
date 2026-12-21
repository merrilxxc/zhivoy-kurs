# Ужимает кадры шага до ≤4 карточек: подписи склеиваются, картинка — последний кадр группы. Лишние файлы удаляет.
# Запуск: node tools/steps_capture.js <html> <id> <g|x> <уроки|all> <out>; затем python3 tools/steps_group.py <out> <id>; out/<id>.js + out/<id>/ → course/steps/
import json, os, sys
OUT, CID = sys.argv[1], sys.argv[2]
d = json.load(open(f'{OUT}/{CID}.json')); keep = set()
for mode, steps in d.items():
    for key, cards in steps.items():
        if len(cards) <= 4: groups = [[c] for c in cards]
        else:
            body, last = cards[:-1], cards[-1]; k = 3; n = len(body)
            cuts = [round(j * n / k) for j in range(k + 1)]
            groups = [body[cuts[j]:cuts[j + 1]] for j in range(k)] + [[last]]
        steps[key] = [{'f': g[-1]['f'], 'c': list(dict.fromkeys(x['c'] for x in g if x['c']))} for g in groups if g]
        keep |= {mode + '/' + c['f'] for c in steps[key]}
    for f in os.listdir(f'{OUT}/{CID}/{mode}'):
        if mode + '/' + f not in keep: os.remove(f'{OUT}/{CID}/{mode}/{f}')
json.dump(d, open(f'{OUT}/{CID}.json', 'w'), ensure_ascii=False)
print(sum(len(v) for s in d.values() for v in s.values()), 'карточек')
open(f'{OUT}/{CID}.js', 'w').write(f'window.__STEPS_{CID}=' + json.dumps(d, ensure_ascii=False) + ';')
