import { Suspense } from "react";
import { PhoneFrame } from "@/components/cliente/PhoneFrame";
import { DemoGuide, DemoGuideSkeleton } from "@/components/ui/DemoGuide";

export default function ClientLayout({ children }: LayoutProps<"/cliente">) {
  return (
    <PhoneFrame
      aside={
        <Suspense fallback={<DemoGuideSkeleton variant="compact" />}>
          <DemoGuide variant="compact" />
        </Suspense>
      }
    >
      {children}
    </PhoneFrame>
  );
}
