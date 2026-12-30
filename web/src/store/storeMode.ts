export type StoreMode = "server" | "local";

export async function chooseStoreMode(query: string, probe: () => Promise<Response>): Promise<StoreMode> {
  if (new URLSearchParams(query).get("mode") === "local") return "local";
  try {
    return (await probe()).ok ? "server" : "local";
  } catch {
    return "server";
  }
}
