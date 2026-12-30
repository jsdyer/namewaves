"""Shared offline page rendering for this CoolCode project."""
from html import escape
import hashlib
import json
from pathlib import Path
import re
import shutil
import string
import unicodedata
from rankings import ranking_pages
from iceland import canadian_index
from race import race_data
from century import century_index
from capture import write_json
from xml.etree import ElementTree as ET
from search_metadata import add_search_metadata

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')


def esc(value):
    return escape(str(value), quote=True)


def link(url, label):
    return f'<a href="{esc(url)}">{esc(label)}</a>'


def load(path):
    return json.loads(path.read_text())


def spelling_indexes(entries):
    """Keep the existing suggestion order and all accent aliases together (see model.mjs)."""
    groups = {key: [] for key in [*string.ascii_lowercase, 'other']}
    for name, bucket in entries:
        first = next((c for c in unicodedata.normalize('NFD', name.strip())
                      if not unicodedata.category(c).startswith('M')), '')
        key = first.upper()[:1].lower()
        groups[key if key in groups else 'other'].append([name, bucket])
    return groups


def sources(config):
    entries = []
    for provider in config['sources'] + config.get('rankings', []) + [config['iceland']]:
        extra = ' · ' + link(provider['also'], provider.get('alsoLabel', 'Second source file')) if 'also' in provider else ''
        downloads = ' · '.join(link(url, f'Download {name}') for name, url in provider.get('files', {}).items())
        entries.append(f'<li id="source-{esc(provider["id"])}">' + link(provider['url'], provider['source']) + extra + ' · ' +
                       link(provider['licenseUrl'], provider['license']) + (' · ' + downloads if downloads else '') + '<p>' + esc(provider['note']) + '</p></li>')
    return '<ul>' + ''.join(entries) + '</ul>'


def publish(make_pages):
    web = ROOT / 'web'
    dist = ROOT / 'dist'
    tool = load(ROOT / 'tool.json')
    config = load(web / 'config.json')
    index = load(web / 'data/index.json')
    if dist.is_symlink() or web.is_symlink() or any(p.is_symlink() for p in web.rglob('*')):
        raise ValueError('Unexpected output symlink')
    if dist.exists():
        shutil.rmtree(dist)
    shutil.copytree(web, dist)
    for key, entries in spelling_indexes(load(web / 'data/names.json')).items():
        write_json(dist / 'data/initials' / (key + '.json'), entries)
    edition = load(web / 'data/iceland.json')
    if edition['year'] != config['iceland']['year']:
        raise ValueError('Check Iceland birth year')
    cohort = canadian_index(web / 'data', edition['year'])
    write_json(dist / 'data/birth-cohort.json', cohort)
    # Render a small independent race packet so the first choice never waits
    # on the full national name index or a source request.
    races = race_data(config['iceland']['races'], cohort, edition)
    race_packet = json.dumps(dict(year=edition['year'], rounds=races), ensure_ascii=False,
                             separators=(',', ':')).replace('<', r'\u003c')
    century = century_index(web / 'data', index['coverage'])
    write_json(dist / 'data/century.json', century)
    # Keep imports and lookup data on the same release when a visitor returns.
    digest = hashlib.sha256()
    for filename in ('app.mjs','race.mjs','race.css','century.mjs','data/century.json','model.mjs','iceland.mjs','data/birth-cohort.json','data/iceland.json','style.css','config.json','rankings.json','data/index.json','data/names.json'):
        digest.update((dist/filename).read_bytes())
    version = digest.hexdigest()[:16]
    for script in ['app.mjs', 'iceland.mjs', 'century.mjs']:
        app = dist / script
        text = app.read_text()
        for module in ('model.mjs', 'iceland.mjs', 'century.mjs', 'race.mjs'):
            text = text.replace(f"'./{module}'", f"'./{module}?v={version}'")
        app.write_text(text)
    paths = set()
    related = ' · '.join(link(url, title) for title, url in config['related'])
    listed = []
    base = 'https://coolcode.ca' + tool['url']

    datasets = [{
        '@type': 'Dataset', '@id': base + '#source-' + source['id'],
        'name': source['source'], 'description': source['note'], 'url': source['url'],
        'creator': {'@type': 'Organization', 'name': source['creator']},
        'license': source['licenseUrl'],
        'distribution': [{'@type': 'DataDownload', 'contentUrl': url}
                         for url in source.get('files', {}).values()],
    } for source in config['sources'] + config.get('rankings', []) + [config['iceland']]]

    for dataset in datasets:
        if not dataset['distribution']:
            del dataset['distribution']

    def render(path, heading, description, body, application=False, record=None):
        if path in paths:
            raise ValueError('Duplicate canonical path')
        paths.add(path)
        target = dist / path
        target.mkdir(parents=True, exist_ok=True)
        depth = '../' * len(Path(path).parts) or './'
        title = heading if not application else config['searchTitle']
        page = (web / 'layout.html').read_text().replace('style.css"', f'style.css?v={version}"')
        if application:
            page = page.replace('</head>', f'<link rel="stylesheet" href="./race.css?v={version}"></head>')
        kind = 'lookup' if application else 'record' if record else 'directory'
        label = heading if application else 'Saved name histories'
        intro = 'When did a baby name peak?' if application else link('../#lookup', 'Look up another name →')
        if record:
            label, intro = record['label'], record['intro']
        values = {'asset':depth,'title':esc(title),'tool':esc(tool['title']),'heading':esc(label),
                  'kind':kind,'eyebrow':esc(record['metric']) if record else '',
                  'description':esc(description),'intro':intro,'id':esc(tool['id']),
                  'content':body,'related':related,'sources':sources(config),'source':esc(tool['source']),
                  'script':f'<script type="module" src="{depth}app.mjs?v={version}"></script>' if application else ''}
        for key, value in values.items():
            page = page.replace('{{' + key + '}}', value)
        if '{{' in page:
            raise ValueError('Unresolved template token')
        data = dict(tool, title=title, description=description, url=tool['url'] + path)
        (target / 'index.html').write_text(add_search_metadata(page, data, category='ReferenceApplication',
                                                             datasets=datasets if application else ()))

    for preset, summary, content in [*make_pages(config, index), *ranking_pages(config, esc, link)]:
        slug = preset['slug']
        if not SLUG.fullmatch(slug):
            raise ValueError('Invalid result slug')
        path = 'results/' + slug + '/'
        group = {'M': 'Male', 'F': 'Female'}[preset['sex']]
        intro = f'<strong>{esc(preset["answer"])}</strong><span>{group} · {esc(preset["period"])}</span>'
        body = (f'<nav class="record-links" aria-label="Name histories">{preset["action"]}'
                '<a href="../../#lookup">Look up a name</a><a href="../">Saved names</a></nav>'
                f'<p class="meta">{preset["publisher"]} · Checked {esc(preset["checked"])}</p>'
                f'<details><summary>What the numbers cover</summary><p>{esc(preset["note"])}</p></details>'
                f'<h2>{esc(preset["table"])}</h2>' + content)
        render(path, preset['title'], summary, body, record=dict(preset, intro=intro))
        listed.append(f'<article><h2>{link(base + path, preset["label"])}</h2>'
                      f'<p>{esc(preset["metric"])}</p>{intro}</article>')
    directory = '<div class="saved">' + ''.join(listed) + '</div>'
    render('results/', config['directoryTitle'], 'Selected results drawn from the published source records.', directory)
    form = (web / 'index.html').read_text()
    canada = next(s for s in config['sources'] if s['id'] == 'canada')
    form = (form.replace('{{races}}', race_packet)
            .replace('{{default_name}}', esc(config['default']['name']))
            .replace('{{ca_source}}', esc(canada['url']))
            .replace('{{ice_m}}', esc(config['iceland']['url']))
            .replace('{{ice_f}}', esc(config['iceland']['also']))
            .replace('{{ice_checked}}', esc(edition['checked'])))
    body = form.replace('{{saved}}', directory).replace('{{checked}}', esc(index['checked_at'][:10])).replace('{{count}}', f'{index["count"]:,}')
    checked = index.get('checked_by_source', {}).get('ontario', index['checked_at'])
    default = config['century']['default']
    teaser = 'How often does an Ontario name get the same count 100 years apart?'
    for name, sex, year, count in century['matches']:
        if (name, sex, year) == (default['name'].upper(), default['sex'], default['year']):
            group = 'female' if sex == 'F' else 'male'
            teaser = (f"In Ontario’s {group} series, {default['name']} had {count:,} registrations in {year} "
                      f"and {count:,} in {year + 100}. What about the year before?")
            break
    body = body.replace('{{century_teaser}}', esc(teaser)).replace('{{ontario_checked}}', esc(checked[:10]))
    render('', config['heading'], tool['description'], body, application=True)
    (dist / 'layout.html').unlink()
    xml = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for path in sorted(paths):
        ET.SubElement(ET.SubElement(xml, 'url'), 'loc').text = base + path
    ET.ElementTree(xml).write(dist / 'sitemap.xml', encoding='utf-8', xml_declaration=True)
    (dist / '.nojekyll').touch()
    print(f'{tool["title"]}: {index["count"]:,} observations and {len(listed)} saved results')
