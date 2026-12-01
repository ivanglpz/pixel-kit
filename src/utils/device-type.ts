export type DeviceType = "desktop" | "mobile";

const DESKTOP_QUERY = "(pointer: fine) and (min-width: 1024px)";

export function currentDeviceType(): DeviceType {
  return window.matchMedia(DESKTOP_QUERY).matches ? "desktop" : "mobile";
}
