import { createClient } from 'npm:@supabase/supabase-js@2'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { corsHeadersForRequest } from '../_shared/cors.ts'
import { extractUnsubscribeToken } from './request-token.ts'

function jsonResponse(req: Request, data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeadersForRequest(req), 'Content-Type': 'application/json' },
  })
}

type UnsubscribeOutcome =
  | { kind: 'success' }
  | { kind: 'already' }
  | { kind: 'error'; status: number; message: string }

/**
 * Mark unsubscribe complete: upsert suppression first (safe to retry), then burn the token.
 * No DB migration/RPC — callers may retry POST until both steps succeed.
 */
async function completeUnsubscribe(
  supabase: SupabaseClient,
  token: string,
  email: string,
): Promise<UnsubscribeOutcome> {
  const normalized = email.toLowerCase()

  const { error: suppressError } = await supabase
    .from('suppressed_emails')
    .upsert({ email: normalized, reason: 'unsubscribe' }, { onConflict: 'email' })

  if (suppressError) {
    console.error('Failed to upsert suppressed_emails', {
      code: suppressError.code,
      message: suppressError.message,
    })
    return { kind: 'error', status: 500, message: 'Failed to process unsubscribe' }
  }

  const { data: updated, error: updateError } = await supabase
    .from('email_unsubscribe_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('token', token)
    .is('used_at', null)
    .select('id')
    .maybeSingle()

  if (updateError) {
    console.error('Failed to mark unsubscribe token used', {
      code: updateError.code,
      message: updateError.message,
    })
    return { kind: 'error', status: 500, message: 'Failed to process unsubscribe' }
  }

  if (updated) {
    console.log('Email unsubscribed')
    return { kind: 'success' }
  }

  const { data: suppressedRow, error: suppressedLookupError } = await supabase
    .from('suppressed_emails')
    .select('id')
    .eq('email', normalized)
    .maybeSingle()

  if (suppressedLookupError) {
    console.error('Failed to verify suppression after token update race', {
      code: suppressedLookupError.code,
      message: suppressedLookupError.message,
    })
    return { kind: 'error', status: 500, message: 'Failed to process unsubscribe' }
  }

  if (suppressedRow) {
    return { kind: 'already' }
  }

  return { kind: 'error', status: 500, message: 'Failed to process unsubscribe' }
}

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersForRequest(req)
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseServiceKey) {
    return jsonResponse(req, { error: 'Server configuration error' }, 500)
  }

  const url = new URL(req.url)
  const token = await extractUnsubscribeToken(req, url)

  if (!token) {
    return jsonResponse(req, { error: 'Token is required' }, 400)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  })

  const { data: tokenRecord, error: lookupError } = await supabase
    .from('email_unsubscribe_tokens')
    .select('email, used_at')
    .eq('token', token)
    .maybeSingle()

  if (lookupError) {
    console.error('Failed to look up unsubscribe token', {
      code: lookupError.code,
      message: lookupError.message,
    })
    return jsonResponse(req, { error: 'Failed to validate token' }, 500)
  }

  if (!tokenRecord) {
    return jsonResponse(req, { error: 'Invalid or expired token' }, 404)
  }

  if (tokenRecord.used_at) {
    if (req.method === 'GET') {
      return jsonResponse(req, { valid: false, reason: 'already_unsubscribed' })
    }
    return jsonResponse(req, { success: false, reason: 'already_unsubscribed' })
  }

  if (req.method === 'GET') {
    return jsonResponse(req, { valid: true })
  }

  const outcome = await completeUnsubscribe(supabase, token, tokenRecord.email)
  if (outcome.kind === 'error') {
    return jsonResponse(req, { error: outcome.message }, outcome.status)
  }
  if (outcome.kind === 'already') {
    return jsonResponse(req, { success: false, reason: 'already_unsubscribed' })
  }

  return jsonResponse(req, { success: true })
})