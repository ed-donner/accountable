import { Link } from "react-router";

import { useLanguage } from "../lib/language";
import { PageHeader } from "./PageHeader";

type Missing = "page" | "organization" | "contact" | "deal";

/** What's missing, and the section to go back to. A missing page goes back to the Dashboard (N4). */
export function MissingRecord({ kind, to }: { kind: Missing; to: string }) {
  const { texts } = useLanguage();
  return (
    <>
      <PageHeader title={texts.shell.missing[kind]} />
      <div className="px-6">
        <Link to={to} className="link">
          {texts.shell.backTo[kind]}
        </Link>
      </div>
    </>
  );
}
