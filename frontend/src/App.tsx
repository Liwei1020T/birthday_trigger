import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";

import AdminPage from "./pages/AdminPage";
import RsvpPage from "./pages/RsvpPage";

const navigation = [
  { name: "Admin", to: "/admin" },
  { name: "RSVP", to: "/rsvp" },
];

function App() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-teal-50/30">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-200/50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-lg">
              <span className="text-xl">🎉</span>
            </div>
            <div>
              <span className="text-lg font-bold bg-gradient-to-r from-primary-600 to-primary-700 bg-clip-text text-transparent">
                Celebration Hub
              </span>
              <p className="text-xs text-slate-500">Making moments memorable</p>
            </div>
          </div>
          <nav className="flex gap-2">
            {navigation.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`
                    relative px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
                    ${active 
                      ? "text-primary-600 bg-primary-50 shadow-sm" 
                      : "text-slate-600 hover:text-primary-600 hover:bg-slate-50"
                    }
                  `}
                >
                  {item.name}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 translate-y-2 rounded-full bg-primary-600" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-10 animate-fade-in">
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/rsvp" element={<RsvpPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
