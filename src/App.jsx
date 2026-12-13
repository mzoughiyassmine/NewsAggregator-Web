import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Articles from "./pages/Articles";
import Categories from "./pages/Categories";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Readers from "./pages/Readers";
import Reports from "./pages/Reports";
import Sources from "./pages/Sources";

const PRIVATE_ROUTES = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/sources", element: <Sources /> },
  { path: "/categories", element: <Categories /> },
  { path: "/articles", element: <Articles /> },
  { path: "/readers", element: <Readers /> },
  { path: "/reports", element: <Reports /> },
];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {PRIVATE_ROUTES.map(({ path, element }) => (
        <Route key={path} path={path} element={<ProtectedRoute>{element}</ProtectedRoute>} />
      ))}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}