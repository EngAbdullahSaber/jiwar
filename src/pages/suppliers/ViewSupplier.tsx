import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { TopHeader } from "../../components/TopHeader";
import { Shell } from "../../components/shared/Shell";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Truck,
  Sparkles,
  Mail,
  Phone,
  FileText,
  Calendar,
  Pencil,
  Loader2,
  AlertCircle,
  ExternalLink,
  User,
} from "lucide-react";
import { buildImageUrl } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Can } from "../../components/shared/Can";

const DetailRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
    <div className="w-8 h-8 rounded-md bg-[#4A1B1B]/5 dark:bg-[#B39371]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
      <Icon className="w-4 h-4 text-[#4A1B1B] dark:text-[#B39371]" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">
        {label}
      </p>
      <div className="text-sm font-medium text-gray-900 dark:text-white">{value}</div>
    </div>
  </div>
);

const SectionCard = ({
  icon: Icon,
  title,
  children,
  delay = 0,
}: {
  icon: any;
  title: string;
  children: React.ReactNode;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm"
  >
    <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-gray-50/60 to-white dark:from-gray-800/40 dark:to-gray-900 flex items-center gap-3">
      <div className="w-8 h-8 rounded-md bg-gradient-to-br from-[#4A1B1B] to-[#6B2727] flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-[#B39371]" />
      </div>
      <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">
        {title}
      </h2>
    </div>
    <div className="px-6 py-2">{children}</div>
  </motion.div>
);

export default function ViewSupplier() {
  const [, params] = useRoute("/suppliers/:id");
  const supplierId = params?.id;
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier", supplierId],
    queryFn: async () => {
      const res = await api.get(`/supplier/${supplierId}`);
      return res.data;
    },
    enabled: !!supplierId,
  });

  const supplier = data?.data;

  if (isLoading) {
    return (
      <Shell>
        <TopHeader />
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 text-[#B39371] animate-spin" />
            <p className="text-sm text-gray-500">{t("common.loading")}</p>
          </div>
        </div>
      </Shell>
    );
  }

  if (isError || !supplier) {
    return (
      <Shell>
        <TopHeader />
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center">
            <div className="w-20 h-20 rounded-md bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-9 h-9 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              {t("common.error")}
            </h2>
            <Link href="/suppliers">
              <button className="mt-2 px-4 py-2 bg-[#4A1B1B] text-white rounded-md text-sm font-medium">
                {t("suppliers.title")}
              </button>
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <TopHeader />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <Link
                  href="/suppliers"
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
                >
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
                    <p className="text-xs font-medium text-[#B39371] uppercase tracking-wider">
                      {t("suppliers.title")}
                    </p>
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {supplier.name}
                  </h1>
                  <p className="text-xs text-gray-400 mt-0.5 font-mono">#{String(supplier.id).padStart(4, "0")}</p>
                </div>
              </div>

              <Can I="UPDATE" a="material">
                <Link href={`/suppliers/${supplierId}/edit`}>
                  <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#4A1B1B] to-[#6B2727] text-white rounded-md text-sm font-medium shadow-md hover:shadow-lg transition-all">
                    <Pencil className="w-4 h-4" />
                    {t("suppliers.edit")}
                  </button>
                </Link>
              </Can>
            </div>
          </motion.div>

          {/* Contact Info */}
          <SectionCard icon={Truck} title={t("suppliers.details")} delay={0.1}>
            <DetailRow icon={User} label={t("suppliers.name")} value={supplier.name} />
            <DetailRow
              icon={Mail}
              label={t("suppliers.email")}
              value={
                supplier.email ? (
                  <a
                    href={`mailto:${supplier.email}`}
                    className="text-[#B39371] hover:underline"
                  >
                    {supplier.email}
                  </a>
                ) : (
                  "—"
                )
              }
            />
            <DetailRow
              icon={Phone}
              label={t("suppliers.phone")}
              value={supplier.phoneNumber || "—"}
            />
            {supplier.optionalPhoneNumber && (
              <DetailRow
                icon={Phone}
                label={t("suppliers.optionalPhone")}
                value={supplier.optionalPhoneNumber}
              />
            )}
          </SectionCard>

          {/* Documents */}
          {supplier.documents?.length > 0 && (
            <SectionCard icon={FileText} title={t("suppliers.documents")} delay={0.15}>
              <div className="py-3 space-y-2">
                {supplier.documents.map((doc: string, idx: number) => {
                  const fileName = doc.split("/").pop() || doc;
                  return (
                    <a
                      key={idx}
                      href={buildImageUrl(doc) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-md bg-gray-50 dark:bg-gray-800 hover:bg-[#F5F1ED] dark:hover:bg-gray-700 transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-md bg-[#4A1B1B]/10 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4 text-[#4A1B1B] dark:text-[#B39371]" />
                      </div>
                      <span className="text-sm text-gray-700 dark:text-gray-300 flex-1 truncate">
                        {fileName}
                      </span>
                      <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#B39371] transition-colors flex-shrink-0" />
                    </a>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {/* Audit Info */}
          <SectionCard icon={Calendar} title={t("materials.auditInfo")} delay={0.2}>
            <DetailRow
              icon={Calendar}
              label={t("materials.createdAt")}
              value={new Date(supplier.createdAt).toLocaleString()}
            />
            {supplier.updatedAt && (
              <DetailRow
                icon={Calendar}
                label={t("materials.lastUpdated")}
                value={new Date(supplier.updatedAt).toLocaleString()}
              />
            )}
          </SectionCard>

        </div>
      </div>
    </Shell>
  );
}
