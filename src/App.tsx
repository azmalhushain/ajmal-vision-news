import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AnimatePresence } from "framer-motion";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { Navigation } from "@/components/Navigation";
import { PageLoader } from "@/components/PageLoader";

import Home from "./pages/Home";
import About from "./pages/About";
import Vision from "./pages/Vision";
import News from "./pages/News";
import Podcasts from "./pages/Podcasts";
import Gallery from "./pages/Gallery";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import FAQ from "./pages/FAQ";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import AdminLayout from "./components/admin/AdminLayout";
import Overview from "./pages/admin/Overview";
import Posts from "./pages/admin/Posts";
import Users from "./pages/admin/Users";
import Analytics from "./pages/admin/Analytics";
import Settings from "./pages/admin/Settings";
import HeroEditor from "./pages/admin/HeroEditor";
import VisionEditor from "./pages/admin/VisionEditor";
import DevelopmentAreasEditor from "./pages/admin/DevelopmentAreasEditor";
import AboutEditor from "./pages/admin/AboutEditor";
import GalleryEditor from "./pages/admin/GalleryEditor";
import ContactEditor from "./pages/admin/ContactEditor";
import FooterEditor from "./pages/admin/FooterEditor";
import PodcastEditor from "./pages/admin/PodcastEditor";
import CommentsManager from "./pages/admin/CommentsManager";
import PostStatsEditor from "./pages/admin/PostStatsEditor";
import NewsletterSubscribers from "./pages/admin/NewsletterSubscribers";
import ContactMessages from "./pages/admin/ContactMessages";
import EmailTemplates from "./pages/admin/EmailTemplates";
import EmailMarketing from "./pages/admin/EmailMarketing";
import EmailTemplateBuilder from "./pages/admin/EmailTemplateBuilderPage";
import EngagementDashboard from "./pages/admin/EngagementDashboard";
import ABTestingDashboard from "./pages/admin/ABTestingDashboard";
import UserProfile from "./pages/UserProfile";
import SubscriberPreferences from "./pages/SubscriberPreferences";
import SportsManager from "./pages/admin/SportsManager";
import SEODashboard from "./pages/admin/SEODashboard";
import ContentCalendar from "./pages/admin/ContentCalendar";
import PushNotifications from "./pages/admin/PushNotifications";
import Legal from "./pages/Legal";
import { NotificationPrompt } from "./components/NotificationPrompt";
import Sports from "./pages/Sports";
import MatchCenter from "./pages/sports/MatchCenter";
import PlayerProfile from "./pages/sports/PlayerProfile";
import TeamPage from "./pages/sports/TeamPage";
import { LiveScoreTicker } from "./components/sports/LiveScoreTicker";
import { useSiteFeature } from "@/hooks/useSiteFeature";
import { useSessionEngagement } from "@/hooks/useSessionEngagement";
import { PWAInstallProvider } from "@/components/PWAInstall";

const queryClient = new QueryClient();

const AnimatedRoutes = () => {
  const location = useLocation();
  const { enabled: sportsEnabled } = useSiteFeature("sports", true);
  useSessionEngagement();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public routes */}
        <Route path="/" element={<><Navigation /><Home /></>} />
        <Route path="/about" element={<><Navigation /><About /></>} />
        <Route path="/vision" element={<><Navigation /><Vision /></>} />
        <Route path="/news" element={<><Navigation /><News /></>} />
        <Route path="/podcasts" element={<><Navigation /><Podcasts /></>} />
        <Route path="/gallery" element={<><Navigation /><Gallery /></>} />
        <Route path="/contact" element={<><Navigation /><Contact /></>} />
        <Route path="/faq" element={<><Navigation /><FAQ /></>} />
        <Route path="/faq" element={<><Navigation /><FAQ /></>} />
        {sportsEnabled && <Route path="/sports" element={<><Navigation /><Sports /></>} />}
        {sportsEnabled && <Route path="/sports/match/:id" element={<><Navigation /><MatchCenter /></>} />}
        {sportsEnabled && <Route path="/sports/team/:slug" element={<><Navigation /><TeamPage /></>} />}
        {sportsEnabled && <Route path="/sports/player/:slug" element={<><Navigation /><PlayerProfile /></>} />}
        <Route path="/preferences" element={<><Navigation /><SubscriberPreferences /></>} />
        
        {/* Auth route */}
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/profile" element={<><Navigation /><UserProfile /></>} />
        <Route path="/privacy" element={<><Navigation /><Legal kind="privacy" /></>} />
        <Route path="/terms" element={<><Navigation /><Legal kind="terms" /></>} />
        
        {/* Admin routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="posts" element={<Posts />} />
          <Route path="podcasts" element={<PodcastEditor />} />
          <Route path="comments" element={<CommentsManager />} />
          <Route path="post-stats" element={<PostStatsEditor />} />
          <Route path="newsletter" element={<NewsletterSubscribers />} />
          <Route path="hero" element={<HeroEditor />} />
          <Route path="vision" element={<VisionEditor />} />
          <Route path="development-areas" element={<DevelopmentAreasEditor />} />
          <Route path="about" element={<AboutEditor />} />
          <Route path="gallery" element={<GalleryEditor />} />
          <Route path="contact" element={<ContactEditor />} />
          <Route path="footer" element={<FooterEditor />} />
          <Route path="contact-messages" element={<ContactMessages />} />
          <Route path="email-templates" element={<EmailTemplates />} />
          <Route path="email-marketing" element={<EmailMarketing />} />
          <Route path="email-builder" element={<EmailTemplateBuilder />} />
          <Route path="ab-testing" element={<ABTestingDashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="seo" element={<SEODashboard />} />
          <Route path="calendar" element={<ContentCalendar />} />
          <Route path="engagement" element={<EngagementDashboard />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<PushNotifications />} />
          <Route path="sports" element={<SportsManager />} />
        </Route>
        
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const AppContent = () => {
  const [isLoading, setIsLoading] = useState(true);
  const { enabled: sportsEnabled } = useSiteFeature("sports", true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {isLoading ? <PageLoader key="loader" /> : <AnimatedRoutes key="routes" />}
      {!isLoading && sportsEnabled && <LiveScoreTicker />}
    </AnimatePresence>
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <PWAInstallProvider>
            <Toaster />
            <NotificationPrompt />
            <Sonner />
            <BrowserRouter>
              <AppContent />
            </BrowserRouter>
          </PWAInstallProvider>
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
