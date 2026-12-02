/**
 * Demo AI engine — used when GEMINI_API_KEY is not configured.
 * Follows the same pedagogical rule as the real assistant:
 * Explanation → Hint → Example → Extra direction, never revealing the answer.
 */
import { QUESTS } from "@/content/quests";
import type { AnalyticsReq, AssistantReq, GenerateReq } from "./types";
import type { Difficulty, Lang, QuestionDraft } from "../types";

const T = (lang: Lang, kk: string, ru: string) => (lang === "ru" ? ru : kk);

/* ---------------- knowledge base for free chat ---------------- */
const KB: { keys: RegExp; kk: string; ru: string }[] = [
  {
    keys: /айнымал|переменн|variable/i,
    kk: "Айнымалы — мәнді сақтайтын «қорапша» 📦. Python-да `x = 5` деп жазсақ, x деген қорапқа 5 санын салдық. Кейін оны өзгертуге болады: `x = x + 1`.\n```python\nname = \"Айдана\"\nage = 12\nprint(name, age)\n```",
    ru: "Переменная — это «коробочка» для значения 📦. В Python `x = 5` кладёт число 5 в коробку x. Потом значение можно изменить: `x = x + 1`.\n```python\nname = \"Айдана\"\nage = 12\nprint(name, age)\n```",
  },
  {
    keys: /print|input|енгіз|шығар|ввод|вывод/i,
    kk: "`print()` нәтижені экранға шығарады, ал `input()` пайдаланушыдан мәтін сұрайды. Есіңде болсын: input() әрқашан **мәтін (str)** қайтарады, сондықтан санмен есептеу үшін `int(input())` деп жазамыз.",
    ru: "`print()` выводит результат на экран, а `input()` запрашивает текст у пользователя. Помни: input() всегда возвращает **строку (str)**, поэтому для вычислений пишем `int(input())`.",
  },
  {
    keys: /\bif\b|else|шарт|услов|тармақ/i,
    kk: "`if` — «егер» деген сөз. Шарт ақиқат болса, ішкі код орындалады, әйтпесе `else` бөлігі орындалады. Шарттан кейін **қос нүкте** `:` қойып, ішкі кодты 4 бос орынмен шегіндіреміз.\n```python\nt = 30\nif t > 25:\n    print(\"Ыстық\")\nelse:\n    print(\"Салқын\")\n```",
    ru: "`if` — это «если». Если условие истинно, выполняется вложенный код, иначе — блок `else`. После условия ставим **двоеточие** `:` и делаем отступ в 4 пробела.\n```python\nt = 30\nif t > 25:\n    print(\"Жарко\")\nelse:\n    print(\"Прохладно\")\n```",
  },
  {
    keys: /цикл|loop|for|while|range|қайтал/i,
    kk: "Цикл — әрекетті бірнеше рет қайталау 🔁. `for i in range(3)` — i мәні 0, 1, 2 болады (3 кірмейді!). `while` — шарт ақиқат болғанша қайталайды, сондықтан айнымалыны өзгертуді ұмытпа, әйтпесе цикл шексіз болады.",
    ru: "Цикл — повторение действия 🔁. `for i in range(3)` — i принимает значения 0, 1, 2 (3 не входит!). `while` повторяет, пока условие истинно — не забудь менять переменную, иначе цикл станет бесконечным.",
  },
  {
    keys: /алгоритм|algorithm/i,
    kk: "Алгоритм — мақсатқа жеткізетін нақты қадамдар тізбегі. Үш түрі бар: **сызықтық** (қадамдар ретімен), **тармақталу** (шартқа байланысты таңдау), **цикл** (қайталау).",
    ru: "Алгоритм — точная последовательность шагов для достижения цели. Три вида: **линейный**, **ветвление** (выбор по условию), **цикл** (повторение).",
  },
  {
    keys: /блок|схема|flowchart/i,
    kk: "Блок-схемада: сопақ — басы/соңы, тіктөртбұрыш — әрекет, ромб — шарт, параллелограмм — енгізу/шығару. Стрелкалар орындалу ретін көрсетеді.",
    ru: "В блок-схеме: овал — начало/конец, прямоугольник — действие, ромб — условие, параллелограмм — ввод/вывод. Стрелки показывают порядок.",
  },
  {
    keys: /бит|байт|bit|byte|килобайт|мегабайт|екілік|двоич/i,
    kk: "Ақпараттың ең кіші бірлігі — **бит** (0 немесе 1). 1 байт = 8 бит, 1 КБ = 1024 байт, 1 МБ = 1024 КБ. Екілік санда әр орынның салмағы оңнан солға: 1, 2, 4, 8...",
    ru: "Минимальная единица информации — **бит** (0 или 1). 1 байт = 8 бит, 1 КБ = 1024 байта, 1 МБ = 1024 КБ. В двоичном числе веса разрядов справа налево: 1, 2, 4, 8...",
  },
  {
    keys: /файл|бума|папк|file|folder/i,
    kk: "Файл — атауы бар деректер, бума — файлдарды топтайтын «қорап». Кеңейтім файл түрін көрсетеді: .txt — мәтін, .jpg — сурет, .mp3 — дыбыс.",
    ru: "Файл — именованные данные, папка — «коробка» для файлов. Расширение показывает тип: .txt — текст, .jpg — картинка, .mp3 — звук.",
  },
  {
    keys: /фишинг|пароль|құпия|вирус|кибер|қауіпсіз|phishing|password/i,
    kk: "Қауіпсіздік ережелері 🔐: құпия сөзді ешкімге айтпа, әр сайтқа бөлек сенімді құпия сөз қой, «сіз ұттыңыз» деген күдікті сілтемелерді баспа, SMS-кодты ешкімге жіберме.",
    ru: "Правила безопасности 🔐: никому не сообщай пароль, используй разные надёжные пароли, не переходи по подозрительным ссылкам «вы выиграли», никому не отправляй SMS-код.",
  },
  {
    keys: /логик|ЖӘНЕ|НЕМЕСЕ|ЕМЕС|\band\b|\bor\b|\bnot\b/i,
    kk: "Логикалық амалдар: **ЖӘНЕ** — екі шарт та ақиқат болса ғана ақиқат; **НЕМЕСЕ** — кемінде біреуі ақиқат болса жеткілікті; **ЕМЕС** — мәнді керісінше өзгертеді.",
    ru: "Логические операции: **И** — истинно, только если оба условия истинны; **ИЛИ** — достаточно одного; **НЕ** — меняет значение на противоположное.",
  },
  {
    keys: /жасанды интеллект|искусственн|\bai\b|\bии\b|нейрон/i,
    kk: "Жасанды интеллект — адам сияқты «ойлайтын» бағдарламалар: суретті тану, мәтінді аудару, сұраққа жауап беру. Олар көптеген мысалдардан үйренеді — мұны машиналық оқыту дейміз 🤖.",
    ru: "Искусственный интеллект — программы, которые «думают» похоже на человека: распознают картинки, переводят тексты, отвечают на вопросы. Они учатся на множестве примеров — это машинное обучение 🤖.",
  },
];

function explainCode(code: string, lang: Lang) {
  const lines = code.split("\n").filter((l) => l.trim());
  const out = lines.slice(0, 8).map((l) => {
    const s = l.trim();
    let d = T(lang, "командасы орындалады", "выполняется команда");
    if (/^for .* in range/.test(s)) d = T(lang, "цикл: range ішіндегі әр мән үшін қайталайды", "цикл: повторяет для каждого значения из range");
    else if (/^while /.test(s)) d = T(lang, "шарт ақиқат болғанша қайталайды", "повторяет, пока условие истинно");
    else if (/^if /.test(s)) d = T(lang, "шартты тексереді", "проверяет условие");
    else if (/^elif /.test(s)) d = T(lang, "алдыңғы шарт жалған болса, жаңа шартты тексереді", "если предыдущее ложно — проверяет новое условие");
    else if (/^else/.test(s)) d = T(lang, "басқа жағдайда орындалады", "выполняется в остальных случаях");
    else if (/print\(/.test(s)) d = T(lang, "экранға шығарады", "выводит на экран");
    else if (/input\(/.test(s)) d = T(lang, "пайдаланушыдан мән сұрайды (str)", "запрашивает значение у пользователя (str)");
    else if (/^\w+\s*[+\-*/]?=/.test(s)) d = T(lang, "айнымалыға мән меншіктейді", "присваивает значение переменной");
    return `• \`${s}\` — ${d}`;
  });
  return out.join("\n");
}

export function mockAssistant(req: AssistantReq): { reply: string; stage: number } {
  const { lang, context: c = {}, stage } = req;
  const last = req.messages.filter((m) => m.role === "user").at(-1)?.text ?? "";
  const asksAnswer = /жауаб|дұрыс жауап|ответ|answer|решени|шешімін айт/i.test(last) && c.mode !== "help";

  if (c.mode === "why_wrong") {
    return {
      stage,
      reply: T(
        lang,
        `Сенің жауабың: «${c.wrong ?? "?"}» 🤔\nҚатенің ықтимал себебі — ережені толық ескермеу. Қайта қара: ${c.theory?.split(". ")[0] ?? "тақырыптың негізгі ережесін"}.\n${c.hint ? `💡 Кеңес: ${c.hint}\n` : ""}Әр қадамды қағазға жазып, қайта тексеріп көр — сен міндетті түрде шешесің!`,
        `Твой ответ: «${c.wrong ?? "?"}» 🤔\nВероятная причина ошибки — не учтено основное правило. Перечитай: ${c.theory?.split(". ")[0] ?? "основное правило темы"}.\n${c.hint ? `💡 Подсказка: ${c.hint}\n` : ""}Распиши каждый шаг на бумаге и проверь ещё раз — у тебя получится!`,
      ),
    };
  }

  if (c.mode === "help") {
    const s = Math.min(stage, 3);
    const parts = [
      T(lang, `📘 **Түсіндірме.** ${c.theory ?? "Алдымен тапсырманың шартын мұқият оқы."}`, `📘 **Объяснение.** ${c.theory ?? "Сначала внимательно прочитай условие."}`),
      T(
        lang,
        `💡 **Hint.** ${c.hint ?? (c.code ? "Кодты жолма-жол «орындап» шық: әр айнымалының мәнін қағазға жазып отыр." : "Тапсырмадағы негізгі сөзге назар аудар және мүмкін емес нұсқаларды алып таста.")}`,
        `💡 **Подсказка.** ${c.hint ?? (c.code ? "Выполни код строка за строкой: записывай значение каждой переменной." : "Обрати внимание на ключевое слово в задании и исключи невозможные варианты.")}`,
      ),
      T(lang, `🧩 **Мысал.** Ұқсас мысал:\n${c.example ? "```python\n" + c.example + "\n```" : "—"}\nЕнді осы тәсілді өз тапсырмаңа қолданып көр.`, `🧩 **Пример.** Похожий пример:\n${c.example ? "```python\n" + c.example + "\n```" : "—"}\nТеперь примени этот приём к своему заданию.`),
      T(
        lang,
        `🧭 **Қосымша бағыт.**\n1. Не берілгенін жаз.\n2. Не табу керек екенін анықта.\n3. ${c.code ? "Кодты жолма-жол орында:\n" + explainCode(c.code, lang) : "Әр нұсқаны шартпен салыстыр."}\n4. Соңғы қадамды өзің жаса — жауапты сен табасың! 💪`,
        `🧭 **Доп. направление.**\n1. Запиши, что дано.\n2. Определи, что нужно найти.\n3. ${c.code ? "Выполни код построчно:\n" + explainCode(c.code, lang) : "Сравни каждый вариант с условием."}\n4. Последний шаг сделай сам — ответ найдёшь ты! 💪`,
      ),
    ];
    return { stage: s + 1, reply: parts[s] };
  }

  if (asksAnswer)
    return {
      stage,
      reply: T(
        lang,
        "Мен дайын жауапты айтпаймын 🙂 — бірақ саған өзің табуға көмектесемін! Тапсырманы осында жаз немесе «Көмек» батырмасын бас: алдымен түсіндірме, сосын hint, мысал және қадамдық бағыт беремін.",
        "Готовый ответ я не скажу 🙂 — но помогу найти его самому! Напиши задание сюда или нажми «Помощь»: сначала объяснение, потом подсказка, пример и пошаговое направление.",
      ),
    };

  if (/\n/.test(last) && /(=|print|for |if )/.test(last)) {
    return { stage, reply: T(lang, "Кодты жолма-жол талдайық 🔍\n", "Разберём код построчно 🔍\n") + explainCode(last, lang) + T(lang, "\n\nЕнді әр айнымалының мәнін қадам сайын жазып көр.", "\n\nТеперь запиши значение каждой переменной по шагам.") };
  }

  const kb = KB.find((k) => k.keys.test(last));
  if (kb) return { stage, reply: (lang === "ru" ? kb.ru : kb.kk) + T(lang, "\n\nТағы не түсіндірейін? Қосымша тапсырма керек болса, «тапсырма бер» деп жаз.", "\n\nЧто ещё объяснить? Если нужно дополнительное задание — напиши «дай задание».") };

  if (/тапсырма бер|қосымша|задани|упражн|practice/i.test(last)) {
    const pool = QUESTS.flatMap((q) => q.levels.flatMap((l) => l.questions)).filter((q) => q.type === "output" || q.type === "test");
    const q = pool[Math.floor(Math.random() * pool.length)];
    return {
      stage,
      reply: T(lang, "Қосымша тапсырма 🎯\n", "Дополнительное задание 🎯\n") + `**${q.prompt}**\n` + ("code" in q && q.code ? "```python\n" + q.code + "\n```\n" : "") + ("options" in q && q.options ? q.options.map((o, i) => `${"ABCD"[i]}) ${o}`).join("\n") : "") + T(lang, "\n\nЖауабыңды жаз — тексеріп, түсіндіремін!", "\n\nНапиши свой ответ — я объясню!"),
    };
  }

  return {
    stage,
    reply: T(
      lang,
      "Сәлем! Мен AI Edu Assistant-пын 🤖 Мен саған тақырыпты түсіндіре аламын, Python кодын талдаймын, hint беремін және қосымша тапсырма ұсынамын. Мысалы, сұра: «Цикл деген не?», «if қалай жұмыс істейді?» немесе кодыңды жібер.",
      "Привет! Я AI Edu Assistant 🤖 Могу объяснить тему, разобрать код на Python, дать подсказку или дополнительное задание. Например, спроси: «Что такое цикл?», «Как работает if?» или пришли свой код.",
    ),
  };
}

/* ---------------- task generator (demo) ---------------- */

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffleIdx = <T,>(correct: T, wrong: T[]): { options: T[]; answer: number } => {
  const options = [correct, ...wrong.filter((w) => w !== correct)].slice(0, 4).sort(() => Math.random() - 0.5);
  return { options, answer: options.indexOf(correct) };
};

type Snip = { code: string; out: string; wrong: string[] };

const numWrong = (v: number, ...extra: number[]) => [...extra, v + 1, v - 1, v * 2, v + 10].map(String);

/** Many small Python templates per section; every answer is computed, wrong options are typical mistakes. */
function pySnippet(section: string, d: Difficulty, lang: Lang): Snip {
  const s = section.toLowerCase();
  const hard = d === "hard";
  const easy = d === "easy";
  const [yes, no] = lang === "ru" ? ["Да", "Нет"] : ["Иә", "Жоқ"];
  const nothing = T(lang, "Ештеңе шықпайды", "Ничего не выведется");

  if (/loop|цикл/.test(s)) {
    const t = rnd(0, easy ? 1 : hard ? 4 : 3);
    if (t === 0) {
      const n = rnd(3, 5), k = rnd(2, 4);
      const out = Array.from({ length: n }, (_, i) => i * k);
      return { code: `for i in range(${n}):
    print(i * ${k})`, out: out.join(" "), wrong: [Array.from({ length: n }, (_, i) => (i + 1) * k).join(" "), [...out, n * k].join(" "), out.slice(1).join(" ")] };
    }
    if (t === 1) {
      const a = rnd(1, 3), b = rnd(5, hard ? 9 : 7);
      let sum = 0;
      for (let i = a; i < b; i++) sum += i;
      return { code: `s = 0
for i in range(${a}, ${b}):
    s += i
print(s)`, out: String(sum), wrong: numWrong(sum, sum + b) };
    }
    if (t === 2) {
      const a = rnd(0, 3), b = rnd(10, 20), st = rnd(2, 4);
      let c = 0;
      for (let i = a; i < b; i += st) c++;
      return { code: `count = 0
for i in range(${a}, ${b}, ${st}):
    count += 1
print(count)`, out: String(c), wrong: numWrong(c, Math.floor((b - a) / st) + (c === Math.floor((b - a) / st) ? 1 : 0)) };
    }
    if (t === 3) {
      const n = rnd(3, 5);
      let p = 1;
      for (let i = 1; i <= n; i++) p *= i;
      return { code: `p = 1
for i in range(1, ${n + 1}):
    p = p * i
print(p)`, out: String(p), wrong: numWrong(p, p / n) };
    }
    const lim = rnd(20, 60), k = rnd(2, 3);
    let x = 1, steps = 0;
    while (x < lim) { x *= k; steps++; }
    return { code: `x = 1
steps = 0
while x < ${lim}:
    x = x * ${k}
    steps += 1
print(steps)`, out: String(steps), wrong: numWrong(steps, x) };
  }

  if (/if|else|шарт/.test(s)) {
    const t = rnd(0, easy ? 1 : hard ? 4 : 3);
    const x = rnd(1, 30), lim = rnd(5, 25);
    if (t === 0) return { code: `x = ${x}
if x > ${lim}:
    print("${yes}")
else:
    print("${no}")`, out: x > lim ? yes : no, wrong: [x > lim ? no : yes, `${yes} ${no}`, nothing] };
    if (t === 1) {
      const v = pick([lim, lim + 1, lim - 1]);
      return { code: `x = ${v}
if x >= ${lim}:
    print("A")
else:
    print("B")`, out: v >= lim ? "A" : "B", wrong: [v >= lim ? "B" : "A", "A B", nothing] };
    }
    if (t === 2) {
      const n = rnd(10, 99);
      const [ev, od] = lang === "ru" ? ["чётное", "нечётное"] : ["жұп", "тақ"];
      return { code: `n = ${n}
if n % 2 == 0:
    print("${ev}")
else:
    print("${od}")`, out: n % 2 === 0 ? ev : od, wrong: [n % 2 === 0 ? od : ev, String(n % 2), nothing] };
    }
    if (t === 3) {
      const sc = rnd(40, 100);
      const g = sc >= 85 ? "5" : sc >= 65 ? "4" : sc >= 50 ? "3" : "2";
      return { code: `score = ${sc}
if score >= 85:
    print("5")
elif score >= 65:
    print("4")
elif score >= 50:
    print("3")
else:
    print("2")`, out: g, wrong: ["5", "4", "3", "2"].filter((v) => v !== g) };
    }
    const a = rnd(1, 20), b = rnd(1, 20);
    const res = a > 10 && b < 10;
    return { code: `a = ${a}
b = ${b}
if a > 10 and b < 10:
    print("OK")
else:
    print("NO")`, out: res ? "OK" : "NO", wrong: [res ? "NO" : "OK", "OK NO", nothing] };
  }

  if (/input|output|енгіз|шығар/.test(s)) {
    const t = rnd(0, hard ? 3 : 2);
    const a = rnd(2, 9), b = rnd(2, 9);
    if (t === 0) return { code: `a = ${a}
b = ${b}
print(a, "+", b, "=", a + b)`, out: `${a} + ${b} = ${a + b}`, wrong: [`a + b = ${a + b}`, `${a}+${b}=${a + b}`, `${a} + ${b} = ${a}${b}`] };
    if (t === 1) return { code: `print(${a}, ${b}, sep="-")`, out: `${a}-${b}`, wrong: [`${a} ${b}`, `${a}${b}`, `${a} - ${b}`] };
    if (t === 2) {
      const w = pick(["Python", "Code", "Quest"]);
      return { code: `word = "${w}"
print(word * 2)`, out: w + w, wrong: [`${w} ${w}`, `${w}*2`, "Error"] };
    }
    return { code: `x = "${a}"
y = "${b}"
print(x + y)`, out: `${a}${b}`, wrong: [String(a + b), `${a} ${b}`, "Error"] };
  }

  // variables
  const t = rnd(0, easy ? 1 : 3);
  const a = rnd(2, 12), b = rnd(2, 9);
  if (t === 0) {
    const op = pick(["+", "*", "-"]);
    const v = op === "+" ? a + b : op === "*" ? a * b : a - b;
    return { code: `a = ${a}
b = ${b}
c = a ${op} b
print(c)`, out: String(v), wrong: numWrong(v, op === "*" ? a + b : a * b) };
  }
  if (t === 1) return { code: `x = ${a}
x = x + ${b}
x = x * 2
print(x)`, out: String((a + b) * 2), wrong: numWrong((a + b) * 2, a + b * 2) };
  if (t === 2) {
    const big = a + 10;
    return { code: `a = ${big}
b = ${b}
print(a // b, a % b)`, out: `${Math.floor(big / b)} ${big % b}`, wrong: [`${(big / b).toFixed(1)} ${big % b}`, `${big % b} ${Math.floor(big / b)}`, `${Math.floor(big / b)}`] };
  }
  return { code: `a = ${a}
b = ${b}
a, b = b, a
print(a, b)`, out: `${b} ${a}`, wrong: [`${a} ${b}`, `${b} ${b}`, `${a} ${a}`] };
}

function pyQuestion(type: GenerateReq["type"], p: GenerateReq): QuestionDraft {
  const { lang, difficulty: d, section } = p;
  const s = section.toLowerCase();
  const sn = pySnippet(section, d, lang);
  const wrongs = [...new Set(sn.wrong.filter((w) => w !== sn.out))];
  switch (type) {
    case "test": {
      const { options, answer } = shuffleIdx(sn.out, wrongs);
      return { type: "test", difficulty: d, prompt: T(lang, "Код орындалғанда экранға не шығады?", "Что выведет программа?"), code: sn.code, options, answer, hint: T(lang, "Кодты жолма-жол орында.", "Выполни код построчно.") };
    }
    case "output":
      return { type: "output", difficulty: d, prompt: T(lang, "Код орындалғанда экранға не шығады?", "Что выведет программа?"), code: sn.code, answers: [sn.out], hint: T(lang, "Әр айнымалының мәнін жазып отыр.", "Записывай значение каждой переменной.") };
    case "logic": {
      const { options, answer } = shuffleIdx(sn.out, wrongs);
      return { type: "logic", difficulty: d, prompt: T(lang, `Ойша орында: соңында экранға не шығады?\n${sn.code}`, `Выполни в уме: что будет выведено?\n${sn.code}`), options, answer };
    }
    case "fill": {
      if (/loop|цикл/.test(s)) {
        const n = rnd(3, 9);
        return pick([
          () => ({ type: "fill", difficulty: d, prompt: T(lang, `1-ден ${n}-ге дейінгі сандарды шығаратындай толықтыр`, `Дополни, чтобы вывести числа от 1 до ${n}`), code: `for i in range(1, ___):\n    print(i)`, answers: [String(n + 1)] }),
          () => ({ type: "fill", difficulty: d, prompt: T(lang, `«Сәлем» сөзін ${n} рет шығаратындай толықтыр`, `Дополни, чтобы слово «Привет» вывелось ${n} раз`), code: `___ i in range(${n}):\n    print("${T(lang, "Сәлем", "Привет")}")`, answers: ["for"] }),
          () => ({ type: "fill", difficulty: d, prompt: T(lang, "Цикл i < 5 болғанша қайталансын", "Цикл должен повторяться, пока i < 5"), code: `i = 0\n___ i < 5:\n    print(i)\n    i += 1`, answers: ["while"] }),
        ] as (() => QuestionDraft)[])();
      }
      if (/if|else|шарт/.test(s)) {
        if (rnd(0, 2) === 0) return { type: "fill", difficulty: d, prompt: T(lang, "Шарт орындалмаса, «Жоқ» шығатындай толықтыр", "Дополни, чтобы при ложном условии вывелось «Нет»"), code: `x = int(input())\nif x > 0:\n    print("${T(lang, "Иә", "Да")}")\n___:\n    print("${T(lang, "Жоқ", "Нет")}")`, answers: ["else"] };
        const op = pick([["==", T(lang, "тең", "равно")], [">", T(lang, "үлкен", "больше")], ["<", T(lang, "кіші", "меньше")], ["!=", T(lang, "тең емес", "не равно")]] as const);
        const v = rnd(5, 50);
        return { type: "fill", difficulty: d, prompt: T(lang, `x саны ${v}-ге ${op[1]} болса, «OK» шығатындай толықтыр`, `Дополни: вывести «OK», если x ${op[1]} ${v}`), code: `x = int(input())\nif x ___ ${v}:\n    print("OK")`, answers: [op[0]] };
      }
      if (/input|output|енгіз|шығар/.test(s)) {
        return pick([
          { type: "fill", difficulty: d, prompt: T(lang, "Енгізілген санды бүтін санға айналдыр", "Преобразуй введённое значение в целое число"), code: "n = ___(input())\nprint(n * 2)", answers: ["int"] },
          { type: "fill", difficulty: d, prompt: T(lang, "Пайдаланушыдан атын сұрайтындай толықтыр", "Дополни, чтобы запросить имя у пользователя"), code: 'name = ___("Name: ")\nprint("Hi,", name)', answers: ["input"] },
          { type: "fill", difficulty: d, prompt: T(lang, "Нәтижені экранға шығар", "Выведи результат на экран"), code: "a = 7\nb = 5\n___(a + b)", answers: ["print"] },
        ] as QuestionDraft[]);
      }
      const v = rnd(5, 99), a = rnd(2, 9);
      return pick([
        { type: "fill", difficulty: d, prompt: T(lang, `score айнымалысына ${v} санын меншікте`, `Присвой переменной score значение ${v}`), code: `score ___ ${v}`, answers: ["="] },
        { type: "fill", difficulty: d, prompt: T(lang, `x пен y қосындысы ${a + v} болатындай толықтыр`, `Дополни, чтобы сумма x и y была ${a + v}`), code: `x = ${a}\ny = ___\nprint(x + y)`, answers: [String(v)] },
        { type: "fill", difficulty: d, prompt: T(lang, `${v}-ті ${a}-ке бөлгендегі қалдықты есепте`, `Вычисли остаток от деления ${v} на ${a}`), code: `r = ${v} ___ ${a}\nprint(r)`, answers: ["%"] },
      ] as QuestionDraft[]);
    }
    case "bugfix": {
      if (/loop|цикл/.test(s)) {
        const n = rnd(3, 6);
        return pick([
          { type: "bugfix", difficulty: d, prompt: T(lang, "Цикл тоқтамайды. Қате жолды тауып, түзет", "Цикл не останавливается. Найди и исправь ошибку"), code: `i = 0\nwhile i < ${n}:\n    print(i)\n    i = i - 1`, bugLine: 3, fixes: ["i = i + 1", "i = i * 1", `i = ${n} - 1`], fixAnswer: 0 },
          { type: "bugfix", difficulty: d, prompt: T(lang, "Синтаксистік қатесі бар жолды тап", "Найди строку с синтаксической ошибкой"), code: `for i in range(${n})\n    print(i)`, bugLine: 0, fixes: [`for i in range(${n}):`, `for i in range ${n}:`, `for (i in range(${n})):`], fixAnswer: 0 },
          { type: "bugfix", difficulty: d, prompt: T(lang, `1-ден ${n}-ге дейін шығуы керек, бірақ ${n} шықпайды. Түзет`, `Должно вывести числа от 1 до ${n}, но ${n} не выводится. Исправь`), code: `for i in range(1, ${n}):\n    print(i)`, bugLine: 0, fixes: [`for i in range(1, ${n + 1}):`, `for i in range(0, ${n}):`, `for i in range(${n}):`], fixAnswer: 0 },
        ] as QuestionDraft[]);
      }
      if (/if|else|шарт/.test(s)) {
        const v = rnd(10, 30);
        return pick([
          { type: "bugfix", difficulty: d, prompt: T(lang, "Қатесі бар жолды тауып, түзет", "Найди строку с ошибкой и исправь"), code: `t = ${v}\nif t > 20\n    print("OK")`, bugLine: 1, fixes: ["if t > 20:", "if t > 20 then", "if (t > 20)"], fixAnswer: 0 },
          { type: "bugfix", difficulty: d, prompt: T(lang, "Салыстыру дұрыс жазылмаған. Түзет", "Сравнение записано неверно. Исправь"), code: `x = ${v}\nif x = ${v}:\n    print("OK")`, bugLine: 1, fixes: [`if x == ${v}:`, `if x => ${v}:`, `if x := ${v}`], fixAnswer: 0 },
          { type: "bugfix", difficulty: d, prompt: T(lang, "Шегініс (отступ) қате. Қай жол?", "Ошибка в отступе. Какая строка?"), code: `t = ${v}\nif t > 0:\nprint("+")`, bugLine: 2, fixes: ['    print("+")', 'print "+"', 'print("+"):'], fixAnswer: 0 },
        ] as QuestionDraft[]);
      }
      if (/input|output|енгіз|шығар/.test(s))
        return pick([
          { type: "bugfix", difficulty: d, prompt: T(lang, "Бағдарлама қатемен тоқтайды. Қай жол кінәлі?", "Программа падает с ошибкой. Какая строка виновата?"), code: `n = input("n: ")\nprint(n + 1)`, bugLine: 0, fixes: ['n = int(input("n: "))', 'n = str(input("n: "))', 'n = input("n: ") + 1'], fixAnswer: 0 },
          { type: "bugfix", difficulty: d, prompt: T(lang, "Қатесі бар жолды тауып, түзет", "Найди строку с ошибкой и исправь"), code: `name = "Ali"\nprint("Hello, name)`, bugLine: 1, fixes: ['print("Hello,", name)', 'print(Hello, name)', 'print("Hello," name)'], fixAnswer: 0 },
        ] as QuestionDraft[]);
      const v = rnd(10, 16);
      return pick([
        { type: "bugfix", difficulty: d, prompt: T(lang, "Қатесі бар жолды тауып, түзет", "Найди строку с ошибкой и исправь"), code: `age = ${v}\nprint("Age:" age)`, bugLine: 1, fixes: ['print("Age:", age)', 'print("Age:" + age)', "print(Age: age)"], fixAnswer: 0 },
        { type: "bugfix", difficulty: d, prompt: T(lang, "Айнымалы аты дұрыс емес. Түзет", "Неверное имя переменной. Исправь"), code: `2x = ${v}\nprint(2x)`, bugLine: 0, fixes: [`x2 = ${v}`, `2 x = ${v}`, `x-2 = ${v}`], fixAnswer: 0 },
        { type: "bugfix", difficulty: d, prompt: T(lang, "Бағдарлама қатемен тоқтайды. Түзет", "Программа падает с ошибкой. Исправь"), code: `a = ${v}\nb = "5"\nprint(a + b)`, bugLine: 1, fixes: ["b = 5", "b = '5'", "b = five"], fixAnswer: 0 },
      ] as QuestionDraft[]);
    }
    case "match": {
      const sets = [
        [["int", T(lang, "Бүтін сан", "Целое число")], ["float", T(lang, "Бөлшек сан", "Дробное число")], ["str", T(lang, "Мәтін", "Строка")], ["bool", "True / False"]],
        [["print()", T(lang, "Экранға шығару", "Вывод на экран")], ["input()", T(lang, "Енгізу", "Ввод")], ["len()", T(lang, "Ұзындық", "Длина")], ["range()", T(lang, "Сандар тізбегі", "Диапазон чисел")]],
        [["==", T(lang, "Тең", "Равно")], ["!=", T(lang, "Тең емес", "Не равно")], [">=", T(lang, "Үлкен немесе тең", "Больше или равно")], ["%", T(lang, "Бөлудің қалдығы", "Остаток от деления")]],
      ] as [string, string][][];
      return { type: "match", difficulty: d, prompt: T(lang, "Сәйкестендір", "Сопоставь"), pairs: pick(sets) };
    }
    case "dragdrop": {
      const a = rnd(2, 9), b = rnd(2, 9);
      const items = /loop|цикл/.test(s)
        ? ["s = 0", `for i in range(${a}):`, "    s = s + i", "print(s)"]
        : /if|else|шарт/.test(s)
          ? ["x = int(input())", "if x > 0:", '    print("+")', "else:", '    print("-")']
          : [`a = ${a}`, `b = ${b}`, "c = a + b", "print(c)"];
      return { type: "dragdrop", difficulty: d, prompt: T(lang, "Код жолдарын дұрыс ретпен орналастыр", "Расставь строки кода в правильном порядке"), items };
    }
  }
}

export function mockGenerate(p: GenerateReq): QuestionDraft[] {
  const isPython = /python/i.test(p.topic);
  if (isPython) {
    const out: QuestionDraft[] = [];
    const seen = new Set<string>();
    for (let tries = 0; out.length < p.count && tries < p.count * 15; tries++) {
      const q = pyQuestion(p.type, p);
      const key = JSON.stringify(q);
      if (seen.has(key) && tries < p.count * 10) continue;
      seen.add(key);
      out.push(q);
    }
    return out;
  }
  // other topics: draw from the curated question bank of the matching quest
  const quest = QUESTS.find((q) => q.title.kk === p.topic || q.title.ru === p.topic);
  const pool = (quest ? quest.levels.flatMap((l) => l.questions) : QUESTS.filter((q) => q.grades.includes(p.grade)).flatMap((q) => q.levels.flatMap((l) => l.questions))).filter((q) => q.type !== "minigame");
  const exact = pool.filter((q) => q.type === p.type);
  const src = (exact.length ? exact : pool).sort(() => Math.random() - 0.5);
  if (!src.length) return Array.from({ length: p.count }, () => pyQuestion(p.type, { ...p, section: "variables" }));
  return Array.from({ length: p.count }, (_, i) => {
    const { id: _id, ...rest } = src[i % src.length];
    void _id;
    return { ...rest, difficulty: p.difficulty } as QuestionDraft;
  });
}

export function mockAnalytics(a: AnalyticsReq) {
  const weak = a.weakTopics[0];
  const hard = a.hardQuestions[0];
  if (a.lang === "ru")
    return `**AI-анализ:** средний результат класса ${a.className} — ${a.average}%. ${weak ? `Больше всего ошибок в теме «${weak.title}» (${weak.pct}%).` : ""} ${hard ? `Самый сложный вопрос: «${hard.text}» — верно ответили лишь ${hard.pct}%.` : ""}\n\n**Рекомендации:**\n- На следующем уроке разобрать тему «${weak?.title ?? "—"}» на 2–3 практических примерах.\n- Сгенерировать в AI-генераторе 10 заданий среднего уровня по этой теме.\n${a.inactive.length ? `- Поговорить с неактивными учениками: ${a.inactive.join(", ")}.` : "- Все ученики активны — отличная работа!"}\n${a.top.length ? `- Предложить лидерам (${a.top.slice(0, 2).join(", ")}) роль помощников.` : ""}`;
  return `**AI талдауы:** ${a.className} сыныбының орташа нәтижесі — ${a.average}%. ${weak ? `Оқушылардың көпшілігі «${weak.title}» тақырыбында қателеседі (${weak.pct}%).` : ""} ${hard ? `Ең қиын сұрақ: «${hard.text}» — тек ${hard.pct}% дұрыс жауап берді.` : ""}\n\n**Ұсыныстар:**\n- Келесі сабақта «${weak?.title ?? "—"}» тақырыбы бойынша қосымша практикалық тапсырмалар орындау.\n- AI генератор арқылы осы тақырыпқа орташа деңгейдегі 10 тапсырма жасау.\n${a.inactive.length ? `- Белсенді емес оқушылармен жеке жұмыс: ${a.inactive.join(", ")}.` : "- Барлық оқушы белсенді — керемет!"}\n${a.top.length ? `- Үздік оқушыларды (${a.top.slice(0, 2).join(", ")}) көмекші ретінде тарту.` : ""}`;
}
