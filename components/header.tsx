"use client";

import Link from "next/link";
import { CreditCard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/login/actions";

interface HeaderProps {
  /** Affiche le bouton de déconnexion (espace d'administration uniquement). */
  showLogout?: boolean;
}

export function Header({ showLogout = false }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <CreditCard className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold tracking-tight">
            Cartes Professionnelles
          </span>
        </Link>

        {showLogout && (
          <form action={logout}>
            <Button type="submit" size="sm" variant="ghost">
              <LogOut className="mr-1.5 h-4 w-4" />
              Déconnexion
            </Button>
          </form>
        )}
      </div>
    </header>
  );
}
