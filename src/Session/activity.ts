export type ActivityLevel = "pending" | "success" | "error";

export interface ActivityMessage {
  level: ActivityLevel;
  text: string;
  at: number;
}

type Listener = (msg: ActivityMessage) => void;

const listeners = new Set<Listener>();
let last: ActivityMessage | null = null;

export function report(message: { level: ActivityLevel; text: string }) {
  last = { ...message, at: Date.now() };
  listeners.forEach((fn) => fn(last!));
}

export function subscribe(fn: Listener) {
  listeners.add(fn);
  if (last) fn(last);
  return () => {
    listeners.delete(fn);
  };
}

export async function track<T>(
  promise: Promise<T>,
  pendingText: string,
  successText: string
): Promise<T> {
  report({ level: "pending", text: pendingText });
  try {
    const result = await promise;
    report({ level: "success", text: successText });
    return result;
  } catch (err: any) {
    const serverMsg = err?.response?.data?.message;
    const msg = serverMsg
      ? `${err?.message || "Request failed"} (${serverMsg})`
      : err?.message ?? String(err);
    report({ level: "error", text: msg });
    throw err;
  }
}
