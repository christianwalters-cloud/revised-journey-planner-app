import supabase from "../../supabase-client";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import StrengthsStep from "../components/night-routine-components/StrengthsStep";
import WeaknessesStep from "../components/night-routine-components/WeaknessesStep";
import ImprovementStep from "../components/night-routine-components/ImprovementStep";
import { saveProgress } from "../Utils/ProgressSync";
import "../css/NightRoutine.css";

export default function NightRoutine({ lockStatuses, onNightFinish }) {
  const navigate = useNavigate();

  const isNightDone = lockStatuses?.night === "done";

  const prevIsNightDone = useRef(isNightDone);
   // A ref updates instantly, so a fast double-click can't slip through
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [strengthsList, setStrengthsList] = useState(() => {
    const saved = localStorage.getItem("night_strengths");
    return saved ? JSON.parse(saved) : [];
  });

  const [weaknessesList, setWeaknessesList] = useState(() => {
    const saved = localStorage.getItem("night_weaknesses");
    return saved ? JSON.parse(saved) : [];
  });

  const [improvementsList, setImprovementsList] = useState(() => {
    const saved = localStorage.getItem("night_improvements");
    return saved ? JSON.parse(saved) : [];
  });

  const [currentStep, setCurrentStep] = useState("strengths");

  // Accessibility announcement context engine
  const [srAnnouncement, setSrAnnouncement] = useState("");

  useEffect(() => {
    localStorage.setItem("night_strengths", JSON.stringify(strengthsList));
    saveProgress();
  }, [strengthsList]);

  useEffect(() => {
    localStorage.setItem("night_weaknesses", JSON.stringify(weaknessesList));
    saveProgress();
  }, [weaknessesList]);

  useEffect(() => {
    localStorage.setItem(
      "night_improvements",
      JSON.stringify(improvementsList),
    );
    saveProgress();
  }, [improvementsList]);

  // Only reset when a completed routine gets unlocked (midnight reset or Daily Do-Over)
  useEffect(() => {
    if (prevIsNightDone.current && !isNightDone) {
      setStrengthsList([]);
      setWeaknessesList([]);
      setImprovementsList([]);
      setCurrentStep("strengths");
    }
    prevIsNightDone.current = isNightDone;
  }, [isNightDone]);

  const handleAddStrength = (text) => {
    setStrengthsList((prev) => [...prev, text]);
    setSrAnnouncement(`Added item to your strengths list: ${text}`);
  };
  const handleDeleteStrength = (index) => {
    const removed = strengthsList[index];
    setStrengthsList((prev) => prev.filter((_, i) => i !== index));
    if (removed) setSrAnnouncement(`Deleted item: ${removed}`);
  };

  const handleAddWeakness = (text) => {
    setWeaknessesList((prev) => [...prev, text]);
    setSrAnnouncement(`Added item to your weaknesses list: ${text}`);
  };
  const handleDeleteWeakness = (index) => {
    const removed = weaknessesList[index];
    setWeaknessesList((prev) => prev.filter((_, i) => i !== index));
    if (removed) setSrAnnouncement(`Deleted item: ${removed}`);
  };

  const handleAddImprovement = (text) => {
    setImprovementsList((prev) => [...prev, text]);
    setSrAnnouncement(`Added improvement goal: ${text}`);
  };
  const handleDeleteImprovement = (index) => {
    const removed = improvementsList[index];
    setImprovementsList((prev) => prev.filter((_, i) => i !== index));
    if (removed) setSrAnnouncement(`Deleted item: ${removed}`);
  };

  const handleStepChange = (nextStepName, stepDescription) => {
    setCurrentStep(nextStepName);
    setSrAnnouncement(stepDescription);
  };

  // Finalising: batch sends to Supabase once, then locks & navigates
  const handleFinishRoutine = async () => {
    if (isNightDone) {
      navigate("/");
      return;
    }

    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    const failAndStop = (label, error) => {
      console.error(`❌ Failed to log ${label}:`, error.message);
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      alert(
        "Could not save your night routine to the cloud. Please try again.",
      );
    };

    // 1. Positive entries go to the wins table
    if (strengthsList.length > 0) {
      const strengthRows = strengthsList.map((text) => ({
        win_text: text,
        source: "night_strengths",
      }));
      const { error } = await supabase.from("daily_wins").insert(strengthRows);
      if (error) return failAndStop("night strengths", error);
    }

    // 2. Friction points go to the struggles table
    if (weaknessesList.length > 0) {
      const weaknessRows = weaknessesList.map((text) => ({
        struggle_text: text,
      }));
      const { error } = await supabase
        .from("daily_struggles")
        .insert(weaknessRows);
      if (error) return failAndStop("daily struggles", error);
    }

    isSubmittingRef.current = false;
    setIsSubmitting(false);
    if (onNightFinish) onNightFinish();
    setSrAnnouncement("Night routine submitted successfully. Returning home.");
    navigate("/");
  };

  return (
    <main className="page-layout-wrapper night-routine-page">
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {srAnnouncement}
      </div>

      <section className="routine-container night">
        <h1>Night Routine</h1>

        {currentStep === "strengths" && (
          <StrengthsStep
            isReadOnly={isNightDone}
            list={strengthsList}
            onAdd={handleAddStrength}
            onDelete={handleDeleteStrength}
            onNext={() =>
              handleStepChange(
                "weaknesses",
                "Moved to step 2 of 3: Daily Weaknesses Form.",
              )
            }
          />
        )}

        {currentStep === "weaknesses" && (
          <WeaknessesStep
            isReadOnly={isNightDone}
            list={weaknessesList}
            onAdd={handleAddWeakness}
            onDelete={handleDeleteWeakness}
            onNext={() =>
              handleStepChange(
                "improvements",
                "Moved to step 3 of 3: Areas of Improvement Form.",
              )
            }
            onBack={() =>
              handleStepChange(
                "strengths",
                "Returned to step 1 of 3: Daily Strengths Form.",
              )
            }
          />
        )}

        {currentStep === "improvements" && (
          <ImprovementStep
            isReadOnly={isNightDone}
            isSubmitting={isSubmitting}
            list={improvementsList}
            onAdd={handleAddImprovement}
            onDelete={handleDeleteImprovement}
            onNext={handleFinishRoutine}
            onBack={() =>
              handleStepChange(
                "weaknesses",
                "Returned to step 2 of 3: Daily Weaknesses Form.",
              )
            }
          />
        )}
      </section>
    </main>
  );
}
