import React, { useState, useEffect } from 'react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link, usePage, router } from '@inertiajs/react';
import {
    LayoutDashboard,
    FileSignature,
    ShieldCheck,
    KeyRound,
    PanelLeft,
    Menu,
    X,
    UserCog,
    FileCheck2,
    LogOut,
    ChevronsUpDown,
    ChevronRight,
    Bell,
    CheckCheck,
    AlertTriangle,
    Clock,
} from 'lucide-react';

export default function AuthenticatedLayout({ header, children }) {
    const { auth, notifications: sharedNotifications } = usePage().props;
    const user = auth.user;

    const [collapsed, setCollapsed] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('sidebar_collapsed') === 'true';
        }
        return false;
    });

    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    // IDs de notificaciones marcadas como leídas por el usuario
    const [readIds, setReadIds] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                return JSON.parse(localStorage.getItem('read_notification_ids') || '[]');
            } catch {
                return [];
            }
        }
        return [];
    });

    useEffect(() => {
        localStorage.setItem('sidebar_collapsed', String(collapsed));
    }, [collapsed]);

    const rawNotifications = Array.isArray(sharedNotifications) ? sharedNotifications : [];

    const notifications = rawNotifications.map((n) => ({
        ...n,
        read: n.read || readIds.includes(n.id),
    }));

    const unreadCount = notifications.filter((n) => !n.read).length;

    const persistReadIds = (ids) => {
        const unique = Array.from(new Set(ids));
        setReadIds(unique);
        localStorage.setItem('read_notification_ids', JSON.stringify(unique));
    };

    const handleNotificationClick = (item) => {
        persistReadIds([...readIds, item.id]);
        setNotificationsOpen(false);

        if (item.href) {
            router.visit(item.href);
        }
    };

    const handleMarkAllAsRead = () => {
        persistReadIds([...readIds, ...notifications.map((n) => n.id)]);
    };

    const renderNotificationIcon = (type) => {
        switch (type) {
            case 'warning':
                return (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-4 w-4" />
                    </div>
                );
            case 'success':
                return (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <FileCheck2 className="h-4 w-4" />
                    </div>
                );
            default:
                return (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                        <ShieldCheck className="h-4 w-4" />
                    </div>
                );
        }
    };

    const navigationGroups = [
        {
            label: 'Operaciones',
            items: [
                {
                    name: 'Dashboard',
                    href: route('dashboard'),
                    active: route().current('dashboard'),
                    icon: LayoutDashboard,
                },
                {
                    name: 'Firmar Documentos',
                    href: route('documents.index'),
                    active: route().current('documents.*'),
                    icon: FileSignature,
                },
            ],
        },
        {
            label: 'Bóveda Digital',
            items: [
                {
                    name: 'Mis Certificados',
                    href: route('certificates.index'),
                    active: route().current('certificates.index'),
                    icon: ShieldCheck,
                },
                {
                    name: 'Certificado de Prueba',
                    href: route('certificates.create'),
                    active: route().current('certificates.create'),
                    icon: KeyRound,
                    badge: 'CA',
                },
            ],
        },
        {
            label: 'Auditoría y Control',
            items: [
                {
                    name: 'Verificador de Firma',
                    href: route('verification.index'),
                    active: route().current('verification.*'),
                    icon: FileCheck2,
                },
            ],
        },
    ];

    let currentCategory = 'Plataforma';
    let currentSection = route().current('profile.*') ? 'Mi Perfil' : 'Panel';

    for (const group of navigationGroups) {
        const found = group.items.find((item) => item.active);
        if (found) {
            currentCategory = group.label;
            currentSection = found.name;
            break;
        }
    }

    const userInitials = user?.name
        ? user.name
              .split(' ')
              .slice(0, 2)
              .map((n) => n[0])
              .join('')
              .toUpperCase()
        : 'US';

    const SidebarContent = ({ isMobile = false }) => {
        const isCompact = !isMobile && collapsed;

        return (
            <div className="flex h-full flex-col bg-card text-card-foreground">
                {/* Cabecera de Marca */}
                <div
                    className={`flex h-14 items-center border-b border-border px-3.5 ${
                        isCompact ? 'justify-center' : 'justify-between'
                    }`}
                >
                    {/* Cabecera de Marca */}
<div
    className={`flex h-14 items-center border-b border-border px-4 ${
        isCompact ? 'justify-center px-2' : 'justify-between'
    }`}
>
    <Link
        href={route('dashboard')}
        className="flex items-center overflow-hidden"
        onClick={() => isMobile && setMobileOpen(false)}
    >
        {isCompact ? (
            /* Vista contraída: muestra solo el ícono cuadrado de la izquierda */
            <div className="h-9 w-9 shrink-0 overflow-hidden">
                <ApplicationLogo className="h-9 w-auto max-w-none object-cover object-left" />
            </div>
        ) : (
            /* Vista expandida: logotipo horizontal completo con aire superior e inferior */
            <ApplicationLogo className="h-9 w-auto max-w-[185px] object-contain" />
        )}
    </Link>

    {isMobile && (
        <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
            <X className="h-5 w-5" />
        </button>
    )}
</div>

                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>

                {/* Navegación Categorizada */}
                <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                    {navigationGroups.map((group, groupIndex) => (
                        <div key={group.label}>
                            {!isCompact ? (
                                <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                                    {group.label}
                                </p>
                            ) : (
                                groupIndex > 0 && (
                                    <div className="mx-2 mb-3 border-t border-border/70" />
                                )
                            )}

                            <nav className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.name}
                                            href={item.href}
                                            title={isCompact ? item.name : undefined}
                                            onClick={() => isMobile && setMobileOpen(false)}
                                            className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-all ${
                                                isCompact ? 'justify-center' : ''
                                            } ${
                                                item.active
                                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <Icon
                                                    className={`h-4 w-4 shrink-0 transition-colors ${
                                                        item.active
                                                            ? 'text-primary-foreground'
                                                            : 'text-muted-foreground group-hover:text-foreground'
                                                    }`}
                                                />
                                                {!isCompact && (
                                                    <span className="truncate">{item.name}</span>
                                                )}
                                            </div>

                                            {!isCompact && item.badge && (
                                                <span
                                                    className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                                                        item.active
                                                            ? 'bg-primary-foreground/20 text-primary-foreground'
                                                            : 'border border-primary/25 bg-primary/10 text-primary'
                                                    }`}
                                                >
                                                    {item.badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    ))}
                </div>

                {/* Pie del Sidebar: Menú de Usuario */}
                <div className="relative border-t border-border p-3">
                    {userMenuOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-40"
                                onClick={() => setUserMenuOpen(false)}
                            />
                            <div
                                className={`absolute bottom-full z-50 mb-2 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg ${
                                    isCompact ? 'left-3 w-56' : 'left-3 right-3'
                                }`}
                            >
                                <div className="px-2.5 py-2 border-b border-border mb-1">
                                    <p className="text-xs font-semibold text-foreground truncate">
                                        {user.name}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                        {user.email}
                                    </p>
                                </div>

                                <Link
                                    href={route('profile.edit')}
                                    onClick={() => {
                                        setUserMenuOpen(false);
                                        if (isMobile) setMobileOpen(false);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                                >
                                    <UserCog className="h-4 w-4 text-muted-foreground" />
                                    <span>Mi Perfil</span>
                                </Link>

                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    onClick={() => {
                                        setUserMenuOpen(false);
                                        if (isMobile) setMobileOpen(false);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                                >
                                    <LogOut className="h-4 w-4" />
                                    <span>Cerrar Sesión</span>
                                </Link>
                            </div>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            setNotificationsOpen(false);
                            setUserMenuOpen((prev) => !prev);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-muted ${
                            isCompact ? 'justify-center' : ''
                        }`}
                    >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                            {userInitials}
                        </div>

                        {!isCompact && (
                            <>
                                <div className="flex-1 overflow-hidden">
                                    <p className="truncate text-sm font-medium leading-none text-foreground">
                                        {user.name}
                                    </p>
                                    <p className="mt-1 truncate text-xs text-muted-foreground">
                                        {user.email}
                                    </p>
                                </div>
                                <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="flex min-h-screen bg-background text-foreground">
            {/* Sidebar Escritorio */}
            <aside
                className={`hidden lg:flex lg:flex-col lg:shrink-0 sticky top-0 h-screen border-r border-border transition-all duration-200 ${
                    collapsed ? 'w-[72px]' : 'w-64'
                }`}
            >
                <SidebarContent />
            </aside>

            {/* Drawer Móvil */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-border shadow-xl">
                        <SidebarContent isMobile />
                    </aside>
                </div>
            )}

            {/* Contenedor Principal */}
            <div className="flex flex-1 flex-col min-w-0">
                {/* Barra Superior Contextual */}
                <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
                    <div className="flex items-center gap-2.5 min-w-0">
                        {/* Botón Menú Móvil */}
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
                            aria-label="Abrir menú"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        {/* Botón Colapsar Sidebar Escritorio */}
                        <button
                            type="button"
                            onClick={() => setCollapsed((prev) => !prev)}
                            className="hidden lg:inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            title={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
                        >
                            <PanelLeft className="h-4 w-4" />
                        </button>

                        <div className="h-4 w-[1px] bg-border" />

                        {/* Breadcrumb de Ubicación */}
                        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm truncate">
                            <span className="hidden sm:inline text-muted-foreground">
                                {currentCategory}
                            </span>
                            <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                            <span className="font-semibold text-foreground truncate">
                                {currentSection}
                            </span>
                        </nav>
                    </div>

                    {/* Centro de Notificaciones */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setUserMenuOpen(false);
                                setNotificationsOpen((prev) => !prev);
                            }}
                            aria-label="Notificaciones"
                            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                                notificationsOpen
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            <Bell className="h-4 w-4" />

                            {unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-card">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        {notificationsOpen && (
                            <>
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setNotificationsOpen(false)}
                                />

                                <div className="absolute right-0 top-full z-50 mt-2 w-80 sm:w-96 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl">
                                    {/* Cabecera del Panel */}
                                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-foreground">
                                                Notificaciones
                                            </span>
                                            {unreadCount > 0 && (
                                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                                    {unreadCount} nuevas
                                                </span>
                                            )}
                                        </div>

                                        {unreadCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleMarkAllAsRead}
                                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                            >
                                                <CheckCheck className="h-3.5 w-3.5" />
                                                Marcar leídas
                                            </button>
                                        )}
                                    </div>

                                    {/* Lista de Notificaciones */}
                                    <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                                        {notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                                                <Bell className="h-7 w-7 text-muted-foreground/50 mb-2" />
                                                <p className="text-sm font-medium text-foreground">
                                                    Sin notificaciones pendientes
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    Aquí verás alertas de vigencia y firmas completadas.
                                                </p>
                                            </div>
                                        ) : (
                                            notifications.map((item) => (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => handleNotificationClick(item)}
                                                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70 ${
                                                        !item.read ? 'bg-primary/[0.04]' : ''
                                                    }`}
                                                >
                                                    {renderNotificationIcon(item.type)}

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p
                                                                className={`text-xs leading-snug truncate ${
                                                                    !item.read
                                                                        ? 'font-semibold text-foreground'
                                                                        : 'font-medium text-foreground/85'
                                                                }`}
                                                            >
                                                                {item.title}
                                                            </p>

                                                            {!item.read && (
                                                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                                                            )}
                                                        </div>

                                                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                                                            {item.message}
                                                        </p>

                                                        <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground/80">
                                                            <Clock className="h-3 w-3" />
                                                            {item.time}
                                                        </span>
                                                    </div>
                                                </button>
                                            ))
                                        )}
                                    </div>

                                    {/* Pie del Panel */}
                                    <div className="border-t border-border bg-muted/30 px-4 py-2 text-center">
                                        <Link
                                            href={route('certificates.index')}
                                            onClick={() => setNotificationsOpen(false)}
                                            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            Revisar estado de mis certificados →
                                        </Link>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </header>

                {/* Soporte opcional para vistas que envíen prop header */}
                {header && (
                    <div className="border-b border-border bg-card px-4 py-4 sm:px-6">
                        <div className="mx-auto max-w-6xl">{header}</div>
                    </div>
                )}

                {/* Contenido de la Página */}
                <main className="flex-1">{children}</main>
            </div>
        </div>
    );
}
