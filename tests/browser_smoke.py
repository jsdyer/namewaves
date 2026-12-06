"""Exercise the actual published data at a mobile width and a project URL prefix."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
slug = json.loads((ROOT / 'tool.json').read_text())['id']

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        prefix = '/' + slug + '/'
        if path.startswith(prefix):
            path = '/' + path[len(prefix):]
        return super().translate_path(path)
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT/'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        page = browser.new_page(viewport={'width':390,'height':844})
        errors = []
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.goto(f'http://127.0.0.1:{server.server_port}/{slug}/')
        expect(page.locator('#peak')).to_contain_text('103 in 1967')
        expect(page.locator('#reading')).to_contain_text('1967 · 103')
        page.locator('#year-slider').press('ArrowRight')
        expect(page.locator('#year-row')).to_have_attribute('href','#annual-1968')
        assert page.locator('#annual-1968').count()==1
        page.locator('#name').fill('Jennifer')
        page.locator('#sex').select_option('F')
        page.get_by_role('button',name='Find name history').click()
        expect(page.locator('#peak')).to_contain_text('287 in 1976')
        page.locator('#name').fill('zzzz-absent-name')
        page.get_by_role('button',name='Find name history').click()
        expect(page.locator('#status')).to_contain_text('No exact published')
        page.locator('#name').fill('Jeffrey')
        page.locator('#sex').select_option('M')
        page.get_by_role('button',name='Find name history').click()
        expect(page.locator('#peak')).to_contain_text('103 in 1967')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        (ROOT/'browser-checks').mkdir(exist_ok=True)
        page.screenshot(path=str(ROOT/'browser-checks/mobile.png'))
        page.locator('#name').fill('Emma')
        page.locator('#sex').select_option('F')
        page.locator('#area').select_option('quebec')
        expect(page.locator('#peak')).to_contain_text('666 in 2016')
        expect(page.locator('#interpret')).to_contain_text('family benefits')
        page.set_viewport_size({'width':320,'height':700})
        page.locator('#area').select_option('manitoba')
        expect(page.locator('#peak')).to_contain_text('Highest listed position')
        expect(page.locator('#count-table')).to_be_hidden()
        expect(page.locator('#metric')).to_contain_text('position')
        page.locator('#plot span').last.click()
        expect(page.locator('#reading')).to_contain_text('2019')
        assert page.locator('#annual-2019').count()==1
        page.locator('#browse summary').click()
        page.locator('#list-year').select_option('2010')
        expect(page.locator('#year-list li').first).to_have_text('Chloé')
        page.locator('#year-list a').first.click()
        expect(page.locator('#result-title')).to_contain_text('CHLOÉ in Manitoba')
        page.locator('#name').fill('Jaxon')
        page.locator('#sex').select_option('M')
        page.locator('#area').select_option('newfoundland-and-labrador')
        expect(page.locator('#rank-annual tr').filter(has_text='2017')).to_have_count(2)
        expect(page.locator('#rank-annual')).to_contain_text('JAXSON/JAXON/JACKSON')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#name').fill('Jeffrey')
        page.get_by_role('button',name='Find name history').click()
        expect(page.locator('#peak')).to_contain_text('#100 in 2003')
        page.locator('#area').select_option('nova-scotia')
        expect(page.locator('#peak')).to_contain_text('103 in 1967')
        expect(page.locator('#rank-table')).to_be_hidden()
        expect(page.locator('#count-table')).to_be_visible()
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
