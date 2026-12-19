import { useState } from "react";

import { useRefreshToday } from "~/backend/queries";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { errorText } from "~/lib/errors";

/** One busy flag; a failure is a toast in the server's own sentence. */
export function useTodayAction() {
  const refresh = useRefreshToday();
  const [busy, setBusy] = useState(false);
  const act = async (task: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      if (done) toast(done);
      await refresh();
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setBusy(false);
    }
  };
  return { busy, act };
}
