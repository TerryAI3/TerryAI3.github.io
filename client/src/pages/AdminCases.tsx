import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Edit2, ImageUp, Loader2, Plus, Trash2 } from "lucide-react";
import { useLocation } from "wouter";

type CaseForm = {
  title: string;
  slug: string;
  category: string;
  description: string;
  location: string;
  completedDate: string;
  mainImage: string;
  images: string;
  products: string;
};

const emptyForm: CaseForm = {
  title: "",
  slug: "",
  category: "办公空间",
  description: "",
  location: "",
  completedDate: "",
  mainImage: "",
  images: "",
  products: "",
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminCases() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<CaseForm>(emptyForm);
  const [error, setError] = useState("");

  const { data: cases = [], isLoading, refetch } = trpc.cases.list.useQuery();
  const createMutation = trpc.cases.create.useMutation();
  const updateMutation = trpc.cases.update.useMutation();
  const deleteMutation = trpc.cases.delete.useMutation();
  const uploadMutation = trpc.upload.image.useMutation();
  const pending = createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center bg-white border p-8 rounded-lg shadow-sm">
          <h1 className="text-2xl font-bold mb-4">无权限访问</h1>
          <p className="text-muted-foreground mb-4">您需要管理员权限才能访问此页面</p>
          <Button onClick={() => navigate("/login")}>前往登录</Button>
        </div>
      </div>
    );
  }

  const updateForm = (patch: Partial<CaseForm>) => {
    setFormData((current) => ({ ...current, ...patch }));
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setError("");
  };

  const startNew = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleUpload = async (file?: File | null) => {
    if (!file) return;
    const base64 = await fileToBase64(file);
    const result = await uploadMutation.mutateAsync({
      filename: file.name,
      base64,
      contentType: file.type || "image/jpeg",
    });
    updateForm({ mainImage: result.url });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!formData.title.trim()) {
      setError("请填写案例标题");
      return;
    }

    const payload = {
      ...formData,
      title: formData.title.trim(),
      slug: formData.slug.trim() || slugify(formData.title),
      category: formData.category.trim() || "办公空间",
      description: formData.description.trim() || undefined,
      location: formData.location.trim() || undefined,
      completedDate: formData.completedDate || undefined,
      mainImage: formData.mainImage.trim() || undefined,
      images: formData.images.trim() || undefined,
      products: formData.products.trim() || undefined,
    };

    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, ...payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      resetForm();
      setIsCreating(false);
      await refetch();
    } catch (err) {
      setError((err as Error).message || "保存失败");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("确定要删除这个案例吗？")) return;
    await deleteMutation.mutateAsync(id);
    await refetch();
  };

  const handleEdit = (caseItem: any) => {
    setFormData({
      title: caseItem.title || "",
      slug: caseItem.slug || "",
      category: caseItem.category || "办公空间",
      description: caseItem.description || "",
      location: caseItem.location || "",
      completedDate: caseItem.completedDate || "",
      mainImage: caseItem.mainImage || "",
      images: caseItem.images || "",
      products: caseItem.products || "",
    });
    setEditingId(caseItem.id);
    setError("");
    setIsCreating(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">案例管理</h1>
              <p className="text-sm text-muted-foreground mt-1">上传项目图片，维护案例描述、地点、日期和关联产品</p>
            </div>
          </div>
          <Button onClick={startNew}>
            <Plus className="w-4 h-4 mr-2" />
            新增案例
          </Button>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {isCreating && (
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>案例标题 *</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => updateForm({ title: e.target.value, slug: formData.slug || slugify(e.target.value) })}
                        placeholder="某某企业办公空间改造"
                      />
                    </div>
                    <div>
                      <Label>URL Slug</Label>
                      <Input value={formData.slug} onChange={(e) => updateForm({ slug: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>分类</Label>
                      <Input value={formData.category} onChange={(e) => updateForm({ category: e.target.value })} placeholder="办公空间 / 教育空间" />
                    </div>
                    <div>
                      <Label>项目地点</Label>
                      <Input value={formData.location} onChange={(e) => updateForm({ location: e.target.value })} />
                    </div>
                    <div>
                      <Label>完成日期</Label>
                      <Input type="date" value={formData.completedDate} onChange={(e) => updateForm({ completedDate: e.target.value })} />
                    </div>
                  </div>

                  <div>
                    <Label>案例描述</Label>
                    <Textarea value={formData.description} onChange={(e) => updateForm({ description: e.target.value })} rows={5} />
                  </div>

                  <div>
                    <Label>其他图片 URLs JSON</Label>
                    <Textarea value={formData.images} onChange={(e) => updateForm({ images: e.target.value })} rows={3} placeholder='["/uploads/cases/a.jpg"]' />
                  </div>

                  <div>
                    <Label>关联产品 JSON</Label>
                    <Textarea value={formData.products} onChange={(e) => updateForm({ products: e.target.value })} rows={3} placeholder='["人体工学椅", "会议桌"]' />
                  </div>
                </div>

                <aside className="space-y-4">
                  <div>
                    <Label>案例主图</Label>
                    <div className="mt-2 aspect-video rounded-lg border bg-gray-100 overflow-hidden flex items-center justify-center">
                      {formData.mainImage ? (
                        <img src={formData.mainImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageUp className="w-10 h-10 text-gray-400" />
                      )}
                    </div>
                  </div>
                  <Input value={formData.mainImage} onChange={(e) => updateForm({ mainImage: e.target.value })} placeholder="图片 URL" />
                  <Input type="file" accept="image/*" onChange={(e) => handleUpload(e.target.files?.[0])} />
                  {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</div>}
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => { resetForm(); setIsCreating(false); }}>取消</Button>
                    <Button type="submit" disabled={pending}>
                      {pending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      {editingId ? "保存修改" : "创建案例"}
                    </Button>
                  </div>
                </aside>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4">
          {cases.length > 0 ? cases.map((caseItem: any) => (
            <Card key={caseItem.id}>
              <CardContent className="pt-6">
                <div className="flex gap-4 items-start">
                  <div className="w-36 aspect-video bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    {caseItem.mainImage && <img src={caseItem.mainImage} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{caseItem.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">{caseItem.category} {caseItem.location ? ` / ${caseItem.location}` : ""}</p>
                    {caseItem.description && <p className="text-sm mt-2 line-clamp-2">{caseItem.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(caseItem)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(caseItem.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : (
            <div className="text-gray-500 text-center py-12 bg-white border rounded-lg">暂无案例，点击“新增案例”创建第一个案例</div>
          )}
        </div>
      </div>
    </div>
  );
}
