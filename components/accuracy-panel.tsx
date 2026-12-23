"use client";

import { Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SuggestionPerformance } from "@/lib/api";
import { dateTime } from "@/lib/format";

const WINDOWS = ["30d", "60d", "90d", "180d"] as const;

/** Rank IC is a correlation in [-1, 1]; only a meaningfully non-zero value
 *  gets a colour. Near-zero reads as "no signal", not "bad". */
function icColor(v: number | null | undefined): string {
    if (v === null || v === undefined) return "text-muted-foreground";
    if (v > 0.05) return "text-emerald-600 dark:text-emerald-500";
    if (v < -0.05) return "text-red-600 dark:text-red-500";
    return "text-muted-foreground";
}

function fmtIc(v: number | null | undefined): string {
    return v === null || v === undefined ? "—" : v.toFixed(3);
}

export function AccuracyPanel({ data }: { data: SuggestionPerformance }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Activity className="h-4 w-4" />
                    Accuracy baseline
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                    <Stat
                        label="Total tracked"
                        value={String(data.total_outcomes_tracked)}
                    />
                    <Stat
                        label="Oldest suggestion"
                        value={
                            data.oldest_suggested_at
                                ? dateTime(data.oldest_suggested_at)
                                : "—"
                        }
                    />
                    <Stat
                        label="Newest suggestion"
                        value={
                            data.newest_suggested_at
                                ? dateTime(data.newest_suggested_at)
                                : "—"
                        }
                    />
                </div>

                <div className="overflow-hidden rounded-md ring-1 ring-foreground/10">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2 text-left font-medium">
                                    Window
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Outcome N
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Rank IC N
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Hit rate
                                </th>
                                <th className="px-3 py-2 text-right font-medium">
                                    Rank IC
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {WINDOWS.map((w) => {
                                const win = data.windows[w];
                                return (
                                    <tr key={w} className="border-t border-foreground/10">
                                        <td className="px-3 py-2 font-mono">{w}</td>
                                        <td className="px-3 py-2 text-right font-mono">
                                            {win.samples}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono">
                                            {win.rank_ic_samples ?? "—"}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono">
                                            {win.win_rate_pct === null ||
                                            win.win_rate_pct === undefined
                                                ? "—"
                                                : `${win.win_rate_pct.toFixed(1)}%`}
                                        </td>
                                        <td
                                            className={`px-3 py-2 text-right font-mono ${icColor(
                                                win.rank_ic
                                            )}`}
                                        >
                                            {fmtIc(win.rank_ic)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <p className="text-xs italic text-muted-foreground">
                    Rank IC = Spearman correlation between a candidate&apos;s
                    composite score at suggestion time and its realized excess
                    return vs the equal-weighted NIFTY 100 over the same window.
                    Positive means higher-scored picks did better. Rank IC N is
                    the paired subset with both a score and a realized return;
                    Outcome N also includes rows without a score. This is the
                    baseline every Phase-14 accuracy change is measured against.
                </p>
            </CardContent>
        </Card>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-md bg-card p-3 ring-1 ring-foreground/10">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {label}
            </p>
            <p className="mt-1 font-mono text-sm">{value}</p>
        </div>
    );
}
