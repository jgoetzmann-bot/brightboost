import { TFunction } from "i18next";
import i18n from "../i18n";

/**
 * Per-locale translation maps for module and activity names from the database.
 * Keys are the English names stored in the DB; values are localized translations.
 */
const CONTENT_NAMES: Record<string, Record<string, string>> = {
  es: {
    "Lupa's Lagoon": "La Laguna de Lupa",
    "Lay a stone path for a qubit, choose when Lupa looks, and see what the order changes.":
      "Pon un camino de piedras para un cúbit, elige cuándo mira Lupa y descubre qué cambia el orden.",
    "The lagoon trail": "El sendero de la laguna",
    "Order the stones": "Ordena las piedras",
    "Lantern Grove": "Bosque de luces",
    "Teach Pip with examples, test a new friend and find a missing clue.":
      "Enseña a Pip con ejemplos, prueba con otro amigo y busca la pista que falta.",
    "The lantern trail": "El sendero de luces",
    "Test a new friend": "Prueba con un amigo nuevo",
    "Reedlight Expedition": "Expedición Luz de Junco",
    "Compare two marsh windows and use matched observations to explain what changed.":
      "Compara dos ventanas del humedal y usa observaciones emparejadas para explicar qué cambió.",
    "Reedlight Marsh": "Humedal Luz de Junco",
    "Siltglass Dock": "Muelle Cristal de Limo",
    "Boost Track Builder": "Constructor de Pistas de Boost",
    "Echo Avenue": "Avenida del Eco",
    Waterworks: "Taller de agua",
    "Biome Buddy": "Compañero de bioma",
    "Build a waterway and run it to water a field.":
      "Construye un canal y haz correr el agua hasta un campo.",
    "Build a creature, change a trait, and test how it fits its home.":
      "Crea una criatura, cambia un rasgo y comprueba cómo se adapta a su hábitat.",
    "My working waterway": "Mi canal en acción",
    "My creature experiment": "Mi experimento con una criatura",
    "The Great Work": "La Gran Obra",
    "Build a machine, change one move, and save what you made.":
      "Construye una máquina, cambia un movimiento y guarda tu creación.",
    "The Machine Workshop": "El taller de máquinas",
    "My First Machine": "Mi primera máquina",
    "Qubit Cove": "Cala Cúbit",
    "Explore islands and measure a qubit to see a 0 or a 1.":
      "Explora las islas y mide un cúbit para ver un 0 o un 1.",
    "The quantum islands": "Las islas cuánticas",
    "My first qubit": "Mi primer cúbit",
    "SparBots: Training Tower": "SparBots: Torre de Entrenamiento",
    "My First AI Playbook": "Mi primer libro de ejemplos de IA",
    "Show, train, test, improve": "Mostrar, entrenar, probar, mejorar",
    // Game / activity names
    "Bounce & Buds": "Rebota y Amigos",
    "Gotcha Gears": "Engranajes Gotcha",
    "Fix the gears to ring a bell, then build a puzzle for a partner! ⚙️":
      "¡Repara los engranajes para tocar la campana y crea un reto para otra persona! ⚙️",
    "Rhyme & Ride": "Rima y Viaje",
    "Fix the Order": "Ordena los Pasos",
    // Story activity names
    "Story: Meet Buddy": "Historia: Conoce a Buddy",
    "Story: Meet Rhymo": "Historia: Conoce a Rhymo",
    "Story: Meet Gearbot": "Historia: Conoce a Gearbot",
    // Module titles (various seed formats)
    "Module 1: Rhyme & Ride": "Módulo 1: Rima y Viaje",
    "Module 2: Bounce & Buds": "Módulo 2: Rebota y Amigos",
    "Module 3: Gotcha Gears": "Módulo 3: Engranajes Gotcha",
    "Module 1 — Rhyme & Ride": "Módulo 1 — Rima y Viaje",
    "Module 2 — Bounce & Buds": "Módulo 2 — Rebota y Amigos",
    "Module 3 — Gotcha Gears": "Módulo 3 — Engranajes Gotcha",
    "STEM-1: Introduction to Tech": "STEM-1: Introducción a la Tecnología",
    "STEM-1: Module 2 — Rhyme & Ride": "STEM-1: Módulo 2 — Rima y Viaje",
    "STEM-1: Module 3 — Bounce & Buds": "STEM-1: Módulo 3 — Rebota y Amigos",
    "STEM-1: Module 4 — Gotcha Gears": "STEM-1: Módulo 4 — Engranajes Gotcha",
    // Module descriptions
    "K-2 Intro to AI, Quantum, and Bio": "Intro K-2 a IA, Cuántica y Bio",
    "Discover the tiny particles that power the future! Coming Soon.":
      "¡Descubre las partículas que impulsan el futuro! Próximamente.",
    "Put steps in order to help Boost bake! 🥣🔥🧁":
      "¡Pon los pasos en orden para ayudar a Boost a hornear! 🥣🔥🧁",
    "Shoot the rhyme fast! 🎵🚲": "¡Dispara la rima rápido! 🎵🚲",
    "Find the rhyming word! 🎵🚲": "¡Encuentra la palabra que rima! 🎵🚲",
    "Bounce through the right gate to answer clues!":
      "¡Rebota por la puerta correcta para responder pistas!",
    "Catch the right gear to solve AI thinking puzzles! ⚙️🤖":
      "¡Atrapa el engranaje correcto para resolver rompecabezas de IA! ⚙️🤖",
    "Set 2: Maze Maps & Smart Paths": "Set 2: Mapas de Laberinto",
    "Set 2: Move, Measure & Improve": "Set 2: Mueve, Mide y Mejora",
    "Set 2: Sky Shield Patterns": "Set 2: Patrones del Cielo",
    "Set 2: Fast Lane Signals": "Set 2: Señales de Carril Rápido",
    "Set 2: Qualify, Tune, Race": "Set 2: Califica, Ajusta, Compite",
  },
  vi: {
    "Lupa's Lagoon": "Đầm phá của Lupa",
    "Lay a stone path for a qubit, choose when Lupa looks, and see what the order changes.":
      "Xếp đường đá cho một qubit, chọn lúc Lupa nhìn và xem thứ tự làm thay đổi điều gì.",
    "The lagoon trail": "Đường mòn đầm phá",
    "Order the stones": "Xếp thứ tự các viên đá",
    "Lantern Grove": "Rừng đèn lồng",
    "Teach Pip with examples, test a new friend and find a missing clue.":
      "Dạy Pip bằng ví dụ, thử với bạn mới và tìm manh mối còn thiếu.",
    "The lantern trail": "Đường đèn lồng",
    "Test a new friend": "Thử với bạn mới",
    "Reedlight Expedition": "Thám hiểm Ánh Lau",
    "Compare two marsh windows and use matched observations to explain what changed.":
      "So sánh hai ô cửa ở đầm lầy và dùng các cặp quan sát để giải thích điều đã thay đổi.",
    "Reedlight Marsh": "Đầm lầy Ánh Lau",
    "Siltglass Dock": "Bến Kính Phù Sa",
    "Boost Track Builder": "Xây đường đua cho Boost",
    "Echo Avenue": "Đại lộ tiếng vọng",
    Waterworks: "Công trình dẫn nước",
    "Biome Buddy": "Bạn sinh cảnh",
    "Build a waterway and run it to water a field.":
      "Xây đường dẫn nước và cho nước chảy tới ruộng.",
    "Build a creature, change a trait, and test how it fits its home.":
      "Tạo một sinh vật, đổi một đặc điểm và thử xem nó thích nghi với nơi ở ra sao.",
    "My working waterway": "Đường dẫn nước của em",
    "My creature experiment": "Thí nghiệm với sinh vật của em",
    "The Great Work": "Công trình lớn",
    "Build a machine, change one move, and save what you made.":
      "Lắp một cỗ máy, đổi một bước và lưu lại sản phẩm của em.",
    "The Machine Workshop": "Xưởng máy",
    "My First Machine": "Cỗ máy đầu tiên của em",
    "Qubit Cove": "Vịnh Qubit",
    "Explore islands and measure a qubit to see a 0 or a 1.":
      "Khám phá các hòn đảo và đo một qubit để thấy số 0 hoặc số 1.",
    "The quantum islands": "Những hòn đảo lượng tử",
    "My first qubit": "Qubit đầu tiên của em",
    "Bounce & Buds": "Nảy và Bạn Bè",
    "Gotcha Gears": "Bánh Răng Gotcha",
    "Fix the gears to ring a bell, then build a puzzle for a partner! ⚙️":
      "Sửa bánh răng để rung chuông, rồi tạo thử thách cho bạn! ⚙️",
    "Rhyme & Ride": "Vần và Đi",
    "Fix the Order": "Sắp Xếp Thứ Tự",
    "Story: Meet Buddy": "Câu chuyện: Gặp Buddy",
    "Story: Meet Rhymo": "Câu chuyện: Gặp Rhymo",
    "Story: Meet Gearbot": "Câu chuyện: Gặp Gearbot",
    "STEM-1: Introduction to Tech": "STEM-1: Giới Thiệu Công Nghệ",
    "STEM-1: Module 2 — Rhyme & Ride": "STEM-1: Bài 2 — Vần và Đi",
    "STEM-1: Module 3 — Bounce & Buds": "STEM-1: Bài 3 — Nảy và Bạn Bè",
    "STEM-1: Module 4 — Gotcha Gears": "STEM-1: Bài 4 — Bánh Răng Gotcha",
    "K-2 Intro to AI, Quantum, and Bio":
      "K-2 Giới thiệu AI, Lượng tử và Sinh học",
    "Put steps in order to help Boost bake! 🥣🔥🧁":
      "Sắp xếp các bước để giúp Boost nướng bánh! 🥣🔥🧁",
    "Find the rhyming word! 🎵🚲": "Tìm từ có vần! 🎵🚲",
    "Bounce through the right gate to answer clues!":
      "Nảy qua cổng đúng để trả lời câu đố!",
    "Catch the right gear to solve AI thinking puzzles! ⚙️🤖":
      "Bắt bánh răng đúng để giải câu đố AI! ⚙️🤖",
    "Set 2: Maze Maps & Smart Paths": "Bộ 2: Bản Đồ Mê Cung",
    "Set 2: Move, Measure & Improve": "Bộ 2: Đi, Đo và Cải Thiện",
    "Set 2: Sky Shield Patterns": "Bộ 2: Mẫu Lá Chắn Bầu Trời",
    "Set 2: Fast Lane Signals": "Bộ 2: Tín Hiệu Làn Nhanh",
    "Set 2: Qualify, Tune, Race": "Bộ 2: Thử, Điều Chỉnh, Đua",
  },
  "zh-CN": {
    "Lupa's Lagoon": "露帕的潟湖",
    "Lay a stone path for a qubit, choose when Lupa looks, and see what the order changes.":
      "为量子比特铺一条石头路，决定露帕什么时候看，看看顺序会改变什么。",
    "The lagoon trail": "潟湖小径",
    "Order the stones": "给石头排顺序",
    "Lantern Grove": "灯笼林",
    "Teach Pip with examples, test a new friend and find a missing clue.":
      "用例子教皮普，在新朋友身上试一试，找出缺少的线索。",
    "The lantern trail": "灯笼小径",
    "Test a new friend": "和新朋友试一试",
    "Reedlight Expedition": "芦光探险",
    "Compare two marsh windows and use matched observations to explain what changed.":
      "比较湿地里的两扇观察窗，用成对的观察结果解释变化。",
    "Reedlight Marsh": "芦光湿地",
    "Siltglass Dock": "泥沙玻璃码头",
    "Boost Track Builder": "Boost 赛道建造师",
    "Echo Avenue": "回声大道",
    Waterworks: "都江堰水利工坊",
    "Biome Buddy": "生境伙伴",
    "Build a waterway and run it to water a field.": "建造水道，放水灌溉农田。",
    "Build a creature, change a trait, and test how it fits its home.":
      "创造一个生物，改变一个特征，测试它能否适应栖息地。",
    "My working waterway": "我的水道",
    "My creature experiment": "我的生物实验",
    "The Great Work": "伟大的作品",
    "Build a machine, change one move, and save what you made.":
      "搭建一台机器，改变一个动作，再保存你的作品。",
    "The Machine Workshop": "机器工坊",
    "My First Machine": "我的第一台机器",
    "Qubit Cove": "量子比特湾",
    "Explore islands and measure a qubit to see a 0 or a 1.":
      "探索小岛，测量一个量子比特，看看结果是 0 还是 1。",
    "The quantum islands": "量子群岛",
    "My first qubit": "我的第一个量子比特",
    "Bounce & Buds": "弹跳小伙伴",
    "Gotcha Gears": "齿轮大作战",
    "Fix the gears to ring a bell, then build a puzzle for a partner! ⚙️":
      "修好齿轮敲响铃铛，再为伙伴设计一个谜题！⚙️",
    "Rhyme & Ride": "韵律骑行",
    "Fix the Order": "排列顺序",
    "Story: Meet Buddy": "故事：认识Buddy",
    "Story: Meet Rhymo": "故事：认识Rhymo",
    "Story: Meet Gearbot": "故事：认识Gearbot",
    "STEM-1: Introduction to Tech": "STEM-1：科技入门",
    "STEM-1: Module 2 — Rhyme & Ride": "STEM-1：第2课 — 韵律骑行",
    "STEM-1: Module 3 — Bounce & Buds": "STEM-1：第3课 — 弹跳小伙伴",
    "STEM-1: Module 4 — Gotcha Gears": "STEM-1：第4课 — 齿轮大作战",
    "K-2 Intro to AI, Quantum, and Bio": "K-2 人工智能、量子与生物入门",
    "Put steps in order to help Boost bake! 🥣🔥🧁":
      "按顺序排列步骤，帮助Boost烘焙！🥣🔥🧁",
    "Find the rhyming word! 🎵🚲": "找到押韵的词！🎵🚲",
    "Bounce through the right gate to answer clues!":
      "弹进正确的门来回答线索！",
    "Catch the right gear to solve AI thinking puzzles! ⚙️🤖":
      "抓住正确的齿轮来解决AI思维谜题！⚙️🤖",
    "Set 2: Maze Maps & Smart Paths": "第2套：迷宫地图",
    "Set 2: Move, Measure & Improve": "第2套：动、量、进步",
    "Set 2: Sky Shield Patterns": "第2套：天空护盾图案",
    "Set 2: Fast Lane Signals": "第2套：快车道信号",
    "Set 2: Qualify, Tune, Race": "第2套：测试、调整、比赛",
  },
};

/**
 * Translate a database-sourced content name based on the current language.
 * Returns the original name if no translation is available or if language is English.
 */
export function translateContentName(name: string): string {
  const lang = i18n.resolvedLanguage ?? i18n.language;
  if (lang === "en") return name;
  return CONTENT_NAMES[lang]?.[name] ?? name;
}

/**
 * Generic locale-aware content picker.
 * Given an object with per-locale values, returns the value for the current language.
 */
export function pickLocale<T>(map: Partial<Record<string, T>>, fallback: T): T {
  const lang = i18n.resolvedLanguage ?? i18n.language;
  return map[lang] ?? map.en ?? fallback;
}

export type LocalizedField =
  | string
  | { i18nKey: string }
  | Record<string, string>
  | undefined
  | null;

export function resolveText(
  t: TFunction,
  field: LocalizedField,
  fallback: string = "",
): string {
  if (typeof field === "string") {
    return field;
  }
  if (field && typeof field === "object") {
    // i18n key reference: { i18nKey: "some.key" }
    if ("i18nKey" in field) {
      return t(field.i18nKey);
    }
    // Locale map: { en: "Hello", es: "Hola" }
    if ("en" in field) {
      return pickLocale(
        field as Record<string, string>,
        (field as any).en ?? fallback,
      );
    }
  }
  return fallback;
}

export function resolveChoiceList(
  t: TFunction,
  fields: LocalizedField[],
  fallback: string[] = [],
): string[] {
  if (!Array.isArray(fields)) return fallback;
  return fields.map((f) => resolveText(t, f));
}
