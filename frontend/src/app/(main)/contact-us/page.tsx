import type { Metadata } from "next";
import { ContactUsClient } from "./ContactUsClient";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the Findparlour team — send us a message, call, or reach out over WhatsApp or email.",
  alternates: { canonical: "/contact-us" },
};

export default function ContactUsPage() {
  return <ContactUsClient />;
}
