import { UserHeader } from "@/components/layouts/user-header";
import { Footer } from "@/components/layouts/footer";
import { UserSecurity } from "@/components/UserSecurity";
import { CartBanner } from "@/components/layouts/cart-banner";
import { BottomNav } from "@/components/layouts/bottom-nav";
import { InstallPwaBanner } from "@/components/layouts/install-pwa-banner";

export default function ShopLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <UserSecurity>
            <div className="flex flex-col min-h-screen">
                <UserHeader />
                <main className="flex-1">
                    {children}
                </main>
                <div className="hidden md:block">
                    <Footer />
                </div>
                <div className="hidden md:block">
                    <CartBanner />
                </div>
                <BottomNav />
                <InstallPwaBanner />
            </div>
        </UserSecurity>
    );
}

