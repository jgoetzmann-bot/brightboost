export interface PrepGuide {
  title: string;
  prepMinutes: number;
  estimatedMinutes: number;
  instructions: string;
  setup: string;
  rephrase: string;
  whenStuck: string;
  objectives: string[];
  vocabulary: { term: string; definition: string }[];
  prerequisites: string[];
  misconceptions: string[];
  discussionBefore: string[];
  turnAndTalk: string[];
  discussionAfter: string[];
  materials: string[];
  pacingGuide: { label: string; minutes: number }[];
}

export type TranslatedPrepGuide = Omit<
  PrepGuide,
  "estimatedMinutes" | "prepMinutes" | "pacingGuide"
> & { pacingLabels: string[] };

export const READER_SUPPORT = {
  en: "In groups, a nearby adult can help early readers by reading the prompt aloud and waiting. Children can point, gesture, draw, or use their communication device. Let them choose and take the controls whenever they are ready.",
  es: "En grupo, un adulto cercano puede ayudar a quienes empiezan a leer leyendo la consigna en voz alta y dándoles tiempo. Pueden señalar, hacer gestos, dibujar o usar su dispositivo de comunicación. Dejen que elijan y manejen los controles cuando se sientan listos.",
};
