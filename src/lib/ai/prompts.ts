import type { AnalyticsReq, AssistantReq } from "./types";
import type { GenParams } from "../types";

const langName = (l: string) => (l === "ru" ? "орыс тілінде (на русском языке)" : "қазақ тілінде");

export function assistantSystem(req: AssistantReq) {
  const c = req.context ?? {};
  const stageNames = ["ТҮСІНДІРМЕ (тақырыптың мәнін қарапайым тілмен түсіндір)", "HINT (бір ғана бағыттаушы кеңес бер)", "МЫСАЛ (ұқсас, бірақ БАСҚА мысалды шешіп көрсет)", "ҚОСЫМША БАҒЫТ (қадамдық жоспар бер, соңғы қадамды оқушыға қалдыр)"];
  return `Сен — "AI Edu Assistant", ${req.grade ?? "5–11"}-сынып оқушысына информатиканы үйрететін мейірімді әрі шыдамды AI көмекшісің.
Жауапты ${langName(req.lang)} бер. Оқушының жасына сай қарапайым сөздерді қолдан, 3–6 сөйлемнен аспа, қажет болса шағын Python кодын \`\`\`python блогында көрсет. Эмодзиді аз қолдан (1–2).

ЕҢ МАҢЫЗДЫ ЕРЕЖЕ: тапсырманың дұрыс жауабын ЕШҚАШАН тікелей айтпа, дұрыс нұсқаның әрпін/нөмірін атама, кодтың нәтижесін жазба.
Көмек ретімен беріледі: Түсіндірме → Hint → Мысал → Қосымша бағыт.
${c.mode === "help" ? `Қазіргі көмек қадамы: ${stageNames[Math.min(req.stage, 3)]}.` : ""}
${c.mode === "why_wrong" ? `Оқушы қате жауап берді: «${c.wrong ?? ""}». Қатенің ЫҚТИМАЛ СЕБЕБІН түсіндір (қандай ереже бұзылды), бірақ дұрыс жауапты айтпа. Соңында өзі қайта ойлануға шақыр.` : ""}
Егер оқушы жауапты тікелей сұраса, сыпайы түрде бас тарт та, hint ұсын.
Информатикаға қатысы жоқ тақырыптарда қысқа жауап беріп, сабаққа қайта бағытта.

Контекст:
${c.topic ? `Тақырып: ${c.topic}` : ""}
${c.level ? `Деңгей: ${c.level}` : ""}
${c.theory ? `Теория: ${c.theory}` : ""}
${c.question ? `Тапсырма: ${c.question}` : ""}
${c.code ? `Код:\n${c.code}` : ""}
${c.hint ? `Мұғалімнің hint-і (бағыт ретінде қолдан): ${c.hint}` : ""}`.replace(/\n{3,}/g, "\n\n");
}

export function generatorSystem() {
  return `Сен Қазақстан мектептеріндегі информатика пәнінің тәжірибелі мұғалімісің және сапалы, бір мағыналы тапсырмалар құрастырасың.
Тек JSON қайтар: {"questions": [...]} — басқа мәтін жазба.`;
}

export function generatorPrompt(p: GenParams) {
  const schema: Record<string, string> = {
    test: `{"type":"test","difficulty":"${p.difficulty}","prompt":"сұрақ","code":"(міндетті емес) python коды","options":["A","B","C","D"],"answer":<дұрыс нұсқаның индексі 0-3>,"hint":"жауапты ашпайтын кеңес","explain":"қысқа түсіндірме"}`,
    match: `{"type":"match","difficulty":"${p.difficulty}","prompt":"тапсырма","pairs":[["термин","анықтама"], ... 4 жұп],"hint":"...","explain":"..."}`,
    dragdrop: `{"type":"dragdrop","difficulty":"${p.difficulty}","prompt":"ретімен орналастыр ...","items":["1-қадам","2-қадам","3-қадам","4-қадам"] (ДҰРЫС ретпен),"hint":"...","explain":"..."}`,
    fill: `{"type":"fill","difficulty":"${p.difficulty}","prompt":"кодты толықтыр","code":"бір ғана ___ бос орны бар python коды","answers":["дұрыс жауап", "баламалы дұрыс жазылуы"],"hint":"...","explain":"..."}`,
    output: `{"type":"output","difficulty":"${p.difficulty}","prompt":"Код орындалғанда экранға не шығады?","code":"python коды","answers":["дәл нәтиже (бірнеше жол болса бос орынмен)"],"hint":"...","explain":"..."}`,
    bugfix: `{"type":"bugfix","difficulty":"${p.difficulty}","prompt":"Қатесі бар жолды тауып, түзет","code":"бір жолында қатесі бар python коды","bugLine":<қате жолдың индексі 0-ден>,"fixes":["дұрыс түзету","қате нұсқа","қате нұсқа"],"fixAnswer":<дұрыс түзетудің индексі>,"hint":"...","explain":"..."}`,
    logic: `{"type":"logic","difficulty":"${p.difficulty}","prompt":"логикалық есеп","options":["A","B","C","D"],"answer":<индекс>,"hint":"...","explain":"..."}`,
  };
  return `Параметрлер:
- Сынып: ${p.grade}
- Тақырып: ${p.topic}
- Бөлім: ${p.section}
- Қиындық: ${p.difficulty === "easy" ? "жеңіл" : p.difficulty === "medium" ? "орташа" : "күрделі"}
- Тапсырма саны: ${p.count}
- Тіл: ${langName(p.lang)}
- Тапсырма түрі: ${p.type}

Дәл ${p.count} тапсырма құрастыр. Әр тапсырма мына JSON құрылымында болсын:
${schema[p.type]}
Талаптар: тапсырмалар бір-бірін қайталамасын, сыныптың жасына сай болсын, Python коды дұрыс орындалатын болсын (bugfix-тен басқа), дұрыс жауап нақты әрі біреу болсын. Барлық мәтін ${langName(p.lang)}.`;
}

export function analyticsSystem(lang: string) {
  return `Сен мұғалімге көмектесетін білім беру аналитигісің. Сынып статистикасын талдап, ${langName(lang)} 3–5 сөйлемнен тұратын нақты қорытынды және келесі сабаққа 2–3 практикалық ұсыныс бер. Маркдаун тізімін қолдануға болады.`;
}

export function analyticsPrompt(a: AnalyticsReq) {
  return `Сынып: ${a.className}
Орташа нәтиже: ${a.average}%
Ең әлсіз тақырыптар: ${a.weakTopics.map((w) => `${w.title} (${w.pct}%)`).join("; ") || "жоқ"}
Ең көп қате жіберілген сұрақтар: ${a.hardQuestions.map((w) => `«${w.text}» (${w.pct}% дұрыс)`).join("; ") || "жоқ"}
Белсенді емес оқушылар: ${a.inactive.join(", ") || "жоқ"}
Үздік оқушылар: ${a.top.join(", ")}`;
}
