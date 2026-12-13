# Writes app/manifest.json: a version number and the sha256 of every file the Android app ships.
# The installed app compares it with GitHub and downloads only the files that changed.
# Run it after every change to app/, then commit and push.
import hashlib, json, os, time
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
SKIP = lambda p: p.startswith('model/') or p.startswith('lib/ort') or p == 'lib/phonemizer.js' or p == 'manifest.json'
files = {}
for d, _, names in os.walk(ROOT):
    for n in names:
        full = os.path.join(d, n); rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
        if SKIP(rel): continue
        files[rel] = hashlib.sha256(open(full, 'rb').read()).hexdigest()
json.dump({'v': int(time.time()), 'files': dict(sorted(files.items()))}, open(os.path.join(ROOT, 'manifest.json'), 'w'), indent=0)
print(len(files), 'files')
