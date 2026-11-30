#!/usr/bin/env python3
"""Rebuild the PDF catalog automatically from books/ (including subfolders)."""
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
BOOKS = ROOT / 'books'
DEST = ROOT / 'catalog.json'


def clean_title(stem):
    name = re.sub(r'[_\-]+', ' ', stem)
    name = re.sub(r'\s+', ' ', name).strip()
    return name or 'Untitled Book'


def build():
    entries = []
    for path in sorted(BOOKS.rglob('*')):
        if not path.is_file() or path.suffix.lower() != '.pdf':
            continue
        relative = path.relative_to(ROOT)
        folders = path.relative_to(BOOKS).parts[:-1]
        category = clean_title(folders[0]).title() if folders else 'General'
        stat = path.stat()
        # Category is the first subfolder, e.g. books/Science/space.pdf -> Science.
        entries.append({
            'id': hashlib.sha256(relative.as_posix().encode('utf-8')).hexdigest()[:16],
            'title': clean_title(path.stem),
            'category': category,
            'author': 'PDF document',
            'filename': path.name,
            'url': '/'.join(quote(p) for p in relative.parts),
            'sizeText': f'{stat.st_size / 1024 / 1024:.1f} MB' if stat.st_size >= 1024 * 1024 else f'{max(1, round(stat.st_size / 1024))} KB',
            'date': datetime.fromtimestamp(stat.st_mtime, timezone.utc).isoformat(),
        })
    # File modification times from Git checkout can change across deployments.
    # Newest-first will reflect checkout timestamps; names/categories remain stable.
    DEST.write_text(json.dumps({'books': entries}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Generated catalog.json with {len(entries)} PDF books.')


if __name__ == '__main__':
    build()
