"""Run before pushing: python3 check.py"""
import json, pathlib, re

for path in pathlib.Path('data').glob('*.json'):
    json.loads(path.read_text(encoding='utf-8'))
for log in json.loads(pathlib.Path('data/class-logs.json').read_text(encoding='utf-8')):
    # The repo is public, so an unconsented entry must not be committed at all.
    assert log['consentChecked'] is True, f"{log['id']}: 沒有同意就不能放進 repo"
    image = log['imageUrl']
    assert not image or (re.fullmatch(r'images/[\w\-./]+', image) and pathlib.Path(image).is_file()), f"{log['id']}: 圖片路徑不對"
    assert not image or log['imageAlt'], f"{log['id']}: 缺圖片替代文字"
print('OK')
