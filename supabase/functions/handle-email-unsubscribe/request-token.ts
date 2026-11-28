/** Parse unsubscribe token from query string, JSON body, or RFC 8058 form POST. */
export async function extractUnsubscribeToken(
  req: Request,
  url: URL,
): Promise<string | null> {
  let token: string | null = url.searchParams.get('token')

  if (req.method !== 'POST') {
    return token
  }

  const contentType = req.headers.get('content-type') ?? ''
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const formText = await req.text()
    const params = new URLSearchParams(formText)
    // RFC 8058 one-click: token stays on the query string; otherwise read form body.
    if (!params.get('List-Unsubscribe')) {
      const formToken = params.get('token')
      if (formToken) token = formToken
    }
    return token
  }

  try {
    const body = await req.json()
    if (body?.token && typeof body.token === 'string') {
      token = body.token
    }
  } catch {
    // Query-only token is valid for POST (one-click and UnsubscribePage).
  }

  return token
}