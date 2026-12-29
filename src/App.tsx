import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QuilttProvider } from "@quiltt/react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import AIInsights from "./pages/AIInsights";
import ConnectBank from "./pages/ConnectBank";
import SubscriptionsPage from "./pages/Subscriptions";
import SubscriptionDetail from "./pages/SubscriptionDetail";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import FeaturesPage from "./pages/FeaturesPage";
import HowItWorksPage from "./pages/HowItWorksPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import QuilttCallback from "./pages/QuilttCallback";

const queryClient = new QueryClient();

import DashboardLayout from "./components/dashboard/DashboardLayout";
import { StartupSplash } from "./components/StartupSplash";

const App = () => (
  <QuilttProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <StartupSplash />
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/dashboard/subscriptions/:id" element={<SubscriptionDetail />} />
              <Route path="/dashboard/insights" element={<AIInsights />} />
              <Route path="/dashboard/connect" element={<ConnectBank />} />
              <Route path="/dashboard/settings" element={<Settings />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/quiltt-callback" element={<QuilttCallback />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </QuilttProvider>
);

export default App;
