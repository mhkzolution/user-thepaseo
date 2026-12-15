"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { createPortal } from "react-dom"
import { usePathname } from "next/navigation"
import { LuShare2 } from "react-icons/lu"
import { FaFacebook, FaLine } from "react-icons/fa"
import { FaXTwitter } from "react-icons/fa6"
import { GoShare } from "react-icons/go"
import { IoIosClose } from "react-icons/io"

interface ShareButtonProps {
  title: string
  linkShare?: string
  className?: string
}

type CopyState = "idle" | "done" | "error"

const socialClass =
  "flex min-h-20 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-xs font-medium transition-all duration-150 ease-out hover:brightness-[0.98] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#86B82F] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"

export default function ShareButton({ title, linkShare, className }: ShareButtonProps) {
  const pathname = usePathname()
  const titleId = useId()
  const descriptionId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dragStart = useRef<number | null>(null)

  const [open, setOpen] = useState(false)
  const [present, setPresent] = useState(false)
  const [active, setActive] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [copyState, setCopyState] = useState<CopyState>("idle")
  const [shareNote, setShareNote] = useState("")
  const [canNativeShare, setCanNativeShare] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [desktop, setDesktop] = useState(false)

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" ? window.location.origin : "")
  const shareUrl = linkShare || `${origin}${pathname}`

  useEffect(() => {
    setMounted(true)
    setCanNativeShare(typeof navigator.share === "function")
    const media = window.matchMedia("(min-width: 768px)")
    const sync = () => setDesktop(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    if (open) {
      setPresent(true)
      const frame = requestAnimationFrame(() => setActive(true))
      return () => cancelAnimationFrame(frame)
    }
    setActive(false)
    const timer = window.setTimeout(() => setPresent(false), 220)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!present) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, [present])

  const wasOpen = useRef(false)
  useEffect(() => {
    if (open) {
      wasOpen.current = true
      return
    }
    if (wasOpen.current) triggerRef.current?.focus()
  }, [open])

  const close = () => {
    setDragY(0)
    setOpen(false)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyState("done")
      setShareNote("")
      window.setTimeout(() => setCopyState("idle"), 1600)
    } catch {
      setCopyState("error")
    }
  }

  const nativeShare = async () => {
    if (!canNativeShare) {
      setShareNote("อุปกรณ์นี้ไม่รองรับการแชร์ผ่านเมนูระบบ")
      return
    }
    try {
      await navigator.share({
        title,
        text: "มาร่วมสิทธิ์นี้กัน",
        url: shareUrl,
      })
      setShareNote("")
    } catch (error) {
      const name = error instanceof Error ? error.name : ""
      if (name !== "AbortError") {
        setShareNote("แชร์ไม่สำเร็จ ลองอีกครั้ง")
      }
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      close()
      return
    }
    if (event.key !== "Tab" || !dialogRef.current) return
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button, a[href], input, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((node) => !node.hasAttribute("disabled"))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const copyLabel =
    copyState === "done" ? "คัดลอกแล้ว" : copyState === "error" ? "คัดลอกไม่สำเร็จ" : "คัดลอกลิงก์"

  const panel = (
    <>
        <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-3 md:pt-5">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-gray-900">
              แชร์
            </h2>
            <p id={descriptionId} className="mt-0.5 text-sm text-gray-500">
              แชร์สิทธิ์นี้ให้เพื่อนของคุณ
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="ปิด"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#86B82F]"
          >
            <IoIosClose size={28} />
          </button>
        </div>

        <div className="px-5 pb-2">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm text-gray-700">{shareUrl}</span>
            <button
              type="button"
              onClick={copyLink}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold text-white transition active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:active:scale-100 ${
                copyState === "error"
                  ? "bg-red-500 focus-visible:ring-red-500"
                  : "bg-paseo hover:bg-paseo-dark focus-visible:ring-[#86B82F]"
              }`}
            >
              {copyLabel}
            </button>
          </div>
          {copyState === "error" && (
            <p className="mt-2 text-xs text-red-500" role="alert">
              คัดลอกลิงก์ไม่สำเร็จ
            </p>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 px-5 pb-4 pt-3">
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${socialClass} bg-[#E7F0FF] hover:bg-[#D4E4FF]`}
            aria-label="แชร์ไป Facebook"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1877F2] text-white">
              <FaFacebook size={22} />
            </span>
            <span>Facebook</span>
          </a>
          <a
            href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${socialClass} bg-gray-100 hover:bg-gray-200`}
            aria-label="แชร์ไป X"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-white">
              <FaXTwitter size={20} />
            </span>
            <span>X</span>
          </a>
          <a
            href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${socialClass} bg-[#E8F8EC] hover:bg-[#D7F3DE]`}
            aria-label="แชร์ไป LINE"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#06C755] text-white">
              <FaLine size={22} />
            </span>
            <span>LINE</span>
          </a>
          <button
            type="button"
            onClick={nativeShare}
            className={`${socialClass} bg-[#F7FAF0] hover:bg-[#EEF6D8]`}
            aria-label="แชร์ด้วยวิธีอื่น"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paseo text-white">
              <GoShare size={20} />
            </span>
            <span>อื่น ๆ</span>
          </button>
        </div>
        {shareNote && (
          <p className="px-5 pb-4 text-center text-xs text-gray-500" role="status">
            {shareNote}
          </p>
        )}
    </>
  )

  const dialog = present ? (
    <div className="fixed inset-0 z-[80]" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-label="ปิดหน้าต่างแชร์"
        className={`absolute inset-0 bg-black/50 transition-opacity duration-200 motion-reduce:transition-none ${
          active ? "opacity-100" : "opacity-0"
        }`}
        onClick={close}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={
          desktop
            ? `absolute left-1/2 top-1/2 w-[min(480px,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-white pb-6 shadow-xl transition-[opacity,transform] duration-200 motion-reduce:transition-none motion-reduce:transform-none ${
                active ? "scale-100 opacity-100" : "scale-95 opacity-0"
              }`
            : `absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-[20px] bg-white pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl transition-transform duration-200 ease-out motion-reduce:transition-none motion-reduce:transform-none ${
                active ? "translate-y-0" : "translate-y-full"
              }`
        }
        style={!desktop && dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        {!desktop && (
          <div
            className="flex cursor-grab justify-center pt-2"
            onPointerDown={(event) => {
              dragStart.current = event.clientY
            }}
            onPointerMove={(event) => {
              if (dragStart.current == null) return
              setDragY(Math.max(0, event.clientY - dragStart.current))
            }}
            onPointerUp={() => {
              if (dragY > 80) close()
              else setDragY(0)
              dragStart.current = null
            }}
            onPointerCancel={() => {
              setDragY(0)
              dragStart.current = null
            }}
          >
            <span className="h-1.5 w-10 rounded-full bg-gray-300" aria-hidden />
          </div>
        )}
        {panel}
      </div>
    </div>
  ) : null

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setCopyState("idle")
          setShareNote("")
          setOpen(true)
        }}
        className={`inline-flex items-center justify-center text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#86B82F] focus-visible:ring-offset-2 rounded-full ${className ?? ""}`}
        aria-label="แชร์"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <LuShare2 size={24} />
      </button>
      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  )
}
