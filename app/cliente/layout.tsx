import { PhoneFrame } from "@/components/cliente/PhoneFrame";

export default function ClientLayout({ children }: LayoutProps<"/cliente">) {
  return <PhoneFrame>{children}</PhoneFrame>;
}
