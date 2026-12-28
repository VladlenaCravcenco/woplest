import { state } from "../runtime.js";

/* ---------- i18n ---------- */
export var D = {
  ru: {
    days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    full: [
      "Понедельник",
      "Вторник",
      "Среда",
      "Четверг",
      "Пятница",
      "Суббота",
      "Воскресенье",
    ],
    mon: [
      "января",
      "февраля",
      "марта",
      "апреля",
      "мая",
      "июня",
      "июля",
      "августа",
      "сентября",
      "октября",
      "ноября",
      "декабря",
    ],
    monN: [
      "Январь",
      "Февраль",
      "Март",
      "Апрель",
      "Май",
      "Июнь",
      "Июль",
      "Август",
      "Сентябрь",
      "Октябрь",
      "Ноябрь",
      "Декабрь",
    ],
    app: "Недельный планер",
    cur: "Текущая",
    prevW: "Предыдущая неделя",
    nextW: "Следующая неделя",
    notif: "Включить уведомления",
    notifT: "Системные уведомления браузера",
    report: "Отчёт",
    newWeek: "Новая неделя",
    empty: "Пусто",
    ph: "Новая задача",
    add: "Добавить",
    addA: function (d) {
      return "Новая задача на " + d;
    },
    st: { todo: "Не начата", doing: "В процессе", done: "Готово" },
    urgent: "Срочно",
    doneT: "Отметить выполненной",
    undoT: "Вернуть в работу",
    statusL: "Состояние",
    weekOf: function (a, b) {
      return a + " из " + b;
    },
    urgentOn: "Отметить как срочную",
    urgentOff: "Снять срочность",
    pin: "Каждую неделю",
    pinOn: "Повторять каждую неделю",
    pinOff: "Не повторять",
    carryPrev: "перенесено с прошлой недели",
    carryFrom: function (d) {
      return "перенесено с " + d;
    },
    editT: "Нажмите, чтобы изменить",
    remindT: function (t) {
      return "Напоминание в " + t;
    },
    remindSet: "Настроить напоминание",
    remindAt: "Напомнить в",
    timeA: "Время напоминания",
    remove: "убрать",
    remindNote: "Повторяется каждый день, пока задача не выполнена.",
    dayL: "День",
    dayA: "День недели",
    del: "Удалить",
    delSure: "Точно удалить?",
    toastK: "Пора взяться",
    start: "Начать",
    snooze: "Через 30 мин",
    close: "Закрыть",
    toastTab: function (n) {
      return "(" + n + ") Пора взяться за задачу";
    },
    sysTitle: "Пора взяться за задачу",
    sDone: "выполнено",
    sDoing: "в процессе",
    sTodo: "не начато",
    sUrg: "срочных",
    barA: function (a, b) {
      return "Выполнено " + a + " из " + b;
    },
    sync: {
      connecting: "Подключение…",
      saving: "Сохраняю…",
      saved: "Сохранено",
      local: "Только в этом браузере",
      offline: "Нет связи с хранилищем",
      error: "Не удалось сохранить",
      noaccess: "Нет прав на запись (нужен доступ «Участник»)",
      saved_c: "Синхронизировано",
      saving_c: "Синхронизация…",
      offline_c: "Нет сети · сохранено на устройстве",
      error_c: "Ошибка синхронизации · данные на устройстве",
      locked: "Только на этом устройстве",
      toolarge: "Слишком много данных для облака",
    },
    langA: "Язык",
    setT: "Настройки",
    setBtn: "Настройки",
    setLang: "Язык",
    setTz: "Часовой пояс",
    setLook: "Оформление",
    setSound: "Звук",
    rTitle: function (r) {
      return "Отчёт за неделю " + r;
    },
    rCount: function (a, b) {
      return "Выполнено " + a + " из " + b;
    },
    hDone: "Выполнено",
    hDoing: "В процессе",
    hTodo: "Не начато",
    nothing: "— пока ничего",
    noneDone: "Пока ничего не выполнено.",
    tzT: "Часовой пояс для напоминаний",
    tzAuto: "Авто (устройство)",
    tzNow: function (z) {
      return "Сейчас там: " + z;
    },
    lsAll: "Все",
    toCal: "Поставить в календарь",
    toCalHint:
      "Записи без даты: выберите дату справа, и запись появится в календаре.",
    allHint:
      "Здесь все планы и встречи вместе. Новые добавляйте во вкладках «Планы» и «Встречи».",
    evKind: "Тип",
    kEv: "Событие",
    kPlan: "План",
    kAppt: "Встреча",
    micB: "Голос в текст",
    micStop: "Остановить запись",
    repW: "Неделя",
    repM: "Месяц",
    repPer: "Период отчёта",
    rTitleM: function (r) {
      return "Отчёт за " + r;
    },
    urgMark: "срочно",
    copy: "Копировать текст",
    copied: "Скопировано",
    dl: "Скачать .md",
    closeB: "Закрыть",
    repLang: "Язык отчёта",
    endT: "Эта неделя закончилась",
    endP: function (n) {
      return n
        ? "Не завершено задач: " +
            n +
            ". Создайте новую неделю, они перенесутся на понедельник."
        : "Создайте новую неделю, когда будете готовы.";
    },
    nwT: function (d) {
      return "Новая неделя с " + d;
    },
    nwP: function (n, r) {
      var s = n
        ? "Незавершённые задачи (" + n + ") уйдут в понедельник новой недели. "
        : "Незавершённых задач нет. ";
      if (r)
        s +=
          "Закреплённые выполненные (" +
          r +
          ") появятся снова в тех же днях недели. ";
      return (
        s + "Выполненные останутся в старой неделе, её отчёт не изменится."
      );
    },
    remindOff: "Напоминание не активно: задача выполнена",
    fRate: "Курс",
    fRateOn: "курс на",
    fRateHint: function (c, b) {
      return "1 " + c + " = ? " + b;
    },
    fNoRate: "нет курса",
    fWarn: function (n) {
      return "Записей без курса: " + n + " — укажите курс в записи (карандаш).";
    },
    fBaseL: "Валюта приложения",
    fConv: "пересчёт",
    finOps: "Операции",
    finSav: "Сбережения",
    savT: "Сбережения",
    savBal: "Баланс сбережений",
    savLoan: "Долг себе",
    savBy: "По валютам",
    savHist: "История",
    savKind: {
      dep: "Пополнить",
      wd: "Снять",
      borrow: "Занять у себя",
      repay: "Вернуть",
    },
    savTag: {
      dep: "Пополнение",
      wd: "Снятие",
      borrow: "Взято в долг",
      repay: "Возврат",
    },
    savLink: "Отразить в основном балансе",
    savEmpty: "Операций со сбережениями пока нет.",
    savHint:
      "«Занять у себя» уменьшает сбережения и записывается как долг, пока вы не вернёте.",
    rcBtn: "Фото чека",
    rcWait: "Читаю чек…",
    rcNone: "Не удалось распознать чек. Попробуйте более чёткое фото.",
    rcDone:
      "Чек прочитан. Либо запишите по позициям (категорию можно поправить), либо одной суммой через форму ниже.",
    rcItems: "Позиции чека",
    anBtn: "Анализ и советы",
    anWait: "Анализирую…",
    anT: "Анализ и советы",
    anStop: "Стоп",
    anClose: "Закрыть",
    anNote: "Подсказки ИИ — не финансовая консультация.",
    dishT: "Блюдо → продукты",
    dishPh: "Например: борщ",
    dishN: "Порций",
    dishBtn: "Что нужно?",
    dishWait: "Думаю…",
    dishAdd: "Добавить в список",
    dishNone: "Не нашёл продуктов для этого блюда.",
    aiE: {
      not_granted: "Доступ к Claude для этой страницы не разрешён.",
      rate_limited:
        "Слишком много запросов или исчерпан лимит. Попробуйте позже.",
      refused: "Claude не смог обработать этот запрос.",
      image_rejected: "Фото не подошло (формат или размер). Выберите другое.",
      invalid_json: "Ответ получился неразборчивым. Попробуйте ещё раз.",
      session_expired: "Нужно заново войти в Claude.",
      x: "Не получилось. Попробуйте ещё раз.",
    },
    finPlan: "План",
    plT: "Планирование",
    plInc: "Доход (зарплата)",
    plExp: "Расходы по плану",
    plLeft: "Остаток по плану",
    plFactL: "Фактически потрачено",
    plName: "Название / категория",
    plAddInc: "Доход",
    plAddExp: "Расход",
    plCopy: "Скопировать из прошлого месяца",
    plEmpty: "План на этот месяц пока пуст.",
    plVs: "План и факт по категориям",
    plSpent: "факт",
    plOver: "сверх плана",
    plHint:
      "Названия, совпадающие с категориями (Еда, Жильё…), сравниваются с реальными тратами.",
    plIncL: "Доходы",
    plExpL: "Расходы",
    plMandBtn: "Добавить обязательные платежи в план",
    plMandOff: "Убрать обязательные из плана",
    plMandTag: "обязательный",
    plMandHint:
      "Подтягиваются автоматически с текущего месяца, меняются вместе с платежом и исчезают из плана, когда платёж удалён. Платежи без суммы пропускаются.",
    plMandNone: "Сначала добавьте обязательные платежи во вкладке «Операции».",
    attB: "Прикрепить файл",
    attWait: "Загрузка…",
    attBig: "Файл больше 20 МБ",
    attErr: "Не удалось загрузить файл",
    attDel: "Удалить файл",
    filesL: "Файлы",
    attNone: "Документ или фото до 20 МБ.",
    attDrop: "Можно перетащить сюда. До 20 МБ.",
    attLocal:
      "Файлы хранятся на этом устройстве, на других видно только название.",
    attAway: "Прикреплён на другом устройстве",
    saveSelf: "Всё сохраняется само",
    stepNext: "Дальше: ",
    stepCnt: function (d, n) {
      return d + " из " + n;
    },
    stepEdit: "Изменить шаг",
    remNone: "Нет",
    remindL: "Напоминание",
    evCostB: "Затраты",
    evCostName: "Статья затрат",
    evLink: "Связать с финансами",
    evUnlink: "Отвязать",
    evLinked: "Учитывается в финансовом отчёте",
    evCostEmpty: "Затрат пока нет.",
    evCostTotal: "Итого",
    evCostHint:
      "После «Связать» затраты попадут в финансы расходами на дату события и будут обновляться вместе с ним.",
    fOpen: "С прошлого периода",
    plCarry: "С прошлого месяца",
    plToPay: "Ещё запланировано",
    mPayB: "Оплатить",
    mClose: "Закрыть (это всё)",
    mCloseHint: "Считать платёж полностью выполненным, даже если сумма меньше",
    mPart: "оплачено частично",
    mRest: "осталось",
    mReset: "сбросить платежи",
    catNew: "Новая категория",
    catName: "Название",
    catT: "Мои категории",
    catEmpty:
      "Своих категорий пока нет — создайте, например, «Кафе» или «Подарки».",
    catNote:
      "Новые категории доступны в записях, плане и при чтении чека. При удалении записи переходят в «Прочее».",
    mPayAmt: "Сколько заплатили",
    mPaidAs: "оплачено",
    opAfterT: "С учётом плана",
    opLeftPlan: "Ещё запланировано",
    opLeftMand: "Обязательные (не оплачены)",
    opLeftAfter: "Свободно после плана и обязательных",
    opPerDay: "Можно тратить в день до конца месяца",
    tipsT: "Советы по бюджету",
    rcSplit: "Записать по позициям",
    rcRest: "прочее по чеку",
    plCatHint: function (c) {
      return "План «" + c + "» на месяц";
    },
    plSpent: "потрачено",
    plOver: "перерасход",
    plRest: "осталось",
    plFixed: "Обязательные платежи (не оплачено)",
    plFree: "Можно запланировать",
    plFixNoRate: function (n) {
      return "Нет курса для обязательных платежей: " + n;
    },
    plBudgetOver: "План превышает доступный бюджет на",
    plFixedIn: "с учётом обязательных платежей",
    plRecv: "Получено",
    plFromOps: "из операций",
    plUsed: "Потрачено",
    plUsedL: "Уже потрачено из плана",
    boardFin: "Финансы",
    fEyebrow: "Финансовый борд",
    fPer: {
      day: "День",
      week: "Неделя",
      month: "Месяц",
      quarter: "Квартал",
      year: "Год",
    },
    fIn: "Доход",
    fOut: "Расход",
    fBal: "Баланс",
    fAmount: "Сумма",
    fNote: "Заметка",
    fAdd: "Добавить запись",
    fEmpty: "Записей за этот период нет.",
    fByCat: "Расходы по категориям",
    fTrend: "Динамика расходов",
    fTx: "Записи",
    fCur: "Валюта",
    fCats: {
      savings: "Сбережения",
      fromsav: "Из сбережений",
      food: "Еда",
      home: "Жильё",
      transport: "Транспорт",
      health: "Здоровье",
      fun: "Досуг",
      bills: "Счета",
      other: "Прочее",
      salary: "Зарплата",
      business: "Бизнес",
      gift: "Подарки",
      inother: "Прочий доход",
    },
    mT: "Обязательные платежи",
    mTitle: "Название",
    mDay: "День месяца",
    mAmount: "Сумма",
    mRemind: "Напомнить в день платежа",
    mEmpty: "Обязательных платежей пока нет.",
    mPaid: "Оплачено",
    mDue: function (d) {
      return "каждый месяц, " + d + "-го";
    },
    mOver: "просрочено",
    mK: "Платёж",
    mTotal: "В месяц",
    mPayTx: "Оплата записывается в расходы",
    qq: function (q) {
      return q + " кв.";
    },
    boardToday: "Обзор",
    boardWork: "Рабочий",
    boardPers: "Календарь",
    pEyebrow: "Календарь",
    pToday: "Сегодня",
    pWeek: "Неделя",
    pMonth: "Месяц",
    cats: {
      work: "Работа",
      workout: "Тренировка",
      rest: "Отдых",
      errands: "Дела",
      other: "Прочее",
    },
    evTitle: "Что планируете",
    evDate: "Дата",
    evTime: "Время",
    evCat: "Категория",
    evRemind: "Напомнить",
    evEmpty: "На этот день ничего не запланировано.",
    more: function (n) {
      return "+" + n + " ещё";
    },
    evK: "Событие",
    evDone: "Готово",
    lsShop: "Покупки",
    lsPlans: "Планы",
    lsAppts: "Встречи",
    phPlans: "Что запланировано",
    phAppts: "Встреча или запись",
    shopT: "Список покупок",
    shopPh: "Что купить",
    shopClear: "Убрать купленные",
    shopEmpty: "Список пуст.",
    shopHint: "Продукты для блюда добавим вместе с AI.",
    stepsL: "Шаги",
    stepPh: "Новый шаг",
    stepDel: "Удалить шаг",
    fabA: "Новая задача на сегодня",
    progA: function (d, n) {
      return "Выполнено шагов: " + d + " из " + n;
    },
    ppBtn: "Обещания и платежи",
    ppT: "Обещания и платежи",
    tabPay: "Платежи",
    tabProm: "Обещания",
    thuOn: "Напоминать каждый четверг",
    thuAt: "Время напоминания",
    thuNext: function (d) {
      return "Следующее напоминание: " + d;
    },
    thuOff: "Напоминание выключено",
    thuToast: function (n) {
      return "Четверг: проверьте, кому нужно заплатить. Не оплачено: " + n;
    },
    thuToastNone: "Четверг: проверьте платежи. Неоплаченных нет.",
    thuSys: "Платежи: пора проверить",
    payK: "Платежи по четвергам",
    thuT: "Сегодня четверг: проверьте платежи",
    thuP: function (n) {
      return (
        "Не оплачено: " +
        n +
        ". Откройте список и убедитесь, что всё оплачено вовремя."
      );
    },
    thuPNone:
      "Неоплаченных платежей в списке нет. Проверьте, не забыли ли вы что-то добавить.",
    open: "Открыть",
    checked: "Проверил(а)",
    fWhoPay: "Кому платить",
    fWhat: "За что",
    fAmount: "Сумма",
    fDue: "Срок",
    fNote: "Заметка",
    fWhoProm: "Кому обещано",
    fWhatProm: "Что обещано",
    dueOn: function (d) {
      return "до " + d;
    },
    overdue: "Просрочено",
    paid: "Оплачено",
    kept: "Выполнено",
    markPaid: "Отметить оплаченным",
    markKept: "Отметить выполненным",
    reopen: "Вернуть в список",
    ppEmptyPay: "Платежей нет. Добавьте, кому и сколько нужно заплатить.",
    ppEmptyProm: "Обещаний нет. Записывайте, что и кому вы пообещали.",
    showClosed: function (n) {
      return "Закрытые (" + n + ")";
    },
    hideClosed: "Скрыть закрытые",
    promTo: "кому:",
    dOpen: "открыто",
    dDone: "готово",
    expandAll: "Раскрыть все",
    collapseAll: "Свернуть все",

    thBtn: "Оформление",
    thMode: "Режим",
    thM_light: "Светлая",
    thM_dark: "Тёмная",
    thM_custom: "Своя",
    thBase: "Основа",
    thCustomHint:
      "Светлая и тёмная — стандартные. «Своя» — выберите цвета, фон или своё фото.",
    thT: "Оформление",
    thAcc: "Цвет акцента",
    thBg: "Цвет фона",
    thImg: "Свой фон (фото)…",
    thImgDel: "Убрать фото",
    thReset: "Сбросить",
    thErr: "Не удалось сохранить картинку (слишком большая?)",
    thNote: "Настройки оформления хранятся в этом браузере.",
    thP: {
      def: "Стандарт",
      ocean: "Океан",
      forest: "Лес",
      sunset: "Закат",
      grape: "Виноград",
      rose: "Роза",
      graphite: "Графит",
    },
    soundBtn: "Звук",
    soundT: "Звук напоминаний",
    soundOn: "Звук включён",
    soundOffL: "Звук выключен",
    kinds: { chime: "Колокольчик", bell: "Звон", beep: "Сигнал" },
    vol: "Громкость",
    rep: "Повторять каждые 30 сек, пока не закрою уведомление",
    test: "Проверить",
    soundNote:
      "Браузер включает звук только после первого клика по странице. Если вкладка открыта без единого клика, звука не будет. На телефоне при заблокированном экране звук тоже может не играть.",
    loading: "Загрузка…",
    teamBtn: "Команда",
    teamT: "Отчёты команды",
    teamHint:
      "Здесь отчёты, которые участники сами опубликовали за выбранную неделю. Остальные их задачи и заметки не видны.",
    teamEmpty: "За эту неделю пока нет опубликованных отчётов.",
    publish: "Опубликовать для команды",
    unpublish: "Снять с публикации",
    published: function (d) {
      return "Опубликовано " + d;
    },
    you: "вы",
    member: "Участник",
    pubErr: "Не удалось опубликовать. Проверьте доступ.",
    savedBtn: "Сохранённое",
    savedT: "Сохранённая информация",
    labelPh: "Название (например, Офис)",
    valuePh: "Адрес, ссылка или любой текст",
    savedEmpty:
      "Пока пусто. Добавьте адрес, ссылку или текст, который нужен под рукой.",
    saveB: "Сохранить",
    editB: "Изменить",
    copyB: "Копировать",
    copiedB: "Скопировано",
    searchPh: "Поиск",
    noMatch: "Ничего не найдено.",
    notesL: "Заметки",
    notesPh: "Детали, ссылки, что уже сделано…",
    repNotes: "С заметками",
    create: "Создать неделю",
    cancel: "Отмена",
  },
  en: {
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    full: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    mon: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
    monN: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    app: "Weekly Planner",
    cur: "Current",
    prevW: "Previous week",
    nextW: "Next week",
    notif: "Enable notifications",
    notifT: "Browser system notifications",
    report: "Report",
    newWeek: "New week",
    empty: "Empty",
    ph: "New task",
    add: "Add",
    addA: function (d) {
      return "New task for " + d;
    },
    st: { todo: "Not started", doing: "In progress", done: "Done" },
    urgent: "Urgent",
    doneT: "Mark as done",
    undoT: "Mark as not done",
    statusL: "Status",
    weekOf: function (a, b) {
      return a + " of " + b;
    },
    urgentOn: "Mark as urgent",
    urgentOff: "Remove urgent mark",
    pin: "Weekly",
    pinOn: "Repeat every week",
    pinOff: "Stop repeating",
    carryPrev: "carried over from last week",
    carryFrom: function (d) {
      return "carried over from " + d;
    },
    editT: "Click to edit",
    remindT: function (t) {
      return "Reminder at " + t;
    },
    remindSet: "Set a reminder",
    remindAt: "Remind at",
    timeA: "Reminder time",
    remove: "remove",
    remindNote: "Repeats every day until the task is done.",
    dayL: "Day",
    dayA: "Day of week",
    del: "Delete",
    delSure: "Really delete?",
    toastK: "Time to start",
    start: "Start",
    snooze: "In 30 min",
    close: "Close",
    toastTab: function (n) {
      return "(" + n + ") Time to start a task";
    },
    sysTitle: "Time to start a task",
    sDone: "done",
    sDoing: "in progress",
    sTodo: "not started",
    sUrg: "urgent",
    barA: function (a, b) {
      return "Done " + a + " of " + b;
    },
    sync: {
      connecting: "Connecting…",
      saving: "Saving…",
      saved: "Saved",
      local: "This browser only",
      offline: "Storage unreachable",
      error: "Could not save",
      noaccess: "No write access (the Contributor role is required)",
      saved_c: "Synced",
      saving_c: "Syncing…",
      offline_c: "Offline · saved on this device",
      error_c: "Sync error · data is on this device",
      locked: "This device only",
      toolarge: "Too much data for the cloud",
    },
    langA: "Language",
    setT: "Settings",
    setBtn: "Settings",
    setLang: "Language",
    setTz: "Time zone",
    setLook: "Appearance",
    setSound: "Sound",
    rTitle: function (r) {
      return "Weekly report, " + r;
    },
    rCount: function (a, b) {
      return "Done " + a + " of " + b;
    },
    hDone: "Done",
    hDoing: "In progress",
    hTodo: "Not started",
    nothing: "— nothing yet",
    noneDone: "Nothing completed yet.",
    tzT: "Time zone for reminders",
    tzAuto: "Auto (device)",
    tzNow: function (z) {
      return "It is now: " + z;
    },
    lsAll: "All",
    toCal: "Put on calendar",
    toCalHint:
      "Entries without a date: pick a date on the right and the entry appears in the calendar.",
    allHint:
      "All plans and appointments together. Add new ones in the Plans and Appointments tabs.",
    evKind: "Type",
    kEv: "Event",
    kPlan: "Plan",
    kAppt: "Appointment",
    micB: "Voice to text",
    micStop: "Stop recording",
    repW: "Week",
    repM: "Month",
    repPer: "Report period",
    rTitleM: function (r) {
      return "Report for " + r;
    },
    urgMark: "urgent",
    copy: "Copy text",
    copied: "Copied",
    dl: "Download .md",
    closeB: "Close",
    repLang: "Report language",
    endT: "This week is over",
    endP: function (n) {
      return n
        ? n +
            " unfinished task" +
            (n === 1 ? "" : "s") +
            ". Create a new week and they will move to Monday."
        : "Create a new week when you are ready.";
    },
    nwT: function (d) {
      return "New week starting " + d;
    },
    nwP: function (n, r) {
      var s = n
        ? n +
          " unfinished task" +
          (n === 1 ? "" : "s") +
          " will move to Monday of the new week. "
        : "No unfinished tasks. ";
      if (r)
        s +=
          r +
          " completed weekly task" +
          (r === 1 ? "" : "s") +
          " will reappear on the same weekdays. ";
      return (
        s +
        "Completed tasks stay in the old week, so its report does not change."
      );
    },
    remindOff: "Reminder inactive: the task is done",
    fRate: "Rate",
    fRateOn: "rate of",
    fRateHint: function (c, b) {
      return "1 " + c + " = ? " + b;
    },
    fNoRate: "no rate",
    fWarn: function (n) {
      return "Entries without a rate: " + n + " — edit them to set a rate.";
    },
    fBaseL: "App currency",
    fConv: "converted",
    finOps: "Operations",
    finSav: "Savings",
    savT: "Savings",
    savBal: "Savings balance",
    savLoan: "Owed to savings",
    savBy: "By currency",
    savHist: "History",
    savKind: {
      dep: "Deposit",
      wd: "Withdraw",
      borrow: "Borrow from self",
      repay: "Repay",
    },
    savTag: {
      dep: "Deposit",
      wd: "Withdrawal",
      borrow: "Borrowed",
      repay: "Repayment",
    },
    savLink: "Reflect in the main balance",
    savEmpty: "No savings operations yet.",
    savHint:
      "“Borrow from self” lowers savings and counts as a debt until you repay it.",
    rcBtn: "Scan receipt",
    rcWait: "Reading receipt…",
    rcNone: "Could not read the receipt. Try a clearer photo.",
    rcDone:
      "Receipt read. Add it by items (you can fix categories) or as one total via the form below.",
    rcItems: "Receipt items",
    anBtn: "Analysis & tips",
    anWait: "Analyzing…",
    anT: "Analysis & tips",
    anStop: "Stop",
    anClose: "Close",
    anNote: "AI hints — not financial advice.",
    dishT: "Dish → ingredients",
    dishPh: "For example: borscht",
    dishN: "Servings",
    dishBtn: "What do I need?",
    dishWait: "Thinking…",
    dishAdd: "Add to list",
    dishNone: "Found no ingredients for this dish.",
    aiE: {
      not_granted: "This page is not allowed to use Claude.",
      rate_limited: "Too many requests or the limit is used up. Try later.",
      refused: "Claude could not handle this request.",
      image_rejected:
        "The photo was not accepted (type or size). Pick another.",
      invalid_json: "The answer was unreadable. Try again.",
      session_expired: "Please sign in to Claude again.",
      x: "Something went wrong. Try again.",
    },
    finPlan: "Plan",
    plT: "Planning",
    plInc: "Income (salary)",
    plExp: "Planned expenses",
    plLeft: "Left in plan",
    plFactL: "Actually spent",
    plName: "Name / category",
    plAddInc: "Income",
    plAddExp: "Expense",
    plCopy: "Copy from previous month",
    plEmpty: "Nothing planned for this month yet.",
    plVs: "Plan vs actual by category",
    plSpent: "actual",
    plOver: "over plan",
    plHint:
      "Names that match categories (Food, Home…) are compared with real spending.",
    plIncL: "Income",
    plExpL: "Expenses",
    plMandBtn: "Add mandatory payments to the plan",
    plMandOff: "Remove mandatory payments from the plan",
    plMandTag: "mandatory",
    plMandHint:
      "Pulled in automatically from the current month, they follow the payment and vanish from the plan once the payment is deleted. Payments without an amount are skipped.",
    plMandNone: "First add mandatory payments in the Operations tab.",
    attB: "Attach a file",
    attWait: "Uploading…",
    attBig: "File is larger than 20 MB",
    attErr: "Could not upload the file",
    attDel: "Remove file",
    filesL: "Files",
    attNone: "A document or photo, up to 20 MB.",
    attDrop: "Or drop it here. Up to 20 MB.",
    attLocal:
      "Files are kept on this device; other devices only show the name.",
    attAway: "Attached on another device",
    saveSelf: "Everything saves by itself",
    stepNext: "Next: ",
    stepCnt: function (d, n) {
      return d + " of " + n;
    },
    stepEdit: "Edit step",
    remNone: "None",
    remindL: "Reminder",
    evCostB: "Costs",
    evCostName: "Cost item",
    evLink: "Link to finance",
    evUnlink: "Unlink",
    evLinked: "Counted in the finance report",
    evCostEmpty: "No costs yet.",
    evCostTotal: "Total",
    evCostHint:
      "After “Link”, the costs appear in finance as expenses on the event date and follow the event.",
    fOpen: "From before",
    plCarry: "From last month",
    plToPay: "Still planned",
    mPayB: "Pay",
    mClose: "Close (that is all)",
    mCloseHint: "Mark as fully done even if the amount is lower",
    mPart: "paid partly",
    mRest: "left",
    mReset: "reset payments",
    catNew: "New category",
    catName: "Name",
    catT: "My categories",
    catEmpty: "No custom categories yet — create e.g. “Cafes” or “Gifts”.",
    catNote:
      "New categories work in entries, the plan and receipt reading. Deleting one moves its entries to “Other”.",
    mPayAmt: "Amount paid",
    mPaidAs: "paid",
    opAfterT: "After the plan",
    opLeftPlan: "Still planned",
    opLeftMand: "Mandatory (unpaid)",
    opLeftAfter: "Free after plan and mandatory",
    opPerDay: "You can spend per day until month end",
    tipsT: "Budget tips",
    rcSplit: "Add by items",
    rcRest: "rest of receipt",
    plCatHint: function (c) {
      return "Plan “" + c + "” this month";
    },
    plSpent: "spent",
    plOver: "over by",
    plRest: "left",
    plFixed: "Mandatory payments (unpaid)",
    plFree: "Available to plan",
    plFixNoRate: function (n) {
      return "No rate for mandatory payments: " + n;
    },
    plBudgetOver: "Plan exceeds available budget by",
    plFixedIn: "including mandatory payments",
    plRecv: "Received",
    plFromOps: "from operations",
    plUsed: "Spent",
    plUsedL: "Already spent from the plan",
    boardFin: "Finance",
    fEyebrow: "Finance board",
    fPer: {
      day: "Day",
      week: "Week",
      month: "Month",
      quarter: "Quarter",
      year: "Year",
    },
    fIn: "Income",
    fOut: "Expense",
    fBal: "Balance",
    fAmount: "Amount",
    fNote: "Note",
    fAdd: "Add entry",
    fEmpty: "No entries for this period.",
    fByCat: "Spending by category",
    fTrend: "Spending trend",
    fTx: "Entries",
    fCur: "Currency",
    fCats: {
      savings: "Savings",
      fromsav: "From savings",
      food: "Food",
      home: "Home",
      transport: "Transport",
      health: "Health",
      fun: "Leisure",
      bills: "Bills",
      other: "Other",
      salary: "Salary",
      business: "Business",
      gift: "Gifts",
      inother: "Other income",
    },
    mT: "Mandatory payments",
    mTitle: "Name",
    mDay: "Day of month",
    mAmount: "Amount",
    mRemind: "Remind on the due day",
    mEmpty: "No mandatory payments yet.",
    mPaid: "Paid",
    mDue: function (d) {
      return "monthly, day " + d;
    },
    mOver: "overdue",
    mK: "Payment",
    mTotal: "Per month",
    mPayTx: "Paying logs an expense",
    qq: function (q) {
      return "Q" + q;
    },
    boardToday: "Overview",
    boardWork: "Work",
    boardPers: "Calendar",
    pEyebrow: "Calendar",
    pToday: "Today",
    pWeek: "Week",
    pMonth: "Month",
    cats: {
      work: "Work",
      workout: "Workout",
      rest: "Rest",
      errands: "Errands",
      other: "Other",
    },
    evTitle: "What are you planning",
    evDate: "Date",
    evTime: "Time",
    evCat: "Category",
    evRemind: "Remind me",
    evEmpty: "Nothing planned for this day.",
    more: function (n) {
      return "+" + n + " more";
    },
    evK: "Event",
    evDone: "Done",
    lsShop: "Shopping",
    lsPlans: "Plans",
    lsAppts: "Appointments",
    phPlans: "What is planned",
    phAppts: "Appointment",
    shopT: "Shopping list",
    shopPh: "What to buy",
    shopClear: "Clear bought",
    shopEmpty: "The list is empty.",
    shopHint: "Ingredients for a dish will come with AI.",
    stepsL: "Steps",
    stepPh: "New step",
    stepDel: "Delete step",
    fabA: "New task for today",
    progA: function (d, n) {
      return "Steps done: " + d + " of " + n;
    },
    ppBtn: "Promises & Payments",
    ppT: "Promises & Payments",
    tabPay: "Payments",
    tabProm: "Promises",
    thuOn: "Remind me every Thursday",
    thuAt: "Reminder time",
    thuNext: function (d) {
      return "Next reminder: " + d;
    },
    thuOff: "Reminder is off",
    thuToast: function (n) {
      return "Thursday: check who you need to pay. Unpaid: " + n;
    },
    thuToastNone: "Thursday: check your payments. Nothing unpaid.",
    thuSys: "Payments: time to check",
    payK: "Thursday payments",
    thuT: "It is Thursday: check your payments",
    thuP: function (n) {
      return (
        "Unpaid: " +
        n +
        ". Open the list and make sure everything is paid on time."
      );
    },
    thuPNone: "No unpaid payments in the list. Check that nothing is missing.",
    open: "Open",
    checked: "Checked",
    fWhoPay: "Pay to",
    fWhat: "For",
    fAmount: "Amount",
    fDue: "Due",
    fNote: "Note",
    fWhoProm: "Promised to",
    fWhatProm: "Promise",
    dueOn: function (d) {
      return "by " + d;
    },
    overdue: "Overdue",
    paid: "Paid",
    kept: "Kept",
    markPaid: "Mark as paid",
    markKept: "Mark as kept",
    reopen: "Reopen",
    ppEmptyPay: "No payments yet. Add who you need to pay and how much.",
    ppEmptyProm: "No promises yet. Write down what you promised and to whom.",
    showClosed: function (n) {
      return "Closed (" + n + ")";
    },
    hideClosed: "Hide closed",
    promTo: "to",
    dOpen: "open",
    dDone: "done",
    expandAll: "Expand all",
    collapseAll: "Collapse all",

    thBtn: "Appearance",
    thMode: "Mode",
    thM_light: "Light",
    thM_dark: "Dark",
    thM_custom: "Custom",
    thBase: "Base",
    thCustomHint:
      "Light and Dark are the standard looks. Pick Custom for your own colors, background or photo.",
    thT: "Appearance",
    thAcc: "Accent color",
    thBg: "Background color",
    thImg: "Custom background (photo)…",
    thImgDel: "Remove photo",
    thReset: "Reset",
    thErr: "Could not save the image (too large?)",
    thNote: "Appearance settings are stored in this browser.",
    thP: {
      def: "Default",
      ocean: "Ocean",
      forest: "Forest",
      sunset: "Sunset",
      grape: "Grape",
      rose: "Rose",
      graphite: "Graphite",
    },
    soundBtn: "Sound",
    soundT: "Reminder sound",
    soundOn: "Sound on",
    soundOffL: "Sound off",
    kinds: { chime: "Chime", bell: "Bell", beep: "Beep" },
    vol: "Volume",
    rep: "Repeat every 30 s until I dismiss the notification",
    test: "Test",
    soundNote:
      "Browsers only allow sound after the first click on the page. If the tab was opened without a single click, it stays silent. On a phone with a locked screen sound may not play either.",
    loading: "Loading…",
    teamBtn: "Team",
    teamT: "Team reports",
    teamHint:
      "Reports that members chose to publish for the selected week. Their other tasks and notes stay private.",
    teamEmpty: "No reports published for this week yet.",
    publish: "Publish to team",
    unpublish: "Unpublish",
    published: function (d) {
      return "Published " + d;
    },
    you: "you",
    member: "Member",
    pubErr: "Could not publish. Check your access.",
    savedBtn: "Saved",
    savedT: "Saved info",
    labelPh: "Label (e.g. Office)",
    valuePh: "Address, link or any text",
    savedEmpty:
      "Nothing here yet. Add an address, link or any text you want at hand.",
    saveB: "Save",
    editB: "Edit",
    copyB: "Copy",
    copiedB: "Copied",
    searchPh: "Search",
    noMatch: "No matches.",
    notesL: "Notes",
    notesPh: "Details, links, progress so far…",
    repNotes: "Include notes",
    create: "Create week",
    cancel: "Cancel",
  },
};
export function lang() {
  return state && state.lang === "en" ? "en" : "ru";
}
export function tr(L, k) {
  var v = D[L][k];
  return typeof v === "function"
    ? v.apply(null, [].slice.call(arguments, 2))
    : v;
}
export function t(k, ...args) {
  return tr.apply(null, [lang(), k, ...args]);
}

export var PRESETS = ["09:00", "12:00", "15:00", "18:00"];
