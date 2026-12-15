"use client";

import QRCode from "react-qr-code";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RedeemCodeTabsProps {
  redeemCode: string | null | undefined;
  label?: string;
  className?: string;
}

const panelClass =
  "flex h-52 items-center justify-center overflow-auto rounded-lg bg-white px-3 py-4";

export default function RedeemCodeTabs({
  redeemCode,
  label = "รหัสสำหรับใช้คูปอง",
  className = "",
}: RedeemCodeTabsProps) {
  const code = redeemCode?.trim() || "";

  if (!code) {
    return (
      <div className={`bg-paseo-hover rounded-xl py-6 text-center ${className}`}>
        <p className="text-black text-sm mb-1">{label}</p>
        <p className="text-lg text-gray-500">ไม่มีรหัส</p>
      </div>
    );
  }

  return (
    <div className={`bg-paseo-hover rounded-xl py-4 px-3 ${className}`}>
      <p className="text-black text-sm mb-3 text-center">{label}</p>

      <Tabs defaultValue="code" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-white/60">
          <TabsTrigger value="code" className="text-xs sm:text-sm">
            Code
          </TabsTrigger>
          <TabsTrigger value="qrcode" className="text-xs sm:text-sm">
            QR Code
          </TabsTrigger>
        </TabsList>

        <TabsContent value="code" className="mt-4">
          <div className={panelClass}>
            <p className="text-xl sm:text-2xl font-bold font-mono tracking-wider break-all text-center">
              {code}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="qrcode" className="mt-4">
          <div className={panelClass}>
            <QRCode value={code} size={160} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
