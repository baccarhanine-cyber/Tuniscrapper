import { createContext, useContext, useState } from "react";

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [sidebarNotifs, setSidebarNotifs] = useState([]);

  const addNotification = (type, message) => {
    const id = Date.now();
    const notif = { id, type, message, time: new Date().toLocaleTimeString() };

    // Toast coin écran
    setToasts((prev) => [...prev, notif]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeNotif = (id) => {
    setSidebarNotifs((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <NotificationContext.Provider
      value={{ addNotification, toasts, sidebarNotifs, removeNotif }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotification = () => useContext(NotificationContext);
