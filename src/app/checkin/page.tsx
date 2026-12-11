import Image from "next/image";
import { CheckinKiosk } from "@/components/checkin/checkin-kiosk";

export const metadata = { title: "Check-in · LOBO MMA", robots: { index: false, follow: false } };

export default function CheckinPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 px-4 py-10">
      <header className="flex flex-col items-center gap-3">
        <Image src="/logo.png" alt="LOBO MMA" width={120} height={109} priority />
        <h1 className="text-2xl font-bold tracking-wide">Registro de entrada</h1>
      </header>
      <CheckinKiosk />
    </main>
  );
}
