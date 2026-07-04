"use client";
import { User, FileText, Image, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Basic Details & Business Info",       icon: User },
  { label: "Verification Documents & CNIC",       icon: FileText },
  { label: "Portfolio & Media Gallery",           icon: Image },
  { label: "Working Hours & Amenities",           icon: Clock },
];

interface StepperProps {
  currentStep: number; // 1-4
}

export function Stepper({ currentStep }: StepperProps) {
  return (
    <div className="border-b bg-white px-8 py-5">
      <div className="mx-auto flex max-w-4xl items-center justify-between">
        {STEPS.map((step, idx) => {
          const stepNum = idx + 1;
          const done = stepNum < currentStep;
          const active = stepNum === currentStep;
          const Icon = step.icon;

          return (
            <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex items-center w-full">
                {/* Line before */}
                {idx > 0 && (
                  <div className={cn("h-0.5 flex-1", done || active ? "bg-brand-purple-500" : "bg-gray-200")} />
                )}

                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all",
                    active
                      ? "bg-brand-purple-600 text-white shadow-lg shadow-brand-purple-200"
                      : done
                      ? "bg-brand-purple-400 text-white"
                      : "bg-gray-100 text-gray-400"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>

                {/* Line after */}
                {idx < STEPS.length - 1 && (
                  <div className={cn("h-0.5 flex-1", done ? "bg-brand-purple-500" : "bg-gray-200")} />
                )}
              </div>

              <span
                className={cn(
                  "text-center text-[11px] font-medium leading-tight max-w-[90px]",
                  active ? "text-brand-purple-700" : done ? "text-brand-purple-400" : "text-gray-400"
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
