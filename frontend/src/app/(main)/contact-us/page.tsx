import type { Metadata } from "next";
import { ContactUsClient } from "./ContactUsClient";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactUsPage() {
  return <ContactUsClient />;
}
