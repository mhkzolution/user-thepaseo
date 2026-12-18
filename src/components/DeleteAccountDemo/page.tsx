"use client";

/**
 * UI-ONLY account-deletion demonstration (iOS App Review demo video).
 *
 * - Simulated with local component state only.
 * - Sends NO network request, deletes or modifies NO account data, creates NO
 *   deletion request, and adds NO authentication/session mechanism.
 * - The final "สำเร็จ" button reuses the existing logout sequence from
 *   `components/logoutbutton`: clearMemberSession(localStorage) →
 *   refreshUser() → router.push("/auth/login").
 *
 * For a future backend integration replace the simulated timer below with the
 * real request and dispatch "processed" only after the backend confirms.
 */

import { useContext, useEffect, useReducer, useRef } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LoaderCircle, Trash2, TriangleAlert, X } from "lucide-react";

import { AuthContext } from "@/contexts/AuthContext";
import { clearMemberSession } from "@/lib/auth-destination";
import {
  DEMO_COPY,
  DEMO_PROCESSING_MS,
  canDismissDemo,
  isDemoModalOpen,
  reduceDemoPhase,
  type DemoPhase,
} from "@/lib/account-deletion-demo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";

const PRESS = "transition-all duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";

function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn("size-4 animate-spin motion-reduce:animate-none", className)}
    />
  );
}

function IndeterminateBar({ reduced }: { reduced: boolean }) {
  return (
    <div
      className="relative h-1.5 w-full overflow-hidden rounded-full bg-red-100"
      aria-hidden="true"
    >
      {reduced ? (
        <div className="h-full w-1/2 rounded-full bg-destructive/60" />
      ) : (
        <motion.div
          className="absolute inset-y-0 w-2/5 rounded-full bg-destructive"
          initial={{ left: "-40%" }}
          animate={{ left: "100%" }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}

function SuccessIcon({ reduced }: { reduced: boolean }) {
  return (
    <div className="relative flex size-20 items-center justify-center" aria-hidden="true">
      {!reduced && (
        <motion.span
          className="absolute inset-0 rounded-full bg-paseo/40"
          initial={{ scale: 0.8, opacity: 0.6 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
        />
      )}
      <motion.div
        className="relative flex size-20 items-center justify-center rounded-full bg-paseo/25"
        initial={reduced ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      >
        <svg viewBox="0 0 24 24" className="size-10 text-paseo-dark" fill="none">
          <motion.path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

export default function DeleteAccountDemo() {
  const router = useRouter();
  const { refreshUser } = useContext(AuthContext) ?? {};
  const reduced = useReducedMotion() ?? false;
  const [phase, dispatch] = useReducer(reduceDemoPhase, "closed" as DemoPhase);
  const finishing = useRef(false);

  const open = isDemoModalOpen(phase);
  const dismissable = canDismissDemo(phase);
  const processing = phase === "processing";
  const showSuccess = phase === "success" || phase === "finishing";

  // Simulated processing only: no request is made.
  useEffect(() => {
    if (phase !== "processing") return;
    const t = setTimeout(() => dispatch("processed"), DEMO_PROCESSING_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // Same sequence as components/logoutbutton: clear session, refresh context, go to login.
  const handleAcknowledge = async () => {
    if (finishing.current) return;
    finishing.current = true;
    dispatch("acknowledge");
    try {
      clearMemberSession(localStorage);
      await refreshUser?.();
    } catch {
      /* ไม่ให้การนำทางล้มเหลว */
    }
    router.push("/auth/login");
  };

  const blockIfBusy = (e: Event) => {
    if (!dismissable) e.preventDefault();
  };

  const fade = reduced
    ? { duration: 0 }
    : { duration: 0.22, ease: "easeOut" as const };

  return (
    <section className="w-full flex flex-col gap-3 bg-gray-50 mt-4 p-4 mb:p-2 rounded-xl border border-red-100">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-destructive">
          <Trash2 className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-semibold text-black">{DEMO_COPY.settingsTitle}</h2>
          <p className="text-xs text-gray-600">{DEMO_COPY.settingsDescription}</p>
        </div>
      </div>

      <Button
        type="button"
        variant="destructive"
        className={cn("w-full h-11 rounded-full shadow-sm hover:shadow-md", PRESS)}
        disabled={open}
        aria-haspopup="dialog"
        onClick={() => dispatch("open")}
      >
        <Trash2 aria-hidden="true" />
        {DEMO_COPY.settingsButton}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && dismissable) dispatch("close");
        }}
      >
        <DialogPortal>
          <DialogOverlay
            className={cn(
              "duration-300 data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
              "motion-reduce:animate-none motion-reduce:duration-0"
            )}
          />
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
            <DialogPrimitive.Content
              data-slot="dialog-content"
              onEscapeKeyDown={blockIfBusy}
              onPointerDownOutside={blockIfBusy}
              onInteractOutside={blockIfBusy}
              aria-busy={processing}
              className={cn(
                "pointer-events-auto relative w-full max-w-md sm:max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto",
                "rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xl outline-none",
                "duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out",
                "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
                "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
                "data-[state=open]:slide-in-from-bottom-4",
                "motion-reduce:animate-none motion-reduce:duration-0"
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                {!showSuccess ? (
                  <motion.div
                    key="confirm"
                    className="flex flex-col gap-4"
                    initial={{ opacity: 0, y: reduced ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduced ? 0 : -8 }}
                    transition={fade}
                  >
                    {dismissable && (
                      <DialogPrimitive.Close
                        aria-label="ปิด"
                        className={cn(
                          "absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200",
                          "focus-visible:ring-2 focus-visible:ring-destructive/40 outline-none",
                          PRESS
                        )}
                      >
                        <X className="size-4" aria-hidden="true" />
                      </DialogPrimitive.Close>
                    )}

                    <div className="flex flex-col items-center gap-3 text-center pt-1">
                      <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-destructive">
                        <TriangleAlert className="size-6" aria-hidden="true" />
                      </span>
                      <DialogTitle className="text-lg font-semibold text-black">
                        {DEMO_COPY.modalTitle}
                      </DialogTitle>
                      <DialogDescription className="text-sm text-gray-600">
                        {DEMO_COPY.modalDescription}
                      </DialogDescription>
                    </div>

                    <ol
                      className="list-none! pl-0! m-0 flex flex-col gap-2 rounded-xl border border-red-100 bg-red-50/60 p-3"
                      aria-label="เงื่อนไขการลบบัญชี"
                    >
                      {DEMO_COPY.conditions.map((text, i) => (
                        <li key={text} className="flex items-start gap-3 text-sm text-gray-800">
                          <span
                            className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-[11px] font-semibold text-white"
                            aria-hidden="true"
                          >
                            {i + 1}
                          </span>
                          <span className="leading-snug">{text}</span>
                        </li>
                      ))}
                    </ol>

                    <div
                      role="status"
                      aria-live="polite"
                      className={cn(
                        "grid transition-all duration-300 motion-reduce:transition-none",
                        processing ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="flex flex-col gap-2 pt-1">
                          <p className="text-sm font-medium text-destructive text-center">
                            {processing ? DEMO_COPY.processing : ""}
                          </p>
                          <IndeterminateBar reduced={reduced} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        className={cn("h-11 sm:min-w-28 rounded-full", PRESS)}
                        disabled={processing}
                        onClick={() => dispatch("cancel")}
                      >
                        {DEMO_COPY.cancel}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className={cn("h-11 sm:min-w-32 rounded-full", PRESS)}
                        disabled={processing}
                        aria-busy={processing}
                        onClick={() => dispatch("confirm")}
                      >
                        {processing ? <Spinner /> : <Trash2 aria-hidden="true" />}
                        {DEMO_COPY.confirm}
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    className="flex flex-col items-center gap-4 py-2 text-center"
                    initial={{ opacity: 0, y: reduced ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={fade}
                  >
                    <SuccessIcon reduced={reduced} />
                    <div className="flex flex-col gap-1.5">
                      <DialogTitle className="text-xl font-semibold text-black">
                        {DEMO_COPY.successTitle}
                      </DialogTitle>
                      <DialogDescription className="text-sm text-gray-600">
                        {DEMO_COPY.successMessage}
                      </DialogDescription>
                    </div>
                    <Button
                      type="button"
                      className={cn(
                        "h-11 w-full rounded-full bg-paseo-dark text-white hover:bg-paseo-dark/90",
                        PRESS
                      )}
                      disabled={phase === "finishing"}
                      aria-busy={phase === "finishing"}
                      onClick={() => void handleAcknowledge()}
                    >
                      {phase === "finishing" && <Spinner />}
                      {DEMO_COPY.successButton}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </DialogPrimitive.Content>
          </div>
        </DialogPortal>
      </Dialog>
    </section>
  );
}
