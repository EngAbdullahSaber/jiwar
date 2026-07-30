import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TopHeader } from "../../components/TopHeader";
import { Link, useLocation } from "wouter";
import {
  Workflow,
  ArrowLeft,
  Sparkles,
  Type,
  FileText,
  PlusCircle,
  Trash2,
  ChevronUp,
  ChevronDown,
  Star,
  AlertCircle,
  Info,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PaginatedSelect } from "../../components/shared/PaginatedSelect";
import { FormActions } from "../../components/shared/FormActions";
import { FormField } from "../../components/shared/FormField";
import { Shell } from "../../components/shared/Shell";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { scrollToFirstError, cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const FormSection = ({
  icon: Icon,
  title,
  description,
  children,
  delay = 0,
}: any) => (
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
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {description}
          </p>
        </div>
      </div>
    </div>
    <div className="p-6">{children}</div>
  </motion.div>
);

interface ApproverRow {
  id: string;
  userId: string;
  isCommissionStep: boolean;
}

export default function CreateApprovalWorkflow() {
  const [, setLocation] = useLocation();
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [contractTemplateId, setContractTemplateId] = useState("");
  const [approvers, setApprovers] = useState<ApproverRow[]>([
    { id: Date.now().toString(), userId: "", isCommissionStep: false },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [approverErrors, setApproverErrors] = useState<Record<string, boolean>>({});

  const addApprover = () => {
    setApprovers((prev) => [
      ...prev,
      { id: `${Date.now()}-${prev.length}`, userId: "", isCommissionStep: false },
    ]);
  };

  const removeApprover = (id: string) => {
    setApprovers((prev) => prev.filter((a) => a.id !== id));
  };

  const moveApprover = (id: string, direction: "up" | "down") => {
    setApprovers((prev) => {
      const index = prev.findIndex((a) => a.id === id);
      if (index === -1) return prev;
      const swapWith = direction === "up" ? index - 1 : index + 1;
      if (swapWith < 0 || swapWith >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[swapWith]] = [next[swapWith], next[index]];
      return next;
    });
  };

  const setApproverUser = (id: string, value: string) => {
    setApprovers((prev) =>
      prev.map((a) => (a.id === id ? { ...a, userId: value } : a)),
    );
    if (approverErrors[id] && value) {
      setApproverErrors((prev) => {
        const { [id]: _removed, ...rest } = prev;
        return rest;
      });
    }
  };

  const toggleCommissionStep = (id: string) => {
    setApprovers((prev) =>
      prev.map((a) => ({ ...a, isCommissionStep: a.id === id ? !a.isCommissionStep : false })),
    );
  };

  const duplicateUserIds = new Set(
    approvers
      .map((a) => a.userId)
      .filter((userId, _index, arr) => userId && arr.indexOf(userId) !== arr.lastIndexOf(userId)),
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: { arabic: nameAr, english: nameEn },
        contractTemplateId: Number(contractTemplateId),
        steps: approvers.map((a) => ({
          userId: Number(a.userId),
          isCommissionStep: a.isCommissionStep,
        })),
      };
      const response = await api.post("/approval-workflow-template", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approval-workflow-templates"] });
      toast.success(t("approvalWorkflows.success.create"));
      setLocation("/approval-workflows");
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      toast.error(
        typeof msg === "object"
          ? msg?.[i18n.language === "ar" ? "arabic" : "english"]
          : msg || t("approvalWorkflows.errors.create"),
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!nameEn) newErrors.nameEn = t("common.fieldRequired");
    if (!nameAr) newErrors.nameAr = t("common.fieldRequired");
    if (!contractTemplateId) newErrors.contractTemplateId = t("common.fieldRequired");

    const newApproverErrors: Record<string, boolean> = {};
    approvers.forEach((a) => {
      if (!a.userId) newApproverErrors[a.id] = true;
    });

    if (approvers.length === 0) {
      newErrors.approvers = t("approvalWorkflows.atLeastOneApprover");
    }
    if (duplicateUserIds.size > 0) {
      newErrors.approvers = t("approvalWorkflows.duplicateApproverError");
    }

    setErrors(newErrors);
    setApproverErrors(newApproverErrors);

    if (Object.keys(newErrors).length > 0 || Object.keys(newApproverErrors).length > 0) {
      scrollToFirstError();
      return;
    }

    createMutation.mutate();
  };

  return (
    <Shell>
      <TopHeader />

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-32">
          {/* Header */}
          <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <Link
                href="/approval-workflows"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-500" />
              </Link>
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                <div className="relative w-12 h-12 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                  <Workflow className="w-6 h-6 text-[#B39371]" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-[#B39371]" />
                  <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">
                    {t("approvalWorkflows.create")}
                  </p>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {t("approvalWorkflows.newWorkflow")}
                </h1>
              </div>
            </div>
          </div>

          {/* Eligibility hint */}
          <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-700/40 rounded-md p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {t("approvalWorkflows.eligibilityHint")}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <FormSection
              icon={Type}
              title={t("approvalWorkflows.sections.naming")}
              description={t("approvalWorkflows.sections.namingDesc")}
              delay={0.05}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  label={t("approvalWorkflows.labels.nameEn")}
                  required
                  error={errors.nameEn}
                >
                  <Input
                    placeholder={t("approvalWorkflows.placeholders.nameEn")}
                    value={nameEn}
                    onChange={(e) => {
                      setNameEn(e.target.value);
                      if (errors.nameEn)
                        setErrors((p) => {
                          const { nameEn: _n, ...r } = p;
                          return r;
                        });
                    }}
                    className="h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md"
                  />
                </FormField>
                <FormField
                  label={t("approvalWorkflows.labels.nameAr")}
                  required
                  error={errors.nameAr}
                >
                  <Input
                    dir="rtl"
                    placeholder={t("approvalWorkflows.placeholders.nameAr")}
                    value={nameAr}
                    onChange={(e) => {
                      setNameAr(e.target.value);
                      if (errors.nameAr)
                        setErrors((p) => {
                          const { nameAr: _n, ...r } = p;
                          return r;
                        });
                    }}
                    className="h-12 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-md text-right"
                  />
                </FormField>
              </div>
            </FormSection>

            {/* Contract Template */}
            <FormSection
              icon={FileText}
              title={t("approvalWorkflows.sections.contractType")}
              description={t("approvalWorkflows.sections.contractTypeDesc")}
              delay={0.1}
            >
              <FormField
                label={t("approvalWorkflows.labels.contractType")}
                required
                error={errors.contractTemplateId}
              >
                <PaginatedSelect
                  apiEndpoint="/contract-template"
                  queryKey="contract-templates-paginated"
                  value={contractTemplateId}
                  onChange={(val) => {
                    setContractTemplateId(val);
                    if (errors.contractTemplateId)
                      setErrors((p) => {
                        const { contractTemplateId: _c, ...r } = p;
                        return r;
                      });
                  }}
                  placeholder={t("contracts.placeholders.selectTemplate")}
                  searchPlaceholder={t("contractTemplates.placeholders.search")}
                  mapResponseToOptions={(pageData) =>
                    (pageData.data || []).map((tpl: any) => ({
                      value: tpl.id,
                      label:
                        i18n.language === "ar"
                          ? tpl.name?.arabic || tpl.name?.english
                          : tpl.name?.english || tpl.name?.arabic,
                    }))
                  }
                />
              </FormField>
            </FormSection>

            {/* Approvers */}
            <FormSection
              icon={Workflow}
              title={t("approvalWorkflows.sections.approvers")}
              description={t("approvalWorkflows.sections.approversDesc")}
              delay={0.15}
            >
              <div className="space-y-6">
                <div className="flex items-center justify-end">
                  <motion.button
                    type="button"
                    onClick={addApprover}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-lg shadow-[#4A1B1B]/20 hover:shadow-xl transition-all"
                  >
                    <PlusCircle className="w-4 h-4" />
                    {t("approvalWorkflows.addApprover")}
                  </motion.button>
                </div>

                <div className="space-y-3 relative">
                  <div className="absolute left-7 rtl:left-auto rtl:right-7 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />

                  <AnimatePresence mode="popLayout">
                    {approvers.map((approver, index) => (
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        key={approver.id}
                        className="relative flex items-start gap-4"
                      >
                        {/* Step number */}
                        <div className="relative z-10 flex-shrink-0 w-14 h-14 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center text-white font-semibold">
                          <span>{index + 1}</span>
                        </div>

                        {/* Content */}
                        <div
                          className={cn(
                            "flex-1 bg-gray-50 dark:bg-gray-800 rounded-md p-5 border transition-all",
                            duplicateUserIds.has(approver.userId)
                              ? "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10"
                              : "border-gray-200 dark:border-gray-700 hover:border-[#B39371]/30",
                          )}
                        >
                          <div className="flex flex-col md:flex-row md:items-start gap-4">
                            <div className="flex-1 space-y-1">
                              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                {t("approvalWorkflows.labels.approver")}{" "}
                                <span className="text-red-500">*</span>
                              </label>
                              <PaginatedSelect
                                apiEndpoint="/user"
                                queryKey="approval-workflow-users"
                                value={approver.userId}
                                onChange={(val) => setApproverUser(approver.id, val)}
                                placeholder={t("approvalWorkflows.placeholders.selectApprover")}
                                searchPlaceholder={t("approvalWorkflows.placeholders.searchUsers")}
                                mapResponseToOptions={(pageData) =>
                                  (pageData.data || []).map((u: any) => ({
                                    value: u.id,
                                    label: u.fullName
                                      ? `${u.fullName} (${u.email})`
                                      : u.email,
                                  }))
                                }
                              />
                              {approverErrors[approver.id] && (
                                <p className="flex items-center gap-1 text-xs text-red-500">
                                  <AlertCircle className="w-3 h-3 shrink-0" />
                                  {t("common.fieldRequired")}
                                </p>
                              )}
                              {duplicateUserIds.has(approver.userId) && (
                                <p className="flex items-center gap-1 text-xs text-red-500">
                                  <AlertCircle className="w-3 h-3 shrink-0" />
                                  {t("approvalWorkflows.duplicateApproverError")}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-4 md:pt-6">
                              <label className="flex items-center gap-2 cursor-pointer select-none">
                                <Checkbox
                                  checked={approver.isCommissionStep}
                                  onCheckedChange={() => toggleCommissionStep(approver.id)}
                                  className="data-[state=checked]:bg-[#B39371] data-[state=checked]:border-[#B39371]"
                                />
                                <span className="flex items-center gap-1 text-xs font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                  <Star className="w-3.5 h-3.5 text-[#B39371]" />
                                  {t("approvalWorkflows.commissionStep")}
                                </span>
                              </label>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveApprover(approver.id, "up")}
                                  disabled={index === 0}
                                  title={t("approvalWorkflows.moveUp")}
                                  className="p-1.5 rounded-md text-gray-400 hover:text-[#4A1B1B] hover:bg-[#F5F1ED] dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveApprover(approver.id, "down")}
                                  disabled={index === approvers.length - 1}
                                  title={t("approvalWorkflows.moveDown")}
                                  className="p-1.5 rounded-md text-gray-400 hover:text-[#4A1B1B] hover:bg-[#F5F1ED] dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeApprover(approver.id)}
                                  disabled={approvers.length === 1}
                                  title={t("approvalWorkflows.removeApprover")}
                                  className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {errors.approvers && (
                  <p className="flex items-center gap-2 text-sm text-red-500">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errors.approvers}
                  </p>
                )}

                <div className="bg-gray-50 dark:bg-gray-800 rounded-md p-4 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-md bg-[#B39371]/10 flex items-center justify-center flex-shrink-0">
                      <Star className="w-4 h-4 text-[#B39371]" />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t("approvalWorkflows.commissionStepHint")}
                    </p>
                  </div>
                </div>
              </div>
            </FormSection>

            <FormActions
              onCancel={() => setLocation("/approval-workflows")}
              isSubmitting={createMutation.isPending}
              submitText={t("approvalWorkflows.save")}
              submittingText={t("common.saving")}
              align="between"
            />
          </form>
        </div>
      </div>
    </Shell>
  );
}
