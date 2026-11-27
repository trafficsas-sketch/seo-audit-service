import '../index.css'

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 sm:py-24">
        <div className="max-w-2xl w-full">
          {/* Back link */}
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-yellow-500 transition-colors duration-200 cursor-pointer underline underline-offset-4 mb-8"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Назад
          </a>

          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 leading-tight tracking-tight mb-2">
            Политика конфиденциальности
          </h1>
          <p className="text-sm text-gray-400 mb-10">
            Последнее обновление: 28 ноября 2026 г.
          </p>

          <p className="text-gray-600 text-base mb-8">
            Настоящая Политика конфиденциальности описывает, как мы собираем, используем и защищаем вашу информацию при использовании нашего сайта.
          </p>

          {/* Section 1 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">1. Какие данные мы собираем</h2>
          <p className="text-gray-600 text-base mb-2">При использовании сайта мы можем обрабатывать следующие данные:</p>
          <ul className="list-disc pl-6 text-gray-600 text-base mb-2">
            <li><b>Данные аккаунта Telegram</b> — имя пользователя, ID аккаунта (передаются через виджет Telegram Login)</li>
            <li><b>Данные формы</b> — информация, которую вы вводите на страницах сайта</li>
            <li><b>Данные о транзакциях</b> — информация о платежах, если вы используете платные функции сайта</li>
          </ul>

          {/* Section 2 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">2. Как мы используем данные</h2>
          <p className="text-gray-600 text-base mb-2">Мы используем ваши данные исключительно для:</p>
          <ul className="list-disc pl-6 text-gray-600 text-base mb-2">
            <li>Предоставления услуг сайта</li>
            <li>Аутентификации и персонализации</li>
            <li>Обработки платежей и подписок</li>
            <li>Улучшения качества работы сайта</li>
          </ul>

          {/* Section 3 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">3. Хранение и защита данных</h2>
          <p className="text-gray-600 text-base mb-2">
            Мы принимаем необходимые организационные и технические меры для защиты ваших персональных данных от несанкционированного доступа, изменения, раскрытия или уничтожения.
          </p>
          <p className="text-gray-600 text-base mb-2">
            Ваши данные хранятся на защищённых серверах и не передаются третьим лицам, за исключением случаев, предусмотренных законодательством Российской Федерации.
          </p>
          <p className="text-gray-600 text-base mb-2">
            Для аутентификации используется Telegram Login Widget — данные передаются через защищённое соединение и проверяются через Telegram API.
          </p>

          {/* Section 4 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">4. Файлы cookie и аналогичные технологии</h2>
          <p className="text-gray-600 text-base mb-2">
            Наш сайт может использовать файлы cookie и аналогичные технологии для обеспечения корректной работы и аналитики.
          </p>

          {/* Section 5 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">5. Права пользователя</h2>
          <p className="text-gray-600 text-base mb-2">Вы имеете право:</p>
          <ul className="list-disc pl-6 text-gray-600 text-base mb-2">
            <li>Получить информацию о своих персональных данных</li>
            <li>Потребовать исправления или удаления ваших данных</li>
            <li>Отозвать согласие на обработку данных</li>
          </ul>
          <p className="text-gray-600 text-base mb-2">
            Для реализации своих прав свяжитесь с нами: <a href="mailto:trafficsas@gmail.com" className="text-blue-500 hover:text-blue-600 underline">trafficsas@gmail.com</a>
          </p>

          {/* Section 6 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">6. Изменения в политике</h2>
          <p className="text-gray-600 text-base mb-2">
            Мы можем периодически обновлять настоящую Политику конфиденциальности. Изменения вступают в силу с момента публикации новой версии на данной странице. Мы рекомендуем периодически проверять эту страницу.
          </p>

          {/* Section 7 */}
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">7. Контактная информация</h2>
          <p className="text-gray-600 text-base mb-2">По всем вопросам, связанным с обработкой ваших персональных данных, вы можете обратиться:</p>
          <ul className="list-disc pl-6 text-gray-600 text-base mb-2">
            <li>Email: <a href="mailto:trafficsas@gmail.com" className="text-blue-500 hover:text-blue-600 underline">trafficsas@gmail.com</a></li>
            <li>Telegram: <a href="https://t.me/trafficsas" className="text-blue-500 hover:text-blue-600 underline">@trafficsas</a></li>
          </ul>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 px-6 text-center border-t border-gray-100">
        <a
          href="#privacy"
          className="footer-link"
          onClick={(e) => {
            e.preventDefault()
            alert('Вы уже на странице политики конфиденциальности')
          }}
        >
          Политика конфиденциальности
        </a>
      </footer>
    </div>
  )
}

export default PrivacyPage
