"""Prepare this application's Android assets from its own checkout."""
from pathlib import Path
import re, shutil, subprocess, tempfile

root = Path(__file__).resolve().parent
project = root.parent
app = "GrooveLab"

def replace(s, old, new):
    if s.count(old) != 1:
        raise ValueError('Unexpected upstream layout: ' + old[:50])
    return s.replace(old, new, 1)


def prepare():
    output = root / app
    path = output / 'assets'
    path.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(project/'src-tauri/icons/icon.png',output/'icon.png')
    # Build in isolation so the repository's checked-in prototype is never used or replaced.
    with tempfile.TemporaryDirectory() as directory:
        scratch = Path(directory)
        shutil.copytree(project/'studio', scratch/'studio')
        (scratch/'docs/prototype').mkdir(parents=True)
        subprocess.run(['node','studio/build.cjs'],cwd=scratch,check=True)
        html = (scratch/'docs/prototype/GrooveLab.html').read_text()
    html=re.sub(r'viewport-fit\s*=\s*cover', 'viewport-fit=contain', html)
    # Only the OS browser may load a third-party page. Both entry points open the source video.
    a=html.index("all('[data-ref]').forEach((b,i)=>b.onclick=()=>{let [id,t]=v[i]")
    b=html.index(";$('modal').scrollTop=0})",a)+len(";$('modal').scrollTop=0})")
    html=html[:a] + html[b:]
    html=replace(html, """<button class="choice" data-ref="'+i+'">""",
                 """<a class="choice" data-ref="'+i+'" rel="noopener noreferrer" href="https://www.bilibili.com/video/'+id+'/?t='+t+'">""")
    html=replace(html, """</button><a title="打开 B 站原视频" """, """</a><a title="打开 B 站原视频" """)
    html=html.replace('target="_blank"', 'target="_self"')
    assert 'player.bilibili.com/player.html' not in html
    (path/'index.html').write_text(html)
    print(app, len(html.encode()),'bytes')

if __name__ == '__main__':
    prepare()
