"use client"

import React, { useState } from "react"
import { Maximize2, X, LucideIcon } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

interface DashboardSectionProps {
    title: string
    subtitle?: string
    icon: LucideIcon
    children: React.ReactNode
    details?: React.ReactNode
    className?: string
    gradient?: string
}

export function DashboardSection({
    title,
    subtitle,
    icon: Icon,
    children,
    details,
    className,
}: DashboardSectionProps) {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <section
            className={cn(
                "group relative rounded-md border transition-colors duration-150",
                "bg-white border-zinc-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-zinc-300",
                "dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-lg dark:shadow-black/20 dark:hover:border-white/10",
                className
            )}
        >
            <div className="px-5 py-4">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-sm bg-zinc-100/50 dark:bg-white/5 border border-white/40 dark:border-white/5 group-hover:border-white/60 dark:group-hover:border-white/10 transition-colors">
                            <Icon className="w-3.5 h-3.5 text-zinc-600 dark:text-white/50" />
                        </div>
                        <div>
                            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white/70 leading-none">
                                {title}
                            </h3>
                            {subtitle && (
                                <p className="text-[10px] text-zinc-500 dark:text-white/30 mt-1">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {details && (
                        <Dialog open={isOpen} onOpenChange={setIsOpen}>
                            <DialogTrigger asChild>
                                <button className="p-1.5 rounded-sm bg-transparent hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-400 dark:text-white/20 hover:text-zinc-600 dark:hover:text-white/60 transition-colors">
                                    <Maximize2 className="w-3.5 h-3.5" />
                                </button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl h-[85vh] flex flex-col bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 p-0 overflow-hidden gap-0 rounded-md">
                                <DialogHeader className="px-6 py-4 border-b border-zinc-200 dark:border-white/5 shrink-0">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-sm bg-zinc-100 dark:bg-white/5">
                                            <Icon className="w-5 h-5 text-zinc-600 dark:text-white/70" />
                                        </div>
                                        <div>
                                            <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-white">
                                                {title} - Full Report
                                            </DialogTitle>
                                            <p className="text-xs text-zinc-500 dark:text-white/40">
                                                Comprehensive breakdown and historical data
                                            </p>
                                        </div>
                                    </div>
                                </DialogHeader>
                                <ScrollArea className="flex-1 p-6">
                                    <div className="space-y-6">
                                        {details}
                                    </div>
                                </ScrollArea>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>

                <div className="relative">
                    {children}
                </div>
            </div>
        </section>
    )
}
