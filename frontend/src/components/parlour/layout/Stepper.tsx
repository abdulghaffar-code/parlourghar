"use client";
import { User, FileText, Image, Clock, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Basic Details & Business Info", short: "Basic Info", icon: User },
  { label: "Portfolio & Media Gallery", short: "Portfolio", icon: Image },
  { label: "Working Hours & Amenities", short: "Working Hours", icon: Clock },
];

interface StepperProps {
  currentStep: number; // 1-3
}

export function Stepper({ currentStep }: StepperProps) {
  const percent = ((currentStep - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="border-b bg-white px-4 py-5 sm:px-8">
      {/* Desktop / tablet — full stepper */}
      <div className="mx-auto hidden max-w-4xl items-center justify-between sm:flex">
        {STEPS.map((step, idx) => {
          const stepNum = idx + 1;
          const done = stepNum < currentStep;
          const active = stepNum === currentStep;
          const Icon = step.icon;

          return (
            <div key={idx} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex w-full items-center">
                {/* Line before */}
                <div className={cn("h-0.5 flex-1 overflow-hidden rounded-full bg-gray-200", idx === 0 && "invisible")}>
                  <div
                    className="h-full bg-brand-purple-500"
                    style={{ width: done || active ? "100%" : "0%" }}
                  />
                </div>

                <div
                  className={cn(
                    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    active
                      ? "scale-110 bg-brand-purple-600 text-white shadow-lg shadow-brand-purple-200 ring-4 ring-brand-purple-100"
                      : done
                        ? "bg-brand-purple-500 text-white"
                        : "bg-gray-100 text-gray-400"
                  )}
                >
                  {done ? <Check className="h-5 w-5" strokeWidth={2.5} /> : <Icon className="h-4 w-4" />}
                </div>

                {/* Line after */}
                <div className={cn("h-0.5 flex-1 overflow-hidden rounded-full bg-gray-200", idx === STEPS.length - 1 && "invisible")}>
                  <div
                    className="h-full bg-brand-purple-500"
                    style={{ width: done ? "100%" : "0%" }}
                  />
                </div>
              </div>

              <span
                className={cn(
                  "max-w-[100px] text-center text-[11px] font-medium leading-tight",
                  active ? "font-semibold text-brand-purple-700" : done ? "text-brand-purple-500" : "text-gray-400"
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mobile — compact progress */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold text-brand-purple-700">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-purple-600 text-white">
              {(() => { const Icon = STEPS[currentStep - 1].icon; return <Icon className="h-3.5 w-3.5" />; })()}
            </span>
            {STEPS[currentStep - 1].short}
          </span>
          <span className="text-xs font-medium text-gray-400">Step {currentStep} of {STEPS.length}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-brand-purple-600"
            style={{ width: `${Math.max(percent, 6)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
