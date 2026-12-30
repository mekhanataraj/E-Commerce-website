import { useContext } from "react";
import { LuxeContext } from "../context/LuxeContext";

export function useLuxe() {
  const ctx = useContext(LuxeContext);
  if (!ctx) {
    throw new Error("useLuxe must be used inside LuxeProvider");
  }
  return ctx;
}
