import { useTranslation } from "react-i18next";
import { CheckCircle2, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type ContractApprovalStepStatus = "PENDING" | "APPROVED";

export interface ContractApprovalStep {
  id: number;
  order: number;
  status: ContractApprovalStepStatus;
  assignedToId: number;
  assignedToEmailSnapshot: string;
  assignedToNameSnapshot: string | null;
  isCommissionStep: boolean;
  approvedAt: string | null;
  approvedById: number | null;
}

interface ApprovalChainStatusProps {
  approvalSteps: ContractApprovalStep[];
  fullyApprovedAt: string | null;
  variant: "badge" | "timeline";
}

// Cycle through the same amber/purple/blue palette the app already used for
// the old fixed 3-step flow, now applied to an arbitrary-length chain.
const BADGE_COLORS = [
  "text-amber-600 bg-amber-50 dark:bg-amber-900/20",
  "text-purple-600 bg-purple-50 dark:bg-purple-900/20",
  "text-blue-600 bg-blue-50 dark:bg-blue-900/20",
];
const COMPLETED_BADGE_COLOR =
  "text-green-600 bg-green-50 dark:bg-green-900/20";
const NO_CHAIN_BADGE_COLOR =
  "text-gray-500 bg-gray-100 dark:bg-gray-800 dark:text-gray-400";

function getCurrentStep(approvalSteps: ContractApprovalStep[]) {
  const pending = approvalSteps
    .filter((s) => s.status === "PENDING")
    .sort((a, b) => a.order - b.order);
  return pending[0] ?? null;
}

export function ApprovalChainStatus({
  approvalSteps,
  fullyApprovedAt,
  variant,
}: ApprovalChainStatusProps) {
  const { t } = useTranslation();
  const isFullyApproved = !!fullyApprovedAt;
  // A contract with zero approval steps and no `fullyApprovedAt` isn't
  // "fully approved" — it's a legacy contract (pre-dates this feature, or
  // the backfill couldn't reconstruct its historical steps) with no
  // configured chain at all. Keep this distinct from both "fully approved"
  // and "waiting on someone".
  const hasNoChain = approvalSteps.length === 0 && !isFullyApproved;
  const currentStep = isFullyApproved ? null : getCurrentStep(approvalSteps);
  const totalSteps = approvalSteps.length;

  if (variant === "badge") {
    if (isFullyApproved) {
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium",
            COMPLETED_BADGE_COLOR,
          )}
        >
          <CheckCircle2 className="w-3 h-3" />
          {t("contracts.steps.completed")}
        </span>
      );
    }

    if (hasNoChain || !currentStep) {
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium",
            NO_CHAIN_BADGE_COLOR,
          )}
        >
          {t("contracts.steps.noApprovalChain")}
        </span>
      );
    }

    const color = BADGE_COLORS[(currentStep.order - 1) % BADGE_COLORS.length];
    const approverName =
      currentStep.assignedToNameSnapshot || currentStep.assignedToEmailSnapshot;

    return (
      <span
        className={cn(
          "inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium",
          color,
        )}
        title={t("contracts.steps.waitingFor", { name: approverName })}
      >
        {t("contracts.steps.stepOf", {
          current: currentStep.order,
          total: totalSteps,
        })}
      </span>
    );
  }

  // timeline variant
  return (
    <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {t("approvalWorkflows.timelineTitle")}
        </h3>
        {isFullyApproved ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium text-green-600 bg-green-50 dark:bg-green-900/20">
            <CheckCircle2 className="w-3 h-3" />
            {t("contracts.steps.completed")}
          </span>
        ) : hasNoChain ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium text-gray-500 bg-gray-100 dark:bg-gray-800 dark:text-gray-400">
            {t("contracts.steps.noApprovalChain")}
          </span>
        ) : (
          currentStep && (
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t("contracts.steps.stepOf", {
                current: currentStep.order,
                total: totalSteps,
              })}
            </span>
          )
        )}
      </div>

      {approvalSteps.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {t("approvalWorkflows.noStepsForContract")}
        </p>
      ) : (
        <div className="space-y-3 relative">
          <div className="absolute left-3.5 rtl:left-auto rtl:right-3.5 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
          {[...approvalSteps]
            .sort((a, b) => a.order - b.order)
            .map((step) => {
              const isApproved = step.status === "APPROVED";
              const approverName =
                step.assignedToNameSnapshot || step.assignedToEmailSnapshot;

              return (
                <div key={step.id} className="relative flex items-start gap-3">
                  <div
                    className={cn(
                      "relative z-10 flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-xs font-semibold",
                      isApproved
                        ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400",
                    )}
                  >
                    {isApproved ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      step.order
                    )}
                  </div>
                  <div className="flex-1 pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {approverName}
                        </p>
                        {step.isCommissionStep && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-[#B39371] bg-[#F5F1ED] dark:bg-[#4A1B1B]/30"
                            title={t("approvalWorkflows.commissionStep")}
                          >
                            <Star className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      {isApproved && step.approvedAt && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {new Date(step.approvedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {step.assignedToEmailSnapshot}
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

export default ApprovalChainStatus;
