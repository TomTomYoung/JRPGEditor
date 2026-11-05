"""Real editor UI/Canvas round-trips at a repository subpath; no application mocks."""
import copy
import json
import os
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts' / 'visual-document'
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


class VisualDocumentTests(unittest.TestCase):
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
        cls.browser.close()
        cls.play.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(viewport={'width': 1500, 'height': 1000})
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.goto(self.base + 'editor.html', wait_until='networkidle')
        self.page.wait_for_function("document.querySelector('#view').width > 0")

    def tearDown(self):
        self.page.screenshot(path=str(OUT / f'{self._testMethodName}.png'), full_page=True)
        self.context.close()
        self.assertFalse(self.errors)

    def fixture(self):
        return self.page.evaluate('''() => {
          const canvas = document.createElement('canvas'); canvas.width = canvas.height = 8;
          const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ef1234'; ctx.fillRect(1,1,5,4);
          const data = canvas.toDataURL('image/png');
          ctx.clearRect(0,0,8,8); ctx.font = '7px monospace'; ctx.fillStyle = '#ffff00'; ctx.fillText('字',0,6);
          ctx.fillStyle = '#0077ee'; ctx.fillRect(0,0,1,1); // pen stroke on editable text layer
          const textPixels = canvas.toDataURL('image/png');
          const layer = (id,type) => ({id,type,name:'名前 '+id,visible:true,opacity:0.37,blendMode:'multiply',
            affine:{a:1,b:0,c:0,d:1,e:1,f:0},filters:{stack:[]},
            ...(type === 'text' ? {data:textPixels,text:{str:'字',font:'7px monospace',color:'#ffff00'}} : {data})});
          const layers = [layer('L51','raster'),layer('L2','grid'),layer('L3','text'),layer('L4','text')];
          layers[0].filters.stack = [{id:'F1',type:'grayscale'},{id:'F2',type:'binarize',threshold:80}];
          layers[1].visible = false; layers[2].name = ''; layers[3].text.str = '';
          return {format:'dq1editor-visual-map',version:2,n:8,cols:2,rows:1,backgroundColor:'#234567',
            showGrid:false,showCellGrid:true,cells:[{layers,cellCurrentId:'L51'},{layers:[],cellCurrentId:null}]};
        }''')

    def load(self, data, kind='map', success=True):
        self.page.locator(f'#{kind}JsonBox').fill(json.dumps(data, ensure_ascii=False))
        self.page.locator(f'#{kind}JsonImport').click()
        if success:
            expect(self.page.locator(f'#{kind}JsonStatus')).to_have_text('読込完了')
        else:
            expect(self.page.locator(f'#{kind}JsonStatus')).to_contain_text('読込失敗:')
        self.assertFalse(self.page.evaluate('document.body.inert'))

    def export(self, kind='map'):
        # Clear the status so repeated asynchronous exports cannot satisfy a stale wait.
        self.page.locator(f'#{kind}JsonStatus').evaluate("e => e.textContent = ''")
        self.page.locator(f'#{kind}JsonExport').click()
        expect(self.page.locator(f'#{kind}JsonStatus')).to_have_text('書き出し完了')
        return json.loads(self.page.locator(f'#{kind}JsonBox').input_value())

    def select(self, x):
        self.page.evaluate('''x => {
          const c = new BroadcastChannel('dq1editor-current-cell');
          c.postMessage({type:'dq1editor-cell-selection',version:1,source:'visual-document-test',x,y:0});
          setTimeout(() => c.close(), 100);
        }''', x)
        expect(self.page.locator('#selInfo')).to_contain_text(f'カレント:({x},0)')

    def test_01_map_roundtrip_metadata_and_rendered_pixels(self):
        doc = self.fixture()
        self.load(doc)
        saved = self.export()
        self.assertEqual(saved, doc)
        before = self.page.locator('#view').evaluate("c => c.toDataURL()")
        self.load(saved)
        self.assertEqual(self.export(), saved)
        self.assertEqual(self.page.locator('#view').evaluate("c => c.toDataURL()"), before)
        self.select(0)
        self.assertEqual(self.page.locator('#cellLayerList input[type=radio]:checked').count(), 1)
        # L51 follows the 48 initial CELL layers and 2 sample TOOL layers: importing must reserve it before Add.
        self.page.locator('#cellAddRaster').click()
        after = self.export()
        ids = [l['id'] for c in after['cells'] for l in c['layers']]
        self.assertEqual(len(set(ids)), len(ids))

    def test_02_cell_copy_remaps_ids_preserves_other_cell_and_tool(self):
        self.load(self.fixture())
        self.select(0)
        cell = self.export('cell')
        original = self.export()['cells'][0]
        self.page.locator('#tool').select_option('bakeLayer')
        self.page.locator('#toolLayerEditButton').click()
        self.page.locator('#bakeAddRaster').click()
        tool_count = self.page.locator('#bakeLayerList input[type=radio]').count()
        self.select(1)
        self.load(cell, 'cell')
        doc = self.export()
        self.assertEqual(doc['cells'][0], original)
        copied = doc['cells'][1]
        self.assertNotEqual(copied['cellCurrentId'], cell['cell']['cellCurrentId'])
        for a, b in zip(original['layers'], copied['layers']):
            self.assertNotEqual(a['id'], b['id'])
            self.assertEqual({k: v for k, v in a.items() if k != 'id'}, {k: v for k, v in b.items() if k != 'id'})
        self.assertEqual(self.page.locator('#bakeLayerList input[type=radio]').count(), tool_count)
        saved = self.export('cell')
        self.load(saved, 'cell')
        self.assertEqual(self.export('cell'), saved)

    def test_03_late_decode_failure_and_invalid_metadata_are_atomic(self):
        self.load(self.fixture())
        self.select(0)
        self.page.locator('#tool').select_option('bakeLayer')
        self.page.locator('#toolLayerEditButton').click()
        self.page.locator('#bakeAddRaster').click()
        before = self.export()
        tool_count = self.page.locator('#bakeLayerList input[type=radio]').count()
        bad = copy.deepcopy(before)
        bad['cells'][0]['layers'][1]['data'] = 'data:image/png;base64,QkFE'
        bad['backgroundColor'] = '#ffffff'
        self.load(bad, success=False)
        self.assertEqual(self.export(), before)
        self.assertEqual(self.page.locator('#backgroundColor').input_value(), before['backgroundColor'])
        self.assertEqual(self.page.locator('#bakeLayerList input[type=radio]').count(), tool_count)
        bad = copy.deepcopy(before)
        bad['cells'][0]['cellCurrentId'] = 'missing'
        self.load(bad, success=False)
        self.assertEqual(self.export(), before)

    def test_04_legacy_map_and_cell_import(self):
        png = self.fixture()['cells'][0]['layers'][0]['data']
        self.load({'version': 1, 'n': 8, 'cols': 2, 'rows': 1, 'cells': [[png, None]]})
        saved = self.export()
        self.assertEqual(len(saved['cells'][0]['layers']), 1)
        self.assertEqual(saved['cells'][0]['layers'][0]['data'], png)
        self.assertEqual([l['type'] for l in saved['cells'][1]['layers']], ['raster'])
        self.select(1)
        self.load({'version': 1, 'n': 8, 'cx': 0, 'cy': 0, 'data': png}, 'cell')
        self.assertEqual(self.export()['cells'][1]['layers'][0]['data'], png)

    def test_05_v2_cell_resolution_mismatch_preserves_destination(self):
        self.load(self.fixture())
        self.select(0)
        cell = self.export('cell')
        before = self.export()
        cell['n'] = 16
        self.load(cell, 'cell', success=False)
        self.assertEqual(self.export(), before)

    def test_06_failed_legacy_map_preserves_dimensions_and_selection(self):
        self.load(self.fixture())
        self.select(0)
        before = self.export()
        selection = self.page.locator('#selInfo').inner_text()
        self.load({'version': 1, 'n': 16, 'cols': 1, 'rows': 1, 'cells': ['data:image/png;base64,QkFE']}, success=False)
        self.assertEqual(self.export(), before)
        self.assertEqual(self.page.locator('#selInfo').inner_text(), selection)
        self.assertEqual(self.page.locator('#nPx').input_value(), '8')


    def download_unified(self, page, button):
        with page.expect_download() as event:
            page.locator(button).click()
        return json.loads(Path(event.value.path()).read_text())

    def upload_unified(self, page, control, data, name='map.json'):
        page.locator(control).set_input_files({'name': name, 'mimeType': 'application/json',
            'buffer': json.dumps(data, ensure_ascii=False).encode()})

    def test_07_unified_roundtrip_through_both_editors_and_preview(self):
        visual = self.page
        original = self.fixture()
        self.load(original)
        source = self.download_unified(visual, '#visualUnifiedJsonExport')
        source['metadata'].update(map_id='harbor', name='港', type='town', bgm_id='port')
        source['gameplay'].update(tileset='port.manifest.json', default_encounter_rate=7)
        source['cells'][1].update(tile_id=9, terrain='wall', passable=False, event={'type':'sign','text_id':'pier'})
        gp = self.context.new_page()
        gp.on('pageerror', lambda e: self.errors.append(str(e)))
        # This is a JSON-only scenario. Keep the real locally served Ajv schema validator.
        gp.route('**/js-yaml@*/**', lambda route: route.abort())
        gp.goto(self.base + 'index.html')
        expect(gp.locator('#gameplayExportScope')).to_contain_text('画像は空')
        gp.locator('#mapWidth').fill('2'); gp.locator('#mapHeight').fill('1'); gp.locator('#newMapBtn').click()
        self.upload_unified(gp, '#gameplayUnifiedImportFile', source)
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_enabled()
        self.assertEqual(gp.locator('#map_id').input_value(),'new_map')
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('適用完了')
        gp.locator('#map_name').fill('編集した港')
        edited = self.download_unified(gp, '#exportUnifiedJsonBtn')
        self.assertEqual(edited['metadata']['name'],'編集した港')
        self.assertEqual(edited['visual'],source['visual'])
        self.assertEqual(edited['gameplay'],source['gameplay'])
        self.assertEqual(edited['cells'],source['cells'])
        self.select(0)
        visual.locator('#tool').select_option('bakeLayer')
        visual.locator('#toolLayerEditButton').click()
        visual.locator('#bakeAddRaster').click()
        tools_before = visual.locator('#bakeLayerList input[type=radio]').count()
        self.assertGreater(tools_before,0)
        self.upload_unified(visual, '#visualUnifiedImportFile', edited, 'edited.json')
        expect(visual.locator('#visualUnifiedImportApply')).to_be_enabled()
        visual.locator('#visualUnifiedImportApply').click()
        expect(visual.locator('#visualUnifiedImportStatus')).to_contain_text('適用完了')
        expect(visual.locator('#selInfo')).to_contain_text('カレント:(0,0)')
        self.assertEqual(visual.locator('#bakeLayerList input[type=radio]').count(),tools_before)
        self.assertEqual(self.export(),original)
        visual.locator('#backgroundColor').evaluate("e => { e.value='#345678'; e.dispatchEvent(new Event('input',{bubbles:true})); }")
        current = self.download_unified(visual,'#visualUnifiedJsonExport')
        self.assertEqual(current['visual']['background'],'#345678')
        for key in ('metadata','gameplay','cells'):
            self.assertEqual(current[key],edited[key])
        with visual.expect_popup() as popup:
            visual.locator('#visualUnifiedPreview').click()
        preview = popup.value
        expect(preview.locator('#previewTitle')).to_contain_text('編集した港')
        self.assertEqual(json.loads(preview.locator('#unifiedJson').input_value()),current)
        preview.close()
        gp.locator('#newMapBtn').click()
        expect(gp.locator('#gameplayExportScope')).to_contain_text('画像は空')
        self.assertTrue(all(c['baked'] is None for c in self.download_unified(gp,'#exportUnifiedJsonBtn')['visual']['cells']))
        gp.close()

    def test_08_failed_visual_apply_keeps_last_source_and_editable_pixels(self):
        self.load(self.fixture())
        before = self.export()
        good = self.download_unified(self.page, '#visualUnifiedJsonExport')
        good['metadata']['map_id'] = 'original'
        self.upload_unified(self.page, '#visualUnifiedImportFile', good, 'original.json')
        apply = self.page.locator('#visualUnifiedImportApply')
        expect(apply).to_be_enabled()
        apply.click()
        expect(self.page.locator('#visualUnifiedImportStatus')).to_contain_text('適用完了')
        bad = copy.deepcopy(good)
        bad['metadata']['map_id'] = 'incorrect'
        bad['visual']['cells'][0]['layers'][2]['content']['data'] = 'data:image/png;base64,QkFE'
        self.upload_unified(self.page,'#visualUnifiedImportFile',bad,'invalid.json')
        expect(apply).to_be_enabled()
        apply.click()
        expect(self.page.locator('#visualUnifiedImportStatus')).to_contain_text('適用失敗')
        expect(self.page.locator('#visualExportScope')).to_contain_text('original.json')
        self.assertEqual(self.export(),before)
        self.assertEqual(self.download_unified(self.page,'#visualUnifiedJsonExport')['metadata']['map_id'],'original')
        self.load(before)
        expect(self.page.locator('#visualExportScope')).to_contain_text('初期値')

if __name__ == '__main__':
    unittest.main(verbosity=2)
