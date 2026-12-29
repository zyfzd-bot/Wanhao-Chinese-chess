"""用 Python 标准库打包可断网运行的 HTML。"""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'


def read(name):
    return (src / name).read_text(encoding='utf-8')


def build():
    html = read('page.html')
    font = b64encode((src / 'brush.woff').read_bytes()).decode('ascii')
    scripts = ['rules.js', 'engine.js', 'studies.js', 'art.js', 'game.js']
    parts = {
        'style': read('style.css').replace('{{font}}', font),
        'code': '\n;\n'.join(read(name) for name in scripts),
        'licenses': (root / 'LICENSE').read_text(encoding='utf-8') + '\n\n' + read('OFL.txt'),
    }
    for key, content in parts.items():
        token = '{{' + key + '}}'
        assert html.count(token) == 1
        html = html.replace(token, content)
    (root / 'index.html').write_bytes(html.encode('utf-8'))


if __name__ == '__main__':
    build()
