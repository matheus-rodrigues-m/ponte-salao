"use client";

import { Store } from "lucide-react";
import { useState } from "react";
import { CheckinSheet } from "@/components/cliente/CheckinSheet";
import { Button } from "@/components/ui/Button";
import type { BenefitType } from "@/lib/db/types";

/** "Fazer check-in" na página do restaurante (SPEC.md R16): sem convite, ou com o benefício já salvo. */
export function RestaurantCheckin(props: {
  customerId: string;
  restaurantId: string;
  restaurantName: string;
  dailyWord: string;
  savedBenefit?: { type: BenefitType; label: string };
  /** "secondary" quando há um convite ainda não salvo: o primário da tela passa a ser "Ver convite". */
  variant?: "primary" | "secondary";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={props.variant ?? "primary"} icon={Store} onClick={() => setOpen(true)} className="w-full">
        Fazer check-in
      </Button>
      <CheckinSheet
        open={open}
        onClose={() => setOpen(false)}
        customerId={props.customerId}
        restaurantId={props.restaurantId}
        restaurantName={props.restaurantName}
        benefit={props.savedBenefit}
        dailyWord={props.dailyWord}
      />
    </>
  );
}
