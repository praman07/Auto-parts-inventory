"use client";

import * as React from "react";
import { useRouter } from "@/lib/navigation";
import { Package, ShoppingCart, ScanBarcode, Sparkles } from "lucide-react";
import { navItems } from "@/components/layouts/nav-config";

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command";

export function CommandPalette({
    open,
    setOpen,
}: {
    open: boolean;
    setOpen: (open: boolean) => void;
}) {
    const router = useRouter();
    // Keep the latest value for the global shortcut without re-binding it.
    const openRef = React.useRef(open);
    openRef.current = open;

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen(!openRef.current);
            }
        };
        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, [setOpen]);

    const go = React.useCallback(
        (href: string) => {
            setOpen(false);
            router.push(href);
        },
        [router, setOpen]
    );

    return (
        <CommandDialog open={open} onOpenChange={setOpen}>
            <CommandInput placeholder="Jump to a screen or action…" />
            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Actions">
                    <CommandItem onSelect={() => go("/dashboard/sale")}>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        <span>New sale</span>
                    </CommandItem>
                    <CommandItem onSelect={() => go("/dashboard/inventory/new")}>
                        <Package className="mr-2 h-4 w-4" />
                        <span>Add part</span>
                    </CommandItem>
                    <CommandItem onSelect={() => go("/dashboard/stock/scan")}>
                        <ScanBarcode className="mr-2 h-4 w-4" />
                        <span>Scan barcodes</span>
                    </CommandItem>
                    <CommandItem onSelect={() => go("/dashboard/assistant")}>
                        <Sparkles className="mr-2 h-4 w-4" />
                        <span>Ask the assistant</span>
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Go to">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <CommandItem key={item.href} onSelect={() => go(item.href)}>
                                <Icon className="mr-2 h-4 w-4" />
                                <span>{item.title}</span>
                            </CommandItem>
                        );
                    })}
                </CommandGroup>
            </CommandList>
        </CommandDialog>
    );
}
