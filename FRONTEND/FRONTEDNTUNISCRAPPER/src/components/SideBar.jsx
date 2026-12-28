import { ChevronFirst, ChevronLast, MoreVertical } from "lucide-react";
import { createContext, useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { Globe } from "lucide-react";

const SidebarContext = createContext();

// Génère un avatar avec les initiales de l'utilisateur
const BASE_URL = "http://localhost:5000";

function resolveAvatarUrl(avatar) {
  if (!avatar) return null;

  if (avatar.startsWith("http")) return avatar;

  return avatar.startsWith("/")
    ? `${BASE_URL}${avatar}`
    : `${BASE_URL}/${avatar}`;
}

function UserAvatar({ name, role, avatar }) {
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const avatarUrl = avatar
    ? `${resolveAvatarUrl(avatar)}?t=${Date.now()}`
    : null;

  const roleColors = {
    admin: "bg-indigo-500",
    "chef de projet": "bg-indigo-500",
    employé: "bg-indigo-500",
  };

  const color = roleColors[role] || "bg-gray-400";

  return avatarUrl ? (
    <img
      src={avatarUrl}
      alt="avatar"
      className="w-10 h-10 rounded-md object-cover border border-gray-200"
    />
  ) : (
    <div
      className={`w-10 h-10 rounded-md flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${color}`}
    >
      {initials}
    </div>
  );
}

// Badge couleur selon le rôle
function RoleBadge({ role }) {
  const config = {
    admin: { label: "Admin", className: "bg-indigo-100 text-indigo-600" },
    "chef de projet": {
      label: "Chef de Projet",
      className: "bg-indigo-100 text-indigo-600",
    },
    employé: { label: "Employé", className: "bg-indigo-100 text-indigo-600" },
  };

  const { label, className } = config[role] || {
    label: role,
    className: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${className}`}
    >
      {label}
    </span>
  );
}

// Composant principal SideBar
export default function SideBar({ children }) {
  const { user } = useAuth();
  console.log("USER =", user);
  const [expanded, setExpanded] = useState(true);

  return (
    <aside className="h-screen">
      <nav className="h-full flex flex-col bg-white border-r shadow-sm">
        {/* Logo + toggle */}
        <div className="p-4 pb-2 flex justify-between items-center">
          <div
            className={`overflow-hidden transition-all flex items-center gap-2 ${expanded ? "w-40" : "w-0"}`}
          >
            <Globe className="h-6 w-6 text-indigo-600 flex-shrink-0" />
            <span className="text-base font-bold tracking-tight whitespace-nowrap text-gray-800">
              TUNISCRAPPER
            </span>
          </div>
          <button
            onClick={() => setExpanded((curr) => !curr)}
            className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100"
          >
            {expanded ? <ChevronFirst /> : <ChevronLast />}
          </button>
        </div>

        {/* Items */}
        <SidebarContext.Provider value={{ expanded }}>
          <ul className="flex-1 px-3">{children}</ul>
        </SidebarContext.Provider>

        {/* Profil utilisateur */}
        <div className="border-t flex items-center p-3 gap-3">
          <UserAvatar
            name={user?.name}
            role={user?.role}
            avatar={user?.avatar}
          />
          <div
            className={`flex justify-between items-center overflow-hidden transition-all ${
              expanded ? "w-52" : "w-0"
            }`}
          >
            <div className="leading-4 min-w-0">
              <h4 className="font-semibold text-gray-800 text-sm truncate">
                {user?.name || "Utilisateur"}
              </h4>
              <div className="mt-0.5">
                <RoleBadge role={user?.role} />
              </div>
              <span className="text-[11px] text-gray-400 truncate block mt-0.5">
                {user?.email}
              </span>
            </div>
          </div>
        </div>
      </nav>
    </aside>
  );
}

//  SidebarItem : liens normaux + bouton logout
export function SidebarItem({ icon, text, active, alert, to, isLogout }) {
  const { expanded } = useContext(SidebarContext);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const liContent = (
    <li
      onClick={isLogout ? handleLogout : undefined}
      className={`relative flex items-center py-2 px-3 my-1 font-medium rounded-md cursor-pointer transition-colors group ${
        isLogout
          ? "hover:bg-red-50 text-gray-600 hover:text-red-500"
          : active
            ? "bg-gradient-to-tr from-indigo-200 to-indigo-100 text-indigo-800"
            : "hover:bg-indigo-50 text-gray-600"
      }`}
    >
      {/* Icône avec le point rouge */}
      <div className="relative flex-shrink-0">
        {icon}
        {alert && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
        )}
      </div>

      <span
        className={`overflow-hidden transition-all ${expanded ? "w-52 ml-3" : "w-0"}`}
      >
        {text}
      </span>

      {!expanded && (
        <div className="absolute left-full rounded-md px-2 py-1 ml-6 bg-indigo-100 text-indigo-800 text-sm invisible opacity-20 -translate-x-3 transition-all group-hover:visible group-hover:opacity-100 group-hover:translate-x-0">
          {text}
        </div>
      )}
    </li>
  );

  if (isLogout) return liContent;
  return <Link to={to || "#"}>{liContent}</Link>;
}
