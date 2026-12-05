(function () {
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  function setupThemeAndMenu() {
    var doc = document.documentElement;
    var btn = document.querySelector("[data-theme-toggle]");
    function syncLabel() {
      if (btn) btn.textContent = doc.dataset.theme === "dark" ? "Світла тема" : "Темна тема";
    }
    syncLabel();
    if (btn) {
      btn.addEventListener("click", function () {
        doc.dataset.theme = doc.dataset.theme === "dark" ? "light" : "dark";
        store.set("fp-theme", doc.dataset.theme);
        syncLabel();
      });
    }

    var side = document.getElementById("side");
    var menuBtn = document.querySelector("[data-menu]");
    if (menuBtn && side) {
      menuBtn.addEventListener("click", function () { side.classList.toggle("is-open"); });
      side.addEventListener("click", function (e) { if (e.target.closest("a")) side.classList.remove("is-open"); });
    }
  }

  function setupSearch() {
    var modal = document.getElementById("searchModal");
    var input = document.getElementById("searchInput");
    var list = document.getElementById("searchResults");
    if (!modal || !input || !list) return;

    function render(query) {
      var q = query.trim().toLowerCase();
      var items = (window.FP_SEARCH || [])
        .filter(function (x) { return !q || x.t.toLowerCase().indexOf(q) !== -1 || x.c.toLowerCase().indexOf(q) !== -1; })
        .slice(0, 30);
      list.textContent = "";
      items.forEach(function (item) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        var small = document.createElement("small");
        a.href = item.u;
        a.textContent = item.t;
        small.textContent = item.c;
        a.appendChild(small);
        li.appendChild(a);
        list.appendChild(li);
      });
    }

    function open() { modal.hidden = false; input.value = ""; render(""); input.focus(); }
    function close() { modal.hidden = true; }

    document.querySelectorAll("[data-search-open]").forEach(function (b) { b.addEventListener("click", open); });
    input.addEventListener("input", function () { render(input.value); });
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest("a")) close(); });
    addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
      if (e.key === "Escape") close();
    });
  }

  function setupProgress() {
    var boxes = Array.from(document.querySelectorAll("[data-done]"));
    var scope = document.querySelector("[data-progress-scope]");

    function updateSummary() {
      if (!scope) return;
      var maxPts = Number(scope.dataset.maxPts) || 0;
      var doneCount = 0;
      var donePts = 0;
      boxes.forEach(function (box) {
        if (!box.checked) return;
        doneCount += 1;
        var card = box.closest("[data-pts]");
        if (card) donePts += Number(card.dataset.pts) || 0;
      });
      var pct = boxes.length ? Math.round((doneCount / boxes.length) * 100) : 0;
      var textEl = scope.querySelector("[data-progress-text]");
      var fillEl = scope.querySelector("[data-progress-fill]");
      if (textEl) {
        textEl.textContent = maxPts > 0
          ? doneCount + " з " + boxes.length + " завдань (" + donePts + " / " + maxPts + " балів)"
          : doneCount + " з " + boxes.length + " завдань розібрано (" + pct + "%)";
      }
      if (fillEl) fillEl.style.width = pct + "%";
    }

    boxes.forEach(function (box) {
      var key = "fp-done:" + box.dataset.done;
      var card = box.closest(".problem");
      box.checked = store.get(key) === "1";
      if (card) card.classList.toggle("is-done", box.checked);
      box.addEventListener("change", function () {
        if (card) card.classList.toggle("is-done", box.checked);
        if (box.checked) store.set(key, "1"); else store.del(key);
        updateSummary();
      });
    });

    var expandBtn = document.querySelector("[data-expand-all]");
    var collapseBtn = document.querySelector("[data-collapse-all]");
    if (expandBtn) {
      expandBtn.addEventListener("click", function () {
        document.querySelectorAll("details.fold").forEach(function (d) { d.open = true; });
      });
    }
    if (collapseBtn) {
      collapseBtn.addEventListener("click", function () {
        document.querySelectorAll("details.fold").forEach(function (d) { d.open = false; });
      });
    }

    addEventListener("beforeprint", function () {
      document.querySelectorAll("details.fold").forEach(function (d) { d.open = true; });
    });

    updateSummary();
  }

  function setupTimer() {
    var root = document.querySelector("[data-timer]");
    if (!root) return;
    var display = root.querySelector("[data-timer-display]");
    var totalSeconds = 120 * 60;
    var remaining = totalSeconds;
    var intervalId = null;

    function draw() {
      var mins = Math.floor(remaining / 60);
      var secs = remaining % 60;
      display.textContent = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
    }
    function stop() { if (intervalId) { clearInterval(intervalId); intervalId = null; } }

    root.querySelector("[data-timer-start]").addEventListener("click", function () {
      if (intervalId) return;
      intervalId = setInterval(function () {
        if (remaining > 0) { remaining -= 1; draw(); } else { stop(); }
      }, 1000);
    });
    root.querySelector("[data-timer-pause]").addEventListener("click", stop);
    root.querySelector("[data-timer-reset]").addEventListener("click", function () {
      stop();
      remaining = totalSeconds;
      draw();
    });
    draw();
  }

  var DRILL_BANKS = {
    patterns: [
      {
        q: "З 10 серверів 4 застарілі. Випадково вибираємо 2 сервери БЕЗ повернення. Який закон має кількість застарілих?",
        options: ["Binomial(2, 0.4)", "Hypergeometric(10, 4, 2)", "Geometric(0.4)", "Poisson(0.8)"],
        answer: 1,
        why: "Ключові слова: скінченна вибірка без повернення. Ймовірність успіху змінюється після першого кроку, тому це гіпергеометричний закон.",
      },
      {
        q: "Сервер робить незалежні спроби з імовірністю успіху p. Рахуємо номер спроби, на якій стався ДРУГИЙ успіх.",
        options: ["Geometric(p)", "Binomial(2, p)", "Negative Binomial(r=2, p)", "Gamma(2, p)"],
        answer: 2,
        why: "Очікування першого успіху це Geometric(p), а очікування r-го успіху (тут r=2) в дискретних випробуваннях Бернуллі дає Negative Binomial(2, p).",
      },
      {
        q: "Склали два незалежні часи очікування Exp(1/2). Який закон має їхня сума?",
        options: ["Exp(1)", "Gamma(2, 1/2)", "Gamma(1/2, 2)", "Poisson(1)"],
        answer: 1,
        why: "Сума k незалежних Exp(lambda) має закон Gamma(k, lambda) за rate-конвенцією. Тут k=2, lambda=1/2. (Exp(1) був би мінімумом, а не сумою.)",
      },
      {
        q: "X ~ Bin(500, 0.004). Потрібне наближення рідкісних подій. Який закон і параметр обрати?",
        options: ["Poisson(0.004)", "Poisson(2)", "Normal(2, 2)", "Exponential(2)"],
        answer: 1,
        why: "Велике n і мале p дають пуассонівське наближення з параметром lambda = np = 500 * 0.004 = 2.",
      },
      {
        q: "Відомо, що запит викликав тривогу A. Потрібно знайти ймовірність, що сервер був у деградованому режимі D.",
        options: ["Класична формула |A|/|Omega|", "Формула Байєса", "Нерівність Чебишова", "Твірна функція G_X(s)"],
        answer: 1,
        why: "Відомий наслідок (тривога), а питають про приховану причину (режим сервера). Спочатку повна ймовірність P(A), потім Байєс P(D|A).",
      },
      {
        q: "Дано щільність f_T(t) = t/2 на [0, 2] і Y = T^2. Потрібно знайти лише E[Y]. Який шлях найкоротший?",
        options: ["Обов'язково знайти щільність f_Y(y) через Якобіан", "Прямо порахувати інтеграл від t^2 * f_T(t) на [0, 2]", "Піднести (E[T])^2 до квадрата", "Застосувати ЦГТ"],
        answer: 1,
        why: "За правилом LOTUS маємо E[g(T)] = інтеграл g(t) f_T(t) dt. Знаходити щільність Y не потрібно, а E[T^2] не дорівнює (E[T])^2.",
      },
      {
        q: "Є 100 незалежних часів запитів із відомим середнім 2 і дисперсією 4, але НЕВІДОМИМ розподілом. Потрібна ГАРАНТОВАНА верхня межа для P(|T_bar - 2| >= 0.5).",
        options: ["Центральна гранична теорема (Phi)", "Нерівність Чебишова", "Наближення Пуассона", "Формула Байєса"],
        answer: 1,
        why: "Слово гарантована межа без знання форми закону означає Чебишова: Var(T_bar)/0.5^2 = 0.04/0.25 = 0.16. ЦГТ дає наближення, а не гарантію.",
      },
      {
        q: "Для S ~ Bin(400, 0.3) потрібно наблизити ймовірність ОДНІЄЇ точки P(S = 120).",
        options: ["Інтегральна формула через Phi", "Локальна нормальна формула (1/s) * phi((k-m)/s)", "P(S = 120) = 0, бо наближення нормальне", "Нерівність Маркова"],
        answer: 1,
        why: "Для точної цілої точки k у великому біноміальному розподілі працює локальна теорема Муавра-Лапласа: (1/s) * phi((k-m)/s).",
      },
      {
        q: "Для S ~ Bin(400, 0.3) потрібно наблизити P(S <= 130) за допомогою Phi.",
        options: ["Phi((130 - 120) / sqrt(84))", "Phi((130.5 - 120) / sqrt(84))", "Phi((129.5 - 120) / sqrt(84))", "1 - Phi((130.5 - 120) / sqrt(84))"],
        answer: 1,
        why: "Поправка на неперервність: ціле число 130 займає стовпчик до 130.5. Тому верхня межа 130 + 0.5 = 130.5.",
      },
      {
        q: "Події йдуть потоком Пуассона 3 на годину. Яка ймовірність, що за 20 хвилин не буде жодної події?",
        options: ["e^(-60)", "e^(-3)", "e^(-1)", "1 - e^(-1)"],
        answer: 2,
        why: "Спочатку узгоджуємо одиниці часу: 20 хвилин це 1/3 години. Параметр m = lambda * t = 3 * (1/3) = 1. Тоді P(N=0) = e^(-1).",
      },
      {
        q: "Для стандартного процесу Вінера W(t) треба знайти розподіл W(3) - W(1).",
        options: ["N(0, 3)", "N(0, 2)", "N(1, 2)", "Pois(2)"],
        answer: 1,
        why: "Приріст W(t) - W(s) має закон N(0, t - s). Тут t - s = 3 - 1 = 2, отже середнє 0 і дисперсія 2.",
      },
      {
        q: "Дано спільну щільність f(x, y) = 2 на трикутнику 0 < y < x < 1. Як миттєво перевірити незалежність X і Y?",
        options: ["Порахувати інтеграл E(XY)", "Носій є трикутником, а не прямокутником, отже X і Y залежні", "Щільність стала, отже вони незалежні", "Порахувати кореляцію"],
        answer: 1,
        why: "Незалежні величини зобов'язані мати прямокутний носій A x B. Тут межа y залежить від x (y < x), тому величини залежні одразу з геометрії носія.",
      },
    ],
    tf: [
      { q: "A1 / R1: Сигма-алгебра замкнена щодо зліченних об'єднань своїх подій.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Це третя аксіома сигма-алгебри (F3): якщо A_1, A_2, ... належать F, то їхнє зліченне об'єднання теж у F." },
      { q: "R2: На нескінченному просторі кожна алгебра подій автоматично є сигма-алгеброю.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Алгебра замкнена лише щодо скінченних об'єднань. Контрприклад: скінченні й коскінченні підмножини N (об'єднання парних чисел не входить до алгебри)." },
      { q: "R3: Одноточкова множина {x} є борелевою підмножиною R.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. {x} = перетин інтервалів (x - 1/n, x] по всіх n >= 1, а сигма-алгебра замкнена щодо зліченних перетинів." },
      { q: "A2 / R4: У кожному скінченному ймовірнісному просторі P(A) = |A| / |Omega|.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Лише коли всі результати рівноймовірні. Контрприклад: нечесна монета з P(H)=0.7, P(T)=0.3." },
      { q: "R5: Дві події з додатною ймовірністю можуть бути одночасно несумісними й незалежними.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Несумісність дає P(AB)=0, а незалежність дає P(AB)=P(A)P(B) > 0. Разом це неможливо." },
      { q: "R6: Попарна незалежність трьох подій гарантує їхню взаємну незалежність.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Контрприклад: дві чесні монети, A=перша герб, B=друга герб, C=результати збіглися. Попарно незалежні, але P(ABC)=1/4 != 1/8." },
      { q: "R7: Якщо P(B) > 0 і P(A | B) = P(A), то події A і B незалежні.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Множимо обидві частини на P(B) і отримуємо P(A cap B) = P(A)P(B)." },
      { q: "R8: Формула E(X + Y) = EX + EY вимагає незалежності X і Y.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Лінійність сподівання виконується ЗАВЖДИ. Незалежність потрібна для E(XY)=EX*EY і для Var(X+Y)=Var X + Var Y." },
      { q: "R9: Якщо Cov(X, Y) = 0, то X і Y обов'язково незалежні.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Контрприклад: X рівномірна на {-1, 0, 1}, Y = X^2. Тут Cov(X,Y) = 0, але Y повністю визначається через X." },
      { q: "R10: Щільність імовірності f(x) може набувати значень більших за 1.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Наприклад, U[0, 1/2] має f(x) = 2 на [0, 1/2]. Площа все одно 2 * 1/2 = 1." },
      { q: "A3 / R11: Якщо X має щільність, то P(X = 2) = 0.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Інтеграл від 2 до 2 дорівнює 0. Окрема точка має ширину 0." },
      { q: "R12: Стрибок функції розподілу F розміру 0.2 у точці a означає P(X = a) = 0.2.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. За властивістю CDF завжди P(X = a) = F(a) - F(a-)." },
      { q: "R13: Нерівність Чебишова гарантує P(|X - EX| < 3*sigma) >= 8/9 при Var X > 0.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Хвіст P(|X - EX| >= 3*sigma) <= sigma^2 / (9*sigma^2) = 1/9, отже середина >= 1 - 1/9 = 8/9." },
      { q: "R14: Збіжність за розподілом завжди тягне збіжність за ймовірністю до тієї самої величини.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Лише якщо границя стала c. Контрприклад: X ~ Bern(1/2), X_n = 1 - X мають однаковий закон, але |X_n - X| = 1 завжди." },
      { q: "R15: У процесі Пуассона кількості на неперетинних інтервалах незалежні, але значення N(s) і N(t) при 0 < s < t не зобов'язані бути незалежними.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Насправді N(s) і N(t) завжди залежні: Cov(N(s), N(t)) = lambda * s > 0, бо N(t) включає всі події з [0, s]." },
      { q: "R16: Стандартний вінерівський процес має незалежні значення в різні додатні моменти часу.", options: ["Правда (True)", "Хиба (False)"], answer: 1, why: "Хиба. Незалежні ПРИРОСТИ на неперетинних інтервалах, а не значення. Значення залежні: Cov(W(s), W(t)) = min(s, t) > 0." },
      { q: "A4: У незалежних випробуваннях Bernoulli(p) час очікування другого успіху має від'ємно-біноміальний закон.", options: ["Правда (True)", "Хиба (False)"], answer: 0, why: "Правда. Це Negative Binomial(r=2, p) з носієм k = 2, 3, ..." },
    ],
    parts34: [
      {
        q: "Дано f_T(t) = t/2 на [0, 2]. Чому не можна написати лише F_T(t) = t^2/4 без уточнень?",
        options: ["Бо інтеграл неправильний", "Бо повна CDF має задавати всі три гілки: 0 при t < 0, t^2/4 на [0, 2], і 1 при t > 2", "Бо CDF має бути менша за щільність", "Бо F_T(t) не існує в точці 2"],
        answer: 1,
        why: "На іспиті прямо пишуть: Find the complete CDF, including t < 0 and t > 2. Без лівої гілки 0 і правої гілки 1 знімають бали.",
      },
      {
        q: "Якщо X ~ Exp(1/4) (rate-конвенція), чому дорівнює E[X]?",
        options: ["1/4", "4", "1/16", "2"],
        answer: 1,
        why: "lambda = 1/4 це інтенсивність (rate), тому середній час очікування E[X] = 1 / lambda = 4.",
      },
      {
        q: "На трикутнику 0 < y < x < 1 зі щільністю 2 шукаємо маргінальну f_X(x). Яку змінну інтегруємо і в яких межах?",
        options: ["Інтегруємо по x від 0 до 1", "Інтегруємо по y від 0 до x", "Інтегруємо по y від x до 1", "Інтегруємо по x від y до 1"],
        answer: 1,
        why: "Щоб залишилась функція від x, прибираємо (інтегруємо) іншу змінну y. У нерівності 0 < y < x < 1 змінна y лежить між 0 і x.",
      },
      {
        q: "Якщо T_1, ..., T_100 незалежні з дисперсією 4, чому дорівнює Var(T_bar), де T_bar = (1/100) * sum T_i?",
        options: ["4 / 10 = 0.4", "4 / 100 = 0.04", "4 * 100 = 400", "4"],
        answer: 1,
        why: "Дисперсія середнього дорівнює sigma^2 / n = 4 / 100 = 0.04. Стандартне відхилення (корінь) дорівнює 2 / 10 = 0.2.",
      },
      {
        q: "Що саме в задачі про T_bar потребує незалежності величин T_1, ..., T_100?",
        options: ["Лише E[T_bar] = mu", "Var(T_bar) = sigma^2 / n (і далі ЦГТ), але НЕ E[T_bar]", "Нічого, все виконується без незалежності", "Лише лінійність сподівання"],
        answer: 1,
        why: "Сподівання завжди лінійне без незалежності. Незалежність потрібна, щоб дисперсія суми дорівнювала сумі дисперсій (без коваріацій).",
      },
      {
        q: "Чим принципово відрізняються Закон великих чисел (LLN) і Центральна гранична теорема (CLT)?",
        options: ["Це дві назви однієї теореми", "LLN каже, що T_bar прямує до mu; CLT каже, що масштабована похибка sqrt(n)(T_bar - mu)/sigma має наближено N(0, 1)", "LLN працює лише для нормальних, а CLT для всіх", "CLT дає точну гарантовану нерівність"],
        answer: 1,
        why: "LLN пояснює стабілізацію середнього біля mu. CLT описує форму коливань навколо mu, щоб рахувати ймовірності через Phi.",
      },
      {
        q: "Який знак правильний у нерівності Чебишова P(|T_bar - 2| >= 0.5) [?] 0.16?",
        options: ["= (точна рівність)", "<= (верхня межа)", ">= (нижня межа)", "~= (наближення)"],
        answer: 1,
        why: "Чебишов дає гарантовану верхню межу (<=), а не точне значення і не наближення. Для внутрішньої події |T_bar - 2| < 0.5 знак буде >= 0.84.",
      },
      {
        q: "У потоці Пуассона з rate = 2 за годину вже прийшло 5 подій за першу годину. Яка ймовірність, що між годинами 1 і 3 прийде 1 подія?",
        options: ["Залежить від числа 5, треба Байєс", "Ігноруємо першу годину за незалежністю приростів: Pois(2 * 2) = Pois(4), P = 4 * e^(-4)", "Pois(2), P = 2 * e^(-2)", "Pois(6), P = 6 * e^(-6)"],
        answer: 1,
        why: "Інтервали (0, 1] і (1, 3] не перетинаються, отже прирости незалежні. Довжина другого інтервалу 3 - 1 = 2 год, параметр 2 * 2 = 4.",
      },
      {
        q: "Чому дорівнює Cov(W(1/2), W(2)) для стандартного вінерівського процесу?",
        options: ["0", "1/2", "3/2", "2"],
        answer: 1,
        why: "За формулою Cov(W(s), W(t)) = min(s, t). Тут min(1/2, 2) = 1/2.",
      },
      {
        q: "У задачі X ~ N(2, 9) питають P(X > 5). На що ділити при стандартизації?",
        options: ["На 9, бо 9 це другий параметр", "На 3 = sqrt(9), бо 9 це дисперсія sigma^2, а ділимо на sigma", "На 2", "На 4.5"],
        answer: 1,
        why: "У записі N(mu, sigma^2) друге число 9 це дисперсія, тому sigma = 3. Тоді z = (5 - 2) / 3 = 1 і P(X > 5) = 1 - Phi(1).",
      },
      {
        q: "Яке перетворення має закон Y = 2X + 1, якщо X ~ U[0, 1]?",
        options: ["U[0, 2] зі щільністю 1", "U[1, 3] зі щільністю 1/2", "U[1, 3] зі щільністю 2", "U[1, 2] зі щільністю 1"],
        answer: 1,
        why: "Носій [0, 1] переходить у [1, 3] довжини 2. Щоб площа лишилася 1, висота (щільність) має бути 1/2.",
      },
      {
        q: "Як просто й коректно пояснити, чому W(1) і W(3) не є незалежними?",
        options: ["Бо процес Вінера дискретний", "Бо Cov(W(1), W(3)) = 1 != 0, і значення W(3) = W(1) + (W(3)-W(1)) включає в себе W(1)", "Бо W(1) і W(3) мають різне середнє", "Бо вони несумісні"],
        answer: 1,
        why: "Обидва аргументи бездоганні й прості: коваріація дорівнює 1 (не нуль), а змістовно W(3) стартує від W(1) і ділить із ним увесь рух на [0, 1].",
      },
    ],
  };

  function setupTrainer() {
    var root = document.querySelector("[data-trainer]");
    if (!root) return;
    var stage = root.querySelector("[data-trainer-stage]");
    var scoreEl = root.querySelector("[data-trainer-score]");
    var missedBtn = root.querySelector("[data-trainer-missed]");

    var state = {
      mode: "patterns",
      deck: DRILL_BANKS.patterns.slice(),
      index: 0,
      answered: {},
      missed: [],
    };

    function updateScore() {
      var keys = Object.keys(state.answered);
      var correct = keys.filter(function (k) { return state.answered[k].ok; }).length;
      scoreEl.textContent = "Правильно: " + correct + " / " + keys.length + " (всього " + state.deck.length + ")";
      missedBtn.hidden = state.missed.length === 0;
    }

    function renderCard() {
      var item = state.deck[state.index];
      var rec = state.answered[state.index];
      stage.textContent = "";

      var qnum = document.createElement("div");
      qnum.className = "trainer-qnum";
      qnum.textContent = "Питання " + (state.index + 1) + " з " + state.deck.length;
      stage.appendChild(qnum);

      var prompt = document.createElement("div");
      prompt.className = "trainer-prompt";
      prompt.textContent = item.q;
      stage.appendChild(prompt);

      var opts = document.createElement("div");
      opts.className = "trainer-options";
      item.options.forEach(function (label, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "opt-btn";
        b.textContent = label;
        if (rec) {
          b.disabled = true;
          if (idx === item.answer) b.classList.add("is-correct");
          else if (idx === rec.pick) b.classList.add("is-wrong");
        }
        b.addEventListener("click", function () {
          var ok = idx === item.answer;
          state.answered[state.index] = { pick: idx, ok: ok };
          if (!ok && state.missed.indexOf(item) === -1) state.missed.push(item);
          updateScore();
          renderCard();
        });
        opts.appendChild(b);
      });
      stage.appendChild(opts);

      if (rec) {
        var fb = document.createElement("div");
        fb.className = "trainer-feedback " + (rec.ok ? "ok" : "bad");
        fb.textContent = (rec.ok ? "Вірно. " : "Не зовсім. ") + item.why;
        stage.appendChild(fb);
      }
    }

    function loadMode(mode, customDeck) {
      state.mode = mode;
      state.deck = customDeck ? customDeck.slice() : DRILL_BANKS[mode].slice();
      state.index = 0;
      state.answered = {};
      if (!customDeck) state.missed = [];
      root.querySelectorAll(".mode-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.dataset.mode === mode);
      });
      updateScore();
      renderCard();
    }

    root.querySelectorAll(".mode-btn").forEach(function (b) {
      b.addEventListener("click", function () { loadMode(b.dataset.mode); });
    });

    root.querySelector("[data-trainer-prev]").addEventListener("click", function () {
      state.index = (state.index - 1 + state.deck.length) % state.deck.length;
      renderCard();
    });
    root.querySelector("[data-trainer-next]").addEventListener("click", function () {
      state.index = (state.index + 1) % state.deck.length;
      renderCard();
    });
    root.querySelector("[data-trainer-shuffle]").addEventListener("click", function () {
      var copy = state.deck.slice();
      for (var i = copy.length - 1; i > 0; i -= 1) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
      }
      loadMode(state.mode, copy);
    });
    missedBtn.addEventListener("click", function () {
      if (state.missed.length) {
        var retry = state.missed.slice();
        state.missed = [];
        loadMode(state.mode, retry);
      }
    });

    loadMode("patterns");
  }

  setupThemeAndMenu();
  setupSearch();
  setupProgress();
  setupTimer();
  setupTrainer();
})();
