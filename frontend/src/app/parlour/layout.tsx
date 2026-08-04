import { ParlourShell } from "@/components/parlour/layout/ParlourShell";

export default function ParlourDashboardLayout({ children }: { children: React.ReactNode }) {
  return <ParlourShell>{children}</ParlourShell>;
}
