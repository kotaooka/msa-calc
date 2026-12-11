from playwright.sync_api import sync_playwright
from qcw_shot import OUT, open_page, serve

URL = serve()


def open_at(b, path='index.html', **ctx):
    return open_page(b, URL + path, 'Gage' if path.startswith('en/') else 'ゲージ', '0.05', **ctx)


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
        pg = open_at(b, path)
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
