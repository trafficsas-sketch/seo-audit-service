import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

const YANDEX_CAPTCHA_URL = 'https://captcha.yandex.ru/captcha-widget.js'

function CaptchaPage() {
  const navigate = useNavigate()
  const captchaRef = useRef(null)
  const [captchaReady, setCaptchaReady] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Load Yandex Captcha widget
    if (document.getElementById('yandex-captcha-script')) return

    const script = document.createElement('script')
    script.id = 'yandex-captcha-script'
    script.src = YANDEX_CAPTCHA_URL
    script.async = true
    script.onload = () => setCaptchaReady(true)
    script.onerror = () => setError('Не удалось загрузить капчу. Попробуйте позже.')
    document.head.appendChild(script)

    return () => {
      // Cleanup not needed for single-page app
    }
  }, [])

  const handleVerify = () => {
    if (typeof window.yaCaptcha !== 'undefined' && captchaRef.current) {
      setError('')
      
      window.yaCaptcha.verify(
        captchaRef.current.dataset.siteId,
        (token) => {
          if (token) {
            setVerified(true)
            // Token received — verify it on your backend
            console.log('Captcha token:', token)
            setTimeout(() => {
              navigate('/')
            }, 1500)
          }
        },
        () => {
          setError('Капча не пройдена. Попробуйте снова.')
        }
      )
    }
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
                  Решите задачу на изображении, чтобы продолжить. Это защитит бота от автоматических запросов.
                </p>

                {captchaReady ? (
                  <div className="flex flex-col items-center gap-4">
                    {/* Yandex Captcha container */}
                    <div
                      ref={captchaRef}
                      data-siteid="YOUR_SITE_ID"
                      data-widget="yandex-captcha"
                      className="min-w-[280px] min-h-[60px]"
                    />
                    
                    <button
                      onClick={handleVerify}
                      className="btn-primary"
                    >
                      <span className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Проверить
                      </span>
                    </button>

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
          href="#privacy"
          className="footer-link"
          onClick={(e) => {
            e.preventDefault()
            alert('Здесь будет страница политики конфиденциальности')
          }}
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
