type TestPool = {
  query: (...args: unknown[]) => Promise<unknown>;
  connect: (...args: unknown[]) => Promise<unknown>;
};

export function getDatabasePool() {
  return (globalThis as typeof globalThis & { saylaniDatabasePool: TestPool }).saylaniDatabasePool as never;
}
