import {
  Home as HomeIcon,
  LayoutDashboard,
  LayoutGrid,
  StickyNote,
  Layers,
  Flag,
  Calendar,
  LifeBuoy,
  Brain,
  Settings,
  Users,
  ClipboardList,
  CheckSquare,
} from "lucide-react";

export const sidebarItems = {
  admin: [
    { icon: <HomeIcon size={20} />, text: "Accueil", to: "/" },
    {
      icon: <LayoutDashboard size={20} />,
      text: "Tableau de bord",
      to: "/admin/dashboard",
    },
    {
      icon: <StickyNote size={20} />,
      text: "Extraction",
      to: "/admin/extraction",
    },
    {
      icon: <Calendar size={20} />,
      text: "Historique Extraction",
      to: "/admin/historique",
    },
    {
      icon: <Layers size={20} />,
      text: "AppelOffre",
      to: "/admin/appeloffre",
      alert: true,
    },
    {
      icon: <LayoutGrid size={20} />,
      text: "Catégorie",
      to: "/admin/catégorie",
    },
    {
      icon: <Brain size={20} />,
      text: "Classification AI",
      to: "/admin/classification-ai",
    },
    { icon: <LifeBuoy size={20} />, text: "Profil", to: "/admin/profil" },

    {
      icon: <Settings size={20} />,
      text: "Déconnexion",
      isLogout: true,
    },
  ],
  "chef de projet": [
    { icon: <HomeIcon size={20} />, text: "Accueil", to: "/" },
    {
      icon: <LayoutDashboard size={20} />,
      text: "Tableau de bord",
      to: "/chef/dashboard",
    },
    {
      icon: <Calendar size={20} />,
      text: "Historique Extraction",
      to: "/chef/historique",
    },
    {
      icon: <Layers size={20} />,
      text: "AppelOffre",
      to: "/chef/appeloffre",
    },
    {
      icon: <Users size={20} />,
      text: "Utilisateurs",
      to: "/chef/Utilisateurs",
    },
    {
      icon: <ClipboardList size={20} />,
      text: "Taches",
      to: "/chef/taches",
    },
    { icon: <LifeBuoy size={20} />, text: "Profil", to: "/chef/profil" },

    {
      icon: <Settings size={20} />,
      text: "Déconnexion",
      isLogout: true,
    },
  ],
  employé: [
    { icon: <HomeIcon size={20} />, text: "Accueil", to: "/" },
    {
      icon: <LayoutDashboard size={20} />,
      text: "Tableau de bord",
      to: "/employe/dashboard",
    },
    {
      icon: <Calendar size={20} />,
      text: "AppelOffre",
      to: "/employe/appeloffre",
    },
    {
      icon: <CheckSquare size={20} />,
      text: "Validation",
      to: "/employe/validation",
    },

    {
      icon: <ClipboardList size={20} />,
      text: "Taches",
      to: "/employe/taches",
    },
    { icon: <LifeBuoy size={20} />, text: "Profil", to: "/employe/profil" },

    {
      icon: <Settings size={20} />,
      text: "Déconnexion",
      isLogout: true,
    },
  ],
};
