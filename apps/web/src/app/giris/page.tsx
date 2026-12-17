import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Giriş – May Şafak Grup", robots: { index: false } };

export default function Login() {
  return (
    <section className="section">
      <div className="container">
        <Suspense>
          <AuthForm mode="giris" />
        </Suspense>
      </div>
    </section>
  );
}
