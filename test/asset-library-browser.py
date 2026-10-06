"""Real HTTP/Chromium integration tests; run from repository root, never mocks the app modules."""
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

if __name__=='__main__':
    unittest.main(verbosity=2)
