import supabase from "../../supabase-client";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import GratitudeStep from "../components/morning-routine-components/GratitudeStep";
import VersesStep from "../components/morning-routine-components/VersesStep";
import { selectableBibleVerses } from "../Utils/SelectableVerses";
import { saveProgress } from "../Utils/ProgressSync";
import "../css/MorningRoutine.css";

export default function MorningRoutine({
  lockStatuses,
  isPremium,
  onGratitudeFinish,
  onVerseFinish,
  selectedVerseId,
  onSelectVerse,
}) {
  const navigate = useNavigate();

  const isMorningDone = lockStatuses?.morning === "done";
  const [isWaitingForUnlock, setIsWaitingForUnlock] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const prevIsMorningDone = useRef(isMorningDone);
  // A ref updates instantly, so a fast double-click can't slip through
  const isSubmittingRef = useRef(false);

  // Bible verses
  const [customVerse, setCustomVerse] = useState(() => {
    const saved = localStorage.getItem("routine_custom_verse");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (customVerse) {
      localStorage.setItem("routine_custom_verse", JSON.stringify(customVerse));
    } else {
      localStorage.removeItem("routine_custom_verse");
    }
    saveProgress();
  }, [customVerse]);

  // Accessibility announcement context engine
  const [srAnnouncement, setSrAnnouncement] = useState("");

  const [gratitudeList, setGratitudeList] = useState(() => {
    const saved = localStorage.getItem("morning_grateful");
    return saved ? JSON.parse(saved) : [];
  });

  const [currentStep, setCurrentStep] = useState(() =>
    isMorningDone ? "verses" : "gratitude",
  );

  // Only reset when a completed routine gets unlocked (midnight reset or Daily Do-Over)
  useEffect(() => {
    if (prevIsMorningDone.current && !isMorningDone) {
      setGratitudeList([]);
      setCustomVerse(null);
      setCurrentStep("gratitude");
    }
    prevIsMorningDone.current = isMorningDone;
  }, [isMorningDone]);

  useEffect(() => {
    localStorage.setItem("morning_grateful", JSON.stringify(gratitudeList));
    saveProgress();
  }, [gratitudeList]);

  useEffect(() => {
    if (isWaitingForUnlock && lockStatuses?.todo !== "locked") {
      setIsWaitingForUnlock(false);
      navigate("/todo");
    }
  }, [lockStatuses?.todo, isWaitingForUnlock, navigate]);

  const targetVerseObj =
    selectedVerseId === "custom"
      ? customVerse
      : selectableBibleVerses.find((v) => v.id === selectedVerseId);
  const verseListArray = targetVerseObj
    ? [`"${targetVerseObj.text}" — ${targetVerseObj.verse}`]
    : [];

  const handleAddGratitude = (newText) => {
    setGratitudeList((prev) => [...prev, newText]);
    setSrAnnouncement(`Added item to gratitude list: ${newText}`);
  };

  const handleDeleteGratitude = (targetIndex) => {
    const removed = gratitudeList[targetIndex];
    setGratitudeList((prev) =>
      prev.filter((_, index) => index !== targetIndex),
    );
    if (removed) {
      setSrAnnouncement(`Deleted gratitude item: ${removed}`);
    }
  };

  const handleSelectVerse = (verseObj) => {
    if (verseObj.id === "custom") setCustomVerse(verseObj);
    onSelectVerse(verseObj.id);
    setSrAnnouncement(`Selected focus verse: ${verseObj.verse}`);
  };

  const handleDeleteVerse = () => {
    onSelectVerse("");
    setSrAnnouncement("Cleared your selected focus verse.");
  };

  // Step 1 -> Step 2: stays unlocked locally, no Supabase call yet
  const handleNextStep = () => {
    if (onGratitudeFinish) onGratitudeFinish();
    setCurrentStep("verses");
    setSrAnnouncement("Moved to step 2 of 2: Focus Verse Selection Form.");
  };

  const handleBackStep = () => {
    setCurrentStep("gratitude");
    setSrAnnouncement("Returned to step 1 of 2: Daily Gratitude List.");
  };

  // Finalising: batch sends to Supabase once, then locks & navigates
  const handleFinishRoutine = async () => {
    if (isMorningDone) {
      navigate("/todo");
      return;
    }

    if (!selectedVerseId) {
      setSrAnnouncement(
        "Error: Please select a focus verse first before completing the routine.",
      );
      return alert("Please select a focus verse first.");
    }

    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (gratitudeList.length > 0) {
      const rowsToInsert = gratitudeList.map((text) => ({
        win_text: text,
        source: "morning_gratitude",
      }));
      const { error } = await supabase.from("daily_wins").insert(rowsToInsert);

      if (error) {
        console.error(
          "❌ Failed to log gratitude array to Supabase:",
          error.message,
        );
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return alert(
          "Could not save your morning routine to the cloud. Please try again.",
        );
      }
    }

    isSubmittingRef.current = false;
    setIsSubmitting(false);
    setIsWaitingForUnlock(true);
    if (onVerseFinish) onVerseFinish();
    setSrAnnouncement(
      "Morning routine completed successfully. Redirecting to To Do List.",
    );
  };

  return (
    <main className="page-layout-wrapper">
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {srAnnouncement}
      </div>

      <section className="routine-container morning">
        <h1>Morning Routine</h1>

        {currentStep === "gratitude" ? (
          <GratitudeStep
            isReadOnly={isMorningDone}
            list={gratitudeList}
            onAdd={handleAddGratitude}
            onDelete={handleDeleteGratitude}
            onNext={handleNextStep}
          />
        ) : (
          <VersesStep
            isReadOnly={isMorningDone}
            isPremium={isPremium}
            isSubmitting={isSubmitting}
            list={verseListArray}
            onSelect={handleSelectVerse}
            onDelete={handleDeleteVerse}
            onBack={handleBackStep}
            onFinish={handleFinishRoutine}
          />
        )}
      </section>
    </main>
  );
}