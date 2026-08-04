import { Navbar } from "@/components/layout/Navbar";
import { ConditionalFooter } from "@/components/layout/ConditionalFooter";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col" suppressHydrationWarning>
      <Navbar />
      <main className="flex-1">{children}</main>
      <ConditionalFooter />
    </div>
  );
}
