"use client";
import { useState, useRef, useEffect, useContext } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthContext } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import BannerUpload from "@/components/BannerUpload/page";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react"
import HeaderMobile from '@/components/HeaderMobile/page';
import FormField from '@/components/form/FormField';
import BranchFilter from "@/components/branch/BranchFilter";
import { usePreferredBranchId } from "@/lib/usePreferredBranch";

import { CiReceipt } from "react-icons/ci";
import { IoReceipt } from "react-icons/io5";
import { MdAddAPhoto } from "react-icons/md";
import { GoFileDirectoryFill } from "react-icons/go";
import { MdPictureAsPdf } from "react-icons/md";
import { AiOutlineExclamationCircle } from "react-icons/ai";
import Loading from "@/components/loading";
import {
  isImageFile,
  normalizeReceiptFiles,
  ReceiptFileError,
} from "@/lib/receiptFile";

const IMAGE_ACCEPT =
  "image/*,.heic,.heif,.HEIC,.HEIF,image/heic,image/heif";

type BranchOption = {
  id: string;
  name: string;
  imageUrl?: string;
  isActive?: boolean;
  latitude?: number | null;
  longitude?: number | null;
};

const HIDDEN_BRANCH_NAMES = new Set(["บางนา", "ทั้งหมด"]);
const HIDDEN_BRANCH_IDS = new Set([
  "c7522197-846f-412a-88db-4905bde06911", // บางนา
]);

export default function UploadPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL!
  const router = useRouter();
  const { user, loading: authLoading, setUser } = useContext(AuthContext);
  const [profileOk, setProfileOk] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel({ dragFree: true });
  const [files, setFiles] = useState<File[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const preferredBranch = usePreferredBranchId(branches);
  const [uploading, setUploading] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);

  const [terms, setTerms] = useState<{
    description: string;
    images: string[];
  } | null>(null);

  // file input แยก 3 แบบ
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    const goLogin = () => {
      router.replace(`/auth/login?next=${encodeURIComponent("/upload")}`);
    };

    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      goLogin();
      return;
    }

    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/profile`);
        if (cancelled) return;
        if (res.status === 401) {
          goLogin();
          return;
        }
        if (!res.ok) {
          goLogin();
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        if (data?.user && typeof data.user === "object") {
          setUser(data.user);
          try {
            localStorage.setItem("user", JSON.stringify(data.user));
          } catch {
            /* ignore */
          }
          setProfileOk(true);
          return;
        }
        goLogin();
      } catch {
        if (!cancelled) goLogin();
      }
    };
    void fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [API_URL, authLoading, router, setUser]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setShowOptions(false);
      }
    };

    if (showOptions) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showOptions]);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const goToLogin = () => {
    router.replace(`/auth/login?next=${encodeURIComponent("/upload")}`);
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      alert("กรุณาเลือกไฟล์");
      return;
    }

    if (!selectedBranchId) {
      alert("กรุณาเลือกสาขา");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token || !user) {
      goToLogin();
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      const normalized = await normalizeReceiptFiles(files);
      normalized.forEach((file) => formData.append("images", file));
      formData.append("selectedBranchId", selectedBranchId);

      const res = await fetch(`${API_URL}/receipt/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          // ❗ ไม่ต้องใส่ Content-Type
        },
        body: formData,
      });

      if (res.ok) {
        setIsModalOpen(true);
        setFiles([]);
      } else {
        let message = "บันทึกไม่สำเร็จ";
        try {
          const data = await res.json();
          if (typeof data?.error === "string" && data.error) {
            message = data.error;
          }
        } catch {
          /* ignore */
        }
        alert(message);
      }
    } catch (err) {
      if (err instanceof ReceiptFileError) {
        alert(err.message);
      } else {
        alert("บันทึกไม่สำเร็จ");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (!picked.length) return;
    try {
      const normalized = await normalizeReceiptFiles(picked);
      setFiles((prev) => [...prev, ...normalized].slice(0, 10));
    } catch (err) {
      if (err instanceof ReceiptFileError) {
        alert(err.message);
      } else {
        alert("ไม่สามารถอ่านไฟล์ที่เลือกได้ กรุณาลองใหม่");
      }
    }
  };

  useEffect(() => {
    const fetchTerms = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/admin/receipts/terms`);
        const data = await res.json();

        setTerms({
          description: data.description || "",
          images: data.images || [],
        });
      } catch (err) {
        console.error("Failed to load upload terms", err);
      }
    };

    fetchTerms();
  }, []);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetchWithAuth(`${API_URL}/shop/branch`);
        if (!res.ok) throw new Error("Failed to fetch branches");
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setBranches(
          list.filter(
            (b: BranchOption) =>
              b &&
              typeof b.id === "string" &&
              typeof b.name === "string" &&
              b.id !== "all" &&
              !HIDDEN_BRANCH_IDS.has(b.id) &&
              !HIDDEN_BRANCH_NAMES.has(b.name)
          )
        );
      } catch (err) {
        console.error("Failed to load branches", err);
      }
    };

    fetchBranches();
  }, [API_URL]);

  useEffect(() => {
    if (!preferredBranch.ready || !preferredBranch.id) return;
    setSelectedBranchId((current) => current || preferredBranch.id || "");
  }, [preferredBranch.ready, preferredBranch.id]);

  useEffect(() => {
    }, [emblaApi])

  if (authLoading || !profileOk || !user) {
    return <Loading />;
  }

  return (
    <div className="max-w-2xl mx-auto p-0 mb-20 md:mt-10 md:mb-4 mb-4 rounded-xl relative">
      <HeaderMobile showBack={true} />
      
      <div className="md:mt-16 mt-0 mb-0 md:pt-4 pt-16 pb-3 px-3 md:px-4">
        <BannerUpload />
      </div>

      <div className="pt-0 m-0 rounded-3xl bg-white shadow relative">
        {/* ปุ่ม Test */}
        <div className="w-full flex justify-center mb-4 -top-20 absolute flex-col items-center">
          <Button
            className="rounded-full h-40 w-40 text-xl text-center bg-paseo-hover hover:bg-paseo hover:text-paseo-dark hover:border-paseo-dark text-paseo flex flex-col border-4 border-paseo mb-3"
            onClick={() => setShowOptions(!showOptions)}
          >
            <IoReceipt className="size-[40px]" />
            <span className="text-gray-500 text-center text-sm">อัพโหลดใบเสร็จ</span>
          </Button>

            <Link href="/upload/terms" className="bg-gray-100 px-2 py-1 rounded-full border border-gray-200">
              <span className="text-sm text-gray-500 text-center flex gap-1 items-center">
                <AiOutlineExclamationCircle size={16} />
                เงื่อนไขการสะสมพอยท์
              </span>
            </Link>

          {showOptions && (
            <div ref={optionsRef} className="flex flex-col justify-start items-start -mt-8 py-0 px-0 bg-white/60 backdrop-blur-lg rounded-xl shadow-2xl z-50 relative border">
              <button
                className="absolute top-1 right-1 w-6 h-6 flex items-center justify-center border rounded-full text-xs"
                onClick={() => setShowOptions(false)}
              >
                ✕
              </button>

              <Button
                className="bg-transparent w-full py-0 flex justify-start gap-2 hover:bg-paseo-hover"
                variant="outline"
                onClick={() => {
                  setShowOptions(false);
                  cameraInputRef.current?.click();
                }}
              >
                <MdAddAPhoto size={16} />
                <span className="text-xs">ถ่ายภาพ</span>
                
              </Button>

              <hr className="w-full self-center my-0 border border-t-0"></hr>

              <Button
                className="bg-transparent w-full py-0 flex justify-start gap-2 hover:bg-paseo-hover text-xs"
                variant="outline"
                onClick={() => {
                  setShowOptions(false);
                  galleryInputRef.current?.click();
                }}
              >
                <GoFileDirectoryFill size={16} />
                <span className="text-xs">คลังภาพ (เลือกหลายไฟล์)</span>
              </Button>

              <hr className="w-full self-center my-0 border border-t-0"></hr>

              <Button
                className="bg-transparent w-full py-0 flex justify-start gap-2 hover:bg-paseo-hover text-xs"
                variant="outline"
                onClick={() => {
                  setShowOptions(false);
                  pdfInputRef.current?.click();
                }}
              >
                <MdPictureAsPdf size={16} />
                <span className="text-xs">อัพโหลด PDF</span>
              </Button>
            </div>
          )}
        </div>

        {/* Hidden Inputs */}
        <input
          type="file"
          accept={IMAGE_ACCEPT}
          capture="environment"
          ref={cameraInputRef}
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          type="file"
          accept={IMAGE_ACCEPT}
          multiple
          ref={galleryInputRef}
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          type="file"
          accept="application/pdf"
          ref={pdfInputRef}
          className="hidden"
          onChange={handleFileChange}
        />

        {/* ส่วน preview */}
        <div
          className="space-y-3 py-10 md:px-10 px-4 pb-4 z-60"
          style={{ paddingTop: "7rem" }}
        >
          <div className="mt-8 mb-6">

            <p className="text-sm text-gray-600 mb-2">
              ใบเสร็จที่แนบ ( {files.length} / 10 )
            </p>

            <div className="embla w-full" ref={emblaRef}>
              <div className="embla__container h-full flex gap-2">
                {Array.from({ length: 10 }).map((_, i) => {
                  const file = files[i];

                  if (file) {
                    return (
                      <div
                        className="embla__slide_upload relative flex items-center justify-center rounded-xl w-24 h-24 bg-gray-100"
                        key={i}
                      >
                        {/* ปุ่มลบ */}
                        <button
                          onClick={() => removeFile(i)}
                          className="absolute top-1 right-1 bg-gray-400 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs z-20"
                        >
                          ✕
                        </button>

                        {isImageFile(file) ? (
                          <img
                            width={600}
                            height={600}
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            className="object-cover w-full h-full rounded-lg border"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center w-full h-24 rounded-xl border bg-white text-gray-700 p-4">
                            <div className="text-5xl mb-2">📄</div>
                            <span className="text-sm truncate w-full text-center">
                              {file.name}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  }

                  // ช่องว่าง
                  return (
                    <div
                      key={i}
                      className="embla__slide_upload flex items-center justify-center rounded-lg h-24 border-paseo border border-dashed text-gray-400 cursor-pointer"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <CiReceipt className="text-paseo" size={40} />
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          <div className="mb-4">
            <FormField label="เลือกสาขา" required>
              <BranchFilter
                includeAll={false}
                branches={branches}
                selectedId={selectedBranchId || null}
                selectionReady={Boolean(selectedBranchId) || preferredBranch.ready}
                onChange={(id) => setSelectedBranchId(id || "")}
              />
            </FormField>
          </div>

          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="w-full text-white px-4 py-3 rounded-full disabled:opacity-50"
            style={{ backgroundColor: "#9DC93C" }}
          >
            {uploading ? "กำลังอัปโหลด..." : "ส่งใบเสร็จ"}
          </button>

        </div>

        <div className="w-full flex flex-col items-center relative">
          {terms && (
            <div className="w-full flex flex-col items-center relative md:px-10 px-4 pt-4 md:pb-10 pb-4">

              {/* Images */}
              {terms.images.length > 0 && (
                <div className="w-full flex flex-col gap-4">
                  {terms.images.map((img) => (
                    <img
                      key={img}
                      src={img}
                      width={800}
                      height={800}
                      alt="Upload terms"
                      className="rounded-xl w-full object-contain"
                    />
                  ))}
                </div>
              )}
            </div>
          )}


          </div>
      </div>

      {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-lg">
                  <h2 className="text-lg font-bold mb-2">อัพโหลดสำเร็จ</h2>
                  <p className="text-gray-600 mb-4">เจ้าหน้าที่กำลังตรวจสอบข้อมูลให้คุณ พอยท์จะถูกมอบเข้าบัญชีภายใน 24 ชั่วโมง</p>
                  <div className="flex justify-center">
                    <Button
                      onClick={handleModalClose}
                      className="text-base text-white py-3 px-4 rounded-xl bg-paseo"
                    >
                      ตกลง
                    </Button>
                  </div>
                </div>
              </div>
            )}

    </div>
  );
}
