import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { uploadDocument } from "@/api/documents";
import { toast } from "sonner";

const ACCEPTED = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
};
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export default function FileUpload({ onUploaded }) {
  const [uploads, setUploads] = useState([]);

  const onDrop = useCallback(
    (acceptedFiles) => {
      acceptedFiles.forEach((file) => {
        const id = crypto.randomUUID();
        setUploads((prev) => [
          ...prev,
          { id, file, progress: 0, status: "uploading" },
        ]);

        uploadDocument(file, (progress) => {
          setUploads((prev) =>
            prev.map((u) => (u.id === id ? { ...u, progress } : u))
          );
        })
          .then((doc) => {
            setUploads((prev) =>
              prev.map((u) =>
                u.id === id ? { ...u, status: "done", doc } : u
              )
            );
            toast.success(`"${file.name}" đã tải lên thành công`);
            onUploaded?.(doc);
          })
          .catch((err) => {
            const msg =
              err.response?.data?.detail || "Upload failed";
            setUploads((prev) =>
              prev.map((u) =>
                u.id === id ? { ...u, status: "error", error: msg } : u
              )
            );
            toast.error(msg);
          });
      });
    },
    [onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: MAX_SIZE,
    onDropRejected: (rejections) => {
      rejections.forEach((r) => {
        const msg = r.errors.map((e) => e.message).join(", ");
        toast.error(`${r.file.name}: ${msg}`);
      });
    },
  });

  const removeUpload = (id) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/50"
        )}
      >
        <input {...getInputProps()} />
        <Upload
          className={cn(
            "h-10 w-10 mb-3",
            isDragActive ? "text-primary" : "text-muted-foreground"
          )}
        />
        {isDragActive ? (
          <p className="text-primary font-medium">Thả file vào đây...</p>
        ) : (
          <>
            <p className="font-medium">
              Kéo & thả file hoặc{" "}
              <span className="text-primary">chọn file</span>
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              PDF, DOCX — tối đa 20MB
            </p>
          </>
        )}
      </div>

      {/* Upload list */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((u) => (
            <div
              key={u.id}
              className="flex items-center gap-3 rounded-lg border p-3"
            >
              <FileText className="h-5 w-5 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{u.file.name}</p>
                {u.status === "uploading" && (
                  <Progress value={u.progress} className="h-1.5 mt-1" />
                )}
                {u.status === "error" && (
                  <p className="text-xs text-destructive mt-0.5">{u.error}</p>
                )}
              </div>
              <div className="shrink-0">
                {u.status === "uploading" && (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
                {u.status === "done" && (
                  <CheckCircle2 className="h-4 w-4 text-secondary" />
                )}
                {u.status === "error" && (
                  <AlertCircle className="h-4 w-4 text-destructive" />
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0"
                onClick={() => removeUpload(u.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
