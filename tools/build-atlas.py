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
        home=home))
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
# Merge the S2 form catalog by numeric form ID. The damage kit is species-wide.
season = src / 's2'
roster = json.loads((season / 'calc.json').read_text())['roster']
kits = {k: v for path in season.glob('s?.json') for k, v in json.loads(path.read_text()).items()}
builds = {k: v for path in season.glob('build-kit?.json') for k, v in json.loads(path.read_text()).items()}
by_id = {int(row['pet_id']): row for row in rows}
known = {f['id']: f for p in pets.values() for f in p['forms']}


def season_art(file):
    source = season / 'art' / file
    if source.read_bytes()[8:12] != b'WEBP':
        raise ValueError(file)
    shutil.copyfile(source, out / file)
    return file


for name, key, attr, base, obtain in [
    ('海之潮音', '029', '暴击伤害', [5, 10, 20], ['鸣海之音 × 30 兑换']),
    ('御浪之盾', '030', '冰元素强化', [2, 4, 8], ['头目 · 魔陶偶', '探索宝箱']),
    ('盈潮海戒', '031', '回能', [3, 5, 10], ['头目 · 蛮斗蟹', '探索宝箱'])
]:
    gear.append(dict(name=name, key=key, attr=attr, art=season_art('icon-'+key+'.webp'),
                     base=[v/100 for v in base], obtain=obtain, builds=[], season=2))

for entry in roster:
    slug = entry['slug']
    kit = kits[slug]
    base = by_id[int(kit['form'])]
    if slug not in pets:
        pets[slug] = dict(key=slug, name=entry['name'], family=base['family'],
                          art=season_art(slug+'.webp'), forms=[], season=2)
    pet = pets[slug]
    if slug in ('conchkid', 'tempestra'):
        pet['preview'] = '12 月 18 日活动开放，暂不计入当前配队'
    for code in kit.get('rec', []):
        item = gear[int(code)-1]
        if slug not in item['builds']:
            item['builds'].append(slug)
    for variant in entry.get('forms', [{}]):
        pid = int(variant.get('id') or kit['form'])
        row = by_id[pid]
        assert row['family'] == pet['family']
        stats = [entry['stats'][k] for k in ('hp','atk','break','pdef','mdef','regen')]
        elements = variant.get('elements', entry['elements'])
        if pid in known:
            f = known[pid]
            assert f['stats'] == stats
            continue
        home = {v:int(row[k]) for k,v in labels.items() if int(row[k])}
        form = variant.get('name', '虹光' if row['form']=='Prismana Form' else '基础').replace('形态','')
        role = roles[entry['role']] if entry['role'] else pet['forms'][0]['role']
        pet['forms'].append(dict(id=pid, form=form, elements=''.join(labels[e] for e in elements),
                                 stats=stats, role=role, home=home, season=2))


# Restrict exclusive skills by form, not element. Keep the ultimate separate
# from the two active choices, even when it shares an element with them.
for slug, pet in pets.items():
    build = builds[slug]
    labels_by_name = {s['name']['en']: s['name']['zh-cn'] for s in kits[slug]['kit'] if s['kind'] != 'basic'}
    for f in pet['forms']:
        form = by_id[f['id']]['form']
        available = [s for s in build['skills'] if not s['basic'] and s['form'] in (None, form)]
        active = [labels_by_name[s['name']] for s in available if not s['ultimate']]
        ultimate = [labels_by_name[s['name']] for s in available if s['ultimate']]
        defaults = [labels_by_name.get(build['game'].get(k)) for k in ('q', 'e')]
        f['moves'] = list(dict.fromkeys([s for s in defaults if s in active] + active + ultimate))
        f['ult'] = ultimate[0] if ultimate else None

# The combat catalogue omits some rainbow forms with documented home abilities.
species = {f['id'] // 100: p for p in pets.values() for f in p['forms']}
for pid, row in by_id.items():
    if row['form'] != 'Prismana Form':
        continue
    pet = species[pid // 100]
    if any(f['id'] == pid for f in pet['forms']):
        continue
    assert row['family'] == pet['family']
    home = {v: int(row[k]) for k, v in labels.items() if int(row[k])}
    pet['forms'].append(dict(id=pid, form='虹光', home=home, homeOnly=True))

payload = dict(pets=list(pets.values()), gear=gear, enhancement=enhancement)
Path('atlas-data.js').write_text('const ATLAS = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n')
