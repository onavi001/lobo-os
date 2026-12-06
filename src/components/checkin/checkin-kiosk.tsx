"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { checkIn } from "@/app/checkin/actions";
import type { CheckinState } from "@/types/checkin";
import { ResultCard } from "./result-card";

const RESET_AFTER_MS = 6000;
const MAX_LENGTH = 12;
const initialState: CheckinState = { kind: "idle" };

export function CheckinKiosk() {
  const [state, formAction, pending] = useActionState(checkIn, initialState);
  const [code, setCode] = useState("");
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const shown = state.kind !== "idle" && state.id !== dismissedId ? state : null;

  // Tras mostrar el resultado, volver a la pantalla de captura.
  useEffect(() => {
    if (!shown) {
      inputRef.current?.focus();
      return;
    }
    const t = setTimeout(() => setDismissedId(shown.id), RESET_AFTER_MS);
    return () => clearTimeout(t);
  }, [shown]);

  const dismiss = () => {
    if (shown) setDismissedId(shown.id);
  };

  const press = (digit: string) =>
    setCode((c) => (c.length < MAX_LENGTH ? c + digit : c));

  if (shown) {
    return (
      <button
        type="button"
        onClick={dismiss}
        className="w-full max-w-xl cursor-pointer"
        aria-label="Volver a la pantalla de entrada"
      >
        <ResultCard state={shown} />
        <span className="mt-6 block text-muted">Toca para continuar</span>
      </button>
    );
  }

  return (
    <form
      action={(fd) => {
        setCode("");
        formAction(fd);
      }}
      className="flex w-full max-w-sm flex-col items-center gap-6"
    >
      <label htmlFor="code" className="text-center text-xl text-muted">
        Escanea tu QR o escribe tu código de socio
      </label>

      <input
        ref={inputRef}
        id="code"
        name="code"
        value={code}
        onChange={(e) =>
          setCode(e.target.value.replace(/[^0-9a-z]/gi, "").toUpperCase().slice(0, MAX_LENGTH))
        }
        autoFocus
        autoComplete="off"
        inputMode="numeric"
        enterKeyHint="go"
        required
        minLength={4}
        className="w-full rounded-2xl border-2 border-line bg-surface px-4 py-4 text-center font-mono text-4xl tracking-[0.3em] text-fg outline-none placeholder:text-line focus:border-brand"
        placeholder="······"
      />

      <div className="grid w-full grid-cols-3 gap-3" role="group" aria-label="Teclado numérico">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <KeyButton key={d} onClick={() => press(d)}>
            {d}
          </KeyButton>
        ))}
        <KeyButton onClick={() => setCode((c) => c.slice(0, -1))} aria-label="Borrar">
          ⌫
        </KeyButton>
        <KeyButton onClick={() => press("0")}>0</KeyButton>
        <button
          type="submit"
          disabled={pending || code.length < 4}
          className="h-20 rounded-2xl bg-brand text-xl font-bold text-bg transition active:scale-95 disabled:opacity-40"
        >
          {pending ? "…" : "Entrar"}
        </button>
      </div>
    </form>
  );
}

function KeyButton(props: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className="h-20 rounded-2xl border border-line bg-surface-raised text-3xl font-semibold text-fg transition active:scale-95 active:bg-line"
    />
  );
}
