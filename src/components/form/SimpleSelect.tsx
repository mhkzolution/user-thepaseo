'use client'

type Option = {
  value: string
  label: string
}

type Props = {
  value?: string
  placeholder?: string
  options: Option[]
  disabled?: boolean
  onChange: (value: string) => void
  className?: string
}

export default function SimpleSelect({
  value,
  placeholder = 'กรุณาเลือก',
  options,
  disabled,
  onChange,
  className,
}: Props) {
  return (
    <select
      disabled={disabled}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full pt-2 pb-2 pl-2 pr-4 border bg-white
                 focus-visible:border-ring focus-visible:ring-paseo focus-visible:ring-[2px]
                 disabled:bg-gray-200 disabled:text-gray-400 text-xs ${className || "rounded-lg"}`}
    >
      <option value="" disabled>
        {placeholder}
      </option>

      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}
