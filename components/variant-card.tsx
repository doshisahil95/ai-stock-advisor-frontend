"use client";

import { FlaskConical, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dateTime } from "@/lib/format";
import {
    EvaluationDecision,
    ScoringVariant,
    VariantEvaluationWindow,
    VariantStatus,
} from "@/lib/api";

const WINDOWS = ["30d", "60d", "90d", "180d"] as const;

const STATUS_CLASS: Record<VariantStatus, string> = {
    champion: "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
    shadow: "border-sky-500/40 bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300",
    promoted: "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
    retired: "border-foreground/20 bg-muted text-muted-foreground",
};

const DECISION_CLASS: Record<EvaluationDecision, string> = {
    promote: "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
    retire: "border-red-500/40 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300",
    keep_shadow: "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
    insufficient_data: "border-foreground/20 bg-muted text-muted-foreground",
};

function num(v: number | null | undefined, digits = 2): string {
    return v === null || v === undefined ? "—" : v.toFixed(digits);
}

function pct(v: number | null | undefined, digits = 2): string {
    return v === null || v === undefined ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function diffColor(v: number | null | undefined): string {
    if (v === null || v === undefined) return "text-muted-foreground";
    if (v > 0) return "text-emerald-600 dark:text-emerald-500";
    if (v < 0) return "text-red-600 dark:text-red-500";
    return "text-muted-foreground";
}

function ciText(w: VariantEvaluationWindow): string {
    if (w.ci_low_pct === null || w.ci_high_pct === null) return "—";
    return `[${w.ci_low_pct.toFixed(2)}, ${w.ci_high_pct.toFixed(2)}]`;
}

function ciColor(w: VariantEvaluationWindow): string {
    if (w.ci_low_pct === null || w.ci_high_pct === null) return "text-muted-foreground";
    if (w.ci_low_pct > 0) return "text-emerald-600 dark:text-emerald-500";
    if (w.ci_high_pct < 0) return "text-red-600 dark:text-red-500";
    return "text-muted-foreground";
}

export function VariantCard({
    variant,
    recommended,
    pending,
    onPromote,
    onRetire,
}: {
    variant: ScoringVariant;
    recommended: boolean;
    pending: boolean;
    onPromote: (slug: string) => void;
    onRetire: (slug: string) => void;
}) {
    const ev = variant.latest_evaluation;
    const canAct = variant.status === "shadow";
    const gateCleared = ev?.decision === "promote";

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <FlaskConical className="h-4 w-4" />
                        {variant.label || variant._id}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {recommended && (
                            <Badge variant="outline" className={DECISION_CLASS.promote}>
                                <Sparkles className="mr-1 h-3 w-3" />
                                Gate fired
                            </Badge>
                        )}
                        <Badge variant="outline" className={STATUS_CLASS[variant.status]}>
                            {variant.status}
                        </Badge>
                    </div>
                </div>
                <p className="text-xs font-mono text-muted-foreground">{variant._id}</p>
            </CardHeader>
            <CardContent className="space-y-4">
                {variant.description && (
                    <p className="text-sm text-muted-foreground">{variant.description}</p>
                )}
                {variant.hypothesis && (
                    <p className="text-sm">
                        <span className="font-medium">Hypothesis: </span>
                        {variant.hypothesis}
                    </p>
                )}
                {variant.expected_effect && (
                    <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Expected effect: </span>
                        {variant.expected_effect}
                    </p>
                )}

                {ev === null ? (
                    <p className="text-sm italic text-muted-foreground">
                        Not yet evaluated — the gate needs ≥12 weeks and ≥30 paired
                        samples before it will say anything beyond
                        &ldquo;insufficient data&rdquo;.
                    </p>
                ) : (
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="flex items-center gap-1.5">
                                <span className="text-muted-foreground">Decision</span>
                                <Badge variant="outline" className={DECISION_CLASS[ev.decision]}>
                                    {ev.decision}
                                </Badge>
                            </span>
                            <span className="text-muted-foreground">
                                judged on <span className="font-mono">{ev.decision_window}</span>
                            </span>
                            <span className="text-muted-foreground">
                                history <span className="font-mono">{ev.weeks_observed.toFixed(1)}w</span>
                            </span>
                            <span className="text-xs text-muted-foreground">
                                evaluated {dateTime(ev.evaluated_at)}
                            </span>
                        </div>

                        <div className="overflow-x-auto rounded-md ring-1 ring-foreground/10">
                            <table className="w-full text-xs">
                                <thead className="bg-muted/40 uppercase tracking-wider text-muted-foreground">
                                    <tr>
                                        <th className="px-2 py-1.5 text-left font-medium">Window</th>
                                        <th className="px-2 py-1.5 text-right font-medium">Paired</th>
                                        <th className="px-2 py-1.5 text-right font-medium">Rank IC (var/champ)</th>
                                        <th className="px-2 py-1.5 text-right font-medium">Paired diff</th>
                                        <th className="px-2 py-1.5 text-right font-medium">95% CI</th>
                                        <th className="px-2 py-1.5 text-right font-medium">Turnover</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {WINDOWS.map((w) => {
                                        const win = ev.windows[w];
                                        if (!win) return null;
                                        return (
                                            <tr key={w} className="border-t border-foreground/10">
                                                <td className="px-2 py-1.5 font-mono">{w}</td>
                                                <td className="px-2 py-1.5 text-right font-mono">
                                                    {win.paired_samples}
                                                </td>
                                                <td className="px-2 py-1.5 text-right font-mono">
                                                    {num(win.variant_rank_ic, 3)} / {num(win.champion_rank_ic, 3)}
                                                </td>
                                                <td className={`px-2 py-1.5 text-right font-mono ${diffColor(win.mean_paired_diff_pct)}`}>
                                                    {pct(win.mean_paired_diff_pct)}
                                                </td>
                                                <td className={`px-2 py-1.5 text-right font-mono ${ciColor(win)}`}>
                                                    {ciText(win)}
                                                </td>
                                                <td className="px-2 py-1.5 text-right font-mono">
                                                    {win.turnover_pct === null ? "—" : `${win.turnover_pct.toFixed(1)}%`}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {ev.reasons.length > 0 && (
                            <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                                {ev.reasons.map((r, i) => (
                                    <li key={i}>{r}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {canAct && (
                    <div className="flex items-center gap-2 border-t pt-3">
                        <div className="flex flex-col gap-1">
                            <Button
                                size="sm"
                                className="h-8"
                                disabled={pending || !gateCleared}
                                title={
                                    gateCleared
                                        ? "Promote this gate-cleared challenger"
                                        : "Promotion is locked until the latest evaluation decision is promote"
                                }
                                onClick={() => onPromote(variant._id)}
                            >
                                Promote to champion
                            </Button>
                            {!gateCleared && (
                                <p className="text-xs text-muted-foreground">
                                    Gate not cleared: {ev ? `latest decision is ${ev.decision}` : "no evaluation yet"}.
                                </p>
                            )}
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-8"
                            disabled={pending}
                            onClick={() => onRetire(variant._id)}
                        >
                            Retire
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
