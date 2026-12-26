"""Assemble the F1-75 site, photo plates and reproducible studio project."""
import argparse
import json
import os
import posixpath
import re
from contextlib import ExitStack
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / 'preview/studio'
CREDITS = '照片来源.md'
REGISTER = 'compare/实拍资料与标定.md'
IMAGES = {'.jpg', '.jpeg', '.png', '.webp'}
MEDIA = IMAGES | {'.mp4', '.webm', '.mov'}
SKIP = {'close.jpg', 'mobile-close.jpg', 'mobile-home.jpg', 'key-Escape.jpg'}
GALLERY = {'photo': 'p{}.jpg', 'studio': 's{}.jpg', 'thumb': 't{}.jpg', 'geometry': 'o{}.svg'}


def photo_index():
    data = json.loads((ROOT / 'src/photos.json').read_text(encoding='utf-8'))
    photos = data['photos']
    if [f['seq'] for f in photos] != [f'{i:02d}' for i in range(1, 13)]:
        raise ValueError('Expected the 12 French GP views in presentation order')
    if len({f['id'] for f in photos}) != 12 or len({f['code'] for f in photos}) != 12:
        raise ValueError('Repeated photo ID or source code')
    if data['license'] != 'https://creativecommons.org/licenses/by/2.0/' or not data['author']:
        raise ValueError('Check photo attribution and licence')
    for f in photos:
        # Keep the exact encoded URLs, including any Commons crop suffix.
        if (not isinstance(f['id'], int) or not f['code'].isdigit()
                or not f['source'].startswith('https://commons.wikimedia.org/wiki/File:')
                or not f['file'].startswith('https://upload.wikimedia.org/wikipedia/commons/')
                or f['code'] not in f['file']
                or f['source'].split('File:')[-1] != f['file'].split('/')[-1]):
            raise ValueError(f"Check photo {f['seq']} in src/photos.json")
    return data


def credits(data):
    lines = [
        '# Ferrari F1-75 · 2022 年法国大奖赛',
        '',
        '[四组对照](comparison.jpg)　·　[75 周年标志](fin-check.png)　·　[侧箱与发动机罩](side-check.png)',
        '',
        f"实拍 © {data['author']}，由 Wikimedia Commons 提供，采用 "
        f"[CC BY 2.0]({data['license']}) 许可。照片经裁切、等比缩放与 JPEG 编码，"
        '与影棚模型并排或上下排版，并添加图注。',
        '',
        '四组对照选用 01、02、04、10。75 周年标志取自 06，侧箱与发动机罩取自 02、05。',
        '',
        '| 机位与对照图 | 观察重点 | 原作信息 | 原始图片 |',
        '|---|---|---|---|',
    ]
    for f in data['photos']:
        seq = f['seq']
        size = ' × '.join(map(str, f['original']))
        lines.append(f"| [{seq} {f['name']}](pairs/{seq}.jpg) | {f['title']} | "
                     f"[{f['code']}]({f['source']}) | [PNG · {size}]({f['file']}) |")
    return ('\n'.join(lines) + '\n').encode('utf-8')


def files(*names):
    return {name: ROOT / name for name in names}


def manifests(data):
    site = files('index.html', 'compare/index.html', REGISTER, 'THREE-LICENSE.txt')
    plates = {name: STUDIO / name for name in ('comparison.jpg', 'fin-check.png', 'side-check.png')}
    for f in data['photos']:
        for folder, template in GALLERY.items():
            name = f"compare/{folder}/" + template.format(f['id'])
            site[name] = ROOT / name
        pair = f"pairs/{f['seq']}.jpg"
        plates[pair] = STUDIO / pair
    plates[CREDITS] = credits(data)

    project = site | files('Ferrari-F1-75.glb', 'README.md', '尺寸核对.md',
                           'package.json', 'package-lock.json')
    # Only these source directories are shipped. No tree walks through local
    # builds, historical render folders, Python caches or installed packages.
    for folder, extensions in [('src', {'.bin', '.js', '.css', '.html', '.json'}),
                               ('tools', {'.py', '.cjs', '.mjs', '.js'}),
                               ('tools/wind', {'.mjs', '.js', '.json'})]:
        for path in sorted((ROOT / folder).iterdir()):
            if path.suffix.lower() in extensions and path.is_file() and not path.name.startswith('.'):
                project[path.relative_to(ROOT).as_posix()] = path
    for name in ('src/wind-flow.bin', 'tools/wind/build.mjs', 'tools/package.py', 'src/steering.js'):
        if name not in project:
            raise ValueError(f'Missing source {name}')
    for path in sorted(STUDIO.iterdir()):
        if path.suffix.lower() in MEDIA and path.name not in SKIP and not path.name.startswith('.'):
            project[path.relative_to(ROOT).as_posix()] = path
    project.update({'preview/studio/' + name: src for name, src in plates.items()})
    return {
        'F1-75-影棚版.zip': site,
        'F1-75-法国站对照图.zip': plates,
        'F1-75-France-2022.zip': project,
    }


def check_links(archive, name, data):
    text = archive.read(name).decode('utf-8')
    for value in [data['author'], data['license'], *(f['source'] for f in data['photos'])]:
        if value not in text:
            raise ValueError(f'Outdated credits in {name}: {value}')
    for target in re.findall(r'\]\(([^)]+)\)', text):
        url = urlsplit(target)
        if not url.scheme and url.path:
            rel = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(url.path)))
            if rel not in archive.namelist():
                raise ValueError(f'Broken link in {name}: {target}')


def write_archive(path, entries, data):
    sizes = {}
    with ZipFile(path, 'w', compression=ZIP_DEFLATED, compresslevel=6) as z:
        for name, source in entries.items():
            if isinstance(source, bytes):
                z.writestr(name, source)
                sizes[name] = len(source)
                continue
            if not source.is_file() or source.is_symlink() or source.resolve() != source:
                raise ValueError(f'Invalid source {source}')
            sizes[name] = source.stat().st_size
            if not sizes[name]:
                raise ValueError(f'Empty file {source}')
            method = ZIP_STORED if source.suffix.lower() in MEDIA else ZIP_DEFLATED
            z.write(source, name, compress_type=method)
    with ZipFile(path) as z:
        if z.namelist() != list(entries) or any(i.file_size != sizes[i.filename] for i in z.infolist()):
            raise ValueError(f'Unexpected manifest in {path.name}')
        bad = z.testzip()
        if bad is not None:
            raise ValueError(f'CRC failure in {path.name}: {bad}')
        for name in (REGISTER, CREDITS, 'preview/studio/' + CREDITS):
            if name in entries:
                check_links(z, name, data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--test', action='store_true', help='write only to work/qa-packs')
    args = parser.parse_args()
    destination = ROOT / 'work/qa-packs' if args.test else ROOT
    destination.mkdir(parents=True, exist_ok=True)
    data = photo_index()
    packages = manifests(data)
    # Stage on the destination volume and verify the entire set before any
    # existing deliverable is replaced. Each rename publishes a complete zip.
    with ExitStack() as cleanup:
        staged = {}
        for name, entries in packages.items():
            with NamedTemporaryFile(dir=destination, prefix='.zip-', suffix='.part', delete=False) as tmp:
                path = Path(tmp.name)
            cleanup.callback(path.unlink, missing_ok=True)
            write_archive(path, entries, data)
            staged[name] = path
        for name, entries in packages.items():
            target = destination / name
            os.replace(staged[name], target)
            print(f'{target.relative_to(ROOT)}  {len(entries)} files  '
                  f'{target.stat().st_size / 2**20:.2f} MiB  CRC OK')


if __name__ == '__main__':
    main()
