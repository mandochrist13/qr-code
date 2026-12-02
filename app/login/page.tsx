import Image from "next/image";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Connexion - Cartes Professionnelles FEG",
  description: "Accès réservé au personnel habilité de la FEG.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{ from?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { from } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Image
            src="/logo FEG revectoriser.png"
            alt="Fédération des Entreprises du Gabon"
            width={96}
            height={96}
            priority
            className="h-20 w-auto object-contain"
          />
          <h1 className="text-center text-xl font-semibold tracking-tight text-foreground">
            Cartes Professionnelles
          </h1>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-5 flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1a5237]/10">
              <ShieldCheck className="h-4.5 w-4.5 text-[#1a5237]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Espace réservé</h2>
              <p className="text-sm text-muted-foreground">
                L&apos;accès au tableau de bord est limité au personnel habilité.
              </p>
            </div>
          </div>

          <LoginForm from={from} />
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Fédération des Entreprises du Gabon · Secrétariat Général
        </p>
      </div>
    </div>
  );
}
