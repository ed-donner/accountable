import { useEffect } from "react";
import { toast } from "sonner";

import { useLanguage } from "../../lib/language";

type Read = { data: unknown; isError: boolean; isFetching: boolean };

/**
 * A form that can't read what it needs closes and says so. Left open, a failed
 * list would look like an empty one, and invite adding a record that already exists.
 */
export function useCloseIfUnreadable(reads: Read[], onClose: () => void) {
  const failed = reads.some((read) => read.data === undefined && read.isError && !read.isFetching);
  const { texts } = useLanguage();
  const message = texts.errors.formUnreadable;

  useEffect(() => {
    if (!failed) return;
    toast.error(message, { id: "form-unreadable" });
    onClose();
  }, [failed, onClose, message]);
}
