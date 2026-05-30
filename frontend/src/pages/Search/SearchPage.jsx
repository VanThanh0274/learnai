import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { globalSearch } from "@/api/search";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Layers, ClipboardList, GraduationCap, Search } from "lucide-react";

const typeIcons = {
  document: <FileText className="h-4 w-4 text-blue-500" />,
  flashcard: <Layers className="h-4 w-4 text-purple-500" />,
  quiz: <ClipboardList className="h-4 w-4 text-orange-500" />,
  exam: <GraduationCap className="h-4 w-4 text-red-500" />
};

const typeLabels = {
  document: "Tài liệu",
  flashcard: "Flashcard",
  quiz: "Đề ôn tập",
  exam: "Đề kiểm tra"
};

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  
  const [query, setQuery] = useState(q);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (q.length >= 2) {
      performSearch(q);
    }
  }, [q]);

  const performSearch = async (searchQuery) => {
    try {
      setLoading(true);
      const data = await globalSearch(searchQuery);
      setResults(data);
      setHasSearched(true);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      setSearchParams({ q: query });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">Tìm kiếm tổng hợp</h1>
      
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nhập từ khóa tìm kiếm (ít nhất 2 ký tự)..."
          className="flex-1"
        />
        <Button type="submit" disabled={loading || query.length < 2}>
          <Search className="h-4 w-4 mr-2" />
          Tìm
        </Button>
      </form>

      {loading ? (
        <div className="text-center py-10">Đang tìm kiếm...</div>
      ) : hasSearched && results.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">Không tìm thấy kết quả nào cho "{q}"</div>
      ) : (
        <div className="space-y-3">
          {results.map((r) => (
            <Link key={`${r.type}-${r.id}`} to={r.url} className="block group">
              <Card className="hover:border-primary transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-muted p-2 rounded-md">
                      {typeIcons[r.type]}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">{r.title}</h3>
                      <p className="text-sm text-muted-foreground">Ngày tạo: {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <Badge variant="secondary">{typeLabels[r.type]}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
