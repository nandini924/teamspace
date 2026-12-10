import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./features/auth/LoginPage";
import RegisterPage from "./features/auth/RegisterPage";
import WorkspacesPage from "./features/workspaces/WorkspacesPage";
import WorkspacePage from "./features/workspaces/WorkspacePage";
import ProjectBoardPage from "./features/tasks/ProjectBoardPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route index element={<WorkspacesPage />} />
        <Route path="w/:workspaceId" element={<WorkspacePage />} />
        <Route path="w/:workspaceId/p/:projectId" element={<ProjectBoardPage />} />
      </Route>
      <Route path="*" element={<p className="center">Page not found</p>} />
    </Routes>
  );
}   