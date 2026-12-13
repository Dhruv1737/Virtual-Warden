import Header from "@/components/layout/Header.js";

export default function AppLayout({ children }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}