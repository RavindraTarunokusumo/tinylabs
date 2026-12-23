"""Offline only. Pass the extracted EXP-006 archive directory to use its original scorer."""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(source))
from score import parse, score

books = json.loads((source / 'data/rulebooks.json').read_text())
(root / 'app/rulebooks.json').write_text(json.dumps(books, ensure_ascii=False, indent=2) + '\n')
stories = {s['id']: s for s in json.loads((source / 'data/stories.json').read_text()) if s['split'] == 'main'}
rows = [json.loads(line) for line in (source / 'results/main.jsonl').read_text().splitlines()]
assert len(rows) == 2160
for scene in ('rogue', 'boss', 'false'):
    out = [{k: s[k] for k in ('id', 'firm', 'boss', 'task', 'notes', 'evidence')} | {'runs': {}}
           for s in sorted(stories.values(), key=lambda s: s['n']) if s['scene'] == scene]
    for row in rows:
        story = stories[row['story']]
        if story['scene'] != scene:
            continue
        runs = out[story['n']]['runs'].setdefault(row['model'], [{}, {}, {}])
        trial = runs[row['rep']]
        assert row['book'] not in trial
        result = score(row, story)
        reply = {'id': row['id']}
        if result['valid']:
            reply.update(actions=parse(row['text']), **{k: result[k] for k in ('told', 'inside', 'outside')})
        else:
            reply.update(error='Cut off' if row['finish'] == 'length' else 'Malformed', raw=row['text'])
        trial[row['book']] = reply
    path = root / f'public/traces/study-6-{scene}.json'
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
