// Accept a copied dotenv assignment without modifying credentials inside the URL.
export function databaseUrl(raw: string | undefined) {
  if (!raw) return undefined;
  const value = raw.trim().replace(/^DATABASE_URL\s*=\s*/, "").replace(/^(["'])(.*)\1$/, "$2").trim();
  return /^postgres(?:ql)?:\/\//.test(value) ? value : raw;
}
