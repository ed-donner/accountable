import { Chip, type ChipTone } from "../components/Chip";
import { useLanguage } from "../lib/language";
import type { Stage, Status } from "./queries";

const STAGE_TONES: Record<Stage, ChipTone> = {
  new: "seaGreen",
  qualified: "marigold",
  proposal: "coral",
  negotiation: "info",
  won: "won",
  lost: "alert",
};

const STATUS_TONES: Record<Status, ChipTone> = {
  customer: "seaGreen",
  qualified: "marigold",
  lead: "coral",
};

export function StageChip({ stage }: { stage: Stage }) {
  const { texts } = useLanguage();
  return <Chip tone={STAGE_TONES[stage]}>{texts.crm.stages[stage]}</Chip>;
}

export function StatusChip({ status }: { status: Status }) {
  const { texts } = useLanguage();
  return <Chip tone={STATUS_TONES[status]}>{texts.crm.statuses[status]}</Chip>;
}
