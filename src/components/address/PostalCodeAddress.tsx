"use client"

import { useEffect, useMemo, useState } from "react"
import FormField from "@/components/form/FormField"
import SimpleSelect from "@/components/form/SimpleSelect"
import { Input } from "@/components/ui/input"
import { lookupPostalCode, suggestPostalCodes } from "@/lib/thai-postal"

export type PostalAddressValue = {
  province?: string
  district?: string
  subDistrict?: string
  postalCode?: string
}

type Props = {
  value: PostalAddressValue
  onChange: (value: PostalAddressValue) => void
  inputClassName?: string
}

const fieldClass =
  "w-full py-1 px-2 border rounded-xl bg-white focus:outline-none focus:ring focus:ring-paseo text-xs"

export default function PostalCodeAddress({
  value,
  onChange,
  inputClassName,
}: Props) {
  const [open, setOpen] = useState(false)
  const zip = (value.postalCode ?? "").replace(/\D/g, "").slice(0, 5)
  const matches = useMemo(
    () => (zip.length === 5 ? lookupPostalCode(zip) : []),
    [zip]
  )
  const suggestions = useMemo(
    () => (open ? suggestPostalCodes(zip) : []),
    [open, zip]
  )

  const provinces = useMemo(
    () => [...new Set(matches.map((match) => match.province))],
    [matches]
  )
  const districts = useMemo(() => {
    const map = new Map<string, { province: string; district: string }>()
    for (const match of matches) {
      if (value.province && match.province !== value.province) continue
      map.set(`${match.province}|${match.district}`, {
        province: match.province,
        district: match.district,
      })
    }
    return [...map.values()]
  }, [matches, value.province])
  const subdistricts = useMemo(
    () =>
      matches.filter(
        (match) =>
          match.province === value.province && match.district === value.district
      ),
    [matches, value.province, value.district]
  )

  useEffect(() => {
    if (zip.length !== 5) {
      if (value.province || value.district || value.subDistrict) {
        onChange({
          postalCode: zip,
          province: "",
          district: "",
          subDistrict: "",
        })
      }
      return
    }
    if (matches.length === 0) return

    const provinceStillValid = provinces.includes(value.province || "")
    const nextProvince = provinceStillValid ? value.province || "" : provinces[0] || ""
    const districtOptions = matches.filter((match) => match.province === nextProvince)
    const districtStillValid = districtOptions.some(
      (match) => match.district === value.district
    )
    const nextDistrict = districtStillValid
      ? value.district || ""
      : districtOptions[0]?.district || ""
    const subs = districtOptions.filter((match) => match.district === nextDistrict)
    const subStillValid = subs.some((match) => match.subDistrict === value.subDistrict)
    const nextSub = subStillValid ? value.subDistrict || "" : subs[0]?.subDistrict || ""

    if (
      value.province !== nextProvince ||
      value.district !== nextDistrict ||
      value.subDistrict !== nextSub ||
      value.postalCode !== zip
    ) {
      onChange({
        postalCode: zip,
        province: nextProvince,
        district: nextDistrict,
        subDistrict: nextSub,
      })
    }
  }, [
    zip,
    matches,
    provinces,
    value.province,
    value.district,
    value.subDistrict,
    value.postalCode,
    onChange,
  ])

  const applyMatch = (match: {
    postalCode: string
    province: string
    district: string
    subDistrict: string
  }) => {
    onChange({
      postalCode: match.postalCode,
      province: match.province,
      district: match.district,
      subDistrict: match.subDistrict,
    })
    setOpen(false)
  }

  const inputClass = inputClassName || fieldClass
  const ready = zip.length === 5 && matches.length > 0

  return (
    <div className="w-full space-y-2">
      <FormField label="รหัสไปรษณีย์" required>
        <div className="relative w-full">
          <Input
            type="text"
            inputMode="numeric"
            placeholder="รหัสไปรษณีย์ 5 หลัก"
            name="postalCode"
            maxLength={5}
            autoComplete="off"
            value={zip}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, 5)
              setOpen(true)
              onChange({
                postalCode: next,
                province: next === zip ? value.province : "",
                district: next === zip ? value.district : "",
                subDistrict: next === zip ? value.subDistrict : "",
              })
            }}
            className={inputClass}
            required
          />
          {open && suggestions.length > 0 && (
            <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-gray-200 bg-white shadow-lg">
              {suggestions.map((match) => (
                <li key={`${match.postalCode}-${match.province}-${match.district}-${match.subDistrict}`}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-xs hover:bg-paseo-hover"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => applyMatch(match)}
                  >
                    <span className="font-semibold">{match.postalCode}</span>
                    {" · "}
                    {match.province} · {match.district} · {match.subDistrict}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FormField>

      {zip.length === 5 && matches.length === 0 && (
        <p className="text-red-500 text-xs pl-2">ไม่พบรหัสไปรษณีย์นี้</p>
      )}

      <FormField label="จังหวัด" required>
        {ready && provinces.length > 1 ? (
          <SimpleSelect
            value={value.province || ""}
            placeholder="เลือกจังหวัด"
            onChange={(province) => {
              const district = matches.find((match) => match.province === province)
              onChange({
                postalCode: zip,
                province,
                district: district?.district || "",
                subDistrict: district?.subDistrict || "",
              })
            }}
            className="rounded-xl"
            options={provinces.map((province) => ({
              value: province,
              label: province,
            }))}
          />
        ) : (
          <Input
            readOnly
            value={ready ? value.province || "" : ""}
            placeholder="จังหวัด"
            className={`${inputClass} read-only:bg-gray-50`}
          />
        )}
      </FormField>

      <FormField label="เขต / อำเภอ" required>
        {ready && districts.length > 1 ? (
          <SimpleSelect
            value={
              value.province && value.district
                ? `${value.province}|${value.district}`
                : ""
            }
            placeholder="เลือกเขต / อำเภอ"
            onChange={(selected) => {
              const [province, district] = selected.split("|")
              const sub = matches.find(
                (match) =>
                  match.province === province && match.district === district
              )
              onChange({
                postalCode: zip,
                province,
                district,
                subDistrict: sub?.subDistrict || "",
              })
            }}
            className="rounded-xl"
            options={districts.map((item) => ({
              value: `${item.province}|${item.district}`,
              label: item.district,
            }))}
          />
        ) : (
          <Input
            readOnly
            value={ready ? value.district || "" : ""}
            placeholder="เขต / อำเภอ"
            className={`${inputClass} read-only:bg-gray-50`}
          />
        )}
      </FormField>

      <FormField label="แขวง / ตำบล" required>
        {ready && subdistricts.length > 1 ? (
          <SimpleSelect
            value={value.subDistrict || ""}
            placeholder="เลือกแขวง / ตำบล"
            onChange={(subDistrict) =>
              onChange({
                postalCode: zip,
                province: value.province,
                district: value.district,
                subDistrict,
              })
            }
            className="rounded-xl"
            options={subdistricts.map((item) => ({
              value: item.subDistrict,
              label: item.subDistrict,
            }))}
          />
        ) : (
          <Input
            readOnly
            value={ready ? value.subDistrict || "" : ""}
            placeholder="แขวง / ตำบล"
            className={`${inputClass} read-only:bg-gray-50`}
          />
        )}
      </FormField>
    </div>
  )
}
