import { useState } from "react";
import { TopHeader } from "../../components/TopHeader";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Truck, Sparkles, User, Mail, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormActions } from "../../components/shared/FormActions";
import { FormField } from "../../components/shared/FormField";
import { Shell } from "../../components/shared/Shell";
import { FileUpload } from "../../components/shared/FileUpload";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { scrollToFirstError } from "@/lib/utils";

const FormSection = ({ icon: Icon, title, description, children, delay = 0 }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800"
  >
    <div className="p-6 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-gray-50/50 to-white dark:from-gray-800/50 dark:to-gray-900">
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-20" />
          <div className="relative w-12 h-12 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
            <Icon className="w-6 h-6 text-[#B39371]" />
          </div>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>
        </div>
      </div>
    </div>
    <div className="p-6">{children}</div>
  </motion.div>
);

export default function CreateSupplier() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: "",
    phoneNumber: "",
    optionalPhoneNumber: "",
    email: "",
  });
  const [documents, setDocuments] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[+\d][\d\s\-()]{6,19}$/;

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await api.post("/supplier", {
        name: data.name,
        phoneNumber: data.phoneNumber,
        optionalPhoneNumber: data.optionalPhoneNumber || undefined,
        email: data.email,
        documents,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success(t("suppliers.createSuccess"), {
        icon: "🎉",
        style: { borderRadius: "1rem", background: "#10b981", color: "#fff" },
      });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setLocation("/suppliers");
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : (msg?.english || t("suppliers.createError")), {
        icon: "❌",
        style: { borderRadius: "1rem", background: "#ef4444", color: "#fff" },
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = t("common.fieldRequired");
    if (!formData.email) {
      newErrors.email = t("common.fieldRequired");
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = t("common.invalidEmail");
    }
    if (!formData.phoneNumber) {
      newErrors.phoneNumber = t("common.fieldRequired");
    } else if (!phoneRegex.test(formData.phoneNumber)) {
      newErrors.phoneNumber = t("common.invalidPhone");
    }
    if (formData.optionalPhoneNumber && !phoneRegex.test(formData.optionalPhoneNumber)) {
      newErrors.optionalPhoneNumber = t("common.invalidPhone");
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) { scrollToFirstError(); return; }
    createMutation.mutate(formData);
  };

  const clearError = (key: string) =>
    setErrors((p) => { const { [key]: _, ...r } = p; return r; });

  return (
    <Shell>
      <TopHeader />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-32">
          {/* Page Header */}
          <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <Link href="/suppliers" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-500 rtl:rotate-180" />
              </Link>
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                <div className="relative w-12 h-12 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                  <Truck className="w-6 h-6 text-[#B39371]" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-[#B39371]" />
                  <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">{t("suppliers.add")}</p>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t("suppliers.new")}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("suppliers.description")}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <FormSection icon={Truck} title={t("suppliers.details")} description={t("suppliers.detailsDesc")} delay={0.1}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name */}
                <FormField label={t("suppliers.name")} required error={errors.name}>
                  <div className="relative">
                    <User className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder={t("suppliers.namePlaceholder")}
                      value={formData.name}
                      onChange={(e) => { setFormData((p) => ({ ...p, name: e.target.value })); clearError("name"); }}
                      className="pl-10 rtl:pl-4 rtl:pr-10 h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md"
                    />
                  </div>
                </FormField>

                {/* Email */}
                <FormField label={t("suppliers.email")} required error={errors.email}>
                  <div className="relative">
                    <Mail className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      type="email"
                      placeholder={t("suppliers.emailPlaceholder")}
                      value={formData.email}
                      onChange={(e) => { setFormData((p) => ({ ...p, email: e.target.value })); clearError("email"); }}
                      className="pl-10 rtl:pl-4 rtl:pr-10 h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md"
                    />
                  </div>
                </FormField>

                {/* Phone */}
                <FormField label={t("suppliers.phone")} required error={errors.phoneNumber}>
                  <div className="relative">
                    <Phone className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder={t("suppliers.phonePlaceholder")}
                      value={formData.phoneNumber}
                      onChange={(e) => { setFormData((p) => ({ ...p, phoneNumber: e.target.value })); clearError("phoneNumber"); }}
                      className="pl-10 rtl:pl-4 rtl:pr-10 h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md"
                    />
                  </div>
                </FormField>

                {/* Optional Phone */}
                <FormField label={t("suppliers.optionalPhone")} error={errors.optionalPhoneNumber}>
                  <div className="relative">
                    <Phone className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder={t("suppliers.phonePlaceholder")}
                      value={formData.optionalPhoneNumber}
                      onChange={(e) => { setFormData((p) => ({ ...p, optionalPhoneNumber: e.target.value })); clearError("optionalPhoneNumber"); }}
                      className="pl-10 rtl:pl-4 rtl:pr-10 h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md"
                    />
                  </div>
                </FormField>

                {/* Documents */}
                <div className="md:col-span-2">
                  <FormField label={t("suppliers.documents")}>
                    <FileUpload
                      multiple
                      label={t("materials.uploadSupplierDocs")}
                      accept=".pdf"
                      maxSizeMB={5}
                      onUploadSuccess={(url) => setDocuments((prev) => [...prev, url])}
                      onUploadMultipleSuccess={(urls) => setDocuments((prev) => [...prev, ...urls])}
                    />
                  </FormField>
                </div>
              </div>
            </FormSection>

            <FormActions
              onCancel={() => setLocation("/suppliers")}
              isSubmitting={createMutation.isPending}
              submitText={t("common.save")}
              submittingText={t("common.processing")}
              align="between"
            />
          </form>
        </div>
      </div>
    </Shell>
  );
}
