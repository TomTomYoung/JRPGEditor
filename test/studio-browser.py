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

    def workspace(self, name):
        p = self.page
        p.locator('[data-space="'+name+'"]').click()
        p.wait_for_function("!document.getElementById('workFrames').inert", timeout=30000)
        return p.frame_locator('iframe[data-workspace="'+name+'"]:visible')

    def test_workspace(self):
        self.open('studio.html')
        p = self.page
        expect(p).to_have_url(self.base)
        expect(p.locator('#workspaceNav')).to_be_visible()
        p.on('dialog', lambda d:d.accept())
        f = self.workspace('map')
        expect(f.locator('#mapWidth')).to_have_value('23')
        expect(f.locator('#cell_x')).to_have_value('3')
        f.locator('#map_name').fill('南の谷')
        f.locator('#map_name').press('Tab')
        with p.expect_download() as data:
            f.locator('#exportYamlBtn').click()
        self.assertIn('南の谷', Path(data.value.path()).read_text())
        self.workspace('home')
        expect(p.locator('#mapTitle')).to_have_text('風待ちの谷')
        f = self.workspace('map')
        expect(f.locator('#map_name')).to_have_value('南の谷')
        p.locator('#workApply').click()
        expect(p.locator('#mapTitle')).to_be_visible()
        expect(p.locator('#mapTitle')).to_have_text('南の谷')
        p.locator('#undo').click()
        expect(p.locator('#mapTitle')).to_have_text('風待ちの谷')
        p.locator('#redo').click()
        f = self.workspace('image')
        expect(f.locator('#groundHint')).to_be_visible()
        f.locator('#showGround').uncheck()
        f.locator('#showGround').check()
        p.screenshot(path=str(base.OUT / 'studio-workspace-image.png'))
        f.locator('#modeImageBtn').click()
        f.locator('#imageSourceFile').set_input_files(base.ROOT/'assets/characters/hero-generated-r001/generated-32/atlas.png')
        expect(f.locator('#imageStatus')).to_contain_text('atlas.png')
        f.locator('#imageWidth').fill('24')
        f.locator('#imageWidth').press('Tab')
        f.locator('#imagePixelate').click()
        f.locator('#imageToCell').click()
        expect(f.locator('#imageStatus')).to_contain_text('(3,9)')
        p.locator('#workApply').click()
        expect(p.locator('#mapTitle')).to_be_visible(timeout=15000)
        self.workspace('map')
        p.locator('#workApply').click()
        expect(p.locator('#toolMessage')).to_contain_text('更新されています')
        p.locator('#workLoad').click()
        p.wait_for_function("!document.getElementById('workFrames').inert")
        f = self.workspace('preview')
        data = json.loads(f.locator('#unifiedJson').input_value())
        self.assertEqual(data['metadata']['name'], '南の谷')
        self.assertEqual(len(data['visual']['cells'][210]['layers']), 1)
        self.assertIsNone(data['visual']['cells'][0]['baked'])
        self.assertEqual(data['cells'][210]['event']['type'], 'warp')

    def test_offline_workspace(self):
        with tempfile.TemporaryDirectory() as folder:
            editor = Path(folder)/'studio.html'
            subprocess.run(['node','tools/build-studio.mjs',str(editor)], cwd=base.ROOT, check=True)
            p = self.page
            p.on('dialog', lambda d:d.accept())
            requests = []
            p.on('request', lambda r:requests.append(r.url) if r.url.startswith('http') else None)
            p.goto(editor.as_uri(),timeout=60000)
            f = self.workspace('assets')
            f.locator('#editTile').click()
            frame = p.frame_locator('iframe[data-workspace=tiles]:visible')
            expect(frame.locator('#tileLibrary .tile').first).to_be_visible(timeout=25000)
            p.locator('#useParts').click()
            expect(p.locator('#toolMessage')).to_contain_text('部品を読み込みました',timeout=30000)
            p.locator('#workApply').click()
            expect(p.locator('#mapTitle')).to_be_visible(timeout=15000)
            with p.expect_download() as data:
                p.locator('#save').click()
            saved = json.loads(Path(data.value.path()).read_text())
            self.assertTrue(saved['maps'][0]['studioTiles']['images'][str(saved['maps'][0]['cells'][0]['tile_id'])].startswith('data:image/png;base64,'))
            self.assertEqual(requests, [])


    def test_growth_editor_and_encounters(self):
        self.open('index.html')
        p = self.page
        p.set_default_timeout(9000)
        p.on('dialog', lambda d: d.accept())
        p.emulate_media(reduced_motion='reduce')
        def click(key):
            p.locator('#'+key).click()
        click('growthBook')
        click('enableGrowth')
        p.locator('#grow_name').fill('ユウ')
        p.locator('#grow_basehp').fill('44')
        p.locator('#grow_job').select_option('guard')
        click('growTab_foes')
        p.locator('#grow_escort0').select_option('moss')
        p.locator('#grow_drop').select_option('薬草')
        click('applyGrowth')
        expect(p.locator('#growthMode')).to_have_text('個別')
        click('play')
        expect(p.locator('.unitCard')).to_contain_text('HP 52 / 52')
        click('play')
        click('growthBook')
        p.locator('#grow_mode').select_option('shared')
        click('applyGrowth')
        p.reload()
        expect(p.locator('#growthMode')).to_have_text('共有')
        click('growthBook')
        click('enableGrowth')
        expect(p.locator('#grow_name')).to_have_value('ユウ')
        click('growTab_foes')
        expect(p.locator('#grow_escort0')).to_have_value('moss')
        click('close')
        click('project')
        click('partyDemo')
        click('adventure')
        expect(p.locator('#journeyRate')).to_contain_text('100 / 100', timeout=30000)
        click('close')
        click('play')
        click('nextPost')
        expect(p.locator('.enemyCard')).to_have_count(3)
        click('skill_spark')
        p.locator('[id="target_#1"]').click()
        expect(p.locator('.enemyCard').nth(1)).to_contain_text('HP 1 / 15')
        expect(p.locator('.unitCard').first).to_contain_text('MP 5 / 8')
        click('changeUnit')
        click('swap_sui')
        click('reserve_nagi')
        expect(p.locator('#unitPanel')).to_contain_text('ナギ')
        click('backStep')
        expect(p.locator('#unitPanel')).to_contain_text('スイ')
        click('backStep')
        expect(p.locator('.unitCard').first).to_contain_text('MP 8 / 8')
        expect(p.locator('.enemyCard').nth(1)).to_contain_text('HP 15 / 15')

    def test_individual_game_export_and_resume(self):
        self.open('index.html')
        p = self.page
        p.set_default_timeout(10000)
        p.on('dialog',lambda d:d.accept())
        p.emulate_media(reduced_motion='reduce')
        def click(key):
            p.locator('#'+key).click()
        click('project')
        click('partyDemo')
        with p.expect_download(timeout=60000) as data:
            click('gameExport')
        with tempfile.TemporaryDirectory() as folder:
            page = Path(folder)/'party.html'
            data.value.save_as(page)
            self.context.set_offline(True)
            p.goto(page.as_uri())
            expect(p.locator('.unitCard')).to_have_count(4)
            click('nextPost')
            p.wait_for_selector('.enemyStrip')
            def fight():
                for _ in range(45):
                    if not p.locator('#battleStage').is_visible():
                        return
                    p.locator('.enemyCard:enabled').last.click()
                self.fail('Battle did not finish')
            fight()
            expect(p.locator('#notice')).to_contain_text('勝利')
            expect(p.locator('.unitCard').first).to_contain_text('Lv.2')
            before = p.locator('#unitPanel').inner_text()
            click('playerSlots')
            click('record0')
            p.reload()
            click('playerSlots')
            click('recall0')
            self.assertEqual(p.locator('#unitPanel').inner_text(), before)
            click('nextPost')
            p.wait_for_selector('.enemyStrip')
            expect(p.locator('.enemyCard')).to_have_count(4)
            fight()
            expect(p.locator('.letterSheet h1')).to_have_text('一番の渡し舟')

    def test_studio(self):
        self.open('index.html')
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
        self.open('index.html')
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
        self.open('index.html')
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
        self.open('index.html')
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
        self.open('index.html')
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

    def test_adventure_verification(self):
        self.open('index.html')
        p = self.page
        p.set_default_timeout(6000)
        p.locator('#adventure').click()
        expect(p.locator('#journeyRate')).to_contain_text('100 / 100')
        expect(p.locator('#itinerary')).to_contain_text('148 歩')
        expect(p.locator('#journeyPoint')).to_contain_text('岩の番獣')
        p.screenshot(path=str(base.OUT / 'studio-journey.png'))
        p.locator('#journeyList [data-kind="end"]').click()
        expect(p.locator('#journeyPoint')).to_contain_text('108 G')
        with p.expect_download() as result:
            p.locator('#journeyDownload').click()
        report = json.loads(Path(result.value.path()).read_bytes())
        self.assertEqual(report['summary']['arrived'], 100)
        self.assertEqual(report['timeline'][-1]['paid'], 1)
        p.locator('#allGoals').click()
        p.locator('#journeyRuns').select_option('10')
        p.locator('#journeyRun').click()
        expect(p.locator('#journeyRate')).to_contain_text('10 / 10')
        expect(p.locator('#journeyList')).to_contain_text('古い橋の噂')
        p.locator('#journeySave').click()
        p.reload()
        p.locator('#adventure').click()
        expect(p.locator('#journeyRate')).to_contain_text('10 / 10')
        expect(p.locator('#goalCount')).to_contain_text('5 件')
        p.locator('#journeyList [data-kind="fight"]').first.click()
        p.locator('#journeyPlay').click()
        expect(p.locator('#battleScene')).to_be_visible()
        expect(p.locator('#game')).to_contain_text('通行証')
        p.locator('#cast_spark').click()
        expect(p.locator('#foeTitle')).to_contain_text('8 / 18')
        p.locator('#play').click()
        expect(p.locator('#mapTitle')).to_have_text('風待ちの谷')

    def test_adventure_offline_and_blocker(self):
        with tempfile.TemporaryDirectory() as folder:
            editor = Path(folder) / 'studio.html'
            subprocess.run(['node','tools/build-studio.mjs',str(editor)], cwd=base.ROOT, check=True)
            p = self.page
            p.set_default_timeout(6000)
            p.goto(editor.as_uri())
            p.set_viewport_size({'width': 390, 'height': 844})
            p.locator('[data-dock="inspector"]').click()
            p.locator('#adventure').click()
            expect(p.locator('#journeyRate')).to_contain_text('100 / 100')
            self.assertTrue(p.locator('#dialog').evaluate('el => el.scrollWidth <= el.clientWidth+1'))
            p.screenshot(path=str(base.OUT / 'studio-journey-phone.png'))
            p.locator('#close').click()
            with p.expect_download() as saved:
                p.locator('#save').click()
            raw = json.loads(Path(saved.value.path()).read_bytes())
            next(n for n in raw['notes'] if n.get('need'))['give'] = ''
            p.locator('#project').click()
            with p.expect_file_chooser():
                p.locator('#openProject').click()
            p.once('dialog', lambda d: d.accept())
            p.locator('#load').set_input_files({'name':'blocked.json','mimeType':'application/json',
                                                 'buffer':json.dumps(raw).encode()})
            expect(p.locator('#dialog')).not_to_be_visible()
            p.locator('#adventure').click()
            expect(p.locator('.journeyIssues')).to_contain_text('通行証')
            p.locator('.journeyIssues button').first.click()
            expect(p.locator('#event')).to_have_value('door')
            expect(p.locator('#dialog')).not_to_be_visible()

    def test_adventure_failure_replay(self):
        self.open('index.html')
        p = self.page
        p.set_default_timeout(6000)
        p.locator('#project').click()
        p.once('dialog', lambda d: d.accept())
        p.locator('#challenge').click()
        p.locator('#adventure').click()
        expect(p.locator('#journeyRate')).to_have_text('38 / 100 回達成')
        expect(p.locator('#journeyCase option')).to_have_count(3)
        p.locator('#journeyCase').select_option(index=1)
        expect(p.locator('#journeyPoint')).to_contain_text('敗北')
        p.screenshot(path=str(base.OUT / 'studio-journey-failure.png'))
        p.locator('#journeyStyle').select_option('survive')
        p.locator('#journeyRun').click()
        expect(p.locator('#journeyRate')).to_have_text('86 / 100 回達成')
        p.locator('#journeyCase').select_option(index=1)
        p.locator('#journeyPlay').click()
        expect(p.locator('#battleScene')).to_be_visible()
        expect(p.locator('#foeTitle')).to_contain_text('潮騒の飛獣')
        expect(p.locator('#game')).to_contain_text('潮の鐘')

    def test_export(self):
        with tempfile.TemporaryDirectory() as folder:
            offline = Path(folder) / 'editor.html'
            subprocess.run(['node', 'tools/build-studio.mjs', str(offline)], cwd=base.ROOT, check=True)
            p = self.page
            p.set_default_timeout(5000)
            for url in (self.base+'index.html', offline.as_uri()):
                p.goto(url)
                with p.expect_download(timeout=30000) as data:
                    p.locator('#gameExport').click()
                expect(p.locator('#gameExport')).to_be_enabled()
                expect(p.locator('#gameExport')).to_have_text('ゲーム出力')
                game = Path(folder) / 'game.html'
                data.value.save_as(str(game))
                p.goto(game.as_uri())
                expect(p.locator('#tools')).not_to_be_visible()
                self.quest()

    def test_postmark_assets_and_export(self):
        self.open('index.html')
        p = self.page
        p.emulate_media(reduced_motion='reduce')
        p.once('dialog', lambda d: d.accept())
        p.locator('#postDemo').click()
        expect(p.locator('#maps button')).to_have_count(5)
        p.locator('#gallery').click()
        p.locator('#artKind').select_option('monsters')
        expect(p.locator('#artPage')).to_contain_text('122 点')
        p.locator('#artSets').select_option('render')
        p.locator('[data-asset="render:rust_squire"]').click()
        p.locator('#artBind').select_option('toll')
        p.locator('#artApply').click()
        p.reload(wait_until='networkidle')
        with p.expect_download(timeout=30000) as data:
            p.locator('#gameExport').click()
        with tempfile.TemporaryDirectory() as folder:
            game = Path(folder) / 'post.html'
            data.value.save_as(str(game))
            p.goto(game.as_uri())
            p.set_viewport_size({'width': 390, 'height': 844})
            for action in ['depart','nextPost','nextPost','nextPost','answer1','scenePause']:
                p.locator('#'+action).click()
            expect(p.locator('#scenePause')).to_have_text('再生')
            p.locator('#sceneSpeed').click()
            expect(p.locator('#sceneSpeed')).to_have_text('2×')
            p.locator('#sceneSkip').click()
            p.locator('#formation').click()
            expect(p.locator('#dialog')).to_contain_text('見習いのリク')
            p.locator('#close').click()
            for _ in range(3):
                p.locator('#nextPost').click()
            expect(p.locator('#support_riku')).to_be_visible()
            expect(p.locator('#battleScene')).to_have_attribute('data-art','render:rust_squire')
            expect(p.locator('#battleScene')).to_have_attribute('data-backdrop','battle-background-basic-generated-r001-640:forest')
            self.assertFalse(p.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
            self.assertEqual(p.evaluate('performance.getEntriesByType("resource").filter(t=>t.name.startsWith("file:")).length'),0)

    def test_workspace_display_and_touch_tools(self):
        self.open('index.html')
        p = self.page
        expect(p).to_have_title('JRPGEditor Studio')
        expect(p.locator('#maps canvas')).to_have_count(3)
        p.locator('#tone').click()
        self.assertTrue(p.locator('body').evaluate("b=>b.classList.contains('night')"))
        p.reload()
        self.assertTrue(p.locator('body').evaluate("b=>b.classList.contains('night')"))
        p.locator('#tone').click()
        p.locator('#expandMap').click()
        expect(p.locator('#left')).not_to_be_visible()
        p.keyboard.press('Escape')
        expect(p.locator('#left')).to_be_visible()
        for w in (320,375,390,768,861,960,1024,1280):
            p.set_viewport_size({'width':w,'height':820})
            self.assertFalse(p.evaluate('document.documentElement.scrollWidth>innerWidth+1'), w)
            # Wrapping the tools must neither crop their text nor cover a control.
            self.assertTrue(p.locator('#tools button').evaluate_all("""buttons => buttons.every(b => {
                const r = b.getBoundingClientRect();
                return b.scrollWidth <= b.clientWidth + 1 &&
                    b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
            })"""), w)
        p.set_viewport_size({'width':390,'height':844})
        p.locator('#mobileBrush').click()
        p.locator('[data-brush="forest"]').click()
        p.locator('#map').click(position={'x':5,'y':5})
        p.locator('[data-tool="select"]').click()
        p.locator('#map').click(position={'x':5,'y':5})
        expect(p.locator('#panel')).to_be_visible()
        expect(p.locator('#panel h3').first).to_contain_text('森')
        p.locator('#play').click()
        p.locator('#placeLabels').click()
        expect(p.locator('#placeLabels')).to_have_attribute('aria-pressed','false')
        p.locator('#play').click()
        expect(p.locator('#labels')).to_be_checked()

    def test_studio_party_goods_and_rehearsal(self):
        self.open('index.html')
        p = self.page
        p.once('dialog', lambda d: d.accept())
        p.locator('#postDemo').click()
        p.locator('#partyBook').click()
        p.locator('#rowRemove').click()
        expect(p.locator('#dialogError')).to_contain_text('見習いの初配達')
        p.locator('#entry_name').fill('配達員リク')
        p.locator('#applyRecords').click()
        p.locator('#goodsBook').click()
        p.locator('#recordAdd').click()
        p.locator('#entry_name').fill('ゆきだま')
        p.locator('#entry_effect').select_option('damage')
        expect(p.locator('#entry_timing')).to_have_value('battle')
        p.locator('#entry_amount').fill('21')
        p.locator('#applyRecords').click()
        p.locator('#storyEditor').click()
        p.locator('#storyTab_rules').click()
        p.locator('#runScene').click()
        expect(p.locator('#stageTime')).to_have_attribute('max', '6060')
        p.locator('#stageTime').fill('1500')
        expect(p.locator('.stageLine')).to_contain_text('仕分け係')
        p.locator('#stageTime').fill('4200')
        expect(p.locator('.stageLine')).to_contain_text('リク')
        p.locator('#backScript').click()
        p.locator('#pickMove2').click()
        canvas = p.locator('#stageCanvas')
        size = canvas.bounding_box()
        canvas.click(position={'x':size['width']*3.5/11, 'y':size['height']*5.5/9})
        expect(p.locator('#stageTime')).to_have_attribute('max', '5820')
        p.locator('#backScript').click()
        expect(p.locator('#pickMove2')).to_contain_text('(3, 5)')
        p.once('dialog', lambda d: d.accept())
        p.locator('#close').click()
        with p.expect_download() as data:
            p.locator('#save').click()
        saved = json.loads(Path(data.value.path()).read_bytes())
        self.assertEqual(saved['members'][0]['name'], '配達員リク')
        self.assertEqual(saved['goods'][-1]['amount'], 21)

    def test_story_on_empty_map(self):
        self.open('index.html')
        p = self.page
        p.emulate_media(reduced_motion='reduce')
        p.once('dialog', lambda d: d.accept())
        for name in ('project', 'blank', 'create', 'storyEditor'):
            p.locator('#' + name).click()
        p.locator('#storyTitle').fill('灯台の夜')
        p.locator('#storyTab_rules').click()
        p.locator('#addStoryRow').click()
        p.locator('#storyName').fill('便りを読む')
        p.locator('.storyAction textarea').fill('東の港から届いた。')
        p.locator('#addStoryAction').click()
        p.locator('.storyAction select').nth(1).select_option('add')
        p.locator('.storyAction input[type="text"]').fill('手紙')
        p.locator('.storyAction input[type="number"]').fill('1')
        for name in ('storyTab_goals', 'addStoryRow', 'storyTab_ends', 'addStoryRow'):
            p.locator('#' + name).click()
        p.locator('#endTitle').fill('便りが届いた日')
        p.locator('#storyTry').click()
        p.locator('#depart').click()
        p.locator('#nextPost').click()
        expect(p.locator('.letterSheet h1')).to_have_text('便りが届いた日')
        p.locator('#finishMail').click()
        p.reload()
        expect(p.locator('#title')).to_have_text('灯台の夜')
        for name in ('storyEditor', 'storyTab_audit', 'testEnd0'):
            p.locator('#' + name).click()
        expect(p.locator('#journeyRate')).to_contain_text('1 / 1')

    def test_scenario_template_save_and_import(self):
        self.open('index.html')
        p = self.page
        p.emulate_media(reduced_motion='reduce')
        p.on('dialog', lambda d: d.accept())
        for name in ('project', 'blank', 'harborKit', 'storyEditor', 'storyTab_ends'):
            p.locator('#' + name).click()
        p.locator('#endTitle').fill('次の舟で')
        p.locator('#storyApply').click()
        with p.expect_download(timeout=30000) as data:
            p.locator('#gameExport').click()
        with tempfile.TemporaryDirectory() as folder:
            game = Path(folder) / 'harbor.html'
            data.value.save_as(str(game))
            p.goto(game.as_uri())
            for name in ('depart', 'nextPost', 'answer1', 'playerSlots', 'record0'):
                p.locator('#' + name).click()
            expect(p.locator('#notice')).to_contain_text('保存しました')
            p.reload()
            for name in ('continueStory', 'recall0', 'nextPost'):
                p.locator('#' + name).click()
            expect(p.locator('.letterSheet h1')).to_have_text('次の舟で')
            self.open('index.html')
            for name in ('project', 'example', 'project'):
                p.locator('#' + name).click()
            with p.expect_file_chooser() as files:
                p.locator('#openProject').click()
            files.value.set_files(str(game))
            expect(p.locator('#title')).to_have_text('ふたつの灯')
            for name in ('storyEditor', 'storyTab_ends'):
                p.locator('#' + name).click()
            expect(p.locator('#endTitle')).to_have_value('次の舟で')


if __name__ == '__main__':
    unittest.main(verbosity=2)
