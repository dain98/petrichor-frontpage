import { test, expect } from '@playwright/test'

test('beach sounds load on demand, loop and pause with animations off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const media = []
  page.on('request', request => {
    if (request.resourceType() === 'media') media.push(request.url())
  })
  await page.goto('/')
  const sound = page.getByRole('button', { name: 'Ocean sounds' })
  const ocean = page.locator('audio')
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(media).toHaveLength(0)
  await sound.click()
  await expect.poll(() => ocean.evaluate(el => el.currentTime)).toBeGreaterThan(0)
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await ocean.evaluate(el => { el.currentTime = el.duration - 0.2 })
  await expect.poll(() => ocean.evaluate(el => el.currentTime)).toBeLessThan(2)
  await sound.click()
  await expect(ocean).toHaveJSProperty('paused', true)
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
})

test('the shared config takes precedence over old browser edits and updates on refresh', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('petrichor.apps.v1', JSON.stringify([{ name: 'Old', url: 'https://old.example.org' }]))
  })
  let list = [{ name: 'Radio', url: 'https://radio.example.org' }]
  await page.route('**/apps.json', route => route.fulfill({ json: list }))
  await page.goto('/')
  const links = page.getByRole('navigation', { name: 'Applications' }).getByRole('link')
  await expect(links).toHaveAccessibleName('Radio')
  await expect(page.getByRole('button', { name: 'Manage apps' })).toHaveCount(0)

  list = [{ name: 'Photos', description: 'Albums', url: 'https://photos.example.org/albums' }]
  await page.reload()
  await expect(links).toHaveAccessibleName('Photos Albums')
  await page.context().route('https://photos.example.org/**', route => route.fulfill({ body: 'Photos' }))
  const opened = page.waitForEvent('popup')
  await links.click()
  const photos = await opened
  await expect(photos).toHaveURL('https://photos.example.org/albums')
  await expect(page).toHaveURL('/')
  await photos.close()

  list = [{ name: 'Unsafe', url: 'javascript:alert(1)' }]
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('apps.json')
  await expect(links).toHaveCount(0)
})

test('sky keeps drifting after slow frames and stays still with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 760 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'))
  await page.goto('/')
  await expect(page.locator('#terrace canvas')).toBeAttached()
  // Sample open sky, clear of the clock, title, gulls and water.
  const sky = () => page.screenshot({ clip: { x: 135, y: 105, width: 236, height: 40 } })
  for (let i = 0; i < 8; i++) await page.clock.fastForward(400)
  const before = await sky()
  await page.clock.fastForward(1000)
  expect((await sky()).equals(before)).toBe(false)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.fastForward(400)
  const still = await sky()
  await page.clock.fastForward(1000)
  expect((await sky()).equals(still)).toBe(true)
})

test('pausing animations survives reload and play brings the scene back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 960, height: 600 })
  await page.goto('/')
  const motion = page.getByRole('button', { name: 'Animations' })
  const scene = page.locator('#terrace canvas')
  await expect(scene).toBeVisible()
  await motion.click()
  await expect(motion).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await expect(motion).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('navigation', { name: 'Applications' }).getByRole('link').first()).toBeVisible()
  await expect(scene).toHaveCount(0)
  await motion.click()
  await expect(motion).toHaveAttribute('aria-pressed', 'true')
  await expect(scene).toBeVisible()
})
