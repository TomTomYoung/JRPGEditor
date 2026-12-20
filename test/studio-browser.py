"""Exercise the shipped modules, generated offline editor and exported game."""
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from playwright.sync_api import expect

spec = importlib.util.spec_from_file_location('beginner', Path(__file__).with_name('beginner-ui-browser.py'))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)


class Studio(unittest.TestCase):
    setUpClass = classmethod(base.BeginnerUITests.setUpClass.__func__)
    tearDownClass = classmethod(base.BeginnerUITests.tearDownClass.__func__)
    setUp = base.BeginnerUITests.setUp
    tearDown = base.BeginnerUITests.tearDown
    open = base.BeginnerUITests.open

    def quest(self):
        p = self.page
        for i in (170, 310, 226, 88):
            p.locator('#go' + str(i)).click()
        for _ in range(3):
            p.locator('#fight').click()
        for i in (88, 256, 210, 170):
            p.locator('#go' + str(i)).click()
        expect(p.locator('#notice')).to_contain_text('依頼達成')
        expect(p.locator('#game')).to_contain_text('108 G')

    def test_studio(self):
        self.open('studio.html')
        p = self.page
        p.set_default_timeout(5000)
        expect(p.locator('#panel')).to_contain_text('26 歩')
        p.screenshot(path=str(base.OUT / 'studio-initial.png'))
        p.locator('#south').click()
        expect(p.locator('#panel')).to_contain_text('関所を迂回')
        p.locator('#south').click()
        expect(p.locator('#panel')).to_contain_text('16 歩')
        p.locator('#undo').click()
        p.locator('#undo').click()
        p.locator('#play').click()
        self.quest()
        p.locator('#play').click()
        p.locator('[data-brush="forest"]').click()
        p.locator('#map').click(position={'x': 4, 'y': 4})
        with p.expect_download() as data:
            p.locator('#save').click()
        raw = Path(data.value.path()).read_bytes()
        self.assertEqual(json.loads(raw)['maps'][0]['cells'][0]['terrain'], 'forest')
        p.locator('#undo').click()
        p.locator('#project').click()
        with p.expect_file_chooser():
            p.locator('#openProject').click()
        p.once('dialog', lambda d: d.accept())
        p.locator('#load').set_input_files({'name':'studio.json', 'mimeType':'application/json', 'buffer':raw})
        expect(p.locator('#dialog')).not_to_be_visible()
        p.reload()
        expect(p.locator('#notice')).to_contain_text('復元')
        p.set_viewport_size({'width': 390, 'height': 844})
        self.assertFalse(p.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        p.screenshot(path=str(base.OUT / 'studio-phone.png'), full_page=True)
        p.locator('#play').click()
        self.quest()

    def test_export(self):
        with tempfile.TemporaryDirectory() as folder:
            offline = Path(folder) / 'editor.html'
            subprocess.run(['node', 'tools/build-studio.mjs', str(offline)], cwd=base.ROOT, check=True)
            p = self.page
            p.set_default_timeout(5000)
            for url in (self.base+'studio.html', offline.as_uri()):
                p.goto(url)
                with p.expect_download() as data:
                    p.locator('#gameExport').click()
                game = Path(folder) / 'game.html'
                data.value.save_as(str(game))
                p.goto(game.as_uri())
                expect(p.locator('#tools')).not_to_be_visible()
                self.quest()


if __name__ == '__main__':
    unittest.main(verbosity=2)
