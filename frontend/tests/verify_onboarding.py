"""Check first-time member actions on the disposable Compose stack only."""
import os
import secrets
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

base = os.environ['FRONTEND_BASE_URL']
url = urlsplit(base)
if (url.scheme != 'http' or url.hostname != '127.0.0.1' or url.port in (None, 3099)
        or not os.environ.get('COMPOSE_PROJECT_NAME', '').startswith('gk99-test-')):
    raise RuntimeError('Run with scripts/verify-local.py')
expect.set_options(timeout=9000)


def exercise(browser, width, height):
    engine = browser.browser_type.name
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  has_touch=width < 800, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(9000)
    errors, creates, events = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    main = page.locator('main')

    def record(req):
        if req.method == 'POST' and req.url.endswith('/journeys'):
            creates.append(req.post_data_json['request_id'])
        if req.method == 'POST' and req.url.endswith('/events'):
            events.append(req.post_data_json['action'])

    page.on('request', record)

    def check(label, selector):
        target = page.locator(selector)
        expect(target).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), label
        assert target.locator('button:visible, a:visible, summary:visible').evaluate_all(
            'els=>els.every(e=>e.getBoundingClientRect().height>=44)'), label
        if os.getenv('GK99_CAPTURE'):
            dest = Path(os.environ['GK99_CAPTURE'])
            dest.mkdir(parents=True, exist_ok=True)
            target.screenshot(path=dest/f'{engine}-{width}-{label}.png', animations='disabled')

    def click(label):
        b = page.get_by_role('button', name=label, exact=True)
        b.tap() if width < 800 else b.click()
        expect(main).to_have_attribute('aria-busy', 'false')

    def credentials(handle, password, register):
        if register:
            click('建立測試帳號')
            page.fill('[name=again]', password)
        page.fill('[name=handle]', handle)
        page.fill('[name=password]', password)
        click('註冊並登入' if register else '登入')

    page.goto(base+'/#welcome')
    page.locator('.welcome-hero img').evaluate('img=>img.decode()')
    hero = page.locator('.welcome-hero img')
    assert hero.evaluate("img=>img.naturalWidth>0 && getComputedStyle(img).content==='normal'")
    assert hero.bounding_box()['height'] >= 280
    check('welcome', '.landfall')
    expect(main).to_contain_text('進度不會轉入會員')
    expect(page.locator('a[href="#goal"]')).to_be_hidden()
    other = page.locator('.other-voyages summary')
    other.press('Enter')
    expect(page.locator('a[href="#goal"]')).to_be_visible()
    expect(page.locator('a[href="#today"]')).to_be_visible()
    other.press('Space')
    page.locator('.voyage-invite').click()
    expect(page.get_by_role('heading', name='晚鐘守衛')).to_be_visible()
    click('換個方法')
    page.goto(base+'/#welcome')
    page.get_by_role('link', name='會員旅程 · 登入或註冊').click()
    handle, password = 'new_'+secrets.token_hex(5), secrets.token_urlsafe(22)
    credentials(handle, password, True)
    goal = page.locator('input[name=goal]')
    expect(goal).to_be_visible()
    if width == 390:
        click('登出')
        credentials(handle, password, False)
    check('goal', '.first-goal')
    goal.fill('   ')
    click('建立會員旅程')
    expect(page.get_by_role('alert')).to_contain_text('小目標')
    goal.fill('學'*81)
    expect(goal).to_have_value('學'*80)
    expect(page.locator('.goal-examples button:disabled')).to_have_count(2)
    goal.fill('')
    example = '寫出第一個 Python 小工具'
    page.get_by_role('button', name=example).press('Enter')
    expect(goal).to_be_focused()
    expect(goal).to_have_value(example)
    expect(page.get_by_role('alert')).to_have_count(0)
    goal.fill('每天寫一段 Python')
    expect(page.locator('.goal-examples button:disabled')).to_have_count(2)
    assert not creates and not events

    # Simulate losing the first response after the real server has committed it.
    if width == 390:
        def drop_response(route):
            response = route.fetch()
            assert response.ok
            route.abort()
        page.route('**/api/v1/journeys', drop_response, times=1)
        page.locator('.first-goal [type=submit]').evaluate('b=>{b.click();b.click()}')
        expect(page.get_by_role('alert')).to_contain_text('無法確認')
        expect(goal).to_have_value('每天寫一段 Python')
        assert len(creates) == 1
        expect(page.locator('.port')).to_have_count(0)
    click('建立會員旅程')
    expect(main).to_contain_text('每天寫一段 Python')
    expect(page.locator('.first-lamp')).to_contain_text('點亮第一盞燈')
    assert len(creates) == (2 if width == 390 else 1) and len(set(creates)) == 1
    expect(page.locator('.port-dots .lit')).to_have_count(0)
    expect(page.locator('.first-method button[aria-pressed=true]')).to_have_count(0)
    if width == 390:
        expect(page.locator('.sail')).to_be_in_viewport(ratio=1)
    check('ready', '.port')
    if width != 390:
        guide = page.locator('.first-lamp summary')
        guide.press('Enter')
        expect(page.locator('.first-lamp details p').last).to_be_visible()
        guide.press('Enter')
        click('打開教材，先試一題')
    assert not events
    click('開始專注')
    expect(page.locator('.first-lamp')).to_have_count(0)
    expect(main).to_contain_text('時間到了')
    click('暫停')
    expect(main).to_contain_text('已保留專注時間')
    click('結束並回報')
    expect(main).to_contain_text('這個任務日就結束了')
    check('confirm', '.port')
    click('返回繼續挑戰')
    expect(page.get_by_role('button', name='繼續計時')).to_be_visible()
    assert events == ['start', 'pause', 'finish', 'back']
    click('登出')
    if width == 390:
        credentials('next_'+secrets.token_hex(5), secrets.token_urlsafe(22), True)
        expect(goal).to_have_value('')
        expect(main).not_to_contain_text('每天寫一段 Python')
        click('登出')
    credentials(handle, password, False)
    expect(page.get_by_role('button', name='繼續計時')).to_be_visible()
    expect(page.locator('.first-lamp')).to_have_count(0)
    page.goto(base+'/#nine')
    expect(main).to_contain_text('睡前，把書放在桌上')
    assert not errors, errors
    context.close()
    print('PASS', engine, width, 'welcome, trial, goal, first lamp, focus, back, relogin')


with sync_playwright() as pw:
    for engine, sizes in [(pw.chromium, [(390, 844), (1280, 900)]),
                          (pw.webkit, [(320, 640), (430, 932)])]:
        browser = engine.launch(**({'executable_path': os.environ['CHROMIUM_PATH']}
                                    if engine == pw.chromium else {}))
        try:
            for size in sizes:
                exercise(browser, *size)
        finally:
            browser.close()
