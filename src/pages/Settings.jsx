import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// 🚀 Sub-components
import PreferenceSettings from "../components/settings-components/PreferenceSettings";
import RoutineScheduleSettings from "../components/settings-components/RoutineScheduleSettings";
import AccountCredentials from "../components/settings-components/AccountCredentials";
import DangerSettingsZone from "../components/settings-components/DangerSettingsZone";
import SubscriptionSettings from "../components/settings-components/SubscriptionSetting";

import "../css/Settings.css";

function Settings({
  darkMode,
  setDarkMode,
  srMode,
  setSrMode,
  morningTime,
  setMorningTime,
  nightTime,
  setNightTime,
}) {
  const { isLoggedIn, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const fromReset = location.state?.fromReset;
  const params = new URLSearchParams(location.search);
  const billingMessage =
    params.get("checkout") === "success"
      ? "Welcome to Premium! Thanks for subscribing."
      : params.get("billing") === "updated"
        ? "Your subscription has been updated."
        : null;

  const shouldScrollToSubscription =
    billingMessage || location.hash === "#subscription";

  useEffect(() => {
    if (shouldScrollToSubscription) {
      document
        .getElementById("subscription")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  }, [shouldScrollToSubscription, location.key]);

  useEffect(() => {
    document.body.classList.toggle("dark-theme", darkMode);
    document.body.classList.toggle("light-theme", !darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle("sr-accessible", srMode);
  }, [srMode]);

  return (
    <main className="settings-container">
      <h1>Settings</h1>
      <ul className="settings-list">
        {/* After a reset link: message + password form first */}
        {isLoggedIn && fromReset && (
          <>
            <li className="reset-notice" role="status">
              You're signed in from a reset link. Choose a new password below.
            </li>
            <AccountCredentials
              user={user}
              onPasswordUpdated={() => navigate("/", { replace: true })}
            />
          </>
        )}

        <PreferenceSettings
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          srMode={srMode}
          setSrMode={setSrMode}
        />

        {isLoggedIn ? (
          <>
            <RoutineScheduleSettings
              morningTime={morningTime}
              setMorningTime={setMorningTime}
              nightTime={nightTime}
              setNightTime={setNightTime}
            />
            {/* Normal visit: password form in its usual place */}
            {!fromReset && <AccountCredentials user={user} />}
            <SubscriptionSettings user={user} billingMessage={billingMessage} />
            <DangerSettingsZone
              isLoggedIn={isLoggedIn}
              user={user}
              logout={logout}
            />
          </>
        ) : (
          <li className="lock-banner-card">
            <div className="lock-banner-card-text-group">
              <h2>🔒 Authentication Required</h2>
              <p>
                Routine scheduling preferences, secure cloud sync networks, and
                profile reset engines are restricted to authenticated members.
              </p>
            </div>

            <Link to="/login-and-sign-up" className="btn-edit">
              Create an Account or Sign In
            </Link>
          </li>
        )}
      </ul>
    </main>
  );
}

export default Settings;
