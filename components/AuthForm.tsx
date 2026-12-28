"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, register, type FormState } from "@/app/actions";
import Logo from "./Logo";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : register, undefined);
  return (
    <form action={action} className="card mx-auto mt-10 max-w-md space-y-4 p-6">
      <div className="flex justify-center pb-1"><Logo size={88} shine /></div>
      <h1 className="text-center font-display text-3xl">{mode === "login" ? "Entrar a Spool" : "Crear cuenta en Spool"}</h1>
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="name">Nombre</label>
          <input className="input" id="name" name="name" autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </div>
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="letterboxd">Usuario de Letterboxd</label>
          <input className="input" id="letterboxd" name="letterboxd" placeholder="p. ej. davidehrlich" />
          <p className="mt-1 text-xs text-muted">Tu watchlist debe ser pública. Puedes cambiarlo luego.</p>
        </div>
      )}
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "…" : mode === "login" ? "Entrar" : "Crear cuenta"}
      </button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>¿No tienes cuenta? <Link className="text-accent underline" href="/registro">Créala</Link></>
        ) : (
          <>¿Ya tienes cuenta? <Link className="text-accent underline" href="/login">Entra</Link></>
        )}
      </p>
      <p className="text-center text-xs text-muted">La sesión queda abierta en este dispositivo hasta que salgas.</p>
    </form>
  );
}
