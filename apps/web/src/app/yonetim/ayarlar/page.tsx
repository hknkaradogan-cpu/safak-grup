import { CompanyEditor } from "@/components/admin/CompanyEditor";
import { SlotsEditor } from "@/components/admin/SlotsEditor";
import { DEMO } from "@/lib/admin-store";

export default function Settings() {
  return (
    <>
      <CompanyEditor />
      {DEMO ? <div className="notice notice-info">Randevu saatleri ve kapalı günler veritabanı bağlandığında burada düzenlenir.</div> : <SlotsEditor />}
    </>
  );
}
