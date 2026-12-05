import type { patterns } from "./research";

type PatternId = (typeof patterns)[number]["id"];

export type BenchmarkExample = {
  id: string;
  line: number;
  text: string;
  switched: string;
};

export const exampleTaskRevision = "3924646c8ed9711f7591aab404c44d24a08a09aa";

export const benchmarkExamples = {
  id: {
    name: "Indonesian",
    examples: {
      "3": {
        id: "id-3-042",
        line: 242,
        text: "Let's take a short break, kepala aku pusing banget.",
        switched: "kepala aku pusing banget",
      },
      "1a": {
        id: "id-1a-016",
        line: 16,
        text: "The rapat got moved to three o'clock.",
        switched: "rapat",
      },
      "1b": {
        id: "id-1b-010",
        line: 60,
        text: "Bakso is basically the unofficial lunch of our office.",
        switched: "Bakso",
      },
      "2a": {
        id: "id-2a-038",
        line: 138,
        text: "Tolong taruh berkasnya di atas table.",
        switched: "table",
      },
      "2b": {
        id: "id-2b-015",
        line: 165,
        text: "KPI tim kita bulan ini belum tercapai.",
        switched: "KPI",
      },
    },
  },
  zh: {
    name: "Mandarin",
    examples: {
      "3": {
        id: "zh-3-036",
        line: 236,
        text: "Let's wrap this up, 我六点要去机场。",
        switched: "我六点要去机场",
      },
      "1a": {
        id: "zh-1a-040",
        line: 40,
        text: "Hold on, let me check my 日历.",
        switched: "日历",
      },
      "1b": {
        id: "zh-1b-001",
        line: 51,
        text: "小笼包 from that spot in Flushing hit different.",
        switched: "小笼包",
      },
      "2a": {
        id: "zh-2a-012",
        line: 112,
        text: "Rent 这个月又涨了两百块。",
        switched: "Rent",
      },
      "2b": {
        id: "zh-2b-005",
        line: 155,
        text: "PPT 我今晚做完发给你。",
        switched: "PPT",
      },
    },
  },
  ja: {
    name: "Japanese",
    examples: {
      "3": {
        id: "ja-3-029",
        line: 229,
        text: "Let's take a break, みんな疲れてるから。",
        switched: "みんな疲れてるから",
      },
      "1a": {
        id: "ja-1a-037",
        line: 37,
        text: "I need to stop by the 銀行.",
        switched: "銀行",
      },
      "1b": {
        id: "ja-1b-037",
        line: 87,
        text: "The team trip is to 大阪 this year.",
        switched: "大阪",
      },
      "2a": {
        id: "ja-2a-030",
        line: 130,
        text: "今日 laundry しなきゃ。",
        switched: "laundry",
      },
      "2b": {
        id: "ja-2b-030",
        line: 180,
        text: "毎朝十時に sync しましょう。",
        switched: "sync",
      },
    },
  },
  es: {
    name: "Spanish",
    examples: {
      "3": {
        id: "es-3-039",
        line: 239,
        text: "The design is almost done, nomás faltan los colores.",
        switched: "nomás faltan los colores",
      },
      "1a": {
        id: "es-1a-048",
        line: 48,
        text: "The vendor promised the shipment by the end of the mes.",
        switched: "mes",
      },
      "1b": {
        id: "es-1b-040",
        line: 90,
        text: "We're closed Monday for Día de Muertos.",
        switched: "Día de Muertos",
      },
      "2a": {
        id: "es-2a-035",
        line: 135,
        text: "Ya mandé la factura, todo está fine.",
        switched: "fine",
      },
      "2b": {
        id: "es-2b-011",
        line: 161,
        text: "¿Ya están listas las slides?",
        switched: "slides",
      },
    },
  },
  ko: {
    name: "Korean",
    examples: {
      "3": {
        id: "ko-3-030",
        line: 230,
        text: "We closed the deal, 오늘 저녁은 내가 쏠게!",
        switched: "오늘 저녁은 내가 쏠게",
      },
      "1a": {
        id: "ko-1a-040",
        line: 40,
        text: "Don't forget to bring your 여권.",
        switched: "여권",
      },
      "1b": {
        id: "ko-1b-014",
        line: 64,
        text: "Grab some 붕어빵 on your way back.",
        switched: "붕어빵",
      },
      "2a": {
        id: "ko-2a-038",
        line: 138,
        text: "오늘 오후 회의는 진짜 너무 boring했어.",
        switched: "boring",
      },
      "2b": {
        id: "ko-2b-042",
        line: 192,
        text: "릴리즈 전에 QA 한 번 더 돌려요.",
        switched: "QA",
      },
    },
  },
} satisfies Record<string, { name: string; examples: Record<PatternId, BenchmarkExample> }>;

export type ExampleLanguage = keyof typeof benchmarkExamples;

export const patternExampleLanguages = {
  "1a": "es",
  "1b": "id",
  "2a": "es",
  "2b": "es",
  "3": "zh",
} satisfies Record<PatternId, ExampleLanguage>;
