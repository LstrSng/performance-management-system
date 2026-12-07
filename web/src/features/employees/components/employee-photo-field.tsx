"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImageIcon, XIcon } from "lucide-react";

import { FormField } from "@/components/molecules/form-field";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment";
import { PHOTO_DROP_ZONE_CLASS } from "@/features/employees/components/employee-dialog-classes";
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/features/employees/services/employee-requests";

/** The photo as a base64 data URL: the backend saves it under uploads/employees. */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface EmployeePhotoFieldProps {
  /** A new photo as a data URL, or "" to keep the saved one. */
  value: string;
  /** The saved photo's path, shown until a new photo is chosen. */
  savedPhotoUrl: string;
  /** The form's message for the photo. */
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

/** The photo drop zone of the employee form: click to pick a file, or drag one onto it. */
export function EmployeePhotoField({ value, savedPhotoUrl, error: formError, onChange, onBlur }: EmployeePhotoFieldProps) {
  // A refused file never reaches the form value, so its message lives outside the form's errors.
  const [photoError, setPhotoError] = useState("");
  const [photoFile, setPhotoFile] = useState<{ name: string; size: number } | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const preview = value || savedPhotoUrl;
  const error = photoError || formError;

  /** A picked or dropped file: checked here, then kept as a data URL. */
  async function takePhoto(file: File | undefined) {
    if (!file) return;
    if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
      setPhotoError("Choose a JPEG, PNG, or WebP image");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("The photo must be 2 MB or smaller");
      return;
    }
    try {
      onChange(await readAsDataUrl(file));
      setPhotoFile({ name: file.name, size: file.size });
      setPhotoError("");
    } catch {
      setPhotoError("The photo could not be read. Try another file.");
    }
  }

  return (
    <FormField label="Photo" error={error}>
      {(controlProps) => (
        <Attachment
          state={error ? "error" : preview ? "done" : "idle"}
          data-dragging={isDraggingPhoto || undefined}
          className={PHOTO_DROP_ZONE_CLASS}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggingPhoto(true);
          }}
          onDragLeave={() => setIsDraggingPhoto(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDraggingPhoto(false);
            void takePhoto(event.dataTransfer.files[0]);
          }}
        >
          <AttachmentMedia
            variant={preview ? "image" : "icon"}
            className="w-20 rounded-full sm:w-24 [&_svg]:size-8"
          >
            {preview ? (
              // A data URL or an /uploads path: nothing for the image optimizer to do.
              <Image src={preview} alt="" width={96} height={96} unoptimized />
            ) : (
              <ImageIcon aria-hidden="true" />
            )}
          </AttachmentMedia>
          <AttachmentContent className="grid gap-1">
            <AttachmentTitle className="text-pms-table font-semibold">
              {photoFile?.name ?? (preview ? "Current photo" : "Click to upload or drag a photo here")}
            </AttachmentTitle>
            <AttachmentDescription className="text-pms-label">
              {photoFile ? formatBytes(photoFile.size) : "JPEG, PNG, or WebP, up to 2 MB"}
            </AttachmentDescription>
          </AttachmentContent>
          <span
            aria-hidden="true"
            className="hidden shrink-0 rounded-pms-control border border-input px-3 py-1.5 text-pms-label font-medium sm:inline-flex"
          >
            {preview ? "Change photo" : "Choose photo"}
          </span>
          {/* The whole card opens the file picker. The input stays in the DOM for its label. */}
          <AttachmentTrigger aria-hidden="true" tabIndex={-1} onClick={() => photoInput.current?.click()} />
          <input
            {...controlProps}
            ref={photoInput}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            className="sr-only"
            onBlur={onBlur}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void takePhoto(file);
            }}
          />
          {value && (
            <AttachmentActions>
              <AttachmentAction
                aria-label="Remove new photo"
                onClick={() => {
                  onChange("");
                  setPhotoFile(null);
                }}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          )}
        </Attachment>
      )}
    </FormField>
  );
}
