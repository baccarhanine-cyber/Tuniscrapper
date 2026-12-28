import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Sidebar, { SidebarItem } from "./components/SideBar";
import { sidebarItems } from "../SideBarConfig";

import ExtractionPage from "./components/Extraction";
import AppelOffres from "./components/AppelOffres";
import Historique from "./components/Historique";

function RoleLayout({ role }) {
  const { setUser } = useAuth();

  // Change le user selon le role dans l'URL
  useEffect(() => {
    const users = {
      admin: {
        name: "Hanine Baccar",
        email: "haninebaccar@gmail.com",
        role: "admin",
      },
      chef_projet: {
        name: "Marie Dupont",
        email: "marie@gmail.com",
        role: "chef_projet",
      },
      employe: {
        name: "Paul Martin",
        email: "paul@gmail.com",
        role: "employe",
      },
    };
    setUser(users[role]);
  }, [role]);

  const items = sidebarItems[role] || [];

  return (
    <div className="flex">
      <Sidebar>
        {items.map((item, index) => (
          <SidebarItem
            key={index}
            icon={item.icon}
            text={item.text}
            to={`/${role}${item.to}`}
          />
        ))}
      </Sidebar>

      <div className="flex-1 p-6">
        <Routes>
          <Route path="/" element={<h1>Accueil {role}</h1>} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
          <Route path="/extraction" element={<ExtractionPage />} />
          <Route path="/historique" element={<Historique />} />
          <Route path="/appeloffre" element={<AppelOffres />} />
          <Route path="/reporting" element={<h1>Reporting</h1>} />
          <Route path="/settings" element={<h1>Paramètres</h1>} />
          <Route path="/help" element={<h1>Aide</h1>} />
        </Routes>
      </div>
    </div>
  );
}

export default RoleLayout;
