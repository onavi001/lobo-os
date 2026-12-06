import type { Config } from "tailwindcss";

// Tokens de identidad visual (ver CLAUDE.md → Identidad visual).
// Naranja y negro muestreados del logo; texto NEGRO sobre `brand` (blanco no pasa AA).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0A0A0A",
        surface: {
          DEFAULT: "#141414",
          raised: "#1F1F1F",
        },
        line: "#2A2A2A",
        brand: "#E87028",
        fg: "#F5F5F5",
        muted: "#A3A3A3",
        // Estados de membresía: siempre acompañados de texto e ícono, nunca solo color.
        vigente: "#22C55E",
        "por-vencer": "#FACC15",
        vencida: "#EF4444",
      },
    },
  },
};

export default config;
