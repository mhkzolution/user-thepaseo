"use client";

import liff from "@line/liff";

let initialized = false;

export async function initLiff(): Promise<boolean> {
  if (initialized) return true;

  try {
    await liff.init({
      liffId: process.env.NEXT_PUBLIC_LINE_LIFF_ID!,
    });
    initialized = true;
    console.log("✔ LIFF Initialized");
    return true;
  } catch (err) {
    console.log("❌ LIFF Init Failed:", err);
    return false;
  }
}