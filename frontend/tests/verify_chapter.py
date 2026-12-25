"""Full local chapter on fresh accounts. No time controls exposed by the app."""
import os
import secrets
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

BASE = 'http://127.0.0.1:3099'
FOES = '晚鐘守衛 霧港商人 灰燼騎士 潮汐鷺 航圖師 造船匠 長夜守卷人 逆風信使 九燈鹿王'.split()
LOOT = '晨鐘碎片 守夜燈芯 餘燼指環 潮紋披風 定向羅盤 遠航模型 星砂漏斗 風羽筆 初航燈塔'.split()


def test_chapter(browser, device, width):
    handle = 'nine_' + secrets.token_hex(6)
    password = secrets.token_urlsafe(24)
    options = {**device, 'viewport': {'width':width, 'height':812}, 'timezone_id':'Asia/Taipei'}
    options.pop('default_browser_type', None)
    if width == 320:
        options['reduced_motion'] = 'reduce'
    ctx = browser.new_context(**options)
    page = ctx.new_page()
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.goto(BASE+'/#member')
    main = page.locator('main')

    def tap(label):
        page.evaluate("window.tapped=false;addEventListener('touchstart',()=>window.tapped=true,{once:true})")
        page.get_by_role('button',name=label,exact=True).tap()
        assert page.evaluate('window.tapped')
        expect(main).to_have_attribute('aria-busy','false')

    def check(step):
        expect(main).to_have_attribute('aria-busy','false')
        page.locator('main img').evaluate_all("els=>Promise.all(els.map(e=>e.decode()))")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), step
        assert page.locator('button:visible').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=43)'),step
        if os.environ.get('GK99_CAPTURE'):
            dest = Path(os.environ['GK99_CAPTURE'])
            dest.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=dest/f'{width}-{step}.png',full_page=True,animations='disabled',scale='css')

    def credentials(signup):
        page.fill('[name=handle]',handle)
        page.fill('[name=password]',password)
        if signup:
            page.fill('[name=again]',password)
        tap('註冊並登入' if signup else '登入')

    tap('建立測試帳號')
    credentials(True)
    page.fill('[name=goal]','完成我的第一本繪本')
    tap('建立會員旅程')
    journey = ctx.request.get(BASE+'/api/v1/me').json()['journey']['id']
    url = BASE+'/api/v1/journeys/'+journey+'/chapter'

    def patch(values,status):
        result = ctx.request.patch(url, headers={'X-Glimmerkeep':'member'},data=values)
        assert result.status == status, result.status

    patch({'revision':0,'equipped':9},403)
    patch({'revision':0,'reflection':'太早'},403)
    patch({'revision':0,'floor':9},422)
    guest = browser.new_context()
    assert guest.request.get(url).status == 401
    guest.close()
    tap('燈塔')
    expect(page.locator('.chapter-grid .locked')).to_have_count(8)
    tap('回到今天')
    # All simulated times are bound to this randomly registered local account.
    sql = subprocess.Popen(['docker','compose','exec','-T','db','psql','-X','-v','ON_ERROR_STOP=1',
        '-U','gk99','-d','gk99_local','-Atq'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    day = 0
    try:
        for i,days in enumerate([1,2,3,4,4,4,4,4,4]):
            for n in range(days):
                day += 1
                expect(page.locator('h1')).to_have_text(FOES[i])
                expect(page.locator('.first-lamp')).to_have_count(int(i==0))
                expect(page.locator('.port-dots .lit')).to_have_count(i)
                expect(page.locator('.port-city')).to_have_attribute('data-lights',str(i))
                expect(page.locator('.port-windows')).to_have_count(int(i>=3))
                expect(page.locator('.port-ship')).to_have_count(2 if i>=6 else 0)
                expect(page.locator('.port-beacon')).to_have_count(0)
                expect(main).to_contain_text(f'主卡封印 {n} / {days}')
                if n==0 and i>=2:
                    check('floor-'+str(i+1))
                tap('開始專注')
                tap('結束並回報')
                sql.stdin.write(f"""WITH moved AS (UPDATE focus_days f SET elapsed_ms=1500000,
                  local_day=local_day-{31-day} FROM journeys j JOIN players p ON p.id=j.player_id
                  WHERE p.handle='{handle}' AND f.journey_id=j.id AND f.phase='confirm' AND f.floor={i+1}
                  AND f.local_day=(now() AT TIME ZONE j.time_zone)::date RETURNING f.id)
                  SELECT count(*) FROM moved;\n""")
                sql.stdin.flush()
                assert sql.stdout.readline().strip()=='1'
                page.reload()
                tap('確認達標')
                expect(page.locator('.first-lamp')).to_have_count(0)
                if day==1:
                    expect(main).to_contain_text('第一盞燈亮了')
                    expect(main).to_contain_text('下一個任務日，前往第二層挑戰「霧港商人」')
                expect(page.locator('.port-dots .lit')).to_have_count(i+int(n+1==days))
                expect(page.locator('.port-lamp')).to_have_count(1)
                expect(page.locator('.port-beacon')).to_have_count(int(day==30))
                if width==320:
                    assert page.locator('.port-city').evaluate('el=>el.getAnimations({subtree:true}).length===0')
                expect(main).to_contain_text(f'主卡封印 {n+1} / {days}')
                expect(main).to_contain_text(f'連擊 {day}　')
                if day==29:
                    expect(main).to_contain_text('章王 1 HP')
                    expect(main.locator('.battle-shield')).to_contain_text('還差 1 個達標日')
                    expect(main.locator('.battle-stats')).to_contain_text('攻擊 14 點')
                if width==320:
                    expect(main.locator('.battle-toggle,.battle-fx')).to_have_count(0)
                if n+1==days:
                    expect(page.locator('.nl-lights .lit')).to_have_count(i+1)
                    expect(main).to_contain_text('已收藏　'+LOOT[i])
                    check('reward-'+str(i+1))
                else:
                    expect(page.locator('.nl-lights')).to_have_count(0)
                if day==3:
                    tap('神器卡冊')
                    page.locator('.chapter-grid button').nth(1).tap()
                    tap('配戴神器')
                    expect(main).to_contain_text('已配戴「守夜燈芯」')
                    patch({'revision':0,'equipped':1},409)
                    tap('回到今天')
                    expect(main).to_contain_text('配戴　守夜燈芯')
                elif day<30:
                    tap('重新讀取今日進度')
            print('PASS',width,i+1,FOES[i],LOOT[i],day,flush=True)
    finally:
        sql.stdin.close()
        sql.wait(timeout=10)
    expect(main).to_contain_text('初航勳章')
    page.reload()
    expect(main).to_contain_text('九盞燈，都亮了')
    tap('初航回信')
    expect(main).to_contain_text('30 個達標日')
    tap('保存這一刻')
    expect(main).to_contain_text('初航回信已保存')
    patch({'revision':1,'reflection':'海'*181},422)
    page.fill('textarea','第一本繪本完成了。')
    patch({'revision':1,'reflection':'另一台裝置的草稿'},200)
    tap('保存這一刻')
    expect(main).to_contain_text('另一台裝置的草稿')
    expect(page.locator('textarea')).to_have_value('第一本繪本完成了。')
    tap('改用我的草稿')
    check('letter')
    tap('登出')
    credentials(False)
    tap('燈塔')
    expect(page.locator('.chapter-grid .owned')).to_have_count(9)
    check('tower')
    tap('查看神器卡冊')
    check('album')
    page.locator('.chapter-grid button').nth(8).tap()
    expect(main).to_contain_text('第一座自己的燈塔')
    tap('配戴神器')
    tap('返回神器卡冊')
    tap('初航回信')
    expect(page.locator('textarea')).to_have_value('第一本繪本完成了。')
    chapter = ctx.request.get(url).json()
    assert len(chapter['clears'])==9 and chapter['equipped']==9 and chapter['medal']=='初航勳章'
    assert (chapter['max_hp'],chapter['attack_bonus'],chapter['successes'])==(32,5,30)
    assert not errors
    tap('回到今天')
    expect(main).to_contain_text('九盞燈，都亮了')
    tap('登出')
    ctx.close()
    print('PASS',width,'9 clears / 30 days / album / equipment / medal / letter / relogin',flush=True)


with sync_playwright() as pw:
    for engine, device, width in [(pw.chromium,'Pixel 7',320),(pw.webkit,'iPhone 15',393)]:
        opts={'executable_path':os.environ['CHROMIUM_PATH']} if engine.name=='chromium' else {}
        browser=engine.launch(**opts)
        try:
            test_chapter(browser,pw.devices[device],width)
        finally:
            browser.close()
