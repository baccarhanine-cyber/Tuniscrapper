import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import HomePage from "./components/HomePage";
import ExtractionPage from "./components/Extraction";
import Sidebar, { SidebarItem } from "./components/SideBar";
import AppelOffres from "./components/AppelOffres";
import Historique from "./components/Historique";
import AuthPage from "./pages/AuthPage";
import { AuthProvider, useAuth } from "./AuthContext";
import { sidebarItems } from "../SideBarConfig";
import { NotificationProvider } from "./components/Notification";
import Catégorie from "./components/Catégorie";
import ActivatePage from "./pages/ActivatePage";
import ProtectedRoute from "./ProtecterRoute";
import Utilisateurs from "./components/Utilisateurs";
import Taches from "./components/Taches";
import ConsulterTaches from "./components/ConsulterTaches";
import ModifierProfil from "./components/ModifierProfil";
import ClassificationPage from "./components/ClassificationPage";
import Validation from "./components/Validation";
import NavbarEmploye from "./components/Navbar";
import { Toaster } from "sonner";
import AdminDashboard from "./BI/Admin";
import EmployeeDashboard from "./BI/Employe";
import ChefDashboard from "./BI/Chef";

function LayoutEmploye({ children }) {
  return (
    <div>
      <NavbarEmploye />
      <div className="p-6">{children}</div>
    </div>
  );
}
function Layout({ children, role }) {
  const { user } = useAuth();
  const items = sidebarItems[role] || [];

  return (
    <div className="flex">
      <Sidebar user={user}>
        {items.map((item, index) => (
          <SidebarItem
            key={index}
            icon={item.icon}
            text={item.text}
            to={item.to}
            isLogout={item.isLogout}
          />
        ))}
        <hr className="my-3" />
      </Sidebar>
      <div className="flex-1 p-6">{children}</div>
    </div>
  );
}

function AppContent() {
  return (
    <Routes>
      {/* Routes publiques */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/activate/:token" element={<ActivatePage />} />
      <Route path="/unauthorized" element={<h1>Accès refusé</h1>} />

      {/* Espace Admin */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <Layout role="admin">
              <Routes>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="extraction" element={<ExtractionPage />} />
                <Route path="historique" element={<Historique />} />
                <Route path="appeloffre" element={<AppelOffres />} />
                {<Route path="catégorie" element={<Catégorie />} />}
                <Route path="profil" element={<ModifierProfil />} />

                <Route
                  path="classification-ai"
                  element={<ClassificationPage />}
                />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Espace Chef de Projet */}
      <Route
        path="/chef/*"
        element={
          <ProtectedRoute allowedRoles={["chef de projet"]}>
            <Layout role="chef de projet">
              <Routes>
                <Route path="dashboard" element={<ChefDashboard />} />
                <Route path="historique" element={<Historique />} />
                <Route path="appeloffre" element={<AppelOffres />} />
                <Route path="reporting" element={<h1>Reporting</h1>} />
                <Route path="settings" element={<h1>Paramètres</h1>} />
                <Route path="Utilisateurs" element={<Utilisateurs />} />
                <Route path="taches" element={<Taches />} />
                <Route path="profil" element={<ModifierProfil />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Espace Employé */}
      <Route
        path="/employe/*"
        element={
          <ProtectedRoute allowedRoles={["employé"]}>
            <LayoutEmploye>
              <Routes>
                <Route path="dashboard" element={<EmployeeDashboard />} />
                <Route path="appeloffre" element={<AppelOffres />} />
                <Route path="validation" element={<Validation />} />
                <Route path="taches" element={<ConsulterTaches />} />
                <Route path="reporting" element={<h1>Reporting</h1>} />
                <Route path="settings" element={<h1>Paramètres</h1>} />
                <Route path="profil" element={<ModifierProfil />} />
              </Routes>
            </LayoutEmploye>
          </ProtectedRoute>
        }
      />

      {/* Redirect par défaut */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <AppContent />
        </Router>
        <Toaster position="top-right" richColors />
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
