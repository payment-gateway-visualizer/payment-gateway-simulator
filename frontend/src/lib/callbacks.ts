import { api, WALLET_BASE } from "@/lib/api";

const PATH = "/api/v1/callbacks/endpoint";
const NOT_REGISTERED_MESSAGE = "No callback URL registered yet.";

export interface CallbackEndpoint {
  url: string;
  updatedAt: string;
}

export interface SavedCallbackEndpoint extends CallbackEndpoint {
  secret?: string;
}

export async function getCallbackEndpoint(): Promise<CallbackEndpoint | null> {
  try {
    return await api<CallbackEndpoint>(PATH, { base: WALLET_BASE });
  } catch (e) {
    if (e instanceof Error && e.message === NOT_REGISTERED_MESSAGE) return null;
    throw e;
  }
}

export function saveCallbackEndpoint(url: string): Promise<SavedCallbackEndpoint> {
  return api<SavedCallbackEndpoint>(PATH, {
    method: "PUT",
    base: WALLET_BASE,
    body: { url },
  });
}