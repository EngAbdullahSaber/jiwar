import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { TopHeader } from "../../components/TopHeader";
import { DataTable } from "../../components/shared/DataTable";
import type { Column } from "../../components/shared/DataTable";
import { FilterBar } from "../../components/shared/FilterBar";
import type { FilterField } from "../../components/shared/FilterBar";
import { DeleteDialog } from "../../components/shared/DeleteDialog";
import { Link } from "wouter";
import { Shell } from "../../components/shared/Shell";
import { Can } from "../../components/shared/Can";
import { StatCard } from "../../components/shared/StatCard";
import {
  Workflow,
  Plus,
  Pencil,
  Sparkles,
  ListChecks,
  Trash2,
  CheckCircle2,
  XCircle,
  Star,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

interface ApprovalWorkflowStep {
  id: number;
  order: number;
  userId: number;
  isCommissionStep: boolean;
  user: { id: number; email: string; fullName: string };
}

interface ApprovalWorkflowTemplate {
  id: number;
  name: { arabic: string; english: string };
  contractTemplateId: number;
  isActive: boolean;
  contractTemplate: { id: number; name: { arabic: string; english: string } };
  steps: ApprovalWorkflowStep[];
  createdAt: string;
  updatedAt: string | null;
}

interface ApprovalWorkflowTemplatesResponse {
  code: number;
  message: { arabic: string; english: string };
  data: ApprovalWorkflowTemplate[];
  totalItems: number;
  totalPages: number;
}

export default function ApprovalWorkflows() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ search: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTarget, setDeleteTarget] =
    useState<ApprovalWorkflowTemplate | null>(null);
  const pageSize = 10;

  const { data: response, isLoading } =
    useQuery<ApprovalWorkflowTemplatesResponse>({
      queryKey: ["approval-workflow-templates", currentPage, pageSize, filters.search],
      queryFn: async () => {
        const res = await api.get("/approval-workflow-template", {
          params: {
            page: currentPage,
            pageSize,
            search: filters.search || undefined,
          },
        });
        return res.data;
      },
    });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/approval-workflow-template/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approval-workflow-templates"] });
      toast.success(t("approvalWorkflows.success.delete"));
      setDeleteTarget(null);
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message?.[
          i18n.language === "ar" ? "arabic" : "english"
        ] ||
          error.response?.data?.message ||
          t("approvalWorkflows.errors.delete"),
      );
    },
  });

  const filterFields: FilterField[] = [
    {
      type: "search",
      label: t("approvalWorkflows.title"),
      placeholder: t("approvalWorkflows.placeholders.search"),
      key: "search",
    },
  ];

  const columns: Column<ApprovalWorkflowTemplate>[] = [
    {
      header: t("common.id"),
      accessorKey: "id",
      className: "text-sm font-medium text-[#B39371] w-16",
    },
    {
      header: t("approvalWorkflows.labels.name"),
      cell: (wf) => (
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {i18n.language === "ar" ? wf.name?.arabic : wf.name?.english}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {i18n.language === "ar" ? wf.name?.english : wf.name?.arabic}
          </p>
        </div>
      ),
    },
    {
      header: t("approvalWorkflows.labels.contractType"),
      cell: (wf) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#F5F1ED] text-[#4A1B1B] dark:bg-gray-800 dark:text-[#B39371]">
          {i18n.language === "ar"
            ? wf.contractTemplate?.name?.arabic
            : wf.contractTemplate?.name?.english}
        </span>
      ),
    },
    {
      header: t("approvalWorkflows.labels.steps"),
      cell: (wf) => (
        <div className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
          <ListChecks className="w-3.5 h-3.5 text-gray-400" />
          {wf.steps?.length ?? 0}
          {wf.steps?.some((s) => s.isCommissionStep) && (
            <span title={t("approvalWorkflows.commissionStep")}>
              <Star className="w-3 h-3 text-[#B39371]" />
            </span>
          )}
        </div>
      ),
    },
    {
      header: t("approvalWorkflows.labels.status"),
      cell: (wf) =>
        wf.isActive ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium text-green-600 bg-green-50 dark:bg-green-900/20">
            <CheckCircle2 className="w-3 h-3" />
            {t("approvalWorkflows.active")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium text-gray-500 bg-gray-100 dark:bg-gray-800">
            <XCircle className="w-3 h-3" />
            {t("approvalWorkflows.inactive")}
          </span>
        ),
    },
    {
      header: t("common.actions"),
      headerClassName: "text-center",
      cell: (wf) => (
        <div className="flex items-center justify-center gap-2">
          <Can I="UPDATE" a="approval-workflow-template">
            <Link href={`/approval-workflows/${wf.id}/edit`}>
              <button
                className="p-2 hover:bg-[#F5F1ED] dark:hover:bg-gray-800 rounded-md text-gray-400 hover:text-[#4A1B1B] dark:hover:text-[#B39371] transition-colors"
                title={t("common.edit")}
              >
                <Pencil className="w-4 h-4" />
              </button>
            </Link>
          </Can>
          <Can I="DELETE" a="approval-workflow-template">
            <button
              onClick={() => setDeleteTarget(wf)}
              className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md text-gray-400 hover:text-red-500 transition-colors"
              title={t("common.delete")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </Can>
        </div>
      ),
    },
  ];

  const templates = response?.data || [];

  return (
    <Shell>
      <TopHeader />

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header */}
          <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                  <div className="relative w-14 h-14 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                    <Workflow className="w-7 h-7 text-[#B39371]" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-[#B39371]" />
                    <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">
                      {t("approvalWorkflows.management")}
                    </p>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {t("approvalWorkflows.title")}
                  </h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {t("approvalWorkflows.description")}
                  </p>
                </div>
              </div>

              <Can I="CREATE" a="approval-workflow-template">
                <Link href="/approval-workflows/new">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-lg shadow-[#4A1B1B]/20 hover:shadow-xl transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    {t("approvalWorkflows.add")}
                  </motion.button>
                </Link>
              </Can>
            </div>
          </div>

          {/* Constraint notice */}
          <div className="bg-[#F5F1ED]/50 dark:bg-[#4A1B1B]/10 border border-[#E8DDD3] dark:border-[#4A1B1B]/30 rounded-md p-4 text-sm text-[#4A1B1B] dark:text-[#B39371]">
            {t("approvalWorkflows.eligibilityHint")}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              icon={Workflow}
              label={t("approvalWorkflows.stats.total")}
              value={(response?.totalItems || 0).toLocaleString()}
              subValue={t("approvalWorkflows.stats.totalDesc")}
              color="from-[#4A1B1B] to-[#6B2727]"
            />
          </div>

          <FilterBar
            fields={filterFields}
            values={filters}
            onChange={(key, value) => {
              setFilters((prev) => ({ ...prev, [key]: value }));
              setCurrentPage(1);
            }}
          />

          <DataTable
            columns={columns}
            data={templates}
            isLoading={isLoading}
            loadingMessage={t("common.loading")}
            currentPage={currentPage}
            totalPages={response?.totalPages}
            totalItems={response?.totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />

          {!isLoading && templates.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-12 text-center"
            >
              <div className="w-20 h-20 rounded-md bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-6">
                <Workflow className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {t("approvalWorkflows.empty.title")}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
                {filters.search
                  ? t("approvalWorkflows.empty.description")
                  : t("approvalWorkflows.empty.createFirst")}
              </p>
              {!filters.search && (
                <Link href="/approval-workflows/new">
                  <button className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-lg shadow-[#4A1B1B]/20 hover:shadow-xl transition-all">
                    <Plus className="w-5 h-5" />
                    {t("approvalWorkflows.add")}
                  </button>
                </Link>
              )}
            </motion.div>
          )}
        </div>
      </div>

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isDeleting={deleteMutation.isPending}
        title={t("approvalWorkflows.deleteTitle")}
        description={t("approvalWorkflows.deleteDescription", {
          name: deleteTarget
            ? i18n.language === "ar"
              ? deleteTarget.name?.arabic
              : deleteTarget.name?.english
            : "",
        })}
      />
    </Shell>
  );
}
