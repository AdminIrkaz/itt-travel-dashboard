const reasons: Record<string, string> = {
  P1000: "Database sign-in failed.",
  P1001: "Database unreachable.",
  P1002: "Database connection timed out.",
  P1010: "Database access denied.",
  P1012: "Database configuration error.",
  P1013: "Invalid database connection settings.",
  P2002: "Duplicate record. Refresh and check existing trips.",
  P2021: "Required database table missing.",
  P2022: "Required database column missing.",
  P2024: "Database connection pool timed out.",
  P2025: "Trip changed or removed. Refresh before editing.",
  P2028: "Database transaction failed.",
};

export function saveError(error: unknown) {
  const e = error as {code?: string; errorCode?: string};
  const raw = e?.code || e?.errorCode || "";
  const code = /^P\d{4}$/.test(raw) ? raw : "SAVE";
  const message = reasons[code] || "Could not confirm save. Refresh before retrying.";
  return {error: message + " (" + code + ")", status: ["P2002","P2025"].includes(code) ? 409 : 500};
}
