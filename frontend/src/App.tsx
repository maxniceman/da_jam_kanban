import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { VerifyPage } from "./pages/VerifyPage";
import { ResendPage } from "./pages/ResendPage";
import { BoardPage } from "./pages/BoardPage";
import { TeamsPage } from "./pages/TeamsPage";
import { EpicsPage } from "./pages/EpicsPage";
import { TicketsPage } from "./pages/TicketsPage";

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify" element={<VerifyPage />} />
      <Route path="/resend" element={<ResendPage />} />

      {/* Protected app */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/board" element={<BoardPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/epics" element={<EpicsPage />} />
          <Route path="/teams" element={<TeamsPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/board" replace />} />
      <Route path="*" element={<Navigate to="/board" replace />} />
    </Routes>
  );
}
