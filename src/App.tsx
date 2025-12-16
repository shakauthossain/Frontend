import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";

// Pages
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyOTP from "./pages/VerifyOTP";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import SpeedAnalysis from "./pages/SpeedAnalysis";
import SpeedDetails from "./pages/SpeedDetails";
import MailEditor from "./pages/MailEditor";
import EmailCampaigns from "./pages/EmailCampaigns";
import LinkedInCampaigns from "./pages/LinkedInCampaigns";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leads"
            element={
              <ProtectedRoute>
                <Leads />
              </ProtectedRoute>
            }
          />
          <Route
            path="/speed-analysis"
            element={
              <ProtectedRoute>
                <SpeedAnalysis />
              </ProtectedRoute>
            }
          />
          <Route
            path="/speed/:leadId"
            element={
              <ProtectedRoute>
                <SpeedDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mail/:leadId"
            element={
              <ProtectedRoute>
                <MailEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/email-campaigns"
            element={
              <ProtectedRoute>
                <EmailCampaigns />
              </ProtectedRoute>
            }
          />
          <Route
            path="/linkedin-campaigns"
            element={
              <ProtectedRoute>
                <LinkedInCampaigns />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
