import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { TopHeader } from "../../components/TopHeader";
import { StatCard } from "../../components/shared/StatCard";
import { DataTable } from "../../components/shared/DataTable";
import type { Column } from "../../components/shared/DataTable";
import { FilterBar } from "../../components/shared/FilterBar";
import type { FilterField } from "../../components/shared/FilterBar";
import { DeleteDialog } from "../../components/shared/DeleteDialog";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import {
  ApprovalChainStatus,
  type ContractApprovalStep,
} from "../../components/shared/ApprovalChainStatus";
import { toast } from "react-hot-toast";

import { Link } from "wouter";
import { Shell } from "../../components/shared/Shell";
import { Can } from "../../components/shared/Can";
import { useAppSelector } from "@/hooks/useRedux";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FileText,
  Plus,
  Sparkles,
  Calendar,
  User,
  Briefcase,
  Trash2,
  CheckCircle2,
  Clock,
  Percent,
  Wallet,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

interface Contract {
  id: number;
  type: string;
  contractDate: string;
  totalContractValue: number;
  commissionBase: string | null;
  commissionValue: number | null;
  fullyApprovedAt: string | null;
  client: { id: number; fullName: string } | null;
  salesMan: { id: number; fullName: string } | null;
  approvalSteps: ContractApprovalStep[];
}

interface ContractsResponse {
  code: number;
  message: { arabic: string; english: string };
  data: Contract[];
  totalItems: number;
  totalPages: number;
}

function getMyStep(
  contract: Contract,
  userId: number | undefined,
): ContractApprovalStep | null {
  const pending = [...contract.approvalSteps]
    .filter((s) => s.status === "PENDING")
    .sort((a, b) => a.order - b.order);
  const current = pending[0];
  if (!current) return null;
  return current.assignedToId === userId ? current : null;
}

// `/contract-approval/pending-mine` doesn't take a search param server-side —
// fetch a generously large page once and filter/paginate client-side, same
// fallback approach the plan calls for when an endpoint doesn't support search.
const FETCH_PAGE_SIZE = 200;

export default function ApproveContracts() {
  const { t, i18n } = useTranslation();
  const { user } = useAppSelector((state) => state.auth);
  const [filters, setFilters] = useState({ search: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [commissionDialogOpen, setCommissionDialogOpen] = useState(false);
  const [selectedContractId, setSelectedContractId] = useState<number | null>(
    null,
  );
  const [selectedContract, setSelectedContract] = useState<Contract | null>(
    null,
  );
  const [commissionForm, setCommissionForm] = useState({
    commissionBase: "PERCENTAGE",
    commissionValue: "",
  });

  const { data: response, isLoading } = useQuery<ContractsResponse>({
    queryKey: ["contracts-approve-pending-mine"],
    queryFn: async () => {
      const res = await api.get("/contract-approval/pending-mine", {
        params: { page: 1, pageSize: FETCH_PAGE_SIZE },
      });
      return res.data;
    },
  });

  const allContracts = response?.data || [];

  const filteredContracts = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    if (!search) return allContracts;
    return allContracts.filter((c) => {
      return (
        c.id.toString().includes(search) ||
        c.client?.fullName?.toLowerCase().includes(search) ||
        c.salesMan?.fullName?.toLowerCase().includes(search)
      );
    });
  }, [allContracts, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filteredContracts.length / pageSize));
  const pagedContracts = filteredContracts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const { mutate: deleteContract, isPending: isDeleting } = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/contract/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts-approve-pending-mine"] });
      toast.success(t("contracts.deleteSuccess"));
      setDeleteDialogOpen(false);
      setSelectedContractId(null);
    },
    onError: () => {
      toast.error(t("contracts.deleteError"));
    },
  });

  const { mutate: approveStep, isPending: isApproving } = useMutation({
    mutationFn: async ({
      contractId,
      stepId,
      commission,
    }: {
      contractId: number;
      stepId: number;
      commission?: { commissionBase: string; commissionValue: number };
    }) => {
      await api.patch(
        `/contract-approval/${contractId}/steps/${stepId}/approve`,
        commission ?? {},
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts-approve-pending-mine"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["contracts-fully-approved"] });
      toast.success(t("contracts.approveSuccess"));
      setApproveDialogOpen(false);
      setCommissionDialogOpen(false);
      setSelectedContractId(null);
      setSelectedContract(null);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message;
      const text =
        typeof msg === "object"
          ? msg?.[i18n.language === "ar" ? "arabic" : "english"]
          : msg;
      toast.error(text || t("contracts.approveError"));
    },
  });

  const filterFields: FilterField[] = [
    {
      type: "search",
      label: t("contracts.title"),
      placeholder: t("contracts.placeholders.search"),
      key: "search",
    },
  ];

  const columns: Column<Contract>[] = [
    {
      header: t("common.id"),
      accessorKey: "id",
      className: "text-sm font-medium text-[#B39371] w-16",
    },
    {
      header: t("contracts.labels.client"),
      cell: (c) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-[#F5F1ED] dark:bg-gray-800 flex items-center justify-center">
            <User className="w-4 h-4 text-[#4A1B1B] dark:text-[#B39371]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {c.client?.fullName || t("common.noData")}
            </p>
            {c.salesMan?.fullName && (
              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {c.salesMan.fullName}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      header: t("contracts.labels.contractDate"),
      cell: (c) => (
        <div className="flex items-center gap-1 text-sm text-gray-900 dark:text-white">
          <Calendar className="w-3.5 h-3.5 text-gray-400" />
          {c.contractDate
            ? format(new Date(c.contractDate), "dd/MM/yyyy")
            : t("common.noData")}
        </div>
      ),
    },
    {
      header: t("contracts.labels.totalContractValue"),
      cell: (c) => (
        <span className="text-sm font-bold text-[#4A1B1B] dark:text-[#B39371]">
          {(c.totalContractValue ?? 0).toLocaleString()} {t("common.sar")}
        </span>
      ),
    },
    {
      header: t("contracts.labels.type"),
      cell: (c) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#F5F1ED] text-[#4A1B1B] dark:bg-gray-800 dark:text-[#B39371]">
          {t(`contracts.types.${c.type}`)}
        </span>
      ),
    },
    {
      header: t("contracts.steps.title"),
      cell: (c) => (
        <ApprovalChainStatus
          variant="badge"
          approvalSteps={c.approvalSteps}
          fullyApprovedAt={c.fullyApprovedAt}
        />
      ),
    },
    {
      header: t("common.actions"),
      headerClassName: "text-center",
      cell: (c) => {
        const myStep = getMyStep(c, user?.id);
        return (
          <div className="flex items-center justify-center gap-2">
            <Can I="UPDATE" a="contract-approval">
              {myStep && (
                <button
                  onClick={() => {
                    setSelectedContract(c);
                    setSelectedContractId(c.id);
                    if (myStep.isCommissionStep) {
                      setCommissionForm({
                        commissionBase: "PERCENTAGE",
                        commissionValue: "",
                      });
                      setCommissionDialogOpen(true);
                    } else {
                      setApproveDialogOpen(true);
                    }
                  }}
                  className="p-2 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-md text-gray-400 hover:text-green-600 transition-colors"
                  title={t("contracts.approve")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </Can>

            <Can I="DELETE" a="contract">
              <button
                onClick={() => {
                  setSelectedContractId(c.id);
                  setDeleteDialogOpen(true);
                }}
                className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md text-gray-400 hover:text-red-600 transition-colors"
                title={t("common.delete")}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Can>
          </div>
        );
      },
    },
  ];

  const myPendingStep =
    selectedContract && getMyStep(selectedContract, user?.id);

  return (
    <Shell>
      <TopHeader />

      <DeleteDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() =>
          selectedContractId && deleteContract(selectedContractId)
        }
        isDeleting={isDeleting}
      />

      <ConfirmDialog
        isOpen={approveDialogOpen}
        onClose={() => setApproveDialogOpen(false)}
        onConfirm={() =>
          selectedContractId &&
          myPendingStep &&
          approveStep({ contractId: selectedContractId, stepId: myPendingStep.id })
        }
        title={t("contracts.approveConfirmTitle")}
        description={t("contracts.approveConfirmDescription")}
        confirmText={t("contracts.approve")}
        isProcessing={isApproving}
        processingText={t("contracts.approving")}
        variant="success"
        icon={CheckCircle2}
      />

      {/* Commission Dialog — shown when the current step is the flagged commission step */}
      <Dialog
        open={commissionDialogOpen}
        onOpenChange={(open) => !open && setCommissionDialogOpen(false)}
      >
        <DialogContent className="sm:max-w-[440px] rounded-md border border-[#B39371]/30 dark:border-[#B39371]/20 bg-white dark:bg-gray-900 p-0 overflow-hidden">
          <div className="p-6 border-b border-[#B39371]/20 dark:border-[#B39371]/10 bg-[#F5F1ED]/30 dark:bg-[#4A1B1B]/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-[#F5F1ED] dark:bg-[#4A1B1B]/30 flex items-center justify-center text-[#B39371]">
                <Wallet className="w-5 h-5" />
              </div>
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  {t("contracts.commission.title")}
                </DialogTitle>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                  {t("contracts.commission.description")}
                </p>
              </DialogHeader>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                {t("contracts.commission.base")}
              </Label>
              <div className="relative group">
                <Percent className="absolute left-4 rtl:left-auto rtl:right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <select
                  className="w-full h-11 pl-11 rtl:pl-4 rtl:pr-11 rounded-md bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-200 outline-none focus:ring-2 focus:ring-[#B39371]/20 transition-all appearance-none cursor-pointer"
                  value={commissionForm.commissionBase}
                  onChange={(e) =>
                    setCommissionForm((prev) => ({
                      ...prev,
                      commissionBase: e.target.value,
                    }))
                  }
                >
                  <option value="PERCENTAGE">
                    {t("contracts.commission.percentage")}
                  </option>
                  <option value="FIXED">
                    {t("contracts.commission.fixed")}
                  </option>
                </select>
                <ChevronRight className="absolute right-4 rtl:right-auto rtl:left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 rotate-90 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                {t("contracts.commission.value")}
              </Label>
              <div className="relative group">
                <div className="absolute left-4 rtl:left-auto rtl:right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-bold pointer-events-none">
                  {commissionForm.commissionBase === "PERCENTAGE"
                    ? "%"
                    : t("common.sar")}
                </div>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={
                    commissionForm.commissionBase === "PERCENTAGE"
                      ? "2.5"
                      : "5000"
                  }
                  className="h-11 pl-11 rtl:pl-4 rtl:pr-11 rounded-md bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 transition-all font-medium"
                  value={commissionForm.commissionValue}
                  onChange={(e) =>
                    setCommissionForm((prev) => ({
                      ...prev,
                      commissionValue: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <p className="text-xs text-gray-400 dark:text-gray-500">
              {t("contracts.commission.optionalHint")}
            </p>
          </div>

          <DialogFooter className="p-4 border-t border-[#B39371]/20 dark:border-[#B39371]/10 bg-[#F5F1ED]/30 dark:bg-[#4A1B1B]/10 gap-3 flex-col sm:flex-row">
            <Button
              variant="ghost"
              onClick={() => setCommissionDialogOpen(false)}
              disabled={isApproving}
              className="rounded-md font-semibold"
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                selectedContractId &&
                myPendingStep &&
                approveStep({
                  contractId: selectedContractId,
                  stepId: myPendingStep.id,
                })
              }
              disabled={isApproving}
              className="rounded-md font-semibold"
            >
              {t("contracts.commission.skip")}
            </Button>
            <Button
              onClick={() => {
                const value = parseFloat(commissionForm.commissionValue);
                if (
                  !commissionForm.commissionValue ||
                  isNaN(value) ||
                  value <= 0
                ) {
                  toast.error(t("contracts.commission.valueRequired"));
                  return;
                }
                selectedContractId &&
                  myPendingStep &&
                  approveStep({
                    contractId: selectedContractId,
                    stepId: myPendingStep.id,
                    commission: {
                      commissionBase: commissionForm.commissionBase,
                      commissionValue: value,
                    },
                  });
              }}
              disabled={isApproving}
              className="rounded-md bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold shadow-lg min-w-[120px]"
            >
              {isApproving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("contracts.approving")}
                </span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-1 rtl:mr-0 rtl:ml-1" />
                  {t("contracts.approve")}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header Section */}
          <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                  <div className="relative w-14 h-14 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7 text-[#B39371]" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-[#B39371]" />
                    <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">
                      {t("contracts.management")}
                    </p>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {t("contracts.approveTitle")}
                  </h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {t("contracts.approveDescription")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Can I="CREATE" a="contract">
                  <Link href="/contracts/new">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-lg shadow-[#4A1B1B]/20 hover:shadow-xl transition-all"
                    >
                      <Plus className="w-5 h-5" />
                      {t("contracts.add")}
                    </motion.button>
                  </Link>
                </Can>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={Clock}
              label={t("contracts.pendingApproval")}
              value={filteredContracts.length.toLocaleString()}
              subValue={t("contracts.approveDescription")}
              color="from-amber-500 to-amber-600"
            />
          </div>

          {/* Filter Bar */}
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
            data={pagedContracts}
            isLoading={isLoading}
            loadingMessage={t("common.loading")}
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredContracts.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />

          {/* Empty State */}
          {!isLoading && filteredContracts.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-12 text-center"
            >
              <div className="w-20 h-20 rounded-md bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {t("contracts.empty.title")}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
                {filters.search
                  ? t("contracts.empty.description")
                  : t("contracts.approveDescription")}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </Shell>
  );
}
