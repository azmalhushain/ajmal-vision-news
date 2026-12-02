DROP POLICY IF EXISTS "Anyone can view team followers" ON public.team_followers;
CREATE POLICY "Owners can view their follows"
ON public.team_followers FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.get_team_follower_count(p_team_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT count(*)::bigint
  FROM public.team_followers AS f
  WHERE f.team_id = p_team_id
    AND EXISTS (
      SELECT 1 FROM public.teams AS t
      WHERE t.id = p_team_id AND t.is_active IS TRUE
    );
$$;
REVOKE EXECUTE ON FUNCTION public.get_team_follower_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_team_follower_count(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can view points overrides" ON public.points_overrides;
CREATE OR REPLACE FUNCTION public.get_public_points_overrides(p_tournament_id uuid)
RETURNS TABLE (
  team_id uuid,
  played_offset integer,
  won_offset integer,
  lost_offset integer,
  no_result_offset integer,
  points_offset integer,
  nrr_override numeric,
  pinned_rank integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT po.team_id, po.played_offset, po.won_offset, po.lost_offset,
         po.no_result_offset, po.points_offset, po.nrr_override, po.pinned_rank
  FROM public.points_overrides AS po
  JOIN public.tournaments AS t ON t.id = po.tournament_id
  WHERE po.tournament_id = p_tournament_id
    AND t.is_active IS TRUE;
$$;
REVOKE EXECUTE ON FUNCTION public.get_public_points_overrides(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_points_overrides(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can create a session" ON public.page_sessions;
DROP POLICY IF EXISTS "Anyone can update their own session" ON public.page_sessions;
CREATE OR REPLACE FUNCTION public.record_page_session(
  p_session_id text,
  p_landing_path text,
  p_page_views integer,
  p_engaged boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_session_id IS NULL OR p_session_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'Invalid session identifier';
  END IF;
  IF p_landing_path IS NULL OR left(p_landing_path, 1) <> '/' OR length(p_landing_path) > 2048 THEN
    RAISE EXCEPTION 'Invalid landing path';
  END IF;
  IF p_page_views IS NULL OR p_page_views < 1 OR p_page_views > 100000 OR p_engaged IS NULL THEN
    RAISE EXCEPTION 'Invalid session metrics';
  END IF;

  INSERT INTO public.page_sessions (session_id, landing_path, page_views, engaged)
  VALUES (p_session_id, p_landing_path, p_page_views, p_engaged)
  ON CONFLICT (session_id) DO UPDATE
    SET page_views = GREATEST(public.page_sessions.page_views, EXCLUDED.page_views),
        engaged = public.page_sessions.engaged OR EXCLUDED.engaged,
        updated_at = now();
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_page_session(text, text, integer, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_page_session(text, text, integer, boolean) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can subscribe to push notifications" ON public.push_subscriptions;

DROP POLICY IF EXISTS "Anyone can log a share event" ON public.share_events;
CREATE POLICY "Visitors can log valid share events"
ON public.share_events FOR INSERT TO anon, authenticated
WITH CHECK (
  platform IN ('facebook', 'twitter', 'linkedin', 'whatsapp', 'telegram', 'copy', 'native', 'sheet')
  AND action IN ('share_open', 'share_click')
  AND (user_id IS NULL OR user_id = (SELECT auth.uid()))
  AND (content_id IS NULL OR length(content_id) <= 200)
  AND (share_url IS NULL OR length(share_url) <= 2048)
  AND (page_path IS NULL OR (left(page_path, 1) = '/' AND length(page_path) <= 2048))
  AND (device IS NULL OR device IN ('mobile', 'tablet', 'desktop', 'unknown'))
);

DROP POLICY IF EXISTS "Anyone can subscribe to newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Visitors can submit valid newsletter signups"
ON public.newsletter_subscribers FOR INSERT TO anon, authenticated
WITH CHECK (
  email = lower(btrim(email))
  AND length(email) <= 254
  AND email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND is_active IS TRUE
  AND unsubscribed_at IS NULL
  AND engagement_score = 0
  AND last_engagement_at IS NULL
  AND segment = 'general'
  AND (interests IS NULL OR cardinality(interests) = 0)
  AND name IS NULL
  AND preferred_language IN ('en', 'ne', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'ru')
);

DROP POLICY IF EXISTS "Anyone can submit comments" ON public.post_comments;
CREATE POLICY "Signed-in users can submit pending comments"
ON public.post_comments FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND is_approved IS FALSE
  AND is_visible IS TRUE
  AND length(btrim(author_name)) BETWEEN 1 AND 200
  AND length(btrim(content)) BETWEEN 1 AND 5000
);

DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
CREATE POLICY "Visitors can submit valid contact messages"
ON public.contact_messages FOR INSERT TO anon, authenticated
WITH CHECK (
  length(btrim(name)) BETWEEN 2 AND 200
  AND length(email) <= 254
  AND email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  AND length(btrim(message)) BETWEEN 1 AND 10000
  AND (phone IS NULL OR length(phone) <= 64)
  AND (subject IS NULL OR length(subject) <= 200)
  AND is_read IS FALSE
);