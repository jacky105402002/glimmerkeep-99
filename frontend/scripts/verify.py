"""Browser acceptance checks for the mobile frontend. Run from the repository root."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


base = os.getenv("FRONTEND_BASE_URL", "http://127.0.0.1:3000/").rstrip("/") + "/"
catalog = json.loads(Path("design/uiux/catalog.json").read_text())
errors = []


def open_screen(page, route, state="default"):
    fragment = route if state == "default" else f"{route}?state={state}"
    page.goto(base + "#" + fragment)
    page.locator(f'main[data-screen="{route}"][data-state="{state}"]').wait_for()


def check_layout(page):
    assert page.locator("main h1").count() == 1
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"), args=["--no-sandbox"]
    )
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

    page.goto(base)
    page.locator(".welcome-hero img").evaluate("img => img.decode()")
    assert page.locator(".welcome-hero img").evaluate("img => img.naturalWidth > 0")
    other = page.locator(".other-voyages summary")
    other.focus()
    other.press("Enter")
    page.get_by_role("link", name="建立我的旅程").click()
    page.locator("[name=goal]").fill("完成第一件作品")
    page.locator("[name=reviewDate]").fill("2026-12-31")
    page.locator("form button[type=submit]").click()
    page.wait_for_url("**/#baseline")
    page.go_back()
    assert page.locator("[name=goal]").input_value() == "完成第一件作品"

    open_screen(page, "timer")
    page.get_by_role("button", name="繼續計時").click()
    expect(page.get_by_role('timer')).not_to_have_text('18:00')
    page.get_by_role("button", name="暫停", exact=True).click()
    page.get_by_role("link", name="結束並回報").click()
    page.locator("[name=minutes]").fill("-1")
    page.locator("form button[type=submit]").click()
    assert page.get_by_role("alert").is_visible()
    page.locator("[name=minutes]").fill("25")
    page.locator("form button[type=submit]").click()
    page.wait_for_url("**/#battle")
    page.reload()
    open_screen(page, "log")
    assert "學習回報" in page.locator("main").inner_text()

    for width in (320, 390, 430):
        page.set_viewport_size({"width": width, "height": 844})
        for screen in catalog["screens"]:
            open_screen(page, screen["id"])
            check_layout(page)

    exception_count = 0
    for route, cases in catalog["specialStates"].items():
        for state, _ in cases:
            open_screen(page, route, state)
            check_layout(page)
            exception_count += 1

    for state, _ in catalog["commonStates"]:
        open_screen(page, "result", state)
        if state == "submitting":
            assert page.locator("main [inert]").count() == 1
        if state == "offline":
            assert page.locator(".offline-banner").is_visible()

    open_screen(page, "quota", "breached")
    page.get_by_role("button", name="記一杯", exact=True).click()
    assert not errors, errors
    assert page.evaluate("document.documentElement.dataset.react").startswith("19.")
    print(json.dumps({
        "react": page.evaluate("document.documentElement.dataset.react"),
        "routes": len(catalog["screens"]),
        "widths": [320, 390, 430],
        "exceptions": exception_count,
        "commonStatesOnReport": len(catalog["commonStates"]),
        "journeyHistoryTimerValidationReportPersistence": "passed",
        "browserErrors": errors,
    }, ensure_ascii=False, indent=2))
    browser.close()
