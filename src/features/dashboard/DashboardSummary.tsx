import { useState } from "react";
import { ChevronDown, Receipt } from "lucide-react";
import { Link } from "react-router-dom";

import { useLiveQuery } from "dexie-react-hooks";

import { db } from "../../db/database";
import { useBudgetSnapshot }
    from "../budget/budgetSnapshot";

interface ReservedItem {
    key: string;
    name: string;
    note: string;
    warn: boolean;
    amount: number;
}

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

function formatDue(date: Date) {
    return date.toLocaleDateString(
        "en-PH",
        { month: "short", day: "numeric" }
    );
}

export default function DashboardSummary() {

    const [showReserved, setShowReserved] = useState(false);

    const snapshot =
        useBudgetSnapshot();

    const actualBalance =
        snapshot?.actualBalance ?? 0;

    const reservedAmount =
        snapshot?.reservedNow ?? 0;

    const safeToSpend =
        snapshot?.safeToSpend ?? 0;

    const afterBills =
        snapshot?.afterBillsThisMonth ?? 0;

    const categories =
        useLiveQuery(() => db.categories.toArray(), []);

    const categoryName = (id: string) =>
        categories?.find(category => category.id === id)?.name ?? "Budget";

    const reservedLines: ReservedItem[] = [
        ...(snapshot?.lines ?? [])
            .filter(line => line.reservedNow > 0)
            .map(line => ({
                key: `bill-${line.obligation.id}-${line.periodKey}`,
                name: line.obligation.name,
                note: line.overdue
                    ? `overdue ${formatDue(line.dueDate)}`
                    : `due ${formatDue(line.dueDate)}`,
                warn: line.overdue,
                amount: line.reservedNow,
            })),
        ...(snapshot?.budgetLines ?? [])
            .filter(line => line.activeNow)
            .map(line => ({
                key: `budget-${line.budget.id}`,
                name: `${categoryName(line.budget.categoryId)} budget`,
                note: line.remaining < 0
                    ? `over by ${formatCurrency(-line.remaining)}`
                    : "left",
                warn: line.remaining < 0,
                amount: line.reservedNow,
            })),
    ];

    const overdueCount =
        snapshot?.lines.filter(line => line.overdue).length ?? 0;

    return (
        <div className="grid gap-4 md:grid-cols-3">

            <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                <p className="text-sm font-medium text-stone-500">
                    Actual Balance
                </p>

                <p className="mt-3 text-2xl font-semibold text-stone-950">
                    {formatCurrency(actualBalance)}
                </p>

                <p className="mt-1 text-xs text-stone-500">
                    All active accounts combined.
                </p>
            </section>

            <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                <p className="text-sm font-medium text-stone-500">
                    Reserved for Bills & Budgets
                </p>

                <p className="mt-3 text-2xl font-semibold text-amber-700">
                    {formatCurrency(reservedAmount)}
                </p>

                {reservedLines.length === 0 ? (
                    <p className="mt-1 text-xs text-stone-500">
                        Nothing to set aside this cutoff.
                    </p>
                ) : (
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-stone-500">
                        <span>
                            {reservedLines.length}{" "}
                            {reservedLines.length === 1 ? "item" : "items"}
                            {overdueCount > 0 && (
                                <span className="text-red-600">
                                    {" · "}
                                    {overdueCount} overdue
                                </span>
                            )}
                        </span>

                        <button
                            type="button"
                            aria-expanded={showReserved}
                            aria-controls="reserved-breakdown"
                            onClick={() => setShowReserved(prev => !prev)}
                            className="inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-800"
                        >
                            {showReserved ? "Hide list" : "Show list"}
                            <ChevronDown
                                className={`h-3.5 w-3.5 ${showReserved ? "rotate-180" : ""}`}
                            />
                        </button>
                    </div>
                )}
            </section>

            {/* Full width below the cards on desktop, so opening it does
                not stretch them; right under its own card on mobile. */}
            {showReserved && reservedLines.length > 0 && (
                <section
                    id="reserved-breakdown"
                    className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm md:order-last md:col-span-3"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-stone-500">
                            What&apos;s reserved
                        </p>

                        <Link
                            to="/obligations"
                            className="shrink-0 text-xs font-medium text-amber-700 hover:text-amber-800"
                        >
                            View bills
                        </Link>
                    </div>

                    <ul className="mt-2 divide-y divide-stone-200 text-sm text-stone-700">
                        {reservedLines.map(line => (
                            <li
                                key={line.key}
                                className="flex items-center justify-between gap-3 py-2"
                            >
                                <div className="min-w-0 break-words sm:flex sm:gap-2">
                                    <p>{line.name}</p>
                                    <p className={line.warn
                                        ? "text-red-600"
                                        : "text-stone-500"}
                                    >
                                        {line.note}
                                    </p>
                                </div>

                                <span className="shrink-0 font-medium">
                                    {formatCurrency(line.amount)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-stone-500">
                        Safe To Spend
                    </p>

                    <Link
                        to="/expenses"
                        className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
                    >
                        <Receipt className="h-4 w-4" />
                        Add Expense
                    </Link>
                </div>

                <p className={`mt-3 text-2xl font-semibold ${safeToSpend >= 0
                    ? "text-emerald-700"
                    : "text-red-700"}`}
                >
                    {formatCurrency(safeToSpend)}
                </p>

                <p className="mt-1 text-xs text-stone-500">
                    After all bills & budgets this month:{" "}
                    <span className={`whitespace-nowrap font-semibold ${afterBills >= 0
                        ? "text-stone-700"
                        : "text-red-600"}`}
                    >
                        {formatCurrency(afterBills)}
                    </span>
                </p>
            </section>

        </div>
    );
}
