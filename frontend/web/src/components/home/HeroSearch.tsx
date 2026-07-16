"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, LocateFixed, Search } from "lucide-react";
import Image from "next/image";
import { Modal } from "@/components/shared/Modal";

const KARACHI_AREAS = [
  "Clifton", "DHA Phase 1-6", "Gulshan-e-Iqbal", "Bahria Town",
  "PECHS", "KDA Scheme 1", "North Nazimabad", "Nazimabad",
  "Liaquatabad", "Orangi Town", "Korangi", "Defence",
  "Saddar", "Malir", "Landhi",
];

type AreaMode = "select" | "current";

function FindParlourModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [mode, setMode] = useState<AreaMode>("select");
  const [area, setArea] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError("Location isn't supported on this browser.");
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError("Couldn't access your location. Please allow location access.");
        setLocating(false);
      }
    );
  }

  function handleSearch() {
    const params = new URLSearchParams();
    if (mode === "select" && area) {
      params.set("area", area);
    } else if (mode === "current" && coords) {
      params.set("lat", String(coords.lat));
      params.set("lng", String(coords.lng));
    }
    onClose();
    router.push(`/find-parlour?${params.toString()}`);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Find a Parlour"
      description="Search by area or use your current location."
    >
      <div className="overflow-hidden rounded-2xl border">
        {/* Mode tabs */}
        <div className="grid grid-cols-2 border-b">
          <button
            type="button"
            onClick={() => setMode("select")}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === "select"
                ? "border-b-2 border-brand-purple-500 text-brand-purple-600"
                : "text-gray-400 hover:bg-gray-50"
            }`}
          >
            Select Area
          </button>
          <button
            type="button"
            onClick={() => setMode("current")}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === "current"
                ? "border-b-2 border-brand-purple-500 text-brand-purple-600"
                : "text-gray-400 hover:bg-gray-50"
            }`}
          >
            My Current Location
          </button>
        </div>

        {mode === "select" ? (
          <div className="flex items-center gap-2 px-4 py-3">
            <MapPin className="h-4 w-4 shrink-0 text-brand-purple-500" />
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full bg-transparent text-sm text-gray-700 outline-none"
              aria-label="Select area"
            >
              <option value="">Select Your Area</option>
              {KARACHI_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-4 py-3">
            <LocateFixed className={`h-4 w-4 shrink-0 ${coords ? "text-emerald-500" : "text-brand-purple-500"}`} />
            {coords ? (
              <span className="text-sm text-gray-700">Location detected ✓</span>
            ) : (
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="text-sm font-medium text-brand-purple-600 hover:underline disabled:opacity-60"
              >
                {locating ? "Detecting…" : "Use my current location"}
              </button>
            )}
            {locationError && <span className="text-xs text-red-500">{locationError}</span>}
          </div>
        )}
      </div>

      <button
        onClick={handleSearch}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-magenta-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600"
      >
        <Search className="h-4 w-4" />
        Search Now
      </button>
    </Modal>
  );
}

export function HeroSearch() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <section className="relative overflow-hidden bg-brand-purple-600 pb-16 pt-12">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 opacity-90" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          {/* Left — copy */}
          <div>
            <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              Premium Beauty &amp; <br />
              Salon Bookings in <br />
              <span className="text-brand-magenta-300">Karachi</span>
            </h1>
            <p className="mt-4 max-w-md text-base text-white/80">
              Discover top-rated beauty artists and spas in your locality.
              Real-time availability, verified reviews, and instant bookings.
            </p>

            <button
              onClick={() => setModalOpen(true)}
              className="mt-8 flex items-center justify-center gap-2 rounded-2xl bg-brand-magenta-500 px-8 py-4 text-base font-semibold text-white shadow-2xl transition-colors hover:bg-brand-magenta-600"
            >
              <Search className="h-5 w-5" />
              Find Parlour
            </button>
          </div>

          {/* Right — hero image */}
          <div className="hidden lg:flex lg:justify-end">
            <div className="relative h-72 w-full max-w-md overflow-hidden rounded-2xl shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80"
                alt="Luxury beauty salon interior"
                fill
                className="object-cover"
                priority
              />
            </div>
          </div>
        </div>
      </div>

      <FindParlourModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}
