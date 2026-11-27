import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './index.css'

function App() {
  const navigate = useNavigate()
  const [confirmed, setConfirmed] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [isHovering, setIsHovering] = useState(false)

  const handleConfirm = () => {
    if (!confirmed) {
      setConfirmed(true)
      setTimeout(() => {
        setShowSuccess(true)
      }, 800)
    }
  }

  const handleProceed = () => {
    navigate('/captcha')
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Main content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 sm:py-24">
        {/* Decorative top accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />

        {/* Content wrapper */}
        <div className="max-w-xl w-full flex flex-col items-center text-center">
          {/* Subtle background decoration */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center gap-8">
            {/* Icon */}
            <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 ${
              showSuccess
                ? 'bg-green-100 scale-110'
                : isHovering
                  ? 'bg-yellow-400/10 scale-105'
                  : 'bg-yellow-50'
            }`}>
              {showSuccess ? (
                <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-10 h-10 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m2.25 4.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              )}
            </div>

            {/* Text */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 leading-tight tracking-tight">
              {showSuccess
                ? 'Вы подтвердили, что вы человек!'
                : 'Нажмите на кнопку, чтобы подтвердить, что вы человек'
              }
            </h1>

            {/* Button */}
            <div className="pt-2">
              {showSuccess ? (
                <div className="flex flex-col items-center gap-3 animate-fade-in">
                  <p className="text-gray-500 text-base">Спасибо! Перенаправление...</p>
                  <button
                    onClick={handleProceed}
                    className="btn-primary"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                      Перейти к боту
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleConfirm}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
                  className={`btn-primary transition-all duration-300 ${
                    confirmed ? 'confirmed' : ''
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {confirmed ? (
                      <>
                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Подтверждаю...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Подтвердить
                      </>
                    )}
                  </span>
                </button>
              )}
            </div>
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

      {/* Global styles for animations */}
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
          animation: loading 2s ease-in-out forwards;
        }
      `}</style>
    </div>
  )
}

export default App
