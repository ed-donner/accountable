import { memo, type KeyboardEvent, type PointerEvent } from "react";
import { Link } from "react-router";

import { Chip } from "../../components/Chip";
import { useLanguage } from "../../lib/language";
import { isLate } from "../deals";
import type { Deal } from "../queries";

export const CARD_CLASS = "block flex-none rounded-card px-[13px] py-3";

function background(late: boolean) {
  return late ? "bg-late-tint" : "bg-panel";
}

function Line({ text, muted }: { text: string; muted?: boolean }) {
  return (
    <div title={text} className={`truncate ${muted ? "text-[13px] leading-[18px] text-muted" : "mt-1 font-semibold"}`}>
      {text}
    </div>
  );
}

/** Reads the language itself, so the memoized cards still follow a switch. */
function CardContent({ deal, late }: { deal: Deal; late: boolean }) {
  const { texts, format } = useLanguage();
  return (
    <>
      <div className="num flex items-center justify-between text-[19px] leading-[26px] font-medium tracking-[-0.02em]">
        <span>{format.money(deal.value)}</span>
        {late && (
          <span className="flex font-sans">
            <Chip tone="alert">{texts.crm.pipeline.late}</Chip>
          </span>
        )}
      </div>
      <Line text={deal.name} />
      <Line text={deal.organization_name ?? texts.shell.none} muted />
      <Line text={deal.main_contact_name ?? texts.shell.none} muted />
      <div className="num mt-1.5 flex justify-between text-[12px] leading-[18px] text-muted">
        <span>{format.percent(deal.probability)}</span>
        <span>{format.date(deal.close_date)}</span>
      </div>
    </>
  );
}

/** How a press or a key on a card picks it up. The board hands every card the same pair. */
export type PickUpListeners = {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

type CardProps = {
  deal: Deal;
  today: string;
  /** The card being dragged keeps its place in the list, unseen, until it lands. */
  dragging: boolean;
  landed: boolean;
  /** Pixels up or down, while another card is dragged. */
  offset: number;
  pickUp: PickUpListeners;
};

function sameCard(a: CardProps, b: CardProps) {
  // Only what's shown counts, and the pick-up listeners, which stay the same. A
  // drop renumbers its column, and that shouldn't redraw every card in it.
  return (
    a.pickUp === b.pickUp &&
    a.today === b.today &&
    a.dragging === b.dragging &&
    a.landed === b.landed &&
    a.offset === b.offset &&
    a.deal.id === b.deal.id &&
    a.deal.value === b.deal.value &&
    a.deal.name === b.deal.name &&
    a.deal.organization_name === b.deal.organization_name &&
    a.deal.main_contact_name === b.deal.main_contact_name &&
    a.deal.probability === b.deal.probability &&
    a.deal.close_date === b.deal.close_date &&
    a.deal.stage === b.deal.stage
  );
}

export const DealCard = memo(function DealCard({ deal, today, dragging, landed, offset, pickUp }: CardProps) {
  const late = isLate(deal, today);
  const { texts } = useLanguage();
  return (
    <Link
      to={`/deals/${deal.id}`}
      onPointerDown={pickUp.onPointerDown}
      onKeyDown={pickUp.onKeyDown}
      draggable={false}
      data-deal-id={deal.id}
      data-testid="deal-card"
      data-deal={deal.name}
      aria-roledescription={texts.crm.pipeline.draggable}
      aria-describedby="board-instructions"
      title={texts.crm.pipeline.card(deal.name, deal.organization_name)}
      style={offset ? { transform: `translateY(${offset}px)` } : undefined}
      className={`${CARD_CLASS} ${background(late)} cursor-grab ${dragging ? "opacity-0" : ""} ${landed ? "animate-settle" : ""}`}
    >
      <CardContent deal={deal} late={late} />
    </Link>
  );
}, sameCard);

/** What follows the pointer. A dragged card lifts with a soft shadow. */
export function DealCardLifted({ deal, today }: { deal: Deal; today: string }) {
  const late = isLate(deal, today);
  return (
    <div className={`${CARD_CLASS} ${background(late)} cursor-grabbing shadow-(--shadow-lift)`}>
      <CardContent deal={deal} late={late} />
    </div>
  );
}
