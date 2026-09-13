export function createLatestRequestCoordinator() {
  let generation = 0;
  let controller = null;
  return {
    begin() {
      controller?.abort();
      controller = new AbortController();
      const requestGeneration = ++generation;
      return Object.freeze({
        signal: controller.signal,
        isCurrent: () => requestGeneration === generation
      });
    }
  };
}
