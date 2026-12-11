import functools, http.server, re, sys, threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'screenshots'
FONT_DIR = Path(next((a for a in sys.argv[1:] if not a.startswith('--')), 'fonts'))
FONTS = [('biz-udpgothic', ['400.css', '700.css']), ('ibm-plex-mono', ['500.css'])]
FONT_CHECK = """async ([ui, num]) => { await document.fonts.ready;
    await document.fonts.load("15px 'BIZ UDPGothic'", ui);
    await document.fonts.load("500 15px 'IBM Plex Mono'", num);
    return [document.fonts.check("15px 'BIZ UDPGothic'", ui), document.fonts.check("500 15px 'IBM Plex Mono'", num)]; }"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(site=ROOT):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(site)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_port}/'


def package(pkg):
    found = sorted(FONT_DIR.glob(f'fontsource-{pkg}-*/package'))
    if not found:
        sys.exit(f'{FONT_DIR} に fontsource-{pkg}-*/package が無い。字体のフォルダを引数で指定する')
    return found[-1]


def font_css():
    css = ''
    for pkg, files in FONTS:
        base = package(pkg)
        for f in files:
            css += re.sub(r'url\(\./files/([^)]+)\)', lambda m: f'url(https://fonts.local/{pkg}/{m.group(1)})', (base / f).read_text(encoding='utf-8'))
    return css


def route_fonts(page):
    css = font_css()
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    def serve_font(r):
        pkg, name = r.request.url.split('https://fonts.local/')[1].split('/', 1)
        path = package(pkg) / 'files' / name
        r.fulfill(status=200, content_type='font/woff2' if name.endswith('woff2') else 'font/woff', body=path.read_bytes())
    page.route('https://fonts.local/**', serve_font)


def open_page(browser, url, ui_text, num_text='1.33', **ctx):
    ctx.setdefault('viewport', {'width': 1280, 'height': 900})
    page = browser.new_context(service_workers='block', **ctx).new_page()
    route_fonts(page)
    page.goto(url)
    page.wait_for_load_state('networkidle')
    ok = page.evaluate(FONT_CHECK, [ui_text, num_text])
    if not all(ok):
        sys.exit(f'字体が読めていない（{url}）: {ok}')
    return page
