-- Direct API clients act as anon/authenticated. SECURITY DEFINER functions and service_role
-- are not affected by the column grants below, so the app's own workflows keep working.

CREATE OR REPLACE FUNCTION public.has_feature(_company_id uuid, _feature text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _tier public.subscription_tier; _status public.subscription_status;
BEGIN
  IF _company_id IS NULL THEN RETURN false; END IF;
  IF auth.uid() IS NOT NULL AND COALESCE(auth.role(), '') <> 'service_role'
     AND _company_id IS DISTINCT FROM public.get_user_company(auth.uid()) THEN
    RETURN false;
  END IF;
  SELECT tier, status INTO _tier, _status FROM public.subscriptions WHERE company_id = _company_id;
  IF _tier IS NULL THEN _tier := 'starter'; _status := 'trialing'; END IF;
  IF _status NOT IN ('trialing','active') THEN RETURN false; END IF;
  RETURN CASE _feature
    WHEN 'analytics' THEN _tier IN ('pro','business')
    WHEN 'automations' THEN _tier IN ('pro','business')
    WHEN 'api' THEN _tier = 'business'
    WHEN 'sso' THEN _tier = 'business'
    WHEN 'lubricant_tracking' THEN _tier IN ('pro','business')
    WHEN 'parts_inventory' THEN _tier IN ('pro','business')
    WHEN 'meter_based_pm' THEN _tier IN ('pro','business')
    WHEN 'bulk_pm_generation' THEN _tier IN ('pro','business')
    WHEN 'purchasing' THEN _tier IN ('pro','business')
    WHEN 'failure_downtime_codes' THEN _tier IN ('pro','business')
    WHEN 'mobile_pwa_offline' THEN _tier IN ('pro','business')
    WHEN 'predictive_maintenance' THEN _tier IN ('pro','business')
    ELSE false END;
END;
$function$;

-- ---------- Predictive maintenance ----------
DROP POLICY ars_select ON public.asset_risk_scores;
DROP POLICY ars_insert ON public.asset_risk_scores;
DROP POLICY ars_update ON public.asset_risk_scores;
DROP POLICY ars_delete ON public.asset_risk_scores;
CREATE POLICY ars_select ON public.asset_risk_scores FOR SELECT TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance')));
CREATE POLICY ars_insert ON public.asset_risk_scores FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance'))
  AND EXISTS (SELECT 1 FROM public.assets a WHERE a.id = asset_risk_scores.asset_id AND a.company_id = asset_risk_scores.company_id));
CREATE POLICY ars_update ON public.asset_risk_scores FOR UPDATE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance')))
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance'))
  AND EXISTS (SELECT 1 FROM public.assets a WHERE a.id = asset_risk_scores.asset_id AND a.company_id = asset_risk_scores.company_id));
CREATE POLICY ars_delete ON public.asset_risk_scores FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance')));

DROP POLICY arsr_select ON public.asset_risk_score_runs;
DROP POLICY arsr_insert ON public.asset_risk_score_runs;
CREATE POLICY arsr_select ON public.asset_risk_score_runs FOR SELECT TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance')));
CREATE POLICY arsr_insert ON public.asset_risk_score_runs FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND actor_id = (SELECT auth.uid())
  AND triggered_by = 'manual'
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'predictive_maintenance')));

-- ---------- Purchasing ----------
CREATE FUNCTION public.can_approve_purchases()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT public.has_role(auth.uid(), 'administrator'::public.app_role)
      OR public.has_role(auth.uid(), 'manager'::public.app_role)
      OR public.has_role(auth.uid(), 'super_admin'::public.app_role);
$$;
REVOKE EXECUTE ON FUNCTION public.can_approve_purchases() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_approve_purchases() TO authenticated, service_role;

DROP POLICY "Company purchase requests" ON public.purchase_requests;
CREATE POLICY "Members can view purchase requests" ON public.purchase_requests FOR SELECT TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing')));
CREATE POLICY "Members can create unapproved purchase requests" ON public.purchase_requests FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND requested_by = (SELECT auth.uid())
  AND status IN ('draft', 'submitted'));
CREATE POLICY "Approvers decide and requesters edit open requests" ON public.purchase_requests FOR UPDATE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND ((SELECT public.can_approve_purchases())
    OR (requested_by = (SELECT auth.uid()) AND status IN ('draft', 'submitted'))))
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND ((SELECT public.can_approve_purchases())
    OR (requested_by = (SELECT auth.uid()) AND status IN ('draft', 'submitted'))));
CREATE POLICY "Approvers or requesters can delete open requests" ON public.purchase_requests FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND ((SELECT public.can_approve_purchases())
    OR (requested_by = (SELECT auth.uid()) AND status IN ('draft', 'submitted'))));
REVOKE INSERT, UPDATE ON public.purchase_requests FROM anon, authenticated;
GRANT INSERT (company_id, title, notes, status), UPDATE (title, notes, status) ON public.purchase_requests TO authenticated;

DROP POLICY "Company purchase orders" ON public.purchase_orders;
CREATE POLICY "Members can view purchase orders" ON public.purchase_orders FOR SELECT TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing')));
CREATE POLICY "Members can create open purchase orders" ON public.purchase_orders FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND status = 'open');
CREATE POLICY "Members can edit purchase order details" ON public.purchase_orders FOR UPDATE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing')))
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing')));
CREATE POLICY "Approvers can delete purchase orders" ON public.purchase_orders FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND (SELECT public.can_approve_purchases()));
-- Status, totals and author are set by the receiving and totals functions or by defaults.
REVOKE INSERT, UPDATE ON public.purchase_orders FROM anon, authenticated;
GRANT INSERT (company_id, request_id, vendor_id, vendor_name, tax_rate_percent, status),
  UPDATE (vendor_id, vendor_name, tax_rate_percent) ON public.purchase_orders TO authenticated;

DROP POLICY "Company PO lines" ON public.purchase_order_lines;
CREATE POLICY "Members can view purchase order lines" ON public.purchase_order_lines FOR SELECT TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing')));
CREATE POLICY "Members can add lines to their company's orders" ON public.purchase_order_lines FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND EXISTS (SELECT 1 FROM public.purchase_orders po
    WHERE po.id = purchase_order_lines.purchase_order_id AND po.company_id = purchase_order_lines.company_id));
CREATE POLICY "Approvers can delete purchase order lines" ON public.purchase_order_lines FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'purchasing'))
  AND (SELECT public.can_approve_purchases()));
REVOKE INSERT, UPDATE ON public.purchase_order_lines FROM anon, authenticated;
GRANT INSERT (company_id, purchase_order_id, part_id, description, quantity, unit_cost) ON public.purchase_order_lines TO authenticated;

CREATE OR REPLACE FUNCTION public.recalculate_purchase_order_totals(_po_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _company_id uuid; _sub numeric; _tax_rate numeric; _tax numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Not authenticated';
  END IF;
  SELECT company_id, tax_rate_percent INTO _company_id, _tax_rate
  FROM public.purchase_orders
  WHERE id = _po_id AND company_id = public.get_user_company(auth.uid())
  FOR UPDATE;
  IF NOT FOUND OR NOT public.has_feature(_company_id, 'purchasing') THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Purchase order not found';
  END IF;
  SELECT COALESCE(SUM(quantity * unit_cost), 0) INTO _sub FROM public.purchase_order_lines
  WHERE purchase_order_id = _po_id AND company_id = _company_id;
  _tax := round(_sub * COALESCE(_tax_rate, 0) / 100.0, 2);
  UPDATE public.purchase_orders SET subtotal = _sub, tax_amount = _tax, total = _sub + _tax WHERE id = _po_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_purchase_order_status(_po_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _company_id uuid; _open_lines int; _partial_lines int; _received_lines int;
BEGIN
  SELECT company_id INTO _company_id FROM public.purchase_orders
  WHERE id = _po_id AND company_id = public.get_user_company(auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Purchase order not found';
  END IF;
  SELECT
    count(*) FILTER (WHERE qty_received = 0),
    count(*) FILTER (WHERE qty_received > 0 AND qty_received < quantity),
    count(*) FILTER (WHERE qty_received >= quantity)
  INTO _open_lines, _partial_lines, _received_lines
  FROM public.purchase_order_lines
  WHERE purchase_order_id = _po_id AND company_id = _company_id;

  UPDATE public.purchase_orders
  SET status = CASE
    WHEN _received_lines > 0 AND _open_lines = 0 AND _partial_lines = 0 THEN 'received'
    WHEN _partial_lines > 0 OR (_received_lines > 0 AND _open_lines > 0) THEN 'partial'
    ELSE 'open'
  END
  WHERE id = _po_id AND status <> 'cancelled';
END;
$function$;
-- Only receive_purchase_order_line calls this.
REVOKE EXECUTE ON FUNCTION public.sync_purchase_order_status(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.receive_purchase_order_line(_line_id uuid, _qty numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _line record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT public.can_approve_purchases() THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Only administrators and managers can receive purchase orders';
  END IF;
  IF _qty IS NULL OR _qty <= 0 THEN RAISE EXCEPTION 'qty must be positive'; END IF;
  SELECT l.*, po.company_id AS po_company, po.id AS po_id, po.status AS po_status
  INTO _line
  FROM public.purchase_order_lines l
  JOIN public.purchase_orders po ON po.id = l.purchase_order_id
  WHERE l.id = _line_id AND po.company_id = public.get_user_company(_uid) AND l.company_id = po.company_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Line not found'; END IF;
  IF NOT public.has_feature(_line.po_company, 'purchasing') THEN RAISE EXCEPTION 'Purchasing not enabled'; END IF;
  IF _line.po_status = 'cancelled' THEN RAISE EXCEPTION 'This purchase order was cancelled'; END IF;
  IF _line.qty_received + _qty > _line.quantity THEN RAISE EXCEPTION 'Cannot receive more than ordered'; END IF;
  UPDATE public.purchase_order_lines SET qty_received = qty_received + _qty WHERE id = _line_id;
  IF _line.part_id IS NOT NULL THEN
    PERFORM public.adjust_part_stock(_line.part_id, 'receive', _qty, 'PO receipt');
  END IF;
  PERFORM public.sync_purchase_order_status(_line.po_id);
END;
$function$;

-- ---------- Checklist records: written only by submit_checklist_atomic and set_checklist_schedule ----------
DROP POLICY "Users can create submissions" ON public.checklist_submissions;
DROP POLICY "Submitter or admin can update submissions" ON public.checklist_submissions;
REVOKE INSERT, UPDATE ON public.checklist_submissions FROM anon, authenticated;

DROP POLICY "Users can create submission items for their submissions" ON public.checklist_submission_items;
DROP POLICY "Submitter or admin can update submission items" ON public.checklist_submission_items;
REVOKE INSERT, UPDATE ON public.checklist_submission_items FROM anon, authenticated;

DROP POLICY "Creators or admins can insert schedules" ON public.checklist_schedules;
DROP POLICY "Creators or admins can update schedules" ON public.checklist_schedules;
DROP POLICY "Creators or admins can delete schedules" ON public.checklist_schedules;
REVOKE INSERT, UPDATE, DELETE ON public.checklist_schedules FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_checklist_schedule(_checklist_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _frequency text;
  _timezone text;
  _next_due_at timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Not authenticated';
  END IF;

  SELECT c.frequency, co.timezone
  INTO _frequency, _timezone
  FROM public.checklists AS c
  JOIN public.profiles AS p ON p.id = _uid AND p.company_id = c.company_id
  JOIN public.companies AS co ON co.id = c.company_id
  WHERE c.id = _checklist_id
    AND (c.created_by = _uid
      OR public.has_role(_uid, 'administrator'::public.app_role)
      OR public.has_role(_uid, 'manager'::public.app_role));

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Checklist not found, or you cannot change its schedule';
  END IF;

  _next_due_at := public.next_checklist_due(COALESCE(_frequency, 'one-time'), pg_catalog.now(), _timezone);

  -- An inspection that is already due stays due until it is submitted.
  INSERT INTO public.checklist_schedules AS s (checklist_id, next_due_at, updated_at)
  VALUES (_checklist_id, _next_due_at, pg_catalog.now())
  ON CONFLICT (checklist_id) DO UPDATE
  SET next_due_at = CASE
        WHEN EXCLUDED.next_due_at IS NOT NULL AND s.next_due_at <= pg_catalog.now() THEN s.next_due_at
        ELSE EXCLUDED.next_due_at
      END,
      updated_at = EXCLUDED.updated_at;
END;
$function$;

-- ---------- Meters ----------
DROP POLICY "Pro users can manage meters" ON public.asset_meters;
CREATE POLICY "Pro users can add meters" ON public.asset_meters FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm')));
CREATE POLICY "Pro users can rename meters" ON public.asset_meters FOR UPDATE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm')))
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm')));
CREATE POLICY "Admins and managers can delete meters" ON public.asset_meters FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm'))
  AND ((SELECT public.has_role(auth.uid(), 'administrator')) OR (SELECT public.has_role(auth.uid(), 'manager'))));
REVOKE UPDATE ON public.asset_meters FROM anon, authenticated;
GRANT UPDATE (name, unit) ON public.asset_meters TO authenticated;

-- Readings are recorded by record_asset_meter_reading, which rejects a lower value.
DROP POLICY "Pro users can insert meter readings" ON public.meter_readings;
REVOKE INSERT, UPDATE ON public.meter_readings FROM anon, authenticated;

DROP POLICY "Pro users can manage checklist meter rules" ON public.checklist_meter_rules;
CREATE POLICY "Checklist managers can add meter rules" ON public.checklist_meter_rules FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm'))
  AND checklist_id IN (SELECT c.id FROM public.checklists c
    WHERE c.company_id = (SELECT public.get_user_company(auth.uid()))
      AND (c.created_by = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'administrator')) OR (SELECT public.has_role(auth.uid(), 'manager')))));
CREATE POLICY "Checklist managers can change meter rules" ON public.checklist_meter_rules FOR UPDATE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm'))
  AND checklist_id IN (SELECT c.id FROM public.checklists c
    WHERE c.company_id = (SELECT public.get_user_company(auth.uid()))
      AND (c.created_by = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'administrator')) OR (SELECT public.has_role(auth.uid(), 'manager')))))
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm'))
  AND checklist_id IN (SELECT c.id FROM public.checklists c
    WHERE c.company_id = (SELECT public.get_user_company(auth.uid()))
      AND (c.created_by = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'administrator')) OR (SELECT public.has_role(auth.uid(), 'manager')))));
CREATE POLICY "Checklist managers can delete meter rules" ON public.checklist_meter_rules FOR DELETE TO authenticated
USING (company_id = (SELECT public.get_user_company(auth.uid()))
  AND (SELECT public.has_feature(public.get_user_company(auth.uid()), 'meter_based_pm'))
  AND checklist_id IN (SELECT c.id FROM public.checklists c
    WHERE c.company_id = (SELECT public.get_user_company(auth.uid()))
      AND (c.created_by = (SELECT auth.uid()) OR (SELECT public.has_role(auth.uid(), 'administrator')) OR (SELECT public.has_role(auth.uid(), 'manager')))));
REVOKE INSERT, UPDATE ON public.checklist_meter_rules FROM anon, authenticated;
GRANT INSERT (checklist_id, company_id, meter_id, interval_units),
  UPDATE (checklist_id, company_id, meter_id, interval_units) ON public.checklist_meter_rules TO authenticated;

-- ---------- Costs, energy readings, API keys: authorship is fixed once recorded ----------
REVOKE UPDATE ON public.maintenance_costs FROM anon, authenticated;
GRANT UPDATE (category, maintenance_type, amount, currency, description) ON public.maintenance_costs TO authenticated;
DROP POLICY "Users can create costs in their company" ON public.maintenance_costs;
CREATE POLICY "Users can create costs in their company" ON public.maintenance_costs FOR INSERT TO authenticated
WITH CHECK (company_id = (SELECT public.get_user_company(auth.uid()))
  AND created_by = (SELECT auth.uid())
  AND (asset_id IS NULL OR EXISTS (SELECT 1 FROM public.assets a
    WHERE a.id = maintenance_costs.asset_id AND a.company_id = maintenance_costs.company_id))
  AND (work_order_id IS NULL OR EXISTS (SELECT 1 FROM public.work_orders w
    WHERE w.id = maintenance_costs.work_order_id AND w.company_id = maintenance_costs.company_id)));

REVOKE UPDATE ON public.energy_readings FROM anon, authenticated;
GRANT UPDATE (meter_label, reading_date, kwh, cost, currency, notes) ON public.energy_readings TO authenticated;

REVOKE UPDATE ON public.api_keys FROM anon, authenticated;
GRANT UPDATE (revoked_at) ON public.api_keys TO authenticated;

-- ---------- Energy connection key: administrators only ----------
CREATE OR REPLACE FUNCTION public.get_or_create_energy_ingest_token()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _cid uuid := public.get_user_company(auth.uid()); _token text;
BEGIN
  IF _cid IS NULL THEN RAISE EXCEPTION 'No company context'; END IF;
  IF NOT (public.has_role(auth.uid(), 'administrator') OR public.has_role(auth.uid(), 'super_admin')) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Only administrators can manage the energy connection';
  END IF;
  INSERT INTO public.energy_ingest_tokens (company_id) VALUES (_cid) ON CONFLICT (company_id) DO NOTHING;
  SELECT token INTO _token FROM public.energy_ingest_tokens WHERE company_id = _cid;
  RETURN _token;
END;
$function$;
CREATE OR REPLACE FUNCTION public.regenerate_energy_ingest_token()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
DECLARE _cid uuid := public.get_user_company(auth.uid()); _token text := encode(gen_random_bytes(24), 'hex');
BEGIN
  IF _cid IS NULL THEN RAISE EXCEPTION 'No company context'; END IF;
  IF NOT (public.has_role(auth.uid(), 'administrator') OR public.has_role(auth.uid(), 'super_admin')) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Only administrators can manage the energy connection';
  END IF;
  INSERT INTO public.energy_ingest_tokens (company_id, token) VALUES (_cid, _token)
  ON CONFLICT (company_id) DO UPDATE SET token = EXCLUDED.token;
  RETURN _token;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.get_or_create_energy_ingest_token() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.regenerate_energy_ingest_token() FROM PUBLIC, anon;

-- ---------- Invitations ----------
CREATE OR REPLACE FUNCTION public.accept_invitation(_token text, _first_name text DEFAULT NULL::text, _last_name text DEFAULT NULL::text, _phone text DEFAULT NULL::text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _email text;
  _existing_company_id uuid;
  _inv public.organization_invitations%ROWTYPE;
  _role_enum public.app_role;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Not authenticated';
  END IF;

  SELECT u.email INTO _email FROM auth.users AS u WHERE u.id = _uid;

  SELECT oi.* INTO _inv
  FROM public.organization_invitations AS oi
  WHERE oi.token = _token
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  IF _inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer pending';
  END IF;

  IF _email IS NULL
     OR pg_catalog.lower(_inv.email) <> pg_catalog.lower(_email) THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Invitation email does not match the signed-in user';
  END IF;

  -- The sender must still be allowed to invite people to this company.
  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles AS ur
    JOIN public.profiles AS sender ON sender.id = ur.user_id
    WHERE ur.user_id = _inv.invited_by
      AND ur.company_id = _inv.organization_id
      AND sender.company_id = _inv.organization_id
      AND ur.role = 'administrator'::public.app_role
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'The person who sent this invitation can no longer invite people. Ask an administrator for a new one.';
  END IF;

  SELECT p.company_id INTO _existing_company_id
  FROM public.profiles AS p
  WHERE p.id = _uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF _existing_company_id IS NOT NULL
     AND _existing_company_id <> _inv.organization_id THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'This account already belongs to another company';
  END IF;

  BEGIN
    _role_enum := _inv.role::public.app_role;
  EXCEPTION WHEN invalid_text_representation THEN
    _role_enum := 'technician'::public.app_role;
  END;

  IF _role_enum = 'super_admin'::public.app_role THEN
    RAISE EXCEPTION USING
      ERRCODE = '42501',
      MESSAGE = 'Super administrator access cannot be granted by invitation';
  END IF;

  PERFORM pg_catalog.set_config('app.profile_privileged_update', 'accept_invitation', true);

  UPDATE public.profiles
  SET company_id = _inv.organization_id,
      role = _role_enum::text,
      first_name = COALESCE(NULLIF(pg_catalog.btrim(_first_name), ''), first_name),
      last_name = COALESCE(NULLIF(pg_catalog.btrim(_last_name), ''), last_name),
      phone_number = COALESCE(NULLIF(pg_catalog.btrim(_phone), ''), phone_number),
      updated_at = pg_catalog.now()
  WHERE id = _uid;

  PERFORM pg_catalog.set_config('app.profile_privileged_update', '', true);

  INSERT INTO public.user_roles (user_id, role, company_id, created_by)
  VALUES (_uid, _role_enum, _inv.organization_id, _inv.invited_by)
  ON CONFLICT (user_id, role, company_id) DO NOTHING;

  UPDATE public.organization_invitations
  SET status = 'accepted', accepted_at = pg_catalog.now()
  WHERE id = _inv.id;

  RETURN pg_catalog.jsonb_build_object(
    'company_id', _inv.organization_id,
    'role', _role_enum::text,
    'invitation_id', _inv.id
  );
END;
$function$;

-- ---------- Photo history is recorded by the database ----------
CREATE FUNCTION public.record_attachment_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE _row public.attachments; _action text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'DELETE' THEN
    _row := OLD; _action := 'deleted';
  ELSIF TG_OP = 'INSERT' THEN
    _row := NEW; _action := 'uploaded';
  ELSIF NEW.sort_order IS DISTINCT FROM OLD.sort_order THEN
    _row := NEW; _action := 'reordered';
  ELSIF NEW IS DISTINCT FROM OLD THEN
    _row := NEW; _action := 'updated';
  ELSE
    RETURN NULL;
  END IF;
  INSERT INTO public.attachment_audit_log
    (company_id, entity_type, entity_id, attachment_id, action, actor_id, details)
  VALUES (_row.company_id, _row.entity_type, _row.entity_id, _row.id, _action, auth.uid(),
    pg_catalog.jsonb_build_object('file_name', _row.file_name, 'size_bytes', _row.size_bytes,
      'sort_order', _row.sort_order, 'caption', _row.caption, 'description', _row.description));
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_attachment_history() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER record_attachment_history AFTER INSERT OR UPDATE OR DELETE ON public.attachments
FOR EACH ROW EXECUTE FUNCTION public.record_attachment_history();

-- Older app versions still call this, so it stays callable but records nothing.
CREATE OR REPLACE FUNCTION public.log_attachment_event(_entity_type text, _entity_id uuid, _action text, _attachment_id uuid DEFAULT NULL::uuid, _details jsonb DEFAULT '{}'::jsonb)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $$ SELECT $$;
REVOKE EXECUTE ON FUNCTION public.log_attachment_event(text, uuid, text, uuid, jsonb) FROM PUBLIC, anon;
COMMENT ON FUNCTION public.log_attachment_event(text, uuid, text, uuid, jsonb) IS
  'DEPRECATED: replaced by the record_attachment_history trigger; does nothing.';

-- ---------- Photos go away with their record ----------
CREATE FUNCTION public.delete_attachments_of_record()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
BEGIN
  DELETE FROM public.attachments WHERE entity_type = TG_ARGV[0] AND entity_id = OLD.id;
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_attachments_of_record() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER delete_asset_attachments AFTER DELETE ON public.assets
FOR EACH ROW EXECUTE FUNCTION public.delete_attachments_of_record('asset');
CREATE TRIGGER delete_location_attachments AFTER DELETE ON public.locations
FOR EACH ROW EXECUTE FUNCTION public.delete_attachments_of_record('location');
CREATE TRIGGER delete_work_order_attachments AFTER DELETE ON public.work_orders
FOR EACH ROW EXECUTE FUNCTION public.delete_attachments_of_record('work_order');

-- Gallery photos live in <company>/<record type>/<record id>/, main photos in <company>/assets|locations/.
-- Administrators keep access so the app can erase the files of a deleted record.
DROP POLICY "asset-images: company folder select" ON storage.objects;
DROP POLICY "asset-images: company members can read" ON storage.objects;
CREATE POLICY "asset-images: company members can read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'asset-images'
  AND (storage.foldername(objects.name))[1] = (SELECT public.get_user_company(auth.uid()))::text
  AND ((SELECT public.has_role(auth.uid(), 'administrator'))
    OR CASE (storage.foldername(objects.name))[2]
      WHEN 'asset' THEN EXISTS (SELECT 1 FROM public.assets a WHERE a.id::text = (storage.foldername(objects.name))[3])
      WHEN 'location' THEN EXISTS (SELECT 1 FROM public.locations l WHERE l.id::text = (storage.foldername(objects.name))[3])
      WHEN 'work_order' THEN EXISTS (SELECT 1 FROM public.work_orders w WHERE w.id::text = (storage.foldername(objects.name))[3])
      WHEN 'assets' THEN objects.owner_id = (SELECT auth.uid())::text
        OR EXISTS (SELECT 1 FROM public.assets a WHERE right(a.image_url, length(objects.name)) = objects.name)
      WHEN 'locations' THEN objects.owner_id = (SELECT auth.uid())::text
        OR EXISTS (SELECT 1 FROM public.locations l WHERE right(l.image_url, length(objects.name)) = objects.name)
      ELSE true
    END));

-- ---------- Onboarding files: uploader, administrators and managers ----------
DROP POLICY "Onboarding docs: company members can delete" ON storage.objects;
CREATE POLICY "Onboarding docs: uploader or managers can delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'onboarding-docs'
  AND (storage.foldername(name))[1] = (SELECT public.get_user_company(auth.uid()))::text
  AND (owner_id = (SELECT auth.uid())::text
    OR (SELECT public.has_role(auth.uid(), 'administrator'))
    OR (SELECT public.has_role(auth.uid(), 'manager'))
    OR (SELECT public.is_super_admin(auth.uid()))));
DROP POLICY "Onboarding docs: company members can update" ON storage.objects;
CREATE POLICY "Onboarding docs: uploader or managers can update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'onboarding-docs'
  AND (storage.foldername(name))[1] = (SELECT public.get_user_company(auth.uid()))::text
  AND (owner_id = (SELECT auth.uid())::text
    OR (SELECT public.has_role(auth.uid(), 'administrator'))
    OR (SELECT public.has_role(auth.uid(), 'manager'))
    OR (SELECT public.is_super_admin(auth.uid()))))
WITH CHECK (bucket_id = 'onboarding-docs'
  AND (storage.foldername(name))[1] = (SELECT public.get_user_company(auth.uid()))::text);

-- ---------- Blog ----------
DROP POLICY "Blog posts are publicly readable" ON public.blog_posts;
CREATE POLICY "Published blog posts are publicly readable" ON public.blog_posts FOR SELECT TO anon, authenticated
USING (published_at IS NULL OR published_at <= now());