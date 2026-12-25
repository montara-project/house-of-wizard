'use client'

import type { ChangeEvent, DragEvent } from 'react'

import { formatBytes } from '@house-of-wizard/shared/lib/bytes'
import { useRef, useState } from 'react'

export type FileMetadata = {
  name: string
  size: number
  type: string
  url: string
  id: string
}

export type FileWithPreview = {
  file: File | FileMetadata
  id: string
  preview?: string
}

export type FileUploadOptions = {
  /** Only used when `multiple` is true. */
  maxFiles?: number
  /** In bytes. */
  maxSize?: number
  accept?: string
  multiple?: boolean
  initialFiles?: FileMetadata[]
  onFilesChange?: (files: FileWithPreview[]) => void
}

/** Whether the file matches one entry of an `accept` list: `.ext`, `type/*` or a full MIME type. */
export function isAcceptedFile(file: Pick<File, 'name' | 'type'>, accept: string): boolean {
  if (accept === '*') return true

  return accept
    .split(',')
    .map((type) => type.trim().toLowerCase())
    .some((type) => {
      if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type)
      if (type.endsWith('/*')) return file.type.startsWith(type.slice(0, -1))
      return file.type === type
    })
}

/** Release the object URL of a local file; remote files keep their own URL. */
function revokePreview({ file, preview }: FileWithPreview) {
  if (preview && file instanceof File) URL.revokeObjectURL(preview)
}

function stopEvent(e: DragEvent<HTMLElement>) {
  e.preventDefault()
  e.stopPropagation()
}

export function useFileUpload({
  maxFiles = Number.POSITIVE_INFINITY,
  maxSize = Number.POSITIVE_INFINITY,
  accept = '*',
  multiple = false,
  initialFiles = [],
  onFilesChange,
}: FileUploadOptions = {}) {
  const [files, setFiles] = useState<FileWithPreview[]>(() =>
    initialFiles.map((file) => ({ file, id: file.id, preview: file.url }))
  )
  const [isDragging, setIsDragging] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const updateFiles = (next: FileWithPreview[]) => {
    setFiles(next)
    onFilesChange?.(next)
  }

  const validateFile = (file: File): string | null => {
    if (file.size > maxSize) {
      return `File "${file.name}" exceeds the maximum size of ${formatBytes(maxSize)}.`
    }
    if (!isAcceptedFile(file, accept)) {
      return `File "${file.name}" is not an accepted file type.`
    }
    return null
  }

  const isDuplicate = (file: File) =>
    files.some((item) => item.file.name === file.name && item.file.size === file.size)

  const addFiles = (added: File[]) => {
    const candidates = multiple ? added.filter((file) => !isDuplicate(file)) : added.slice(0, 1)

    if (multiple && files.length + candidates.length > maxFiles) {
      setErrors([`You can only upload a maximum of ${maxFiles} files.`])
      return
    }

    const newErrors = candidates.map(validateFile).filter((error) => error !== null)
    setErrors(newErrors)

    const newFiles = candidates
      .filter((file) => validateFile(file) === null)
      .map((file) => ({ file, id: crypto.randomUUID(), preview: URL.createObjectURL(file) }))
    if (newFiles.length === 0) return

    if (multiple) {
      updateFiles([...files, ...newFiles])
      return
    }

    files.forEach(revokePreview)
    updateFiles(newFiles)
  }

  const removeFile = (id: string) => {
    files.filter((item) => item.id === id).forEach(revokePreview)
    setErrors([])
    updateFiles(files.filter((item) => item.id !== id))
  }

  const clearFiles = () => {
    files.forEach(revokePreview)
    setErrors([])
    updateFiles([])
  }

  const dropzoneProps = {
    onDragEnter: (e: DragEvent<HTMLElement>) => {
      stopEvent(e)
      setIsDragging(true)
    },
    onDragOver: stopEvent,
    onDragLeave: (e: DragEvent<HTMLElement>) => {
      stopEvent(e)
      if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
      setIsDragging(false)
    },
    onDrop: (e: DragEvent<HTMLElement>) => {
      stopEvent(e)
      setIsDragging(false)
      addFiles(Array.from(e.dataTransfer.files))
    },
  }

  const inputProps = {
    ref: inputRef,
    type: 'file' as const,
    accept,
    multiple,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      addFiles(Array.from(e.target.files ?? []))
      // Lets the same file be picked again after it was removed.
      e.target.value = ''
    },
  }

  return {
    files,
    isDragging,
    errors,
    removeFile,
    clearFiles,
    openFileDialog: () => inputRef.current?.click(),
    dropzoneProps,
    inputProps,
  }
}
