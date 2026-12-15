"use client"

import { useContext, useEffect, useRef } from "react"
import { CiSearch } from "react-icons/ci"
import { AuthContext } from "@/contexts/AuthContext"
import { useSearch } from "./search-context"

export function SearchTrigger({ variant }: { variant: "desktop" | "mobile" }) {
  const { user } = useContext(AuthContext)
  const { open, toggleSearch, registerTrigger } = useSearch()
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    registerTrigger(variant, buttonRef.current)
    return () => registerTrigger(variant, null)
  }, [registerTrigger, user, variant])
  if (!user) return null

  const className = variant === "desktop"
    ? "flex items-center rounded-full bg-paseo p-0.5 text-white transition duration-150 ease-out hover:bg-paseo-hover hover:text-paseo-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] lg:p-1 motion-reduce:transition-none motion-reduce:active:scale-100"
    : "flex items-center rounded-full bg-paseo p-1 text-white transition duration-150 ease-out hover:bg-paseo-hover hover:text-paseo-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86B82F] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"

  return (
    <button
      type="button"
      aria-label="ค้นหา"
      aria-expanded={open}
      ref={buttonRef}
      aria-controls="member-search-panel"
      onClick={(event) => toggleSearch(variant, event.currentTarget)}
      className={className}
    >
      {variant === "desktop" ? <CiSearch className="h-5 w-5 lg:h-6 lg:w-6" /> : <CiSearch size={24} />}
    </button>
  )
}
