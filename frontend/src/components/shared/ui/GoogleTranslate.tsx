"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, Check, Loader2 } from "lucide-react";

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: new (options: object, id: string) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

const languages = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "zh-CN", label: "中文", flag: "🇨🇳" },
];

interface GoogleTranslateProps {
  variant?: "light" | "dark";
}

export default function GoogleTranslate({ variant = "light" }: GoogleTranslateProps) {
  const [open, setOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState("fr");
  const [loading, setLoading] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    window.googleTranslateElementInit = () => {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "fr",
            includedLanguages: languages.map((l) => l.code).join(","),
            layout: 0,
            autoDisplay: false,
          },
          "google_translate_element"
        );
        setLoading(false);
      }
    };

    const existingScript = document.getElementById("google-translate-script");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src =
        "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else {
      setLoading(false);
    }
  }, []);

  // Fermer au clic extérieur
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Récupérer la langue actuelle depuis le cookie
  useEffect(() => {
    const cookie = document.cookie
      .split("; ")
      .find((c) => c.startsWith("googtrans="));
    if (cookie) {
      const value = cookie.split("=")[1];
      const parts = value.split("/");
      if (parts.length >= 3) {
        setCurrentLang(parts[2]);
      }
    }
  }, []);

  const changeLanguage = (langCode: string) => {
    const hostname = window.location.hostname;
    
    // Supprimer tous les cookies googtrans existants
    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${hostname};`;
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${hostname};`;

    if (langCode === "fr") {
      setCurrentLang("fr");
    } else {
      document.cookie = `googtrans=/fr/${langCode}; path=/;`;
      document.cookie = `googtrans=/fr/${langCode}; path=/; domain=${hostname};`;
      setCurrentLang(langCode);
    }
    setOpen(false);
    window.location.reload();
  };

  const currentLanguage =
    languages.find((l) => l.code === currentLang) || languages[0];

  const buttonClass =
    variant === "dark"
      ? "text-white hover:bg-white/10"
      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800";

  return (
    <>
      <div id="google_translate_element" style={{ display: "none" }} />

      <style jsx global>{`
        .goog-te-banner-frame,
        .skiptranslate,
        .goog-te-gadget {
          display: none !important;
        }
        body {
          top: 0 !important;
        }
        font {
          background-color: transparent !important;
          box-shadow: none !important;
        }
      `}</style>

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen(!open)}
          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg transition ${buttonClass} cursor-pointer`}
          aria-label="Changer de langue"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
          ) : (
            <>
              <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span className="text-base leading-none">{currentLanguage.flag}</span>
              <span className="text-xs font-semibold hidden sm:block">
                {currentLanguage.code.toUpperCase()}
              </span>
            </>
          )}
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 max-h-80 overflow-y-auto">
            <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Choisir la langue
              </p>
            </div>
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{lang.flag}</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {lang.label}
                  </span>
                </div>
                {currentLang === lang.code && (
                  <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}