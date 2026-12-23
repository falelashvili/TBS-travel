(() => {
  const url = new URL(location.href);
  const lang = url.searchParams.get('lang');
  const picker = document.querySelector('#site-language');
  const activeLanguage = ['en', 'ru'].includes(lang) ? lang : 'ka';
  for (const link of picker.querySelectorAll('a')) {
    const target = new URL(url);
    if (link.hreflang === 'ka') target.searchParams.delete('lang');
    else target.searchParams.set('lang', link.hreflang);
    link.href = target.href;
    if (link.hreflang === activeLanguage) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  if (activeLanguage === 'ka') return;
  document.documentElement.lang = lang;
  const column = lang === 'en' ? 1 : 2;
  const dictionary = new Map(`მთავარი|Home|Главная
მთავარი მენიუ|Main menu|Главное меню
მენიუ|Menu|Меню
მიმართულებები|Destinations|Направления
ტურები|Tours|Туры
ჩვენ შესახებ|About us|О нас
ადმინისტრატორი|Admin|Администратор
დაგვიკავშირდით|Contact us|Связаться с нами
აღმოაჩინე|Discover|Откройте
სამყარო|the world|мир
ჩვენთან ერთად|with us|вместе с нами
შეარჩიე სასურველი მიმართულება და დაიწყე შენი შემდეგი მოგზაურობა.|Choose a destination and start planning your next trip.|Выберите направление и начните планировать своё путешествие.
მიმართულებების ნახვა|Explore destinations|Смотреть направления
მიმართულება|Destination|Направление
ყველა მიმართულება|All destinations|Все направления
გამგზავრების თვე|Departure month|Месяц выезда
ნებისმიერი დრო|Any time|Любое время
მოგზაურები|Travelers|Путешественники
მოძებნა|Search|Найти
აღმოაჩინე მეტი|Explore more|Узнайте больше
პოპულარული მიმართულებები|Popular destinations|Популярные направления
პოპულარული|Popular|Популярное
შეთავაზებები|Offers|Предложения
შეზღუდული დროით|Limited time|На ограниченное время
ფასდაკლებული ტურები|Discounted tours|Туры со скидкой
აირჩიე სასურველი მარშრუტი სპეციალური დემო ფასით.|Choose an itinerary at a special demo price.|Выберите маршрут по специальной демоцене.
შენი მოგზაურობა აქ იწყება|Your journey starts here|Ваше путешествие начинается здесь
აირჩიე მიმართულება და გაეცანი დემო შეთავაზებებს.|Choose a destination and explore the demo offers.|Выберите направление и посмотрите демопредложения.
ტურების ნახვა|View tours|Смотреть туры
სამოგზაურო მიმართულებებისა და ტურების სადემონსტრაციო სივრცე. აქ შეგიძლია შეარჩიო მოგზაურობა და ნახო მისი დეტალები.|Explore our demo tour catalog. Choose a trip to see its itinerary and details.|Посмотрите наш демонстрационный каталог туров. Выберите путешествие, чтобы узнать подробности.
დაგეგმეთ შემდეგი მოგზაურობა ჩვენს გუნდთან ერთად.|Plan your next trip with our team.|Спланируйте следующее путешествие с нашей командой.
სოციალური ქსელები|Social media|Социальные сети
მისამართი|Address|Адрес
ჭავჭავაძის გამზ. 48, 0179 თბილისი, საქართველო|48 Chavchavadze Avenue, 0179 Tbilisi, Georgia|проспект Чавчавадзе, 48, 0179 Тбилиси, Грузия
ტელეფონი|Phone|Телефон
ელფოსტა|Email|Электронная почта
სადემონსტრაციო საიტი|Demo website|Демонстрационный сайт
ქალაქის ან ქვეყნის ძიება|Search by city or country|Поиск по городу или стране
ქვეყანა / რეგიონი|Country / region|Страна / регион
ვერ მოიძებნა|No matches|Ничего не найдено
ტური ვერ მოიძებნა|No tours found|Туры не найдены
სცადეთ სხვა მიმართულება, თვე ან მოგზაურთა რაოდენობა.|Try another destination, month or number of travelers.|Попробуйте другое направление, месяц или число путешественников.
ვენეცია|Venice|Венеция
პარიზი|Paris|Париж
ვერსალი|Versailles|Версаль
ტოკიო|Tokyo|Токио
კიოტო|Kyoto|Киото
ჩინკვე-ტერე|Cinque Terre|Чинкве-Терре
ზღვის დასვენება|Beach getaway|Отдых на море
იტალიის ქალაქები|Cities of Italy|Города Италии
კაპადოკიის საჰაერო ტური|Cappadocia balloon tour|Полёт на воздушном шаре в Каппадокии
იტალია|Italy|Италия
იაპონია|Japan|Япония
თურქეთი|Türkiye|Турция
საფრანგეთი|France|Франция
სანაპირო|Coast|Побережье
ქალაქის ტური|City tour|Обзорная экскурсия
დასვენება|Getaway|Отдых
არხები, ისტორიული ქუჩები და სან მარკოს მოედანი.|Canals, historic streets and St Mark’s Square.|Каналы, старинные улицы и площадь Сан-Марко.
ეიფელის კოშკი, მუზეუმები და სეირნობა სენის სანაპიროზე.|The Eiffel Tower, museums and walks along the Seine.|Эйфелева башня, музеи и прогулки по набережной Сены.
თანამედროვე ქალაქი, ტაძრები და იაპონური კულტურა.|Explore modern Tokyo, its temples and Japanese culture.|Современный Токио, храмы и японская культура.
ფერადი სანაპირო სოფლები და ხმელთაშუა ზღვის ხედები.|Colorful seaside villages and Mediterranean views.|Красочные прибрежные деревни и виды на Средиземное море.
ქვიშიანი სანაპირო და დასვენება ზღვის პირას.|Sandy beaches and time to relax by the sea.|Песчаные пляжи и отдых у моря.
რომი, ვენეცია და ფლორენცია — იტალიური ქალაქების ერთ ტურში.|Visit Rome, Venice and Florence in one trip.|Рим, Венеция и Флоренция в одном туре.
პარიზის ღირსშესანიშნაობები და ვერსალის სასახლე ერთ მარშრუტში.|See the sights of Paris and the Palace of Versailles in one trip.|Достопримечательности Парижа и Версальский дворец в одном маршруте.
ტოკიოს ენერგიული ქუჩები და კიოტოს ტრადიციული ატმოსფერო.|Explore the lively streets of Tokyo and the traditions of Kyoto.|Оживлённые улицы Токио и традиции Киото.
კაპადოკიის ხეობები და საჰაერო ბურთებით ცნობილი ხედები.|Discover Cappadocia’s valleys and skies filled with hot-air balloons.|Долины Каппадокии и виды на воздушные шары.
დან|from|от
ფასდაკლება|off|скидка
ახლა|now|сейчас
ერთ ადამიანზე|per person|на человека
ჯამი|total|итого
დემო ფასი ერთი ადამიანისთვის|Demo price per person|Демоценa за человека
გამგზავრების თარიღი|Departure date|Дата выезда
სახელი და გვარი|Full name|Имя и фамилия
სახელი|Name|Имя
ტელეფონის ნომერი|Phone number|Номер телефона
შეიყვანე ტელეფონის სწორი ნომერი|Enter a valid phone number|Введите корректный номер телефона
დემო მოთხოვნის შექმნა|Create demo request|Создать демозаявку
მოთხოვნა მომზადებულია|Request prepared|Заявка подготовлена
ეს დემოა. მონაცემები არ გაგზავნილა და არ შენახულა.|This is a demo. Your information was neither sent nor saved.|Это демоверсия. Ваши данные не отправлены и не сохранены.
დახურვა|Close|Закрыть
ნაპოვნია|Found|Найдено
დემო განრიგი|demo schedule|деморасписание
გასუფთავება|Clear|Сбросить
ფოტოების ნახვა|View photos|Посмотреть фото
დეტალები|Details|Подробнее
მიმართულების ფოტოები|Destination photos|Фото направления
ტურის დეტალები|Tour details|Подробнее о туре
ფოტოს წყარო|Photo credit|Источник фото
ფოტო|Photo|Фото
პოზიცია|Position|Позиция
წინა მიმართულება|Previous destination|Предыдущее направление
შემდეგი მიმართულება|Next destination|Следующее направление
წინა ფოტო|Previous photo|Предыдущее фото
შემდეგი ფოტო|Next photo|Следующее фото
წინა შეთავაზება|Previous offer|Предыдущее предложение
შემდეგი შეთავაზება|Next offer|Следующее предложение
კარუსელის მართვა|Carousel controls|Управление каруселью
კარუსელის პოზიცია|Carousel position|Позиция в карусели
მიმართულებების კარუსელი|Destinations carousel|Карусель направлений
ფასდაკლებული ტურების კარუსელი|Discounted tours carousel|Карусель туров со скидками
ფასდაკლებული ტურების მართვა|Discounted tour controls|Управление турами со скидками
მიმართულების ძიება|Search destinations|Поиск направлений`.split('\n').map(row => {
    const fields = row.split('|');
    return [fields[0], fields[column]];
  }));
  const keys = [...dictionary.keys()].sort((a,b) => b.length - a.length);
  const pattern = new RegExp('(?<![ა-ჰ])(?:' + keys.map(key => key.replaceAll('.', '\\.')).join('|') + ')(?![ა-ჰ])', 'g');
  const units = {
    'მოგზაური': ['traveler','travelers','путешественник','путешественника','путешественников'],
    'დღე': ['day','days','день','дня','дней'],
    'ადგილი': ['seat','seats','место','места','мест'],
    'ტური': ['tour','tours','тур','тура','туров']
  };
  const plural = new Intl.PluralRules(lang);
  function translate(value) {
    return value.replace(/(\d+) (მოგზაური|დღე|ადგილი|ტური)(?![ა-ჰ])/g, (_, n, unit) => {
      const form = plural.select(Number(n));
      const index = lang === 'en' ? (form === 'one' ? 0 : 1) : ({one:2, few:3}[form] ?? 4);
      return n + ' ' + units[unit][index];
    }).replace(pattern, key => dictionary.get(key));
  }
  window.translateTravel = translate;
  const attributes = ['aria-label','placeholder','alt','title'];
  function localize(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement?.closest('script, style, #site-language')) return;
      const next = translate(node.data);
      if (next !== node.data) node.data = next;
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      for (const attr of attributes) {
        const previous = node.getAttribute(attr);
        if (!previous) continue;
        const next = translate(previous);
        if (next !== previous) node.setAttribute(attr,next);
      }
      node.childNodes.forEach(localize);
    }
  }
  localize(document.documentElement);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(localize);
      else localize(record.target);
    }
  }).observe(document.documentElement,{subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes});
})();
