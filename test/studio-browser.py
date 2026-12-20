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

    def test_build_and_resume(self):
        self.open('studio.html')
        p = self.page
        p.set_default_timeout(5000)
        p.locator('#play').click()
        p.locator('#go170').click()
        expect(p.locator('#game')).to_contain_text('通行証')
        p.locator('#play').click()
        p.locator('[data-tool="build"]').click()
        b = p.locator('#map').bounding_box()
        dx, dy = b['width']/23, b['height']/15
        p.mouse.move(b['x']+dx*0.5, b['y']+dy*0.5)
        p.mouse.down()
        p.mouse.move(b['x']+dx*3.5, b['y']+dy*3.5, steps=4)
        p.mouse.up()
        p.locator('#house').click()
        expect(p.locator('#maps button')).to_have_count(4)
        p.locator('#follow').click()
        expect(p.locator('#mapTitle')).to_have_text('家 1')
        p.locator('#play').click()
        p.locator('#resume').click()
        expect(p.locator('#mapTitle')).to_have_text('風見の町')
        expect(p.locator('#game')).to_contain_text('通行証')
        p.locator('#play').click()
        p.locator('#undo').click()
        expect(p.locator('#maps button')).to_have_count(3)

    def test_dialogue_and_map_overview(self):
        self.open('studio.html')
        p = self.page
        p.set_default_timeout(5000)
        p.locator('#overview').click()
        expect(p.locator('.mini')).to_have_count(3)
        p.locator('.mini').nth(1).click()
        expect(p.locator('#mapTitle')).to_have_text('風見の町')
        p.locator('[data-tab="list"]').click()
        p.get_by_role('button', name='渡し守のトワ (14, 5)').click()
        p.locator('#treeEdit').click()
        p.locator('#say').fill('どれを聞く？')
        p.locator('#saveTree').click()
        p.locator('#play').click()
        p.locator('#go129').click()
        expect(p.locator('#notice')).to_contain_text('どれを聞く？')
        expect(p.locator('#answer2')).to_have_count(0)
        p.locator('#answer0').click()
        p.locator('#answer0').click()
        p.locator('#answer2').click()
        expect(p.locator('#notice')).to_contain_text('両岸')
        p.locator('#stopTalk').click()
        expect(p.locator('#go310')).to_be_visible()

    def test_route_simulation_and_regions(self):
        self.open('studio.html')
        p = self.page
        p.set_default_timeout(5000)
        p.locator('#swamp').click()
        expect(p.locator('.arrival').first).to_contain_text('76 / 100')
        expect(p.locator('.arrival').last).to_contain_text('100 / 100')
        p.screenshot(path=str(base.OUT / 'studio-comparison.png'))
        p.locator('#tryStyle').select_option('survive')
        expect(p.locator('.arrival').first).to_contain_text('100 / 100')
        p.locator('#tryStyle').select_option('blade')
        p.locator('#danger0').click()
        expect(p.locator('#cellZone')).to_have_value('沼')
        p.locator('[data-tool="zone"]').click()
        p.locator('#map').click(position={'x': 4, 'y': 4})
        p.locator('#region').select_option('森')
        p.locator('#regionRate').fill('123')
        p.locator('#applyRegion').click()
        expect(p.locator('#cellZone')).to_have_value('森')
        expect(p.locator('#encounter')).to_have_value('123')
        p.locator('#undo').click()
        expect(p.locator('#cellZone')).to_have_value('沼')

    def test_combat_book_and_play(self):
        self.open('studio.html')
        p = self.page
        p.set_default_timeout(5000)
        p.locator('#combatBook').click()
        p.locator('#rec_2').click()
        p.locator('#rec_attack').fill('9')
        p.screenshot(path=str(base.OUT / 'studio-book.png'))
        p.locator('#tab_zones').click()
        p.locator('#weight_0').fill('1')
        expect(p.locator('#chance_0')).to_have_text('50.0%')
        p.locator('#tab_spells').click()
        p.locator('#newRecord').click()
        p.locator('#recName').fill('虹の矢')
        p.locator('#saveBook').click()
        p.reload()
        p.locator('#combatBook').click()
        p.locator('#rec_2').click()
        expect(p.locator('#rec_attack')).to_have_value('9')
        p.locator('#close').click()
        p.locator('#play').click()
        p.locator('#go165').click()
        p.locator('#buy_sword').click()
        expect(p.locator('#wearweapon')).to_have_value('sword')
        for i in (170, 310, 226, 88):
            p.locator('#go' + str(i)).click()
        expect(p.locator('#game')).to_contain_text('虹の矢')
        expect(p.locator('#battleScene')).to_be_visible()
        p.screenshot(path=str(base.OUT / 'studio-battle.png'))
        p.locator('#cast_spark').click()
        expect(p.locator('#game')).to_contain_text('5 / 8')
        expect(p.locator('#foeTitle')).to_contain_text('8 / 18')
        p.locator('#backStep').click()
        expect(p.locator('#foeTitle')).to_contain_text('18 / 18')
        p.locator('#cast_spark').click()
        p.locator('#fight').click()
        expect(p.locator('#notice')).to_contain_text('勝利')
        expect(p.locator('#battleScene')).not_to_be_visible()
        expect(p.locator('#map')).to_be_visible()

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
