import { useCallback, useRef, useState } from "react";

// Drag/drop CSV upload with optional client-side header preview.
export default function FileUploader({ onFile, accept = ".csv", title = "Upload CSV export" }) {
  const [fileName, setFileName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = useCallback(
    (files) => {
      const file = files && files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".csv")) {
        alert("Please select a .csv file");
        return;
      }
      setFileName(file.name);
      if (onFile) onFile(file);
    },
    [onFile]
  );

  return (
    <div
      className={`uploader ${dragOver ? "uploader-drag" : ""}`}
      onClick={() => inputRef.current && inputRef.current.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="uploader-icon">{"\u2191"}</div>
      <div className="uploader-title">{fileName ? fileName : title}</div>
      <div className="uploader-hint">{fileName ? "Click to replace" : "Drag & drop or click to browse"}</div>
    </div>
  );
}