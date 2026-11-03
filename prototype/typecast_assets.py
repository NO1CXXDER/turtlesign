"""Bundle verified, generated speech; never call the API during an app build."""
import base64
import hashlib
import json
import re


def attach_typecast_audio(root, pack):
    folder = root / 'assets/typecast'
    manifest_path = folder / 'manifest.json'
    if not manifest_path.exists():
        return 0
    manifest = json.loads(manifest_path.read_text())
    if manifest.get('schema') != 1 or not isinstance(manifest.get('clips'), dict):
        raise ValueError('Invalid Typecast audio manifest')
    count = 0
    for card in pack['cards']:
        clip = manifest['clips'].get(card['id'])
        if not clip:
            continue
        if clip.get('text') != card['korean']:
            raise ValueError(f"Regenerate changed Typecast expression: {card['id']}")
        filename = clip.get('file', '')
        if not re.fullmatch(r'exp_\d+-[a-f0-9]{16}\.mp3', filename):
            raise ValueError('Invalid Typecast audio filename')
        data = (folder / filename).read_bytes()
        if hashlib.sha256(data).hexdigest() != clip.get('sha256'):
            raise ValueError(f"Corrupt Typecast clip: {card['id']}")
        card['audio'] = {'provider': 'typecast', 'data': 'data:audio/mpeg;base64,' + base64.b64encode(data).decode()}
        count += 1
    return count
