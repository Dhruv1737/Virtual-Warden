import Header from "@/components/layout/Header.js";
import { requirePageUser } from "@/lib/auth/pageGuards.js";

export default async function AppLayout({ children }) {
  const user = await requirePageUser();

  return (
    <>
      <Header user={user} />
      {children}
    </>
  );
}