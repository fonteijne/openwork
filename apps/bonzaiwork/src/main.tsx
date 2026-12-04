import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { App } from "./app";
import { BackendProvider } from "./backend/context";
import { createBackend } from "./backend/select";
import { ToastProvider } from "./components/ui/toast";
import { copy } from "./copy";
import { applyNativeAppName } from "./lib/native-app-name";
import { watchErrors } from "./lib/recent-errors";
import { watchRouteHistory } from "./lib/router";
import { applyTheme, watchSystemTheme } from "./lib/theme";
// Variable Manrope, split by unicode range: only the Latin file downloads.
import "@fontsource-variable/manrope/wght.css";
import "./styles.css";

watchErrors();
// Before the backend loads, so "OpenWork" stays in the macOS menu bar as briefly as possible.
void applyNativeAppName(copy.appName);
applyTheme();
watchSystemTheme();
// ⌘[ / ⌘] walk an in-app route stack: Electron has no browser chrome (brief §4).
watchRouteHistory();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: true },
    mutations: { retry: 0 },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

void createBackend().then(
  (backend) => {
    createRoot(root).render(
      <StrictMode>
        <BackendProvider backend={backend}>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <App />
            </ToastProvider>
          </QueryClientProvider>
        </BackendProvider>
      </StrictMode>,
    );
  },
  (failure: unknown) => {
    root.textContent = failure instanceof Error ? failure.message : String(failure);
  },
)
  // Once more when the backend is up or gave up. A Dock click or second launch during startup can open
  // this window before upstream names the app "OpenWork" (main.mjs, whenReady). The backend normally
  // settles seconds after that rename, but that is timing, not a guarantee: in the rare case it settles
  // first, the menu bar keeps "OpenWork" until the next reload or launch.
  .finally(() => applyNativeAppName(copy.appName));
