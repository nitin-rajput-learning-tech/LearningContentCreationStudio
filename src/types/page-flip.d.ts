declare module 'page-flip' {
  export class PageFlip {
    constructor(element: HTMLElement, options: any);
    loadFromHTML(elements: NodeListOf<HTMLElement> | HTMLElement[]): void;
    on(event: string, callback: (e: any) => void): void;
    destroy(): void;
    turnToPage(pageIndex: number): void;
    getPageCount(): number;
    getCurrentPageIndex(): number;
  }
}
