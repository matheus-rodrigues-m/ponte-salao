import { PartnerShell } from "@/components/restaurante/PartnerShell";

export default function RestaurantLayout({ children }: LayoutProps<"/restaurante">) {
  return <PartnerShell>{children}</PartnerShell>;
}
