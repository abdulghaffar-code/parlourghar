"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";

const CATEGORIES = [
  {
    label: "Bridal Makeovers",
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=400&q=80",
    service: "Bridal Makeover",
  },
  {
    label: "Hair Care & Styling",
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
    service: "Hair Styling",
  },
  {
    label: "Manicure & Nail Art",
    image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400&q=80",
    service: "Manicure",
  },
  {
    label: "Facials & Esthetics",
    image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=400&q=80",
    service: "Facial",
  },
];

export function CategoryGrid() {
  const router = useRouter();

  return (
    <section className="bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-2xl font-bold text-brand-purple-600">
          Explore Treatments by Category
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              onClick={() =>
                router.push(`/find-parlour?service=${encodeURIComponent(cat.service)}`)
              }
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl focus:outline-none"
            >
              <Image
                src={cat.image}
                alt={cat.label}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <span className="absolute bottom-3 left-3 text-sm font-semibold text-white drop-shadow">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
