import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";
import { TopHeader } from "../../components/TopHeader";
import { DataTable } from "../../components/shared/DataTable";
import type { Column } from "../../components/shared/DataTable";
import { FilterBar } from "../../components/shared/FilterBar";
import type { FilterField } from "../../components/shared/FilterBar";
import { Shell } from "../../components/shared/Shell";
import { Can } from "../../components/shared/Can";
import {
  Truck,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Calendar,
  Mail,
  Phone,
  RefreshCw,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Link } from "wouter";
import toast from "react-hot-toast";
import { DeleteDialog } from "../../components/shared/DeleteDialog";

interface Supplier {
  id: number;
  name: string;
  phoneNumber: string;
  optionalPhoneNumber: string;
  email: string;
  documents: string[];
  createdAt: string;
  updatedAt: string | null;
}

interface SuppliersResponse {
  code: number;
  data: Supplier[];
  totalItems: number;
  totalPages: number;
}

export default function Suppliers() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ search: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [supplierToDelete, setSupplierToDelete] = useState<number | null>(null);
  const pageSize = 10;
  const queryClient = useQueryClient();

  const { data: response, isLoading, refetch } = useQuery<SuppliersResponse>({
    queryKey: ["suppliers", currentPage, pageSize, filters.search],
    queryFn: async () => {
      const res = await api.get("/supplier", {
        params: {
          page: currentPage,
          pageSize,
          sortOption: "newest",
          search: filters.search || undefined,
        },
      });
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/supplier/${id}`);
    },
    onSuccess: () => {
      toast.success(t("suppliers.deleteSuccess"), {
        style: { borderRadius: "1rem", background: "#4A1B1B", color: "#fff" },
      });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setSupplierToDelete(null);
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : (msg?.english || t("suppliers.deleteError")));
    },
  });

  const filterFields: FilterField[] = [
    {
      type: "search",
      label: t("suppliers.title"),
      placeholder: t("suppliers.searchPlaceholder"),
      key: "search",
    },
  ];

  const columns: Column<Supplier>[] = [
    {
      header: t("suppliers.name"),
      cell: (s: Supplier) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-[#F5F1ED] dark:bg-gray-800 flex items-center justify-center">
            <Truck className="w-4 h-4 text-[#4A1B1B] dark:text-[#B39371]" />
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">{s.name}</p>
        </div>
      ),
    },
    {
      header: t("suppliers.email"),
      cell: (s: Supplier) => (
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Mail className="w-3.5 h-3.5 text-[#B39371]" />
          <span className="text-sm">{s.email || "—"}</span>
        </div>
      ),
    },
    {
      header: t("suppliers.phone"),
      cell: (s: Supplier) => (
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Phone className="w-3.5 h-3.5 text-[#B39371]" />
          <span className="text-sm">{s.phoneNumber || "—"}</span>
        </div>
      ),
    },
    {
      header: t("legality.createdAt"),
      cell: (s: Supplier) => (
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">{new Date(s.createdAt).toLocaleDateString()}</span>
        </div>
      ),
    },
    {
      header: t("common.actions"),
      headerClassName: "text-center",
      cell: (s: Supplier) => (
        <div className="flex items-center justify-center gap-2">
          <Link href={`/suppliers/${s.id}`}>
            <button
              className="p-2 hover:bg-[#F5F1ED] dark:hover:bg-gray-800 rounded-md text-gray-400 hover:text-[#4A1B1B] dark:hover:text-[#B39371] transition-colors"
              title={t("materials.view")}
            >
              <Eye className="w-4 h-4" />
            </button>
          </Link>
          <Can I="UPDATE" a="material">
            <Link href={`/suppliers/${s.id}/edit`}>
              <button
                className="p-2 hover:bg-[#F5F1ED] dark:hover:bg-gray-800 rounded-md text-gray-400 hover:text-[#4A1B1B] dark:hover:text-[#B39371] transition-colors"
                title={t("common.edit")}
              >
                <Pencil className="w-4 h-4" />
              </button>
            </Link>
          </Can>
          <Can I="DELETE" a="material">
            <button
              onClick={() => setSupplierToDelete(s.id)}
              disabled={deleteMutation.isPending}
              className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
              title={t("common.delete")}
            >
              <Trash2 className="w-4 h-4" />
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
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] rounded-md blur-lg opacity-50" />
                  <div className="relative w-14 h-14 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] shadow-lg flex items-center justify-center">
                    <Truck className="w-7 h-7 text-[#B39371]" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-[#B39371]" />
                    <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">
                      {t("suppliers.description")}
                    </p>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {t("suppliers.title")}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  className="h-10 px-4 rounded-md border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all font-medium"
                  onClick={() => refetch()}
                >
                  <RefreshCw className="w-4 h-4 mr-2 rtl:mr-0 rtl:ml-2" />
                  {t("common.refresh")}
                </Button>
                <Can I="CREATE" a="material">
                  <Link href="/suppliers/new">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-lg shadow-[#4A1B1B]/20 hover:shadow-xl transition-all"
                    >
                      <Plus className="w-5 h-5" />
                      {t("suppliers.add")}
                    </motion.button>
                  </Link>
                </Can>
              </div>
            </div>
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
            data={response?.data || []}
            isLoading={isLoading}
            loadingMessage={t("common.loading")}
            currentPage={currentPage}
            totalPages={response?.totalPages}
            totalItems={response?.totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <DeleteDialog
        isOpen={supplierToDelete !== null}
        onClose={() => setSupplierToDelete(null)}
        onConfirm={() => supplierToDelete && deleteMutation.mutate(supplierToDelete)}
        isDeleting={deleteMutation.isPending}
        title={t("common.delete")}
        description={t("deleteDialog.confirmDescription")}
        confirmText={t("common.delete")}
      />
    </Shell>
  );
}
