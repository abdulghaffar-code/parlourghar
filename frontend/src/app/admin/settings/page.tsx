"use client";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminSettingsApi } from "@/lib/api-client";
import { useToastStore } from "@/store/toastStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { Settings2, Globe, Mail, Phone, MapPin, Power, Loader2, Save } from "lucide-react";

const FIELDS: Array<{
  key: string;
  label: string;
  icon: typeof Globe;
  placeholder: string;
  type?: string;
}> = [
  { key: "platformName", label: "Platform Name", icon: Globe, placeholder: "ParlourGhar" },
  { key: "supportEmail", label: "Support Email", icon: Mail, placeholder: "support@parlourghar.com", type: "email" },
  { key: "supportPhone", label: "Support Phone", icon: Phone, placeholder: "+92 300 0000000" },
  { key: "defaultCity", label: "Default City", icon: MapPin, placeholder: "Karachi" },
];

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [values, setValues] = useState<Record<string, string>>({});
  const [maintenance, setMaintenance] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const settings = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => adminSettingsApi.getAll().then((r) => r.data),
  });

  useEffect(() => {
    if (settings.data && !loaded) {
      const init: Record<string, string> = {};
      FIELDS.forEach((f) => { init[f.key] = settings.data[f.key] ?? ""; });
      setValues(init);
      setMaintenance(String(settings.data.maintenanceMode ?? "false") === "true");
      setLoaded(true);
    }
  }, [settings.data, loaded]);

  const mutation = useMutation({
    mutationFn: (body: Record<string, string>) => adminSettingsApi.updateAll(body).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
      pushToast({ variant: "success", title: "Settings saved", description: "Platform settings have been updated." });
    },
    onError: (err: any) => {
      pushToast({ variant: "error", title: "Couldn't save", description: err?.response?.data?.message ?? "Please try again." });
    },
  });

  if (settings.isLoading) return <PageSpinner />;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({ ...values, maintenanceMode: String(maintenance) });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Platform Settings</h1>
        <p className="text-sm text-gray-500">Configure platform-wide operational settings</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border bg-white p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800">
            <Settings2 className="h-4 w-4 text-brand-purple-600" /> General Settings
          </h3>

          {FIELDS.map(({ key, label, icon: Icon, placeholder, type }) => (
            <div key={key}>
              <Label>{label}</Label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <Icon className="h-4 w-4 shrink-0 text-gray-400" />
                <input
                  type={type ?? "text"}
                  value={values[key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between rounded-xl border bg-[#FAF7F2] px-4 py-3.5">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <Power className="h-4 w-4 text-red-500" /> Maintenance Mode
              </p>
              <p className="text-xs text-gray-400">Temporarily suspend public access to the platform.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={maintenance}
              onClick={() => setMaintenance((m) => !m)}
              className={`relative h-6 w-11 rounded-full transition-colors ${maintenance ? "bg-red-500" : "bg-gray-200"}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${maintenance ? "translate-x-5" : "translate-x-0.5"}`}
              />
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="magenta" disabled={mutation.isPending} className="gap-2">
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
