import { useEffect, useState } from "react";

const INVALID_FLASH_MS = 600;

interface InvalidFlash {
  readonly isInvalid: boolean;
  readonly flash: () => void;
}

export function useInvalidFlash(): InvalidFlash {
  const [isInvalid, setIsInvalid] = useState(false);

  const flash = () => setIsInvalid(true);

  useEffect(() => {
    if (!isInvalid) return;
    const timeout = setTimeout(() => setIsInvalid(false), INVALID_FLASH_MS);
    return () => clearTimeout(timeout);
  }, [isInvalid]);

  return { isInvalid, flash };
}
