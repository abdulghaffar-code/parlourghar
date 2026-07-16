"use client";
import { useState } from "react";
import { Clock } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { useBookingStore } from "@/store/bookingStore";
import type { Service } from "@/types";

interface ServiceTabsProps {
  services: Service[];
}

export function ServiceTabs({ services }: ServiceTabsProps) {
  const categories = Array.from(new Set(services.map((s) => s.category)));
  const [activeCategory, setActiveCategory] = useState(categories[0] ?? "");
  const { addService, removeService, hasService } = useBookingStore();

  const filtered = services.filter((s) => s.category === activeCategory);

  return (
    <div className="rounded-2xl border bg-white">
      {/* Tab headers */}
      <div className="flex overflow-x-auto border-b">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "shrink-0 px-5 py-4 text-sm font-medium transition-colors",
              activeCategory === cat
                ? "border-b-2 border-brand-magenta-500 text-brand-magenta-500"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Service rows */}
      <div className="divide-y">
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
          <span>Service Name</span>
          <span>Duration</span>
          <span>Price</span>
          <span>Action</span>
        </div>

        {filtered.map((service) => {
          const selected = hasService(service.id);
          return (
            <div
              key={service.id}
              className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-5 py-4"
            >
              <div>
                <p className="font-semibold text-gray-900">{service.name}</p>
                <p className="text-xs text-gray-500">{service.description}</p>
              </div>
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <Clock className="h-3.5 w-3.5" />
                {service.durationMins} mins
              </div>
              <p className="text-sm font-bold text-brand-magenta-500">
                {formatPrice(service.price)}
              </p>
              {/* Toggle switch */}
              <button
                onClick={() =>
                  selected ? removeService(service.id) : addService(service)
                }
                aria-label={selected ? "Remove service" : "Add service"}
                className={cn(
                  "relative h-6 w-11 rounded-full transition-colors",
                  selected ? "bg-brand-purple-600" : "bg-gray-200"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                    selected ? "left-5" : "left-0.5"
                  )}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
