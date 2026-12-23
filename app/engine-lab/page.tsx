"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, FlaskConical, RefreshCw, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VariantCard } from "@/components/variant-card";
import { api, ApiError, SuggestionDirection } from "@/lib/api";

type PendingAction = { type: "promote" | "retire"; slug: string } | null;

function configVersion(config: Record<string, unknown>): string {
    const v = config?.version;
    return typeof v === "string" && v ? v : "—";
}

export default function EngineLabPage() {
    const queryClient = useQueryClient();
    const [direction, setDirection] = useState<SuggestionDirection>("buy");
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);

    const labQuery = useQuery({
        queryKey: ["engine-lab", direction],
        queryFn: () => api.getEngineLab(direction),
    });

    const promoteMutation = useMutation({
        mutationFn: (slug: string) => api.promoteVariant(slug),
        onSuccess: async (res) => {
            await queryClient.refetchQueries({ queryKey: ["engine-lab", direction] });
            toast.success(`Promoted ${res.slug} to champion`, {
                description: "The live engine will use its config on the next run.",
            });
        },
        onError: (error) => {
            const msg = error instanceof ApiError ? error.detail : error.message;
            toast.error(`Promote failed: ${msg}`);
        },
    });

    const retireMutation = useMutation({
        mutationFn: (slug: string) => api.retireVariant(slug),
        onSuccess: async (res) => {
            await queryClient.refetchQueries({ queryKey: ["engine-lab", direction] });
            toast.success(`Retired ${res.slug}`, {
                description: "It will no longer be scored.",
            });
        },
        onError: (error) => {
            const msg = error instanceof ApiError ? error.detail : error.message;
            toast.error(`Retire failed: ${msg}`);
        },
    });

    const mutationPending = promoteMutation.isPending || retireMutation.isPending;

    const confirmPending = () => {
        if (!pendingAction) return;
        if (pendingAction.type === "promote") {
            promoteMutation.mutate(pendingAction.slug);
        } else {
            retireMutation.mutate(pendingAction.slug);
        }
        setPendingAction(null);
    };

    const data = labQuery.data;
    const hasAnyVariant = data ? data.variants.length > 0 : false;

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 lg:px-8">
                {/* Top bar */}
                <div className="mb-6">
                    <Link href="/" className="inline-flex">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="-ml-3 h-8 gap-2 text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back to portfolio
                        </Button>
                    </Link>
                </div>

                {/* Header */}
                <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <FlaskConical className="h-6 w-6" />
                            Engine Lab
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Champion vs challengers. Every challenger is scored on the
                            same universe/day as the champion and only promoted on
                            pre-registered evidence.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Tabs
                            value={direction}
                            onValueChange={(v) => setDirection(v as SuggestionDirection)}
                        >
                            <TabsList>
                                <TabsTrigger value="buy">Buy</TabsTrigger>
                                <TabsTrigger value="sell">Sell</TabsTrigger>
                            </TabsList>
                        </Tabs>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5"
                            onClick={() => labQuery.refetch()}
                            disabled={labQuery.isFetching}
                        >
                            <RefreshCw
                                className={`h-3.5 w-3.5 ${labQuery.isFetching ? "animate-spin" : ""}`}
                            />
                            Refresh
                        </Button>
                    </div>
                </header>

                {labQuery.isLoading && (
                    <div className="space-y-4">
                        <Skeleton className="h-32" />
                        <Skeleton className="h-64" />
                    </div>
                )}

                {labQuery.error && (
                    <div className="mb-6 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                        <AlertCircle className="h-4 w-4" />
                        <span>Could not load the Engine Lab: {labQuery.error.message}</span>
                    </div>
                )}

                {data && (
                    <div className="space-y-6">
                        {!hasAnyVariant && (
                            <Card>
                                <CardContent className="py-12 text-center">
                                    <FlaskConical className="mx-auto h-10 w-10 text-muted-foreground" />
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        No scoring variants registered yet.
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        File a champion + a shadow variant in{" "}
                                        <code className="rounded bg-muted px-1 py-0.5">
                                            scoring_variants
                                        </code>{" "}
                                        to start measuring challengers against the live
                                        engine. Until then the engine uses its built-in
                                        default config.
                                    </p>
                                </CardContent>
                            </Card>
                        )}

                        {/* Recommended promotions banner */}
                        {data.recommended_promotions.length > 0 && (
                            <Card className="border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20">
                                <CardContent className="py-3 text-sm">
                                    <p className="flex items-center gap-2 font-medium">
                                        <Trophy className="h-4 w-4" />
                                        {data.recommended_promotions.length} challenger(s)
                                        cleared the pre-registered gate
                                    </p>
                                    <p className="mt-1 text-muted-foreground">
                                        {data.recommended_promotions.join(", ")} — review and
                                        promote below. Promotion is manual; the system
                                        never auto-promotes.
                                    </p>
                                </CardContent>
                            </Card>
                        )}

                        {/* Champion */}
                        <section>
                            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                Champion (live)
                            </h2>
                            {data.champion ? (
                                <Card>
                                    <CardHeader>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <CardTitle className="flex items-center gap-2 text-base">
                                                <Trophy className="h-4 w-4" />
                                                {data.champion.label || data.champion._id}
                                            </CardTitle>
                                            <Badge
                                                variant="outline"
                                                className="border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                                            >
                                                champion
                                            </Badge>
                                        </div>
                                        <p className="text-xs font-mono text-muted-foreground">
                                            {data.champion._id} · config {configVersion(data.champion.config)}
                                        </p>
                                    </CardHeader>
                                    {data.champion.description && (
                                        <CardContent>
                                            <p className="text-sm text-muted-foreground">
                                                {data.champion.description}
                                            </p>
                                        </CardContent>
                                    )}
                                </Card>
                            ) : (
                                <Card>
                                    <CardContent className="py-6 text-sm text-muted-foreground">
                                        No champion filed — the engine is using its built-in
                                        default config.
                                    </CardContent>
                                </Card>
                            )}
                        </section>

                        {/* Challengers */}
                        <section>
                            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                Challengers ({data.challengers.length})
                            </h2>
                            {data.challengers.length === 0 ? (
                                <Card>
                                    <CardContent className="py-6 text-sm text-muted-foreground">
                                        No shadow variants under measurement.
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    {data.challengers.map((v) => (
                                        <VariantCard
                                            key={v._id}
                                            variant={v}
                                            recommended={data.recommended_promotions.includes(v._id)}
                                            pending={mutationPending}
                                            onPromote={(slug) =>
                                                setPendingAction({ type: "promote", slug })
                                            }
                                            onRetire={(slug) =>
                                                setPendingAction({ type: "retire", slug })
                                            }
                                        />
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Retired */}
                        {data.retired.length > 0 && (
                            <section>
                                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                                    Retired ({data.retired.length})
                                </h2>
                                <Card>
                                    <CardContent className="p-0">
                                        <table className="w-full text-sm">
                                            <thead className="border-b bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                                                <tr>
                                                    <th className="px-4 py-2 text-left">Variant</th>
                                                    <th className="px-4 py-2 text-left">Reason</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {data.retired.map((v) => (
                                                    <tr key={v._id} className="border-b last:border-0">
                                                        <td className="px-4 py-2 font-mono text-xs">
                                                            {v._id}
                                                        </td>
                                                        <td className="px-4 py-2 text-xs text-muted-foreground">
                                                            {v.latest_evaluation?.reasons?.join("; ") ||
                                                                "—"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </CardContent>
                                </Card>
                            </section>
                        )}
                    </div>
                )}

                <p className="mt-6 text-xs italic text-muted-foreground">
                    A challenger is scored on the SAME universe/day as the champion and
                    forward-scored via the existing outcome machinery. Promotion requires
                    ≥12 weeks, a 95% bootstrap CI of the paired excess-return diff that
                    excludes zero, improved rank IC, and acceptable turnover. Retiring a
                    confidently-worse loser is automatic; promotion is always manual.
                </p>
            </div>

            {/* Confirm dialog */}
            <AlertDialog
                open={pendingAction !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingAction(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {pendingAction?.type === "promote"
                                ? "Promote this variant to champion?"
                                : "Retire this variant?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="space-y-2">
                            <span className="block font-mono text-xs">
                                {pendingAction?.slug}
                            </span>
                            {pendingAction?.type === "promote" ? (
                                <span className="block">
                                    The current champion (if any) is retired and this
                                    variant becomes the LIVE scoring config — the engine
                                    uses it on the next run. The API and UI both require
                                    the latest evaluation decision to be &ldquo;promote&rdquo;.
                                </span>
                            ) : (
                                <span className="block">
                                    The variant stops being scored. Its history and
                                    evaluations are kept. This cannot be undone from the
                                    UI.
                                </span>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={mutationPending}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={mutationPending}
                            onClick={(e) => {
                                e.preventDefault();
                                confirmPending();
                            }}
                        >
                            {pendingAction?.type === "promote" ? "Promote" : "Retire"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}
