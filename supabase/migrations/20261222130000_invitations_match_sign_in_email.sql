-- Match invitees by the email they sign in with, the same address accept_invitation() checks.

DROP POLICY IF EXISTS "Invitations: admins or invitee can view" ON public.organization_invitations;

CREATE POLICY "Invitations: admins or invitee can view"
ON public.organization_invitations
FOR SELECT
TO authenticated
USING (
  (
    organization_id = public.get_user_company(auth.uid())
    AND public.has_role(auth.uid(), 'administrator'::public.app_role)
  )
  OR lower(email) = lower(auth.jwt() ->> 'email')
);

-- Invitees accept through accept_invitation(), so only administrators need to update rows directly.
DROP POLICY IF EXISTS "Invitations: admins or invitee can update" ON public.organization_invitations;
DROP POLICY IF EXISTS "Invitations: admins can update" ON public.organization_invitations;

CREATE POLICY "Invitations: admins can update"
ON public.organization_invitations
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_company(auth.uid())
  AND public.has_role(auth.uid(), 'administrator'::public.app_role)
)
WITH CHECK (
  organization_id = public.get_user_company(auth.uid())
  AND public.has_role(auth.uid(), 'administrator'::public.app_role)
);
