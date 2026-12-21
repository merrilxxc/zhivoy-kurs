# Самопроверка карточек «По шагам»: рамка должна быть у того, о чём подпись.
# python3 tools/steps_check.py <out>/<id>.json  → список подозрительных карточек
import json, re, sys
d = json.load(open(sys.argv[1])); bad = []; total = 0
KEY = re.compile(r'(жм[её]м|нажм[её]м|натискаємо|тиснемо|клавиш\w*|клавіш\w*)\s+[A-Z]\d+', re.I)
REF = re.compile(r'(?<![A-Za-z])([A-Z]{1,2})(\d{1,3})(?::([A-Z]{1,2})(\d{1,3}))?(?!\w)')
def col(s): n = 0
for mode, steps in d.items():
    for key, cards in steps.items():
        for c in cards:
            total += 1; cap = c.get('c') if isinstance(c.get('c'), str) else ' '.join(c.get('c') or [])
            if not c.get('b'): bad.append((mode, key, c['f'], 'нет рамки', cap)); continue
            m = REF.search(KEY.sub('', cap or ''))
            if m and not m.group(3):  # одна ячейка в подписи
                r = m.group(1) + m.group(2); hit = r in (c.get('bc'), c.get('ad'))
                if not hit and not c.get('ok'): bad.append((mode, key, c['f'], f'подпись про {r}, рамка на {c.get("bc") or "—"}', cap))
print(f'карточек {total}, подозрительных {len(bad)}')
for b in bad: print(' | '.join(b))
