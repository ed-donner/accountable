import { Pencil, Trash2 } from "lucide-react";
import { memo, useState } from "react";
import { Link } from "react-router";

import { Chip } from "../components/Chip";
import { EmptyState } from "../components/EmptyState";
import { Icon } from "../components/Icon";
import { LoadFailed } from "../components/LoadFailed";
import { useLanguage } from "../lib/language";
import { useToday } from "../lib/useToday";
import type { Texts } from "../texts/en";
import { DeleteActivity } from "./forms/DeleteDialogs";
import { EditActivity, LogActivity } from "./forms/ActivityForm";
import { useTickFollowUp, useTimeline, type About, type RecordKind, type TimelineEntry } from "./queries";

const TYPE_FILLS = {
  call: "bg-sea-green text-midnight",
  email: "bg-marigold text-midnight",
  note: "bg-coral text-midnight",
  stage: "bg-cerulean text-white",
};

export function EntryIcon({ entry }: { entry: Pick<TimelineEntry, "type"> }) {
  const name = entry.type ?? "stage";
  return (
    <span className={`inline-flex size-[30px] flex-none items-center justify-center rounded-full ${TYPE_FILLS[name]}`}>
      <Icon name={name} size={16} />
    </span>
  );
}

/** What an entry says: an activity's own words, or a stage change written from its two keys (G7). */
export function entryText(entry: Pick<TimelineEntry, "description" | "from_stage" | "to_stage">, texts: Texts): string {
  const { stages, timeline } = texts.crm;
  if (entry.from_stage && entry.to_stage) return timeline.stageChange(stages[entry.from_stage], stages[entry.to_stage]);
  return entry.description ?? "";
}

export function aboutPath(about: About) {
  return about.kind === "deal" ? `/deals/${about.id}` : `/contacts/${about.id}`;
}

function FollowUp({ entry, today }: { entry: TimelineEntry; today: string }) {
  const tick = useTickFollowUp();
  const { texts, format } = useLanguage();
  const words = texts.crm.timeline;
  if (!entry.follow_up_date) return null;
  const overdue = !entry.follow_up_done && entry.follow_up_date < today;
  return (
    <label className="mt-1 flex w-fit items-center gap-2 text-[13px] leading-[18px]">
      <input
        type="checkbox"
        className="tick"
        checked={entry.follow_up_done}
        aria-label={(entry.follow_up_done ? words.markNotDone : words.markDone)(entryText(entry, texts))}
        onChange={(event) => tick.mutate({ id: entry.id, done: event.target.checked })}
      />
      <span>{words.followUp}</span>
      <span className="num text-muted">{format.date(entry.follow_up_date)}</span>
      {entry.follow_up_done && <Chip tone="quiet">{words.done}</Chip>}
      {overdue && <Chip tone="alert">{words.overdue}</Chip>}
    </label>
  );
}

type EntryProps = {
  entry: TimelineEntry;
  today: string;
  onEdit: (entry: TimelineEntry) => void;
  onDelete: (entry: TimelineEntry) => void;
};

/** Memoized, so Show more draws only the new entries rather than every one already showing. */
const Entry = memo(function Entry({ entry, today, onEdit, onDelete }: EntryProps) {
  const { texts, format } = useLanguage();
  const words = texts.crm.timeline;
  const text = entryText(entry, texts);
  return (
    <li className="flex gap-3 py-2.5" data-testid="timeline-entry">
      <EntryIcon entry={entry} />
      <div className="min-w-0 flex-1">
        <p className="font-medium whitespace-pre-wrap">{text}</p>
        <p className="flex flex-wrap items-center gap-x-3 text-[13px] leading-[18px] text-muted">
          <span>{texts.crm.activityTypes[entry.type ?? "stage"]}</span>
          <span>
            <span className="num text-[12px]">{format.dateTime(entry.at)}</span>
            {entry.created_by && words.by(entry.created_by.name)}
          </span>
          <Link to={aboutPath(entry.about)} className="link">
            {entry.about.name}
          </Link>
        </p>
        <FollowUp entry={entry} today={today} />
      </div>
      {entry.kind === "activity" && (
        <div className="flex-none whitespace-nowrap">
          <button type="button" className="icon-btn" aria-label={words.edit(text)} onClick={() => onEdit(entry)}>
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" aria-label={words.delete(text)} onClick={() => onDelete(entry)}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
});

type Props = {
  kind: RecordKind;
  id: number;
  /** Where Log activity saves to. Organizations have no button of their own. */
  logTo?: { contact_id: number } | { deal_id: number };
  empty: string;
};

export function Timeline({ kind, id, logTo, empty }: Props) {
  const timeline = useTimeline(kind, id);
  const today = useToday();
  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState<TimelineEntry | null>(null);
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null);
  const { texts } = useLanguage();
  const words = texts.crm.timeline;

  // A page can repeat an entry for a moment if the list shifted before it was read.
  const all = timeline.data?.pages.flatMap((page) => page.entries) ?? [];
  const entries = [...new Map(all.map((entry) => [`${entry.kind}-${entry.id}`, entry])).values()];

  return (
    <section aria-label={words.title} className="panel px-[18px] py-4">
      <div className="flex items-center justify-between gap-3">
        <h2>{words.title}</h2>
        {logTo && (
          <button type="button" className="btn btn-primary" onClick={() => setLogging(true)}>
            {words.logActivity}
          </button>
        )}
      </div>

      {timeline.data && entries.length === 0 && <EmptyState message={empty} />}
      <LoadFailed
        keeping={timeline.data !== undefined}
        error={timeline.isFetchNextPageError ? null : timeline.error}
        onRetry={() => timeline.refetch()}
      />

      <ul className="mt-1">
        {entries.map((entry) => (
          <Entry
            key={`${entry.kind}-${entry.id}`}
            entry={entry}
            today={today}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        ))}
      </ul>

      {timeline.hasNextPage && (
        <div className="mt-2 flex flex-col items-center gap-1.5">
          {timeline.isFetchNextPageError && (
            <p role="alert" className="text-[13px] leading-[18px] text-muted">
              {words.loadMoreFailed}
            </p>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            disabled={timeline.isFetchingNextPage}
            onClick={() => timeline.fetchNextPage()}
          >
            {words.showMore}
          </button>
        </div>
      )}

      {logging && logTo && <LogActivity link={logTo} onClose={() => setLogging(false)} />}
      {editing && <EditActivity entry={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteActivity id={deleting.id} description={entryText(deleting, texts)} onClose={() => setDeleting(null)} />
      )}
    </section>
  );
}
