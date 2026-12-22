import { differenceInCalendarDays } from "date-fns";

import { useBudgetSnapshot }
    from "../budget/budgetSnapshot";

function formatCurrency(
    amount: number
) {
    return new Intl.NumberFormat(
        "en-PH",
        {
            style: "currency",
            currency: "PHP"
        }
    ).format(
        amount
    );
}

function formatDue(daysUntilDue: number) {
    const days = Math.abs(daysUntilDue);
    const unit = days === 1 ? "day" : "days";

    if (daysUntilDue < 0) {
        return `${days} ${unit} overdue`;
    }

    return daysUntilDue === 0
        ? "Due today"
        : `Due in ${days} ${unit}`;
}

export default function UpcomingObligations() {

    // Same lines as the Reserved card, so the two always agree.
    const snapshot =
        useBudgetSnapshot();

    const upcoming =
        snapshot?.upcomingBills ?? [];

    const today = new Date();

    return (
        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-base font-semibold text-stone-950">
                        Upcoming Obligations
                    </h2>
                    <p className="text-sm text-stone-500">
                        Unpaid obligations that need attention
                    </p>
                </div>

                <div className="text-right">
                    <p className="text-xs font-medium text-stone-500">
                        Reserved
                    </p>
                    <p className="text-sm font-semibold text-amber-700">
                        {formatCurrency(snapshot?.reservedForBills ?? 0)}
                    </p>
                </div>
            </div>

            {upcoming.length === 0
                ? (
                    <div className="rounded-md border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500">
                        No obligations requiring attention.
                    </div>
                )
                : (
                    <div className="space-y-2">
                        {upcoming.map(line => {
                            const daysUntilDue =
                                differenceInCalendarDays(line.dueDate, today);

                            return (
                                <div
                                    key={`${line.obligation.id}-${line.periodKey}`}
                                    className="flex items-center justify-between gap-3 rounded-md border border-stone-200 px-3 py-2"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-stone-950">
                                            {line.obligation.name}
                                        </p>
                                        <p
                                            className={
                                                "text-xs " +
                                                (line.overdue
                                                    ? "font-medium text-red-600"
                                                    : "text-stone-500")
                                            }
                                        >
                                            {formatDue(daysUntilDue)}
                                        </p>
                                    </div>

                                    <div className="shrink-0 text-right">
                                        <p className="text-sm font-semibold text-stone-950">
                                            {formatCurrency(line.amount)}
                                        </p>
                                        {line.reservedNow < line.amount && (
                                            <p className="text-xs text-stone-500">
                                                {line.reservedNow > 0
                                                    ? `${formatCurrency(line.reservedNow)} reserved`
                                                    : "not reserved yet"}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
        </section>
    );
}
