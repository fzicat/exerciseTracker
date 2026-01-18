/**
 * Login screen component with Google Sign-In.
 * Gruvbox-themed with restricted access notice.
 */

import { useEffect, useRef, useState } from 'react';

function LoginScreen({ onInitializeGoogleSignIn }) {
  const buttonRef = useRef(null);
  const [error, setError] = useState(null);
  const [gsiLoaded, setGsiLoaded] = useState(false);

  // Wait for Google Identity Services to load
  useEffect(() => {
    function checkGSI() {
      if (window.google?.accounts?.id) {
        setGsiLoaded(true);
      } else {
        setTimeout(checkGSI, 100);
      }
    }
    checkGSI();
  }, []);

  // Initialize Google Sign-In when ready
  useEffect(() => {
    if (gsiLoaded && buttonRef.current) {
      onInitializeGoogleSignIn(buttonRef.current, (err) => {
        setError(err);
      });
    }
  }, [gsiLoaded, onInitializeGoogleSignIn]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
    >
      <div
        className="w-full max-w-sm p-8 rounded-lg"
        style={{ backgroundColor: 'var(--surface)' }}
      >
        {/* App Title */}
        <h1
          className="text-3xl font-bold text-center mb-2"
          style={{ color: 'var(--accent)' }}
        >
          Exercise Logger
        </h1>

        <p
          className="text-center mb-8"
          style={{ color: 'var(--gray)' }}
        >
          Track your workouts
        </p>

        {/* Google Sign-In Button */}
        <div className="flex justify-center mb-6">
          {!gsiLoaded ? (
            <div
              className="w-[280px] h-[40px] rounded flex items-center justify-center"
              style={{ backgroundColor: 'var(--bg)' }}
            >
              <span style={{ color: 'var(--gray)' }}>Loading...</span>
            </div>
          ) : (
            <div ref={buttonRef}></div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div
            className="text-center mb-4 p-3 rounded"
            style={{ backgroundColor: '#cc241d22', color: '#fb4934' }}
          >
            {error}
          </div>
        )}

        {/* Access Notice */}
        <div
          className="text-center text-sm p-3 rounded"
          style={{ backgroundColor: 'var(--bg)', color: 'var(--gray)' }}
        >
          <svg
            className="w-4 h-4 inline-block mr-1"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
              clipRule="evenodd"
            />
          </svg>
          Access restricted to authorized users
        </div>
      </div>

      {/* Footer */}
      <p
        className="mt-8 text-sm"
        style={{ color: 'var(--gray)' }}
      >
        Secure authentication via Google
      </p>
    </div>
  );
}

export default LoginScreen;
