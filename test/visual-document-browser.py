"""Real editor UI/Canvas at a repository subpath. Race gates delay native I/O only."""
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
        # Cross-screen scenarios explicitly use the optional unified-file panel.
        self.context.add_init_script("document.addEventListener('DOMContentLoaded', () => { const panel=document.querySelector('#gameplayUnifiedImportFile')?.closest('details'); if(panel) panel.open=true; })")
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
        accept=lambda dialog:dialog.accept()
        self.page.on('dialog',accept)
        try:
            self.page.locator(f'#{kind}JsonImport').click()
            if success:
                expect(self.page.locator(f'#{kind}JsonStatus')).to_have_text('読込完了')
            else:
                expect(self.page.locator(f'#{kind}JsonStatus')).to_contain_text('読込失敗:')
        finally: self.page.remove_listener('dialog',accept)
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

    def gameplay_page(self):
        page = self.context.new_page()
        page.on('pageerror', lambda e: self.errors.append(str(e)))
        page.route('**/js-yaml@*/**', lambda route: route.abort())
        page.goto(self.base + 'index.html')
        expect(page.locator('#gameplayExportScope')).to_contain_text('画像は空')
        page.locator('#mapWidth').fill('2')
        page.locator('#mapHeight').fill('1')
        page.locator('#newMapBtn').click()
        return page

    def apply_unified(self, page, data, name, gameplay=False):
        file, button, status = ('#gameplayUnifiedImportFile', '#applyGameplayUnifiedImport', '#gameplayUnifiedImportSummary') if gameplay else (
            '#visualUnifiedImportFile', '#visualUnifiedImportApply', '#visualUnifiedImportStatus')
        self.upload_unified(page, file, data, name)
        expect(page.locator(button)).to_be_enabled()
        accept=lambda dialog:dialog.accept()
        page.on('dialog',accept)
        try:
            page.locator(button).click()
            expect(page.locator(status)).to_have_text('適用完了: ' + name)
        finally: page.remove_listener('dialog',accept)

    def gate_file_read(self, page, control):
        # Retain the native File.text result; only its completion order is controlled.
        page.evaluate('''control => {
          const native = File.prototype.text, input = document.querySelector(control), change = input.onchange;
          File.prototype.text = function() {
            if (this.name !== 'slow.json') return native.call(this);
            File.prototype.text = native;
            return new Promise((resolve,reject) => {
              window.releaseRead = () => native.call(this).then(resolve,reject);
            });
          };
          input.onchange = function(event) {
            input.onchange = change;
            window.slowRead = change.call(this,event);
            return window.slowRead;
          };
        }''', control)

    def release_file_read(self, page):
        page.evaluate('async () => { await window.releaseRead(); await window.slowRead; }')

    def gate_image_decode(self):
        # Do not replace decode, validation, or commit. Defer one native PNG src assignment.
        self.page.evaluate('''() => {
          const proto = HTMLImageElement.prototype, descriptor = Object.getOwnPropertyDescriptor(proto,'src');
          window.decodeWaiting = false;
          Object.defineProperty(proto,'src',{...descriptor,set(value) {
            if (!value.startsWith('data:image/png;')) return descriptor.set.call(this,value);
            Object.defineProperty(proto,'src',descriptor);
            window.decodeWaiting = true;
            window.releaseDecode = () => descriptor.set.call(this,value);
          }});
          const button = document.querySelector('#visualUnifiedImportApply'), apply = button.onclick;
          button.onclick = function(event) {
            button.onclick = apply;
            window.slowApply = apply.call(this,event);
            return window.slowApply;
          };
        }''')

    def start_gated_apply(self, data):
        self.upload_unified(self.page, '#visualUnifiedImportFile', data, 'slow.json')
        expect(self.page.locator('#visualUnifiedImportApply')).to_be_enabled()
        self.page.locator('#visualUnifiedImportApply').click()
        self.page.wait_for_function('window.decodeWaiting')

    def release_image_decode(self):
        self.page.evaluate('async () => { window.releaseDecode(); await window.slowApply; }')

    def test_09_legacy_gameplay_schema_failure_and_wrong_target(self):
        self.load(self.fixture())
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        gp = self.gameplay_page()
        self.apply_unified(gp, source, 'with-images.json', gameplay=True)
        legacy = {'map_id':'old-town', 'name':'旧町', 'type':'town', 'width':2, 'height':1,
            'tileset':'town.manifest.json', 'cells':[{'x':1,'y':0,'tile_id':9,'terrain':'wall',
                'passable':False,'event':{'type':'sign','text_id':'gate'}}]}
        self.apply_unified(gp, legacy, 'legacy-gameplay.json', gameplay=True)
        saved = self.download_unified(gp, '#exportUnifiedJsonBtn')
        self.assertEqual(saved['metadata']['map_id'], 'old-town')
        self.assertEqual(saved['cells'][1], legacy['cells'][0])
        self.assertEqual(saved['cells'][0], {'x':0,'y':0,'tile_id':0,'terrain':'grass','passable':True})
        self.assertTrue(all(c['baked'] is None and not c['layers'] for c in saved['visual']['cells']))
        expect(gp.locator('#gameplayExportScope')).to_contain_text('画像は空')
        invalid = copy.deepcopy(legacy)
        invalid['cells'][0]['event'] = {'type':'not-an-event'}
        self.upload_unified(gp, '#gameplayUnifiedImportFile', invalid)
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_enabled()
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('適用失敗')
        self.assertEqual(self.download_unified(gp, '#exportUnifiedJsonBtn'), saved)
        wrong = {'version':1,'n':8,'cols':2,'rows':1,'cells':[None,None]}
        self.upload_unified(gp, '#gameplayUnifiedImportFile', wrong, 'visual-only.json')
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('適用できません')
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_disabled()
        self.assertEqual(self.download_unified(gp, '#exportUnifiedJsonBtn'), saved)

    def test_10_legacy_visual_flat_rows_and_blank_cells(self):
        fixture = self.fixture()
        self.load(fixture)
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        source['metadata']['map_id'] = 'previous-gameplay'
        self.apply_unified(self.page, source, 'previous.json')
        png = fixture['cells'][0]['layers'][0]['data']
        legacy = {'version':1,'n':8,'cols':2,'rows':1,'backgroundColor':'#123456'}
        for name, cells in [('flat.json',[png,None]), ('rows.json',[[png,'']])]:
            with self.subTest(name=name):
                self.apply_unified(self.page, {**legacy,'cells':cells}, name)
                saved = self.export()
                self.assertEqual(saved['cells'][0]['layers'][0]['data'], png)
                self.assertEqual(saved['cells'][1]['layers'], [])
                self.assertEqual(saved['backgroundColor'], '#123456')
                expect(self.page.locator('#visualExportScope')).to_contain_text('初期値')
                current = self.download_unified(self.page, '#visualUnifiedJsonExport')
                self.assertNotEqual(current['metadata']['map_id'], 'previous-gameplay')
                self.assertTrue(all(c['tile_id'] == 0 and c['passable'] for c in current['cells']))
        before = self.export()
        for invalid in ({**legacy,'cells':[[png],[None]]}, {'width':2,'height':1,'cells':[]}):
            self.upload_unified(self.page, '#visualUnifiedImportFile', invalid, 'invalid.json')
            expect(self.page.locator('#visualUnifiedImportStatus')).to_contain_text('適用できません')
            expect(self.page.locator('#visualUnifiedImportApply')).to_be_disabled()
            self.assertEqual(self.export(), before)

    def test_11_file_read_replacement_clear_and_new_map_in_both_editors(self):
        self.load(self.fixture())
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        source['metadata']['map_id'] = 'latest'
        gp = self.gameplay_page()
        for page, file, button, status, export, reset, gameplay in [
            (self.page,'#visualUnifiedImportFile','#visualUnifiedImportApply','#visualUnifiedImportStatus',
                '#visualUnifiedJsonExport','#rebuild',False),
            (gp,'#gameplayUnifiedImportFile','#applyGameplayUnifiedImport','#gameplayUnifiedImportSummary',
                '#exportUnifiedJsonBtn','#newMapBtn',True)]:
            for action in ('replace','invalid-old','clear','reset'):
                with self.subTest(gameplay=gameplay, action=action):
                    old = copy.deepcopy(source)
                    old['metadata']['map_id'] = 'stale'
                    self.gate_file_read(page, file)
                    self.upload_unified(page, file, {} if action == 'invalid-old' else old, 'slow.json')
                    expect(page.locator(status)).to_contain_text('確認中: slow.json')
                    expect(page.locator(button)).to_be_disabled()
                    if action in ('replace','invalid-old'):
                        self.apply_unified(page, source, 'latest.json', gameplay=gameplay)
                    elif action == 'clear':
                        page.locator(file).set_input_files([])
                        expect(page.locator(status)).to_have_text('ファイル未選択')
                    else:
                        page.locator(reset).click()
                    before = self.download_unified(page, export)
                    message = page.locator(status).inner_text()
                    self.release_file_read(page)
                    expect(page.locator(status)).to_have_text(message)
                    expect(page.locator(button)).to_be_disabled()
                    self.assertEqual(self.download_unified(page, export), before)

    def test_12_late_png_success_and_failure_cannot_replace_newer_apply(self):
        self.load(self.fixture())
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        self.select(0)
        self.page.locator('#tool').select_option('bakeLayer')
        self.page.locator('#toolLayerEditButton').click()
        self.page.locator('#bakeAddRaster').click()
        tools_before = self.page.locator('#bakeLayerList input[type=radio]').count()
        for fails in (False, True):
            with self.subTest(late_decode_fails=fails):
                old = copy.deepcopy(source)
                old['metadata']['map_id'] = 'stale'
                old['visual']['background'] = '#ff0000'
                if fails:
                    old['visual']['cells'][0]['baked']['data'] = 'data:image/png;base64,QkFE'
                self.gate_image_decode()
                self.start_gated_apply(old)
                current = copy.deepcopy(source)
                current['metadata']['map_id'] = 'current'
                current['visual']['background'] = '#007700'
                self.apply_unified(self.page, current, 'current.json')
                before = self.export()
                exported = self.download_unified(self.page, '#visualUnifiedJsonExport')
                self.release_image_decode()
                expect(self.page.locator('#visualUnifiedImportStatus')).to_have_text('適用完了: current.json')
                expect(self.page.locator('#visualExportScope')).to_contain_text('current.json')
                expect(self.page.locator('#selInfo')).to_contain_text('カレント:(0,0)')
                self.assertEqual(self.export(), before)
                self.assertEqual(self.download_unified(self.page, '#visualUnifiedJsonExport'), exported)
                self.assertEqual(exported['metadata']['map_id'], 'current')
                self.assertEqual(self.page.locator('#bakeLayerList input[type=radio]').count(), tools_before)

    def test_13_map_replacement_during_png_decode_discards_pending_apply(self):
        fixture = self.fixture()
        self.load(fixture)
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        for reset in ('rebuild', 'normal-import'):
            with self.subTest(reset=reset):
                self.gate_image_decode()
                self.start_gated_apply(source)
                if reset == 'rebuild':
                    self.page.locator('#rebuild').click()
                else:
                    self.load(fixture)
                before = self.export()
                self.release_image_decode()
                self.assertEqual(self.export(), before)
                expect(self.page.locator('#visualUnifiedImportApply')).to_be_disabled()
                expect(self.page.locator('#visualExportScope')).to_contain_text('初期値')
                expect(self.page.locator('#visualUnifiedImportStatus')).to_contain_text('ファイルを選んで')

    def test_14_old_text_layers_without_png_remain_editable(self):
        self.load(self.fixture())
        source = self.download_unified(self.page, '#visualUnifiedJsonExport')
        cell = source['visual']['cells'][0]
        cell['layers'] = [
            {'id':'old-text','type':'text','content':{'text':'旧','font':'7px monospace','color':'#ffff00'}},
            {'id':'canonical-text','type':'text','text':{'string':'字','font':'7px monospace','color':'#00ffff'}},
        ]
        cell['current_layer_id'] = 'old-text'
        self.apply_unified(self.page, source, 'old-text.json')
        saved = self.export()
        layers = saved['cells'][0]['layers']
        self.assertEqual([l['text']['str'] for l in layers], ['旧','字'])
        self.assertEqual(saved['cells'][0]['cellCurrentId'], 'old-text')
        for layer in layers:
            has_pixels = self.page.evaluate('''async data => {
              const image = new Image(); image.src = data; await image.decode();
              const canvas = document.createElement('canvas'); canvas.width = canvas.height = 8;
              const ctx = canvas.getContext('2d'); ctx.drawImage(image,0,0);
              return ctx.getImageData(0,0,8,8).data.some((v,i) => i%4 === 3 && v > 0);
            }''', layer['data'])
            self.assertTrue(has_pixels)
        self.load(saved)
        self.assertEqual(self.export(), saved)

    def open_saved_file(self, kind, file):
        with self.page.expect_file_chooser() as chooser:
            self.page.locator(f'#{kind}JsonOpen').click()
        chooser.value.set_files(file)
        if kind == 'image':
            expect(self.page.locator('#imageStatus')).to_contain_text('画像JSONを読み込みました')
        else:
            expect(self.page.locator(f'#{kind}JsonStatus')).to_have_text('読込完了')
        expect(self.page.locator(f'#{kind}JsonFile')).to_have_value('')
        self.assertFalse(self.page.evaluate('document.body.inert'))

    def test_15_saved_map_file_reopens_after_reload_and_rejects_wrong_files(self):
        self.load(self.fixture())
        before = self.page.locator('#view').evaluate('c => c.toDataURL()')
        with self.page.expect_download() as downloaded:
            self.page.locator('#mapJsonExport').click()
        file = downloaded.value
        self.assertEqual(file.suggested_filename, 'visual_map_2x1.json')
        saved = json.loads(Path(file.path()).read_text())
        self.page.reload(wait_until='networkidle')
        self.open_saved_file('map', file.path())
        self.assertEqual(self.export(), saved)
        self.assertEqual(self.page.locator('#view').evaluate('c => c.toDataURL()'), before)
        for bad in ['{', json.dumps({'type': 'dq1editor-image', 'version': 1})]:
            self.page.locator('#mapJsonFile').set_input_files({
                'name': 'wrong.json', 'mimeType': 'application/json', 'buffer': bad.encode()})
            expect(self.page.locator('#mapJsonStatus')).to_contain_text('読込失敗:')
            expect(self.page.locator('#mapJsonFile')).to_have_value('')
            self.assertFalse(self.page.evaluate('document.body.inert'))
            self.assertEqual(self.export(), saved)
            self.assertEqual(self.page.locator('#view').evaluate('c => c.toDataURL()'), before)
        self.open_saved_file('map', file.path())

    def test_16_saved_cell_file_changes_only_chosen_cell(self):
        self.load(self.fixture())
        self.page.locator('#cellJsonOpen').click()
        expect(self.page.locator('#cellJsonStatus')).to_contain_text('選択してください')
        self.select(0)
        with self.page.expect_download() as downloaded:
            self.page.locator('#cellJsonExport').click()
        file = downloaded.value
        self.assertEqual(file.suggested_filename, 'visual_cell.json')
        saved = json.loads(Path(file.path()).read_text())
        original = self.export()['cells'][0]
        self.select(1)
        self.open_saved_file('cell', file.path())
        after = self.export()
        self.assertEqual(after['cells'][0], original)
        for old, new in zip(saved['cell']['layers'], after['cells'][1]['layers']):
            self.assertNotEqual(old['id'], new['id'])
            self.assertEqual({k: v for k, v in old.items() if k != 'id'},
                             {k: v for k, v in new.items() if k != 'id'})
        self.assertEqual(len(after['cells'][1]['layers']), len(saved['cell']['layers']))
        # Reopening the same file must fire change again and preserve unrelated cells.
        self.open_saved_file('cell', file.path())
        self.assertEqual(self.export(), after)
        self.page.locator('#cellJsonFile').set_input_files({
            'name': 'map.json', 'mimeType': 'application/json',
            'buffer': json.dumps(after).encode()})
        expect(self.page.locator('#cellJsonStatus')).to_contain_text('読込失敗:')
        self.assertEqual(self.export(), after)

    def test_17_image_paint_download_and_file_reopen_preserve_pixels_and_settings(self):
        import base64
        import io
        from PIL import Image
        page = self.page
        page.locator('#modeImageBtn').click()
        page.locator('#imageJsonExport').click()
        expect(page.locator('#imageStatus')).to_have_text('先に画像を開いてください。')
        image = Image.new('RGBA', (8, 8), (221, 34, 51, 255))
        png = io.BytesIO()
        image.save(png, format='PNG')
        page.locator('#imageSourceFile').set_input_files({
            'name': 'resume-source.png', 'mimeType': 'image/png', 'buffer': png.getvalue()})
        expect(page.locator('#imageStatus')).to_contain_text('resume-source.png')
        page.locator('#imageWidth').fill('8')
        page.locator('#imageWidth').press('Tab')
        # Keeping the aspect ratio updates height when width is committed.
        expect(page.locator('#imageWidth')).to_have_value('8')
        expect(page.locator('#imageHeight')).to_have_value('8')
        page.locator('#imageColors').select_option('8')
        page.locator('#imageSampling').select_option('nearest')
        page.locator('#imageDither').check()
        page.locator('#imageKeepAlpha').uncheck()
        page.locator('#imagePixelate').click()
        page.locator('#imageTool').select_option('pen')
        page.locator('#imageColor').fill('#00cc44')
        page.locator('#imageCanvas').click(position={'x': 30, 'y': 30})
        with page.expect_download() as downloaded:
            page.locator('#imageJsonExport').click()
        file = downloaded.value
        self.assertEqual(file.suggested_filename, 'pixel-art.json')
        saved = json.loads(Path(file.path()).read_text())
        self.assertEqual(json.loads(page.locator('#imageJsonBox').input_value()), saved)
        self.assertEqual((saved['width'], saved['height']), (8, 8))
        pixels = base64.b64decode(saved['pixels'])
        self.assertEqual(pixels[(8 + 1) * 4:(8 + 1) * 4 + 4], bytes([0, 204, 68, 255]))
        self.assertEqual(saved['metadata']['sourceName'], 'resume-source.png')
        page.reload(wait_until='networkidle')
        page.locator('#modeImageBtn').click()
        self.open_saved_file('image', file.path())
        expect(page.locator('#imageColors')).to_have_value('8')
        expect(page.locator('#imageDither')).to_be_checked()
        expect(page.locator('#imageKeepAlpha')).not_to_be_checked()
        expect(page.locator('#imageSourcePreview')).not_to_be_visible()
        with page.expect_download() as restored:
            page.locator('#imageJsonExport').click()
        self.assertEqual(json.loads(Path(restored.value.path()).read_text()), saved)
        with page.expect_download() as png_download:
            page.locator('#imagePngExport').click()
        with Image.open(png_download.value.path()) as restored_png:
            self.assertEqual(restored_png.convert('RGBA').tobytes(), pixels)
        page.on('dialog', lambda dialog: dialog.accept())
        for bad in ['{', json.dumps(self.fixture())]:
            page.locator('#imageJsonFile').set_input_files({
                'name': 'wrong.json', 'mimeType': 'application/json', 'buffer': bad.encode()})
            expect(page.locator('#imageStatus')).to_contain_text('読込失敗:')
            expect(page.locator('#imageJsonFile')).to_have_value('')
            self.assertFalse(page.evaluate('document.body.inert'))
            with page.expect_download() as unchanged:
                page.locator('#imageJsonExport').click()
            self.assertEqual(json.loads(Path(unchanged.value.path()).read_text()), saved)
        self.open_saved_file('image', file.path())

    def test_18_file_read_failure_unlocks_and_allows_retry(self):
        self.load(self.fixture())
        saved = self.export()
        self.page.evaluate("""() => {
          const original = File.prototype.text;
          File.prototype.text = function() {
            File.prototype.text = original;
            return Promise.reject(new Error('read failed'));
          };
        }""")
        file = {'name': 'saved.json', 'mimeType': 'application/json',
                'buffer': json.dumps(saved).encode()}
        self.page.locator('#mapJsonFile').set_input_files(file)
        expect(self.page.locator('#mapJsonStatus')).to_contain_text('読込失敗:')
        expect(self.page.locator('#mapJsonFile')).to_have_value('')
        self.assertFalse(self.page.evaluate('document.body.inert'))
        self.assertEqual(self.export(), saved)
        self.open_saved_file('map', file)

    def test_19_delayed_cell_file_keeps_original_destination(self):
        self.load(self.fixture())
        self.select(0)
        saved = self.export('cell')
        self.select(1)
        self.page.evaluate("""() => {
          const original = File.prototype.text;
          File.prototype.text = function() {
            return new Promise(resolve => {
              window.releaseJsonRead = () => {
                File.prototype.text = original;
                resolve(original.call(this));
              };
            });
          };
        }""")
        self.page.locator('#cellJsonFile').set_input_files({
            'name': 'cell.json', 'mimeType': 'application/json',
            'buffer': json.dumps(saved).encode()})
        expect(self.page.locator('#cellJsonStatus')).to_have_text('読込中…')
        self.assertTrue(self.page.evaluate('document.body.inert'))
        # Another tab may send a selection while native file reading is pending.
        self.select(0)
        self.page.evaluate('window.releaseJsonRead()')
        expect(self.page.locator('#cellJsonStatus')).to_have_text('読込完了')
        self.assertFalse(self.page.evaluate('document.body.inert'))
        after = self.export()
        self.assertEqual(after['cells'][0], saved['cell'])
        self.assertEqual(len(after['cells'][1]['layers']), len(saved['cell']['layers']))

    def test_20_gameplay_resize_preserves_retained_visual_cells_and_layers(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'resize-source.json',gameplay=True)
        gp.locator('#mapWidth').fill('3')
        gp.locator('#mapHeight').fill('2')
        gp.locator('#resizeMapBtn').click()
        expect(gp.locator('#mapSizeStatus')).to_contain_text('変更しました')
        enlarged=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(enlarged['size'],{'width':3,'height':2})
        self.assertEqual(len(enlarged['cells']),6)
        self.assertEqual(enlarged['visual']['cells'][:2],source['visual']['cells'])
        self.assertEqual(enlarged['visual']['background'],source['visual']['background'])
        self.assertTrue(all(c['baked'] is None and c['layers']==[] for c in enlarged['visual']['cells'][2:]))
        gp.once('dialog',lambda d:d.dismiss())
        gp.locator('#mapWidth').fill('1')
        gp.locator('#mapHeight').fill('1')
        gp.locator('#resizeMapBtn').click()
        expect(gp.locator('#mapSizeStatus')).to_contain_text('取り消しました')
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn'),enlarged)
        gp.once('dialog',lambda d:d.accept())
        gp.locator('#mapWidth').fill('1')
        gp.locator('#mapHeight').fill('1')
        gp.locator('#resizeMapBtn').click()
        expect(gp.locator('#mapSizeStatus')).to_contain_text('変更しました')
        cropped=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(cropped['visual']['cells'],source['visual']['cells'][:1])
        self.assertEqual(cropped['size'],{'width':1,'height':1})
        target=self.fixture(); target['cols']=1; target['cells']=target['cells'][:1]
        self.load(target)
        self.apply_unified(self.page,cropped,'cropped-unified.json')
        self.assertEqual(self.download_unified(self.page,'#visualUnifiedJsonExport')['visual'],cropped['visual'])


    def test_21_invalid_gameplay_file_keeps_retained_visual_source(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'retained-source.json',gameplay=True)
        before=self.download_unified(gp,'#exportUnifiedJsonBtn')
        normal=gp.evaluate('structuredClone(state.map)')
        invalid=copy.deepcopy(normal); invalid['cells'][1]=copy.deepcopy(invalid['cells'][0])
        gp.locator('#mapInput').set_input_files({'name':'duplicate.json','mimeType':'application/json','buffer':json.dumps(invalid).encode()})
        expect(gp.locator('#mapImportStatus')).to_contain_text('1件重複')
        gp.wait_for_function('!document.body.inert')
        self.assertEqual(gp.evaluate('structuredClone(state.map)'),normal)
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn'),before)
        expect(gp.locator('#gameplayExportScope')).to_contain_text('retained-source.json')
        normal['name']='通常の地図として開き直す'
        gp.locator('#mapInput').set_input_files({'name':'normal.json','mimeType':'application/json','buffer':json.dumps(normal).encode()})
        expect(gp.locator('#mapImportStatus')).to_contain_text('地図を開きました')
        gp.wait_for_function('!document.body.inert')
        expect(gp.locator('#gameplayExportScope')).to_contain_text('画像は空')
        standalone=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(standalone['metadata']['name'],normal['name'])
        self.assertTrue(all(c['baked'] is None and c['layers']==[] for c in standalone['visual']['cells']))


    def test_22_referenced_material_loading_keeps_unified_images_and_reference(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        reference='assets/tilesets/overworld-road-generated-r001/generated-16/manifest.json'
        source['gameplay']['tileset']=reference
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'road-with-layers.json',gameplay=True)
        expect(gp.locator('#toolPaint')).to_be_disabled()
        before=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(before['gameplay']['tileset'],reference)
        self.assertEqual(before['visual'],source['visual'])
        gp.locator('#loadMapTilesetBtn').click()
        expect(gp.locator('#paintReadyStatus')).to_have_attribute('data-state','ready')
        after=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(after,before)
        expect(gp.locator('#gameplayExportScope')).to_contain_text('road-with-layers.json')

    def test_23_pending_gameplay_settings_keep_retained_images_and_reject_replacement(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'retained-draft-source.json',gameplay=True)
        before=self.download_unified(gp,'#exportUnifiedJsonBtn')
        gp.locator('#mapCanvas').click(position={'x':16,'y':16})
        gp.locator('#cell_passable').select_option('false')
        gp.locator('#cell_event_type').select_option('quest_flag')
        gp.locator('#flag_id').fill('preserved_draft'); gp.locator('#value').select_option('false')
        gp.locator('#gameplayUnifiedImportFile').set_input_files({
            'name':'replacement.json','mimeType':'application/json','buffer':json.dumps(source).encode()})
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_enabled()
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('未反映')
        expect(gp.locator('#gameplayExportScope')).to_contain_text('retained-draft-source.json')
        expect(gp.locator('#flag_id')).to_have_value('preserved_draft')
        gp.locator('#applyCellDraftBtn').click()
        after=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(after['visual'],before['visual'])
        self.assertFalse(after['cells'][0]['passable'])
        self.assertEqual(after['cells'][0]['event'],{'type':'quest_flag','flag_id':'preserved_draft','value':False})
        # The rejected incoming file remains available for an explicit retry.
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('適用完了')
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn')['visual'],source['visual'])
        self.apply_unified(gp,after,'saved-draft.json',gameplay=True)
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn'),after)


    def test_24_invalid_map_settings_preserve_unified_images_and_block_async_export(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'retained-form-source.json',gameplay=True)
        before=self.download_unified(gp,'#exportUnifiedJsonBtn')
        original=gp.evaluate('JSON.parse(JSON.stringify(state.map))')
        gp.locator('#encounter_tables').fill('{broken')
        gp.locator('#map_name').fill('修正した地図')
        downloads=[]; popups=[]
        gp.on('download',lambda d:downloads.append(d))
        gp.on('popup',lambda p:popups.append(p))
        for button in ['#exportUnifiedJsonBtn','#previewUnifiedBtn']:
            gp.locator(button).click()
            expect(gp.locator('#mapFormNotice')).to_be_visible()
            self.assertEqual(gp.evaluate('JSON.parse(JSON.stringify(state.map))'),original)
        self.assertEqual(downloads,[]); self.assertEqual(popups,[])
        expect(gp.locator('#gameplayExportScope')).to_contain_text('retained-form-source.json')
        table={'field':{'entries':[{'monster_id':'slime','weight':1}]}}
        gp.locator('#encounter_tables').fill(json.dumps(table))
        gp.locator('#encounter_tables').press('Tab')
        # Edit after the first check while the real async export is awaiting modules.
        self.assertIsNone(gp.evaluate("""async () => {
            const pending=buildGameplayUnifiedJson();
            const input=document.getElementById('encounter_tables');
            input.value='{changed-during-export';
            input.dispatchEvent(new Event('input',{bubbles:true}));
            return await pending;
        }"""))
        expect(gp.locator('#mapFormNotice')).to_be_visible()
        gp.locator('#encounter_tables').fill(json.dumps(table))
        after=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(after['visual'],before['visual'])
        self.assertEqual(after['cells'],before['cells'])
        self.assertEqual(after['metadata']['name'],'修正した地図')
        self.assertEqual(after['gameplay']['encounter_tables'],table)
        self.apply_unified(gp,after,'fixed-unified-form.json',gameplay=True)
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn'),after)

    def test_25_partial_export_and_cancel_preserve_retained_images_and_changes(self):
        self.load(self.fixture())
        source=self.download_unified(self.page,'#visualUnifiedJsonExport')
        gp=self.gameplay_page()
        self.apply_unified(gp,source,'images-to-keep.json',gameplay=True)
        gp.locator('#map_name').fill('画像と一緒に保存する名前'); gp.locator('#map_name').press('Tab')
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        normal=self.download_unified(gp,'#exportJsonBtn')
        self.assertEqual(normal['name'],'画像と一緒に保存する名前')
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        expect(gp.locator('#mapSaveStatus')).to_contain_text('地図設定だけ')
        self.upload_unified(gp,'#gameplayUnifiedImportFile',source,'replace-images.json')
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_enabled()
        gp.once('dialog',lambda d:d.dismiss())
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('取り消し')
        expect(gp.locator('#applyGameplayUnifiedImport')).to_be_enabled()
        expect(gp.locator('#gameplayExportScope')).to_contain_text('images-to-keep.json')
        expect(gp.locator('#map_name')).to_have_value('画像と一緒に保存する名前')
        saved=self.download_unified(gp,'#exportUnifiedJsonBtn')
        self.assertEqual(saved['visual'],source['visual'])
        self.assertEqual(saved['metadata']['name'],normal['name'])
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','exported')
        gp.locator('#applyGameplayUnifiedImport').click()
        expect(gp.locator('#gameplayUnifiedImportSummary')).to_contain_text('適用完了')
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','opened')
        self.apply_unified(gp,saved,'reopened-images.json',gameplay=True)
        self.assertEqual(self.download_unified(gp,'#exportUnifiedJsonBtn'),saved)
        gp.screenshot(path=str(OUT/'map-saved-with-images.png'),full_page=True)

    def test_26_late_export_does_not_mark_newer_edits_or_another_map_saved(self):
        gp=self.gameplay_page()
        gp.locator('#map_name').fill('先に書き出す名前'); gp.locator('#map_name').press('Tab')
        gp.evaluate('''() => {
            window.nativePrepareExport=prepareGameplayUnifiedExport;
            prepareGameplayUnifiedExport=async () => {
                const result=await window.nativePrepareExport();
                return await new Promise(resolve=>{window.releasePreparedExport=()=>{window.releasePreparedExport=null;resolve(result);};});
            };
        }''')
        gp.locator('#exportUnifiedJsonBtn').click()
        gp.wait_for_function('typeof window.releasePreparedExport === "function"')
        gp.locator('#map_name').fill('書出し開始後の追加編集'); gp.locator('#map_name').press('Tab')
        with gp.expect_download() as event: gp.evaluate('window.releasePreparedExport()')
        saved=json.loads(Path(event.value.path()).read_text())
        self.assertEqual(saved['metadata']['name'],'先に書き出す名前')
        self.assertEqual(gp.evaluate('state.map.name'),'書出し開始後の追加編集')
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','dirty')
        gp.locator('#exportUnifiedJsonBtn').click()
        gp.wait_for_function('typeof window.releasePreparedExport === "function"')
        gp.once('dialog',lambda d:d.accept())
        gp.locator('#newMapBtn').click()
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','new')
        with gp.expect_download() as event: gp.evaluate('window.releasePreparedExport()')
        self.assertEqual(json.loads(Path(event.value.path()).read_text())['metadata']['name'],'書出し開始後の追加編集')
        expect(gp.locator('#mapSaveStatus')).to_have_attribute('data-state','new')
        self.assertEqual(gp.evaluate('state.map.map_id'),'new_map')
        gp.evaluate('() => { prepareGameplayUnifiedExport=window.nativePrepareExport; }')

    def set_background(self,color):
        self.page.locator('#backgroundColor').evaluate('(e,c)=>{e.value=c;e.dispatchEvent(new Event("input",{bubbles:true}));}',color)

    def image_fixture(self):
        import base64
        return {'version':1,'type':'dq1editor-image','width':8,'height':8,
            'pixels':base64.b64encode(bytes([221,34,51,255])*64).decode(),
            'alpha':True,'settings':{'sampling':'nearest','colors':16,'dithering':False,'quantization':'simple','customPalette':[]},
            'metadata':{'sourceName':'source.png','monsterAsset':None}}

    def open_image_fixture(self):
        self.page.locator('#modeImageBtn').click()
        self.upload_unified(self.page,'#imageJsonFile',self.image_fixture(),'editable-image.json')
        expect(self.page.locator('#imageStatus')).to_contain_text('画像JSONを読み込みました')

    def leave_is_blocked(self):
        return self.page.evaluate('() => { const e=new Event("beforeunload",{cancelable:true});dispatchEvent(e);return e.defaultPrevented; }')

    def test_27_visual_save_scope_and_new_map_cancel(self):
        self.load(self.fixture()); page=self.page; status=page.locator('#visualSaveStatus')
        expect(status).to_have_attribute('data-state','opened')
        self.select(0); page.locator('#zoomIn').click()
        expect(status).to_have_attribute('data-state','opened')
        self.assertFalse(self.leave_is_blocked())
        page.locator('#tool').select_option('rasterPen'); page.locator('#color').fill('#00cc44')
        page.locator('#view').click(position={'x':30,'y':30})
        expect(status).to_have_attribute('data-state','dirty')
        painted=self.export()
        self.assertNotEqual(painted['cells'][0]['layers'][0]['data'],self.fixture()['cells'][0]['layers'][0]['data'])
        self.set_background('#345678')
        expect(status).to_have_attribute('data-state','dirty')
        with page.expect_download(): page.locator('#mapImageExport').click()
        expect(status).to_have_attribute('data-state','dirty')
        self.export('cell')
        expect(status).to_have_attribute('data-state','dirty')
        self.assertTrue(self.leave_is_blocked())
        saved=self.export()
        self.assertEqual(saved['backgroundColor'],'#345678')
        expect(status).to_have_attribute('data-state','exported')
        self.assertFalse(self.leave_is_blocked())
        self.set_background('#123456')
        before=page.locator('#view').evaluate('c=>c.toDataURL()')
        page.once('dialog',lambda d:d.dismiss()); page.locator('#rebuild').click()
        self.assertEqual(page.locator('#view').evaluate('c=>c.toDataURL()'),before)
        expect(status).to_have_attribute('data-state','dirty')
        page.once('dialog',lambda d:d.accept()); page.locator('#rebuild').click()
        expect(status).to_have_attribute('data-state','new')

    def test_28_visual_unified_cancel_keeps_gameplay_and_requires_combined_save(self):
        self.load(self.fixture()); page=self.page
        source=self.download_unified(page,'#visualUnifiedJsonExport')
        source['metadata']['map_id']='retained-gameplay'
        source['cells'][0]['passable']=False
        self.apply_unified(page,source,'gameplay-to-keep.json')
        self.set_background('#345678')
        self.export()
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','dirty')
        expect(page.locator('#visualSaveStatus')).to_contain_text('画像と設定をまとめて保存')
        self.upload_unified(page,'#visualUnifiedImportFile',source,'replace-visual.json')
        expect(page.locator('#visualUnifiedImportApply')).to_be_enabled()
        page.once('dialog',lambda d:d.dismiss()); page.locator('#visualUnifiedImportApply').click()
        expect(page.locator('#visualUnifiedImportStatus')).to_contain_text('取り消し')
        expect(page.locator('#visualExportScope')).to_contain_text('gameplay-to-keep.json')
        saved=self.download_unified(page,'#visualUnifiedJsonExport')
        self.assertEqual(saved['visual']['background'],'#345678')
        self.assertEqual(saved['cells'],source['cells'])
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','exported')
        page.locator('#visualUnifiedImportApply').click()
        expect(page.locator('#visualUnifiedImportStatus')).to_contain_text('適用完了')

    def test_29_image_pixels_undo_save_and_cancel_import(self):
        self.open_image_fixture(); page=self.page; status=page.locator('#imageSaveStatus')
        expect(status).to_have_attribute('data-state','opened')
        page.locator('#imageZoom').fill('10')
        expect(status).to_have_attribute('data-state','opened')
        page.locator('#imageColor').fill('#00cc44')
        page.locator('#imageCanvas').click(position={'x':15,'y':15})
        expect(status).to_have_attribute('data-state','dirty')
        page.locator('#imageUndo').click()
        expect(status).to_have_attribute('data-state','opened')
        page.locator('#imageRedo').click()
        with page.expect_download(): page.locator('#imagePngExport').click()
        expect(status).to_have_attribute('data-state','dirty')
        before=page.locator('#imageCanvas').evaluate('c=>c.toDataURL()')
        page.once('dialog',lambda d:d.dismiss())
        self.upload_unified(page,'#imageJsonFile',self.image_fixture(),'replacement.json')
        expect(page.locator('#imageStatus')).to_contain_text('取り消し')
        self.assertEqual(page.locator('#imageCanvas').evaluate('c=>c.toDataURL()'),before)
        saved=self.download_unified(page,'#imageJsonExport')
        expect(status).to_have_attribute('data-state','exported')
        page.locator('#imageDither').check()
        expect(status).to_have_attribute('data-state','dirty')
        page.once('dialog',lambda d:d.accept())
        self.upload_unified(page,'#imageJsonFile',saved,'replacement.json')
        expect(page.locator('#imageStatus')).to_contain_text('画像JSONを読み込みました')
        expect(status).to_have_attribute('data-state','opened')

    def test_30_redot_cancel_preserves_edited_pixels(self):
        import io
        from PIL import Image
        page=self.page; page.locator('#modeImageBtn').click()
        png=io.BytesIO(); Image.new('RGBA',(8,8),(221,34,51,255)).save(png,format='PNG')
        page.locator('#imageSourceFile').set_input_files({'name':'red.png','mimeType':'image/png','buffer':png.getvalue()})
        expect(page.locator('#imageStatus')).to_contain_text('red.png')
        page.locator('#imageWidth').fill('8'); page.locator('#imageWidth').press('Tab')
        page.locator('#imagePixelate').click()
        page.locator('#imageColor').fill('#00cc44'); page.locator('#imageCanvas').click(position={'x':30,'y':30})
        before=page.locator('#imageCanvas').evaluate('c=>c.toDataURL()')
        page.once('dialog',lambda d:d.dismiss()); page.locator('#imagePixelate').click()
        expect(page.locator('#imageStatus')).to_contain_text('取り消し')
        self.assertEqual(page.locator('#imageCanvas').evaluate('c=>c.toDataURL()'),before)
        page.once('dialog',lambda d:d.accept()); page.locator('#imagePixelate').click()
        self.assertNotEqual(page.locator('#imageCanvas').evaluate('c=>c.toDataURL()'),before)
        expect(page.locator('#imageSaveStatus')).to_have_attribute('data-state','dirty')

    def test_31_modes_have_independent_save_state_and_invalid_file_keeps_work(self):
        self.load(self.fixture()); self.set_background('#345678')
        self.open_image_fixture(); page=self.page
        page.locator('#imageDither').check()
        self.download_unified(page,'#imageJsonExport')
        self.assertTrue(self.leave_is_blocked())
        page.locator('#modeMapBtn').click()
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','dirty')
        self.upload_unified(page,'#mapJsonFile',{},'wrong-map.json')
        expect(page.locator('#mapJsonStatus')).to_contain_text('読込失敗')
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','dirty')
        page.once('dialog',lambda d:d.dismiss())
        self.upload_unified(page,'#mapJsonFile',self.fixture(),'replace-map.json')
        expect(page.locator('#mapJsonStatus')).to_contain_text('取り消し')
        self.select(0); page.locator('#cellAddRaster').click()
        layer_count=page.locator('#cellLayerList input[type=radio]').count()
        page.once('dialog',lambda d:d.dismiss())
        cell={'format':'dq1editor-visual-cell','version':2,'n':8,'cx':0,'cy':0,'cell':self.fixture()['cells'][0]}
        self.upload_unified(page,'#cellJsonFile',cell,'replace-cell.json')
        expect(page.locator('#cellJsonStatus')).to_contain_text('取り消し')
        self.assertEqual(page.locator('#cellLayerList input[type=radio]').count(),layer_count)
        self.assertEqual(self.export()['backgroundColor'],'#345678')
        self.assertFalse(self.leave_is_blocked())
        page.locator('#modeImageBtn').click()
        expect(page.locator('#imageDither')).to_be_checked()
        expect(page.locator('#imageSaveStatus')).to_have_attribute('data-state','exported')

    def test_32_export_snapshot_does_not_mark_later_edits_or_rebuilt_map_saved(self):
        self.load(self.fixture()); page=self.page; self.set_background('#345678')
        page.evaluate('''() => {
          window.originalDownloadClick=HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click=function(){
            if(this.download.endsWith('.json')) {
              const b=document.querySelector('#backgroundColor');b.value='#123456';b.dispatchEvent(new Event('input',{bubbles:true}));
            }
            return window.originalDownloadClick.call(this);
          };
        }''')
        saved=self.export()
        self.assertEqual(saved['backgroundColor'],'#345678')
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','dirty')
        page.evaluate('''() => { HTMLAnchorElement.prototype.click=function(){
          if(this.download.endsWith('.json')) document.querySelector('#rebuild').click();
          return window.originalDownloadClick.call(this);
        }; }''')
        page.once('dialog',lambda d:d.accept())
        self.export()
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','new')
        page.evaluate('() => { HTMLAnchorElement.prototype.click=window.originalDownloadClick; }')

    def test_33_failed_download_and_unbaked_tool_do_not_claim_complete_save(self):
        self.open_image_fixture(); page=self.page
        page.locator('#imageDither').check()
        page.evaluate('''() => {
          window.originalDownloadClick=HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click=function(){if(this.download) throw new Error('download blocked');return window.originalDownloadClick.call(this);};
        }''')
        page.locator('#imageJsonExport').click()
        expect(page.locator('#imageSaveStatus')).to_have_attribute('data-state','error')
        self.assertTrue(self.leave_is_blocked())
        page.evaluate('() => { HTMLAnchorElement.prototype.click=window.originalDownloadClick; }')
        self.download_unified(page,'#imageJsonExport')
        expect(page.locator('#imageSaveStatus')).to_have_attribute('data-state','exported')
        page.locator('#modeMapBtn').click(); self.select(0)
        page.locator('#tool').select_option('bakeLayer'); page.locator('#toolLayerEditButton').click()
        page.locator('#bakeAddRaster').click()
        self.export()
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','dirty')
        expect(page.locator('#visualSaveStatus')).to_contain_text('仮置きした絵はJSONに入りません')
        self.assertTrue(self.leave_is_blocked())
        page.locator('#bakeRemoveLayer').click()
        expect(page.locator('#visualSaveStatus')).to_have_attribute('data-state','exported')

    def test_34_save_status_fits_narrow_screen_in_both_modes(self):
        self.load(self.fixture()); self.set_background('#345678'); page=self.page
        page.set_viewport_size({'width':390,'height':844})
        for selector in ['#visualSaveStatus','#imageSaveStatus']:
            if selector=='#imageSaveStatus':
                self.open_image_fixture(); page.locator('#imageDither').check()
            status=page.locator(selector); status.scroll_into_view_if_needed()
            expect(status).to_have_attribute('data-state','dirty')
            box=status.bounding_box()
            self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
            self.assertLess(box['height'],160,'保存案内が描画領域の高さまで引き伸ばされていないこと')
            canvas=page.locator('#canvasWrap').bounding_box()
            self.assertLessEqual(canvas['y']-(box['y']+box['height']),16)
            self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
            page.screenshot(path=str(OUT/(selector[1:]+'-390.png')),full_page=True)

    def test_35_late_map_png_cannot_change_a_rebuilt_map(self):
        import io
        from PIL import Image
        self.load(self.fixture()); page=self.page
        page.evaluate('''() => {
          const proto=HTMLImageElement.prototype, descriptor=Object.getOwnPropertyDescriptor(proto,'src');
          window.pendingMapImage=false;
          Object.defineProperty(proto,'src',{...descriptor,set(value){
            if(!value.startsWith('blob:')) return descriptor.set.call(this,value);
            Object.defineProperty(proto,'src',descriptor);
            window.pendingMapImage=true;
            window.releaseMapImage=()=>descriptor.set.call(this,value);
          }});
        }''')
        png=io.BytesIO(); Image.new('RGBA',(16,8),(255,0,0,255)).save(png,format='PNG')
        page.locator('#mapImageFile').set_input_files({'name':'slow-map.png','mimeType':'image/png','buffer':png.getvalue()})
        page.wait_for_function('window.pendingMapImage')
        page.locator('#rebuild').click()
        before=self.export()
        page.evaluate('window.releaseMapImage()')
        expect(page.locator('#mapJsonStatus')).to_contain_text('前の画像読込を取り消し')
        self.assertEqual(self.export(),before)

if __name__ == '__main__':
    unittest.main(verbosity=2)
