import type { HTMLAttributes, ReactNode } from 'react';
export interface ImageListItem {
    id: string;
    src: string;
    /** what the image shows; empty if the title already says it */
    alt: string;
    title?: ReactNode;
    subtitle?: ReactNode;
}
export interface ImageListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect' | 'children'> {
    items: ImageListItem[];
    /** fixed number of columns; without it, as many as fit */
    columns?: number;
    /** px, without `columns` (default 100) */
    minColumnWidth?: number;
    /** px between images (default 8) */
    gap?: number;
    /** width / height of the thumbnails (default 1) */
    ratio?: number;
    /** show the whole image or fill the thumbnail (default `contain`) */
    fit?: 'contain' | 'cover';
    /** images can be selected with any of these props */
    selectedId?: string;
    defaultSelectedId?: string;
    onSelect?: (id: string) => void;
    /** double click or Enter */
    onOpen?: (id: string) => void;
}
