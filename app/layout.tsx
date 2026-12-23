import type { Metadata } from "next";
import { DM_Sans, Poppins } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { Providers } from "./providers";

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EduFit — Program Pembelajaran & Evaluasi Kebugaran Jasmani",
  description:
    "Mens Sana In Corpore Sano. Aplikasi pembelajaran materi Pendidikan Jasmani, pengukuran TKJI & IMT, dan pemantauan grafik peningkatan pemahaman siswa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${poppins.variable} ${dmSans.variable} font-sans antialiased`}
      >
        <Providers>
          {children}
          <Toaster position="bottom-right" richColors />
        </Providers>
      </body>
    </html>
  );
}
