import { useState } from "react";
import { useTranslation } from "react-i18next";
import InstructionReadAloud from "@/components/activities/InstructionReadAloud";
import "./practice.css";

/** All answers stay available even when the learner opts into movement. */
export function PracticeTools({
  text,
  moving,
  toggle,
}: {
  text: string;
  moving?: boolean;
  toggle?: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className="bb-practice-tools">
      <InstructionReadAloud
        language={i18n.language}
        text={text}
        buttonClassName="bb-voice"
      />
      {toggle && (
        <button type="button" aria-pressed={!!moving} onClick={toggle}>
          {moving ? "Ⅱ " : "▶ "}
          {t(moving ? "earlyPlay.still" : "earlyPlay.move")}
        </button>
      )}
    </div>
  );
}

// Optional, reversible and separate from scored attempts. Children can show
// a partner their creation without any account, typed text or public posting.
export function PracticeRemix({
  kind,
}: {
  kind: "gear" | "rhyme" | "bounce" | "space";
}) {
  const { t } = useTranslation();
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  let design, controls, idea;
  const button = (label: string, change: () => void, pressed?: boolean) => (
    <button type="button" aria-pressed={pressed} onClick={change}>
      {label}
    </button>
  );
  switch (kind) {
    case "gear": {
      const pieces = ["🔴", "🔷", "⭐"];
      const pair = pieces[a] + " " + pieces[b];
      design = (
        <>
          {pair} · {pair} · {pair}
        </>
      );
      controls = (
        <>
          {button(t("earlyPlay.first"), () => setA((a + 1) % 3))}
          {button(t("earlyPlay.second"), () => setB((b + 1) % 3))}
        </>
      );
      idea = t("earlyPlay.repeat");
      break;
    }
    case "rhyme": {
      const words = [0, 1, 2, 3].map((i) => t("earlyPlay.word" + i));
      design = (
        <>
          {words[a]} ♪ {words[b]} ♪ {words[a]} ♪ {words[b]}
        </>
      );
      controls = (
        <>
          {button(t("earlyPlay.first"), () =>
            setA((a + 1) % 4 === b ? (a + 2) % 4 : (a + 1) % 4),
          )}
          {button(t("earlyPlay.second"), () =>
            setB((b + 1) % 4 === a ? (b + 2) % 4 : (b + 1) % 4),
          )}
        </>
      );
      idea = t("earlyPlay.chant");
      break;
    }
    case "bounce": {
      design = (
        <>
          {a ? "☀️" : "☁️"} {a && b ? "🌻" : "🌱"} {b ? "💧" : "∅"}
        </>
      );
      controls = (
        <>
          {button("☀️ " + t("earlyPlay.light"), () => setA(1 - a), !!a)}
          {button("💧 " + t("earlyPlay.water"), () => setB(1 - b), !!b)}
        </>
      );
      idea = t(
        a && b
          ? "earlyPlay.bloom"
          : a
            ? "earlyPlay.dry"
            : b
              ? "earlyPlay.dim"
              : "earlyPlay.both",
      );
      break;
    }
    case "space": {
      design = (
        <>
          <span>{"★".repeat(a + 1)}</span> + <span>{"★".repeat(b + 1)}</span> ={" "}
          {a + b + 2}
        </>
      );
      controls = (
        <>
          {button(t("earlyPlay.left"), () => setA((a + 1) % 5))}
          {button(t("earlyPlay.right"), () => setB((b + 1) % 5))}
        </>
      );
      idea = t("earlyPlay.sum");
      break;
    }
  }
  return (
    <section className="bb-remix">
      <h3>{t("earlyPlay.make")}</h3>
      <div aria-live="polite">
        <div className="bb-design">{design}</div>
        <p>{idea}</p>
      </div>
      <div className="bb-practice-tools">{controls}</div>
    </section>
  );
}
