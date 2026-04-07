import { useEffect, useState, useCallback } from "react";
import { registerSW } from "virtual:pwa-register";
import { Toaster } from "@/components/ui/toaster";
import { PWAInstallPrompt } from "@/components/pwa/PWAInstallPrompt";
import { UpdateBanner } from "@/components/pwa/UpdateBanner";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Signup from "./pages/Signup";
import ResetPassword from "./pages/ResetPassword";
import Terms from "./pages/Terms";
import BetaInvite from "./pages/BetaInvite";
import AdminBeta from "./pages/AdminBeta";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [needsUpdate, setNeedsUpdate] = useState(false);
  const [updateSW, setUpdateSW] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedsUpdate(true);
      },
      onOfflineReady() {
        // no-op
      },
    });
    setUpdateSW(() => update);
  }, []);

  const handleUpdate = useCallback(() => {
    if (updateSW) {
      updateSW().catch(() => {
        window.location.reload();
      });
    } else {
      window.location.reload();
    }
  }, [updateSW]);

  useEffect(() => {
    const handleRejection = (event: PromiseRejectionEvent) => {
      if (
        event.reason instanceof DOMException &&
        event.reason.message?.includes("object can not be found here")
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", handleRejection);
    return () => window.removeEventListener("unhandledrejection", handleRejection);
  }, []);

  return (
  <ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <UpdateBanner show={needsUpdate} onUpdate={handleUpdate} />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Index />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/beta-invite" element={<BetaInvite />} />
          <Route path="/admin/beta" element={<AdminBeta />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <PWAInstallPrompt />
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
  );
};

export default App;
