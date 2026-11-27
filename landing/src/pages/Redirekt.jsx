function Redirekt() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 sm:py-24">
        <div className="max-w-xl w-full flex flex-col items-center text-center">
          {/* Decorative top accent */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />

          <div className="relative z-10 flex flex-col items-center gap-8">
            {/* Icon */}
            <div className="w-20 h-20 rounded-full flex items-center justify-center bg-yellow-50">
              <svg className="w-10 h-10 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>

            {/* Text */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 leading-tight tracking-tight">
              Перенаправление...
            </h1>

            {/* Loading animation */}
            <div className="flex flex-col items-center gap-3">
              <p className="text-gray-500 text-base">Пожалуйста, подождите</p>
              <div className="w-48 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-yellow-400 rounded-full animate-loading" />
              </div>
            </div>
          </div>
        </div>
      </main>

      <style>{`
        @keyframes loading {
          from { width: 0%; }
          to { width: 100%; }
        }
        .animate-loading {
          animation: loading 2s ease-in-out forwards;
        }
      `}</style>

      <script>
        {`
          document.addEventListener("DOMContentLoaded", function() {
              setTimeout(function() {
                  window.location.href = "ваша ссылка на партнерку";
              }, 500);
          });
        `}
      </script>
    </div>
  )
}

export default Redirekt
