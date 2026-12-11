import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata = { title: "LOBO MMA · Staff", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-3xl border border-line bg-surface p-8">
        <Image src="/logo.png" alt="LOBO MMA" width={96} height={87} priority />
        <h1 className="text-xl font-bold">Acceso staff</h1>
        <LoginForm />
      </div>
    </main>
  );
}
