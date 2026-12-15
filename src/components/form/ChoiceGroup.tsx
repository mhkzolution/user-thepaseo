"use client"

type Option = {
  value: string
  label: string
}

export default function ChoiceGroup({
  value,
  options,
  onChange,
  label,
}: {
  value?: string
  options: Option[]
  onChange: (value: string) => void
  label?: string
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`rounded-xl border px-3 py-2 text-xs transition ${
              selected
                ? "border-paseo bg-paseo text-white"
                : "border-gray-200 bg-white text-gray-700"
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
