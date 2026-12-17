"use client";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export function SignOut() {
  const router = useRouter();
  return (
    <button className="btn btn-outline btn-sm" onClick={async () => { await supabaseBrowser().auth.signOut(); router.push("/"); router.refresh(); }}>
      Çıkış yap
    </button>
  );
}
