import { uiStyle } from "@/lib/ui-refresh";
import { configFieldsForSection } from "../config-sections";
import type { AdapterConfigFieldsProps } from "../types";
import {
  DraftInput,
  Field,
  ToggleField,
} from "../../components/agent-config-primitives";
import { ChoosePathButton } from "../../components/PathInstructionsModal";

const inputClass =
  `w-full rounded-md border ${uiStyle("border-border px-2.5 py-1.5 bg-transparent outline-none text-sm font-mono placeholder:text-muted-foreground/40", "field-outline px-2.5 py-1.5 bg-transparent text-sm font-mono")}`;
const instructionsFileHint =
  "Absolute path to a markdown file (e.g. AGENTS.md) that defines this agent's behavior. Prepended to the Antigravity CLI prompt at runtime.";

export function AntigravityLocalConfigFields({
  section,
  isCreate,
  values,
  set,
  config,
  eff,
  mark,
  hideInstructionsFile,
}: AdapterConfigFieldsProps) {
  const mode = isCreate
    ? values!.adapterSchemaValues?.mode ?? ""
    : eff("adapterConfig", "mode", String(config.mode ?? ""));
  const effort = isCreate
    ? values!.thinkingEffort ?? ""
    : eff("adapterConfig", "effort", String(config.effort ?? ""));
  const dangerouslySkipPermissions = isCreate
    ? values!.dangerouslySkipPermissions ?? true
    : eff("adapterConfig", "dangerouslySkipPermissions", config.dangerouslySkipPermissions !== false);
  const sandbox = isCreate
    ? Boolean(values!.adapterSchemaValues?.sandbox)
    : eff("adapterConfig", "sandbox", Boolean(config.sandbox));

  return configFieldsForSection(section, (
    <>
      {!hideInstructionsFile && (
        <Field label="Agent instructions file" hint={instructionsFileHint}>
          <div className="flex items-center gap-2">
            <DraftInput
              value={
                isCreate
                  ? values!.instructionsFilePath ?? ""
                  : eff(
                      "adapterConfig",
                      "instructionsFilePath",
                      String(config.instructionsFilePath ?? ""),
                    )
              }
              onCommit={(v) =>
                isCreate
                  ? set!({ instructionsFilePath: v })
                  : mark("adapterConfig", "instructionsFilePath", v || undefined)
              }
              immediate
              className={inputClass}
              placeholder="/absolute/path/to/AGENTS.md"
            />
            <ChoosePathButton />
          </div>
        </Field>
      )}
      <Field
        configSection="runPolicy"
        label="Reasoning effort"
        hint="Optional --effort level passed to agy (none, low, medium, high, xhigh, max)."
      >
        <select
          className={inputClass}
          value={String(effort)}
          onChange={(e) => {
            const value = e.target.value;
            isCreate
              ? set!({ thinkingEffort: value })
              : mark("adapterConfig", "effort", value || undefined);
          }}
        >
          <option value="">Default</option>
          <option value="none">None</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="xhigh">Extra High (xhigh)</option>
          <option value="max">Max</option>
        </select>
      </Field>
      <Field
        configSection="runPolicy"
        label="Execution mode"
        hint="Passed to agy via --mode (auto, accept-edits, plan). Plan tasks automatically force plan mode."
      >
        <select
          className={inputClass}
          value={String(mode)}
          onChange={(e) => {
            const value = e.target.value;
            if (isCreate) {
              set!({
                adapterSchemaValues: {
                  ...(values?.adapterSchemaValues ?? {}),
                  mode: value || undefined,
                },
              });
            } else {
              mark("adapterConfig", "mode", value || undefined);
            }
          }}
        >
          <option value="">Default</option>
          <option value="auto">Auto</option>
          <option value="accept-edits">Accept edits</option>
          <option value="plan">Plan</option>
        </select>
      </Field>
      <ToggleField
        label="Skip permission prompts"
        hint="Pass --dangerously-skip-permissions for unattended non-interactive runs."
        checked={Boolean(dangerouslySkipPermissions)}
        onChange={(checked) =>
          isCreate
            ? set!({ dangerouslySkipPermissions: checked })
            : mark("adapterConfig", "dangerouslySkipPermissions", checked)
        }
      />
      <ToggleField
        label="Terminal sandbox"
        hint="Pass --sandbox to run agy with terminal restrictions enabled."
        checked={Boolean(sandbox)}
        onChange={(checked) => {
          if (isCreate) {
            set!({
              adapterSchemaValues: {
                ...(values?.adapterSchemaValues ?? {}),
                sandbox: checked,
              },
            });
          } else {
            mark("adapterConfig", "sandbox", checked || undefined);
          }
        }}
      />
    </>
  ));
}
