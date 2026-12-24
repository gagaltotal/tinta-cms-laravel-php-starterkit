export type InkName = 'cyan' | 'magenta' | 'yellow' | 'blue' | 'green' | 'orange' | 'violet';

export interface FlashToast {
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    initials: string;
    roles: { name: string; label: string }[];
    permissions: string[];
    two_factor_enabled: boolean;
    must_change_password: boolean;
}

export interface SiteInfo {
    name: string;
    tagline: string;
    description: string;
    footer_text: string;
    favicon: string;
    logo: string | null;
    social: Partial<Record<'instagram' | 'github' | 'x', string>>;
    nav: { title: string; url: string }[];
}

export interface SharedProps {
    site: SiteInfo;
    auth: { user: AuthUser | null };
    status: string | null;
    [key: string]: unknown;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    ink: InkName;
    url: string;
    posts_count: number | null;
}

export interface Tag {
    id: number;
    name: string;
    slug: string;
    url: string;
    posts_count: number | null;
}

export interface PostCard {
    id: number;
    title: string;
    slug: string;
    url: string;
    excerpt: string | null;
    cover: string | null;
    category: { name: string; slug: string; ink: InkName; url: string } | null;
    author: string | null;
    published_at: string | null;
    reading_time: number;
}

export interface PostDetail extends PostCard {
    cover_full: string | null;
    cover_alt: string | null;
    html: string;
    views_count: number;
    updated_at: string | null;
    author_bio: string | null;
    tags: Tag[];
}

export interface PageMeta {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    per_page: number;
    prev_url: string | null;
    next_url: string | null;
    pages: ({ page: number; url: string; current: boolean } | null)[];
}

export interface Paginated<T> {
    data: T[];
    meta: PageMeta;
}

export interface MediaItem {
    id: number;
    url: string;
    thumb_url: string;
    name: string;
    alt: string | null;
    mime: string;
    size: number;
    width: number;
    height: number;
    created_at: string | null;
    uploader: string | null;
    can?: { update: boolean; delete: boolean };
}
