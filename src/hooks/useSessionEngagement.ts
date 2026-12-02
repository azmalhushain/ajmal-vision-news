import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { trackPageView } from "@/lib/analytics";

const SESSION_KEY = "pp_session_id";

const getSessionId = () => {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
};

/**
 * Privacy-conscious first-party engagement tracking.
 * Stores only an anonymous session id, landing path, page-view count and an
 * "engaged" flag (scrolled or stayed 10s+). No personal data, no cookies.
 */
export const useSessionEngagement = () => {
  const location = useLocation();
  const started = useRef(false);
  const views = useRef(0);
  const engaged = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const sessionId = getSessionId();
    const landingPath = window.location.pathname;
    views.current = 1;

    const markEngaged = () => { engaged.current = true; };
    const scrollHandler = () => {
      if (window.scrollY > 200) markEngaged();
    };
    const timer = setTimeout(markEngaged, 10_000);
    window.addEventListener("scroll", scrollHandler, { passive: true });

    const saveSession = () => {
      void supabase.rpc("record_page_session", {
        p_session_id: sessionId,
        p_landing_path: landingPath,
        p_page_views: views.current,
        p_engaged: engaged.current,
      }).then(() => undefined);
    };
    saveSession();

    const flush = saveSession;
    window.addEventListener("beforeunload", flush);
    const interval = setInterval(flush, 30_000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("scroll", scrollHandler);
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, []);

  // Count subsequent in-app navigations as extra page views (not bounces),
  // and send a GA page_view for each route change.
  useEffect(() => {
    trackPageView(location.pathname);
    if (!started.current) return;
    views.current += 1;
    engaged.current = true;
  }, [location.pathname]);
};
