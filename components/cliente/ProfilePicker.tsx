"use client";

import Link from "next/link";
import { ChevronRight, CircleDashed, History, MailOpen, UserRound, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ClientProfile } from "@/lib/data/client";
import { formatKm } from "@/lib/format";
import { PROFILE_LABEL_ORDER, PROFILE_LABEL_TEXT, type ProfileLabel } from "@/lib/rules/customerView";

/**
 * Escolha de perfil (SPEC.md §3, /cliente). Filtro por etiqueta em chips (3 opções; a 4ª, "Convite antigo", só com campanha anterior enviada)
 * e lista paginada de 12 em 12, para não despejar 300 perfis de uma vez.
 */

const PAGE_SIZE = 12;

const LABEL_STYLE: Record<ProfileLabel, { tone: BadgeTone; icon: LucideIcon }> = {
  invited: { tone: "info", icon: MailOpen },
  control: { tone: "neutral", icon: Users },
  outside: { tone: "neutral", icon: CircleDashed },
  old_invite: { tone: "warning", icon: History },
};

const EMPTY_TEXT: Record<ProfileLabel, string> = {
  invited:
    "Ninguém recebeu convite ainda. No painel do restaurante, crie uma campanha, gere os convites e aprove o envio.",
  control: "O grupo de comparação aparece depois que uma campanha é enviada.",
  outside: "Todos os perfis estão numa campanha enviada.",
  old_invite: "Nenhum convite de campanha anterior.",
};

export function ProfileLabelBadge({ label }: { label: ProfileLabel }) {
  const { tone, icon } = LABEL_STYLE[label];
  return (
    <Badge tone={tone} icon={icon}>
      {PROFILE_LABEL_TEXT[label]}
    </Badge>
  );
}

export function ProfilePicker({ profiles }: { profiles: ClientProfile[] }) {
  const counts = Object.fromEntries(
    PROFILE_LABEL_ORDER.map((label) => [label, profiles.filter((p) => p.label === label).length]),
  ) as Record<ProfileLabel, number>;

  const [label, setLabel] = useState<ProfileLabel>(
    PROFILE_LABEL_ORDER.find((l) => counts[l] > 0) ?? "invited",
  );
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = profiles.filter((p) => p.label === label);
  const shown = filtered.slice(0, visible);

  return (
    <div className="flex flex-col gap-5">
      <ChipGroup
        name="profile-label"
        legend="Mostrar perfis"
        options={PROFILE_LABEL_ORDER
          // "Convite antigo" só aparece quando há mais de uma campanha enviada.
          .filter((l) => l !== "old_invite" || counts[l] > 0)
          .map((l) => ({ value: l, label: `${PROFILE_LABEL_TEXT[l]} (${counts[l]})` }))}
        value={label}
        onChange={(value) => {
          setLabel(value);
          setVisible(PAGE_SIZE);
        }}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="Nenhum perfil aqui"
          description={EMPTY_TEXT[label]}
          action={
            label !== "invited" && counts.invited > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setLabel("invited");
                  setVisible(PAGE_SIZE);
                }}
              >
                Ver perfis com convite
              </Button>
            ) : (
              <ButtonLink href="/restaurante" variant="secondary">
                Ir ao painel do restaurante
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          <p className="text-body-sm text-grey-600" aria-live="polite">
            Mostrando {shown.length} de {filtered.length}
          </p>
          <ul className="flex flex-col gap-3">
            {shown.map((profile) => (
              <li key={profile.id}>
                <ProfileCard profile={profile} />
              </li>
            ))}
          </ul>
          {shown.length < filtered.length && (
            <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Mostrar mais
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function ProfileCard({ profile }: { profile: ClientProfile }) {
  return (
    <Link
      href={`/cliente/${profile.id}`}
      className="flex min-h-12 items-center gap-3 rounded-md border border-grey-200 bg-white p-4 transition-colors duration-120 ease-standard hover:bg-grey-100"
    >
      <span
        aria-hidden="true"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-grey-100 text-grey-800"
      >
        <UserRound size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-title-sm text-grey-800">{profile.nickname}</span>
        <span className="truncate text-body-sm text-grey-600">
          Mora a {formatKm(profile.distanceKm)}
          {profile.favoriteDish && ` · Pede ${profile.favoriteDish.toLocaleLowerCase("pt-BR")}`}
        </span>
        <span>
          <ProfileLabelBadge label={profile.label} />
        </span>
      </span>
      <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-grey-600" />
    </Link>
  );
}
