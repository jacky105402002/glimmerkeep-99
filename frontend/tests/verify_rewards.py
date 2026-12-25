"""Controlled browser fixtures for rewards. verify_chapter exercises real DB writes."""
import os
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

base = os.environ['FRONTEND_BASE_URL']
url = urlsplit(base)
if (url.scheme != 'http' or url.hostname != '127.0.0.1' or url.port in (None, 3099)
        or not re.fullmatch(r'gk99-test-[a-f0-9]{16}', os.environ['COMPOSE_PROJECT_NAME'])):
    raise RuntimeError('Use scripts/verify-local.py')
items = '晨鐘碎片 守夜燈芯 餘燼指環 潮紋披風 定向羅盤 遠航模型 星砂漏斗 風羽筆 初航燈塔'.split()
titles = '第一聲鐘 空下來的桌子 爐火還在 潮水有約 把航線畫出來 一艘能下水的船 一樣的夜晚 等風的信 第一座自己的燈塔'.split()
dates = ['2026-01-%02d'%n for n in (1,3,6,10,14,18,22,26,30)]


def verify(engine, width):
    ctx = engine.new_context(viewport=dict(width=width, height=844), has_touch=True,
                             reduced_motion='reduce' if width==430 else 'no-preference')
    page = ctx.new_page()
    page.set_default_timeout(7000)
    errors, writes = [], []
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.effects=[];
      document.addEventListener('animationstart',e=>effects.push(e.animationName));""")
    me = dict(member=dict(id='demo',handle='harbor_demo',time_zone='Asia/Taipei'),
              journey=dict(id='example',goal='寫出第一個 Python 小工具',goal_revision=1,rule_id='nine-member-preview-v1'))
    chapter = dict(revision=21,clears=[dict(floor=i+1,day=dates[i],artifact=t) for i,t in enumerate(items)],
                   equipped=2,max_hp=32,attack_bonus=5,successes=30,returns=1,medal='初航勳章',reflection=None)
    day = dict(session_id='last-day',local_day=dates[-1],phase='confirm',floor=9,revision=3,
               target_seconds=1500,elapsed_ms=1500000,rule_id='nine-member-preview-v1',hp=32,
               max_hp=32,enemy=1,seals=3,required_seals=4,equipped=2,receipt=None)
    receipt = dict(result='success',seconds=1500,before=32,hp=32,seals=4,attack=14,
                   returning=False,combo=30,award=items[8])
    status = 409

    def route(r):
        req = r.request
        key = req.url.split('/')[-1]
        if req.method!='GET':
            writes.append((key,req.post_data_json))
            if key=='events':
                assert req.post_data_json['action']=='report'
                day.update(phase='report',receipt=receipt,seals=4,enemy=0,revision=4)
                return r.fulfill(json=day)
            assert key=='chapter' and req.method=='PATCH'
            if not status:
                return r.abort()
            return r.fulfill(json={},status=status)
        r.fulfill(json={'today':day,'me':me,'chapter':chapter}[key])

    page.route('**/api/v1/**',route)
    main=page.locator('main')
    card=page.locator('.relic-card')
    flip=page.locator('.relic-flip')

    def tap(label):
        page.get_by_role('button',name=label,exact=True).tap()
        expect(main).to_have_attribute('aria-busy','false')

    def check(key):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.locator('button:visible').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=43)')
        if os.getenv('GK99_CAPTURE'):
            root=Path(os.environ['GK99_CAPTURE'])
            root.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=root/f'{width}-{key}.png',full_page=True,animations='disabled')

    def confirm_again():
        day.update(phase='confirm',revision=3,seals=3,enemy=1,receipt=None)
        page.reload()
        tap('確認達標')

    page.goto(base+'/#member')
    tap('確認達標')
    expect(card).to_contain_text('初航燈塔')
    expect(main.locator('.voyage-medal')).to_contain_text('初航勳章')
    expect(main.locator('.voyage-medal')).to_contain_text('1 / 11')
    expect(main).to_contain_text('第 99 層')
    if width!=430:
        expect(main).to_have_attribute('data-reward','medal')
        expect(main.locator('.reward-sequence')).to_have_count(0)
        assert page.evaluate("effects.includes('medal-light')")
        assert page.evaluate("effects.filter(n=>n==='relic-reveal').length")==1
        tap('重播戰況')
        expect(page.locator('.battle-fx')).to_have_count(0)
        assert page.evaluate("effects.filter(n=>n==='relic-reveal').length")==1
    else:
        expect(page.locator('.reward-sequence,.battle-toggle,.battle-fx')).to_have_count(0)
    check('medal')
    tap('翻看紀念')
    expect(card).to_contain_text('一次次回來的你')
    expect(card).to_contain_text(dates[8])
    check('memory')
    flip.press('Escape')
    expect(flip).to_be_focused()
    expect(card).to_contain_text('純裝飾')
    page.reload()
    expect(card).to_be_visible()
    expect(page.locator('.reward-sequence,.battle-fx')).to_have_count(0)
    tap('神器卡冊')
    for i,item in enumerate(items):
        cell=page.locator('.chapter-grid button').nth(i)
        cell.tap()
        expect(card).to_contain_text(item)
        expect(card).to_contain_text('生命上限 ＋2' if i%2 else '攻擊 ＋1 個百分點')
        if i==0:
            check('album')
        flip.press('Enter')
        expect(card).to_contain_text(titles[i])
        expect(card).to_contain_text(dates[i])
        expect(card.locator('img')).to_have_count(0)
        if i==0:
            check('back')
        flip.press('Space')
        expect(flip).to_be_focused()
        flip.press('Escape')
        expect(cell).to_be_focused()
    assert len(writes)==1
    page.locator('.chapter-grid button').first.tap()
    tap('配戴神器')
    assert writes[-1]==('chapter',dict(revision=21,equipped=1))
    expect(main).to_contain_text('進度有變動')
    expect(page.get_by_role('button',name='配戴神器')).to_be_visible()
    status=422
    tap('配戴神器')
    expect(main.get_by_role('alert')).to_be_visible()
    status=0
    tap('配戴神器')
    expect(main).to_contain_text('請檢查連線')
    tap('返回神器卡冊')
    tap('初航回信')
    expect(main.locator('textarea')).to_have_attribute('maxlength','180')
    check('letter')
    tap('回到今天')
    chapter['clears'].pop(0)
    tap('神器卡冊')
    page.locator('.chapter-grid button').first.tap()
    expect(card).to_have_count(0)
    expect(page.get_by_role('button',name='配戴神器')).to_have_count(0)
    tap('返回神器卡冊')
    expect(page.get_by_role('button',name='初航回信')).to_have_count(0)
    status=403
    page.locator('.chapter-grid button').nth(1).tap()
    tap('卸下神器')
    expect(main).to_contain_text('登入狀態已變更')
    if width==390:
        confirm_again()
        tap('略過演出')
        expect(page.locator('.reward-sequence,.battle-fx')).to_have_count(0)
        confirm_again()
        tap('翻看紀念')
        expect(page.locator('.reward-sequence,.battle-fx')).to_have_count(0)
        confirm_again()
        expect(main).to_have_attribute('data-reward','medal')
        page.emulate_media(reduced_motion='reduce')
        expect(page.locator('.reward-sequence,.battle-fx')).to_have_count(0)
        page.emulate_media(reduced_motion='no-preference')
        confirm_again()
        expect(main).to_have_attribute('data-reward','medal')
        tap('略過演出')
        expect(page.locator('.reward-sequence')).to_have_count(0)
        receipt['award']=items[0]
        confirm_again()
        expect(card).to_have_count(0)
        expect(main.locator('.voyage-medal,.battle-fx')).to_have_count(0)
        expect(main).to_contain_text('收藏資料需要確認')
        receipt['award']=items[8]
        page.route('**/relic8.webp',lambda r:r.abort())
        confirm_again()
        expect(card.locator('img')).to_have_count(0)
        tap('翻看紀念')
        expect(card).to_contain_text(titles[8])
    assert not errors,errors
    ctx.close()
    print('PASS',width,'nine cards, dates, focus, medal, replay, locked, conflicts, no extra writes')


with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,1280]),(pw.webkit,[320,430])]:
        browser=engine.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine.name=='chromium' else {}))
        try:
            for width in widths:
                verify(browser,width)
        finally:
            browser.close()
