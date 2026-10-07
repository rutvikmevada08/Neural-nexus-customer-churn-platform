import { useCallback, useEffect, useState } from "react";
import { listCustomers } from "../api/client";

/** Loads the customer list and exposes loading / error state plus a local update after a status change. */
export default function useCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCustomers(await listCustomers());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const replaceCustomer = useCallback((updated) => {
    setCustomers((prev) => prev.map((c) => (c.customer_id === updated.customer_id ? updated : c)));
  }, []);

  return { customers, loading, error, refresh, replaceCustomer, ready: !loading && !error };
}
