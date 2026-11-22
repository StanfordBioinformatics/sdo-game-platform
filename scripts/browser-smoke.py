#!/usr/bin/env python3
"""Original UI smoke test. Uses synthetic answers, never a production account.
Does not claim a full 11-lesson visual walkthrough or accessibility certification.
"""
from __future__ import annotations
import json, os, re, shutil, subprocess, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / 'reports' / 'native-browser'
REPORTS.mkdir(parents=True, exist_ok=True)
node = shutil.which('node')
if not node:
    raise SystemExit('Node.js is not available on PATH.')
env = dict(os.environ, PORT='0', SDO_HOST='127.0.0.1', SDO_ALLOW_REMOTE='0')
process = subprocess.Popen([node, 'server.mjs'], cwd=ROOT, env=env,
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
checks: list[str] = []
errors: list[str] = []
external: list[str] = []
failed: list[str] = []
result: dict = {'status': 'failed', 'checks': checks}
try:
    import selectors
    selector = selectors.DefaultSelector()
    selector.register(process.stdout, selectors.EVENT_READ)
    deadline = time.monotonic() + 15
    origin = None
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError('Local server exited before listening.')
        if not selector.select(timeout=0.3):
            continue
        line = process.stdout.readline()
        m = re.search(r'http://127\.0\.0\.1:\d+', line)
        if m:
            origin = m.group(0)
            break
    selector.close()
    if not origin:
        raise RuntimeError('Local server did not announce a URL.')
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: external.append(r.url)
                if r.url.startswith(('http:', 'https:')) and not r.url.startswith(origin + '/') else None)
        page.on('response', lambda r: failed.append(f'{r.status} {urlsplit(r.url).path}')
                if r.status >= 400 and r.url.startswith(origin + '/') else None)
        page.goto(origin, wait_until='networkidle')
        page.wait_for_selector('.frontierHeroCard', timeout=20000)
        assert page.locator('.frontierHeroCard').count() == 2
        assert page.locator('.frontierStoryCard').count() == 1
        assert page.locator('#authScreen').count() == 0
        checks.append('Original selector, two heroes, one story, no login screen')
        page.wait_for_function("document.getElementById('select').classList.contains('menuIntroDone')", timeout=20000)
        page.screenshot(path=str(REPORTS / 'selector.png'), full_page=True)
        page.locator('#start').click()
        page.wait_for_selector('#omicsSurveyOverlay.isOpen', timeout=10000)
        questions = page.evaluate("window.OMICS_SURVEYS['statistics-visualization'].pre.sections.flatMap(s=>s.questions)")
        assert len(questions) == 12
        for q in questions:
            selector = f'[name="{q["id"]}"]'
            if q['type'] == 'likert':
                page.locator(selector + '[value="1"]').locator('..').click()
            elif q['type'] == 'select':
                page.locator(selector).select_option(q['options'][0]['value'])
            elif q['type'] == 'radio':
                page.locator(selector).first.check()
            elif q.get('required'):
                page.locator(selector).fill('Synthetic local test')
        page.locator('#omicsSurveyOverlay .surveySubmitBtn').click()
        page.wait_for_selector('#omicsSurveyOverlay .surveyContinueBtn', timeout=10000)
        assert page.evaluate("SDO_LOCAL.response('pre').fields.confidence_mean_median_mode") == 1
        checks.append('Original pre-survey saved with full lowest-rating answers')
        page.locator('#omicsSurveyOverlay .surveyContinueBtn').click()
        page.wait_for_selector('#game', state='visible', timeout=60000)
        skip = page.locator('button[onclick="window.skipStoryIntroSequence()"]')
        try:
            skip.wait_for(state='visible', timeout=15000)
            skip.click()
        except Exception:
            # Source may legitimately have no opening cinematic after resume.
            if page.locator('#modal').is_visible():
                raise
        page.wait_for_timeout(1000)
        assert page.locator('#canvas').is_visible()
        page.screenshot(path=str(REPORTS / 'world.png'), full_page=True)
        checks.append('Original walking canvas and opening scene rendered')
        blocked = page.evaluate("""() => {try { const qs=OMICS_SURVEYS['statistics-visualization'].post.sections.flatMap(s=>s.questions);const a=Object.fromEntries(qs.map(q=>[q.id,q.type==='likert'?1:'']));SDO_LOCAL.saveSurvey('post',a);return false;}catch{return true;} }""")
        assert blocked
        checks.append('Premature post-survey is rejected')
        page.keyboard.down('ArrowRight'); page.wait_for_timeout(300); page.keyboard.up('ArrowRight')
        page.wait_for_timeout(5500)
        assert page.evaluate('SDO_LOCAL.readProgress() !== null')
        page.reload(wait_until='networkidle')
        assert page.evaluate("SDO_LOCAL.response('pre') !== null")
        checks.append('Pre-survey and local progress survive a same-origin reload')
        page.locator('.sdo-local-tools summary').click()
        with page.expect_download() as dl:
            page.locator('#sdo-export').click()
        export = REPORTS / 'synthetic-export.json'
        dl.value.save_as(export)
        data = json.loads(export.read_text())
        assert data['surveys']['pre']['fields']['confidence_mean_median_mode'] == 1
        assert not any(k in data for k in ['email', 'token', 'sessionId', 'device'])
        checks.append('Own local answer export works without account credentials')
        page.once('dialog', lambda d: d.accept())
        page.locator('#sdo-reset').click()
        page.wait_for_load_state('networkidle')
        assert page.evaluate("SDO_LOCAL.response('pre') === null")
        checks.append('Local reset clears this game session')
        # Audio decode/readiness, not a claim that a human heard the music.
        audio = page.locator('#bgMusic')
        assert audio.count() == 1
        page.wait_for_function("document.getElementById('bgMusic').readyState >= 1", timeout=20000)
        checks.append('Original local background audio metadata loads')
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(700)
        page.screenshot(path=str(REPORTS / 'mobile-menu.png'), full_page=True)
        checks.append('Mobile selector screenshot captured for manual layout review')
        assert not errors, '\n'.join(errors)
        assert not external, '\n'.join(external)
        assert not failed, '\n'.join(failed)
        checks.append('No page JavaScript errors, external application requests or failed static resources observed')
        result = {'status': 'passed', 'checks': checks, 'browser': browser.version,
            'scope': 'Chromium smoke test only. Full 11-lesson manual playthrough, sound listening, other browsers and accessibility remain owner checks.'}
        context.close(); browser.close()
except Exception as exc:
    result.update(error=str(exc), page_errors=errors, external_requests=external, failed_resources=failed)
    raise
finally:
    process.terminate()
    try: process.wait(timeout=5)
    except subprocess.TimeoutExpired: process.kill(); process.wait()
    (REPORTS / 'result.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))
