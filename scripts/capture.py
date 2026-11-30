"""Stage and validate the complete set of source files before replacing a capture."""
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import shutil
import tempfile
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


@contextmanager
def capture(config):
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        work = Path(tmp)
        stage = work / 'output'
        stage.mkdir()
        sources = {}
        for provider in config['sources']:
            for filename, url in provider['files'].items():
                cache = os.environ.get('COOLCODE_SOURCE_CACHE')
                if cache:
                    sources[filename] = (Path(cache) / filename).resolve(strict=True)
                else:
                    path = work / filename
                    req = Request(url, headers={'User-Agent': 'CoolCode public-data tools (+https://coolcode.ca/)'})
                    with urlopen(req, timeout=180) as response, path.open('wb') as dest:
                        shutil.copyfileobj(response, dest)
                    sources[filename] = path
        checked = datetime.now(timezone.utc).isoformat(timespec='seconds')
        yield stage, sources, checked
        target = ROOT / 'web/data'
        previous = work / 'previous'
        if target.exists():
            target.rename(previous)
        try:
            stage.rename(target)
        except OSError:
            if previous.exists():
                previous.rename(target)
            raise
