import { expect, test } from '@playwright/test'

const liveBaseUrl = process.env.OPEN_BOX_LIVE_URL

test.describe('live Open Box authentication smoke tests', () => {
    test.skip(!liveBaseUrl, 'Set OPEN_BOX_LIVE_URL to run production smoke checks')

    test('login route renders the Clerk sign-in form and session-expired notice', async ({
        page,
    }) => {
        await page.goto(`${liveBaseUrl}/login?reason=auth`, { waitUntil: 'domcontentloaded' })
        await expect(page.getByText('Sign in to Open Box')).toBeVisible({ timeout: 20_000 })
        await expect(
            page.getByText('Your session has expired. Please sign in again.')
        ).toBeVisible()
        await expect(page.getByRole('button', { name: 'GitHub' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Google' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
        await expect(page.locator('#root')).not.toContainText('Loading…')
    })

    test('homepage sends an unauthenticated visitor to Clerk sign-in', async ({ page }) => {
        await page.goto(`${liveBaseUrl}/`, { waitUntil: 'domcontentloaded' })
        await expect(page.getByText('Sign in to Open Box')).toBeVisible({ timeout: 20_000 })
        await expect(page).toHaveURL(/\/login(?:\?reason=auth)?$/)
    })

    test('API health endpoint returns the expected service status', async ({ page }) => {
        await page.goto('https://api.open-box.space/healthz')
        await expect(page.locator('body')).toContainText('"ok":true')
        await expect(page.locator('body')).toContainText('"service":"open-box-api-worker"')
    })
})
