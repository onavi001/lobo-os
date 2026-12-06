"use server";

import { getAdminClient } from "@/lib/supabase/admin";
import type { CheckinResponse, CheckinState } from "@/types/checkin";

const CODE_PATTERN = /^[0-9A-Z]{4,12}$/;

export async function checkIn(
  _prev: CheckinState,
  formData: FormData,
): Promise<CheckinState> {
  const id = crypto.randomUUID();
  const code = String(formData.get("code") ?? "")
    .replace(/\s/g, "")
    .toUpperCase();

  if (!CODE_PATTERN.test(code)) {
    return { kind: "result", id, result: { status: "no_encontrado" } };
  }

  try {
    const { data, error } = await getAdminClient().rpc("register_checkin", {
      p_code: code,
    });
    if (error) throw error;
    return { kind: "result", id, result: data as CheckinResponse };
  } catch (err) {
    console.error("[checkin]", err);
    return {
      kind: "error",
      id,
      message: "No pudimos registrar tu entrada. Pasa con recepción.",
    };
  }
}
