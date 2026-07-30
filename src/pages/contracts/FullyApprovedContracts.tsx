import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import { TopHeader } from "../../components/TopHeader";
import { StatCard } from "../../components/shared/StatCard";
import { DataTable } from "../../components/shared/DataTable";
import type { Column } from "../../components/shared/DataTable";
import { FilterBar } from "../../components/shared/FilterBar";
import type { FilterField } from "../../components/shared/FilterBar";
import {
  ApprovalChainStatus,
  type ContractApprovalStep,
} from "../../components/shared/ApprovalChainStatus";
import { Shell } from "../../components/shared/Shell";
import { Can } from "../../components/shared/Can";
import { downloadContractFile } from "@/lib/downloadContractFile";
import {
  FileCheck2,
  Sparkles,
  Calendar,
  User,
  Briefcase,
  Download,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import toast from "react-hot-toast";

interface Contract {
  id: number;
  type: string;
  contractDate: string;
  totalContractValue: number;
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

// `/contract-approval/fully-approved` doesn't take a search param server-side —
// fetch a generously large page once and filter/paginate client-side.
const FETCH_PAGE_SIZE = 200;

export default function FullyApprovedContracts() {
  const { t, i18n } = useTranslation();
  const [filters, setFilters] = useState({ search: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const { data: response, isLoading } = useQuery<ContractsResponse>({
    queryKey: ["contracts-fully-approved"],
    queryFn: async () => {
      const res = await api.get("/contract-approval/fully-approved", {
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

  const { mutate: downloadContract, isPending: isDownloading, variables: downloadingId } =
    useMutation({
      mutationFn: async (id: number) => {
        await downloadContractFile(id);
      },
      onError: (error: any) => {
        const msg = error?.response?.data?.message;
        const text =
          typeof msg === "object"
            ? msg?.[i18n.language === "ar" ? "arabic" : "english"]
            : msg;
        toast.error(text || t("contracts.fullyApproved.downloadError"));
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
      header: t("contracts.fullyApproved.approvedAt"),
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
      cell: (c) => (
        <div className="flex items-center justify-center gap-2">
          <Can I="READ" a="contract-download">
            <button
              onClick={() => downloadContract(c.id)}
              disabled={isDownloading && downloadingId === c.id}
              className="p-2 hover:bg-[#F5F1ED] dark:hover:bg-gray-800 rounded-md text-gray-400 hover:text-[#4A1B1B] dark:hover:text-[#B39371] transition-colors disabled:opacity-50"
              title={t("contracts.fullyApproved.download")}
            >
              {isDownloading && downloadingId === c.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <Shell>
      <TopHeader />

      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header */}
          <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                <div className="relative w-14 h-14 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                  <FileCheck2 className="w-7 h-7 text-[#B39371]" />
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
                  {t("contracts.fullyApproved.title")}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {t("contracts.fullyApproved.description")}
                </p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={FileCheck2}
              label={t("contracts.fullyApproved.title")}
              value={filteredContracts.length.toLocaleString()}
              subValue={t("contracts.fullyApproved.description")}
              color="from-green-500 to-green-600"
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
            data={pagedContracts}
            isLoading={isLoading}
            loadingMessage={t("common.loading")}
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredContracts.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />

          {!isLoading && filteredContracts.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-12 text-center"
            >
              <div className="w-20 h-20 rounded-md bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-6">
                <FileCheck2 className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {t("contracts.fullyApproved.empty")}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
                {t("contracts.fullyApproved.description")}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </Shell>
  );
}
