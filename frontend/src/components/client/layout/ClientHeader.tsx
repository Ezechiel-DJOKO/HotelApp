"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  Menu,
  User,
  LogOut,
  ChevronDown,
  Compass,
  Heart,
} from "lucide-react";
import toast from "react-hot-toast";
import NotificationBell from "@/components/shared/notifications/NotificationBell";
import GoogleTranslate from "@/components/shared/ui/GoogleTranslate";
import ThemeToggle from "@/components/shared/ui/ThemeToggle";

interface ClientHeaderProps {
  onMenuClick: () => void;
}

export default function ClientHeader({ onMenuClick }: ClientHeaderProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success("Déconnexion réussie");
    router.push("/");
  };

  if (!user) return null;

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 h-16 flex items-center px-3 sm:px-4 lg:px-6 shadow-sm">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition mr-1 sm:mr-2 cursor-pointer"
        aria-label="Ouvrir menu"
      >
        <Menu className="w-6 h-6 text-slate-700 dark:text-slate-300" />
      </button>

      <div className="flex items-center gap-2">
        <Compass className="w-5 h-5 text-blue-600" />
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 hidden sm:block">
          Mon espace voyageur
        </span>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1 sm:gap-2 md:gap-3">
        <Link
          href="/client/favoris"
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          aria-label="Favoris"
        >
          <Heart className="w-5 h-5 text-slate-700 dark:text-slate-300" />
        </Link>
        <ThemeToggle />
        <GoogleTranslate />
        <NotificationBell color="blue" />

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            {user.avatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.avatar}
                alt={user.prenom}
                className="w-8 h-8 rounded-full object-cover"
                key={user.avatar}
              />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                {user.prenom?.charAt(0)}
                {user.nom?.charAt(0)}
              </div>
            )}
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-slate-900 dark:text-white leading-tight">
                {user.prenom}
              </p>
              <p className="text-xs bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent leading-tight font-semibold">
                Voyageur
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-500 hidden sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {user.prenom} {user.nom}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
              <Link
                href="/client/profil"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <User className="w-4 h-4" />
                Mon Profil
              </Link>
              <div className="border-t border-slate-100 dark:border-slate-800 mt-2 pt-2">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}