import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { oauthRequest } from "@/lib/oauth-request";

type OAuthResult = { data: any; error: { message: string } | null };
type OauthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string, options: { skipBrowserRedirect: boolean }) => Promise<OAuthResult>;
  denyAuthorization: (id: string, options: { skipBrowserRedirect: boolean }) => Promise<OAuthResult>;
};
const oauth = (supabase.auth as unknown as { oauth: OauthApi }).oauth;

const OAuthConsentPage: React.FC = () => {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [redirect, setRedirect] = useState<string | null>(null);
  const deciding = useRef(false);

  useEffect(() => {
    let active = true;
    setDetails(null);
    setError(null);
    setRedirect(null);
    (async () => {
      try {
        if (!authorizationId) throw new Error("This connection link is missing its request ID. Start a new connection from your AI client.");
        const { data: sess, error: sessionError } = await oauthRequest(supabase.auth.getSession());
        if (!active) return;
        if (sessionError) throw sessionError;
        if (!sess.session) {
          const next = window.location.pathname + window.location.search + window.location.hash;
          window.location.assign("/auth?next=" + encodeURIComponent(next));
          return;
        }
        const { data, error: err } = await oauthRequest(oauth.getAuthorizationDetails(authorizationId));
        if (!active) return;
        if (err) throw err;
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          setRedirect(immediate);
          window.location.assign(immediate);
          return;
        }
        if (!data?.client) throw new Error("This connection request is no longer available. Start a new connection from your AI client.");
        setDetails(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : (err as { message?: string })?.message || "Could not load the connection request. Please reload it.");
      }
    })();
    return () => { active = false; };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    if (deciding.current || redirect) return;
    deciding.current = true;
    setBusy(true);
    try {
      // Let this page perform one redirect, with a visible fallback if the browser blocks it.
      const options = { skipBrowserRedirect: true };
      const { data, error: err } = await oauthRequest(approve
        ? oauth.approveAuthorization(authorizationId, options)
        : oauth.denyAuthorization(authorizationId, options));
      if (err) throw err;
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) throw new Error("The connection service did not return a destination. Reload the request to check its status.");
      setRedirect(target);
      window.location.assign(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : (err as { message?: string })?.message || "The connection decision could not be confirmed. Reload the request to check its status.");
    } finally {
      setBusy(false);
      deciding.current = false;
    }
  }

  if (redirect) return (
    <main className="mx-auto max-w-lg p-8">
      <Card>
        <CardHeader><CardTitle>Returning to your AI client</CardTitle><CardDescription>Your connection decision has been sent.</CardDescription></CardHeader>
        <CardContent><Button asChild><a href={redirect}>Continue to your AI client</a></Button><p className="mt-4 text-sm text-muted-foreground">If nothing opens, use the button above or return to the app where you started the connection.</p></CardContent>
      </Card>
    </main>
  );

  if (error) return (
    <main className="mx-auto max-w-lg p-8">
      <Card>
        <CardHeader><CardTitle>Connection needs attention</CardTitle><CardDescription>We could not confirm this connection request.</CardDescription></CardHeader>
        <CardContent><p role="alert" className="text-sm text-muted-foreground">{error}</p><p className="mt-3 text-sm text-muted-foreground">Reload to check whether the request has already finished. If it has expired, start a new connection from your AI client.</p></CardContent>
        <CardFooter><Button onClick={() => window.location.reload()}>Reload request</Button></CardFooter>
      </Card>
    </main>
  );

  if (!details) return <main className="mx-auto max-w-lg p-8 text-sm text-muted-foreground" role="status">Loading connection request…</main>;
  const clientName = details.client?.name ?? details.client?.client_name ?? "an app";
  return (
    <main className="mx-auto max-w-lg p-8">
      <Card>
        <CardHeader>
          <CardTitle>Connect {clientName} to MaintenEase</CardTitle>
          <CardDescription>This lets {clientName} view, add, and change your MaintenEase data as you — work orders, assets, locations, maintenance logs, costs, vendors, parts, meters, checklists, photos, and documents. It can also view incoming requests and team members’ names. The connection has no delete actions.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Only approve a client you recognize and a connection you started.</CardContent>
        <CardFooter className="flex justify-end gap-3">
          <Button variant="outline" disabled={busy} onClick={() => decide(false)}>Deny</Button>
          <Button disabled={busy} onClick={() => decide(true)}>{busy ? "Sending decision…" : "Approve"}</Button>
        </CardFooter>
      </Card>
    </main>
  );
};
export default OAuthConsentPage;
