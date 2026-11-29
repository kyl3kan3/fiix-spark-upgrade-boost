import { assertEquals } from 'jsr:@std/assert@1'
import { extractUnsubscribeToken } from './request-token.ts'

Deno.test('extractUnsubscribeToken uses query token for RFC 8058 one-click POST', async () => {
  const url = new URL('https://example.supabase.co/functions/v1/handle-email-unsubscribe?token=abc')
  const req = new Request(url.toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'List-Unsubscribe=One-Click',
  })
  assertEquals(await extractUnsubscribeToken(req, url), 'abc')
})

Deno.test('extractUnsubscribeToken reads form token when List-Unsubscribe is present', async () => {
  const url = new URL('https://example.supabase.co/functions/v1/handle-email-unsubscribe')
  const req = new Request(url.toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'List-Unsubscribe=One-Click&token=form-body-token',
  })
  assertEquals(await extractUnsubscribeToken(req, url), 'form-body-token')
})

Deno.test('extractUnsubscribeToken reads JSON token for UnsubscribePage', async () => {
  const url = new URL('https://example.supabase.co/functions/v1/handle-email-unsubscribe')
  const req = new Request(url.toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: 'page-token' }),
  })
  assertEquals(await extractUnsubscribeToken(req, url), 'page-token')
})