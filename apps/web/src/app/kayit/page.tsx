import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Üye Ol – May Şafak Grup", robots: { index: false } };

export default function Register() {
  return (
    <section className="section">
      <div className="container">
        <Suspense>
          <AuthForm mode="kayit" />
        </Suspense>
      </div>
    </section>
  );
}
