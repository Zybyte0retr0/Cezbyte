"""Build browser-only ZIP and a separate complete source archive."""
from pathlib import Path
import sys, json, zipfile

root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
files=[p for p in root.rglob('*') if p.is_file() and not p.is_symlink()
       and not any(part.startswith('.') or part=='__pycache__' for part in p.relative_to(root).parts)
       and p.suffix in {'.js','.mjs','.json','.html','.css','.png','.md','.txt','.py','.cjs','.cmd'}]
for suffix in ['','-fontes']:
    target=out/f'Cezbyte-6.5.0{suffix}.zip'
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(files):
            rel=p.relative_to(root)
            if not suffix and (rel.parts[0] in ('tests','bridge','LEIA-ME.txt','FONTES-E-LIMITES.md')):
                continue
            z.write(p,rel)
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        m=json.loads(z.read('manifest.json'))
        assert m['manifest_version']==3 and m['version']=='6.5.0'
        for name in [m['background']['service_worker'],m['chrome_url_overrides']['newtab'],m['options_page'],m['side_panel']['default_path'],
                     *m['icons'].values(),*(js for c in m['content_scripts'] for js in c['js'])]:
            assert name in z.namelist(),name
        print('PASS',target,len(z.namelist()))
