export function watchPixelRatio(onChange: () => void): () => void {
  const cell: { current: () => void } = { current: () => undefined };

  const arm = () => {
    const query = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    );
    const handleChange = () => {
      onChange();
      arm();
    };
    query.addEventListener("change", handleChange, { once: true });
    cell.current = () => query.removeEventListener("change", handleChange);
  };

  arm();
  return () => cell.current();
}
