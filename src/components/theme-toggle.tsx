"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    return (
        <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-white/40 dark:hover:text-white dark:hover:bg-white/[0.04] rounded-md transition-colors"
            title="Toggle theme"
        >
            <Sun className="h-4 w-4 dark:hidden" strokeWidth={1.5} />
            <Moon className="h-4 w-4 hidden dark:block" strokeWidth={1.5} />
            <span className="sr-only">Toggle theme</span>
        </button>
    );
}
