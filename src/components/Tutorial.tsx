"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const SEEN_KEY = "ats_tutorial_seen";

interface Step {
  /** Matches a data-tour attribute on the page. Steps whose section is not shown are skipped. */
  target?: string;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    target: "consent",
    title: "Accept the privacy notice",
    body: "Select Review and accept, then confirm you are 18 or older. You can continue as a guest. This tutorial picks up again when you come back.",
  },
  {
    target: "resume",
    title: "Upload your résumé",
    body: "Drop in a PDF or DOCX, then select Upload résumé. Use a file with selectable text, because a scanned image can't be read.",
  },
  {
    target: "jd",
    title: "Add the job you want",
    body: "Paste a job description, or pick a template such as Associate Software Engineer. Then select Save job description.",
  },
  {
    target: "run",
    title: "Check your match",
    body: "Select Check match to get a score out of 100. Skills used in Experience or Projects earn full points, and skills you only list earn 60%.",
  },
  {
    title: "Improve and check again",
    body: "Add missing skills you really have to a project or job bullet. Upload the edited résumé as a new version and run the check again to see if your score went up.",
  },
];

export function hasSeenTutorial(): boolean {
  return localStorage.getItem(SEEN_KEY) === "true";
}

function findTarget(step: Step): HTMLElement | null {
  return step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
}

/** A walkthrough that highlights each section but leaves the page usable. Mount it to start it. */
export function Tutorial({ onClose }: { onClose: () => void }) {
  const [steps] = useState(() => STEPS.filter((step) => !step.target || findTarget(step)));
  const [index, setIndex] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const target = findTarget(step);
    cardRef.current?.focus({ preventScroll: true });
    if (!target) return;
    target.setAttribute("data-tour-active", "");
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    return () => target.removeAttribute("data-tour-active");
  }, [step]);

  function finish() {
    localStorage.setItem(SEEN_KEY, "true");
    onClose();
  }

  return (
    <>
      {/* Extra room so the last section can scroll clear of the card. */}
      <div className="h-72" aria-hidden />
      <div
        ref={cardRef}
        role="dialog"
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-body"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") finish();
        }}
        className="fixed inset-x-4 bottom-4 z-50 rounded-xl border border-line bg-white p-5 shadow-xl outline-none sm:right-auto sm:left-6 sm:bottom-6 sm:w-96"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            Step {index + 1} of {steps.length}
          </p>
          <button
            type="button"
            onClick={finish}
            aria-label="Close tutorial"
            className="-m-2 rounded-md p-2 text-muted hover:bg-paper hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 id="tutorial-title" className="mt-2 text-lg font-bold">
          {step.title}
        </h2>
        <p id="tutorial-body" className="mt-1 text-sm text-muted">
          {step.body}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          {index > 0 && (
            <button type="button" onClick={() => setIndex(index - 1)} className="btn-secondary">
              Back
            </button>
          )}
          <button type="button" onClick={() => (isLast ? finish() : setIndex(index + 1))} className="btn-primary">
            {isLast ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    </>
  );
}
