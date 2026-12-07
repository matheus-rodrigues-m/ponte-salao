import { Suspense } from "react";
import { BottomNav, BottomNavPlaceholder } from "@/components/cliente/BottomNav";

export default function CustomerLayout({ children }: LayoutProps<"/cliente/[customerId]">) {
  return (
    <>
      <main className="flex flex-1 flex-col">{children}</main>
      <Suspense fallback={<BottomNavPlaceholder />}>
        <BottomNav />
      </Suspense>
    </>
  );
}
