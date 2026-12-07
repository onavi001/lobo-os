#!/usr/bin/env node
// Crea o promueve una cuenta de ADMINISTRADOR de LoboOS.
//
//   npm run crear-admin -- correo@ejemplo.com "Nombre que aparece en la bitácora"
//
// - Si el correo NO tiene cuenta: la crea con una contraseña temporal (se imprime una vez)
//   y se pedirá cambiarla al primer inicio de sesión.
// - Si el correo YA tiene cuenta: la registra como admin activo sin tocar su contraseña.
// Usa SUPABASE_SERVICE_ROLE_KEY de .env.local: ejecútalo solo en una máquina de confianza.

import { randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, ...nameParts] = process.argv.slice(2);
const fullName = nameParts.join(" ").trim();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName) {
  console.error('Uso: npm run crear-admin -- correo@ejemplo.com "Nombre del admin"');
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const normalized = email.trim().toLowerCase();

async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === normalized);
    if (user || data.users.length < 200) return user ?? null;
  }
}

function temporaryPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const chunk = () => Array.from({ length: 4 }, () => abc[randomInt(abc.length)]).join("");
  return `lobo-${chunk()}-${chunk()}`;
}

let user = await findUser();
let password = null;

if (!user) {
  password = temporaryPassword();
  const { data, error } = await supabase.auth.admin.createUser({
    email: normalized,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  user = data.user;
} else if (user.banned_until && new Date(user.banned_until) > new Date()) {
  // Una cuenta desactivada antes no podría iniciar sesión.
  const { error } = await supabase.auth.admin.updateUserById(user.id, { ban_duration: "none" });
  if (error) throw error;
}

const { error } = await supabase.from("staff").upsert(
  {
    user_id: user.id,
    email: normalized,
    full_name: fullName,
    role: "admin",
    active: true,
    must_change_password: password !== null,
  },
  { onConflict: "user_id" },
);
if (error) {
  if (error.code === "42P01" || /relation .*staff/.test(error.message))
    console.error("La tabla staff no existe: aplica primero las migraciones de supabase/migrations/.");
  throw error;
}

console.log(`\n✔ ${fullName} <${normalized}> es administrador de LoboOS.`);
if (password) {
  console.log(`  Cuenta nueva. Contraseña temporal: ${password}`);
  console.log("  Se pedirá cambiarla al primer inicio de sesión. No se volverá a mostrar.\n");
} else {
  console.log("  La cuenta ya existía: su contraseña no cambió.\n");
}
