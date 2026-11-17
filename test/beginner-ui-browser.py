"""Beginner tasks against the real pages, files, canvases and downloads."""
import json
import os
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts' / 'beginner-ui'
PREFIX = '/DQ1Editor/'

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404)
            return
        self.path = '/' + self.path[len(PREFIX):]
        super().do_GET()
    def log_message(self, *args):
        pass

class BeginnerUITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        OUT.mkdir(parents=True, exist_ok=True)
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}{PREFIX}'
        cls.play = sync_playwright().start()
        options = {'headless': True}
        if os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'):
            options['executable_path'] = os.environ['PLAYWRIGHT_CHROMIUM_EXECUTABLE']
        cls.browser = cls.play.chromium.launch(**options)
    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.play.stop(); cls.server.shutdown(); cls.server.server_close()
    def setUp(self):
        self.context = self.browser.new_context(viewport={'width':1440,'height':1000}, accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda e:self.errors.append(str(e)))
        # These tasks use JSON. YAML's external CDN is outside the test surface.
        self.page.route('**/js-yaml@*/**', lambda route:route.abort())
    def tearDown(self):
        self.page.screenshot(path=str(OUT / f'{self._testMethodName}.png'), full_page=True)
        self.context.close()
        self.assertEqual(self.errors, [])
    def open(self, path):
        self.page.goto(self.base + path, wait_until='networkidle')
    def default_map(self):
        self.open('index.html')
        self.page.locator('#loadDefaultMapBtn').click()
        expect(self.page.locator('#validateStatus')).to_have_text('検証OK')
    def test_01_select_settings_download_and_reopen(self):
        self.default_map()
        page = self.page
        expect(page.locator('#toolSelect')).to_have_attribute('aria-pressed','true')
        expect(page.locator('#applyCellBtn')).to_be_disabled()
        original = page.evaluate('JSON.parse(JSON.stringify(state.map.cells.find(c=>c.x===1&&c.y===1)))')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).tile_id'), original['tile_id'])
        page.locator('#mapCanvas').hover(position={'x':80,'y':80})
        expect(page.locator('#cell_x')).to_have_value('1')
        expect(page.locator('#cell_y')).to_have_value('1')
        page.get_by_label('このマスを歩けるか', exact=True).select_option('false')
        page.locator('#cell_event_type').select_option('stairs')
        page.get_by_label('移動先の地図の識別名', exact=True).fill('town')
        page.locator('#to_x').fill('2'); page.locator('#to_y').fill('3')
        page.locator('#applyCellBtn').click()
        with page.expect_download() as downloaded: page.locator('#exportJsonBtn').click()
        file = Path(downloaded.value.path()); saved = json.loads(file.read_text())
        cell = next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertFalse(cell['passable']); self.assertEqual(cell['event'],{'type':'stairs','to_map':'town','to_x':2,'to_y':3})
        self.assertEqual(cell['tile_id'],original['tile_id'])
        page.locator('#mapInput').set_input_files({'name':'saved.json','mimeType':'application/json','buffer':file.read_bytes()})
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        self.assertFalse(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).passable'))
        expect(page.locator('#applyCellBtn')).to_be_disabled()
    def test_07_disabled_progress_flag_stays_disabled_when_reselected(self):
        self.default_map(); page=self.page
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('gate_open')
        page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click()
        page.locator('#mapCanvas').click(position={'x':80,'y':80})
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        expect(page.locator('#value')).to_have_value('false')
        page.locator('#applyCellBtn').click()
        with page.expect_download() as downloaded:page.locator('#exportJsonBtn').click()
        saved=json.loads(Path(downloaded.value.path()).read_text())
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertEqual(cell['event'],{'type':'quest_flag','flag_id':'gate_open','value':False})
    def test_02_typing_numbers_does_not_switch_tools_and_rectangle_still_paints(self):
        self.default_map(); page=self.page
        page.locator('#map_name').fill(''); page.locator('#map_name').press_sequentially('1234')
        expect(page.locator('#toolSelect')).to_have_attribute('aria-pressed','true')
        page.locator('#toolRect').click()
        page.locator('#mapCanvas').scroll_into_view_if_needed()
        box = page.locator('#mapCanvas').bounding_box()
        page.mouse.move(box['x']+48,box['y']+48);page.mouse.down()
        page.mouse.move(box['x']+80,box['y']+80,steps=3);page.mouse.up()
        self.assertTrue(page.evaluate('state.map.cells.filter(c=>c.x>=1&&c.x<=2&&c.y>=1&&c.y<=2).every(c=>c.tile_id===state.ui.currentTileId)'))
    def test_03_image_entry_and_visual_file_save(self):
        self.open('editor.html#modeImageBtn')
        expect(self.page.locator('body')).to_have_class(__import__('re').compile('image-mode'))
        expect(self.page.locator('#imageSourceFile')).to_be_visible()
        self.page.locator('#modeMapBtn').click()
        with self.page.expect_download() as downloaded:self.page.locator('#mapJsonExport').click()
        doc=json.loads(Path(downloaded.value.path()).read_text())
        self.assertEqual(doc['format'],'dq1editor-visual-map')
        self.assertEqual(doc, json.loads(self.page.locator('#mapJsonBox').input_value()))
        self.page.locator('#mapJsonImport').click()
        expect(self.page.locator('#mapJsonStatus')).to_have_text('読込完了')
    def test_04_guide_reveals_real_controls_and_preserves_work(self):
        self.open('index.html')
        self.page.locator('#map_name').fill('作業中の地図')
        with self.page.expect_popup() as popup:self.page.locator('.dq-nav a[href="./assets.html"]').click()
        popup.value.close()
        expect(self.page.locator('#map_name')).to_have_value('作業中の地図')
        self.open('tileset.html#sliceFile')
        expect(self.page.locator('#slicePanel')).to_have_attribute('open','')
        expect(self.page.locator('#sliceFile')).to_be_focused()
    def test_05_all_pages_at_desktop_and_phone_width(self):
        for width,height in [(1440,1000),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for name in ['start','index','assets','tileset','editor','unified-preview']:
                with self.subTest(width=width,page=name):
                    self.open(name+'.html')
                    expect(self.page.locator('.dq-nav')).to_be_visible()
                    self.page.screenshot(path=str(OUT/f'{name}-{width}.png'),full_page=True)
                    overflow = self.page.evaluate('Array.from(document.querySelectorAll("body *")).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.tagName).slice(0,15)')
                    self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth>innerWidth+1'),f'{name}: horizontal page overflow at {width}: {overflow}')
    def test_06_open_real_asset_edit_and_download_bundle(self):
        self.open('tileset.html?asset=overworld&tile=0')
        expect(self.page.locator('body')).to_have_attribute('data-library-loaded','overworld')
        expect(self.page.locator('#slicePanel')).not_to_have_attribute('open','')
        self.page.locator('#chipColor').fill('#ff00ff')
        self.page.locator('#chipCanvas').click(position={'x':6,'y':6})
        with self.page.expect_download() as downloaded:self.page.locator('#exportBundle').click()
        self.assertTrue(Path(downloaded.value.path()).read_bytes().startswith(b'PK'))

if __name__ == '__main__':unittest.main(verbosity=2)
