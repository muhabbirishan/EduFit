import ArsipPage from "@/components/admin/arsip/ArsipPage";

export const instant = false;

export const metadata = {
  title: "Arsip, Kelulusan & Riset | EduFit",
  description:
    "Pusat evaluasi kenaikan kelas, penyimpanan arsip tahun ajaran, dan unduh data penelitian PJOK.",
};

export default function AdminArsipRoutePage() {
  return <ArsipPage />;
}