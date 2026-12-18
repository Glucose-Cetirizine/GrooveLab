"""Exercise the offline single-file build at desktop and mobile sizes."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(page):
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto((ROOT / "src-tauri/www/index.html").as_uri())
    for _ in range(3):
        page.locator("#welcomeNext").click()
        page.wait_for_function("!document.documentElement.hasAttribute('data-groove-slide')")
    for key in ("stage", "lesson", "go"):
        card = page.locator(f'#tour[data-tip="{key}"]')
        spot = page.locator("#coachSpot")
        expect(card).to_be_visible()
        expect(spot).to_be_visible()
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))")
        a, b = card.bounding_box(), spot.bounding_box()
        assert a and b, key
        for axis, size in (("x", "width"), ("y", "height")):
            assert 0 <= a[axis] <= page.viewport_size[size] - a[size] + 1, (key, a)
        assert any(a[axis] + a[size] <= b[axis] or b[axis] + b[size] <= a[axis]
                   for axis, size in (("x", "width"), ("y", "height"))), (key, a, b)
        target = page.locator("#deck" if key == "go" else ".guided").bounding_box()
        assert target and all(b[axis] <= target[axis] and
                              b[axis] + b[size] >= target[axis] + target[size]
                              for axis, size in (("x", "width"), ("y", "height"))), (key, target, b)
        card.locator("#tourNext").click()
    page.locator("#leaveTour").click()
    expect(spot).to_be_hidden()
    page.context.set_offline(True)
    page.evaluate("human()")
    for index in (0, 1):
        ref = page.locator("[data-ref]").nth(index)
        ref.click()
        expect(page.locator(".videoFallback")).to_have_count(1)
        expect(page.locator("[data-ref].active")).to_have_count(1)
        expect(page.locator(f'[data-ref="{index}"].active + a.videoFallback')).to_be_visible()
    page.locator("#comeBack").click()
    expect(page.locator("#modal")).to_be_hidden()
    assert page.locator("footer, kbd").count()==0
    page.locator("#help").click()
    expect(page.locator("#modal kbd")).to_have_text(["Space","←","→","F"])
    expect(page.locator("#startup")).to_be_hidden()
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL"),
                                 args=["--disable-background-networking", "--enable-unsafe-swiftshader"])
    for width, height in [(1280, 800), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        check(page)
        page.close()
        print(f"PASS {width}x{height}: spotlight, card and offline reference switching")
    browser.close()
