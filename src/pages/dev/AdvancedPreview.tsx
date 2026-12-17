/** Developer-only product preview. No server calls or student progress mutations. */
import { lazy, Suspense, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams } from "react-router-dom";
import type { Band } from "@shared/progression/reedlight";
const LupasLagoon = lazy(
  () => import("@/components/games/lupasLagoon/LupasLagoon"),
);
const LanternGrove = lazy(
  () => import("@/components/games/lanternGrove/LanternGrove"),
);
const ReedlightGame = lazy(
  () => import("@/components/games/reedlight/ReedlightGame"),
);
import { SpecialtyExperience } from "@/components/specialty/SpecialtyExperience";
import BioTrailGame from "@/components/games/biotrail/BioTrailGame";
import QubitCoveGame from "@/components/games/qubitCove/QubitCoveGame";
import SparBotsGame from "@/components/games/sparbots/SparBotsGame";
import type { Specialty } from "@/lib/specialty";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import LanguageToggle from "@/components/LanguageToggle";
export default function AdvancedPreview() {
  const { t } = useTranslation();
  const [specialty, setSpecialty] = useState<Specialty | null>(null);
  const [play, setPlay] = useState(false);
  const [locked, setLocked] = useState(false);
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [band, setBand] = useState<Band>("k2");
  if (
    params.get("preview") === "lagoon" &&
    user &&
    ["teacher", "admin"].includes(user.role.toLowerCase())
  )
    return (
      <main className="max-w-6xl mx-auto p-3">
        <div className="flex flex-wrap gap-3 items-center my-3">
          <strong>{t("specialty.reedlight.preview")}</strong>
          <LanguageToggle languages={["en", "es"]} />
          <label>
            {t("specialty.reedlight.grade")}{" "}
            <select
              value={band}
              onChange={(e) =>
                setBand(e.target.value === "g3_5" ? "g3_5" : "k2")
              }
            >
              <option value="k2">K–2</option>
              <option value="g3_5">3–5</option>
            </select>
          </label>
        </div>
        <Suspense fallback={<p role="status">{t("specialty.loading")}</p>}>
          <LupasLagoon scope={"staff-preview:" + user.id} band={band} preview />
        </Suspense>
      </main>
    );
  if (
    params.get("preview") === "lantern" &&
    user &&
    ["teacher", "admin"].includes(user.role.toLowerCase())
  )
    return (
      <main className="max-w-6xl mx-auto p-3">
        <LanguageToggle languages={["en", "es"]} />
        <Suspense fallback={<p role="status">{t("specialty.loading")}</p>}>
          <LanternGrove scope={"staff-preview:" + user.id} />
        </Suspense>
      </main>
    );
  if (
    params.get("preview") === "reedlight" &&
    user &&
    ["teacher", "admin"].includes(user.role.toLowerCase())
  )
    return (
      <main className="max-w-6xl mx-auto p-3">
        <div className="flex flex-wrap gap-3 items-center my-3">
          <strong>{t("specialty.reedlight.preview")}</strong>
          <LanguageToggle />
          <label>
            {t("specialty.reedlight.grade")}{" "}
            <select
              value={band}
              onChange={(e) =>
                setBand(e.target.value === "g3_5" ? "g3_5" : "k2")
              }
            >
              <option value="k2">K–2</option>
              <option value="g3_5">3–5</option>
            </select>
          </label>
        </div>
        <Suspense fallback={<p role="status">{t("specialty.loading")}</p>}>
          <ReedlightGame
            key={band}
            band={band}
            scope={"staff-preview:" + user.id}
            completed={[]}
            preview
            onReport={() => true}
          />
        </Suspense>
      </main>
    );
  return (
    <div className="min-h-screen bg-[#f6faf7] px-4 pb-12">
      <header className="max-w-6xl mx-auto flex flex-wrap gap-3 justify-between items-center py-4 border-b">
        <strong>BrightBoost · {t("specialty.previewMode")}</strong>
        <div className="flex gap-2 items-center">
          <LanguageToggle
            languages={
              play && specialty === "QUANTUM" ? undefined : ["en", "es"]
            }
          />
          <Button
            variant="outline"
            onClick={() => {
              setSpecialty(null);
              setPlay(false);
            }}
          >
            {t("specialty.resetPreview")}
          </Button>
          <label className="text-sm">
            <input
              type="checkbox"
              checked={locked}
              onChange={(e) => {
                setLocked(e.target.checked);
                setSpecialty(null);
                setPlay(false);
              }}
            />
            {t("specialty.previewLocked")}
          </label>
        </div>
      </header>
      <main className="max-w-6xl mx-auto">
        {play ? (
          <>
            <Button
              className="my-4"
              variant="outline"
              onClick={() => setPlay(false)}
            >
              {t("specialty.previewBack")}
            </Button>
            {specialty === "AI" ? (
              <SparBotsGame storageScope="preview" />
            ) : specialty === "QUANTUM" ? (
              <QubitCoveGame storageScope="preview" />
            ) : (
              <BioTrailGame storageScope="preview" />
            )}
          </>
        ) : (
          <SpecialtyExperience
            data={{
              unlocked: !locked,
              specialty,
              completed: locked ? 2 : 5,
              required: 5,
            }}
            onChoose={async (choice) => {
              setSpecialty(choice);
            }}
            onPlay={() => setPlay(true)}
          />
        )}
      </main>
    </div>
  );
}
