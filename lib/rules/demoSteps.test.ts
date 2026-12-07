import { describe, expect, it } from "vitest";
import type { CampaignStatus } from "@/lib/db/types";
import { buildDemoSteps, type DemoProgress } from "./demoSteps";

const SEED = "seed-id";
const LIVE = "live-id";

function progress(status: CampaignStatus | null, liveRedeemedCount = 0): DemoProgress {
  return {
    live: status ? { id: LIVE, status } : null,
    seedCampaignId: SEED,
    liveRedeemedCount,
  };
}

const states = (p: DemoProgress | null) => buildDemoSteps(p).map((s) => s.state);

describe("buildDemoSteps", () => {
  it("sempre devolve 5 passos numerados e só um próximo (ou nenhum feito além do último)", () => {
    const steps = buildDemoSteps(progress(null));
    expect(steps.map((s) => s.n)).toEqual([1, 2, 3, 4, 5]);
    expect(steps.filter((s) => s.state === "current")).toHaveLength(1);
  });

  it("sem campanha ao vivo: passo 1 é o próximo e os passos 2 e 3 pedem o passo 1", () => {
    const steps = buildDemoSteps(progress(null));
    expect(states(progress(null))).toEqual(["current", "todo", "todo", "todo", "todo"]);
    expect(steps[0].href).toBe("/restaurante/campanhas/nova");
    expect(steps[1].href).toBe("/restaurante");
    expect(steps[1].hint).toMatch(/passo 1/);
    expect(steps[2].hint).toMatch(/passo 1/);
  });

  it("sem campanha enviada, o resultado leva à campanha simulada do seed", () => {
    const steps = buildDemoSteps(progress(null));
    expect(steps[4].href).toBe(`/restaurante/campanhas/${SEED}`);
    expect(steps[4].hint).toMatch(/simulado/);
  });

  it("rascunho ou gerando: passo 2 é o próximo, com link direto para a campanha", () => {
    for (const status of ["draft", "generating"] as const) {
      const steps = buildDemoSteps(progress(status));
      expect(steps.map((s) => s.state)).toEqual(["done", "current", "todo", "todo", "todo"]);
      expect(steps[1].href).toBe(`/restaurante/campanhas/${LIVE}`);
      expect(steps[1].hint).toBeUndefined();
    }
  });

  it("pronta pra enviar: passo 3 é o próximo", () => {
    expect(states(progress("ready"))).toEqual(["done", "done", "current", "todo", "todo"]);
  });

  it("enviada sem check-in: passo 4 é o próximo e o resultado já é o da campanha ao vivo", () => {
    const steps = buildDemoSteps(progress("sent"));
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "done", "current", "todo"]);
    expect(steps[3].href).toBe("/cliente");
    expect(steps[3].hint).toBeUndefined();
    expect(steps[4].href).toBe(`/restaurante/campanhas/${LIVE}`);
    expect(steps[4].hint).toBeUndefined();
  });

  it("enviada com check-in: passo 5 é o próximo", () => {
    expect(states(progress("sent", 1))).toEqual(["done", "done", "done", "done", "current"]);
  });

  it("check-in só conta com a campanha enviada", () => {
    expect(states(progress("ready", 3))[3]).toBe("todo");
  });

  it("sem dados (falha na leitura): links fixos e passo 1 como próximo", () => {
    const steps = buildDemoSteps(null);
    expect(steps.map((s) => s.state)).toEqual(["current", "todo", "todo", "todo", "todo"]);
    expect(steps[1].href).toBe("/restaurante");
    expect(steps[4].href).toBe("/restaurante");
  });
});
