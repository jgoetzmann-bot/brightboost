import { useContext, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AuthContext } from "@/contexts/AuthContext";
import { useApi } from "@/services/api";
import {
  validMachine,
  validCard,
  type Pair,
  type Card,
} from "@shared/progression/workshop";

type Draft = Card | Pair;
type Props<T extends Draft> = {
  value: T;
  restore: (value: T) => void;
  canSave?: boolean;
};
type Remote = ReturnType<typeof useApi>;
async function findCourse(api: Remote | undefined, band: string) {
  const courses = (await api?.get("/student/courses")) as
    | { courseId: string; gradeBand?: string }[]
    | undefined;
  return (
    courses?.find((c) => c.gradeBand === band)?.courseId ??
    courses?.find((c) => !c.gradeBand)?.courseId
  );
}
export function WorkshopSave<T extends Draft>(props: Props<T>) {
  const auth = useContext(AuthContext);
  if (
    auth?.token &&
    auth.user?.role === "student" &&
    auth.token !== "mock-token-for-mvp"
  ) {
    return (
      <StudentSave
        key={auth.user.id + "." + props.value.band}
        owner={auth.user.id}
        {...props}
      />
    );
  }
  return <SaveControls key={props.value.band} {...props} />;
}
function StudentSave<T extends Draft>(props: Props<T> & { owner: string }) {
  const api = useApi();
  return <SaveControls {...props} api={api} />;
}

function SaveControls<T extends Draft>({
  value,
  restore,
  canSave = true,
  owner,
  api,
}: Props<T> & { owner?: string; api?: Remote }) {
  const { t } = useTranslation();
  const kind = "thought" in value ? "coach_card" : "gear_pair";
  const valid = kind === "coach_card" ? validCard : validMachine;
  const key = ["bb.work", kind, value.band, owner ?? "guest"].join(".");
  const storage = () => (owner ? localStorage : sessionStorage);
  const [last, setLast] = useState<T | null>(() => {
    try {
      const previous = JSON.parse(storage().getItem(key) ?? "null");
      return valid(previous) && previous.band === value.band
        ? (previous as T)
        : null;
    } catch {
      return null;
    }
  });
  // A different device can reopen the latest private copy, but never
  // replace a local edit or restore a classmate's submitted work.
  useEffect(() => {
    if (!api || !owner || last) return;
    let live = true;
    async function recover(remote: Remote) {
      const course = await findCourse(remote, value.band);
      if (!live || !course) return;
      const list = (await remote.get(
        "/creations?courseId=" + encodeURIComponent(course),
      )) as { authorId: string; type: string; id: string; status: string }[];
      const entry = list.find(
        (item) =>
          item.authorId === owner &&
          item.type === kind &&
          item.status === "IN_PROGRESS",
      );
      if (!live || !entry) return;
      const draft = (await remote.get(
        "/creations/" + encodeURIComponent(entry.id),
      )) as { content: unknown };
      if (live && valid(draft.content) && draft.content.band === value.band) {
        const previous = draft.content as T;
        setLast((current) => current ?? previous);
        try {
          if (!localStorage.getItem(key)) {
            localStorage.setItem(key, JSON.stringify(previous));
            localStorage.setItem(key + "." + course, entry.id);
          }
        } catch {
          /* The recovered draft is still usable this session. */
        }
      }
    }
    recover(api).catch(() => {
      /* An offline learner can keep creating. */
    });
    return () => {
      live = false;
    };
  }, [api, owner, key, kind, value.band, last, valid]);
  const [note, setNote] = useState({ state: "", snapshot: "" });
  const busy = note.state === "saving";
  const snapshot = JSON.stringify(value);
  const status = busy || snapshot === note.snapshot ? note.state : "";
  async function save() {
    if (busy || !canSave || !valid(value)) return;
    setNote({ state: "saving", snapshot });
    let stored = false;
    try {
      storage().setItem(key, snapshot);
      stored = true;
    } catch {
      /* Private browsing may deny storage. */
    }
    setLast(value);
    try {
      const courseId = await findCourse(api, value.band);
      if (!api || !courseId) {
        setNote({ state: stored ? "local" : "failed", snapshot });
        return;
      }
      const entry = key + "." + courseId;
      let id: string | null = null;
      try {
        id = storage().getItem(entry);
      } catch {
        /* Can still save to the server. */
      }
      if (id) {
        try {
          await api.patch("/creations/" + encodeURIComponent(id), {
            content: value,
          });
        } catch (error) {
          if ((error as { status?: number })?.status !== 404) throw error;
          id = null;
        }
      }
      if (!id) {
        const created = (await api.post("/creations", {
          type: kind,
          courseId,
          content: value,
        })) as { id: string };
        if (!created?.id) throw Error("missing_creation_id");
        try {
          storage().setItem(entry, created.id);
        } catch {
          /* Server has the draft. */
        }
      }
      setNote({ state: "saved", snapshot });
    } catch {
      setNote({ state: "failed", snapshot });
    }
  }
  return (
    <div className="ws-save">
      <div className="ws-row">
        <button disabled={busy || !canSave} onClick={save}>
          {t("workshop." + (status === "failed" ? "retrySave" : "save"))}
        </button>
        {last && JSON.stringify(last) !== snapshot && (
          <button disabled={busy} onClick={() => restore(last)}>
            {t("workshop.reopen")}
          </button>
        )}
      </div>
      <p role="status">{status ? t("workshop." + status) : null}</p>
    </div>
  );
}
