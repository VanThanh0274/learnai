import { useNavigate } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="text-center max-w-md space-y-4">
        <FileQuestion className="h-20 w-20 text-muted-foreground/40 mx-auto" />
        <h1 className="text-5xl font-bold">404</h1>
        <p className="text-muted-foreground">
          Trang bạn tìm không tồn tại hoặc đã bị xóa.
        </p>
        <div className="flex gap-2 justify-center">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Quay lại
          </Button>
          <Button onClick={() => navigate("/dashboard")}>
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
