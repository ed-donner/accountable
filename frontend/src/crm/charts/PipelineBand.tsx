import { Link } from "react-router";

import { useLanguage } from "../../lib/language";
import type { Dashboard } from "../queries";
import { STAGE_COLORS } from "./stageColors";

export function PipelineBand({ stages }: { stages: Dashboard["band"] }) {
  const anyValue = stages.some((stage) => stage.value > 0);
  const { texts, format } = useLanguage();
  const words = texts.crm.dashboard;
  return (
    <Link
      to="/pipeline"
      aria-label={words.openThePipeline}
      className="flex h-[76px] min-w-0 gap-0.5"
      data-testid="pipeline-band"
    >
      {stages.map((stage) => {
        const { fill, ink } = STAGE_COLORS[stage.stage];
        return (
          <div
            key={stage.stage}
            data-testid={`band-${stage.stage}`}
            style={{ flex: `${anyValue ? stage.value : 1} 1 0`, background: fill, color: ink }}
            className="min-w-[104px] rounded-sm px-2.5 py-2 first:rounded-l-[10px] last:rounded-r-[10px]"
          >
            <div className="text-[14px] leading-[18px] font-semibold">{texts.crm.stages[stage.stage]}</div>
            <div className="num text-[15px] leading-5 font-medium">{format.money(stage.value)}</div>
            <div className="text-[13px] leading-[18px] font-medium">{words.bandDeals(stage.count)}</div>
          </div>
        );
      })}
    </Link>
  );
}
