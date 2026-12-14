"""Generates docs/architecture/ERD.md (Mermaid) from apps/api/prisma/schema.prisma.

Run: python3 tools/erd.py
"""
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
schema = (root / 'apps/api/prisma/schema.prisma').read_text()
models = dict(re.findall(r'^model (\w+) \{(.*?)^\}', schema, re.S | re.M))
enums = set(re.findall(r'^enum (\w+)', schema, re.M))

lines = ['erDiagram']
rels = []
for name, body in models.items():
    cols = []
    for raw in body.splitlines():
        line = raw.strip()
        if not line or line.startswith('//') or line.startswith('@@'):
            continue
        parts = line.split()
        if len(parts) < 2:
            continue
        field, ftype = parts[0], parts[1]
        base = ftype.rstrip('?[]')
        if base in models:
            m = re.search(r'fields: \[(\w+)', line)
            if m:
                rels.append(f'    {base} ||--o{{ {name} : "{field}"')
            continue
        key = ' PK' if '@id' in line else (' UK' if '@unique' in line else '')
        if field.endswith('Id') and not key:
            key = ' FK'
        t = base if base not in enums else 'enum'
        cols.append(f'        {t.replace("[]", "")} {field}{key}')
    lines.append(f'    {name} {{')
    lines.extend(cols)
    lines.append('    }')
lines.extend(sorted(set(rels)))

out = root / 'docs/architecture/ERD.md'
out.write_text(
    '# Entity relationship diagram\n\n'
    'Generated from `apps/api/prisma/schema.prisma` by `python3 tools/erd.py`. Do not edit by hand.\n\n'
    f'{len(models)} tables. Conventions: UUID v7 keys, `createdAt` and `updatedAt` on every table, money as whole RWF integers, '
    'timestamps in UTC, deletion by anonymisation. Relationships drawn below are the ones enforced by foreign keys; '
    'other `...Id` columns (marked FK) are soft references kept so that modules do not share tables.\n\n'
    '```mermaid\n' + '\n'.join(lines) + '\n```\n'
)
print(f'{len(models)} models, {len(set(rels))} relations -> {out.relative_to(root)}')
