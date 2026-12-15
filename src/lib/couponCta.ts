export type CouponCtaInput = {
  redemptionStatus?: string | null;
  redemptionMessage?: string | null;
};

export type CouponCtaView = {
  hidden: boolean;
  disabled: boolean;
  label: string;
};

const STATUS_LABEL: Record<string, string> = {
  COUPON_NOT_STARTED: "ยังไม่เปิดให้แลก",
  COUPON_EXPIRED: "หมดเขตแล้ว",
  TOTAL_QUOTA_FULL: "สิทธิ์เต็ม",
  DAILY_QUOTA_FULL: "สิทธิ์วันนี้เต็ม",
  USER_LIMIT_REACHED: "ใช้สิทธิ์ครบแล้ว",
  INSUFFICIENT_POINTS: "คะแนนไม่พอ",
  NOT_ELIGIBLE: "แลกไม่ได้",
};

export function resolveCouponCta(
  input: CouponCtaInput,
  fallback?: { status?: string }
): CouponCtaView {
  const code = input.redemptionStatus;
  if (code === "COUPON_INACTIVE") {
    return { hidden: true, disabled: true, label: "" };
  }
  if (code === "INSUFFICIENT_POINTS") {
    return { hidden: false, disabled: true, label: "คะแนนไม่พอ" };
  }
  if (code && code !== "OK") {
    return {
      hidden: false,
      disabled: true,
      label: input.redemptionMessage || STATUS_LABEL[code] || "แลกไม่ได้",
    };
  }
  if (code === "OK") {
    return { hidden: false, disabled: false, label: "แลกคูปอง" };
  }

  if (fallback?.status === "สิ้นสุดแล้ว") {
    return { hidden: false, disabled: true, label: "หมดเขตแล้ว" };
  }
  if (fallback?.status === "กำลังจะจัด") {
    return { hidden: false, disabled: true, label: "ยังไม่เปิดให้แลก" };
  }
  if (fallback?.status && fallback.status !== "กำลังจัด") {
    return { hidden: false, disabled: true, label: "แลกไม่ได้" };
  }
  return { hidden: false, disabled: false, label: "แลกคูปอง" };
}

/** บนการ์ดให้เห็นจำนวนพอยท์ที่ใช้แลก แม้พอยท์ของผู้ใช้จะยังไม่พอ */
export function couponCardAction(
  cta: CouponCtaView,
  pointCost: number | string | null | undefined,
  redemptionStatus?: string | null
): CouponCtaView {
  const insufficient =
    redemptionStatus === "INSUFFICIENT_POINTS" || cta.label === "คะแนนไม่พอ";
  const open = redemptionStatus === "OK" || cta.label === "แลกคูปอง" || insufficient;
  if (!open) return cta;

  const cost = Number(pointCost);
  return {
    hidden: false,
    disabled: false,
    label: Number.isFinite(cost) && cost > 0 ? `${cost} พอยท์` : "รับสิทธิ์",
  };
}
