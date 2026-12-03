"use client";

import type { SupportedScopeSlug } from "@/features/emissions/builders";
import type { AllScopeStates } from "./form-state-helpers";
import { CombustionFields } from "./forms/combustion-fields";
import { ElectricityFields } from "./forms/electricity-fields";
import { GreenTreeFields } from "./forms/green-tree-fields";
import { LeakFields } from "./forms/leak-fields";
import { ProcessFields } from "./forms/process-fields";
import { SteamFields } from "./forms/steam-fields";
import type { WorkspaceOptions } from "./types";

interface ScopeFormFieldsRouterProps {
  scopeSlug: SupportedScopeSlug;
  options: WorkspaceOptions;
  states: AllScopeStates;
  editMode: boolean;
  onChange: (updater: (prev: AllScopeStates | null) => AllScopeStates | null) => void;
}

export function ScopeFormFieldsRouter({
  scopeSlug,
  options,
  states,
  editMode,
  onChange,
}: ScopeFormFieldsRouterProps) {
  if (scopeSlug === "nguon-co-dinh" || scopeSlug === "nguon-di-dong") {
    return (
      <CombustionFields
        options={options}
        state={states.combustion}
        editMode={editMode}
        onChange={(combustion) =>
          onChange((prev) => (prev ? { ...prev, combustion } : prev))
        }
      />
    );
  }
  if (scopeSlug === "nguon-ro-ri") {
    return (
      <LeakFields
        options={options}
        state={states.leak}
        editMode={editMode}
        onChange={(leak) =>
          onChange((prev) => (prev ? { ...prev, leak } : prev))
        }
      />
    );
  }
  if (scopeSlug === "phat-thai-tu-qua-trinh-san-xuat") {
    return (
      <ProcessFields
        options={options}
        state={states.process}
        editMode={editMode}
        onChange={(process) =>
          onChange((prev) => (prev ? { ...prev, process } : prev))
        }
      />
    );
  }
  if (scopeSlug === "phat-thai-gian-tiep-dien") {
    return (
      <ElectricityFields
        options={options}
        state={states.electricity}
        editMode={editMode}
        onChange={(electricity) =>
          onChange((prev) => (prev ? { ...prev, electricity } : prev))
        }
      />
    );
  }
  if (scopeSlug === "phat-thai-gian-tiep-hoi") {
    return (
      <SteamFields
        options={options}
        state={states.steam}
        editMode={editMode}
        onChange={(steam) =>
          onChange((prev) => (prev ? { ...prev, steam } : prev))
        }
      />
    );
  }
  return (
    <GreenTreeFields
      options={options}
      state={states.greenTree}
      editMode={editMode}
      onChange={(greenTree) =>
        onChange((prev) => (prev ? { ...prev, greenTree } : prev))
      }
    />
  );
}
