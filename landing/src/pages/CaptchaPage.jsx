import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

const YANDEX_SMARTCAPTCHA_URL = 'https://captcha.yandex.ru/smartcaptcha-widget.js'

const HTML_SNIPPET = `<div id="captcha-container"></div>

<script src="https://captcha.yandex.ru/smartcaptcha-widget.js" async></script>

<script>
  document.addEventListener("DOMContentLoaded", function () {
    if (!window.smartCaptcha) {
      console.log("SmartCaptcha не загрузилась");
      return;
    }

    let captchaId = null;

    document.querySelectorAll('a[href*="ссылка на 2 лендинг"]').forEach(btn => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();

        if (captchaId === null) {
          const container = document.getElementById("captcha-container");
          container.innerHTML = '';
          container.style.display = 'block';
          container.style.visibility = 'visible';
          container.style.height = 'auto';
          container.style.opacity = '1';

          captchaId = window.smartCaptcha.render("captcha-container", {
            sitekey: "вставляем свой ключ",
            invisible: false,
            test: false,
            callback: onCaptchaSuccess
          });

          console.log("Captcha создана, ID:", captchaId);
          container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          const container = document.getElementById("captcha-container");
          container.style.display = 'block';
          container.style.visibility = 'visible';
          container.style.height = 'auto';
          container.style.opacity = '1';
          container.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  });

  function onCaptchaSuccess(token) {
    console.log("Captcha OK:", token);
    window.location.href = "ссылка на 2 лендинг";
  }
</script>`

const JS_SNIPPET = `// Инициализация Яндекс.Капчи
import { useState, useEffect, useRef } from 'react'

function CaptchaWidget({ onVerified, sitekey = "вставляем свой ключ" }) {
  const containerRef = useRef(null)
  const [captchaId, setCaptchaId] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://captcha.yandex.ru/smartcaptcha-widget.js'
    script.async = true
    script.onload = () => setReady(true)
    document.head.appendChild(script)

    return () => {
      // Cleanup
    }
  }, [])

  useEffect(() => {
    if (!ready || !window.smartCaptcha || captchaId) return

    const id = window.smartCaptcha.render(containerRef.current, {
      sitekey,
      invisible: false,
      test: false,
      callback: (token) => {
        console.log("Captcha OK:", token)
        setCaptchaId(id)
        onVerified(token)
      }
    })

    setCaptchaId(id)
  }, [ready, sitekey, onVerified])

  if (!ready) return <div>Загрузка капчи...</div>

  return <div ref={containerRef} />
}

export default CaptchaWidget`

function CaptchaPage() {
  const navigate = useNavigate()
  const containerRef = useRef(null)
  const [captchaId, setCaptchaId] = useState(null)
  const [captchaReady, setCaptchaReady] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('html')
  const [copied, setCopied] = useState(false)

  const snippet = activeTab === 'html' ? HTML_SNIPPET : JS_SNIPPET

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  // Callback from SmartCaptcha
  const handleCaptchaSuccess = (token) => {
    console.log('Captcha OK:', token)
    setVerified(true)
    setTimeout(() => {
      navigate('/')
    }, 1500)
  }

  useEffect(() => {
    // Load Yandex SmartCaptcha widget
    if (document.getElementById('smartcaptcha-script')) return

    const script = document.createElement('script')
    script.id = 'smartcaptcha-script'
    script.src = YANDEX_SMARTCAPTCHA_URL
    script.async = true
    script.onload = () => setCaptchaReady(true)
    script.onerror = () => setError('Не удалось загрузить капчу. Попробуйте позже.')
    document.head.appendChild(script)

    return () => {
      // Cleanup not needed for single-page app
    }
  }, [])

  const handleRenderCaptcha = () => {
    if (!window.smartCaptcha || captchaId) return
    
    setError('')
    
    const id = window.smartCaptcha.render(containerRef.current, {
      sitekey: "вставляем свой ключ",
      invisible: false,
      test: false,
      callback: handleCaptchaSuccess
    })

    setCaptchaId(id)
    console.log('Captcha создана, ID:', id)
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 sm:py-24">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />

        <div className="max-w-xl w-full flex flex-col items-center text-center">
          {/* Background decoration */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center gap-8">
            {/* Icon */}
            <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 ${
              verified
                ? 'bg-green-100 scale-110'
                : 'bg-yellow-50'
            }`}>
              {verified ? (
                <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-10 h-10 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              )}
            </div>

            {/* Text */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 leading-tight tracking-tight">
              {verified
                ? 'Вы прошли проверку!'
                : 'Подтвердите, что вы человек'
              }
            </h1>

            {/* Captcha widget */}
            {!verified && (
              <div className="w-full flex flex-col items-center gap-6">
                <p className="text-gray-500 text-base max-w-md">
                  Решите задачу на изображении, чтобы продолжить. Это защитит сайт от автоматических запросов.
                </p>

                {captchaReady ? (
                  <div className="flex flex-col items-center gap-4 w-full">
                    {/* Yandex SmartCaptcha container */}
                    <div
                      ref={containerRef}
                      className="min-w-[280px] min-h-[60px] w-full flex justify-center"
                    />

                    {!captchaId && (
                      <button
                        onClick={handleRenderCaptcha}
                        className="btn-primary"
                      >
                        <span className="flex items-center gap-2">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.746 5.999M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.858 15.355-5.858 21.213 0" />
                          </svg>
                          Показать капчу
                        </span>
                      </button>
                    )}

                    {error && (
                      <p className="text-red-500 text-sm mt-2">{error}</p>
                    )}
                  </div>
                ) : (
                  <div className="w-full max-w-sm">
                    <div className="w-full h-[120px] bg-gray-100 rounded-xl animate-pulse flex items-center justify-center">
                      <p className="text-gray-400 text-sm">Загрузка капчи...</p>
                    </div>
                  </div>
                )}

                {/* Divider */}
                <div className="w-full border-t border-gray-100 my-4" />

                {/* Snippets section */}
                <div className="w-full max-w-2xl">
                  <h2 className="text-xl font-semibold text-gray-900 mb-1">Сниппеты для установки</h2>
                  <p className="text-sm text-gray-500 mb-4">
                    Скопируйте код ниже, чтобы добавить Яндекс.Капчу на свой сайт
                  </p>

                  {/* Tabs */}
                  <div className="flex gap-1 mb-0 bg-gray-100 rounded-t-xl p-1">
                    <button
                      onClick={() => setActiveTab('html')}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                        activeTab === 'html'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      HTML
                    </button>
                    <button
                      onClick={() => setActiveTab('js')}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                        activeTab === 'js'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      React (JSX)
                    </button>
                  </div>

                  {/* Code block */}
                  <div className="relative group">
                    <pre className="bg-gray-900 text-gray-100 p-4 pt-3 rounded-b-xl text-sm font-mono overflow-x-auto leading-relaxed">
                      <code>{snippet}</code>
                    </pre>
                    <button
                      onClick={handleCopy}
                      className={`absolute top-3 right-3 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                        copied
                          ? 'bg-green-500 text-white'
                          : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {copied ? 'Скопировано!' : 'Копировать'}
                    </button>
                  </div>

                  {/* Note */}
                  <p className="text-xs text-gray-400 mt-3">
                    Не забудьте заменить <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">вставляем свой ключ</code> на реальный sitekey из консоли Яндекс.Капчи
                  </p>
                </div>
              </div>
            )}

            {/* Success state */}
            {verified && (
              <div className="flex flex-col items-center gap-3 animate-fade-in">
                <p className="text-gray-500 text-base">Перенаправление...</p>
                <div className="w-48 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-yellow-400 rounded-full animate-loading" />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 px-6 text-center border-t border-gray-100">
        <a
          href="/privacy"
          className="footer-link"
        >
          Политика конфиденциальности
        </a>
      </footer>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.4s ease-out;
        }
        @keyframes loading {
          from { width: 0%; }
          to { width: 100%; }
        }
        .animate-loading {
          animation: loading 1.5s ease-in-out forwards;
        }
      `}</style>
    </div>
  )
}

export default CaptchaPage
