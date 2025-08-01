import { useSearchParams } from "react-router-dom";
import { useMemo } from "react";

export const useRentalDebug = (): boolean => {
  const [searchParams] = useSearchParams();
  const isRentalDebug = useMemo(() => {
    return searchParams.get("rental-debug") === "true";
  }, [searchParams]);

  return isRentalDebug;
};
