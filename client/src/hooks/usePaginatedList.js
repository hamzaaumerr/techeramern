import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../services/apiClient";

function useDebouncedCallback(fn, delay = 350) {
  const timer = useRef();
  return useCallback(
    (...args) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => fn(...args), delay);
    },
    [fn, delay]
  );
}

export default function usePaginatedList({
  url,
  initialPage = 1,
  initialLimit = 10,
  initialFilters = {},
  mapResponse,
}) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Prevent NaN total pages
  const totalPages = useMemo(() => {
    const safeTotal = Number.isFinite(total) ? total : 0;
    const safeLimit = Number(limit) || 1;
    return Math.max(1, Math.ceil(safeTotal / safeLimit));
  }, [total, limit]);

  const params = useMemo(() => {
    const p = { page, limit };

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) {
        p[key] = value;
      }
    });

    return p;
  }, [page, limit, filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await api.get(url, params);

      if (mapResponse) {
        const mapped = mapResponse(res.data);
        setItems(mapped.items || []);
        setTotal(mapped.total ?? (mapped.items?.length || 0));
      } else {
        if (Array.isArray(res.data)) {
          setItems(res.data);
          setTotal(res.data.length);
        } else {
          setItems(res.data.items || []);
          setTotal(
            Number.isFinite(res.data.total)
              ? res.data.total
              : res.data.items?.length || 0
          );
        }
      }
    } catch (err) {
      setError(err);
      console.error("PaginatedList Error:", err);
    } finally {
      setLoading(false);
    }
  }, [url, params, mapResponse]);

  const debouncedLoad = useDebouncedCallback(load, 350);

  useEffect(() => {
    // Use debounced load only when filters exist
    if (Object.keys(filters).length > 0) debouncedLoad();
    else load();
  }, [load, debouncedLoad, filters, page, limit]);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  return {
    items,
    total,
    page,
    setPage,
    limit,
    setLimit,
    filters,
    setFilter,
    setFilters,
    loading,
    error,
    totalPages,
    reload: load,
  };
}