import functools, http.server, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

# ---- ここから QC Workbench の撮影で共通（qc-workbench-new-tool の references/images.md） ----
ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT
OUT = ROOT / 'docs' / 'screenshots'
FONT_DIR = Path(sys.argv[1] if len(sys.argv) > 1 else 'fonts')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_port}/index.html'


URL = serve()


def font_css():
    css = ''
    for pkg, files in [('biz-udpgothic', ['400.css', '700.css']), ('ibm-plex-mono', ['500.css'])]:
        base = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package'))
        for f in files:
            css += re.sub(r'url\(\./files/([^)]+)\)', lambda m: f'url(https://fonts.local/{pkg}/{m.group(1)})', (base / f).read_text(encoding='utf-8'))
    return css


def route_fonts(page):
    css = font_css()
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    def serve_font(r):
        pkg, name = r.request.url.split('https://fonts.local/')[1].split('/', 1)
        path = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package/files')) / name
        r.fulfill(status=200, content_type='font/woff2' if name.endswith('woff2') else 'font/woff', body=path.read_bytes())
    page.route('https://fonts.local/**', serve_font)
# ---- ここまで共通 ----


def open_page(b, path='index.html'):
    pg = b.new_context(service_workers='block', viewport={'width': 1280, 'height': 900}).new_page()
    route_fonts(pg)
    pg.goto(URL.replace('index.html', path)); pg.wait_for_load_state('networkidle')
    pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_load_state('networkidle')
    ok = pg.evaluate("""async (s) => { await document.fonts.ready;
        await document.fonts.load("15px 'BIZ UDPGothic'", s);
        await document.fonts.load("500 15px 'IBM Plex Mono'", "0.05");
        return [document.fonts.check("15px 'BIZ UDPGothic'", s),
                document.fonts.check("500 15px 'IBM Plex Mono'", "0.05")]; }""", 'Gage' if path.startswith('en/') else 'ゲージ')
    assert all(ok), f'フォント未読込: {ok}'
    return pg


def shoot(page, selector, path, height):
    page.add_style_tag(content='header.top{position:static!important}.wrap,.top-in{max-width:1280px!important}')
    page.mouse.move(0, 0)
    page.evaluate('document.fonts.ready')
    y = page.locator(selector).bounding_box()['y'] + page.evaluate('scrollY')
    page.screenshot(path=str(path), full_page=True, clip={'x': 0, 'y': y - 10, 'width': 1280, 'height': height})

with sync_playwright() as p:
    b = p.chromium.launch()
    OUT.mkdir(parents=True, exist_ok=True)
    for path, prefix in [('index.html', ''), ('en/index.html', 'en-')]:
        pg = open_page(b, path)
        for tab, name, h in [('grr', 'grr', 1500), ('bias', 'bias', 900), ('lin', 'linearity', 1000), ('stab', 'stability', 800), ('t1', 'type1', 800), ('attr', 'attribute', 1150)]:
            pg.click(f'nav.tabs button[data-tab="{tab}"]')
            pg.click(f'[data-sample="{tab}"]')
            pg.wait_for_timeout(700)
            pg.click('#themeBtn'); pg.click('#themeBtn'); pg.click('#themeBtn')
            pg.evaluate("document.querySelector('#toast').hidden = true")
            shoot(pg, f'#{tab}Out', OUT / f'{prefix}{name}.png', h)
        pg.click('nav.tabs button[data-tab="grr"]'); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelector('#toast').hidden = true")
        shoot(pg, 'section[data-panel="grr"] .setup-box', OUT / f'{prefix}input.png', 640)
    b.close()
print('docs/screenshots/ に保存しました（英語版は en-*.png）')
