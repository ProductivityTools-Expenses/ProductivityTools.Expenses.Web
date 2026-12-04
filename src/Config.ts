export const clientScope = "openid profile ProductivityTools.Meetings.API";

export type EnvironmentKey = "prod" | "dev";

export type Config = {
  pathBase: string;
};

export const ENVIRONMENTS: Record<EnvironmentKey, { label: string; pathBase: string }> = {
  prod: {
    label: "PROD",
    pathBase: "https://expenses-api.productivitytools.top",
  },
  dev: {
    label: "DEV",
    pathBase: "http://localhost:5232",
  },
};

const STORAGE_KEY = "pt.expenses.env";

const defaultEnv: EnvironmentKey =
  process.env.NODE_ENV === "development" ? "dev" : "prod";

export function getEnvironment(): EnvironmentKey {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dev" || saved === "prod") return saved;
  } catch {
    // ignore storage errors
  }
  return defaultEnv;
}

export function setEnvironment(env: EnvironmentKey): void {
  try {
    localStorage.setItem(STORAGE_KEY, env);
  } catch {
    // ignore storage errors
  }
}

export const config: Config = {
  get pathBase() {
    return ENVIRONMENTS[getEnvironment()].pathBase;
  },
};
