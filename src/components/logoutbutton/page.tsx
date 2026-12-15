'use client'

import { useContext } from "react"
import { useRouter } from "next/navigation"
import { MdLogout } from "react-icons/md";
import { AuthContext } from "@/contexts/AuthContext"
import { clearMemberSession } from "@/lib/auth-destination"

type LogoutButtonProps = {
  className?: string
  iconSize?: number
}

export default function LogoutButton({
  className,
  iconSize = 24,
}: LogoutButtonProps) {
  const router = useRouter()
  const { refreshUser } = useContext(AuthContext)

  const handleLogout = async () => {
    clearMemberSession(localStorage)
    await refreshUser()
    router.push("/auth/login")
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className={
        className ??
        "w-full flex items-center justify-center gap-2 bg-gray-300 rounded-full shadow-sm py-2 text-sm text-black"
      }
    >
      <MdLogout size={iconSize} />
      ออกจากระบบ
    </button>
  )
}