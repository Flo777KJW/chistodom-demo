// Конфигурация сайта — меняешь здесь под любую реальную клининговую компанию за 2 минуты
window.SITE_CONFIG = {
  brandName: "ЧистоДом",
  city: "Москва и МО",
  phoneDisplay: "+7 (495) 000-12-34",
  phoneHref: "tel:+74950001234",
  telegramLink: "https://t.me/your_username",
  // Чтобы заявки реально уходили в Telegram:
  // 1) Создай бота в @BotFather и вставь токен сюда
  // 2) Вставь свой chat_id (можно узнать через @userinfobot)
  telegramBotToken: "",
  telegramChatId: "",
  // Тарифы за 1 м² (в рублях)
  ratesPerSqm: {
    regular: 110,
    general: 210,
    renovation: 290
  },
  minOrder: 3900
};
