import { useState, useEffect, useCallback } from "react";
import { errorMessage } from "../utils/errors";

// Common hook for loading data: { data, loading, error, reload }
// fetcher is called again only when deps change.
// error is a translation key (or [key, params]); the component shows it with t(error).
export default function useFetch(fetcher, deps) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // ignore protects from old responses: if the request is not actual anymore,
    // its result does not go to the state
    let ignore = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetcher()
      .then((data) => {
        if (!ignore) setState({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (!ignore)
          setState({ data: null, loading: false, error: errorMessage(err) });
      });

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { ...state, reload };
}
