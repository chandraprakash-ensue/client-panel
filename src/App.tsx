import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { ServerScopeProvider } from "./context/ServerScopeContext";
import { ThemeProvider } from "./context/ThemeContext";
import { DashboardPage } from "./pages/DashboardPage";
import { CallLogsPage } from "./pages/CallLogsPage";
import { RecordingsPage } from "./pages/RecordingsPage";

export default function App() {
  return (
    <ThemeProvider>
      <ServerScopeProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="call-logs" element={<CallLogsPage />} />
            <Route path="recordings" element={<RecordingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ServerScopeProvider>
    </ThemeProvider>
  );
}