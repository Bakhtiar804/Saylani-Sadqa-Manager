type TestAccount = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  cityId: string | null;
};

export async function isCurrentLoginSession(session: { userId: string; role: string; cityId: string | null }) {
  const account = (globalThis as typeof globalThis & { __mobileCurrentAccount?: { id: string; role: string; cityId: string | null; active: boolean } }).__mobileCurrentAccount;
  return Boolean(account && account.active && account.id === session.userId && account.role === session.role && account.cityId === session.cityId);
}

export async function findLoginAccountByEmail(email: string): Promise<TestAccount | null> {
  const account = (globalThis as typeof globalThis & { __mobileTestAccount: TestAccount | null }).__mobileTestAccount;
  return account?.email.toLowerCase() === email.toLowerCase() ? account : null;
}
