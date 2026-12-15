// What every browser spec shares: the image's CSP applied to the document (read from nginx/document-headers.conf so it
// cannot drift) and a recorder of everything the browser itself reports as wrong (CSP violations, page errors, console
// errors, failed requests).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'

const CSP = /add_header Content-Security-Policy "([^"]+)"/.exec(readFileSync(join(import.meta.dirname, '../../nginx/document-headers.conf'), 'utf8'))?.[1]
if (!CSP) throw new Error('nginx/document-headers.conf has no Content-Security-Policy')

export type Watch = { csp: string[]; errors: string[]; failed: string[] }

/** Applies the image's CSP to every document and collects what the browser reports as wrong; the specs assert it is empty. */
export async function watch(page: Page): Promise<Watch> {
  const seen: Watch = { csp: [], errors: [], failed: [] }
  await page.addInitScript(() => {
    ;(window as unknown as { __csp: string[] }).__csp = []
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}`))
  })
  page.on('pageerror', (e) => seen.errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text()))
  page.on('requestfailed', (r) => seen.failed.push(r.url()))
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback()
    const response = await route.fetch()
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': CSP! } })
  })
  return seen
}

/** What the browser refused under the CSP so far. */
export const violations = (page: Page) => page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
