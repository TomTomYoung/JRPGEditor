"""Real HTTP/Chromium integration tests; run from repository root, never mocks the app modules."""
import base64
import io
import zipfile
from PIL import Image
import json
import os
import struct
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'artifacts' / 'asset-library'
PREFIX = '/DQ1Editor/'

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404); return
        self.path = '/' + self.path[len(PREFIX):]
        super().do_GET()
    def log_message(self, *args):
        pass

class AssetLibraryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        OUT.mkdir(parents=True, exist_ok=True)
        cls.server=ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler,directory=str(ROOT)))
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
        cls.base=f'http://127.0.0.1:{cls.server.server_port}{PREFIX}'
        cls.play=sync_playwright().start()
        options={'headless':True}
        if os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'):
            options['executable_path']=os.environ['PLAYWRIGHT_CHROMIUM_EXECUTABLE']
        cls.browser=cls.play.chromium.launch(**options)
    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.play.stop();cls.server.shutdown();cls.server.server_close()
    def setUp(self):
        self.context=self.browser.new_context(viewport={'width':1500,'height':1000},accept_downloads=True)
        # This legacy suite exercises advanced controls directly. The beginner suite
        # separately checks their collapsed default and guide-based navigation.
        self.context.add_init_script("document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('details.dq-advanced').forEach(d=>d.open=true))")
        self.page=self.context.new_page();self.errors=[]
        self.page.on('pageerror',lambda e:self.errors.append(str(e)))
    def tearDown(self):
        if self.errors:
            (OUT / f'{self._testMethodName}-errors.json').write_text(json.dumps(self.errors,ensure_ascii=False))
        self.page.screenshot(path=str(OUT/f'{self._testMethodName}.png'),full_page=True)
        self.context.close()
    def open(self, suffix='assets.html'):
        self.page.goto(self.base+suffix)
        expect(self.page.locator('body')).to_have_attribute('data-ready','true')
        expect(self.page.locator('#reviewForm')).to_be_enabled()
    def cards(self):
        return self.page.locator('#gallery button.asset')
    def scale_catalog(self, count=1001):
        """Synthetic metadata and real sprite pixels; app modules and HTTP IO stay real."""
        manifest_path=ROOT/'assets/characters/child-generated-r001/generated-32/manifest.json'
        template=json.loads(manifest_path.read_text());atlas=manifest_path.with_name('atlas.png').read_bytes()
        collections=[{'id':f'scale-{i:04d}','name':f'検証セット {i:04d} / 32px','kind':'tileset',
                      'manifest':f'assets/catalog-scale/scale-{i:04d}/manifest.json'} for i in range(count)]
        catalog={'format':'dq1editor-asset-catalog','version':1,'collections':collections}
        self.page.route('**/assets/catalog.json',lambda r:r.fulfill(json=catalog))
        requests=[]
        def resource(route):
            path=route.request.url.split('/assets/catalog-scale/')[1];requests.append(path)
            if path.endswith('/manifest.json'):
                manifest={**template,'tileset_id':path.split('/')[0]};route.fulfill(json=manifest)
            elif path.endswith('/atlas.png'):route.fulfill(content_type='image/png',body=atlas)
            else:route.fulfill(status=404,body='unexpected fixture request')
        self.page.route('**/assets/catalog-scale/**',resource)
        return catalog,requests
    def test_01_real_manifest_and_sample(self):
        self.open();expect(self.cards()).to_have_count(36)
        expect(self.page.locator('#stats')).to_contain_text('86')
        expect(self.page.locator('#autotileGallery button')).to_have_count(16)
        self.assertEqual(self.page.locator('#sampleCanvas').get_attribute('width'),'480')
        self.assertFalse(self.errors)
        self.page.screenshot(path=str(OUT/'desktop.png'),full_page=True)
    def test_02_search_filters_and_empty(self):
        self.open();self.page.locator('#search').fill('town entrance');expect(self.cards()).to_have_count(1)
        self.page.locator('#search').fill('草原');self.assertGreater(self.cards().count(),0)
        self.page.locator('#search').fill('not-an-asset');expect(self.page.locator('#empty')).to_be_visible()
        self.page.locator('#search').fill('');self.page.locator('#mode').select_option('all');expect(self.cards()).to_have_count(86)
        self.page.locator('#mode').select_option('animation');expect(self.cards()).to_have_count(17)
    def test_03_mask_selection_and_frame_control(self):
        self.open();self.page.locator('#autotileGallery button').first.click()
        expect(self.page.locator('#selectedMeta')).to_contain_text('ID 100')
        self.page.locator('#frame').evaluate("e=>{e.value='3';e.dispatchEvent(new Event('input',{bubbles:true}))}")
        expect(self.page.locator('#frameInfo')).to_contain_text('ID 103')
        self.page.locator('#animate').check();self.page.wait_for_timeout(240)
        self.assertFalse(self.errors)
    def test_04_png_download_is_original_size(self):
        self.open()
        with self.page.expect_download() as event:self.page.locator('#savePNG').click()
        f=OUT/'tile.png';event.value.save_as(f);data=f.read_bytes()
        self.assertEqual(data[:8],b'\x89PNG\r\n\x1a\n');self.assertEqual(struct.unpack('>II',data[16:24]),(16,16))
    def test_05_source_project_and_manifest_download(self):
        self.open()
        with self.page.expect_download() as event:self.page.locator('#saveProject').click()
        f=OUT/'project.json';event.value.save_as(f);project=json.loads(f.read_text())
        self.assertEqual(project['schemaVersion'],'paint-project/0.1')
        self.assertEqual(project['width'],16)
        with self.page.expect_download() as event:self.page.locator('#saveManifest').click()
        f=OUT/'manifest.json';event.value.save_as(f);self.assertEqual(len(json.loads(f.read_text())['tiles']),86)
    def test_06_personal_review_persists_without_approval(self):
        self.open();self.page.locator('#favorite').check();self.page.locator('#reviewStatus').select_option('revise');self.page.locator('#reviewNote').fill('接続を再確認');self.page.locator('#saveReview').click()
        self.page.reload();expect(self.page.locator('#reviewForm')).to_be_enabled();expect(self.page.locator('#reviewNote')).to_have_value('接続を再確認')
        self.page.locator('#favoritesOnly').check();expect(self.cards()).to_have_count(1)
        with self.page.expect_download() as event:self.page.locator('#exportReviews').click()
        f=OUT/'reviews.json';event.value.save_as(f);d=json.loads(f.read_text());self.assertEqual(d['records'][0]['status'],'revise');self.assertNotIn('approved',d['records'][0])
    def test_07_stale_review_keeps_note_and_requires_recheck(self):
        self.open();self.page.locator('#reviewNote').fill('以前のメモ');self.page.locator('#saveReview').click()
        self.page.evaluate("""() => {const k=Object.keys(localStorage).find(k=>k.startsWith('dq1editor:asset-reviews:'));const d=JSON.parse(localStorage[k]);d.records[0].fingerprint='0'.repeat(64);localStorage[k]=JSON.stringify(d)}""")
        self.page.reload();expect(self.page.locator('#reviewState')).to_contain_text('更新');expect(self.page.locator('#reviewNote')).to_have_value('以前のメモ')
        self.page.locator('#reviewFilter').select_option('stale');expect(self.cards()).to_have_count(1)
    def test_08_corrupt_storage_is_not_silently_overwritten(self):
        self.page.add_init_script("localStorage.setItem('dq1editor:asset-reviews:v1:/DQ1Editor/','{broken')")
        self.open();expect(self.page.locator('#storageStatus')).to_contain_text('上書き')
        self.page.locator('#reviewNote').fill('new');self.page.locator('#saveReview').click()
        self.assertEqual(self.page.evaluate("localStorage.getItem('dq1editor:asset-reviews:v1:/DQ1Editor/')"),'{broken')
        expect(self.page.locator('#storageStatus')).to_contain_text('このタブのみ')
    def test_09_invalid_review_import_is_rejected(self):
        self.open();self.page.locator('#importReviews').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"format":"bad"}'})
        expect(self.page.locator('#loadError')).to_be_visible();expect(self.page.locator('#reviewNote')).to_have_value('')
    def test_10_failed_catalog_has_visible_error(self):
        self.page.route('**/assets/catalog.json',lambda r:r.fulfill(status=404,body='missing'))
        self.page.goto(self.base+'assets.html');expect(self.page.locator('#loadError')).to_contain_text('404')
    def test_11_invalid_sample_does_not_destroy_gallery(self):
        self.page.route('**/sample-map.json',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        self.open();expect(self.cards()).to_have_count(36);expect(self.page.locator('#sampleWarning')).to_contain_text('読めません')
    def test_12_monsters_use_repository_manifest(self):
        self.open();self.page.locator('[data-collection="monsters"]').click()
        expect(self.page.locator('body')).to_have_attribute('data-collection','monsters')
        count=len(json.loads((ROOT/'assets/monsters/manifest.json').read_text())['monsters'])
        expect(self.cards()).to_have_count(count);expect(self.page.locator('#reviewForm')).to_be_enabled()
        self.assertIn('/approved/',self.cards().first.locator('img').get_attribute('src'))
        expect(self.page.locator('#mapSection')).to_be_hidden();expect(self.page.locator('#editTile')).to_be_hidden()
        self.assertFalse(self.errors)
    def test_13_editor_handoff_preserves_id_and_pixels(self):
        self.open();self.page.locator('#search').fill('town_entrance');self.cards().first.click()
        with self.context.expect_page() as event:self.page.locator('#editTile').click()
        page=event.value;page.wait_for_load_state();expect(page.locator('body')).to_have_attribute('data-library-loaded','overworld')
        expect(page.locator('#tileId')).to_have_value('8');expect(page.locator('#tileLibrary .tile')).to_have_count(86)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#chipCanvas').click(position={'x':30,'y':30});expect(page.locator('#chipUndo')).to_be_enabled();page.locator('#chipUndo').click()
        expect(self.page.locator('#selectedMeta')).to_contain_text('ID 8')
        page.screenshot(path=str(OUT/'editor-handoff.png'),full_page=True);page.close(run_before_unload=False)
    def test_14_unknown_editor_id_rejected_before_import(self):
        self.page.goto(self.base+'tileset.html?asset=overworld&tile=999999')
        expect(self.page.locator('#libraryImportStatus')).to_contain_text('存在しません')
        expect(self.page.locator('#tileLibrary .tile')).to_have_count(0)
    def test_15_unsaved_note_cancel_keeps_selection(self):
        self.open();self.page.locator('#reviewNote').fill('未保存')
        self.page.once('dialog',lambda d:d.dismiss());self.page.locator('#gallery [data-id="1"]').click()
        expect(self.page.locator('#selectedMeta')).to_contain_text('ID 0');expect(self.page.locator('#reviewNote')).to_have_value('未保存')
    def test_16_mobile_layout_and_controls(self):
        self.page.set_viewport_size({'width':430,'height':900});self.open();self.page.locator('#search').fill('castle_entrance');self.cards().first.click()
        expect(self.page.locator('#selectedMeta')).to_contain_text('ID 9')
        self.assertLessEqual(self.page.evaluate('document.documentElement.scrollWidth'),432)
        self.page.screenshot(path=str(OUT/'mobile.png'),full_page=True)
    def test_17_rapid_collection_switch_does_not_apply_old_response(self):
        self.open();self.page.evaluate("document.querySelector('#collections [data-collection=monsters]').click();document.querySelector('#collections [data-collection=overworld]').click()")
        expect(self.page.locator('body')).to_have_attribute('data-collection','overworld');self.page.wait_for_timeout(800);expect(self.page.locator('body')).to_have_attribute('data-collection','overworld')
        expect(self.cards()).to_have_count(36);self.assertFalse(self.errors)

    def test_18_transparent_walk_sample_has_no_previous_frame_ghost(self):
        for size in (32,16):
            self.open(f'assets.html?collection=hero-generated-r001-{size}')
            self.page.evaluate("""async size=>{
                window.heroExpected=[];
                for(let f=0;f<2;f++){
                    const im=new Image();im.src=`assets/characters/hero-generated-r001/evidence/sample-map-${size}-f${f}.png`;await im.decode();
                    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);
                    heroExpected.push(c.getContext('2d').getImageData(0,0,c.width,c.height).data);
                }
            }""",size)
            self.page.locator('#animate').check()
            result=self.page.evaluate(r"""async()=>{
                const seen=new Set(),failures=[],until=performance.now()+900;
                while(performance.now()<until){
                    const match=document.getElementById('frameInfo').textContent.match(/^(\d+) \/ 2/);
                    if(match){
                        const f=Number(match[1])-1,c=document.getElementById('sampleCanvas'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                        seen.add(f);if(!a.every((v,i)=>v===heroExpected[f][i]))failures.push(f);
                    }
                    await new Promise(r=>setTimeout(r,25));
                }
                return {phases:[...seen].sort(),failures};
            }""")
            self.assertEqual(result['phases'],[0,1]);self.assertEqual(result['failures'],[])
            self.page.locator('#animate').uncheck()
        self.assertFalse(self.errors)

    def test_19_large_catalog_deep_link_search_and_editor_handoff(self):
        catalog,requests=self.scale_catalog()
        self.open('assets.html?collection=scale-1000')
        expect(self.page.locator('#collections button')).to_have_count(1)
        expect(self.page.locator('#collections [data-collection="scale-1000"]')).to_have_attribute('aria-pressed','true')
        expect(self.page.locator('#collectionCount')).to_contain_text('1001–1001 / 1001')
        self.assertEqual(requests,['scale-1000/manifest.json','scale-1000/atlas.png'])
        (OUT/'catalog-scale.json').write_text(json.dumps({'collections':1001,'json_bytes':len(json.dumps(catalog,ensure_ascii=False).encode()),'initial_selected':'scale-1000','initial_resource_requests':list(requests),'ready_ms':round(self.page.evaluate('performance.now()'),2),'rendered_collection_buttons':1},ensure_ascii=False,indent=2))
        self.page.locator('#collectionSearch').fill('検証 0999 32PX')
        expect(self.page.locator('#collections button')).to_have_count(1)
        self.page.locator('#collections button').click()
        expect(self.page.locator('body')).to_have_attribute('data-collection','scale-0999')
        expect(self.page.locator('#reviewForm')).to_be_enabled()
        expect(self.page.locator('#editTile')).to_have_attribute('href',self.base+'tileset.html?asset=scale-0999&tile=0')
        # Use the same fixture endpoints in the new editor tab.
        self.context.route('**/assets/catalog.json',lambda r:r.fulfill(json=catalog))
        template=json.loads((ROOT/'assets/characters/child-generated-r001/generated-32/manifest.json').read_text())
        self.context.route('**/assets/catalog-scale/scale-0999/manifest.json',lambda r:r.fulfill(json={**template,'tileset_id':'scale-0999'}))
        self.context.route('**/assets/catalog-scale/scale-0999/atlas.png',lambda r:r.fulfill(content_type='image/png',body=(ROOT/'assets/characters/child-generated-r001/generated-32/atlas.png').read_bytes()))
        with self.context.expect_page() as event:self.page.locator('#editTile').click()
        editor=event.value;expect(editor.locator('body')).to_have_attribute('data-library-loaded','scale-0999')
        expect(editor.locator('#tileLibrary .tile')).to_have_count(8);expect(editor.locator('#tileId')).to_have_value('0')
        editor.close(run_before_unload=False)
        self.page.locator('#showCurrentCollection').click()
        expect(self.page.locator('#collections button')).to_have_count(25)
        expect(self.page.locator('#collections [data-collection="scale-0999"]')).to_have_attribute('aria-pressed','true')
        expect(self.page.locator('#collections [data-collection="scale-0999"]')).to_be_in_viewport(ratio=0.9)
        self.assertEqual(requests,['scale-1000/manifest.json','scale-1000/atlas.png','scale-0999/manifest.json','scale-0999/atlas.png'])
        self.assertFalse(self.errors)

    def test_20_catalog_navigation_does_not_load_or_discard_unsaved_notes(self):
        _,requests=self.scale_catalog();self.open()
        self.page.locator('#reviewNote').fill('未保存のメモ')
        self.page.locator('#collectionNext').click()
        expect(self.page.locator('#collectionCount')).to_contain_text('26–50 / 1001')
        expect(self.page.locator('#collections button')).to_have_count(25)
        self.page.locator('#collectionPrevious').click()
        self.page.locator('#collectionSearch').fill('not-found');expect(self.page.locator('#collectionEmpty')).to_be_visible()
        self.page.locator('#collectionSearch').fill('0999');expect(self.page.locator('#collections button')).to_have_count(1)
        self.page.once('dialog',lambda d:d.dismiss());self.page.locator('#collections button').click()
        expect(self.page.locator('body')).to_have_attribute('data-collection','scale-0000')
        expect(self.page.locator('#reviewNote')).to_have_value('未保存のメモ')
        self.assertEqual(requests,['scale-0000/manifest.json','scale-0000/atlas.png'])
        self.page.locator('#showCurrentCollection').click()
        expect(self.page.locator('#collections [data-collection="scale-0000"]')).to_have_attribute('aria-pressed','true')
        self.page.locator('#reviewNote').fill('');self.page.locator('#saveReview').click()
        self.assertFalse(self.errors)

    def test_21_catalog_type_filter_failure_and_reload_keep_saved_review(self):
        self.open('assets.html?collection=child-generated-r001-16')
        self.page.locator('#reviewNote').fill('末尾セットのメモ');self.page.locator('#saveReview').click()
        self.page.locator('#collectionType').select_option('monsters');expect(self.page.locator('#collections button')).to_have_count(1)
        expect(self.page.locator('#collections button')).to_have_attribute('data-collection','monsters')
        self.page.route('**/assets/catalog.json',lambda r:r.fulfill(status=503,body='temporary failure'))
        self.page.locator('#reload').click();expect(self.page.locator('#loadError')).to_contain_text('503')
        expect(self.page.locator('body')).to_have_attribute('data-collection','child-generated-r001-16')
        expect(self.page.locator('#reviewNote')).to_have_value('末尾セットのメモ')
        self.page.unroute('**/assets/catalog.json');self.page.locator('#reload').click()
        expect(self.page.locator('#loadError')).to_be_hidden()
        expect(self.page.locator('#collections [data-collection="child-generated-r001-16"]')).to_have_attribute('aria-pressed','true')
        expect(self.page.locator('#reviewNote')).to_have_value('末尾セットのメモ')
        expect(self.page.locator('#reviewForm')).to_be_enabled()
        self.assertFalse(self.errors)

    def test_22_large_catalog_mobile_has_bounded_list_and_no_overflow(self):
        self.scale_catalog();self.page.set_viewport_size({'width':430,'height':900});self.open()
        expect(self.page.locator('#collections button')).to_have_count(25)
        expect(self.page.locator('#collectionCount')).to_be_visible();expect(self.page.locator('#collectionCount')).to_contain_text('1001件')
        expect(self.page.locator('#currentCollection')).to_be_visible();expect(self.page.locator('#collectionEmpty')).to_be_hidden()
        self.assertLessEqual(self.page.locator('#collections').bounding_box()['height'],360)
        self.page.locator('#collectionSearch').fill('no-matching-set');expect(self.page.locator('#collectionEmpty')).to_be_visible()
        self.page.locator('#collectionSearch').fill('1000');expect(self.page.locator('#collections button')).to_have_count(1)
        expect(self.page.locator('#collectionEmpty')).to_be_hidden()
        self.page.locator('#collections button').click();expect(self.page.locator('body')).to_have_attribute('data-collection','scale-1000')
        self.assertLessEqual(self.page.evaluate('document.documentElement.scrollWidth'),432)
        self.assertFalse(self.errors)

    def test_23_catalog_json_byte_limit_still_rejects_oversized_input(self):
        self.page.route('**/assets/catalog.json',lambda r:r.fulfill(status=200,headers={'content-type':'application/json','content-length':str(8*1024*1024+1)},body='{}'))
        self.page.goto(self.base+'assets.html');expect(self.page.locator('#loadError')).to_contain_text('JSONが大きすぎます')
        expect(self.page.locator('#collections button')).to_have_count(0)
        self.assertFalse(self.errors)

    def check_static_character_roundtrip(self, role, directions=()):
        batch = ROOT / f'assets/characters/{role}-generated-r001'
        expected = json.loads((batch / 'evidence/pixels.json').read_text())

        def check_download(page, button, size, expected_hash):
            with page.expect_download() as download:
                page.locator(button).click()
            data = base64.b64encode(Path(download.value.path()).read_bytes()).decode()
            pixel_hash = page.evaluate('''async data => {
                const blob = await (await fetch('data:image/png;base64,' + data)).blob();
                const image = await createImageBitmap(blob);
                const canvas = document.createElement('canvas');
                canvas.width = image.width; canvas.height = image.height;
                const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
                const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
                const digest = await crypto.subtle.digest('SHA-256', pixels);
                return [image.width, image.height, Array.from(new Uint8Array(digest),
                    byte => byte.toString(16).padStart(2,'0')).join('')];
            }''', data)
            self.assertEqual(pixel_hash, [size, size, expected_hash])

        for size in (32, 16):
            with self.subTest(size=size):
                collection = f'{role}-generated-r001-{size}'
                self.open('assets.html?collection=' + collection)
                expect(self.page.locator('body')).to_have_attribute('data-collection', collection)
                frames = ([expected[str(size)][d] for d in directions] if directions else [expected[str(size)]])
                expect(self.cards()).to_have_count(len(frames))
                for tile_id, frame in enumerate(frames):
                    with self.subTest(tile=tile_id):
                        self.page.locator(f'#gallery button[data-id="{tile_id}"]').click()
                        check_download(self.page, '#savePNG', size, frame['rgba_sha256'])
                        with self.context.expect_page() as event:
                            self.page.locator('#editTile').click()
                        editor = event.value
                        try:
                            expect(editor.locator('body')).to_have_attribute('data-library-loaded', collection)
                            expect(editor.locator('#tileId')).to_have_value(str(tile_id))
                            check_download(editor, '#exportTile', size, frame['rgba_sha256'])
                        finally:
                            editor.close(run_before_unload=False)
        self.assertFalse(self.errors)

    def test_24_static_king_pixel_roundtrip(self):
        self.check_static_character_roundtrip('king')

    def test_25_static_princess_pixel_roundtrip(self):
        self.check_static_character_roundtrip('princess')

    def test_26_four_idle_directions_pixel_roundtrip(self):
        self.check_static_character_roundtrip('hero-idle', ('down','left','right','up'))

    def test_27_four_item_use_directions_pixel_roundtrip(self):
        self.check_static_character_roundtrip('hero-item-use', ('down', 'left', 'right', 'up'))

    def load_tile_fixture(self):
        self.page.goto(self.base + 'tileset.html')
        manifest = {
            'format': 'dq1editor-tileset', 'version': 1, 'tileset_id': 'town', 'name': 'Town',
            'tile_size': {'width': 8, 'height': 8},
            'atlas': {'image':'atlas.png', 'width':17, 'height':8, 'spacing':1, 'margin':0, 'packing':'row-major'},
            'tiles': [{'id': id_, 'rect': {'x': x, 'y': 0, 'w': 8, 'h': 8}} for id_, x in ((2,0),(9,9))],
            'animations': [], 'autotiles': [], 'groups': [],
        }
        self.upload_json('#manifestFile', 'town.manifest.json', manifest)
        expect(self.page.locator('#tileId')).to_have_value('2')
        atlas = Image.new('RGBA', (17,8))
        atlas.paste('red', (0,0,8,8)); atlas.paste('blue', (9,0,17,8))
        stream = io.BytesIO()
        atlas.save(stream, format='PNG')
        self.page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(self.page.locator('#message')).to_contain_text('部品画像を読み込みました')
        self.page.locator('#packColumns').fill('2')

    def upload_json(self, selector, name, value):
        if selector != '#manifestFile':
            self.page.locator(selector).set_input_files({'name': name, 'mimeType':'application/json', 'buffer':json.dumps(value).encode()})
            return
        # These existing roundtrips deliberately replace their document.
        accept=lambda dialog:dialog.accept()
        self.page.on('dialog',accept)
        try:
            self.page.locator('#message').evaluate("e=>e.textContent=''")
            self.page.locator(selector).set_input_files({'name': name, 'mimeType':'application/json', 'buffer':json.dumps(value).encode()})
            expect(self.page.locator('#message')).to_contain_text('部品定義を読み込みました')
        finally: self.page.remove_listener('dialog',accept)

    def download_bytes(self, button):
        with self.page.expect_download() as event:
            self.page.locator(button).click()
        return Path(event.value.path()).read_bytes()

    def test_28_tile_id_lifecycle_and_map_scope(self):
        self.load_tile_fixture()
        page = self.page
        delete = page.locator('#deleteTile')
        page.locator('#tileLibrary button').nth(1).click()
        expect(delete).to_be_disabled()
        def usage(id_):
            return {'width':1,'height':1,'tileset':'town','cells':[{'x':0,'y':0,'tile_id':id_}]}
        def payload(name, val):
            return {'name':name,'mimeType':'application/json','buffer':json.dumps(val).encode()}
        files = page.locator('#usageMapFile')
        files.set_input_files([payload('a.json',usage(2)), payload('b.json',usage(9))])
        expect(page.locator('#tileUsage')).to_contain_text('2マップでの参照: 1セル')
        expect(delete).to_be_disabled()
        files.set_input_files([payload('a.json',usage(2)), payload('bad.json',usage(77))])
        expect(page.locator('#message')).to_contain_text('invalid or missing tile IDs')
        expect(delete).to_be_disabled()
        self.upload_json('#usageMapFile','a.json',usage(2))
        expect(delete).to_be_enabled()
        page.locator('#packColumns').fill('0')
        delete.click()
        expect(page.locator('#message')).to_contain_text('整数')
        self.assertEqual([t['id'] for t in json.loads(self.download_bytes('#exportManifest'))['tiles']], [2,9])
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').getpixel((0,0)), (0,0,255,255))
        page.locator('#packColumns').fill('2')
        delete.click()
        expect(page.locator('#tileLibrary button')).to_have_count(1)
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            saved = json.loads(bundle.read('manifest.json'))
            image = bundle.read('atlas.png')
        self.assertEqual(saved['last_tile_id'],9)
        self.upload_json('#manifestFile','town.manifest.json',saved)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        expect(page.locator('#tileUsage')).to_contain_text('未確認')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':image})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#addBlankTile').click()
        expect(page.locator('#tileId')).to_have_value('10')
        blank = Image.open(io.BytesIO(self.download_bytes('#exportTile')))
        self.assertEqual(blank.size,(8,8))
        self.assertEqual(blank.convert('RGBA').tobytes(),bytes(8*8*4))
        expect(delete).to_be_disabled()
        page.locator('#tileLibrary button').first.click()
        page.locator('#duplicateTile').click()
        expect(page.locator('#tileId')).to_have_value('11')
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').getpixel((0,0)), (255,0,0,255))
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        stream = io.BytesIO(); Image.new('RGBA',(16,8),'green').save(stream,format='PNG')
        page.locator('#sliceFile').set_input_files({'name':'slice.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(page.locator('#sliceChecks input')).to_have_count(2)
        page.locator('#importSlices').click()
        result = json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual([t['id'] for t in result['tiles']], [2,10,11,12,13])
        self.assertEqual(result['last_tile_id'],13)
        self.assertFalse(self.errors)

    def test_29_drag_and_resize_preserve_atlas_pixels(self):
        self.load_tile_fixture()
        page = self.page
        page.locator('#appendColumn').click(); page.locator('#appendRow').click()
        expect(page.locator('#atlasWidth')).to_have_value('26')
        expect(page.locator('#atlasHeight')).to_have_value('17')
        canvas = page.locator('#atlasCanvas')
        def drag(src, dest):
            canvas.scroll_into_view_if_needed()
            box = canvas.bounding_box()
            zoom = int(page.locator('#atlasZoom').input_value())
            def point(xy):
                return (box['x']+(xy[0]+0.5)*zoom, box['y']+(xy[1]+0.5)*zoom)
            page.mouse.move(*point(src)); page.mouse.down()
            page.mouse.move(*point(dest), steps=3); page.mouse.up()
        drag((10,1), (19,10))
        expect(page.locator('#rectX')).to_have_value('18')
        expect(page.locator('#rectY')).to_have_value('9')
        drag((19,10), (2,2))
        expect(page.locator('#message')).to_contain_text('overlaps')
        drag((19,10), (24,16))
        expect(page.locator('#message')).to_contain_text('outside atlas bounds')
        page.locator('#atlasWidth').fill('24'); page.locator('#resizeAtlas').click()
        expect(page.locator('#message')).to_contain_text('画像の外')
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc = json.loads(bundle.read('manifest.json'))
            pixels = Image.open(io.BytesIO(bundle.read('atlas.png'))).convert('RGBA')
            chip = Image.open(io.BytesIO(bundle.read('chips/9.png'))).convert('RGBA')
        self.assertEqual((doc['atlas']['width'], doc['atlas']['height']), (26,17))
        self.assertEqual([(t['id'], t['rect']['x'], t['rect']['y']) for t in doc['tiles']], [(2,0,0),(9,18,9)])
        self.assertEqual(pixels.crop((18,9,26,17)).tobytes(),chip.tobytes())
        self.assertEqual(pixels.getpixel((9,0)),(0,0,0,0))
        self.assertEqual(pixels.getpixel((0,0)),(255,0,0,255))
        self.assertFalse(self.errors)

    def upload_slice_image(self, image, name='slice.png', format='PNG'):
        stream = io.BytesIO(); image.save(stream, format=format)
        self.page.locator('#sliceFile').set_input_files({'name':name,
            'mimeType':'image/jpeg' if format == 'JPEG' else 'image/png', 'buffer':stream.getvalue()})

    def test_30_transparent_slices_keep_source_indices_ids_and_exported_pixels(self):
        self.load_tile_fixture()
        page = self.page
        for field, value in [('sliceW',8),('sliceH',8),('sliceOffsetX',1),('sliceOffsetY',1),
                ('sliceMargin',1),('sliceSpacingX',2),('sliceSpacingY',2)]:
            page.locator('#'+field).fill(str(value))
        source = Image.new('RGBA',(31,21))
        source.paste((100,150,200,0),(2,2,10,10))  # invisible RGB must not keep a cell
        source.paste((255,0,255,255),(12,2,20,10))
        source.putpixel((29,9),(255,255,255,1))  # last pixel of cell 2, faint but present
        source.paste((0,255,0,255),(12,12,20,20))
        source.putpixel((0,0),(255,255,255,255))  # margin
        source.putpixel((10,12),(255,255,255,255))  # spacing next to empty cell 3
        self.upload_slice_image(source)
        expect(page.locator('#sliceChecks input')).to_have_count(6)
        expect(page.locator('#skipTransparentSlices')).not_to_be_checked()
        expect(page.locator('#sliceSummary')).to_have_text('全6セル / 透明除外0セル / 取込予定6セル')
        page.locator('#skipTransparentSlices').check()
        expect(page.locator('#sliceSummary')).to_have_text('全6セル / 透明除外3セル / 取込予定3セル')
        for i in (0,3,5):
            expect(page.locator(f'#sliceChecks input[data-index="{i}"]')).to_be_disabled()
            expect(page.locator(f'#sliceChecks input[data-index="{i}"]')).not_to_be_checked()
        page.locator('#sliceChecks input[data-index="4"]').uncheck()
        page.locator('#skipTransparentSlices').uncheck()
        expect(page.locator('#sliceSummary')).to_contain_text('取込予定5セル')
        page.locator('#skipTransparentSlices').check()
        expect(page.locator('#sliceSummary')).to_contain_text('取込予定2セル')
        page.locator('#selectAllSlices').click()
        expect(page.locator('#sliceSummary')).to_contain_text('取込予定3セル')
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#importSlices').click()
        expect(page.locator('#message')).to_have_text('3枚の部品を追加しました')
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            saved = json.loads(bundle.read('manifest.json'))
            atlas_bytes = bundle.read('atlas.png')
            atlas = Image.open(io.BytesIO(atlas_bytes)).convert('RGBA')
            self.assertEqual([t['id'] for t in saved['tiles']],[2,9,10,11,12])
            self.assertEqual(saved['last_tile_id'],12)
            expected = {2:Image.new('RGBA',(8,8),'red'), 9:Image.new('RGBA',(8,8),'blue'),
                10:source.crop((12,2,20,10)),11:source.crop((22,2,30,10)),12:source.crop((12,12,20,20))}
            for tile in saved['tiles']:
                id_ = tile['id']; r = tile['rect']
                chip = Image.open(io.BytesIO(bundle.read(f'chips/{id_}.png'))).convert('RGBA')
                self.assertEqual(chip.tobytes(),expected[id_].tobytes())
                self.assertEqual(atlas.crop((r['x'],r['y'],r['x']+r['w'],r['y']+r['h'])).tobytes(),chip.tobytes())
        self.upload_json('#manifestFile','town.manifest.json',saved)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#addBlankTile').click()
        expect(page.locator('#tileId')).to_have_value('13')
        self.assertFalse(self.errors)

    def test_31_empty_selection_all_transparent_and_opaque_black_source(self):
        page = self.page
        page.goto(self.base + 'tileset.html')
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        self.upload_slice_image(Image.new('RGBA',(16,8)))
        expect(page.locator('#sliceSummary')).to_contain_text('取込予定2セル')
        page.locator('#skipTransparentSlices').check()
        expect(page.locator('#sliceSummary')).to_have_text('全2セル / 透明除外2セル / 取込予定0セル')
        expect(page.locator('#importSlices')).to_be_disabled()
        expect(page.locator('#selectAllSlices')).to_be_disabled()
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#skipTransparentSlices').uncheck()
        for checkbox in page.locator('#sliceChecks input').all(): checkbox.uncheck()
        expect(page.locator('#importSlices')).to_be_disabled()
        page.locator('#selectAllSlices').click()
        page.locator('#importSlices').click()
        self.assertEqual([t['id'] for t in json.loads(self.download_bytes('#exportManifest'))['tiles']],[0,1])
        page.locator('#sliceColumns').fill('3')
        expect(page.locator('#sliceSummary')).to_contain_text('exceeds image bounds')
        expect(page.locator('#sliceChecks input')).to_have_count(0)
        expect(page.locator('#importSlices')).to_be_disabled()
        page.locator('#sliceColumns').fill('')
        expect(page.locator('#sliceChecks input')).to_have_count(2)
        page.locator('#skipTransparentSlices').check()
        self.upload_slice_image(Image.new('RGB',(16,8),'black'),'black.jpg','JPEG')
        expect(page.locator('#sliceSummary')).to_have_text('全2セル / 透明除外0セル / 取込予定2セル')
        page.locator('#importSlices').click()
        self.assertEqual([t['id'] for t in json.loads(self.download_bytes('#exportManifest'))['tiles']],[0,1,2,3])
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').getpixel((0,0)),(0,0,0,255))
        self.assertFalse(self.errors)

    def test_32_failed_slice_import_preserves_existing_pixels_and_id_watermark(self):
        self.load_tile_fixture()
        page = self.page
        before = json.loads(self.download_bytes('#exportManifest'))
        atlas_before = Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes()
        page.locator('#sliceW').fill('4'); page.locator('#sliceH').fill('4')
        page.locator('#skipTransparentSlices').check()
        self.upload_slice_image(Image.new('RGBA',(16,8),'green'))
        expect(page.locator('#sliceSummary')).to_contain_text('取込予定8セル')
        page.locator('#importSlices').click()
        expect(page.locator('#message')).to_contain_text('切り出す1枚の大きさを、今の部品セットとそろえてください')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),before)
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        page.locator('#packColumns').fill('0')
        page.locator('#importSlices').click()
        expect(page.locator('#message')).to_contain_text('整数')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),before)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),atlas_before)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#packColumns').fill('2')
        page.locator('#importSlices').click()
        saved = json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual([t['id'] for t in saved['tiles']],[2,9,10,11])
        self.assertEqual(saved['last_tile_id'],11)
        self.assertFalse(self.errors)

    def test_33_slice_source_switch_clear_and_failure_discard_old_preview(self):
        self.load_tile_fixture()
        page = self.page
        before = json.loads(self.download_bytes('#exportManifest'))
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        page.locator('#skipTransparentSlices').check()
        for action in ('replace','clear'):
            with self.subTest(action=action):
                # Hold one native image src assignment; decoding and the app handler stay real.
                page.evaluate('''() => {
                  const proto = HTMLImageElement.prototype, d = Object.getOwnPropertyDescriptor(proto,'src');
                  window.sliceDecodeWaiting = false;
                  Object.defineProperty(proto,'src',{...d,set(value) {
                    if (!value.startsWith('data:image/')) return d.set.call(this,value);
                    Object.defineProperty(proto,'src',d);
                    window.sliceDecodeWaiting = true;
                    window.releaseSliceDecode = () => d.set.call(this,value);
                  }});
                  const input = document.querySelector('#sliceFile'), change = input.onchange;
                  input.onchange = function(event) {
                    input.onchange = change;
                    window.slowSlice = change.call(this,event); return window.slowSlice;
                  };
                }''')
                self.upload_slice_image(Image.new('RGBA',(8,8),'red'),'slow.png')
                page.wait_for_function('window.sliceDecodeWaiting')
                expect(page.locator('#sliceChecks input')).to_have_count(0)
                expect(page.locator('#importSlices')).to_be_disabled()
                if action == 'replace':
                    newer = Image.new('RGBA',(16,8)); newer.paste('blue',(8,0,16,8))
                    self.upload_slice_image(newer,'newer.png')
                    expect(page.locator('#sliceSummary')).to_have_text('全2セル / 透明除外1セル / 取込予定1セル')
                else:
                    page.locator('#sliceFile').set_input_files([])
                    expect(page.locator('#sliceSummary')).to_have_text('切り出す画像を選択してください。')
                message = page.locator('#sliceSummary').inner_text()
                canvas = page.locator('#sliceCanvas').evaluate('c => c.toDataURL()')
                page.evaluate('async () => { window.releaseSliceDecode(); await window.slowSlice; }')
                expect(page.locator('#sliceSummary')).to_have_text(message)
                self.assertEqual(page.locator('#sliceCanvas').evaluate('c => c.toDataURL()'),canvas)
        self.upload_slice_image(Image.new('RGBA',(8,8),'green'))
        expect(page.locator('#importSlices')).to_be_enabled()
        page.locator('#sliceFile').set_input_files({'name':'broken.png','mimeType':'image/png','buffer':b'broken png'})
        expect(page.locator('#sliceSummary')).to_contain_text('画像を読み込めません')
        expect(page.locator('#sliceChecks input')).to_have_count(0)
        expect(page.locator('#importSlices')).to_be_disabled()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),before)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        self.assertFalse(self.errors)

    def open_seam_preview(self, zoom=1):
        self.page.locator('#seamPanel summary').click()
        self.page.locator('#seamZoom').evaluate("(e,z) => { e.value=z; e.dispatchEvent(new Event('input',{bubbles:true})); }",str(zoom))
        expect(self.page.locator('#seamStatus')).to_contain_text('中央 #')

    def seam_image(self):
        data = self.page.locator('#seamCanvas').evaluate('''c => ({width:c.width,height:c.height,
            pixels:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)})''')
        return Image.frombytes('RGBA',(data['width'],data['height']),bytes(data['pixels']))

    def test_34_seam_neighbors_zoom_grid_and_reset_do_not_modify_tiles(self):
        self.load_tile_fixture()
        page = self.page
        manifest_before = json.loads(self.download_bytes('#exportManifest'))
        atlas_before = Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes()
        self.open_seam_preview()
        choices = {'NW':'9','N':'blank','NE':'2','W':'9','E':'9','SW':'blank','S':'2','SE':'9'}
        for position, value in choices.items(): page.locator('#seam'+position).select_option(value)
        expected = Image.new('RGBA',(24,24))
        for i, color in enumerate(['blue',None,'red','blue','red','blue',None,'red','blue']):
            if color: expected.paste(color,((i%3)*8,(i//3)*8,(i%3+1)*8,(i//3+1)*8))
        self.assertEqual(self.seam_image().tobytes(),expected.tobytes())
        page.locator('#seamZoom').evaluate("e => { e.value='6'; e.dispatchEvent(new Event('input',{bubbles:true})); }")
        enlarged = expected.resize((144,144),Image.Resampling.NEAREST)
        self.assertEqual(self.seam_image().tobytes(),enlarged.tobytes())
        page.locator('#seamGrid').check()
        self.assertNotEqual(self.seam_image().tobytes(),enlarged.tobytes())
        page.locator('#seamGrid').uncheck()
        self.assertEqual(self.seam_image().tobytes(),enlarged.tobytes())
        page.locator('#resetSeamNeighbors').click()
        self.assertEqual(self.seam_image().tobytes(),Image.new('RGBA',(144,144),'red').tobytes())
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),manifest_before)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),atlas_before)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        self.assertFalse(self.errors)

    def test_35_seam_preview_tracks_pixel_edits_undo_redo_and_repacking(self):
        self.load_tile_fixture()
        page = self.page
        self.open_seam_preview()
        page.locator('#seamN').select_option('blank'); page.locator('#seamE').select_option('9')
        before = self.seam_image().tobytes()
        def paint(x,y,color):
            page.locator('#chipColor').evaluate('(e,color) => e.value=color',color)
            page.locator('#chipTool').select_option('pen')
            zoom = int(page.locator('#chipZoom').input_value())
            page.locator('#chipCanvas').click(position={'x':(x+.5)*zoom,'y':(y+.5)*zoom})
        paint(7,4,'#00ff00')
        edited = self.seam_image()
        self.assertEqual(edited.getpixel((15,12)),(0,255,0,255))  # center right edge
        self.assertEqual(edited.getpixel((7,12)),(0,255,0,255))   # linked-to-center neighbor
        self.assertEqual(edited.getpixel((23,12)),(0,0,255,255))  # fixed ID 9
        page.locator('#chipUndo').click()
        self.assertEqual(self.seam_image().tobytes(),before)
        page.locator('#chipRedo').click()
        self.assertEqual(self.seam_image().tobytes(),edited.tobytes())
        page.locator('#tileLibrary button').nth(1).click()
        expect(page.locator('#seamCenter')).to_contain_text('#9')
        paint(0,4,'#ffff00')
        page.locator('#tileLibrary button').first.click()
        current = self.seam_image()
        self.assertEqual(current.getpixel((16,12)),(255,255,0,255))
        self.assertEqual(current.getpixel((15,12)),(0,255,0,255))
        page.locator('#packColumns').fill('1'); page.locator('#repackBtn').click()
        self.assertEqual(self.seam_image().tobytes(),current.tobytes())
        expect(page.locator('#seamE')).to_have_value('9')
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc = json.loads(bundle.read('manifest.json'))
            red = Image.open(io.BytesIO(bundle.read('chips/2.png'))).convert('RGBA')
            blue = Image.open(io.BytesIO(bundle.read('chips/9.png'))).convert('RGBA')
        self.assertEqual([t['id'] for t in doc['tiles']],[2,9])
        self.assertEqual(red.getpixel((7,4)),(0,255,0,255))
        self.assertEqual(blue.getpixel((0,4)),(255,255,0,255))
        self.assertNotIn('seam',json.dumps(doc))
        self.assertFalse(self.errors)

    def test_36_deleted_neighbors_and_document_switch_cannot_show_old_pixels(self):
        self.load_tile_fixture()
        page = self.page
        self.open_seam_preview()
        page.locator('#seamN').select_option('9'); page.locator('#seamE').select_option('blank')
        page.locator('#tileLibrary button').nth(1).click()
        self.upload_json('#usageMapFile','usage.json',{'width':1,'height':1,'tileset':'town',
            'cells':[{'x':0,'y':0,'tile_id':2}]})
        expect(page.locator('#deleteTile')).to_be_enabled()
        page.locator('#deleteTile').click()
        expect(page.locator('#seamN')).to_have_value('9')
        expect(page.locator('#seamN option:checked')).to_contain_text('削除済み')
        expect(page.locator('#seamStatus')).to_contain_text('画像なし: 上 #9')
        self.assertEqual(self.seam_image().getpixel((8,0)),(0,0,0,0))
        page.locator('#addBlankTile').click()
        expect(page.locator('#tileId')).to_have_value('10')
        expect(page.locator('#seamStatus')).to_contain_text('上 #9')
        fresh = {'format':'dq1editor-tileset','version':1,'tileset_id':'fresh','name':'Fresh',
            'tile_size':{'width':8,'height':8},'atlas':{'image':'atlas.png','width':8,'height':8,'margin':0,'spacing':0,'packing':'manual'},
            'tiles':[{'id':9,'rect':{'x':0,'y':0,'w':8,'h':8}}], 'animations':[],'autotiles':[],'groups':[]}
        self.upload_json('#manifestFile','fresh.json',fresh)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        for position in ('NW','N','NE','W','E','SW','S','SE'):
            expect(page.locator('#seam'+position)).to_have_value('center')
        expect(page.locator('#seamStatus')).to_contain_text('画像なし:')
        self.assertEqual(self.seam_image().tobytes(),bytes(24*24*4))
        stream = io.BytesIO(); Image.new('RGBA',(8,8),'cyan').save(stream,format='PNG')
        page.locator('#atlasFile').set_input_files({'name':'fresh.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        self.assertEqual(self.seam_image().tobytes(),Image.new('RGBA',(24,24),'cyan').tobytes())
        page.locator('#tileLibrary button').first.click(modifiers=['Control'])
        expect(page.locator('#seamCenter')).to_have_text('タイル未選択')
        self.assertEqual(self.seam_image().size,(1,1))
        expect(page.locator('#seamN')).to_be_disabled()
        self.assertFalse(self.errors)

    def test_37_rectangular_tiles_and_transparency_keep_their_shape_in_seam_preview(self):
        page = self.page
        page.goto(self.base+'tileset.html')
        doc = {'format':'dq1editor-tileset','version':1,'tileset_id':'rectangular','name':'Rectangular',
            'tile_size':{'width':4,'height':2},'atlas':{'image':'atlas.png','width':8,'height':2,'margin':0,'spacing':0,'packing':'manual'},
            'tiles':[{'id':i,'rect':{'x':i*4,'y':0,'w':4,'h':2}} for i in (0,1)],'animations':[],'autotiles':[],'groups':[]}
        self.upload_json('#manifestFile','rectangular.json',doc)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        atlas = Image.new('RGBA',(8,2))
        atlas.putpixel((0,0),(255,0,0,255)); atlas.putpixel((3,1),(255,255,0,128))
        atlas.paste('blue',(4,0,8,2))
        stream=io.BytesIO(); atlas.save(stream,format='PNG')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        self.open_seam_preview(2)
        page.locator('#seamE').select_option('1')
        expected = Image.new('RGBA',(12,6))
        for i in range(9):
            crop = atlas.crop((4,0,8,2) if i == 5 else (0,0,4,2))
            expected.paste(crop,((i%3)*4,(i//3)*2))
        actual = self.seam_image()
        self.assertEqual(actual.size,(24,12))
        self.assertEqual(actual.tobytes(),expected.resize((24,12),Image.Resampling.NEAREST).tobytes())
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        self.assertFalse(self.errors)

    def click_atlas_pixel(self, x, y):
        zoom = int(self.page.locator('#atlasZoom').input_value())
        self.page.locator('#atlasCanvas').click(position={'x':(x+.5)*zoom,'y':(y+.5)*zoom})

    def test_38_empty_slot_move_copy_blank_and_zip_reload_keep_layout_and_pixels(self):
        self.load_tile_fixture()
        page = self.page
        page.locator('#appendColumn').click(); page.locator('#appendRow').click()
        page.locator('#showEmptySlots').check()
        expect(page.locator('#atlasSlotStatus')).to_contain_text('空き枠 4件')
        page.locator('#tileLibrary button').nth(1).click()
        before = json.loads(self.download_bytes('#exportManifest'))
        self.click_atlas_pixel(19,1)
        expect(page.locator('#atlasSlotStatus')).to_contain_text('選択 (18, 0) / 移動・複製元 #9')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),before)
        page.locator('#moveTileToSlot').click()
        expect(page.locator('#tileId')).to_have_value('9')
        expect(page.locator('#rectX')).to_have_value('18')
        self.click_atlas_pixel(10,1)
        page.locator('#addBlankAtSlot').click()
        expect(page.locator('#tileId')).to_have_value('10')
        self.click_atlas_pixel(19,10)
        page.locator('#tileLibrary button').first.click()  # choosing the source retains the destination
        expect(page.locator('#atlasSlotStatus')).to_contain_text('選択 (18, 9) / 移動・複製元 #2')
        page.locator('#duplicateTileToSlot').click()
        expect(page.locator('#tileId')).to_have_value('11')
        expect(page.locator('#atlasSlotStatus')).to_contain_text('空き枠 2件')
        self.click_atlas_pixel(10,1)  # the fully transparent registered tile is occupied
        expect(page.locator('#tileId')).to_have_value('10')
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            saved = json.loads(bundle.read('manifest.json')); atlas_bytes = bundle.read('atlas.png')
            atlas = Image.open(io.BytesIO(atlas_bytes)).convert('RGBA')
            self.assertEqual([(t['id'],t['rect']['x'],t['rect']['y']) for t in saved['tiles']],[(2,0,0),(9,18,0),(10,9,0),(11,18,9)])
            self.assertEqual((saved['atlas']['width'],saved['atlas']['height'],saved['atlas']['packing']),(26,17,'manual'))
            self.assertEqual(saved['last_tile_id'],11)
            for tile, color in zip(saved['tiles'],['red','blue',(0,0,0,0),'red']):
                chip = Image.open(io.BytesIO(bundle.read(f"chips/{tile['id']}.png"))).convert('RGBA')
                self.assertEqual(chip.tobytes(),Image.new('RGBA',(8,8),color).tobytes())
                r=tile['rect']; self.assertEqual(atlas.crop((r['x'],r['y'],r['x']+8,r['y']+8)).tobytes(),chip.tobytes())
        self.upload_json('#manifestFile','town.manifest.json',saved)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        expect(page.locator('#atlasSlotStatus')).to_contain_text('空き枠 2件')
        self.click_atlas_pixel(1,10); page.locator('#addBlankAtSlot').click()
        expect(page.locator('#tileId')).to_have_value('12')
        self.assertFalse(self.errors)

    def test_39_slot_hits_exclude_margins_gaps_partial_edges_and_manual_overlap(self):
        page = self.page; page.goto(self.base+'tileset.html')
        doc = {'format':'dq1editor-tileset','version':1,'tileset_id':'offset','name':'Offset',
            'tile_size':{'width':8,'height':8},'atlas':{'image':'atlas.png','width':31,'height':23,'margin':2,'spacing':2,'packing':'manual'},
            'tiles':[{'id':2,'rect':{'x':2,'y':2,'w':8,'h':8}},{'id':9,'rect':{'x':7,'y':12,'w':8,'h':8}}],
            'animations':[],'autotiles':[],'groups':[]}
        self.upload_json('#manifestFile','offset.json',doc)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        image = Image.new('RGBA',(31,23)); image.paste('blue',(7,12,15,20))
        stream=io.BytesIO(); image.save(stream,format='PNG')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#atlasZoom').evaluate("e => {e.value='8';e.dispatchEvent(new Event('input',{bubbles:true}));}")
        page.locator('#showEmptySlots').check()
        expect(page.locator('#atlasSlotStatus')).to_contain_text('空き枠 1件')
        for x,y in [(0,1),(10,3),(23,3),(3,13),(3,3)]:
            self.click_atlas_pixel(x,y)
            expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        self.click_atlas_pixel(13,3)
        expect(page.locator('#atlasSlotStatus')).to_contain_text('選択 (12, 2)')
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#showEmptySlots').uncheck()
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        page.locator('#showEmptySlots').check()
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        self.click_atlas_pixel(13,3); page.locator('#clearAtlasSlot').click()
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        self.click_atlas_pixel(13,3); page.locator('#addBlankAtSlot').click()
        expect(page.locator('#atlasSlotStatus')).to_contain_text('空き枠 0件')
        result=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(result['tiles'][:2],doc['tiles'])
        self.assertEqual(result['tiles'][-1]['rect'],{'x':12,'y':2,'w':8,'h':8})
        self.assertFalse(self.errors)

    def test_40_slot_selection_revalidates_after_resize_repack_and_manifest_change(self):
        self.load_tile_fixture(); page=self.page
        page.locator('#appendColumn').click(); page.locator('#showEmptySlots').check()
        self.click_atlas_pixel(19,1)
        page.locator('#atlasWidth').fill('17'); page.locator('#resizeAtlas').click()
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        page.locator('#appendRow').click(); self.click_atlas_pixel(1,10)
        page.locator('#repackBtn').click()
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        page.locator('#appendColumn').click(); self.click_atlas_pixel(19,1)
        fresh=json.loads(self.download_bytes('#exportManifest')); fresh['tileset_id']='fresh'
        self.upload_json('#manifestFile','fresh.json',fresh)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        expect(page.locator('#clearAtlasSlot')).to_be_disabled()
        self.click_atlas_pixel(19,1)
        expect(page.locator('#atlasSlotStatus')).to_contain_text('Atlas画像の読込が必要')
        for button in ('moveTileToSlot','duplicateTileToSlot','addBlankAtSlot'):
            expect(page.locator('#'+button)).to_be_disabled()
        page.locator('#atlasFile').set_input_files({'name':'bad.png','mimeType':'image/png','buffer':b'broken png'})
        expect(page.locator('#message')).to_contain_text('画像を読み込めません')
        expect(page.locator('#addBlankAtSlot')).to_be_disabled()
        image=Image.new('RGBA',(26,8)); image.paste('red',(0,0,8,8)); image.paste('blue',(9,0,17,8))
        stream=io.BytesIO(); image.save(stream,format='PNG')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        expect(page.locator('#addBlankAtSlot')).to_be_enabled()
        page.locator('#addBlankAtSlot').click()
        expect(page.locator('#tileId')).to_have_value('10')
        self.assertFalse(self.errors)

    def test_41_failed_slot_allocation_preserves_pixels_but_existing_id_can_move(self):
        self.load_tile_fixture(); page=self.page
        page.locator('#appendColumn').click()
        doc=json.loads(self.download_bytes('#exportManifest')); doc['last_tile_id']=9007199254740991
        atlas_bytes=self.download_bytes('#exportAtlas')
        self.upload_json('#manifestFile','town.manifest.json',doc)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#tileLibrary button').nth(1).click(); page.locator('#showEmptySlots').check()
        self.click_atlas_pixel(19,1)
        for button in ('addBlankAtSlot','duplicateTileToSlot'):
            page.locator('#'+button).click()
            expect(page.locator('#message')).to_contain_text('Tile ID range exhausted')
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),doc)
            self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),
                Image.open(io.BytesIO(atlas_bytes)).convert('RGBA').tobytes())
            expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#moveTileToSlot').click()
        expect(page.locator('#tileId')).to_have_value('9')
        moved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(moved['last_tile_id'],doc['last_tile_id'])
        self.assertEqual(moved['tiles'][1]['rect'],{'x':18,'y':0,'w':8,'h':8})
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').tobytes(),Image.new('RGBA',(8,8),'blue').tobytes())
        self.assertFalse(self.errors)

    def load_group_fixture(self, with_pixels=True):
        self.page.goto(self.base+'tileset.html')
        doc={'format':'dq1editor-tileset','version':1,'tileset_id':'group','name':'Group',
             'tile_size':{'width':4,'height':3},
             'atlas':{'image':'atlas.png','width':22,'height':13,'margin':1,'spacing':1,'packing':'manual'},
             'tiles':[{'id':id_,'name':f'Tile {id_}','rect':{'x':x,'y':y,'w':4,'h':3}}
                      for id_,x,y in [(2,1,1),(9,6,1),(15,16,5)]],
             'last_tile_id':40,'animations':[{'id':'water','frames':[2,9],'durations_ms':[100,100],'loop':True}],
             'autotiles':[],'groups':[]}
        self.upload_json('#manifestFile','group.manifest.json',doc)
        expect(self.page.locator('#message')).to_contain_text('部品定義を読み込みました')
        atlas=Image.new('RGBA',(22,13)); atlas.paste('red',(1,1,5,4)); atlas.paste((0,0,255,128),(6,1,10,4))
        stream=io.BytesIO(); atlas.save(stream,format='PNG')
        if with_pixels:
            self.page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()})
            expect(self.page.locator('#message')).to_contain_text('部品画像を読み込みました')
        return doc,stream.getvalue()

    def drag_atlas_pixels(self, start, end, cancel=None):
        canvas=self.page.locator('#atlasCanvas'); canvas.scroll_into_view_if_needed()
        box=canvas.bounding_box(); zoom=int(self.page.locator('#atlasZoom').input_value())
        def point(xy):
            return (box['x']+(xy[0]+.5)*zoom,box['y']+(xy[1]+.5)*zoom)
        self.page.mouse.move(*point(start)); self.page.mouse.down()
        self.page.mouse.move(*point(end),steps=3)
        if cancel == 'Escape':
            self.page.keyboard.press('Escape')
        elif cancel == 'pointercancel':
            canvas.evaluate("c => c.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true}))")
        elif cancel == 'lostpointercapture':
            canvas.evaluate("c => { if(c.hasPointerCapture(1)) c.releasePointerCapture(1); }")
        self.page.mouse.up()

    def test_42_group_drag_repeated_moves_and_zip_roundtrip_keep_ids_and_rgba(self):
        original,_=self.load_group_fixture(); page=self.page
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        expect(page.locator('#atlasSelectionStatus')).to_contain_text('選択 2枚')
        self.drag_atlas_pixels((2,2),(7,2))  # ID 2 enters the old rectangle of selected ID 9
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        expect(page.locator('#tileId')).to_have_value('2')
        expect(page.locator('#rectX')).to_have_value('6')
        self.drag_atlas_pixels((12,2),(12,6))  # ID 9 becomes current without collapsing the group
        expect(page.locator('#tileId')).to_have_value('9')
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc=json.loads(bundle.read('manifest.json')); atlas_bytes=bundle.read('atlas.png')
            atlas=Image.open(io.BytesIO(atlas_bytes)).convert('RGBA')
            self.assertEqual([(t['id'],t['rect']['x'],t['rect']['y']) for t in doc['tiles']],[(2,6,5),(9,11,5),(15,16,5)])
            self.assertEqual(doc['atlas'],original['atlas'])
            self.assertEqual(doc['last_tile_id'],40); self.assertEqual(doc['animations'],original['animations'])
            expected=Image.new('RGBA',(22,13))
            for tile,color in zip(doc['tiles'],['red',(0,0,255,128),(0,0,0,0)]):
                chip=Image.open(io.BytesIO(bundle.read(f"chips/{tile['id']}.png"))).convert('RGBA')
                self.assertEqual(chip.tobytes(),Image.new('RGBA',(4,3),color).tobytes())
                r=tile['rect']; expected.paste(chip,(r['x'],r['y']))
            self.assertEqual(atlas.tobytes(),expected.tobytes())
        self.upload_json('#manifestFile','group.manifest.json',doc)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),doc)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),expected.tobytes())
        expect(page.locator('#tileLibrary button.selected')).to_have_count(1)
        self.assertFalse(self.errors)

    def test_43_numeric_group_move_rejects_partial_collisions_bounds_and_invalid_deltas_atomically(self):
        original,atlas_bytes=self.load_group_fixture(); page=self.page
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        for dx,dy in [('10','4'),('-2','0'),('0','-2'),('15','0'),('0','10'),('1.5','0'),('','0')]:
            page.locator('#selectionMoveX').fill(dx); page.locator('#selectionMoveY').fill(dy)
            page.locator('#moveSelectedTiles').click()
            expect(page.locator('#message')).to_have_class('message error')
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
            expect(page.locator('#dirtyState')).to_have_text('変更なし')
            expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),
                         Image.open(io.BytesIO(atlas_bytes)).convert('RGBA').tobytes())
        page.locator('#selectionMoveX').fill('0'); page.locator('#selectionMoveY').fill('0')
        page.locator('#moveSelectedTiles').click()
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#selectionMoveY').fill('4'); page.locator('#moveSelectedTiles').click()
        moved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual([(t['rect']['x'],t['rect']['y']) for t in moved['tiles']],[(1,5),(6,5),(16,5)])
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        page.locator('#selectionMoveY').fill('-4'); page.locator('#moveSelectedTiles').click()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        self.assertFalse(self.errors)

    def test_44_group_drag_cancel_and_modifier_selection_leave_document_clean(self):
        original,_=self.load_group_fixture(); page=self.page
        page.locator('#atlasCanvas').click(position={'x':15,'y':5},modifiers=['Control'])
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        for cancel in ('Escape','pointercancel','lostpointercapture'):
            self.drag_atlas_pixels((2,2),(2,6),cancel)
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
            expect(page.locator('#dirtyState')).to_have_text('変更なし')
            expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        self.drag_atlas_pixels((2,2),(12,6))  # only the second destination hits transparent ID 15
        expect(page.locator('#message')).to_contain_text('overlaps')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        self.drag_atlas_pixels((2,2),(-1,2))
        expect(page.locator('#message')).to_have_class('message error')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Meta'])
        expect(page.locator('#tileLibrary button.selected')).to_have_count(1)
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Meta'])
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        self.click_atlas_pixel(17,6)  # a non-selected tile replaces the selection
        expect(page.locator('#tileLibrary button.selected')).to_have_count(1)
        expect(page.locator('#tileId')).to_have_value('15')
        page.locator('#clearTileSelection').click()
        expect(page.locator('#atlasSelectionStatus')).to_have_text('選択 0枚')
        expect(page.locator('#moveSelectedTiles')).to_be_disabled()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        self.assertFalse(self.errors)

    def test_45_group_move_to_empty_slot_uses_current_anchor_and_validates_whole_group(self):
        original,_=self.load_group_fixture(); page=self.page
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        page.locator('#showEmptySlots').check()
        self.click_atlas_pixel(17,2)  # anchor ID 9 -> (16,1), ID 2 -> (11,1)
        expect(page.locator('#moveTileToSlot')).to_have_text('選択2枚をここへ移動')
        page.locator('#moveTileToSlot').click()
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        moved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual([(t['rect']['x'],t['rect']['y']) for t in moved['tiles']],[(11,1),(16,1),(16,5)])
        self.click_atlas_pixel(2,6)  # anchor is free, but the other member would leave the atlas
        page.locator('#moveTileToSlot').click()
        expect(page.locator('#message')).to_have_class('message error')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),moved)
        expect(page.locator('#moveTileToSlot')).to_be_enabled()  # retain the target after failure
        self.click_atlas_pixel(12,6)  # ID 9 -> (11,5), ID 2 -> (6,5)
        page.locator('#moveTileToSlot').click()
        final=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual([(t['rect']['x'],t['rect']['y']) for t in final['tiles']],[(6,5),(11,5),(16,5)])
        self.assertEqual(final['last_tile_id'],original['last_tile_id'])
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        self.assertFalse(self.errors)

    def test_46_group_move_requires_pixels_and_manifest_switch_clears_selection(self):
        original,atlas_bytes=self.load_group_fixture(with_pixels=False); page=self.page
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        expect(page.locator('#moveSelectedTiles')).to_be_disabled()
        expect(page.locator('#atlasSelectionStatus')).to_contain_text('Atlas画像の読込が必要')
        self.drag_atlas_pixels((2,2),(2,6))
        expect(page.locator('#message')).to_contain_text('並べ替える前に部品画像PNG')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        expect(page.locator('#dirtyState')).to_have_text('変更なし')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        expect(page.locator('#moveSelectedTiles')).to_be_enabled()
        expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        changed=json.loads(json.dumps(original)); changed['tileset_id']='fresh'; changed['tiles'][0]['id']=3; changed['animations']=[]
        self.upload_json('#manifestFile','fresh.manifest.json',changed)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        expect(page.locator('#tileLibrary button.selected')).to_have_count(1)
        expect(page.locator('#tileId')).to_have_value('3')
        expect(page.locator('#moveSelectedTiles')).to_be_disabled()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),changed)
        self.assertFalse(self.errors)

    def tile_save_state(self):
        return self.page.locator('#tilesetSaveStatus')

    def paint_first_tile(self,color='#00ff00'):
        self.page.locator('#chipTool').select_option('pen')
        self.page.locator('#chipColor').fill(color)
        self.page.locator('#chipCanvas').click(position={'x':6,'y':6})

    def tile_leave_blocked(self):
        return self.page.evaluate('() => {const e=new Event("beforeunload",{cancelable:true});dispatchEvent(e);return e.defaultPrevented;}')

    def test_47_tileset_save_scope_tracks_pixels_definitions_and_undo(self):
        self.load_tile_fixture(); page=self.page
        self.assertFalse(self.tile_leave_blocked())
        page.locator('#atlasZoom').fill('3'); page.locator('#chipZoom').fill('16')
        page.locator('#tileLibrary button').nth(1).click(); page.locator('#tileLibrary button').first.click()
        expect(self.tile_save_state()).to_have_attribute('data-state','opened')
        self.paint_first_tile(); self.assertTrue(self.tile_leave_blocked())
        page.locator('#chipUndo').click(); self.assertFalse(self.tile_leave_blocked())
        page.locator('#chipRedo').click()
        page.locator('#tileName').fill('草地の部品'); page.locator('#applyProperties').click()
        self.download_bytes('#exportTile')
        expect(self.tile_save_state()).to_have_attribute('data-state','dirty')
        expect(self.tile_save_state()).to_contain_text('セット全体を再開できません')
        doc=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(doc['tiles'][0]['name'],'草地の部品')
        expect(self.tile_save_state()).to_have_attribute('data-state','dirty')
        png=Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA')
        self.assertEqual(png.getpixel((0,0)),(0,255,0,255))
        expect(self.tile_save_state()).to_have_attribute('data-state','exported')
        self.assertFalse(self.tile_leave_blocked())

    def test_48_tileset_replacement_cancel_preserves_pixels_and_invalid_files_preserve_history(self):
        self.load_tile_fixture(); page=self.page
        original=json.loads(self.download_bytes('#exportManifest'))
        self.paint_first_tile()
        before=page.locator('#chipCanvas').evaluate('c=>c.toDataURL()')
        page.locator('#manifestFile').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{broken'})
        expect(page.locator('#message')).to_have_class('message error')
        self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
        page.once('dialog',lambda d:d.dismiss())
        payload={'name':'same-name.json','mimeType':'application/json','buffer':json.dumps(original).encode()}
        page.locator('#manifestFile').set_input_files(payload)
        expect(page.locator('#message')).to_contain_text('読込を取り消しました')
        self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
        expect(page.locator('#chipUndo')).to_be_enabled()
        page.once('dialog',lambda d:d.accept()); page.locator('#manifestFile').set_input_files(payload)
        expect(page.locator('#message')).to_contain_text('部品定義を読み込みました')
        expect(self.tile_save_state()).to_contain_text('部品画像PNGが未読込')
        expect(page.locator('#chipUndo')).to_be_disabled()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)

    def test_49_atlas_replace_cancel_keeps_drawing_and_metadata_stays_unsaved(self):
        self.load_tile_fixture(); page=self.page
        self.paint_first_tile(); page.locator('#tileName').fill('新しい名前'); page.locator('#applyProperties').click()
        before=page.locator('#chipCanvas').evaluate('c=>c.toDataURL()')
        stream=io.BytesIO(); Image.new('RGBA',(17,8),'cyan').save(stream,format='PNG')
        payload={'name':'atlas.png','mimeType':'image/png','buffer':stream.getvalue()}
        page.once('dialog',lambda d:d.dismiss()); page.locator('#atlasFile').set_input_files(payload)
        expect(page.locator('#message')).to_contain_text('画像の読込を取り消しました')
        self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
        page.once('dialog',lambda d:d.accept()); page.locator('#atlasFile').set_input_files(payload)
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        expect(self.tile_save_state()).to_have_attribute('data-state','dirty')
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').getpixel((0,0)),(0,255,255,255))
        doc=json.loads(self.download_bytes('#exportManifest')); self.assertEqual(doc['tiles'][0]['name'],'新しい名前')
        self.assertFalse(self.tile_leave_blocked())

    def test_50_bundle_captures_one_version_and_does_not_clear_later_edits(self):
        self.load_tile_fixture(); page=self.page
        page.evaluate('''() => {
          const original=HTMLCanvasElement.prototype.toBlob;
          HTMLCanvasElement.prototype.toBlob=function(callback,...args){
            HTMLCanvasElement.prototype.toBlob=original;
            window.releaseTileBlob=()=>original.call(this,callback,...args);
          };
        }''')
        page.locator('#exportBundle').click(); page.wait_for_function('typeof window.releaseTileBlob==="function"')
        self.paint_first_tile(); page.locator('#tileName').fill('書出し中に変更'); page.locator('#applyProperties').click()
        with page.expect_download() as event: page.evaluate('window.releaseTileBlob()')
        with zipfile.ZipFile(event.value.path()) as bundle:
            doc=json.loads(bundle.read('manifest.json'))
            self.assertNotEqual(doc['tiles'][0].get('name'),'書出し中に変更')
            atlas=Image.open(io.BytesIO(bundle.read('atlas.png'))).convert('RGBA')
            chip=Image.open(io.BytesIO(bundle.read('chips/2.png'))).convert('RGBA')
            self.assertEqual(chip.getpixel((0,0)),(255,0,0,255))
            self.assertEqual(atlas.crop((0,0,8,8)).tobytes(),chip.tobytes())
        expect(self.tile_save_state()).to_have_attribute('data-state','dirty')
        latest=self.download_bytes('#exportBundle')
        expect(self.tile_save_state()).to_have_attribute('data-state','exported')
        self.assertFalse(self.tile_leave_blocked())
        with zipfile.ZipFile(io.BytesIO(latest)) as bundle:
            doc=json.loads(bundle.read('manifest.json')); atlas=bundle.read('atlas.png')
            self.upload_json('#manifestFile','manifest.json',doc)
            page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas})
            expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),doc)
            self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').getpixel((0,0)),(0,255,0,255))

    def test_51_late_atlas_cannot_fill_a_different_opened_definition(self):
        self.load_tile_fixture(); page=self.page
        original=json.loads(self.download_bytes('#exportManifest'))
        page.evaluate('''() => {
          const original=FileReader.prototype.readAsDataURL;
          FileReader.prototype.readAsDataURL=function(file){
            FileReader.prototype.readAsDataURL=original;
            window.releaseTileRead=()=>original.call(this,file);
          };
        }''')
        stream=io.BytesIO(); Image.new('RGBA',(17,8),'cyan').save(stream,format='PNG')
        page.locator('#atlasFile').set_input_files({'name':'old.png','mimeType':'image/png','buffer':stream.getvalue()})
        page.wait_for_function('typeof window.releaseTileRead==="function"')
        replacement=dict(original,tileset_id='replacement')
        self.upload_json('#manifestFile','replacement.json',replacement)
        page.evaluate('window.releaseTileRead()')
        page.wait_for_function('document.querySelector("#atlasFile").value === ""')
        expect(self.tile_save_state()).to_contain_text('部品画像PNGが未読込')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),replacement)
        page.locator('#exportBundle').click()
        expect(page.locator('#message')).to_have_class('message error')
        self.assertFalse(self.tile_leave_blocked())

    def test_52_pending_properties_and_rules_require_apply_or_explicit_revert(self):
        self.load_tile_fixture(); page=self.page; downloads=[]; page.on('download',lambda d:downloads.append(d))
        page.locator('#tileName').fill('未反映の名前')
        page.locator('#exportBundle').click(); expect(self.tile_save_state()).to_have_attribute('data-state','draft')
        page.locator('#tileLibrary button').nth(1).click(); expect(page.locator('#tileId')).to_have_value('2')
        expect(page.locator('#tileName')).to_have_value('未反映の名前'); self.assertEqual(downloads,[])
        self.assertTrue(self.tile_leave_blocked())
        page.locator('#applyProperties').click(); self.download_bytes('#exportBundle')
        self.assertFalse(self.tile_leave_blocked())
        page.locator('#animationId').fill('walk'); page.locator('#animationFrames').fill('2,9')
        page.locator('#animationDurations').fill('100,100'); page.locator('#saveAnimation').click()
        page.locator('#autotileId').fill('edge'); page.locator('#autotileMembers').fill('{bad')
        page.locator('#saveAutotile').click(); expect(self.tile_save_state()).to_have_attribute('data-state','draft')
        count=len(downloads); page.locator('#exportManifest').click(); self.assertEqual(len(downloads),count)
        page.locator('#discardTilesetDrafts').click()
        expect(page.locator('#autotileMembers')).to_have_value('')
        doc=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(doc['animations'][0]['id'],'walk'); self.assertEqual(doc['tiles'][0]['name'],'未反映の名前')
        self.assertEqual(doc['autotiles'],[])

    def test_53_failed_download_and_png_conversion_keep_edits_and_allow_retry(self):
        self.load_tile_fixture(); page=self.page; self.paint_first_tile()
        page.evaluate('''() => {
          window.nativeTileDownload=HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click=function(){if(this.download)throw new Error('download blocked');return window.nativeTileDownload.call(this);};
        }''')
        page.locator('#exportBundle').click(); expect(self.tile_save_state()).to_have_attribute('data-state','error')
        self.assertTrue(self.tile_leave_blocked())
        page.evaluate('() => { HTMLAnchorElement.prototype.click=window.nativeTileDownload; }')
        page.evaluate('''() => {
          const native=HTMLCanvasElement.prototype.toBlob;
          HTMLCanvasElement.prototype.toBlob=function(callback){HTMLCanvasElement.prototype.toBlob=native;callback(null);};
        }''')
        page.locator('#exportAtlas').click(); expect(page.locator('#message')).to_contain_text('PNG画像への変換に失敗')
        self.assertTrue(self.tile_leave_blocked())
        self.download_bytes('#exportBundle'); self.assertFalse(self.tile_leave_blocked())
        expect(self.tile_save_state()).to_have_attribute('data-state','exported')

    def test_54_tileset_save_and_pending_guidance_fit_390_pixels(self):
        self.load_tile_fixture(); page=self.page; page.set_viewport_size({'width':390,'height':844})
        self.paint_first_tile(); self.download_bytes('#exportTile')
        for selector in ('#tilesetSaveStatus','#exportBundle'):
            element=page.locator(selector); element.scroll_into_view_if_needed(); box=element.bounding_box()
            self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
            self.assertGreaterEqual(box['y'],0); self.assertLessEqual(box['y']+box['height'],844)
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'tileset-save-status-390.png'),full_page=True)
        page.locator('#tileName').fill('狭い画面の未反映入力'); page.locator('#exportBundle').click()
        page.locator('#revealTilesetDraft').click(); expect(page.locator('#tileName')).to_be_focused()
        page.locator('#discardTilesetDrafts').click(); expect(page.locator('#tilesetDraftStatus')).to_be_hidden()

    def test_55_position_inputs_reject_blank_and_fraction_without_moving_pixels(self):
        original,atlas_bytes=self.load_group_fixture(); page=self.page
        before=page.locator('#chipCanvas').evaluate('c=>c.toDataURL()')
        for value in ('','-1','1.5','9007199254740992'):
            page.locator('#rectX').fill(value); page.locator('#applyProperties').click()
            expect(page.locator('#message')).to_have_class('message error')
            expect(page.locator('#rectX')).to_have_attribute('aria-invalid','true')
            self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
            page.locator('#tilesetInputErrorLinks button').first.click()
            expect(page.locator('#rectX')).to_be_focused()
            page.locator('#discardTilesetDrafts').click()
            expect(page.locator('#tilesetInputError')).to_be_hidden()
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),
                         Image.open(io.BytesIO(atlas_bytes)).convert('RGBA').tobytes())
        page.locator('#rectX').fill('2'); page.locator('#applyProperties').click()
        moved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(moved['tiles'][0]['rect']['x'],2)
        self.assertEqual(moved['animations'],original['animations'])
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportTile'))).convert('RGBA').tobytes(),Image.new('RGBA',(4,3),'red').tobytes())

    def test_56_layout_changes_require_matching_png_but_name_only_edit_is_allowed(self):
        original,atlas_bytes=self.load_group_fixture(with_pixels=False); page=self.page
        page.locator('#tileLibrary button').nth(1).click(modifiers=['Control'])
        for button in ('repackBtn','compactBtn','swapBtn','arrangeSelected'):
            page.locator('#'+button).click()
            expect(page.locator('#message')).to_contain_text('部品画像PNGを読み込んで')
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
            expect(page.locator('#tileLibrary button.selected')).to_have_count(2)
        page.locator('#tileLibrary button').first.click()
        page.locator('#tileName').fill('画像待ちの名前'); page.locator('#applyProperties').click()
        renamed=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(renamed['tiles'][0]['name'],'画像待ちの名前')
        page.locator('#rectX').fill('2'); page.locator('#applyProperties').click()
        expect(page.locator('#message')).to_contain_text('部品画像PNGを読み込んで')
        page.locator('#discardTilesetDrafts').click()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),renamed)
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas_bytes})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#packColumns').fill('2'); page.locator('#repackBtn').click()
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc=json.loads(bundle.read('manifest.json')); self.assertEqual([t['id'] for t in doc['tiles']],[2,9,15])
            self.assertEqual(doc['animations'],original['animations'])
            for id_,color in [(2,'red'),(9,(0,0,255,128)),(15,(0,0,0,0))]:
                chip=Image.open(io.BytesIO(bundle.read(f'chips/{id_}.png'))).convert('RGBA')
                self.assertEqual(chip.tobytes(),Image.new('RGBA',(4,3),color).tobytes())

    def test_57_invalid_layout_numbers_leave_definition_and_pixels_unchanged(self):
        original,atlas_bytes=self.load_group_fixture(); page=self.page
        cases=[('packColumns','repackBtn'),('compactMaxWidth','compactBtn'),('atlasWidth','resizeAtlas'),
               ('atlasHeight','resizeAtlas'),('selectionMoveX','moveSelectedTiles'),('selectionMoveY','moveSelectedTiles')]
        for field,button in cases:
            valid=page.locator('#'+field).input_value()
            before=page.locator('#chipCanvas').evaluate('c=>c.toDataURL()')
            rect=page.locator('#rectDisplay').input_value()
            for value in ('','1.5','9007199254740992'):
                page.locator('#'+field).fill(value); page.locator('#'+button).click()
                expect(page.locator('#message')).to_have_class('message error')
                expect(page.locator('#'+field)).to_have_attribute('aria-invalid','true')
                self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
                expect(page.locator('#rectDisplay')).to_have_value(rect)
            # Check each field's saved result without a burst of 18 browser downloads.
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
            page.locator('#'+field).fill(valid)
        page.locator('#atlasWidth').fill('16384'); page.locator('#atlasHeight').fill('16384')
        page.locator('#resizeAtlas').click(); expect(page.locator('#message')).to_contain_text('16777216')
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
        self.assertEqual(Image.open(io.BytesIO(self.download_bytes('#exportAtlas'))).convert('RGBA').tobytes(),
                         Image.open(io.BytesIO(atlas_bytes)).convert('RGBA').tobytes())
        page.locator('#atlasWidth').fill(str(original['atlas']['width'])); page.locator('#atlasHeight').fill(str(original['atlas']['height']))
        page.locator('#selectionMoveX').fill('-1'); page.locator('#selectionMoveY').fill('0')
        page.locator('#moveSelectedTiles').click()
        moved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(moved['tiles'][0]['rect']['x'],0)
        self.assertEqual(moved['tiles'][1:],original['tiles'][1:])

    def test_58_slice_fields_require_explicit_zero_and_optional_counts_recover(self):
        self.load_tile_fixture(); page=self.page; original=json.loads(self.download_bytes('#exportManifest'))
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        self.upload_slice_image(Image.new('RGBA',(16,8),'cyan'))
        expect(page.locator('#sliceChecks input')).to_have_count(2)
        for field in ('sliceW','sliceH','sliceOffsetX','sliceOffsetY','sliceMargin','sliceSpacingX','sliceSpacingY'):
            valid=page.locator('#'+field).input_value()
            page.locator('#'+field).fill('')
            expect(page.locator('#importSlices')).to_be_disabled()
            expect(page.locator('#sliceChecks input')).to_have_count(0)
            expect(page.locator('#'+field)).to_have_attribute('aria-invalid','true')
            self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)
            page.locator('#'+field).fill(valid)
            expect(page.locator('#sliceChecks input')).to_have_count(2)
        for value in ('0','-1','2.5','3'):
            page.locator('#sliceColumns').fill(value); expect(page.locator('#importSlices')).to_be_disabled()
        page.locator('#sliceColumns').fill(''); page.locator('#sliceRows').fill('')
        expect(page.locator('#sliceChecks input')).to_have_count(2)
        page.locator('#sliceOffsetX').fill('16')
        expect(page.locator('#message')).to_contain_text('1枚も切り出せません')
        expect(page.locator('#importSlices')).to_be_disabled()
        page.locator('#sliceOffsetX').fill('0'); page.locator('#importSlices').click()
        expect(page.locator('#tilesetInputError')).to_be_hidden()
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc=json.loads(bundle.read('manifest.json')); self.assertEqual([t['id'] for t in doc['tiles']],[2,9,10,11])
            for id_ in (10,11):
                self.assertEqual(Image.open(io.BytesIO(bundle.read(f'chips/{id_}.png'))).convert('RGBA').tobytes(),Image.new('RGBA',(8,8),'cyan').tobytes())

    def test_59_animation_empty_entries_never_become_tile_zero(self):
        self.load_tile_fixture(); page=self.page
        doc=json.loads(self.download_bytes('#exportManifest')); atlas=self.download_bytes('#exportAtlas')
        doc['tiles'][0]['id']=0; self.upload_json('#manifestFile','zero.json',doc)
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':atlas})
        expect(page.locator('#message')).to_contain_text('部品画像を読み込みました')
        page.locator('#animationId').fill('water'); page.locator('#animationDurations').fill('100,100,100')
        page.locator('#animationFrames').fill('0,,9'); page.locator('#saveAnimation').click()
        expect(page.locator('#animationFrames')).to_have_attribute('aria-invalid','true')
        expect(page.locator('#animationFrames')).to_have_value('0,,9')
        page.locator('#discardTilesetDrafts').click()
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),doc)
        page.locator('#animationId').fill('water'); page.locator('#animationFrames').fill('0,9')
        page.locator('#animationDurations').fill('100,100'); page.locator('#saveAnimation').click()
        saved=json.loads(self.download_bytes('#exportManifest'))
        self.assertEqual(saved['animations'][0]['frames'],[0,9])
        self.assertEqual(saved['animations'][0]['durations_ms'],[100,100])

    def test_60_input_error_links_reveal_real_controls_at_390_pixels(self):
        self.load_tile_fixture(); page=self.page; page.set_viewport_size({'width':390,'height':844})
        page.locator('#compactMaxWidth').fill(''); page.locator('#compactBtn').click()
        error=page.locator('#tilesetInputError'); expect(error).to_be_visible()
        page.locator('#compactMaxWidth').evaluate('e=>e.closest("details").open=false')
        page.locator('#tilesetInputErrorLinks button').click()
        field=page.locator('#compactMaxWidth'); expect(field).to_be_focused()
        for element in (error,field):
            box=element.bounding_box()
            self.assertGreaterEqual(box['x'],0); self.assertLessEqual(box['x']+box['width'],390)
            self.assertGreaterEqual(box['y'],0); self.assertLessEqual(box['y']+box['height'],844)
        self.assertTrue(field.evaluate('e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}'))
        self.assertFalse(page.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        page.screenshot(path=str(OUT/'tileset-input-error-390.png'))
        field.fill('4096'); page.locator('#compactBtn').click()
        expect(error).to_be_hidden()
        self.assertEqual([t['id'] for t in json.loads(self.download_bytes('#exportManifest'))['tiles']],[2,9])

    def test_61_oversized_files_keep_current_document_and_show_the_failed_input(self):
        self.load_tile_fixture(); page=self.page
        original=json.loads(self.download_bytes('#exportManifest')); self.paint_first_tile()
        before=page.locator('#chipCanvas').evaluate('c=>c.toDataURL()')
        oversized=json.loads(json.dumps(original)); oversized['atlas']['width']=16384; oversized['atlas']['height']=16384
        page.locator('#manifestFile').set_input_files({'name':'huge.json','mimeType':'application/json','buffer':json.dumps(oversized).encode()})
        expect(page.locator('#message')).to_contain_text('16777216')
        expect(page.locator('#manifestFile')).to_have_attribute('aria-invalid','true')
        self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
        expect(page.locator('#chipUndo')).to_be_enabled()
        self.upload_slice_image(Image.new('RGBA',(16385,1),'red'))
        expect(page.locator('#sliceFile')).to_have_attribute('aria-invalid','true')
        expect(page.locator('#importSlices')).to_be_disabled()
        self.assertEqual(page.locator('#chipCanvas').evaluate('c=>c.toDataURL()'),before)
        self.assertEqual(json.loads(self.download_bytes('#exportManifest')),original)

    def test_62_oversized_blank_tile_guides_to_dimensions_and_can_be_corrected(self):
        page=self.page; page.goto(self.base+'tileset.html')
        page.locator('#sliceW').fill('16384'); page.locator('#sliceH').fill('16384')
        page.locator('#addBlankTile').click()
        expect(page.locator('#tilesetInputErrorText')).to_contain_text('16777216画素以内')
        expect(page.locator('#sliceW')).to_have_attribute('aria-invalid','true')
        expect(page.locator('#sliceH')).to_have_attribute('aria-invalid','true')
        expect(page.locator('#tileLibrary button')).to_have_count(0)
        page.locator('#tilesetInputErrorLinks button').first.click()
        expect(page.locator('#sliceW')).to_be_focused()
        page.locator('#sliceW').fill('8'); page.locator('#sliceH').fill('8')
        page.locator('#addBlankTile').click()
        expect(page.locator('#tilesetInputError')).to_be_hidden()
        expect(page.locator('#tileLibrary button')).to_have_count(1)
        with zipfile.ZipFile(io.BytesIO(self.download_bytes('#exportBundle'))) as bundle:
            doc=json.loads(bundle.read('manifest.json')); tile=doc['tiles'][0]
            self.assertEqual(tile['rect']['w'],8); self.assertEqual(tile['rect']['h'],8)
            chip=Image.open(io.BytesIO(bundle.read(f"chips/{tile['id']}.png"))).convert('RGBA')
            self.assertEqual(chip.tobytes(),Image.new('RGBA',(8,8),(0,0,0,0)).tobytes())

if __name__=='__main__':
    unittest.main(verbosity=2)
