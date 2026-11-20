"""Beginner tasks against the real pages, files, canvases and downloads."""
import json
import io
import zipfile
from PIL import Image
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
        self.page.once('dialog',lambda d:d.accept())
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


    def test_08_fresh_page_paints_and_rectangle_fills_without_opening_sample(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(page.evaluate('[state.map.map_id,state.map.width,state.map.height]'),['new_map',16,12])
        expect(page.locator('#toolPaint')).to_be_enabled()
        tile=json.loads((ROOT/'assets/tilesets/overworld/manifest.json').read_text())['tiles'][1]
        # Hit the real, CSS-scaled picture palette, not a state mutation or hidden list.
        point=page.locator('#tilesetCanvas').evaluate('''(c,tile) => {
            const box=c.getBoundingClientRect(),image=state.tileset.image;
            const scale=Math.min(c.width/image.width,c.height/image.height);
            return {x:box.x+c.clientLeft+(tile.rect.x+tile.rect.w/2)*scale*c.clientWidth/c.width,
                    y:box.y+c.clientTop+(tile.rect.y+tile.rect.h/2)*scale*c.clientHeight/c.height};
        }''',tile)
        page.mouse.click(point['x'],point['y'])
        expect(page.locator('#currentTileId')).to_have_text(str(tile['id']))
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        before=page.locator('#mapCanvas').evaluate('c=>c.toDataURL()')
        page.locator('#toolPaint').click()
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).tile_id'),tile['id'])
        self.assertNotEqual(before,page.locator('#mapCanvas').evaluate('c=>c.toDataURL()'))
        page.locator('#toolRect').click(); page.locator('#mapCanvas').scroll_into_view_if_needed()
        box=page.locator('#mapCanvas').bounding_box()
        page.mouse.move(box['x']+80,box['y']+80);page.mouse.down()
        page.mouse.move(box['x']+112,box['y']+112,steps=3);page.mouse.up()
        ids=page.evaluate('state.map.cells.filter(c=>c.x>=2&&c.x<=3&&c.y>=2&&c.y<=3).map(c=>c.tile_id)')
        self.assertEqual(ids,[tile['id']]*4)
        expect(page.locator('#cell_tile_id')).to_have_value(str(tile['id']))
        page.locator('#applyCellBtn').click()
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===3&&c.y===3).tile_id'),tile['id'])
        with page.expect_download() as downloaded:page.locator('#exportJsonBtn').click()
        saved=json.loads(Path(downloaded.value.path()).read_text())
        self.assertEqual(saved['map_id'],'new_map')
        self.assertEqual(saved['tileset'],'assets/tilesets/overworld/manifest.json')
        self.assertEqual(next(c for c in saved['cells'] if c['x']==1 and c['y']==1)['tile_id'],tile['id'])
    def test_09_failed_initial_materials_disable_paint_and_retry_preserves_edits(self):
        page=self.page;pattern='**/assets/tilesets/overworld/atlas.png'
        page.route(pattern,lambda route:route.abort())
        self.open('index.html')
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','unavailable')
        expect(page.locator('#paintReadyStatus')).to_contain_text('絵を読み込めませんでした')
        expect(page.locator('#toolPaint')).to_be_disabled()
        expect(page.locator('#toolRect')).to_be_disabled()
        expect(page.locator('#toolAutotile')).to_be_disabled()
        page.locator('body').press('1')
        page.locator('body').press('4')
        expect(page.locator('#toolSelect')).to_have_attribute('aria-pressed','true')
        page.locator('#map_name').fill('読み込み失敗中の編集')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_passable').select_option('false');page.locator('#applyCellBtn').click()
        page.unroute(pattern)
        page.locator('#loadDefaultTilesBtn').click()
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#map_name')).to_have_value('読み込み失敗中の編集')
        self.assertEqual(page.evaluate('state.map.name'),'読み込み失敗中の編集')
        self.assertFalse(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).passable'))
        self.assertEqual(page.evaluate('[state.map.width,state.map.height]'),[16,12])
        expect(page.locator('#toolPaint')).to_be_enabled()
    def test_10_late_standard_materials_cannot_replace_uploaded_picture(self):
        import io
        from PIL import Image
        page=self.page;pending=[]
        page.route('**/assets/tilesets/overworld/atlas.png',lambda route:pending.append(route))
        page.goto(self.base+'index.html',wait_until='domcontentloaded')
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','loading')
        page.wait_for_function('document.querySelector("#loadDefaultMapBtn").disabled')
        for _ in range(100):
            if pending: break
            page.wait_for_timeout(20)
        self.assertEqual(len(pending),1)
        image=io.BytesIO();Image.new('RGBA',(16,16),'red').save(image,format='PNG')
        page.locator('#tilesetInput').set_input_files({'name':'my-tile.png','mimeType':'image/png','buffer':image.getvalue()})
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(len(pending),1)
        pending[0].continue_()
        page.wait_for_load_state('networkidle')
        self.assertEqual(page.evaluate('[state.tileset.mode,state.tileset.image.width,state.ui.currentTileId]'),['legacy',16,0])
        expect(page.locator('#loadDefaultMapBtn')).to_be_enabled()
        expect(page.locator('#toolPaint')).to_be_enabled()


    def test_11_map_tools_remain_visible_and_clickable_after_scrolling(self):
        page=self.page
        for width,height in [(1440,760),(1051,650),(390,844)]:
            with self.subTest(width=width):
                page.set_viewport_size({'width':width,'height':height})
                self.open('index.html')
                expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
                if width>700:
                    page.locator('#mapWorkspace').scroll_into_view_if_needed()
                    page.locator('#mapViewport').evaluate('p=>p.scrollTop=p.scrollHeight')
                    self.assertGreater(page.locator('#mapViewport').evaluate('p=>p.scrollTop'),0)
                else:
                    page.locator('#mapCanvas').evaluate('c=>window.scrollTo(0,c.getBoundingClientRect().top+scrollY+120)')
                for tool in ['toolPaint','toolRect']:
                    button=page.locator('#'+tool)
                    expect(button).to_be_in_viewport(ratio=1)
                    self.assertTrue(button.evaluate('''b=>{
                        const r=b.getBoundingClientRect();
                        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b;
                    }'''))
                    # Click screen coordinates: locator.click() would auto-scroll a hidden toolbar into view.
                    box=button.bounding_box()
                    page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
                    expect(button).to_have_attribute('aria-pressed','true')
                page.screenshot(path=str(OUT/f'map-tools-scrolled-{width}.png'),full_page=False)

    def road_map(self):
        self.open('index.html')
        page = self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state', 'ready')
        folder = ROOT / 'assets/tilesets/overworld-road-generated-r001/generated-16'
        page.locator('#tilesetManifestInput').locator('xpath=ancestor::details/summary').click()
        page.locator('#tilesetManifestInput').set_input_files(str(folder / 'manifest.json'))
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state', 'unavailable')
        page.locator('#tilesetAtlasInput').set_input_files(str(folder / 'atlas.png'))
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state', 'ready')
        manifest = json.loads((folder / 'manifest.json').read_text())
        grass = next(tile['id'] for tile in manifest['tiles'] if tile['name'] == 'grass_context')
        data = page.evaluate('structuredClone(state.map)')
        for cell in data['cells']:
            cell['tile_id'] = grass
        page.once('dialog',lambda d:d.accept())
        page.locator('#mapInput').set_input_files({
            'name': 'road-map.json', 'mimeType': 'application/json',
            'buffer': json.dumps(data).encode()})
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        return manifest['autotiles'][0]

    def test_12_connected_drag_settings_save_and_reopen(self):
        rule = self.road_map()
        page = self.page
        # Existing gameplay settings on the first stroke cell must survive neighbor updates.
        page.locator('#mapCanvas').click(position={'x': 48, 'y': 48})
        page.locator('#cell_passable').select_option('false')
        page.locator('#cell_terrain').select_option('forest')
        page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('road_open')
        page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click()
        page.locator('#toolAutotile').click()
        page.locator('#mapCanvas').scroll_into_view_if_needed()
        box = page.locator('#mapCanvas').bounding_box()
        page.mouse.move(box['x'] + 48, box['y'] + 48)
        page.mouse.down()
        for x, y in [(80, 48), (80, 80), (112, 80)]:
            page.mouse.move(box['x'] + x, box['y'] + y)
        page.mouse.up()
        path = [(1, 1, 2), (2, 1, 12), (2, 2, 3), (3, 2, 8)]
        for x, y, mask in path:
            tile = page.evaluate('([x,y]) => state.map.cells.find(c=>c.x===x&&c.y===y).tile_id', [x, y])
            self.assertEqual(tile, rule['members'][str(mask)])
        self.assertTrue(page.evaluate('state.map.cells.includes(state.ui.selectedCell)'),
                        'After connected painting, the settings must refer to a cell in the current map.')
        expect(page.locator('#cell_x')).to_have_value('3')
        expect(page.locator('#cell_y')).to_have_value('2')
        expect(page.locator('#cell_tile_id')).to_have_value(str(rule['members']['8']))
        page.locator('#cell_passable').select_option('false')
        page.locator('#cell_encounter_rate').fill('23')
        page.locator('#cell_event_type').select_option('stairs')
        page.locator('#to_map').fill('town')
        page.locator('#to_x').fill('2')
        page.locator('#to_y').fill('3')
        page.locator('#applyCellBtn').click()
        with page.expect_download() as downloaded:
            page.locator('#exportJsonBtn').click()
        file = Path(downloaded.value.path())
        saved = json.loads(file.read_text())
        first = next(c for c in saved['cells'] if (c['x'], c['y']) == (1, 1))
        last = next(c for c in saved['cells'] if (c['x'], c['y']) == (3, 2))
        self.assertFalse(first['passable'])
        self.assertEqual(first['terrain'], 'forest')
        self.assertEqual(first['event'], {'type': 'quest_flag', 'flag_id': 'road_open', 'value': False})
        self.assertFalse(last['passable'])
        self.assertEqual(last['encounter_rate'], 23)
        self.assertEqual(last['event'], {'type': 'stairs', 'to_map': 'town', 'to_x': 2, 'to_y': 3})
        for x, y, mask in path:
            self.assertEqual(next(c for c in saved['cells'] if (c['x'], c['y']) == (x, y))['tile_id'],
                             rule['members'][str(mask)])
        page.locator('#mapInput').set_input_files({
            'name': 'saved-road.json', 'mimeType': 'application/json', 'buffer': file.read_bytes()})
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        page.locator('#mapCanvas').click(position={'x': 112, 'y': 80})
        expect(page.locator('#cell_passable')).to_have_value('false')
        expect(page.locator('#cell_encounter_rate')).to_have_value('23')
        expect(page.locator('#to_map')).to_have_value('town')
        self.assertEqual(page.evaluate('structuredClone(state.map.cells)'), saved['cells'])

    def test_13_connected_brush_same_cell_motion_keeps_edit_target(self):
        rule = self.road_map()
        page = self.page
        page.locator('#toolAutotile').click()
        page.locator('#mapCanvas').scroll_into_view_if_needed()
        box = page.locator('#mapCanvas').bounding_box()
        page.mouse.move(box['x'] + 48, box['y'] + 48)
        page.mouse.down()
        # Even a small hand movement inside one cell produces a new brush result.
        page.mouse.move(box['x'] + 50, box['y'] + 50)
        page.mouse.up()
        page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click()
        with page.expect_download() as downloaded:
            page.locator('#exportJsonBtn').click()
        saved = json.loads(Path(downloaded.value.path()).read_text())
        cell = next(c for c in saved['cells'] if (c['x'], c['y']) == (1, 1))
        self.assertFalse(cell['passable'], 'Settings applied after a small brush movement must be saved.')
        self.assertEqual(cell['tile_id'], rule['members']['0'])
        # A second stroke reconnects the first cell and keeps its gameplay setting.
        page.locator('#mapCanvas').click(position={'x': 80, 'y': 48})
        page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click()
        cells = page.evaluate('structuredClone(state.map.cells)')
        first = next(c for c in cells if (c['x'], c['y']) == (1, 1))
        second = next(c for c in cells if (c['x'], c['y']) == (2, 1))
        self.assertEqual((first['tile_id'], second['tile_id']),
                         (rule['members']['2'], rule['members']['8']))
        self.assertFalse(first['passable'])
        self.assertFalse(second['passable'])

    def test_14_connected_rule_choice_and_material_change_explain_available_tools(self):
        rule = self.road_map()
        page = self.page
        expect(page.locator('#autotileStatus')).to_contain_text('接続ルールを選ぶと')
        page.locator('#autotileBrush').select_option(rule['id'])
        expect(page.locator('#toolAutotile')).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#toolHelp')).to_contain_text('最後に塗ったマス')
        page.locator('#autotileBrush').select_option('')
        expect(page.locator('#toolSelect')).to_have_attribute('aria-pressed', 'true')
        page.locator('#autotileBrush').select_option(rule['id'])
        page.locator('#tilesetInput').set_input_files(str(
            ROOT / 'assets/tilesets/overworld-road-generated-r001/generated-16/atlas.png'))
        expect(page.locator('#tilesetModeStatus')).to_have_text('等間隔の画像を使用中')
        expect(page.locator('#toolAutotile')).to_be_disabled()
        expect(page.locator('#autotileStatus')).to_contain_text('この部品セットには接続ルールがありません')
        expect(page.locator('#toolSelect')).to_have_attribute('aria-pressed', 'true')
        before = page.evaluate('structuredClone(state.map.cells)')
        page.locator('#mapCanvas').click(position={'x': 48, 'y': 48})
        self.assertEqual(page.evaluate('structuredClone(state.map.cells)'), before)
        page.locator('#toolPaint').click()
        page.locator('#mapCanvas').click(position={'x': 48, 'y': 48})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).tile_id'), 0)

    def set_map_size(self, width, height):
        self.page.locator('#mapWidth').fill(str(width))
        self.page.locator('#mapHeight').fill(str(height))
        self.page.locator('#resizeMapBtn').click()

    def test_15_expansion_adds_paintable_cells_and_preserves_edits(self):
        self.open('index.html')
        page = self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state', 'ready')
        page.locator('#mapCanvas').click(position={'x':48, 'y':48})
        page.locator('#cell_passable').select_option('false')
        page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('keep_flag')
        page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click()
        original = page.evaluate('structuredClone(state.map.cells)')
        page.locator('#cell_encounter_rate').fill('27')
        page.locator('#mapWidth').fill('18')
        page.locator('#mapHeight').fill('14')
        page.locator('#showGrid').uncheck()
        self.assertEqual(page.evaluate('[state.map.width,state.map.height,state.map.cells.length]'),[16,12,192])
        expect(page.locator('#mapSizeStatus')).to_contain_text('まだ変更していません')
        page.locator('#resizeMapBtn').click()
        expect(page.locator('#mapSizeStatus')).to_contain_text('変更しました')
        cells = page.evaluate('structuredClone(state.map.cells)')
        self.assertEqual(len(cells), 252)
        self.assertEqual(len({(c['x'],c['y']) for c in cells}),252)
        for old in original:
            self.assertEqual(next(c for c in cells if (c['x'],c['y'])==(old['x'],old['y'])),old)
        expect(page.locator('#cell_encounter_rate')).to_have_value('27')
        page.locator('#applyCellBtn').click()
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).encounter_rate'),27)
        tile=json.loads((ROOT/'assets/tilesets/overworld/manifest.json').read_text())['tiles'][1]
        old_tile=page.evaluate('state.map.cells.find(c=>c.x===17&&c.y===13).tile_id')
        self.assertNotEqual(old_tile,tile['id'])
        page.locator('#tilesetCanvas').scroll_into_view_if_needed()
        point=page.locator('#tilesetCanvas').evaluate('''(c,tile) => {
            const box=c.getBoundingClientRect(),image=state.tileset.image;
            const scale=Math.min(c.width/image.width,c.height/image.height);
            return {x:box.x+c.clientLeft+(tile.rect.x+tile.rect.w/2)*scale*c.clientWidth/c.width,
                    y:box.y+c.clientTop+(tile.rect.y+tile.rect.h/2)*scale*c.clientHeight/c.height};
        }''',tile)
        page.mouse.click(point['x'],point['y'])
        expect(page.locator('#currentTileId')).to_have_text(str(tile['id']))
        page.locator('#toolPaint').click()
        page.locator('#mapCanvas').click(position={'x':560,'y':432})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===17&&c.y===13).tile_id'),tile['id'])
        expect(page.locator('#cell_x')).to_have_value('17')
        expect(page.locator('#cell_y')).to_have_value('13')
        page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click()
        with page.expect_download() as downloaded:
            page.locator('#exportJsonBtn').click()
        saved = json.loads(Path(downloaded.value.path()).read_text())
        self.assertEqual((saved['width'],saved['height'],len(saved['cells'])),(18,14,252))
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(17,13))['tile_id'],tile['id'])
        self.assertFalse(next(c for c in saved['cells'] if (c['x'],c['y'])==(17,13))['passable'])
        self.assertFalse(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['event']['value'])
        page.locator('#mapInput').set_input_files({'name':'expanded.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        self.assertEqual(page.evaluate('state.map.cells.length'),252)

    def test_16_shrink_cancel_crop_start_position_and_save(self):
        self.open('index.html')
        page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click()
        page.locator('#start_facing').select_option('W')
        page.locator('#toolStartPos').click()
        page.locator('#mapCanvas').click(position={'x':496,'y':368})
        expect(page.locator('#start_x')).to_have_value('15')
        expect(page.locator('#start_y')).to_have_value('11')
        page.locator('#toolSelect').click()
        page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('cropped_flag')
        page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click()
        before=page.evaluate('structuredClone(state.map)')
        messages=[]
        page.once('dialog',lambda d:(messages.append(d.message),d.dismiss()))
        self.set_map_size(8,6)
        expect(page.locator('#mapSizeStatus')).to_contain_text('取り消しました')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        self.assertIn('144マス',messages[0])
        expect(page.locator('#cell_x')).to_have_value('15')
        page.once('dialog',lambda d:d.accept())
        self.set_map_size(8,6)
        expect(page.locator('#mapSizeStatus')).to_contain_text('開始位置も地図の内側へ')
        expect(page.locator('#applyCellBtn')).to_be_disabled()
        expect(page.locator('#start_x')).to_have_value('7')
        expect(page.locator('#start_y')).to_have_value('5')
        with page.expect_download() as downloaded:
            page.locator('#exportJsonBtn').click()
        saved=json.loads(Path(downloaded.value.path()).read_text())
        self.assertEqual((saved['width'],saved['height'],len(saved['cells'])),(8,6,48))
        self.assertTrue(all(0<=c['x']<8 and 0<=c['y']<6 for c in saved['cells']))
        self.assertEqual(saved['start_position'],{'x':7,'y':5,'facing':'W'})
        self.assertFalse(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['passable'])
        self.assertFalse(any(c.get('event',{}).get('flag_id')=='cropped_flag' for c in saved['cells']))
        page.locator('#exportUnifiedJsonBtn').evaluate("e => e.closest('details').open = true")
        with page.expect_download() as unified_download:
            page.locator('#exportUnifiedJsonBtn').click()
        unified=json.loads(Path(unified_download.value.path()).read_text())
        self.assertEqual(len(unified['visual']['cells']),48)
        self.assertEqual(unified['size'],{'width':8,'height':6})
        page.locator('#mapInput').set_input_files({'name':'cropped.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        self.assertEqual(page.evaluate('state.map.cells.length'),48)

    def test_17_invalid_size_and_zoom_leave_map_unchanged(self):
        self.open('index.html')
        page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        before=page.evaluate('structuredClone(state.map)')
        for value in ['', '0', '-1', '1.5', '257']:
            page.locator('#mapWidth').fill(value)
            expect(page.locator('#resizeMapBtn')).to_be_disabled()
            expect(page.locator('#mapSizeStatus')).to_contain_text('1〜256の整数')
            page.locator('#newMapBtn').click()
            self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        page.locator('#mapWidth').fill('20')
        page.locator('#zoom').fill('1')
        page.locator('#zoom').press('Tab')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        page.locator('#mapWidth').fill('16')
        expect(page.locator('#resizeMapBtn')).to_be_disabled()

    def upload_map(self, data, name='map.json', raw=False):
        payload=data if raw else json.dumps(data,ensure_ascii=False)
        self.page.locator('#mapInput').set_input_files({'name':name,'mimeType':'application/json','buffer':payload.encode()})
        expect(self.page.locator('#mapImportStatus')).to_contain_text(name)
        self.page.wait_for_function('!document.body.inert')
        expect(self.page.locator('#mapInput')).to_have_value('')

    def test_18_invalid_map_files_keep_map_selection_and_pending_settings(self):
        import copy
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click()
        page.locator('#cell_encounter_rate').fill('37')
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        canvas=page.locator('#mapCanvas').evaluate('c=>c.toDataURL()')
        cases=[]
        bad=copy.deepcopy(before); bad['cells'].pop(); cases.append(('missing.json',bad,'1個不足'))
        bad=copy.deepcopy(before); bad['cells'][-1]=copy.deepcopy(bad['cells'][0]); cases.append(('duplicate.json',bad,'1件重複'))
        bad=copy.deepcopy(before); bad['cells'][-1]['x']=bad['width']; cases.append(('outside.json',bad,'範囲外'))
        bad=copy.deepcopy(before); bad['start_position']['x']=bad['width']; cases.append(('start.json',bad,'開始位置'))
        bad=copy.deepcopy(before); bad['width']=257; cases.append(('size.json',bad,'1〜256'))
        bad=copy.deepcopy(before); bad['encounter_tables']={'<img src=x onerror=alert(1)>':{}}; cases.append(('text.json',bad,'required'))
        cases.append(('unified.json',{'format':'dq1editor-map'},'画像も含めた統合JSON'))
        cases.append(('null.json',None,'object'))
        for name,data,message in cases:
            self.upload_map(data,name)
            expect(page.locator('#mapImportStatus')).to_contain_text('編集中の地図は変更していません')
            expect(page.locator('#mapImportStatus')).to_contain_text(message)
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            self.assertEqual(page.locator('#mapCanvas').evaluate('c=>c.toDataURL()'),canvas)
            expect(page.locator('#cell_x')).to_have_value('1')
            expect(page.locator('#cell_encounter_rate')).to_have_value('37')
            expect(page.locator('#applyCellBtn')).to_be_enabled()
            if name=='duplicate.json':
                expect(page.locator('#mapImportStatus')).to_be_visible()
                page.screenshot(path=str(OUT/'map-file-duplicate-error.png'),full_page=True)
        expect(page.locator('#mapImportStatus img')).to_have_count(0)
        self.upload_map('{broken','syntax.json',raw=True)
        expect(page.locator('#mapImportStatus')).to_contain_text('JSONの書き方')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        # A repaired file with the same name is processed and can be edited and saved.
        page.locator('#discardCellDraftBtn').click()
        page.once('dialog',lambda d:d.accept())
        self.upload_map(before,'syntax.json')
        expect(page.locator('#mapImportStatus')).to_contain_text('地図を開きました')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        expect(page.locator('#cell_passable')).to_have_value('false')

    def test_19_valid_uppercase_file_preserves_shuffled_cells_and_checks_start_before_save(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        incoming=page.evaluate('structuredClone(state.map)')
        incoming.update(width=3,height=2,name='順序を変えた地図',start_position={'x':2,'y':1,'facing':'W'})
        incoming['cells']=[c for c in incoming['cells'] if c['x']<3 and c['y']<2][::-1]
        incoming['cells'][0]['passable']=False
        incoming['cells'][0]['event']={'type':'quest_flag','flag_id':'retained','value':False}
        self.upload_map(incoming,'VALID.JSON')
        expect(page.locator('#mapImportStatus')).to_contain_text('地図を開きました')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),incoming)
        page.locator('#mapCanvas').click(position={'x':80,'y':48})
        expect(page.locator('#cell_passable')).to_have_value('false')
        expect(page.locator('#value')).to_have_value('false')
        page.locator('#cell_encounter_rate').fill('23')
        page.locator('#applyCellBtn').click()
        page.locator('#start_x').fill('3'); page.locator('#start_x').press('Tab')
        page.locator('#validateBtn').click()
        expect(page.locator('#errors')).to_contain_text('開始位置')
        messages=[]; downloads=[]
        page.on('download',lambda d:downloads.append(d))
        page.on('dialog',lambda d:(messages.append(d.message),d.accept()))
        page.locator('#exportJsonBtn').click()
        expect(page.locator('#mapFormNotice')).to_be_visible()
        self.assertEqual(messages,[])
        self.assertEqual(downloads,[])
        page.locator('#start_x').fill('2'); page.locator('#start_x').press('Tab')
        with page.expect_download() as saved_file: page.locator('#exportJsonBtn').click()
        saved=json.loads(Path(saved_file.value.path()).read_text())
        self.assertEqual(saved['start_position'],{'x':2,'y':1,'facing':'W'})
        self.assertEqual(saved['cells'][0]['encounter_rate'],23)
        self.assertFalse(saved['cells'][0]['event']['value'])
        self.upload_map(saved,'reopened.json')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),saved)

    def test_20_map_file_read_failure_and_late_results_release_the_editor(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        original=page.evaluate('structuredClone(state.map)')
        page.evaluate("""() => {
            const native=File.prototype.text;
            File.prototype.text=function() {
                if(this.name==='unreadable.json') return Promise.reject(new Error('ファイルを読み取れませんでした'));
                if(this.name==='slow.json') return new Promise(resolve=>{window.releaseMapFile=()=>native.call(this).then(resolve)});
                return native.call(this);
            };
        }""")
        self.upload_map(original,'unreadable.json')
        expect(page.locator('#mapImportStatus')).to_contain_text('読み取れませんでした')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),original)
        slow=dict(original,name='古い読込')
        page.locator('#mapInput').set_input_files({'name':'slow.json','mimeType':'application/json','buffer':json.dumps(slow).encode()})
        expect(page.locator('#mapImportStatus')).to_have_text('地図を確認しています: slow.json')
        self.assertTrue(page.evaluate('document.body.inert'))
        latest=dict(original,name='最後に選んだ地図')
        self.upload_map(latest,'latest.json')
        page.evaluate('async () => {await window.releaseMapFile();}')
        self.assertEqual(page.evaluate('state.map.name'),'最後に選んだ地図')
        self.assertFalse(page.evaluate('document.body.inert'))
        page.locator('#mapInput').set_input_files({'name':'slow.json','mimeType':'application/json','buffer':json.dumps(slow).encode()})
        expect(page.locator('#mapImportStatus')).to_have_text('地図を確認しています: slow.json')
        # Simulate another map-replacement request while the OS file read is pending.
        page.locator('#newMapBtn').evaluate('e=>e.click()')
        expect(page.locator('#mapImportStatus')).to_contain_text('読込を取り消しました')
        page.evaluate('async () => {await window.releaseMapFile();}')
        self.assertEqual(page.evaluate('state.map.name'),'新しいマップ')
        self.assertFalse(page.evaluate('document.body.inert'))
        expect(page.locator('#mapInput')).to_have_value('')
        self.upload_map(latest,'latest.json')
        self.assertEqual(page.evaluate('state.map.name'),'最後に選んだ地図')
        page.locator('#newMapBtn').click()
        expect(page.locator('#mapImportStatus')).to_be_hidden()

    def map_for_other_material(self, reference='assets/tilesets/overworld-road-generated-r001/generated-16/manifest.json'):
        data=self.page.evaluate('JSON.parse(JSON.stringify(state.map))')
        data['tileset']=reference
        data['cells'][0]['event']={'type':'quest_flag','flag_id':'keep_material_test','value':False}
        return data

    def download_gameplay_json(self):
        with self.page.expect_download() as downloaded: self.page.locator('#exportJsonBtn').click()
        return json.loads(Path(downloaded.value.path()).read_text())

    def test_21_other_material_map_keeps_reference_and_loads_its_pictures(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        data=self.map_for_other_material()
        self.upload_map(data,'road-map.json')
        expect(page.locator('#mapTilesetStatus')).to_contain_text('必要な参照先')
        expect(page.locator('#toolPaint')).to_be_disabled()
        self.assertEqual(page.locator('#mapCanvas').evaluate("c=>Array.from(c.getContext('2d').getImageData(48,48,1,1).data)"),[17,21,31,255])
        self.assertEqual(self.download_gameplay_json()['tileset'],data['tileset'])
        page.locator('#loadMapTilesetBtn').click()
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(page.evaluate('state.tileset.manifest.tileset_id'),'overworld-road-generated-r001-16')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),data)
        page.locator('#manifestTileList').locator('xpath=ancestor::details/summary').click()
        page.locator('#manifestTileList button').nth(1).click()
        selected=page.evaluate('state.ui.currentTileId')
        page.locator('#toolPaint').click()
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        saved=self.download_gameplay_json()
        self.assertEqual(saved['tileset'],data['tileset'])
        self.assertEqual(next(c for c in saved['cells'] if c['x']==1 and c['y']==1)['tile_id'],selected)
        self.assertFalse(saved['cells'][0]['event']['value'])
        self.upload_map(saved,'road-reopened.json')
        expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertEqual(page.evaluate('state.map.tileset'),data['tileset'])
        page.screenshot(path=str(OUT/'map-reference-loaded.png'),full_page=True)

    def test_22_material_download_failure_keeps_map_and_supports_retry(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        data=self.map_for_other_material()
        self.upload_map(data,'road-map.json')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_encounter_rate').fill('37')
        pattern='**/overworld-road-generated-r001/generated-16/atlas.png'
        page.route(pattern,lambda route:route.abort())
        page.locator('#loadMapTilesetBtn').click()
        expect(page.locator('#mapTilesetStatus')).to_contain_text('読み込めませんでした')
        expect(page.locator('#mapTilesetStatus')).to_contain_text('通信できませんでした')
        expect(page.locator('#mapTilesetStatus')).to_contain_text(data['tileset'])
        expect(page.locator('#toolPaint')).to_be_disabled()
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),data)
        downloads=[]
        page.on('download',lambda download:downloads.append(download))
        page.locator('#exportJsonBtn').click()
        expect(page.locator('#cellDraftMessage')).to_contain_text('ファイル保存を止めました')
        self.assertEqual(downloads,[])
        page.screenshot(path=str(OUT/'map-reference-load-failed.png'),full_page=True)
        page.unroute(pattern)
        page.locator('#loadMapTilesetBtn').click()
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if c['x']==1 and c['y']==1)['encounter_rate'],37)
        self.assertEqual(saved['tileset'],data['tileset'])

    def test_23_late_material_response_cannot_replace_newly_opened_map_pictures(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        original=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        self.upload_map(self.map_for_other_material(),'road-map.json')
        held=[]
        pattern='**/overworld-road-generated-r001/generated-16/atlas.png'
        page.route(pattern,lambda route:held.append(route))
        page.evaluate("""() => {
            const decode=decodeAtlasBlob, revoke=URL.revokeObjectURL.bind(URL);
            window.releasedMaterialUrls=[];
            URL.revokeObjectURL=url=>{window.releasedMaterialUrls.push(url);revoke(url)};
            decodeAtlasBlob=async blob=>{const result=await decode(blob);window.lateMaterialUrl=result.url;return result;};
        }""")
        with page.expect_request(pattern): page.locator('#loadMapTilesetBtn').click()
        page.wait_for_function('referencedTilesetLoading')
        self.upload_map(original,'original-map.json')
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(len(held),1)
        held[0].continue_()
        page.wait_for_function('window.lateMaterialUrl && window.releasedMaterialUrls.includes(window.lateMaterialUrl)')
        self.assertEqual(page.evaluate('state.map.tileset'),original['tileset'])
        self.assertEqual(page.evaluate('state.tileset.manifestUrl'),original['tileset'])
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),original)

    def test_24_local_material_files_keep_the_map_path_and_switch_only_on_explicit_choice(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        data=self.map_for_other_material('portable/road/manifest.json')
        self.upload_map(data,'portable-map.json')
        page.locator('#openMapTilesetFilesBtn').click()
        folder=ROOT/'assets/tilesets/overworld-road-generated-r001/generated-16'
        page.locator('#tilesetManifestInput').set_input_files(str(folder/'manifest.json'))
        page.wait_for_function('(reference) => state.tileset.manifestUrl === reference',arg=data['tileset'])
        expect(page.locator('#tilesetPath')).to_have_value(data['tileset'])
        page.locator('#tilesetAtlasInput').set_input_files(str(folder/'atlas.png'))
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(self.download_gameplay_json()['tileset'],data['tileset'])
        other=dict(data,tileset='assets/tilesets/overworld/manifest.json')
        self.upload_map(other,'other-map.json')
        page.once('dialog',lambda d:d.dismiss())
        page.locator('#useLoadedTilesetBtn').click()
        self.assertEqual(page.evaluate('state.map.tileset'),other['tileset'])
        expect(page.locator('#toolPaint')).to_be_disabled()
        page.once('dialog',lambda d:d.accept())
        page.locator('#useLoadedTilesetBtn').click()
        expect(page.locator('#toolPaint')).to_be_enabled()
        saved=self.download_gameplay_json()
        self.assertEqual(saved['tileset'],data['tileset'])
        self.assertEqual(saved['cells'],data['cells'])
        # Force the same interleaving as an image-only load completing during the
        # asynchronous reference check; its old result must be discarded.
        page.evaluate("""async () => {
            const previous=state.tileset.manifest;
            const pending=refreshManifestReferenceStatus();
            state.tileset.manifest=null;
            const status=document.getElementById('tilesetModeStatus');
            status.textContent='新しい画像の状態';
            try { await pending; } finally { state.tileset.manifest=previous; }
            if(status.textContent!=='新しい画像の状態') throw new Error('古い素材の結果が表示を上書きしました');
        }""")
        page.locator('#tilesetInput').set_input_files(str(folder/'atlas.png'))
        expect(page.locator('#tilesetPath')).to_have_value('atlas.png')
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(self.download_gameplay_json()['tileset'],'atlas.png')

    def draft_cell(self, x=1, y=1):
        self.open('index.html')
        expect(self.page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        self.page.locator('#mapCanvas').click(position={'x':x*32+16,'y':y*32+16})
        self.page.locator('#applyCellBtn').click()
        expect(self.page.locator('#cellSelectionHint')).to_contain_text('設定を反映しました')
        self.page.locator('#cell_encounter_rate').fill('37')
        expect(self.page.locator('#cellSelectionHint')).to_contain_text('未反映')

    def test_25_pending_settings_block_all_exports_until_applied(self):
        self.draft_cell(); page=self.page
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        downloads=[]; popups=[]
        page.on('download',lambda d:downloads.append(d))
        page.on('popup',lambda p:popups.append(p))
        page.locator('#exportUnifiedJsonBtn').evaluate("e=>e.closest('details').open=true")
        for button in ['exportJsonBtn','exportYamlBtn','exportUnifiedJsonBtn','previewUnifiedBtn','validateBtn']:
            page.locator('#'+button).click()
            expect(page.locator('#cellDraftMessage')).to_contain_text('止めました')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(downloads,[]); self.assertEqual(popups,[])
        self.assertTrue(page.evaluate("() => { const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented; }"))
        page.locator('#applyCellDraftBtn').click()
        expect(page.locator('#cellDraftNotice')).to_be_hidden()
        saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['encounter_rate'],37)
        self.upload_map(saved,'applied-draft.json')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),saved)

    def test_26_pending_settings_block_selection_paint_and_other_tab(self):
        self.draft_cell(); page=self.page
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        for tool in ['toolSelect','toolPaint','toolRect','toolStartPos','toolPicker']:
            page.locator('#'+tool).click()
            page.locator('#mapCanvas').click(position={'x':80,'y':80})
            expect(page.locator('#cell_x')).to_have_value('1')
            expect(page.locator('#cell_y')).to_have_value('1')
            expect(page.locator('#cell_encounter_rate')).to_have_value('37')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.evaluate("""() => {
            const channel=new BroadcastChannel('dq1editor-current-cell');
            channel.postMessage({type:'dq1editor-cell-selection',version:1,source:'draft-test',x:2,y:2});
            setTimeout(()=>channel.close(),100);
        }""")
        expect(page.locator('#cellDraftMessage')).to_contain_text('マスの選択を止めました')
        expect(page.locator('#cell_x')).to_have_value('1')
        page.locator('#discardCellDraftBtn').click()
        expect(page.locator('#cellDraftNotice')).to_be_hidden()
        page.locator('#toolPaint').click()
        page.locator('#mapCanvas').click(position={'x':80,'y':80})
        expect(page.locator('#cell_x')).to_have_value('2')
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).encounter_rate'),0)

    def test_27_invalid_settings_never_overwrite_map_and_can_be_corrected(self):
        self.draft_cell(); page=self.page
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        for value in ['-1','256','1.5']:
            page.locator('#cell_encounter_rate').fill(value)
            page.locator('#applyCellBtn').click()
            expect(page.locator('#cellDraftMessage')).to_contain_text('反映できません')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#cell_encounter_rate').fill('37')
        page.locator('#cell_event_type').select_option('stairs')
        page.locator('#to_x').fill('2'); page.locator('#to_y').fill('3')
        page.locator('#applyCellBtn').click()
        expect(page.locator('#cellDraftMessage')).to_contain_text('移動先の地図')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#to_map').fill('destination')
        page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json()
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertEqual(cell['encounter_rate'],37)
        self.assertEqual(cell['event'],{'type':'stairs','to_map':'destination','to_x':2,'to_y':3})
        self.upload_map(saved,'corrected-settings.json')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),saved)

    def test_28_clear_event_is_a_draft_and_revert_preserves_false_flag(self):
        self.draft_cell(); page=self.page
        page.locator('#cell_encounter_rate').fill('0')
        expect(page.locator('#cellDraftNotice')).to_be_hidden()
        expect(page.locator('#cellSelectionHint')).not_to_contain_text('設定を反映しました')
        page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('gate_open'); page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#cell_encounter_rate').fill('23')
        page.locator('#clearCellEventBtn').click()
        expect(page.locator('#cellDraftNotice')).to_be_visible()
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#discardCellBtn').click()
        expect(page.locator('#value')).to_have_value('false')
        expect(page.locator('#cell_encounter_rate')).to_have_value('0')
        page.locator('#clearCellEventBtn').click()
        page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json()
        self.assertNotIn('event',next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1)))

    def test_29_pending_settings_survive_map_replacement_crop_and_delayed_sample(self):
        self.draft_cell(15,11); page=self.page
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        for button in ['newMapBtn','loadDefaultMapBtn']:
            page.locator('#'+button).click()
            expect(page.locator('#cellDraftMessage')).to_contain_text('止めました')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        self.set_map_size(8,6)
        expect(page.locator('#cellDraftMessage')).to_contain_text('範囲の削除を止めました')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        self.upload_map(dict(before,name='別の地図'),'replacement.json')
        expect(page.locator('#mapImportStatus')).to_contain_text('未反映')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#discardCellDraftBtn').click()
        page.once('dialog',lambda d:d.accept())
        self.upload_map(dict(before,name='別の地図'),'replacement.json')
        expect(page.locator('#mapImportStatus')).to_contain_text('地図を開きました')
        held=[]; pattern='**/assets/tilesets/overworld/atlas.png'
        page.route(pattern,lambda route:held.append(route))
        with page.expect_request(pattern): page.locator('#loadDefaultMapBtn').click()
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#cell_encounter_rate').fill('41')
        self.assertEqual(len(held),1)
        held[0].continue_()
        expect(page.locator('#loadDefaultMapBtn')).to_be_enabled()
        expect(page.locator('#cellDraftMessage')).to_contain_text('見本の地図への置き換えを止めました')
        self.assertEqual(page.evaluate('state.map.name'),'別の地図')
        expect(page.locator('#cell_encounter_rate')).to_have_value('41')

    def test_30_draft_actions_are_visible_and_clickable_on_narrow_screen(self):
        self.draft_cell(); page=self.page
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#exportJsonBtn').click()
        expect(page.locator('#cellDraftNotice')).to_be_visible()
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        box=page.locator('#applyCellDraftBtn').bounding_box()
        self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
        self.assertGreaterEqual(box['y'],0); self.assertLessEqual(box['y']+box['height'],844)
        page.screenshot(path=str(OUT/'pending-settings-390.png'),full_page=True)
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(page.locator('#cellDraftNotice')).to_be_hidden()
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).encounter_rate'),37)


    def test_31_bad_map_json_blocks_every_export_and_keeps_previous_data(self):
        self.default_map(); page=self.page
        page.locator('#validateBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#encounter_tables').fill('{broken')
        page.locator('#map_name').fill('直した後に保存する名前')
        page.locator('#map_name').press('Tab')
        downloads=[]; popups=[]
        page.on('download',lambda d:downloads.append(d))
        page.on('popup',lambda p:popups.append(p))
        page.locator('#exportUnifiedJsonBtn').evaluate("e=>e.closest('details').open=true")
        for button in ['exportJsonBtn','exportYamlBtn','exportUnifiedJsonBtn','previewUnifiedBtn','validateBtn']:
            page.locator('#'+button).click()
            expect(page.locator('#mapFormNotice')).to_be_visible()
            expect(page.locator('#encounter_tables')).to_have_value('{broken')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        self.assertEqual(downloads,[]); self.assertEqual(popups,[])
        expect(page.locator('#encounter_tables')).to_have_attribute('aria-invalid','true')
        page.locator('#mapFormErrors button[data-field="encounter_tables"]').click()
        expect(page.locator('#encounter_tables')).to_be_focused()
        table={'plains':{'entries':[{'monster_id':'slime','weight':5},{'monster_id':'bat','weight':2}]}}
        page.locator('#encounter_tables').fill(json.dumps(table))
        page.locator('#encounter_tables').press('Tab')
        expect(page.locator('#mapFormNotice')).to_be_hidden()
        saved=self.download_gameplay_json()
        self.assertEqual(saved['encounter_tables'],table)
        self.assertEqual(saved['name'],'直した後に保存する名前')
        self.assertEqual(saved['cells'],before['cells'])
        self.upload_map(saved,'fixed-map-settings.json')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),saved)

    def test_32_map_numbers_are_not_truncated_or_replaced_with_old_values(self):
        self.default_map(); page=self.page
        page.locator('#validateBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        for field,values in [
            ('default_encounter_rate',['','-1','256','1.5']),
            ('start_x',['','-1',str(before['width']),'1.5']),
            ('start_y',['','-1',str(before['height']),'1.5'])
        ]:
            for value in values:
                page.locator('#'+field).fill(value); page.locator('#'+field).press('Tab')
                expect(page.locator('#'+field)).to_have_attribute('aria-invalid','true')
                page.locator('#exportJsonBtn').click()
                expect(page.locator('#mapFormErrors button[data-field="'+field+'"]')).to_contain_text('整数')
                self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            original=before['default_encounter_rate'] if field=='default_encounter_rate' else before['start_position'][field[-1]]
            page.locator('#'+field).fill(str(original)); page.locator('#'+field).press('Tab')
        expect(page.locator('#mapFormNotice')).to_be_hidden()
        page.locator('#default_encounter_rate').fill('0')
        page.locator('#start_x').fill('0'); page.locator('#start_y').fill('0')
        saved=self.download_gameplay_json()
        self.assertEqual(saved['default_encounter_rate'],0)
        self.assertEqual(saved['start_position']['x'],0)
        self.assertEqual(saved['start_position']['y'],0)
        page.locator('#default_encounter_rate').fill('1.5')
        page.locator('#mapWidth').fill('20')
        page.locator('#resizeMapBtn').click()
        self.assertEqual(page.evaluate('state.map.width'),before['width'])
        expect(page.locator('#mapFormNotice')).to_be_visible()

    def test_33_table_structure_errors_are_explained_and_blank_clears_the_table(self):
        self.default_map(); page=self.page
        page.locator('#validateBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        cases=[
            (None,'囲んで'),({'plains':{}},'出現する敵が必要'),
            ({'plains':{'entries':[]}},'1件以上'),
            ({'plains':{'entries':[{'monster_id':'slime','weight':0}]}},'1以上'),
            ({'plains':{'entries':[{'weight':1}]}},'敵の識別名が必要'),
            ({'<img src=x onerror=alert(1)>':{}},'出現する敵が必要')
        ]
        for table,message in cases:
            page.locator('#encounter_tables').fill(json.dumps(table))
            page.locator('#encounter_tables').press('Tab')
            expect(page.locator('#mapFormErrors')).to_contain_text(message)
            page.locator('#exportJsonBtn').click()
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        expect(page.locator('#mapFormErrors img')).to_have_count(0)
        page.locator('#encounter_tables').fill('')
        saved=self.download_gameplay_json()
        self.assertEqual(saved['encounter_tables'],{})
        self.upload_map(saved,'no-encounter-table.json')
        expect(page.locator('#mapFormNotice')).to_be_hidden()
        # Optional fields in legacy files initialize usable form defaults.
        for key in ['encounter_tables','default_encounter_rate','encounter_enabled','bgm_id','start_position']:
            saved.pop(key,None)
        self.upload_map(saved,'legacy-defaults.json')
        expect(page.locator('#default_encounter_rate')).to_have_value('24')
        expect(page.locator('#encounter_tables')).to_have_value('{}')
        expect(page.locator('#bgm_id')).to_have_value('')
        self.assertEqual(self.download_gameplay_json()['default_encounter_rate'],24)

    def test_34_map_form_errors_link_to_visible_inputs_on_narrow_screens(self):
        self.default_map(); page=self.page
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#default_encounter_rate').fill('1.5')
        # The input's blur/change must not remove the correction button mid-click.
        page.locator('#mapFormErrors button[data-field="default_encounter_rate"]').click()
        expect(page.locator('#default_encounter_rate')).to_be_focused()
        page.locator('#default_encounter_rate').evaluate("e=>e.closest('details').open=false")
        page.locator('#exportJsonBtn').click()
        button=page.locator('#mapFormErrors button[data-field="default_encounter_rate"]')
        box=button.bounding_box()
        self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
        self.assertGreaterEqual(box['y'],0); self.assertLessEqual(box['y']+box['height'],844)
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'map-settings-error-390.png'),full_page=True)
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(page.locator('#default_encounter_rate')).to_be_focused()
        self.assertTrue(page.locator('#default_encounter_rate').evaluate("e=>e.closest('details').open"))
        page.locator('#default_encounter_rate').fill('24')
        saved=self.download_gameplay_json()
        self.assertEqual(saved['default_encounter_rate'],24)

    def test_35_saved_status_tracks_content_not_view_or_validation(self):
        self.open('index.html'); page=self.page; status=page.locator('#mapSaveStatus')
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        expect(status).to_have_attribute('data-state','new')
        page.locator('#mapCanvas').click(position={'x':48,'y':48})
        page.locator('#zoom').fill('1'); page.locator('#zoom').press('Tab')
        expect(status).to_have_attribute('data-state','new')
        self.assertFalse(page.evaluate('hasUnsavedMapWork()'))
        page.locator('#map_name').fill('保存前の地図'); page.locator('#map_name').press('Tab')
        expect(status).to_have_attribute('data-state','dirty')
        page.locator('#validateBtn').click()
        expect(page.locator('#validateStatus')).to_have_text('検証OK')
        expect(status).to_have_attribute('data-state','dirty')
        self.assertTrue(page.evaluate("() => { const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented; }"))
        page.locator('#previewUnifiedBtn').evaluate("e=>e.closest('details').open=true")
        with page.expect_popup() as popup: page.locator('#previewUnifiedBtn').click()
        popup.value.close()
        expect(status).to_have_attribute('data-state','dirty')
        saved=self.download_gameplay_json()
        expect(status).to_have_attribute('data-state','exported')
        expect(status).to_contain_text('new_map.json')
        self.assertFalse(page.evaluate('hasUnsavedMapWork()'))
        self.assertFalse(page.evaluate("() => { const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented; }"))
        self.upload_map(saved,'saved-status.json')
        expect(status).to_have_attribute('data-state','opened')
        page.locator('#toolStartPos').click()
        page.locator('#mapCanvas').click(position={'x':40,'y':40})
        expect(status).to_have_attribute('data-state','dirty')
        self.assertTrue(page.evaluate('hasUnsavedMapWork()'))

    def test_36_new_map_cancel_keeps_changes_and_accept_resets_status(self):
        self.default_map(); page=self.page
        page.locator('#map_name').fill('消さない名前'); page.locator('#map_name').press('Tab')
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        messages=[]
        page.once('dialog',lambda d:(messages.append(d.message),d.dismiss()))
        page.locator('#newMapBtn').click()
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        expect(page.locator('#map_name')).to_have_value('消さない名前')
        expect(page.locator('#mapSaveStatus')).to_contain_text('取り消し')
        self.assertIn('未保存',messages[0])
        page.once('dialog',lambda d:d.accept())
        page.locator('#newMapBtn').click()
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','new')
        self.assertEqual(page.evaluate('state.map.map_id'),'new_map')
        self.assertFalse(page.evaluate('hasUnsavedMapWork()'))

    def test_37_file_and_delayed_sample_replacement_keep_new_edits_on_cancel(self):
        self.default_map(); page=self.page
        page.locator('#map_name').fill('残す地図'); page.locator('#map_name').press('Tab')
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        self.upload_map('{broken','broken.json',raw=True)
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        incoming=dict(before,name='読み込む地図')
        page.once('dialog',lambda d:d.dismiss())
        self.upload_map(incoming,'replace.json')
        expect(page.locator('#mapImportStatus')).to_contain_text('取り消し')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.once('dialog',lambda d:d.accept())
        self.upload_map(incoming,'replace.json')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','opened')
        held=[]; pattern='**/assets/tilesets/overworld/atlas.png'
        page.route(pattern,lambda route:held.append(route))
        with page.expect_request(pattern): page.locator('#loadDefaultMapBtn').click()
        page.locator('#map_name').fill('読込中に追加した編集'); page.locator('#map_name').press('Tab')
        page.once('dialog',lambda d:d.dismiss())
        held[0].continue_()
        expect(page.locator('#loadDefaultMapBtn')).to_be_enabled()
        self.assertEqual(page.evaluate('state.map.name'),'読込中に追加した編集')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        page.unroute(pattern)
        page.once('dialog',lambda d:d.accept())
        page.locator('#loadDefaultMapBtn').click()
        expect(page.locator('#loadDefaultMapBtn')).to_be_enabled()
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','new')

    def test_38_download_failure_does_not_clear_unsaved_changes(self):
        self.default_map(); page=self.page
        page.locator('#map_name').fill('再保存する地図'); page.locator('#map_name').press('Tab')
        page.evaluate('''() => {
            window.nativeAnchorClick=HTMLAnchorElement.prototype.click;
            HTMLAnchorElement.prototype.click=function(){if(this.download) throw new Error('download blocked'); return window.nativeAnchorClick.call(this);};
        }''')
        page.locator('#exportJsonBtn').click()
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','error')
        self.assertTrue(page.evaluate('hasUnsavedMapWork()'))
        self.assertEqual(page.evaluate('state.map.name'),'再保存する地図')
        page.evaluate('() => { HTMLAnchorElement.prototype.click=window.nativeAnchorClick; }')
        saved=self.download_gameplay_json()
        self.assertEqual(saved['name'],'再保存する地図')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','exported')

    def test_39_size_draft_and_material_reference_stay_unsaved_on_narrow_screen(self):
        self.open('index.html'); page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#mapWidth').fill('17')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','pending')
        self.assertEqual(self.download_gameplay_json()['width'],16)
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','pending')
        page.locator('#resizeMapBtn').click()
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        self.assertEqual(self.download_gameplay_json()['width'],17)
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','exported')
        page.locator('#tilesetPath').fill('my-pictures.png'); page.locator('#tilesetPath').press('Tab')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        status=page.locator('#mapSaveStatus'); status.scroll_into_view_if_needed()
        box=status.bounding_box()
        self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
        page.screenshot(path=str(OUT/'map-unsaved-status-390.png'),full_page=True)
        self.assertEqual(self.download_gameplay_json()['tileset'],'my-pictures.png')

    def test_40_initial_materials_do_not_turn_size_input_into_a_discarded_map_edit(self):
        page=self.page; held=[]; pattern='**/assets/tilesets/overworld/atlas.png'
        page.route(pattern,lambda route:held.append(route))
        with page.expect_request(pattern): page.goto(self.base+'index.html',wait_until='domcontentloaded')
        page.locator('#mapWidth').fill('2'); page.locator('#mapHeight').fill('1')
        held[0].continue_()
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','pending')
        self.assertFalse(page.evaluate('mapSaveRecord.isDirty(state.map)'))
        messages=[]
        page.on('dialog',lambda d:(messages.append(d.message),d.dismiss()))
        page.locator('#newMapBtn').click()
        self.assertEqual(page.evaluate('[state.map.width,state.map.height]'),[2,1])
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','new')
        self.assertEqual(messages,[])

    def local_material_fixture(self):
        folder=ROOT/'assets/tilesets/overworld/'; doc=json.loads((folder/'manifest.json').read_text())
        return doc,(folder/'atlas.png').read_bytes()

    def upload_local_definition(self, doc, name='manifest.json'):
        self.page.locator('#tilesetManifestInput').set_input_files({'name':name,'mimeType':'application/json','buffer':json.dumps(doc).encode()})

    def upload_local_png(self, data, name='atlas.png'):
        self.page.locator('#tilesetAtlasInput').set_input_files({'name':name,'mimeType':'image/png','buffer':data})

    def test_41_edited_bundle_paints_and_reopens_with_the_saved_map(self):
        self.open('tileset.html?asset=overworld&tile=1'); page=self.page
        expect(page.locator('body')).to_have_attribute('data-library-loaded','overworld')
        page.locator('#chipColor').fill('#ff00ff')
        chip=page.locator('#chipCanvas'); chip.scroll_into_view_if_needed(); box=chip.bounding_box()
        page.mouse.click(box['x']+box['width']*.53,box['y']+box['height']*.53)
        with page.expect_download() as downloaded: page.locator('#exportBundle').click()
        with zipfile.ZipFile(Path(downloaded.value.path())) as bundle:
            definition=json.loads(bundle.read('manifest.json'))
            atlas=bundle.read(Path(definition['atlas']['image']).name)
            pixels=Image.open(io.BytesIO(bundle.read('chips/1.png'))).convert('RGBA')
            self.assertEqual(pixels.getpixel((8,8)),(255,0,255,255))
        with page.expect_popup() as opened: page.locator('#useTilesetInMap').click()
        page=opened.value; self.page=page; page.on('pageerror',lambda e:self.errors.append(str(e)))
        page.wait_for_load_state('networkidle')
        expect(page.locator('#localTilesetFiles')).to_have_attribute('open','')
        self.upload_local_definition(definition)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        expect(page.locator('#localTilesetStatus')).to_contain_text(Path(definition['atlas']['image']).name)
        self.upload_local_png(atlas)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        tile=next(t for t in definition['tiles'] if t['id']==1)
        palette=page.locator('#tilesetCanvas'); palette.scroll_into_view_if_needed()
        point=palette.evaluate('''(c,tile)=>{const b=c.getBoundingClientRect(),i=state.tileset.image,s=Math.min(c.width/i.width,c.height/i.height);
            return {x:b.x+c.clientLeft+(tile.rect.x+tile.rect.w/2)*s*c.clientWidth/c.width,
                    y:b.y+c.clientTop+(tile.rect.y+tile.rect.h/2)*s*c.clientHeight/c.height};}''',tile)
        page.mouse.click(point['x'],point['y']); expect(page.locator('#currentTileId')).to_have_text('1')
        page.locator('#toolPaint').click(); page.locator('#mapCanvas').click(position={'x':48,'y':48})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).tile_id'),1)
        self.assertEqual(page.locator('#mapCanvas').evaluate('c=>Array.from(c.getContext("2d").getImageData(48,48,1,1).data)'),[255,0,255,255])
        page.locator('#cell_passable').select_option('false'); page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('edited_parts'); page.locator('#value').select_option('false'); page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json(); self.assertEqual(saved['tileset'],'manifest.json')
        page.reload(wait_until='networkidle'); self.upload_map(saved,'edited-map.json')
        expect(page.locator('#toolPaint')).to_be_disabled()
        page.locator('#openMapTilesetFilesBtn').click(); self.upload_local_definition(definition)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        self.upload_local_png(atlas); expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertEqual(self.download_gameplay_json(),saved)
        self.assertEqual(page.evaluate('structuredClone(state.map)'),saved)
        restored=page.evaluate('''tile=>{const c=document.createElement('canvas');c.width=state.tileset.image.width;c.height=state.tileset.image.height;
            const x=c.getContext('2d');x.drawImage(state.tileset.image,0,0);return Array.from(x.getImageData(tile.rect.x+8,tile.rect.y+8,1,1).data);}''',tile)
        self.assertEqual(restored,[255,0,255,255])
        page.screenshot(path=str(OUT/'edited-parts-map-reopened.png'),full_page=True)

    def test_42_png_cannot_cancel_a_definition_still_being_read(self):
        self.open('index.html'); page=self.page; doc,atlas=self.local_material_fixture()
        original=page.evaluate('structuredClone(state.map)')
        page.evaluate('''()=>{const native=File.prototype.text;File.prototype.text=function(){
            return this.name==='slow-parts.json'?new Promise(resolve=>window.releaseParts=()=>native.call(this).then(resolve)):native.call(this);};}''')
        self.upload_local_definition(doc,'slow-parts.json')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','loading')
        page.wait_for_function('typeof window.releaseParts === "function"')
        expect(page.locator('#tilesetAtlasInput')).to_be_disabled(); expect(page.locator('#toolPaint')).to_be_disabled()
        # A queued change event must not invalidate the definition request either.
        page.locator('#tilesetAtlasInput').evaluate('''e=>{const dt=new DataTransfer();dt.items.add(new File(['early'],'early.png',{type:'image/png'}));e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));}''')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),original)
        page.evaluate('async()=>await window.releaseParts()')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        expect(page.locator('#tilesetAtlasInput')).to_be_enabled()
        self.assertEqual(page.evaluate('state.map.tileset'),'slow-parts.json')
        expect(page.locator('#paintReadyStatus')).to_contain_text('対応するPNGを選んで')
        expect(page.locator('#mapTilesetHelp')).to_be_hidden(); expect(page.locator('#loadDefaultTilesBtn')).to_be_hidden()
        self.upload_local_png(atlas); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#tilesetManifestInput')).to_have_value(''); expect(page.locator('#tilesetAtlasInput')).to_have_value('')
        self.assertEqual(page.evaluate('state.map.cells'),original['cells'])

    def test_43_bad_local_files_keep_existing_data_and_same_names_can_be_retried(self):
        self.open('index.html'); page=self.page; doc,atlas=self.local_material_fixture()
        before=page.locator('#mapCanvas').evaluate('c=>c.toDataURL()'); original=page.evaluate('structuredClone(state.map)')
        page.locator('#tilesetManifestInput').set_input_files({'name':'retry.json','mimeType':'application/json','buffer':b'{broken'})
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','error')
        expect(page.locator('#tilesetManifestInput')).to_have_value('')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),original)
        self.assertEqual(page.locator('#mapCanvas').evaluate('c=>c.toDataURL()'),before)
        self.upload_local_definition(doc,'retry.json'); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        self.upload_local_png(atlas,'retry.png'); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        loaded=page.evaluate('structuredClone(state.map)'); before=page.locator('#mapCanvas').evaluate('c=>c.toDataURL()')
        wrong=io.BytesIO(); Image.new('RGBA',(1,1),'red').save(wrong,format='PNG')
        for bad in (wrong.getvalue(),b'broken PNG'):
            self.upload_local_png(bad,'retry.png'); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','error')
            expect(page.locator('#tilesetAtlasInput')).to_have_value('')
            self.assertEqual(page.evaluate('structuredClone(state.map)'),loaded)
            self.assertEqual(page.locator('#mapCanvas').evaluate('c=>c.toDataURL()'),before)
            self.upload_local_png(atlas,'retry.png'); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(self.download_gameplay_json(),loaded)

    def test_44_old_local_reads_do_not_replace_a_new_map_or_a_newer_set(self):
        self.open('index.html'); page=self.page; doc,atlas=self.local_material_fixture()
        page.evaluate('''()=>{const native=File.prototype.text;File.prototype.text=function(){
            return this.name==='slow-parts.json'?new Promise(resolve=>window.releaseParts=()=>native.call(this).then(resolve)):native.call(this);};}''')
        self.upload_local_definition(doc,'slow-parts.json')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','loading')
        page.wait_for_function('typeof window.releaseParts === "function"')
        page.locator('#newMapBtn').click(); latest=page.evaluate('structuredClone(state.map)')
        page.evaluate('async()=>await window.releaseParts()')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),latest)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','idle')
        page.evaluate('delete window.releaseParts')
        self.upload_local_definition(doc,'slow-parts.json')
        page.wait_for_function('typeof window.releaseParts === "function"')
        self.upload_local_definition(doc,'new-parts.json')
        expect(page.locator('#localTilesetStatus')).to_contain_text('new-parts.json')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        page.evaluate('async()=>await window.releaseParts()')
        self.assertEqual(page.evaluate('state.map.tileset'),'new-parts.json')
        page.evaluate('''()=>{const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');let once=true;
            Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(value){
                if(once&&value.startsWith('blob:')){once=false;window.releaseAtlas=()=>new Promise(resolve=>{this.addEventListener('load',resolve,{once:true});src.set.call(this,value);});}
                else src.set.call(this,value);}});}''')
        self.upload_local_png(atlas); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','loading')
        self.upload_local_definition(doc,'last-parts.json'); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        self.upload_local_png(atlas); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        current=page.evaluate('state.tileset.url'); page.evaluate('async()=>await window.releaseAtlas()')
        self.assertEqual(page.evaluate('state.tileset.url'),current)
        self.assertEqual(page.evaluate('state.map.tileset'),'last-parts.json')
        expect(page.locator('#localTilesetStatus')).to_contain_text('一覧から使う絵を選び')

    def test_45_local_material_guide_and_paint_link_are_reachable_at_390_pixels(self):
        self.open('index.html'); page=self.page; doc,atlas=self.local_material_fixture()
        page.set_viewport_size({'width':390,'height':844})
        page.locator('a[href="#localTilesetWorkflow"]').click()
        expect(page.locator('#localTilesetFiles')).to_have_attribute('open','')
        expect(page.locator('#localTilesetWorkflow')).to_be_focused()
        self.upload_local_definition(doc); expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        status=page.locator('#localTilesetStatus'); status.scroll_into_view_if_needed()
        for item in (status,page.locator('#localAtlasPicker')):
            box=item.bounding_box(); self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'local-parts-waiting-390.png'))
        self.upload_local_png(atlas); expect(status).to_have_attribute('data-state','ready')
        page.locator('#localTilesetWorkflow a[href="#toolPaint"]').click()
        button=page.locator('#toolPaint'); expect(button).to_be_focused(); box=button.bounding_box()
        self.assertGreaterEqual(box['y'],0); self.assertLessEqual(box['y']+box['height'],844)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(button).to_have_attribute('aria-pressed','true')

    def grid_image(self, width=32, height=16):
        image=Image.new('RGBA',(width,height),'red')
        for x in range(8,min(16,width)):
            for y in range(height): image.putpixel((x,y),(0,0,255,255))
        buffer=io.BytesIO();image.save(buffer,format='PNG');return buffer.getvalue()

    def upload_grid_image(self, data, name='grid.png'):
        self.page.locator('#tilesetInput').set_input_files({'name':name,'mimeType':'image/png','buffer':data})

    def test_46_invalid_grid_sizes_preserve_the_current_picture_and_map(self):
        self.open('index.html');page=self.page
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        before=page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,size:state.tileset.tileSize,pixels:mapCanvas.toDataURL()})')
        size=page.locator('#tileSize')
        for value in ['', '1.5', '-1', '0', '257', '17']:
            with self.subTest(value=value):
                size.fill(value);page.locator('#applyLegacyGrid').click()
                expect(size).to_have_attribute('aria-invalid','true')
                expect(page.locator('#legacyGridStatus')).to_have_attribute('data-state','error')
                expect(page.locator('#toolPaint')).to_be_disabled()
                self.assertEqual(page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,size:state.tileset.tileSize,pixels:mapCanvas.toDataURL()})'),before)
        page.locator('#resetLegacyGrid').click()
        expect(size).to_have_value('16');expect(page.locator('#toolPaint')).to_be_enabled()
        size.fill('8')
        self.assertEqual(page.evaluate('state.tileset.tileSize'),16)
        expect(page.locator('#legacyGridStatus')).to_have_attribute('data-state','pending')
        page.locator('#applyLegacyGrid').click()
        self.assertEqual(page.evaluate('[state.tileset.tileSize,state.tileset.tilesPerRow]'),[8,4])
        expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before['map'])

    def test_47_small_image_rejection_keeps_manifest_then_same_file_retries(self):
        self.open('index.html');page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        before=page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,pixels:mapCanvas.toDataURL()})')
        data=self.grid_image(8,8)
        self.upload_grid_image(data,'small.png')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','error')
        expect(page.locator('#legacyGridStatus')).to_contain_text('8×8px')
        expect(page.locator('#tilesetInput')).to_have_value('')
        self.assertEqual(page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,pixels:mapCanvas.toDataURL()})'),before)
        expect(page.locator('#tileSize')).to_be_enabled()
        page.locator('#tileSize').fill('8');self.upload_grid_image(data,'small.png')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(page.evaluate('[state.tileset.mode,state.tileset.tileSize,state.tileset.tilesPerRow,state.map.tileset]'),['legacy',8,1,'small.png'])
        ready=page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,pixels:mapCanvas.toDataURL()})')
        page.locator('#tileSize').fill('-1');self.upload_grid_image(data,'small.png')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','error')
        self.assertEqual(page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,pixels:mapCanvas.toDataURL()})'),ready)
        page.locator('#tileSize').fill('8');self.upload_grid_image(data,'small.png')
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')

    def test_48_partial_edges_cannot_alias_a_tile_and_saved_map_reopens(self):
        self.open('index.html');page=self.page;data=self.grid_image(18,10)
        page.locator('#tileSize').fill('8');self.upload_grid_image(data)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        def pick(x,y):
            canvas=page.locator('#tilesetCanvas');canvas.scroll_into_view_if_needed()
            point=canvas.evaluate('''(e,p)=>{const r=e.getBoundingClientRect(),s=Math.min(e.width/18,e.height/10);return {x:r.x+e.clientLeft+p[0]*s*e.clientWidth/e.width,y:r.y+e.clientTop+p[1]*s*e.clientHeight/e.height};}''',[x,y])
            page.mouse.click(point['x'],point['y'])
        pick(12,4);self.assertEqual(page.evaluate('state.ui.currentTileId'),1)
        pick(17,4);self.assertEqual(page.evaluate('state.ui.currentTileId'),1)
        pick(4,9);self.assertEqual(page.evaluate('state.ui.currentTileId'),1)
        page.locator('#toolPaint').click();page.locator('#mapCanvas').click(position={'x':40,'y':24})
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===2&&c.y===1).tile_id'),1)
        self.assertEqual(page.evaluate('Array.from(mapCtx.getImageData(40,24,1,1).data)'),[0,0,255,255])
        page.locator('#toolSelect').click();page.locator('#mapCanvas').click(position={'x':40,'y':24})
        page.locator('#cell_passable').select_option('false');page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json()
        page.reload(wait_until='networkidle');self.upload_map(saved,'grid-map.json')
        expect(page.locator('#toolPaint')).to_be_disabled()
        page.locator('#openMapTilesetFilesBtn').click()
        page.locator('#tileSize').fill('8');self.upload_grid_image(data,'same-image.png')
        expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertEqual(self.download_gameplay_json(),saved)
        self.assertEqual(page.evaluate('Array.from(mapCtx.getImageData(34,24,1,1).data)'),[0,0,255,255])
        expect(page.locator('#tilesetPath')).to_have_value('grid.png')

    def test_49_referenced_image_sizes_validate_before_replacing_materials(self):
        self.open('index.html');page=self.page;data=self.grid_image(8,8)
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        incoming=page.evaluate('structuredClone(state.map)');incoming['tileset']='pictures/small-grid.png'
        self.upload_map(incoming)
        page.route('**/pictures/small-grid.png',lambda route:route.fulfill(body=data,content_type='image/png'))
        before=page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,size:state.tileset.tileSize})')
        for value in ['-1','16']:
            page.locator('#tileSize').fill(value);page.locator('#loadMapTilesetBtn').click()
            expect(page.locator('#mapTilesetStatus')).to_contain_text('読み込めませんでした')
            self.assertEqual(page.evaluate('({map:structuredClone(state.map),url:state.tileset.url,size:state.tileset.tileSize})'),before)
        page.locator('#tileSize').fill('8');page.locator('#loadMapTilesetBtn').click()
        expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertEqual(page.evaluate('[state.tileset.mode,state.tileset.tileSize]'),['legacy',8])
        self.assertEqual(self.download_gameplay_json(),incoming)

    def test_50_grid_error_and_recovery_at_390_keep_pending_cell_settings(self):
        self.draft_cell();page=self.page
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        before=page.evaluate('structuredClone(state.map)')
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#tileSize').fill('-1');page.locator('#applyLegacyGrid').click()
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        link=page.locator('#reviewLegacyGrid');link.scroll_into_view_if_needed();box=link.bounding_box()
        self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertGreaterEqual(box['y'],0);self.assertLessEqual(box['y']+box['height'],844)
        self.assertTrue(link.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(page.locator('#tileSize')).to_be_focused()
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'image-only-grid-error-390.png'))
        page.locator('#tileSize').fill('8');page.locator('#applyLegacyGrid').click()
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        expect(page.locator('#cellDraftNotice')).to_be_visible()
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        page.locator('#applyCellBtn').click()
        saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['encounter_rate'],37)
        self.assertEqual(saved['tileset'],'grid.png')

    def zoom_to(self, value):
        self.page.locator('#zoom').fill(str(value));self.page.locator('#zoom').press('Tab')

    def map_point(self, x, y):
        canvas=self.page.locator('#mapCanvas');canvas.scroll_into_view_if_needed()
        return canvas.evaluate('''(e,p)=>{const r=e.getBoundingClientRect();return {x:r.x+e.clientLeft+(p[0]+.5)*state.tileset.tileSize*state.ui.zoom*e.clientWidth/e.width,y:r.y+e.clientTop+(p[1]+.5)*state.tileset.tileHeight*state.ui.zoom*e.clientHeight/e.height};}''',[x,y])

    def test_51_invalid_zoom_keeps_last_picture_and_is_not_a_saved_map_edit(self):
        self.open('index.html');page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        saved=self.download_gameplay_json();picture=page.locator('#mapCanvas').evaluate('e=>e.toDataURL()')
        for value in ['', '0', '-1', '8.1', '999999999999999999999']:
            with self.subTest(value=value):
                self.zoom_to(value)
                expect(page.locator('#zoom')).to_have_attribute('aria-invalid','true')
                expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','error')
                self.assertEqual(page.evaluate('state.ui.zoom'),2)
                self.assertEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),picture)
                self.assertEqual(page.evaluate('structuredClone(state.map)'),saved)
                self.assertFalse(page.evaluate('hasUnsavedMapWork()'))
        page.locator('#restoreMapZoom').click();expect(page.locator('#zoom')).to_have_value('2')
        page.locator('#zoom').fill('3.5')
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','pending')
        self.assertEqual(page.evaluate('state.ui.zoom'),2)
        page.locator('#zoom').press('Escape');expect(page.locator('#zoom')).to_have_value('2')
        self.zoom_to('1.5')
        self.assertEqual(page.evaluate('[state.ui.zoom,mapCanvas.width,mapCanvas.height]'),[1.5,384,288])
        self.assertEqual(self.download_gameplay_json(),saved)

    def test_52_oversized_zoom_does_not_allocate_or_replace_a_valid_view(self):
        self.open('index.html');page=self.page
        page.locator('#mapWidth').fill('64');page.locator('#mapHeight').fill('64');page.locator('#resizeMapBtn').click()
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','ready')
        before=self.download_gameplay_json()
        self.zoom_to('3')
        expect(page.locator('#mapViewStatus')).to_contain_text('表示が大きすぎます')
        self.assertEqual(page.evaluate('[state.ui.zoom,mapCanvas.width,mapCanvas.height]'),[2,2048,2048])
        expect(page.locator('#mapCanvas')).to_be_visible()
        page.locator('#fitMapView').click()
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(self.download_gameplay_json(),before)

    def test_53_large_material_blocks_only_the_picture_and_recovers_at_390(self):
        self.open('index.html');page=self.page
        expect(page.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        cells=page.evaluate('structuredClone(state.map.cells)')
        # Observe actual assignments: a rejected Canvas allocation must never occur.
        page.evaluate('''() => {window.mapAllocations=[];for(const key of ['width','height']) {const descriptor=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key);Object.defineProperty(mapCanvas,key,{get(){return descriptor.get.call(this);},set(value){window.mapAllocations.push([key,value]);if(value>4096)throw new Error('unsafe map allocation');descriptor.set.call(this,value);},configurable:true});}}''')
        page.locator('#tileSize').fill('256');self.upload_grid_image(self.grid_image(256,256),'large-tile.png')
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','blocked')
        expect(page.locator('#mapCanvas')).to_be_hidden();expect(page.locator('#toolPaint')).to_be_disabled()
        self.assertEqual(page.evaluate('[mapCanvas.width,mapCanvas.height]'),[1,1])
        self.assertEqual(page.evaluate('structuredClone(state.map.cells)'),cells)
        before=self.download_gameplay_json()
        self.assertEqual(before['tileset'],'large-tile.png')
        page.set_viewport_size({'width':390,'height':844})
        button=page.locator('#fitMapView');button.scroll_into_view_if_needed();box=button.bounding_box()
        self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertGreaterEqual(box['y'],0);self.assertLessEqual(box['y']+box['height'],844)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'map-view-recovery-390.png'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#mapCanvas')).to_be_visible();expect(page.locator('#toolPaint')).to_be_enabled()
        self.assertTrue(page.evaluate('mapCanvas.width<=4096&&mapCanvas.height<=4096&&mapCanvas.width*mapCanvas.height<=4194304'))
        self.assertEqual(self.download_gameplay_json(),before)

    def test_54_fractional_zoom_and_css_scaling_paint_and_rectangle_hit_visible_cells(self):
        self.open('index.html');page=self.page
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        self.zoom_to('.5')
        page.locator('#tilesetCanvas').click(position={'x':220,'y':60})
        self.assertEqual(page.evaluate('state.ui.currentTileId'),1)
        page.locator('#mapCanvas').evaluate('e=>{e.style.width=(e.width*.75)+"px";e.style.height=(e.height*.75)+"px";}')
        page.locator('#toolPaint').click();point=self.map_point(1,1);page.mouse.click(point['x'],point['y'])
        self.assertEqual(page.evaluate('state.map.cells.find(c=>c.x===1&&c.y===1).tile_id'),1)
        self.assertEqual(page.locator('#cell_x').input_value(),'1');self.assertEqual(page.locator('#cell_y').input_value(),'1')
        page.locator('#toolRect').click();start=self.map_point(3,2);end=self.map_point(5,4)
        page.mouse.move(start['x'],start['y']);page.mouse.down();page.mouse.move(end['x'],end['y'],steps=3);page.mouse.up()
        saved=self.download_gameplay_json()
        painted={(c['x'],c['y']) for c in saved['cells'] if c['tile_id']==1}
        self.assertEqual(painted,{(1,1)}|{(x,y) for x in range(3,6) for y in range(2,5)})
        self.upload_map(saved,'fractional-map.json');self.assertEqual(self.download_gameplay_json(),saved)

    def test_55_zoom_and_grid_keep_pending_settings_and_large_map_reload_keeps_data(self):
        self.draft_cell();page=self.page
        before=page.evaluate('structuredClone(state.map)')
        page.locator('#zoom').fill('');page.locator('#showGrid').uncheck()
        expect(page.locator('#zoom')).to_have_value('');expect(page.locator('#zoom')).to_have_attribute('aria-invalid','true')
        self.assertEqual(page.evaluate('state.ui.zoom'),2)
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        page.locator('#restoreMapZoom').click();self.zoom_to('.5')
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        page.locator('#applyCellBtn').click();saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['encounter_rate'],37)
        # A file can change map dimensions without using the resize controls.
        large=dict(saved,width=128,height=128)
        large['cells']=[dict(saved['cells'][0],x=x,y=y) for y in range(128) for x in range(128)]
        self.zoom_to('2');self.upload_map(large,'large-map.json')
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','blocked')
        self.assertEqual(self.download_gameplay_json(),large)
        page.locator('#fitMapView').click()
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','ready')
        self.assertEqual(self.download_gameplay_json(),large)

    def missing_picture_map(self, width=4, height=3):
        data=self.download_gameplay_json()
        data.update(width=width,height=height,start_position={'x':0,'y':0,'facing':'S'})
        data['cells']=[{'x':x,'y':y,'tile_id':0,'terrain':'grass','passable':True} for y in range(height) for x in range(width)]
        return data

    def test_56_missing_image_tiles_explain_preserve_paint_save_and_reopen(self):
        self.open('index.html');page=self.page;image=self.grid_image()
        self.upload_grid_image(image)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        data=self.missing_picture_map();cell=data['cells'][6]
        cell.update(tile_id=2,passable=False,event={'type':'quest_flag','flag_id':'missing_picture','value':False})
        self.upload_map(data,'missing-image.json')
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('1マス')
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('絵番号：2')
        self.assertEqual(self.download_gameplay_json(),data)
        self.assertEqual(page.locator('#mapCanvas').evaluate('e=>Array.from(e.getContext("2d").getImageData(69,42,1,1).data)'),[97,59,128,255])
        page.locator('#nextMissingTile').click()
        expect(page.locator('#cell_x')).to_have_value('2');expect(page.locator('#cell_y')).to_have_value('1')
        expect(page.locator('#selectedTileProblem')).to_contain_text('反映済みの絵番号 2')
        page.screenshot(path=str(OUT/'missing-image-tile-guidance.png'),full_page=True)
        page.locator('#toolPaint').click();point=self.map_point(2,1);page.mouse.click(point['x'],point['y'])
        expect(page.locator('#mapTileProblems')).to_be_hidden();expect(page.locator('#selectedTileProblem')).to_be_hidden()
        fixed=self.download_gameplay_json();cell['tile_id']=0
        self.assertEqual(fixed,data)
        page.reload(wait_until='networkidle');self.upload_map(fixed,'fixed-picture.json')
        expect(page.locator('#mapTileProblems')).to_be_hidden()  # material is not loaded yet
        self.upload_grid_image(image);expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#mapTileProblems')).to_be_hidden();self.assertEqual(self.download_gameplay_json(),fixed)

    def test_57_sparse_manifest_waits_for_png_and_explains_only_missing_ids(self):
        self.open('index.html');page=self.page;doc,atlas=self.local_material_fixture()
        doc['tiles']=[t for t in doc['tiles'] if t['id'] in [0,2]];doc['animations']=[];doc['autotiles']=[]
        self.upload_local_definition(doc)
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','waiting')
        data=self.missing_picture_map();data['cells'][5]['tile_id']=1;data['cells'][6]['tile_id']=2
        self.upload_map(data,'sparse-pictures.json')
        expect(page.locator('#mapTileProblems')).to_be_hidden()
        self.upload_local_png(atlas)
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('1マス')
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('絵番号：1。')
        expect(page.locator('#tilesetModeStatus')).to_contain_text('見つからない絵があります')
        self.assertEqual(self.download_gameplay_json(),data)
        page.locator('#nextMissingTile').click()
        expect(page.locator('#selectedTileProblem')).to_contain_text('反映済みの絵番号 1')
        page.locator('#cell_tile_id').fill('2')
        expect(page.locator('#selectedTileProblem')).to_contain_text('反映済みの絵番号 1')
        page.locator('#applyCellBtn').click()
        expect(page.locator('#mapTileProblems')).to_be_hidden()
        expect(page.locator('#tilesetModeStatus')).to_contain_text('すべて揃っています')
        data['cells'][5].update(tile_id=2,encounter_rate=0,damage_per_step=0)
        fixed=self.download_gameplay_json();self.assertEqual(fixed,data)
        self.upload_map(fixed,'fixed-sparse.json');expect(page.locator('#mapTileProblems')).to_be_hidden()

    def test_58_missing_tile_navigation_cycles_and_preserves_unapplied_settings(self):
        self.open('index.html');page=self.page;self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        data=self.missing_picture_map()
        for i in [1,6,10]:data['cells'][i]['tile_id']=3
        data['cells'].reverse();self.upload_map(data,'unordered-pictures.json')
        page.locator('#nextMissingTile').click()
        self.assertEqual(page.evaluate('[state.ui.selectedCell.x,state.ui.selectedCell.y]'),[1,0])
        page.locator('#cell_encounter_rate').fill('37')
        page.locator('#nextMissingTile').click()
        expect(page.locator('#cellDraftMessage')).to_contain_text('移動を止めました')
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(page.evaluate('structuredClone(state.map)'),data)
        page.locator('#applyCellBtn').click()
        for point in [[2,1],[2,2],[1,0]]:
            page.locator('#nextMissingTile').click()
            self.assertEqual(page.evaluate('[state.ui.selectedCell.x,state.ui.selectedCell.y]'),point)
        saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,0))['encounter_rate'],37)
        self.assertEqual([c['tile_id'] for c in saved['cells']],[c['tile_id'] for c in data['cells']])

    def test_59_restoring_grid_or_image_clears_missing_warning_without_changing_map(self):
        self.open('index.html');page=self.page;self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        data=self.missing_picture_map();data['cells'][5]['tile_id']=3
        self.upload_map(data,'restore-pictures.json')
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('1マス')
        page.locator('#tileSize').fill('8');page.locator('#applyLegacyGrid').click()
        expect(page.locator('#mapTileProblems')).to_be_hidden();self.assertEqual(self.download_gameplay_json(),data)
        page.locator('#tileSize').fill('16');page.locator('#applyLegacyGrid').click()
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('1マス')
        self.upload_grid_image(self.grid_image(64,16))
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        expect(page.locator('#mapTileProblems')).to_be_hidden();self.assertEqual(self.download_gameplay_json(),data)
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('1マス')
        page.locator('#tilesetPath').fill('other-picture.png');page.locator('#tilesetPath').press('Tab')
        expect(page.locator('#mapTileProblems')).to_be_hidden();expect(page.locator('#mapTilesetHelp')).to_be_visible()
        self.assertEqual(page.evaluate('structuredClone(state.map.cells)'),data['cells'])

    def test_60_missing_tile_jump_reveals_actual_target_at_390px(self):
        self.open('index.html');page=self.page;page.set_viewport_size({'width':390,'height':844})
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        data=self.missing_picture_map(64,64);data['cells'][55*64+60]['tile_id']=99
        self.upload_map(data,'far-missing-picture.json')
        button=page.locator('#nextMissingTile');button.scroll_into_view_if_needed()
        box=button.bounding_box();self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        self.assertEqual(page.evaluate('[state.ui.selectedCell.x,state.ui.selectedCell.y]'),[60,55])
        target=page.locator('#mapCanvas').evaluate('''e=>{const r=e.getBoundingClientRect(),x=r.x+e.clientLeft+60.5*32*e.clientWidth/e.width,y=r.y+e.clientTop+55.5*32*e.clientHeight/e.height;
            return {x,y,visible:document.elementFromPoint(x,y)===e,toolsBottom:document.getElementById('mapTools').getBoundingClientRect().bottom};}''')
        self.assertTrue(target['visible'],target);self.assertGreater(target['y'],target['toolsBottom'])
        self.assertLess(target['y'],844);self.assertLess(target['x'],390)
        page.screenshot(path=str(OUT/'missing-tile-target-390.png'),full_page=False)
        self.assertEqual(page.evaluate('structuredClone(state.map)'),data)

    def test_61_required_cell_numbers_never_turn_empty_input_into_zero(self):
        self.draft_cell();page=self.page
        page.locator('#cell_tile_id').fill('1');page.locator('#cell_damage_per_step').fill('9')
        page.locator('#cell_passable').select_option('false');page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('keep_numeric_test');page.locator('#value').select_option('false')
        page.locator('#applyCellBtn').click();before=self.download_gameplay_json()
        page.locator('#cell_encounter_zone').fill('new_zone')
        downloads=[];page.on('download',lambda d:downloads.append(d))
        for field,value in [('cell_tile_id','1'),('cell_encounter_rate','37'),('cell_damage_per_step','9')]:
            page.locator('#'+field).fill('');page.locator('#applyCellBtn').click()
            expect(page.locator('#cellInputErrors button[data-field="'+field+'"]')).to_contain_text('入力必須')
            expect(page.locator('#'+field)).to_have_attribute('aria-invalid','true')
            page.locator('#exportJsonBtn').click()
            expect(page.locator('#'+field)).to_have_value('')
            expect(page.locator('#cell_encounter_zone')).to_have_value('new_zone')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            self.assertEqual(downloads,[])
            page.locator('#'+field).fill(value)
            expect(page.locator('#cellInputErrors')).to_be_hidden()
        page.locator('#applyCellDraftBtn').click();saved=self.download_gameplay_json()
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertEqual([cell['tile_id'],cell['encounter_rate'],cell['damage_per_step'],cell['encounter_zone']],[1,37,9,'new_zone'])
        self.assertFalse(cell['passable']);self.assertEqual(cell['event'],{'type':'quest_flag','flag_id':'keep_numeric_test','value':False})
        self.upload_map(saved,'valid-numeric-settings.json');self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),saved)

    def test_62_cell_number_bounds_and_numeric_notation_save_exact_values(self):
        self.draft_cell();page=self.page;page.locator('#applyCellBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        for field,value in [('cell_tile_id','9007199254740992'),('cell_damage_per_step','-1'),('cell_damage_per_step','1.5'),('cell_damage_per_step','1.0000000000000001'),('cell_encounter_rate','256')]:
            old=page.locator('#'+field).input_value();page.locator('#'+field).fill(value);page.locator('#applyCellBtn').click()
            expect(page.locator('#cellInputErrors button[data-field="'+field+'"]')).to_be_visible()
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            expect(page.locator('#'+field)).to_have_value(value);page.locator('#'+field).fill(old)
        page.locator('#cell_tile_id').fill('1e0');page.locator('#cell_encounter_rate').fill('1e2');page.locator('#cell_damage_per_step').fill('1e3')
        page.locator('#applyCellBtn').click();saved=self.download_gameplay_json()
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertEqual([cell['tile_id'],cell['encounter_rate'],cell['damage_per_step']],[1,100,1000])
        self.upload_map(saved,'full-numeric-values.json')
        point=self.map_point(1,1);page.mouse.click(point['x'],point['y'])
        expect(page.locator('#cell_tile_id')).to_have_value('1');expect(page.locator('#cell_encounter_rate')).to_have_value('100');expect(page.locator('#cell_damage_per_step')).to_have_value('1000')

    def test_63_event_coordinates_and_prices_require_input_and_accept_explicit_zero(self):
        self.open('index.html');page=self.page
        for x,event_type in enumerate(['stairs','warp','inn','healer'],1):
            point=self.map_point(x,1);page.mouse.click(point['x'],point['y'])
            before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
            page.locator('#cell_event_type').select_option(event_type)
            ids=['to_x','to_y'] if event_type in ['stairs','warp'] else ['price']
            if len(ids)==2:page.locator('#to_map').fill('destination')
            page.locator('#applyCellBtn').click()
            for field in ids:
                expect(page.locator('#cellInputErrors button[data-field="'+field+'"]')).to_contain_text('入力必須')
                expect(page.locator('#'+field)).to_have_value('')
            self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
            for field in ids:page.locator('#'+field).fill('0')
            page.locator('#applyCellDraftBtn').click();expect(page.locator('#cellInputErrors')).to_be_hidden()
        saved=self.download_gameplay_json();self.upload_map(saved,'zero-event-values.json')
        for x,event_type in enumerate(['stairs','warp','inn','healer'],1):
            cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(x,1))
            expected={'type':event_type,'to_map':'destination','to_x':0,'to_y':0} if event_type in ['stairs','warp'] else {'type':event_type,'price':0}
            self.assertEqual(cell['event'],expected)
            point=self.map_point(x,1);page.mouse.click(point['x'],point['y'])
            expect(page.locator('#cell_event_type')).to_have_value(event_type)
            for field in (['to_x','to_y'] if x<3 else ['price']):expect(page.locator('#'+field)).to_have_value('0')

    def test_64_optional_chest_money_distinguishes_empty_zero_and_amount(self):
        self.open('index.html');page=self.page;point=self.map_point(1,1);page.mouse.click(point['x'],point['y'])
        page.locator('#cell_event_type').select_option('chest');page.locator('#item_id').fill('herb');page.locator('#flag_id').fill('opened')
        expect(page.locator('#goldHelp')).to_contain_text('空欄でお金の指定を省略')
        page.locator('#applyCellBtn').click()
        def saved_event():return next(c for c in self.download_gameplay_json()['cells'] if (c['x'],c['y'])==(1,1))['event']
        self.assertEqual(saved_event(),{'type':'chest','item_id':'herb','flag_id':'opened'})
        page.locator('#gold').fill('0');page.locator('#applyCellBtn').click();self.assertEqual(saved_event()['gold'],0)
        page.locator('#gold').fill('2e2');page.locator('#applyCellBtn').click();self.assertEqual(saved_event()['gold'],200)
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#gold').fill('-1');page.locator('#applyCellBtn').click()
        expect(page.locator('#cellInputErrors button[data-field="gold"]')).to_contain_text('整数')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#gold').fill('');page.locator('#applyCellDraftBtn').click();saved=self.download_gameplay_json()
        event=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['event'];self.assertNotIn('gold',event)
        self.upload_map(saved,'optional-money.json');point=self.map_point(1,1);page.mouse.click(point['x'],point['y'])
        expect(page.locator('#gold')).to_have_value('');expect(page.locator('#item_id')).to_have_value('herb');expect(page.locator('#flag_id')).to_have_value('opened')

    def test_65_numeric_error_link_reveals_real_input_at_390px(self):
        self.draft_cell();page=self.page;page.set_viewport_size({'width':390,'height':844})
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#cell_damage_per_step').fill('');page.locator('#applyCellBtn').click()
        page.locator('#cellSettings').evaluate('e=>e.closest("details").open=false')
        button=page.locator('#cellInputErrors button[data-field="cell_damage_per_step"]');button.scroll_into_view_if_needed()
        box=button.bounding_box();self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.screenshot(path=str(OUT/'cell-number-error-390.png'),full_page=False)
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        field=page.locator('#cell_damage_per_step');expect(field).to_be_focused();expect(field).to_have_value('')
        self.assertTrue(field.evaluate('e=>{const r=e.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}'))
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        page.screenshot(path=str(OUT/'cell-number-correction-390.png'),full_page=False)
        field.fill('0');page.locator('#applyCellBtn').click()
        expect(page.locator('#cellInputErrors')).to_be_hidden();saved=self.download_gameplay_json()
        self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['encounter_rate'],37)

    def test_66_error_list_tracks_event_changes_and_discard_restores_settings(self):
        self.draft_cell();page=self.page;page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('keep_flag');page.locator('#value').select_option('false');page.locator('#applyCellBtn').click()
        before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#cell_tile_id').fill('');page.locator('#cell_encounter_rate').fill('');page.locator('#cell_damage_per_step').fill('')
        page.locator('#cell_event_type').select_option('chest');page.locator('#gold').fill('-1');page.locator('#applyCellBtn').click()
        expect(page.locator('#cellInputErrors button')).to_have_count(4)
        page.locator('#cell_event_type').select_option('inn')
        expect(page.locator('#cellInputErrors button[data-field="gold"]')).to_have_count(0)
        expect(page.locator('#cellInputErrors button[data-field="price"]')).to_have_count(1)
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#discardCellDraftBtn').click()
        expect(page.locator('#cellInputErrors')).to_be_hidden();expect(page.locator('#cellSettings [aria-invalid="true"]')).to_have_count(0)
        expect(page.locator('#cell_event_type')).to_have_value('quest_flag');expect(page.locator('#value')).to_have_value('false')
        self.assertEqual(self.download_gameplay_json(),before)
        point=self.map_point(2,1);page.mouse.click(point['x'],point['y'])
        expect(page.locator('#cellInputErrors')).to_be_hidden();expect(page.locator('#cell_x')).to_have_value('2')

    def test_67_event_type_round_trip_restores_applied_values_and_clear_is_reversible(self):
        self.draft_cell();page=self.page
        page.locator('#cell_event_type').select_option('chest');page.locator('#item_id').fill('herb')
        page.locator('#gold').fill('0');page.locator('#flag_id').fill('opened');page.locator('#cell_passable').select_option('false')
        page.locator('#applyCellBtn').click();before=self.download_gameplay_json()
        page.evaluate('window.originalGold=document.getElementById("gold")')
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('')
        page.locator('#cell_event_type').select_option('chest')
        expect(page.locator('#item_id')).to_have_value('herb');expect(page.locator('#gold')).to_have_value('0');expect(page.locator('#flag_id')).to_have_value('opened')
        self.assertTrue(page.evaluate('window.originalGold===document.getElementById("gold")'))
        self.assertFalse(page.evaluate('hasCellDraft()'));expect(page.locator('#cellDraftNotice')).to_be_hidden()
        page.locator('#clearCellEventBtn').click()
        expect(page.locator('#cellEventStatus')).to_contain_text('反映すると、このマスの仕掛けを消します')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#cell_event_type').select_option('chest')
        expect(page.locator('#gold')).to_have_value('0');self.assertFalse(page.evaluate('hasCellDraft()'))
        self.assertEqual(self.download_gameplay_json(),before)

    def test_68_event_drafts_keep_raw_values_and_only_current_kind_is_applied(self):
        self.draft_cell();page=self.page;before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#cell_encounter_zone').fill('working')
        page.locator('#cell_event_type').select_option('chest');page.locator('#item_id').fill('draft_herb');page.locator('#gold').fill('1.5');page.locator('#flag_id').fill('chest_flag')
        page.locator('#applyCellBtn').click();expect(page.locator('#gold')).to_have_attribute('aria-invalid','true')
        page.locator('#cell_event_type').select_option('quest_flag');expect(page.locator('#flag_id')).to_have_value('')
        page.locator('#flag_id').fill('quest_flag');page.locator('#value').select_option('false')
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('0')
        page.locator('#cell_event_type').select_option('healer');expect(page.locator('#price')).to_have_value('');page.locator('#price').fill('25')
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('0')
        page.locator('#cell_event_type').select_option('quest_flag');expect(page.locator('#flag_id')).to_have_value('quest_flag');expect(page.locator('#value')).to_have_value('false')
        page.locator('#cell_event_type').select_option('chest')
        expect(page.locator('#gold')).to_have_value('1.5');expect(page.locator('#gold')).to_have_attribute('aria-invalid','true');expect(page.locator('#flag_id')).to_have_value('chest_flag')
        expect(page.locator('#cell_encounter_zone')).to_have_value('working');expect(page.locator('#cell_encounter_rate')).to_have_value('37')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#gold').fill('0');page.locator('#applyCellDraftBtn').click()
        expect(page.locator('#cellEventDraftNotice')).to_be_hidden();saved=self.download_gameplay_json()
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))
        self.assertEqual(cell['event'],{'type':'chest','item_id':'draft_herb','gold':0,'flag_id':'chest_flag'})
        self.assertEqual([cell['encounter_zone'],cell['encounter_rate']],['working',37])
        page.locator('#cell_event_type').select_option('quest_flag');expect(page.locator('#flag_id')).to_have_value('');expect(page.locator('#value')).to_have_value('true')
        page.locator('#discardCellDraftBtn').click();self.upload_map(saved,'current-event-only.json')
        point=self.map_point(1,1);page.mouse.click(point['x'],point['y']);page.locator('#cell_event_type').select_option('inn')
        expect(page.locator('#price')).to_have_value('')

    def test_69_hidden_event_edits_block_save_navigation_and_replacement_until_resolved(self):
        self.draft_cell();page=self.page;page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#flag_id').fill('original_flag');page.locator('#value').select_option('false');page.locator('#applyCellBtn').click()
        before=self.download_gameplay_json();page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('71')
        page.locator('#cell_event_type').select_option('quest_flag')
        self.assertTrue(page.evaluate('cellFormSnapshot()===cellFormBaseline'))
        self.assertTrue(page.evaluate('hasCellDraft()&&hasUnsavedMapWork()'))
        expect(page.locator('#cellEventDraftMessage')).to_contain_text('宿屋')
        downloads=[];page.on('download',lambda d:downloads.append(d));page.locator('#exportJsonBtn').click()
        point=self.map_point(2,1);page.mouse.click(point['x'],point['y']);page.locator('#newMapBtn').click()
        self.assertEqual(downloads,[]);expect(page.locator('#cell_x')).to_have_value('1');expect(page.locator('#value')).to_have_value('false')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#discardCellDraftBtn').click();expect(page.locator('#cellEventDraftNotice')).to_be_hidden()
        self.assertFalse(page.evaluate('hasCellDraft()'));self.assertEqual(self.download_gameplay_json(),before)
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('')

    def test_70_event_drafts_do_not_leak_to_another_cell_or_reopened_map(self):
        self.open('index.html');page=self.page;data=self.missing_picture_map()
        data['cells'][5]['event']={'type':'chest','item_id':'first','gold':0};data['cells'][6]['event']={'type':'chest','item_id':'second','gold':99}
        self.upload_map(data,'two-event-cells.json')
        point=self.map_point(1,1);page.mouse.click(point['x'],point['y'])
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('19');page.locator('#cell_event_type').select_option('chest')
        page.locator('#discardCellDraftBtn').click()
        point=self.map_point(2,1);page.mouse.click(point['x'],point['y'])
        expect(page.locator('#item_id')).to_have_value('second');expect(page.locator('#gold')).to_have_value('99')
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('');page.locator('#price').fill('0');page.locator('#applyCellBtn').click()
        point=self.map_point(1,1);page.mouse.click(point['x'],point['y']);expect(page.locator('#item_id')).to_have_value('first')
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('');page.locator('#discardCellDraftBtn').click()
        saved=self.download_gameplay_json();self.assertEqual(saved['cells'][5]['event'],data['cells'][5]['event']);self.assertEqual(saved['cells'][6]['event'],{'type':'inn','price':0})
        page.reload(wait_until='networkidle');self.upload_map(saved,'reopened-events.json')
        point=self.map_point(1,1);page.mouse.click(point['x'],point['y']);page.locator('#cell_event_type').select_option('inn')
        expect(page.locator('#price')).to_have_value('');expect(page.locator('#cellEventDraftNotice')).to_be_hidden()

    def test_71_incomplete_numeric_event_input_survives_switching_without_conversion(self):
        self.draft_cell();page=self.page;page.locator('#applyCellBtn').click();before=page.evaluate('JSON.parse(JSON.stringify(state.map))')
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').press_sequentially('1e')
        self.assertTrue(page.locator('#price').evaluate('e=>e.validity.badInput'))
        page.evaluate('window.incompletePrice=document.getElementById("price")')
        page.locator('#cell_event_type').select_option('chest')
        expect(page.locator('#cellEventDraftMessage')).to_contain_text('宿屋')
        page.locator('#cell_event_type').select_option('inn')
        self.assertTrue(page.evaluate('window.incompletePrice===document.getElementById("price")'))
        self.assertTrue(page.locator('#price').evaluate('e=>e.validity.badInput'))
        page.locator('#applyCellBtn').click();expect(page.locator('#cellInputErrors button[data-field="price"]')).to_be_visible()
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#cell_event_type').select_option('chest');page.locator('#item_id').fill('herb')
        page.locator('#applyCellDraftBtn').click();expect(page.locator('#cellInputErrors')).to_be_hidden()
        saved=self.download_gameplay_json();self.assertEqual(next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1))['event'],{'type':'chest','item_id':'herb'})

    def test_72_event_draft_return_button_and_clear_are_usable_at_390px(self):
        self.draft_cell();page=self.page;page.locator('#cell_event_type').select_option('chest');page.locator('#item_id').fill('herb');page.locator('#gold').fill('0');page.locator('#applyCellBtn').click()
        before=self.download_gameplay_json();page.set_viewport_size({'width':390,'height':844})
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('25');page.locator('#cell_event_type').select_option('chest')
        button=page.locator('#cellEventDraftChoices button[data-event-type="inn"]');button.scroll_into_view_if_needed()
        box=button.bounding_box();self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.screenshot(path=str(OUT/'event-draft-notice-390.png'),full_page=False)
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        select=page.locator('#cell_event_type');expect(select).to_be_focused();expect(select).to_have_value('inn');expect(page.locator('#price')).to_have_value('25')
        self.assertTrue(select.evaluate('e=>{const r=e.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}'))
        page.screenshot(path=str(OUT/'event-draft-restored-390.png'),full_page=False)
        page.locator('#clearCellEventBtn').click();expect(page.locator('#cellEventStatus')).to_contain_text('仕掛けを消します')
        self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),before)
        page.locator('#cellEventDraftChoices button[data-event-type="inn"]').click();expect(page.locator('#price')).to_have_value('25')
        page.locator('#clearCellEventBtn').click();page.locator('#applyCellBtn').click()
        expect(page.locator('#cellEventDraftNotice')).to_be_hidden();saved=self.download_gameplay_json()
        cell=next(c for c in saved['cells'] if (c['x'],c['y'])==(1,1));self.assertNotIn('event',cell);self.assertEqual(cell['encounter_rate'],37)
        self.upload_map(saved,'cleared-event.json');self.assertEqual(page.evaluate('JSON.parse(JSON.stringify(state.map))'),saved)

    def event_marker_map(self):
        self.open('index.html');page=self.page
        self.upload_grid_image(self.grid_image())
        expect(page.locator('#localTilesetStatus')).to_have_attribute('data-state','ready')
        data=self.missing_picture_map()
        events=[{'type':'npc','npc_id':'guard','dialog_id':'hello'},
                {'type':'chest','gold':0}, {'type':'sign','text_id':'notice'},
                {'type':'door','requires_item':'magic_key'},
                {'type':'stairs','to_map':'town','to_x':0,'to_y':0},
                {'type':'warp','to_map':'town','to_x':1,'to_y':1},
                {'type':'boss','battle_id':'dragon'}, {'type':'inn','price':0},
                {'type':'shop','shop_id':'tools'}, {'type':'healer','price':25},
                {'type':'quest_flag','flag_id':'gate','value':False}]
        for cell,event in zip(data['cells'],events):cell['event']=event
        self.upload_map(data,'event-markers.json')
        expect(page.locator('#mapEventStatus')).to_contain_text('11か所')
        return self.download_gameplay_json()

    def test_73_all_event_types_draw_only_corner_marks_and_toggle_keeps_saved_data(self):
        saved=self.event_marker_map();page=self.page
        expect(page.locator('#showEvents')).to_be_checked()
        page.locator('#mapEventLegendDetails summary').click()
        expect(page.locator('#mapEventLegend > span')).to_have_count(11)
        self.assertEqual(page.locator('#mapEventLegend b').all_text_contents(),list('人宝看扉階移敵宿店回旗'))
        page.evaluate('window.markedPixels=mapCtx.getImageData(0,0,mapCanvas.width,mapCanvas.height).data')
        page.locator('#showEvents').uncheck()
        report=page.evaluate('''() => {
            const plain=mapCtx.getImageData(0,0,mapCanvas.width,mapCanvas.height).data,counts=Array(12).fill(0);let outside=0;
            for(let y=0;y<mapCanvas.height;y++)for(let x=0;x<mapCanvas.width;x++){
                const i=(y*mapCanvas.width+x)*4;
                if(plain.slice(i,i+4).some((v,k)=>v!==window.markedPixels[i+k])){
                    counts[Math.floor(y/32)*4+Math.floor(x/32)]++;
                    if(x%32<16||x%32>29||y%32<2||y%32>15)outside++;
                }
            }return {counts,outside};}''')
        self.assertTrue(all(n>0 for n in report['counts'][:11]));self.assertEqual(report['counts'][11],0);self.assertEqual(report['outside'],0)
        expect(page.locator('#mapEventStatus')).to_contain_text('仕掛けの設定は残っています')
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','exported')
        self.assertEqual(self.download_gameplay_json(),saved)
        page.locator('#showEvents').check()
        self.assertTrue(page.evaluate('mapCtx.getImageData(0,0,mapCanvas.width,mapCanvas.height).data.every((v,i)=>v===window.markedPixels[i])'))
        page.locator('#mapEventGuide').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT/'event-markers-desktop.png'),full_page=False)
        self.upload_map(saved,'event-markers-reopened.json')
        expect(page.locator('#mapEventStatus')).to_contain_text('11か所');self.assertEqual(self.download_gameplay_json(),saved)

    def test_74_event_marks_change_only_after_apply_and_clear_and_discard_are_distinct(self):
        saved=self.event_marker_map();page=self.page;point=self.map_point(1,0);page.mouse.click(point['x'],point['y'])
        picture=page.locator('#mapCanvas').evaluate('e=>e.toDataURL()')
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('44')
        self.assertEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),picture)
        page.locator('#applyCellBtn').click()
        self.assertNotEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),picture)
        applied=page.locator('#mapCanvas').evaluate('e=>e.toDataURL()')
        self.assertEqual(page.evaluate('state.map.cells[1].event'),{'type':'inn','price':44})
        page.locator('#clearCellEventBtn').click()
        self.assertEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),applied)
        page.locator('#discardCellDraftBtn').click()
        expect(page.locator('#cell_event_type')).to_have_value('inn');self.assertEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),applied)
        page.locator('#clearCellEventBtn').click();page.locator('#applyCellBtn').click()
        expect(page.locator('#mapEventStatus')).to_contain_text('10か所')
        self.assertNotEqual(page.locator('#mapCanvas').evaluate('e=>e.toDataURL()'),applied)
        result=self.download_gameplay_json();self.assertNotIn('event',result['cells'][1]);self.assertEqual(result['cells'][1]['tile_id'],saved['cells'][1]['tile_id'])
        self.upload_map(result,'event-removed.json');expect(page.locator('#mapEventStatus')).to_contain_text('10か所')

    def test_75_event_visibility_keeps_hidden_drafts_and_pending_save_guard(self):
        saved=self.event_marker_map();page=self.page;point=self.map_point(2,2);page.mouse.click(point['x'],point['y'])
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('77')
        page.locator('#cell_event_type').select_option('quest_flag')
        before=page.evaluate('structuredClone(state.map)')
        page.locator('#showEvents').uncheck();page.locator('#showEvents').check()
        expect(page.locator('#value')).to_have_value('false');expect(page.locator('#cellEventDraftMessage')).to_contain_text('宿屋')
        self.assertTrue(page.evaluate('hasCellDraft()'));self.assertEqual(page.evaluate('structuredClone(state.map)'),before)
        downloads=[];page.on('download',lambda d:downloads.append(d));page.locator('#exportJsonBtn').click();self.assertEqual(downloads,[])
        expect(page.locator('#cellDraftMessage')).to_contain_text('止めました')
        page.locator('#cellEventDraftChoices button[data-event-type="inn"]').click();expect(page.locator('#price')).to_have_value('77')
        page.locator('#discardCellDraftBtn').click();self.assertEqual(self.download_gameplay_json(),saved)

    def test_76_marked_cells_keep_correct_selection_and_paint_targets_when_scaled(self):
        saved=self.event_marker_map();page=self.page
        for zoom in [.125,.5,1,2,3.5,8]:
            with self.subTest(zoom=zoom):
                self.zoom_to(zoom)
                point=self.map_point(1,0);page.mouse.click(point['x'],point['y'])
                expect(page.locator('#cell_x')).to_have_value('1');expect(page.locator('#cell_y')).to_have_value('0')
                expect(page.locator('#cell_event_type')).to_have_value('chest')
                self.assertEqual(page.evaluate('structuredClone(state.map)'),saved)
        self.zoom_to(.5)
        page.locator('#mapCanvas').evaluate('e=>{e.style.width=(e.width*.75)+"px";e.style.height=(e.height*.75)+"px";}')
        page.locator('#tilesetCanvas').click(position={'x':220,'y':60})
        self.assertEqual(page.evaluate('state.ui.currentTileId'),1)
        page.locator('#toolPaint').click();point=self.map_point(1,0);page.mouse.click(point['x'],point['y'])
        page.locator('#toolRect').click();start=self.map_point(0,1);end=self.map_point(1,2)
        page.mouse.move(start['x'],start['y']);page.mouse.down();page.mouse.move(end['x'],end['y'],steps=3);page.mouse.up()
        result=self.download_gameplay_json()
        self.assertEqual({(c['x'],c['y']) for c in result['cells'] if c['tile_id']==1},{(1,0),(0,1),(1,1),(0,2),(1,2)})
        self.assertEqual([c.get('event') for c in result['cells']],[c.get('event') for c in saved['cells']])
        expect(page.locator('#mapEventStatus')).to_contain_text('11か所')

    def test_77_marks_coexist_with_missing_pictures_collision_damage_start_and_selection(self):
        saved=self.event_marker_map();page=self.page
        saved['cells'][0].update(tile_id=999,passable=False,damage_per_step=3)
        self.upload_map(saved,'overlapping-hints.json');point=self.map_point(0,0);page.mouse.click(point['x'],point['y'])
        # A mark must leave the center warning, blocked-path cross and outer selection/start frames intact.
        def samples():return page.evaluate('''() => [[16,16],[5,25],[1,15],[2,16],[31,31]].map(([x,y])=>Array.from(mapCtx.getImageData(x,y,1,1).data))''')
        marked=samples();page.locator('#showEvents').uncheck();self.assertEqual(samples(),marked)
        expect(page.locator('#mapTileProblemSummary')).to_contain_text('999')
        expect(page.locator('#cell_passable')).to_have_value('false');expect(page.locator('#cell_damage_per_step')).to_have_value('3')
        page.locator('#showEvents').check();self.assertEqual(samples(),marked)
        result=self.download_gameplay_json();self.assertEqual(result['cells'][0]['event'],saved['cells'][0]['event'])
        self.assertEqual(result['start_position'],saved['start_position'])

    def test_78_event_guide_toggle_and_marked_cell_are_reachable_at_390px(self):
        saved=self.event_marker_map();page=self.page;page.set_viewport_size({'width':390,'height':844})
        label=page.locator('label[for="showEvents"]');label.scroll_into_view_if_needed();box=label.bounding_box()
        self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertTrue(label.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2);expect(page.locator('#showEvents')).not_to_be_checked()
        page.locator('#showEvents').check();page.locator('#mapEventLegendDetails summary').click()
        page.locator('#mapEventGuide').scroll_into_view_if_needed()
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'event-markers-390.png'),full_page=False)
        page.locator('#mapCanvas').scroll_into_view_if_needed()
        point=page.locator('#mapCanvas').evaluate('''e=>{const r=e.getBoundingClientRect();return {x:r.x+e.clientLeft+58*e.clientWidth/e.width,y:r.y+e.clientTop+10*e.clientHeight/e.height};}''')
        self.assertTrue(page.evaluate('p=>document.elementFromPoint(p.x,p.y)===mapCanvas',point))
        page.mouse.click(point['x'],point['y']);expect(page.locator('#cell_x')).to_have_value('1');expect(page.locator('#cell_y')).to_have_value('0')
        expect(page.locator('#cell_event_type')).to_have_value('chest');self.assertEqual(self.download_gameplay_json(),saved)

    def event_list_button(self, x, y, action='settings'):
        return self.page.locator(f'#mapEventList button[data-x="{x}"][data-y="{y}"][data-event-action="{action}"]')

    def test_79_event_list_filters_kind_zero_coordinates_and_invalid_input_without_editing(self):
        saved=self.event_marker_map();page=self.page;page.locator('#mapEventBrowser summary').click()
        expect(page.locator('#mapEventList li')).to_have_count(11)
        page.locator('#mapEventTypeFilter').select_option('inn')
        expect(page.locator('#mapEventList li')).to_have_count(1);expect(self.event_list_button(3,1)).to_be_visible()
        page.locator('#clearMapEventSearch').click();page.locator('#mapEventXFilter').fill('０')
        expect(page.locator('#mapEventList li')).to_have_count(3)
        page.locator('#mapEventYFilter').fill('0');expect(page.locator('#mapEventList li')).to_have_count(1)
        expect(self.event_list_button(0,0)).to_be_visible()
        page.locator('#mapEventXFilter').fill('99');expect(page.locator('#mapEventListStatus')).to_contain_text('条件に合う仕掛けがありません')
        for value in ['-1','1.5','1e2','9007199254740992']:
            page.locator('#mapEventXFilter').fill(value);expect(page.locator('#mapEventListStatus')).to_have_attribute('data-state','error')
            expect(page.locator('#mapEventList li')).to_have_count(0)
        page.locator('#clearMapEventSearch').click();expect(page.locator('#mapEventList li')).to_have_count(11)
        expect(page.locator('#mapSaveStatus')).to_have_attribute('data-state','exported');self.assertEqual(self.download_gameplay_json(),saved)

    def test_80_event_list_pages_sorted_coordinates_and_clamps_after_map_shrink(self):
        self.open('index.html');page=self.page;data=self.missing_picture_map(12,5)
        for i,cell in enumerate(data['cells']):cell['event']={'type':'chest','gold':i}
        data['cells'].reverse();self.upload_map(data,'many-events.json');page.locator('#mapEventBrowser summary').click()
        expect(page.locator('#mapEventList li')).to_have_count(25);expect(page.locator('#mapEventListStatus')).to_contain_text('1〜25件')
        self.assertEqual(page.locator('#mapEventList li').evaluate_all('items=>items.map(e=>[+e.dataset.x,+e.dataset.y])'),[[i%12,i//12] for i in range(25)])
        page.locator('#mapEventNext').click();expect(page.locator('#mapEventListStatus')).to_contain_text('26〜50件')
        page.locator('#mapEventNext').click();expect(page.locator('#mapEventList li')).to_have_count(10);expect(page.locator('#mapEventNext')).to_be_disabled()
        self.event_list_button(11,4).click();expect(page.locator('#gold')).to_have_value('59');expect(page.locator('#cell_event_type')).to_be_focused()
        page.locator('#mapWidth').fill('3');page.locator('#mapHeight').fill('3')
        page.once('dialog',lambda dialog:dialog.accept());page.locator('#resizeMapBtn').click()
        expect(page.locator('#mapEventListStatus')).to_contain_text('1〜9件');expect(page.locator('#mapEventList li')).to_have_count(9)
        expect(page.locator('#mapEventPrevious')).to_be_disabled();expect(page.locator('#mapEventNext')).to_be_disabled()
        expect(page.locator('#openSelectedCellSettings')).to_be_disabled()
        result=self.download_gameplay_json();self.assertEqual(len(result['cells']),9)
        self.assertTrue(all(c['event']['gold']==c['y']*12+c['x'] for c in result['cells']))

    def test_81_event_list_navigation_keeps_hidden_drafts_until_explicit_discard(self):
        saved=self.event_marker_map();page=self.page;point=self.map_point(2,2);page.mouse.click(point['x'],point['y'])
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('77');page.locator('#cell_event_type').select_option('quest_flag')
        page.locator('#mapEventBrowser summary').click()
        for action in ['map','settings']:
            self.event_list_button(1,0,action).click()
            expect(page.locator('#cellDraftMessage')).to_contain_text('仕掛けの一覧からの移動を止めました')
            expect(page.locator('#cell_event_type')).to_have_value('quest_flag');expect(page.locator('#value')).to_have_value('false')
            self.assertEqual(page.evaluate('[state.ui.selectedCell.x,state.ui.selectedCell.y]'),[2,2])
        page.locator('#openSelectedCellSettings').click();expect(page.locator('#cell_event_type')).to_be_focused()
        page.locator('#cell_event_type').select_option('inn');expect(page.locator('#price')).to_have_value('77')
        page.locator('#discardCellDraftBtn').click();self.event_list_button(1,0).click()
        expect(page.locator('#cell_event_type')).to_be_focused();expect(page.locator('#cell_event_type')).to_have_value('chest')
        expect(page.locator('#gold')).to_have_value('0');self.assertEqual(self.download_gameplay_json(),saved)

    def test_82_event_list_tracks_apply_delete_and_reopened_map_and_keeps_live_buttons(self):
        saved=self.event_marker_map();page=self.page;page.locator('#mapEventBrowser summary').click()
        page.locator('#mapEventTypeFilter').select_option('chest');self.event_list_button(1,0).click()
        page.locator('#cell_event_type').select_option('inn');page.locator('#price').fill('44')
        expect(page.locator('#mapEventList li')).to_have_count(1);expect(page.locator('#mapEventList li')).to_contain_text('宝箱')
        page.locator('#applyCellBtn').click();expect(page.locator('#mapEventList li')).to_have_count(0)
        page.locator('#mapEventTypeFilter').select_option('inn');expect(page.locator('#mapEventList li')).to_have_count(2)
        page.evaluate('window.originalEventButton=document.querySelector("#mapEventList button")')
        page.locator('#showEvents').uncheck()
        self.assertTrue(page.evaluate('window.originalEventButton===document.querySelector("#mapEventList button")'))
        page.locator('#clearCellEventBtn').click();page.locator('#applyCellBtn').click()
        expect(page.locator('#mapEventList li')).to_have_count(1);expect(page.locator('#mapEventListStatus')).to_contain_text('全10件')
        page.locator('#mapEventXFilter').fill('3');self.download_gameplay_json();self.upload_map(saved,'original-events.json')
        expect(page.locator('#mapEventTypeFilter')).to_have_value('');expect(page.locator('#mapEventXFilter')).to_have_value('')
        expect(page.locator('#mapEventList li')).to_have_count(11);self.assertEqual(self.download_gameplay_json(),saved)
        page.locator('#newMapBtn').click();expect(page.locator('#mapEventListStatus')).to_contain_text('まだ仕掛けがありません')
        expect(page.locator('#mapEventList li')).to_have_count(0)

    def test_83_event_list_far_target_and_settings_are_visible_and_clickable_at_390px(self):
        self.open('index.html');page=self.page;data=self.missing_picture_map(64,64)
        data['cells'][55*64+60]['event']={'type':'quest_flag','flag_id':'far_gate','value':False}
        self.upload_map(data,'far-events.json');page.set_viewport_size({'width':390,'height':844})
        page.locator('#toolPaint').click();page.locator('#mapEventBrowser summary').click()
        page.locator('#mapEventTypeFilter').select_option('quest_flag');page.locator('#mapEventXFilter').fill('60');page.locator('#mapEventYFilter').fill('55')
        button=self.event_list_button(60,55,'map');button.scroll_into_view_if_needed();box=button.bounding_box()
        self.assertGreaterEqual(box['x'],0);self.assertLessEqual(box['x']+box['width'],390)
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.screenshot(path=str(OUT/'event-list-search-390.png'),full_page=False)
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        self.assertEqual(page.evaluate('[state.ui.selectedCell.x,state.ui.selectedCell.y,state.ui.tool]'),[60,55,'select'])
        target=page.locator('#mapCanvas').evaluate('''e=>{const r=e.getBoundingClientRect(),x=r.x+e.clientLeft+60.5*32*e.clientWidth/e.width,y=r.y+e.clientTop+55.5*32*e.clientHeight/e.height;
            return {x,y,visible:document.elementFromPoint(x,y)===e,toolsBottom:document.getElementById('mapTools').getBoundingClientRect().bottom};}''')
        self.assertTrue(target['visible'],target);self.assertGreater(target['y'],target['toolsBottom']);self.assertLess(target['y'],844);self.assertLess(target['x'],390)
        page.screenshot(path=str(OUT/'event-list-target-390.png'),full_page=False)
        button=page.locator('#openSelectedCellSettings');box=button.bounding_box()
        self.assertTrue(button.evaluate('e=>{const r=e.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}'))
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
        field=page.locator('#cell_event_type');expect(field).to_be_focused();expect(field).to_have_value('quest_flag');expect(page.locator('#value')).to_have_value('false')
        self.assertTrue(field.evaluate('e=>{const r=e.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}'))
        page.screenshot(path=str(OUT/'event-list-settings-390.png'),full_page=False)
        self.assertEqual(self.download_gameplay_json(),data)

    def test_84_event_list_settings_work_when_map_rendering_is_blocked(self):
        self.open('index.html');page=self.page;data=self.missing_picture_map(16,12)
        data['cells'][-1]['event']={'type':'chest','gold':0};self.upload_map(data,'blocked-events.json')
        page.locator('#tileSize').fill('256');self.upload_grid_image(self.grid_image(256,256),'large-event-tile.png')
        expect(page.locator('#mapViewStatus')).to_have_attribute('data-state','blocked');before=self.download_gameplay_json()
        page.locator('#mapEventBrowser summary').click()
        expect(self.event_list_button(15,11,'map')).to_be_disabled();expect(self.event_list_button(15,11)).to_be_enabled()
        expect(page.locator('#mapEventListStatus')).to_contain_text('設定を開く')
        self.event_list_button(15,11).click();expect(page.locator('#cell_event_type')).to_be_focused();expect(page.locator('#gold')).to_have_value('0')
        page.locator('#fitMapView').click();expect(self.event_list_button(15,11,'map')).to_be_enabled()
        self.assertEqual(self.download_gameplay_json(),before)

if __name__ == '__main__':unittest.main(verbosity=2)
