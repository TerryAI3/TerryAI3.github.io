import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Loader2, Edit2, Trash2, Plus, ImageUp, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type ProductForm = {
  name: string;
  nameEn: string;
  slug: string;
  description: string;
  specifications: string;
  price: string;
  imageUrl: string;
  images: string;
  seriesId: number;
  categoryId: number | null;
  isFeatured: boolean;
};

const emptyForm: ProductForm = {
  name: "",
  nameEn: "",
  slug: "",
  description: "",
  specifications: "",
  price: "",
  imageUrl: "",
  images: "",
  seriesId: 1,
  categoryId: null,
  isFeatured: false,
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

export default function AdminProducts() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProductForm>(emptyForm);
  const [error, setError] = useState("");

  const { data: products = [], isLoading, refetch } = trpc.products.list.useQuery();
  const { data: series = [] } = trpc.series.list.useQuery();
  const { data: categories = [] } = trpc.categories.list.useQuery();
  const createMutation = trpc.products.create.useMutation();
  const updateMutation = trpc.products.update.useMutation();
  const deleteMutation = trpc.products.delete.useMutation();
  const uploadMutation = trpc.upload.image.useMutation();

  const pending = createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;

  const seriesOptions = useMemo(
    () => series.length ? series : [{ id: 1, name: "默认系列" }],
    [series]
  );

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

  const updateForm = (patch: Partial<ProductForm>) => {
    setFormData((current) => ({ ...current, ...patch }));
  };

  const resetForm = () => {
    setFormData({ ...emptyForm, seriesId: seriesOptions[0]?.id || 1 });
    setEditingId(null);
    setError("");
  };

  const handleUpload = async (file?: File | null) => {
    if (!file) return;
    setError("");
    const base64 = await fileToBase64(file);
    const result = await uploadMutation.mutateAsync({
      filename: file.name,
      base64,
      contentType: file.type || "image/jpeg",
    });
    updateForm({ imageUrl: result.url });
  };

  const handleSubmit = async () => {
    setError("");
    if (!formData.name.trim()) {
      setError("请填写产品名称");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      nameEn: formData.nameEn.trim() || undefined,
      slug: formData.slug.trim() || slugify(formData.name),
      description: formData.description.trim() || undefined,
      specifications: formData.specifications.trim() || undefined,
      price: formData.price.trim() || undefined,
      imageUrl: formData.imageUrl.trim() || undefined,
      images: formData.images.trim() || undefined,
      seriesId: formData.seriesId,
      categoryId: formData.categoryId,
      isFeatured: formData.isFeatured ? 1 : 0,
    };

    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, ...payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      setIsDialogOpen(false);
      resetForm();
      await refetch();
    } catch (err) {
      setError((err as Error).message || "保存失败");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("确定要删除此产品吗？")) return;
    await deleteMutation.mutateAsync(id);
    await refetch();
  };

  const handleEdit = (product: any) => {
    setEditingId(product.id);
    setFormData({
      name: product.name || "",
      nameEn: product.nameEn || "",
      slug: product.slug || "",
      description: product.description || "",
      specifications: product.specifications || "",
      price: product.price ? String(product.price) : "",
      imageUrl: product.imageUrl || "",
      images: product.images || "",
      seriesId: product.seriesId || seriesOptions[0]?.id || 1,
      categoryId: product.categoryId || null,
      isFeatured: Boolean(product.isFeatured),
    });
    setError("");
    setIsDialogOpen(true);
  };

  const handleNewProduct = () => {
    resetForm();
    setIsDialogOpen(true);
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
              <h1 className="text-3xl font-bold">产品管理</h1>
              <p className="text-sm text-muted-foreground mt-1">新增、编辑、上传图片并同步到前台产品中心</p>
            </div>
          </div>
          <Button onClick={handleNewProduct}>
            <Plus className="w-4 h-4 mr-2" />
            新增产品
          </Button>
        </div>
      </div>

      <div className="container py-8">
        {!products.length ? (
          <div className="text-center py-16 bg-white border rounded-lg">
            <p className="text-muted-foreground text-lg mb-4">暂无产品</p>
            <Button onClick={handleNewProduct}>
              <Plus className="w-4 h-4 mr-2" />
              新增产品
            </Button>
          </div>
        ) : (
          <div className="bg-white border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="text-left py-3 px-4">产品</th>
                  <th className="text-left py-3 px-4">系列</th>
                  <th className="text-left py-3 px-4">价格</th>
                  <th className="text-left py-3 px-4">推荐</th>
                  <th className="text-right py-3 px-4">操作</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product: any) => (
                  <tr key={product.id} className="border-t hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-12 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                          {product.imageUrl && <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-xs text-muted-foreground line-clamp-1">{product.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">{seriesOptions.find((s: any) => s.id === product.seriesId)?.name || "-"}</td>
                    <td className="py-4 px-4">{product.price ? `¥${product.price}` : "面议"}</td>
                    <td className="py-4 px-4">{product.isFeatured ? "是" : "否"}</td>
                    <td className="py-4 px-4">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleEdit(product)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(product.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "编辑产品" : "新增产品"}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">产品名称 *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => updateForm({ name: e.target.value, slug: formData.slug || slugify(e.target.value) })}
                    placeholder="输入产品名称"
                  />
                </div>
                <div>
                  <Label htmlFor="nameEn">英文名</Label>
                  <Input id="nameEn" value={formData.nameEn} onChange={(e) => updateForm({ nameEn: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>系列</Label>
                  <Select value={String(formData.seriesId)} onValueChange={(value) => updateForm({ seriesId: Number(value) })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择系列" />
                    </SelectTrigger>
                    <SelectContent>
                      {seriesOptions.map((item: any) => (
                        <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>分类</Label>
                  <Select value={formData.categoryId ? String(formData.categoryId) : "none"} onValueChange={(value) => updateForm({ categoryId: value === "none" ? null : Number(value) })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">不指定</SelectItem>
                      {categories.map((item: any) => (
                        <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="price">价格</Label>
                  <Input id="price" value={formData.price} onChange={(e) => updateForm({ price: e.target.value })} placeholder="留空为面议" />
                </div>
              </div>

              <div>
                <Label htmlFor="slug">URL Slug</Label>
                <Input id="slug" value={formData.slug} onChange={(e) => updateForm({ slug: e.target.value })} />
              </div>

              <div>
                <Label htmlFor="description">描述</Label>
                <Textarea id="description" value={formData.description} onChange={(e) => updateForm({ description: e.target.value })} rows={4} />
              </div>

              <div>
                <Label htmlFor="specifications">规格参数</Label>
                <Textarea id="specifications" value={formData.specifications} onChange={(e) => updateForm({ specifications: e.target.value })} rows={3} placeholder="尺寸、材质、颜色等" />
              </div>

              <div>
                <Label htmlFor="images">图库 URLs JSON</Label>
                <Textarea id="images" value={formData.images} onChange={(e) => updateForm({ images: e.target.value })} rows={3} placeholder='["/uploads/products/a.jpg", "/uploads/products/b.jpg"]' />
              </div>
            </div>

            <aside className="space-y-4">
              <div>
                <Label>主图</Label>
                <div className="mt-2 aspect-video rounded-lg border bg-gray-100 overflow-hidden flex items-center justify-center">
                  {formData.imageUrl ? (
                    <img src={formData.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImageUp className="w-10 h-10 text-gray-400" />
                  )}
                </div>
              </div>
              <Input value={formData.imageUrl} onChange={(e) => updateForm({ imageUrl: e.target.value })} placeholder="图片 URL" />
              <Input type="file" accept="image/*" onChange={(e) => handleUpload(e.target.files?.[0])} />
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label htmlFor="featured">首页推荐</Label>
                  <p className="text-xs text-muted-foreground">推荐产品会优先展示</p>
                </div>
                <Switch id="featured" checked={formData.isFeatured} onCheckedChange={(checked) => updateForm({ isFeatured: checked })} />
              </div>
              {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</div>}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
                <Button onClick={handleSubmit} disabled={pending}>
                  {pending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingId ? "保存修改" : "创建产品"}
                </Button>
              </div>
            </aside>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
