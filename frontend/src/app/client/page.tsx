"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { reservationService } from "@/services/reservation.service";
import { hotelService } from "@/services/hotel.service";
import { Reservation, ReservationStatut, Hotel } from "@/types";
import {
  Calendar,
  Search,
  Clock,
  CheckCircle,
  XCircle,
  CheckCheck,
  Users,
  Eye,
  Compass,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";

import PageHeader from "@/components/shared/ui/PageHeader";
import StatCard from "@/components/shared/ui/StatCard";
import Card from "@/components/shared/ui/Card";
import Button from "@/components/shared/ui/Button";
import Loader from "@/components/shared/ui/Loader";
import EmptyState from "@/components/shared/ui/EmptyState";
import Badge from "@/components/shared/ui/Badge";

type FilterType = ReservationStatut | "all";

const DEFAULT_HOTEL_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

const statutConfig: Record<
  ReservationStatut,
  {
    label: string;
    variant: "default" | "primary" | "success" | "warning" | "danger" | "purple";
    icon: React.ReactNode;
  }
> = {
  en_attente: {
    label: "En attente",
    variant: "warning",
    icon: <Clock className="w-3 h-3" />,
  },
  payee: {
    label: "Payée",
    variant: "primary",
    icon: <CreditCard className="w-3 h-3" />,
  },
  confirmee: {
    label: "Confirmée",
    variant: "success",
    icon: <CheckCircle className="w-3 h-3" />,
  },
  annulee: {
    label: "Annulée",
    variant: "danger",
    icon: <XCircle className="w-3 h-3" />,
  },
  terminee: {
    label: "Terminée",
    variant: "default",
    icon: <CheckCheck className="w-3 h-3" />,
  },
};

interface ReservationWithDetails extends Reservation {
  chambre?: {
    _id: string;
    nom: string;
    hotel?: {
      _id: string;
      nom: string;
      ville: string;
      slug?: string;
      images?: string[];
    };
  };
}

export default function ClientDashboardPage() {
  const [reservations, setReservations] = useState<ReservationWithDetails[]>([]);
  const [featuredHotels, setFeaturedHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  // État du Slider
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const slideTimerRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async () => {
    try {
      const [resResa, resHotels] = await Promise.allSettled([
        reservationService.getMesReservations(),
        hotelService.getHotels(),
      ]);

      if (resResa.status === "fulfilled") {
        setReservations(
          (resResa.value.data?.reservations as ReservationWithDetails[]) || []
        );
      } else {
        setReservations([]);
      }

      if (resHotels.status === "fulfilled") {
        const hotels = resHotels.value.data?.hotels || [];
        setFeaturedHotels(hotels.slice(0, 4)); // Prend les 4 premiers hôtels pour le slide
      }
    } catch (error) {
      console.error("Erreur:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur de chargement"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Nombre total de slides = 1 (Bienvenue) + nombre d'hôtels en vedette
  const totalSlides = 1 + featuredHotels.length;

  // Gestion du défilement automatique toutes les 5 secondes
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;

    slideTimerRef.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
    }, 5000);

    return () => {
      if (slideTimerRef.current) clearInterval(slideTimerRef.current);
    };
  }, [isPaused, totalSlides]);

  const nextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const filtered =
    filter === "all"
      ? reservations
      : reservations.filter((r) => r.statut === filter);

  const stats = {
    total: reservations.length,
    en_attente: reservations.filter((r) => r.statut === "en_attente").length,
    payee: reservations.filter((r) => r.statut === "payee").length,
    confirmee: reservations.filter((r) => r.statut === "confirmee").length,
    terminee: reservations.filter((r) => r.statut === "terminee").length,
    annulee: reservations.filter((r) => r.statut === "annulee").length,
  };

  const filters = [
    { key: "all", label: "Toutes", count: stats.total },
    { key: "en_attente", label: "En attente", count: stats.en_attente },
    { key: "payee", label: "Payées", count: stats.payee },
    { key: "confirmee", label: "Confirmées", count: stats.confirmee },
    { key: "terminee", label: "Terminées", count: stats.terminee },
    { key: "annulee", label: "Annulées", count: stats.annulee },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes Réservations"
        description="Gérez et suivez tous vos séjours"
        action={
          <Link href="/hotels">
            <Button
              icon={<Search className="w-4 h-4" />}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-md shadow-blue-500/20"
            >
              <span>Trouver un hôtel</span>
            </Button>
          </Link>
        }
      />

      {/* 🎠 CARROUSEL / SLIDER AUTOMATIQUE */}
      <div
        className="relative overflow-hidden rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="relative h-56 sm:h-64 md:h-72 w-full">
          {/* SLIDE 0 : Message de Bienvenue HotelBenin */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              activeSlide === 0 ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <div className="w-full h-full bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 flex items-center p-6 sm:p-10 text-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-3xl">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center flex-shrink-0 shadow-inner">
                  <Compass className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
                    Bienvenue
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">
                    <span>Bienvenue sur HotelBenin ! 👋</span>
                  </h2>
                  <p className="text-sm sm:text-base text-blue-50 leading-relaxed mb-4">
                    <span>
                      Explorez les meilleurs hôtels, auberges et résidences du Bénin aux meilleurs tarifs.
                    </span>
                  </p>
                  <Link href="/hotels">
                    <button className="bg-white text-blue-600 hover:bg-blue-50 px-5 py-2.5 rounded-xl text-sm font-bold shadow-md transition cursor-pointer">
                      <span>Commencer l&apos;exploration</span>
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* SLIDES 1 à N : Hôtels en vedette */}
          {featuredHotels.map((hotel, index) => {
            const slideIndex = index + 1;
            const hotelImage =
              hotel.images && hotel.images.length > 0
                ? hotel.images[0]
                : DEFAULT_HOTEL_IMAGE;

            return (
              <div
                key={hotel._id}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  activeSlide === slideIndex ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                {/* Image de fond avec overlay */}
                <div className="absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={hotelImage}
                    alt={hotel.nom}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_HOTEL_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-black/30" />
                </div>

                {/* Contenu de la slide */}
                <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8 text-white">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 bg-blue-600 text-white rounded-md text-xs font-semibold uppercase">
                      Coup de cœur
                    </span>
                    <div className="flex items-center gap-1 text-yellow-400">
                      {Array.from({ length: hotel.etoiles || 1 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold truncate mb-1">
                    {hotel.nom}
                  </h3>

                  <div className="flex items-center gap-1 text-sm text-slate-300 mb-3">
                    <MapPin className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span>{hotel.ville}</span>
                    <span className="mx-1">•</span>
                    <span className="capitalize">{hotel.type}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-300">À partir de</p>
                      <p className="text-lg sm:text-xl font-bold text-cyan-400">
                        {hotel.fourchettePrix?.min
                          ? Number(hotel.fourchettePrix.min).toLocaleString("fr-FR")
                          : "0"}{" "}
                        <span className="text-xs text-white font-normal">XOF / nuit</span>
                      </p>
                    </div>

                    <Link href={`/hotels/${hotel.slug}`}>
                      <button className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shadow-lg cursor-pointer">
                        <span>Voir l&apos;hôtel</span>
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Boutons Flèches (Précédent / Suivant) */}
          {totalSlides > 1 && (
            <>
              <button
                onClick={prevSlide}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-sm transition cursor-pointer"
                aria-label="Précédent"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={nextSlide}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-sm transition cursor-pointer"
                aria-label="Suivant"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Indicateurs (Dots) */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                {Array.from({ length: totalSlides }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveSlide(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      activeSlide === i ? "w-6 bg-white shadow-md" : "w-2 bg-white/40 hover:bg-white/70"
                    }`}
                    aria-label={`Aller au slide ${i + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Statistiques Réservations */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total"
          value={stats.total}
          icon={<Calendar className="w-5 h-5" />}
          color="blue"
        />
        <StatCard
          label="En attente"
          value={stats.en_attente}
          icon={<Clock className="w-5 h-5" />}
          color="yellow"
        />
        <StatCard
          label="Confirmées"
          value={stats.confirmee}
          icon={<CheckCircle className="w-5 h-5" />}
          color="green"
        />
        <StatCard
          label="Terminées"
          value={stats.terminee}
          icon={<CheckCheck className="w-5 h-5" />}
          color="gray"
        />
      </div>

      {/* Filtres de statut */}
      <div className="flex flex-wrap gap-2 overflow-x-auto pb-2">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key as FilterType)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition whitespace-nowrap cursor-pointer ${
              filter === f.key
                ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <span>{f.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-xs ${
                filter === f.key
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* Liste des Réservations */}
      {loading ? (
        <Loader label="Chargement de vos réservations..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-8 h-8" />}
          title="Aucune réservation"
          description="Vous n'avez pas encore de réservation dans cette catégorie. Explorez nos hôtels pour trouver votre prochain séjour !"
          action={
            <Link href="/hotels">
              <Button
                icon={<Search className="w-4 h-4" />}
                className="bg-gradient-to-r from-blue-600 to-cyan-600"
              >
                <span>Découvrir les hôtels</span>
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((resa) => {
            const config = statutConfig[resa.statut];
            const nuits = Math.max(
              1,
              Math.ceil(
                (new Date(resa.dateDepart).getTime() -
                  new Date(resa.dateArrivee).getTime()) /
                  (1000 * 60 * 60 * 24)
              )
            );
            return (
              <Card key={resa._id} hover className="rounded-2xl dark:bg-slate-900 dark:border-slate-800">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Image de l'hôtel */}
                  <div className="w-full lg:w-44 h-36 lg:h-28 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden flex-shrink-0 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        resa.chambre?.hotel?.images?.[0] || DEFAULT_HOTEL_IMAGE
                      }
                      alt={resa.chambre?.hotel?.nom || "Hôtel"}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = DEFAULT_HOTEL_IMAGE;
                      }}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </div>

                  {/* Infos */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant={config.variant} icon={config.icon}>
                        {config.label}
                      </Badge>
                      <span className="text-xs text-slate-500 font-mono">
                        #{resa._id.slice(-6).toUpperCase()}
                      </span>
                    </div>

                    {resa.chambre?.hotel && (
                      <h3 className="font-bold text-slate-900 dark:text-white mb-1 truncate">
                        {resa.chambre.hotel.nom}
                      </h3>
                    )}
                    {resa.chambre && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                        {resa.chambre.nom} • 📍 {resa.chambre.hotel?.ville || "Bénin"}
                      </p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-slate-500">Arrivée</p>
                          <p className="font-medium text-xs">
                            {new Date(resa.dateArrivee).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-slate-500">Départ</p>
                          <p className="font-medium text-xs">
                            {new Date(resa.dateDepart).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <Users className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-slate-500">
                            {nuits} nuit{nuits > 1 ? "s" : ""}
                          </p>
                          <p className="font-medium text-xs">
                            {resa.voyageurs.adultes} adulte
                            {resa.voyageurs.adultes > 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Prix + actions */}
                  <div className="flex items-center justify-between lg:flex-col lg:items-end gap-3 lg:border-l lg:pl-6 lg:border-slate-200 dark:lg:border-slate-800">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Total</p>
                      <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                        {Number(resa.prixTotal).toLocaleString("fr-FR")}
                      </p>
                      <p className="text-xs text-slate-500">XOF</p>
                    </div>
                    <Link href={`/client/reservations/${resa._id}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Eye className="w-3 h-3" />}
                      >
                        <span>Détails</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}