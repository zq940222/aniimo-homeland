"""Build the offline atlas from locally supplied catalog exports and artwork."""
import csv
import html
import json
import re
import shutil
import sys
from pathlib import Path

src = Path(sys.argv[1])
out = Path('assets/atlas')
out.mkdir(exist_ok=True)
roles = dict(DPS="输出", SUPPORT="辅助", HEAL="治疗", BREAK="击破", REGEN="回能")
labels = dict(Fire="火", Grass="草", Water="水", Earth="土", Ice="冰", Wind="风",
              Dark="暗", Lightning="电", Light="光", Hauling="搬运", Artisanship="手工",
              Leisure="玩耍", Perfumery="制香")
rows = list(csv.DictReader((src / 'aniimo_homeland.csv').open()))
pets = {}
gear = []


def art(card):
    filename = re.search(r'src="/art/[^/]+/([^"]+\.webp)"', card)[1]
    source = src / 'art' / filename
    if source.read_bytes()[8:12] != b'WEBP':
        raise ValueError(filename)
    shutil.copyfile(source, out / filename)
    return filename


def field(card, tag):
    return re.search(f'<{tag}>([^<]+)</', card)[1]


for card in re.findall('<a class="entity-card".*?</a>', (src / 'dex.html').read_text(), re.S):
    d = dict(re.findall(r'data-([a-z-]+)="([^"]*)"', card))
    slug, variant = d['dex-key'].split(':')
    base = 'hexxin' if slug == 'witchin' else slug
    row = next(r for r in rows if r['name'].lower() == base and r['form'] == d['display-form'])
    pid = int(variant or row['pet_id'])
    assert row['pet_id'] == str(pid), (slug, variant, row)
    if slug not in pets:
        pets[slug] = dict(key=slug, name=field(card,'h2'), family=row['family'], art=art(card), forms=[])
    home = {labels[k]: int(v) for k,v in (p.split(':') for p in d['home'].split('|'))}
    pets[slug]['forms'].append(dict(
        id=pid, form=field(card,'p class="small muted"').replace("形态",""),
        elements=''.join(labels[s] for s in d['elements'].split()), role=roles[d['role']],
        stats=[int(d[k]) for k in ('hp','atk','break','pdef','mdef','regen')],
        moves=re.findall('title="([^"]+)"',card), home=home))
for card in re.findall('<a class="item-card".*?</a>', (src / 'held-items.html').read_text(), re.S):
    key = re.search('href="/zh/held-items/([^/]+)',card)[1]
    page = (src / 'held' / (key + '.html')).read_text().split('<main')[-1].split('</main>')[0]
    info = json.loads(html.unescape(re.search('data-equipment="([^"]+)', page)[1]))
    growth = dict(bonus=info['bonus'], exp=info['exp'], caps=[t['max'] for t in info['tiers']])
    if gear:
        assert growth == enhancement
    enhancement = growth
    obtain = []
    for row in re.findall('<div class="obtain-row".*?</div>', page):
        if '首领奖励' in row:
            obtain.append('首领 · ' + re.search('>([^<>]+)</a>', row)[1])
        elif '商店' in row:
            obtain.append('Pawprint Shop · ' + re.search('>([^<>]+)</p>', row)[1])
        elif '道具包奖励' in row:
            obtain.append(re.search('>([^<>]+)</h3>', row)[1])
        elif '宝箱奖励' in row:
            obtain.append('探索宝箱')
        else:
            raise ValueError(row)
    builds = list(dict.fromkeys(re.findall('href="/zh/aniimo/([^/]+)/#build"',page)))
    assert set(builds) <= pets.keys()
    gear.append(dict(name=field(card,'h2'), key=key, attr=field(card,'span class="eyebrow"'),
                     art=art(card), obtain=obtain, builds=builds, base=[t['v'] for t in info['tiers']]))
payload = dict(pets=list(pets.values()), gear=gear, enhancement=enhancement)
Path('atlas-data.js').write_text('const ATLAS = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n')
