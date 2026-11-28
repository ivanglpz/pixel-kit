interface WatchCell {
  stop: () => void;
}

export function watchPixelRatio(onChange: () => void): () => void {
  // Único punto mutable del observador: cómo soltar la consulta vigente.
  const cell: WatchCell = { stop: () => undefined };

  const arm = () => {
    const query = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    );
    const handleChange = () => {
      onChange();
      arm();
    };
    query.addEventListener("change", handleChange, { once: true });
    cell.stop = () => query.removeEventListener("change", handleChange);
  };

  arm();
  return () => cell.stop();
}
