import { useRef, useState } from 'react'

interface ModelUploadProps {
  isUploading: boolean
  error: string | null
  onUpload: (file: File) => void
}

export function ModelUpload({ isUploading, error, onUpload }: ModelUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const submit = () => {
    if (selectedFile) onUpload(selectedFile)
  }

  return (
    <section className="upload-card">
      <div>
        <p className="eyebrow">3D model</p>
        <h2>Upload a model</h2>
        <p className="muted">Choose one GLB or glTF file up to 50 MB.</p>
      </div>

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
      />

      <button
        className="file-picker"
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        <span className="file-picker-icon" aria-hidden="true">↑</span>
        <span>
          <strong>{selectedFile ? selectedFile.name : 'Choose a GLB or glTF file'}</strong>
          <small>{selectedFile ? 'Ready to upload' : 'Click to browse your computer'}</small>
        </span>
      </button>

      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="upload-actions">
        <a
          className="text-link"
          href={`${import.meta.env.BASE_URL}demo-models/collabcad-enclosure.glb`}
          download
        >
          Download the demo model
        </a>
        <button
          className="button button-primary"
          type="button"
          onClick={submit}
          disabled={!selectedFile || isUploading}
        >
          {isUploading ? 'Uploading…' : 'Upload model'}
        </button>
      </div>
    </section>
  )
}
