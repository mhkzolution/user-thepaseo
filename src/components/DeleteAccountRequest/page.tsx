"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { clearMemberSession, loginUrlForPath } from "@/lib/auth-destination";
import {
  DELETION_COPY,
  DELETION_LABELS,
  confirmedMessage,
  confirmedMessageEn,
  failureMessage,
  failureMessageEn,
  submitDeletionRequest,
  type ConfirmedDeletionStatus,
  type DeletionRequestOutcome,
} from "@/lib/account-deletion-request";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const REDIRECT_AFTER_MS = 10000;

type Failure = Exclude<DeletionRequestOutcome, { kind: "confirmed" }>;

type Phase =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "confirmed"; status: ConfirmedDeletionStatus; scheduledDeletionAt: string | null }
  | { kind: "error"; failure: Failure };

function formatBangkokDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/**
 * In-app account deletion request (Apple 5.1.1(v)).
 * Manual-review model: submitting creates a request; it does NOT delete the
 * account immediately. Success UI is shown only after the backend confirms.
 */
export default function DeleteAccountRequest() {
  const router = useRouter();
  const { user, loading, refreshUser } = useContext(AuthContext) ?? {};
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [dialogOpen, setDialogOpen] = useState(false);
  /** กันกดซ้ำก่อน state อัปเดต */
  const inFlight = useRef(false);

  const goToLogin = useCallback(
    async (next?: string) => {
      try {
        await refreshUser?.();
      } catch {
        /* ไม่ทำให้การนำทางล้มเหลว */
      }
      router.replace(next ? loginUrlForPath(next) : "/auth/login");
    },
    [refreshUser, router]
  );

  // หลังยืนยันสำเร็จ: นำทางอัตโนมัติ แต่คงหน้าสำเร็จไว้ (ผู้ใช้กดไปก่อนได้)
  useEffect(() => {
    if (phase.kind !== "confirmed") return;
    const t = setTimeout(() => {
      void goToLogin();
    }, REDIRECT_AFTER_MS);
    return () => clearTimeout(t);
  }, [phase.kind, goToLogin]);

  const handleConfirm = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setDialogOpen(false);
    setPhase({ kind: "submitting" });

    const outcome = await submitDeletionRequest({
      apiBase: process.env.NEXT_PUBLIC_API_URL,
      fetcher: (url, init) => fetchWithAuth(url, init, { maxRetries: 0 }),
    });

    if (outcome.kind === "confirmed") {
      // ยืนยันจากเซิร์ฟเวอร์แล้วเท่านั้น จึงล้างเซสชัน
      setPhase({
        kind: "confirmed",
        status: outcome.status,
        scheduledDeletionAt: outcome.scheduledDeletionAt,
      });
      try {
        clearMemberSession(localStorage);
        await refreshUser?.();
      } catch {
        /* คงสถานะสำเร็จไว้ แม้ล้างเซสชัน/รีเฟรชไม่สมบูรณ์ */
      }
      // inFlight คงเป็น true: ห้ามส่งซ้ำหลังยืนยันแล้ว
      return;
    }

    setPhase({ kind: "error", failure: outcome });
    inFlight.current = false;
  };

  const handleReauth = async () => {
    try {
      clearMemberSession(localStorage);
    } catch {
      /* ignore */
    }
    await goToLogin("/delete-account");
  };

  if (phase.kind === "confirmed") {
    const scheduled =
      phase.status === "PENDING" ? formatBangkokDate(phase.scheduledDeletionAt) : null;
    return (
      <section
        className="not-prose rounded-xl border border-green-200 bg-green-50 p-4 space-y-3"
        role="status"
        aria-live="polite"
      >
        <h2 className="text-base font-bold text-black">{DELETION_COPY.successTitle}</h2>
        <p className="text-sm text-gray-800">{confirmedMessage(phase.status)}</p>
        <p className="text-sm font-medium text-gray-800" lang="en">
          {confirmedMessageEn(phase.status)}
        </p>
        {phase.status === "PENDING" && (
          <>
            <p className="text-sm text-gray-800">{DELETION_COPY.successPendingDetail}</p>
            <p className="text-sm text-gray-800" lang="en">
              {DELETION_COPY.successPendingDetailEn}
            </p>
          </>
        )}
        {scheduled && (
          <p className="text-sm text-gray-600">กำหนดเริ่มกระบวนการลบข้อมูลภายในประมาณ: {scheduled}</p>
        )}
        <p className="text-sm text-gray-600">{DELETION_COPY.thanks}</p>
        <Button className="w-full h-auto whitespace-normal py-2" onClick={() => void goToLogin()}>
          {DELETION_LABELS.toLogin}
        </Button>
      </section>
    );
  }

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <section className="not-prose rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
        <h2 className="text-base font-bold text-black">ขอลบบัญชีในแอป / Request account deletion in the app</h2>
        <p className="text-sm text-gray-700">
          กรุณาเข้าสู่ระบบด้วยบัญชีที่ต้องการลบ เพื่อส่งคำขอลบบัญชีในแอป
        </p>
        <p className="text-sm text-gray-700" lang="en">
          Please sign in with the account you want to delete to submit a deletion request.
        </p>
        <Button className="w-full h-auto whitespace-normal py-2" asChild>
          <Link href={loginUrlForPath("/delete-account")}>
            เข้าสู่ระบบเพื่อขอลบบัญชี / Sign in to request deletion
          </Link>
        </Button>
      </section>
    );
  }

  const submitting = phase.kind === "submitting";

  return (
    <section className="not-prose rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
      <h2 className="text-base font-bold text-black">ขอลบบัญชีในแอป / Request account deletion in the app</h2>
      <ul className="list-disc pl-5 text-sm text-gray-800 space-y-1">
        <li>การขอลบบัญชีจะถูกตรวจสอบและดำเนินการโดยเจ้าหน้าที่ ไม่ได้ลบทันที</li>
        <li>
          เมื่อส่งคำขอ บัญชีจะถูกระงับการใช้งานทันที และจะเข้าสู่กระบวนการลบข้อมูลภายใน 30
          วันปฏิทิน
        </li>
        <li>
          หากต้องการยกเลิกคำขอ ต้องติดต่อเจ้าหน้าที่ก่อนเริ่มกระบวนการลบข้อมูลที่ไม่สามารถย้อนกลับได้
        </li>
        <li>พอยท์ คูปอง และสิทธิประโยชน์ที่เหลือจะไม่สามารถใช้งานต่อได้</li>
      </ul>
      <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1" lang="en">
        <li>Your request is reviewed and completed by our staff; the account is not deleted instantly.</li>
        <li>Once you submit, your account is suspended immediately and deletion is completed within 30 days.</li>
        <li>To cancel, contact staff before the irreversible data deletion begins.</li>
        <li>Remaining points, coupons and rewards can no longer be used.</li>
      </ul>

      {phase.kind === "error" && (
        <div
          className="rounded-lg border border-red-300 bg-white p-3 space-y-2"
          role="alert"
        >
          <p className="text-sm text-red-700">{failureMessage(phase.failure)}</p>
          <p className="text-sm text-red-700" lang="en">
            {failureMessageEn(phase.failure)}
          </p>
          {phase.failure.kind === "reauth_required" && (
            <Button className="w-full" variant="outline" onClick={() => void handleReauth()}>
              เข้าสู่ระบบใหม่ / Sign in again
            </Button>
          )}
        </div>
      )}

      <Button
        className="w-full h-auto whitespace-normal py-2"
        variant="destructive"
        disabled={submitting}
        onClick={() => setDialogOpen(true)}
      >
        {submitting ? DELETION_LABELS.submitting : DELETION_LABELS.requestButton}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={(open) => !submitting && setDialogOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{DELETION_LABELS.confirmTitle}</DialogTitle>
            <DialogDescription>
              บัญชีของคุณจะถูกระงับการใช้งานทันที และเจ้าหน้าที่จะดำเนินการลบข้อมูลภายใน 30
              วันปฏิทิน คุณจะไม่สามารถเข้าสู่ระบบหรือใช้สิทธิประโยชน์ได้ในระหว่างนี้
              หลังเริ่มกระบวนการลบข้อมูลจะไม่สามารถย้อนกลับได้
              <span className="mt-2 block" lang="en">
                {DELETION_LABELS.confirmDescriptionEn}
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              className="h-auto whitespace-normal py-2"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={submitting}
            >
              {DELETION_LABELS.cancelButton}
            </Button>
            <Button
              className="h-auto whitespace-normal py-2"
              variant="destructive"
              onClick={() => void handleConfirm()}
              disabled={submitting}
            >
              {DELETION_LABELS.confirmButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
