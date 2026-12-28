import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { useNotifications } from "../components/ui/UseNotification";
import {
  Globe,
  Home,
  LayoutDashboard,
  FileText,
  CheckSquare,
  ClipboardList,
  User,
  LogOut,
  Bell,
  X,
  Trash2,
  ChevronDown,
  Menu,
} from "lucide-react";

const navLinks = [
  { icon: <Home size={16} />, text: "Accueil", to: "/" },
  {
    icon: <LayoutDashboard size={16} />,
    text: "Tableau de bord",
    to: "/employe/dashboard",
  },
  {
    icon: <FileText size={16} />,
    text: "AppelOffre",
    to: "/employe/appeloffre",
  },
  {
    icon: <CheckSquare size={16} />,
    text: "Validation",
    to: "/employe/validation",
  },
  { icon: <ClipboardList size={16} />, text: "Tâches", to: "/employe/taches" },
];
const BASE_URL = "http://localhost:5000";

const resolveAvatarUrl = (avatar) => {
  if (!avatar) return null;

  if (avatar.startsWith("http")) return avatar;

  return avatar.startsWith("/")
    ? `${BASE_URL}${avatar}`
    : `${BASE_URL}/${avatar}`;
};

//affichage du temps
function formatTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  return `Il y a ${Math.floor(h / 24)}j`;
}

export default function NavbarEmploye() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // supprimer = supprimer une notif, supprimerToutes = vider tout
  const {
    notifs,
    loading,
    unread,
    marquerLue,
    marquerToutesLues,
    supprimer,
    supprimerToutes,
  } = useNotifications(user?._id);

  const [showNotifs, setShowNotifs] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const notifRef = useRef(null);
  const menuRef = useRef(null);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";
  const avatarUrl = user?.avatar
    ? `${resolveAvatarUrl(user.avatar)}?t=${Date.now()}`
    : null;

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setShowNotifs(false);
      if (menuRef.current && !menuRef.current.contains(e.target))
        setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm h-16 flex items-center px-4 md:px-8 gap-4">
        {/* Logo */}
        <Link
          to="/employe/dashboard"
          className="flex items-center gap-2 mr-6 flex-shrink-0"
        >
          <Globe className="h-6 w-6 text-indigo-600" />
          <span className="font-bold text-gray-800 tracking-tight hidden sm:block">
            TUNISCRAPPER
          </span>
        </Link>

        {/* Links desktop */}
        <div className="hidden md:flex items-center gap-1 flex-1">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                  ${active ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`}
              >
                {link.icon}
                {link.text}
              </Link>
            );
          })}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Cloche notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setShowNotifs(!showNotifs);
                setShowMenu(false);
              }}
              className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <Bell size={20} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50">
                {/* ── Header ── */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <h3 className="font-semibold text-sm text-gray-800">
                    Notifications
                    {unread > 0 && (
                      <span className="text-indigo-600 ml-1">({unread})</span>
                    )}
                  </h3>
                  <div className="flex items-center gap-1">
                    {/* Tout lire */}
                    {unread > 0 && (
                      <button
                        onClick={marquerToutesLues}
                        className="text-xs text-indigo-600 hover:underline px-1"
                      >
                        Tout lire
                      </button>
                    )}

                    {/* Supprimer toutes */}
                    {notifs.length > 0 && (
                      <button
                        onClick={supprimerToutes}
                        title="Supprimer toutes les notifications"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}

                    {/* Fermer */}
                    <button
                      onClick={() => setShowNotifs(false)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                {/* ── Liste ── */}
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {loading ? (
                    <p className="text-center text-sm text-gray-400 py-8">
                      Chargement…
                    </p>
                  ) : notifs.length === 0 ? (
                    <p className="text-center text-sm text-gray-400 py-8">
                      Aucune notification
                    </p>
                  ) : (
                    notifs.map((n) => (
                      <div
                        key={n._id}
                        className={`group flex items-start gap-3 px-4 py-3 transition-colors
                          ${n.lu ? "hover:bg-gray-50" : "bg-indigo-50/60 hover:bg-indigo-50"}`}
                      >
                        {/* Point + texte  marquer lue au clic */}
                        <span
                          onClick={() => marquerLue(n._id)}
                          className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 cursor-pointer
                            ${n.lu ? "bg-gray-300" : "bg-indigo-500"}`}
                        />
                        <div
                          onClick={() => marquerLue(n._id)}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <p
                            className={`text-sm ${n.lu ? "text-gray-600" : "text-gray-800 font-medium"}`}
                          >
                            {n.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {formatTime(n.createdAt)}
                          </p>
                        </div>

                        {/*  supprimer une notif — visible au hover */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            supprimer(n._id);
                          }}
                          title="Supprimer"
                          className="flex-shrink-0 mt-1 p-1 rounded text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Avatar + menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => {
                setShowMenu(!showMenu);
                setShowNotifs(false);
              }}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="avatar"
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                  {initials}
                </div>
              )}
              <span className="text-sm font-medium text-gray-700 hidden sm:block">
                {user?.name}
              </span>
              <ChevronDown
                size={14}
                className="text-gray-400 hidden sm:block"
              />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50">
                <Link
                  to="/employe/profil"
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <User size={15} /> Mon profil
                </Link>
                <hr className="border-gray-100" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50"
                >
                  <LogOut size={15} /> Déconnexion
                </button>
              </div>
            )}
          </div>

          {/* Mobile burger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <Menu size={20} />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed top-16 left-0 right-0 z-40 bg-white border-b border-gray-200 shadow-md md:hidden">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-6 py-3 text-sm font-medium border-b border-gray-50
                ${location.pathname === link.to ? "bg-indigo-50 text-indigo-700" : "text-gray-700 hover:bg-gray-50"}`}
            >
              {link.icon} {link.text}
            </Link>
          ))}
        </div>
      )}

      <div className="h-16" />
    </>
  );
}
