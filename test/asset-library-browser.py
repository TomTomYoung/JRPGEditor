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
        expect(page.locator('#dirtyState')).to_have_text('clean')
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
        expect(self.page.locator('#message')).to_contain_text('Atlas loaded')
        self.page.locator('#packColumns').fill('2')

    def upload_json(self, selector, name, value):
        self.page.locator(selector).set_input_files({'name': name, 'mimeType':'application/json', 'buffer':json.dumps(value).encode()})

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
        expect(page.locator('#message')).to_contain_text('positive integer')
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
        expect(page.locator('#message')).to_contain_text('Manifest loaded')
        expect(page.locator('#tileUsage')).to_contain_text('未確認')
        page.locator('#atlasFile').set_input_files({'name':'atlas.png','mimeType':'image/png','buffer':image})
        expect(page.locator('#message')).to_contain_text('Atlas loaded')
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
        expect(page.locator('#message')).to_contain_text('outside atlas bounds')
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

if __name__=='__main__':
    unittest.main(verbosity=2)
