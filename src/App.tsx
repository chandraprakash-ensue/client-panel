import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { GuestRoute, ProtectedRoute, SuperAdminRoute } from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ServerScopeProvider } from "./context/ServerScopeContext";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { BatchPage } from "./voice-platform/BatchPage";
import { PaymentReturn } from "./voice-platform/Purchases";
import { WalletSettingsPage } from "./voice-platform/WalletSettingsPage";
import {
  VoicePlatformAccounts,
  VoicePlatformTenantAgents,
  VoicePlatformAgents,
  VoicePlatformCallHistory,
  VoicePlatformDashboard,
  VoicePlatformPlans,
  VoicePlatformProvider,
  VoicePlatformShell,
  VoicePlatformStudioRoute,
} from "./voice-platform/VoicePlatform";

export default function App() {
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  return (
    <AuthProvider>
      <ServerScopeProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
          </Route>
          <Route path="pending" element={<Navigate to="/" replace />} />
          <Route element={<ProtectedRoute />}>
            <Route
              element={
                <VoicePlatformProvider>
                  <VoicePlatformShell />
                </VoicePlatformProvider>
              }
            >
              <Route index element={<VoicePlatformDashboard />} />
              <Route element={<SuperAdminRoute />}>
                <Route path="accounts" element={<VoicePlatformAccounts />} />
                <Route path="accounts/:tenantId/agents" element={<VoicePlatformTenantAgents />} />
                <Route path="plans" element={<VoicePlatformPlans />} />
                <Route path="wallet-settings" element={<WalletSettingsPage />} />
              </Route>
              <Route path="plan" element={<VoicePlatformPlans tenant />} />
              <Route path="plan/return/:purchaseId" element={<PaymentReturn />} />
              <Route path="plan/cancel/:purchaseId" element={<PaymentReturn cancelled />} />
              <Route path="agents" element={<VoicePlatformAgents />} />
              <Route path="agents/new" element={<VoicePlatformStudioRoute />} />
              <Route path="agents/:agentId/edit" element={<VoicePlatformStudioRoute />} />
              <Route path="call-batches/:batchId?" element={<BatchPage />} />
              <Route path="call-logs" element={<VoicePlatformCallHistory />} />
              <Route path="recordings" element={<VoicePlatformCallHistory recordings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </ServerScopeProvider>
    </AuthProvider>
  );
}