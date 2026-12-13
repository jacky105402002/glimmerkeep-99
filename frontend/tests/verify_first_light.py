"""Test the real React entry with disposable browser storage. Run from the repository root."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv("FRONTEND_BASE_URL", "http://127.0.0.1:3000").rstrip("/") + "/"
captures = os.getenv("GK99_CAPTURE")
errors = []


def check(page, label, width):
    page.locator('main.nl h1').wait_for()
    page.locator('main img').evaluate_all('imgs => Promise.all(imgs.map(i => i.decode()))')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, label)
    assert page.locator('main h1').count() == 1
    assert not page.locator('[role=alert]').count(), label
    if captures and width == 390:
        dest = Path(captures)
        dest.mkdir(parents=True, exist_ok=True)
        page.evaluate('Promise.all(document.getAnimations().map(a => a.finished))')
        page.screenshot(path=dest / (label + '.png'), full_page=True)


def click(page, label):
    page.get_by_role('button', name=label, exact=True).click()
    page.locator('main[aria-busy=false]').wait_for()


def play(browser, width):
    context = browser.new_context(viewport={'width': width, 'height': 844 if width > 320 else 640},
                                  reduced_motion='reduce' if width == 320 else 'no-preference')
    context.set_default_timeout(5000)
    context.on('weberror', lambda error: errors.append(str(error.error)))
    page = context.new_page()
    page.goto(base + '#welcome')
    page.locator('.voyage-invite').click()
    page.get_by_role('heading', name='晚鐘守衛').wait_for()
    check(page, 'home', width)
    click(page, '換個方法')
    other = context.new_page()
    other.goto(base + '#nine')
    other.get_by_text('睡前，把書放在桌上', exact=False).first.wait_for()
    click(page, '開始專注')
    click(other, '開始專注')
    expect(other.get_by_role('alert')).to_contain_text('另一個分頁')
    click(other, '讀取最新紀錄')
    expect(other.get_by_role('timer')).to_be_visible()
    other.close()
    expect(page.get_by_role('timer')).not_to_have_text('00:00')
    click(page, '暫停')
    time = page.get_by_role('timer').inner_text()
    page.reload()
    expect(page.get_by_role('timer')).to_have_text(time)
    click(page, '試玩快轉至 24:59')
    expect(page.get_by_role('timer')).to_have_text('24:59')
    check(page, 'timer', width)
    click(page, '結束並回報')
    click(page, '確認部分完成')
    expect(page.locator('main')).to_contain_text('24 → 20 HP')
    expect(page.locator('main')).to_contain_text('0 / 1')
    expect(page.locator('main')).to_contain_text('24:59')
    check(page, 'partial', width)
    click(page, '模擬下一個排程日')
    expect(page.locator('main')).to_contain_text('上次讀了 24:59')
    click(page, '接續挑戰')
    click(page, '試玩快轉至 24:59')
    click(page, '繼續計時')
    expect(page.get_by_role('timer')).to_have_text('25:00')
    click(page, '結束並回報')
    page.reload()
    expect(page.get_by_role('timer')).to_have_text('25:00')
    click(page, '確認達標')
    expect(page.locator('main')).to_contain_text('回歸反制')
    expect(page.locator('main')).to_contain_text('20 → 24 HP')
    expect(page.locator('main')).to_contain_text('1 / 1')
    fx = page.locator('.nl-art').evaluate("e=>getComputedStyle(e,'::before').animationName")
    assert fx == ('none' if width == 320 else 'nl-light'), fx
    check(page, 'clear', width)
    page.close()
    page = context.new_page()
    page.goto(base + '#nine')
    page.get_by_role('heading', name='第一層通關').wait_for()
    assert page.locator('.nl-clear').count() == 0
    click(page, '查看晨鐘碎片')
    check(page, 'relic', width)
    click(page, '聽見第一聲鐘')
    check(page, 'harbor', width)
    click(page, '重看日結')
    page.locator('summary').click()
    assert page.locator('details dd').count() == 2
    click(page, '前往港城')
    click(page, '重新試玩')
    click(page, '保留這次旅程')
    click(page, '前往港城')
    click(page, '重新試玩')
    click(page, '清除本次試玩並重來')
    click(page, '開始專注')
    click(page, '結束並回報')
    click(page, '今天保留為未確認')
    expect(page.locator('main')).to_contain_text('24 → 24 HP')
    expect(page.locator('main')).to_contain_text('沒有攻防')
    page.goto(base + '#result')
    page.fill('[name=minutes]', '24.98')
    page.locator('button[type=submit]').click()
    expect(page.locator('main[data-screen=battle] h1')).to_contain_text('24:59')
    page.goto(base + '#nine')
    expect(page.locator('main')).to_contain_text('今天先留白')
    context.close()
    print('PASS', width, 'timer / conflict / partial / return / clear / reopen / restart / unknown / legacy')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (390, 320, 430):
        play(browser, width)
    page = browser.new_page()
    page.add_init_script("Object.defineProperty(window,'indexedDB',{get(){throw Error('blocked')}})")
    page.goto(base + '#nine')
    expect(page.get_by_role('alert')).to_contain_text('無法讀寫')
    assert not page.get_by_role('button', name='開始專注').count()
    print('PASS unavailable storage')
    assert not errors, errors
    browser.close()
