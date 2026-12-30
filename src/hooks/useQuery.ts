import { useEffect, useState } from 'react';

interface QueryState<T> {
  loading: boolean;
  data: T | null;
  error: Error | null;
}

export function useQuery<T>(query: () => Promise<T>): QueryState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;

    async function runQuery() {
      setLoading(true);
      setError(null);

      try {
        const result = await query();
        if (active) setData(result);
      } catch (queryError) {
        if (active) {
          setError(
            queryError instanceof Error
              ? queryError
              : new Error('Gegevens laden is mislukt.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void runQuery();

    return () => {
      active = false;
    };
  }, [query]);

  return { data, loading, error };
}
