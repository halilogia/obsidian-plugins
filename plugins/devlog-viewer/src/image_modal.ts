// Image lightbox modal controller

export class ImageModal {
  private contentEl: HTMLElement;

  constructor(contentEl: HTMLElement) {
    this.contentEl = contentEl;
  }

  init(): void {
    const backdrop = this.contentEl.querySelector("#devlogImageModalBackdrop");
    const closeBtn = this.contentEl.querySelector("#devlogImageModalClose");
    if (backdrop) backdrop.addEventListener("click", () => this.close());
    if (closeBtn) closeBtn.addEventListener("click", () => this.close());
  }

  open(src: string, caption?: string): void {
    const modal = this.contentEl.querySelector("#devlogImageModal");
    const img = this.contentEl.querySelector<HTMLImageElement>("#devlogModalImg");
    const cap = this.contentEl.querySelector("#devlogModalCaption");
    if (!modal || !img) return;

    img.src = src;
    if (cap) cap.textContent = caption || "";
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
  }

  close(): void {
    const modal = this.contentEl.querySelector("#devlogImageModal");
    const img = this.contentEl.querySelector<HTMLImageElement>("#devlogModalImg");
    if (!modal) return;
    modal.classList.remove("active");
    if (img) img.src = "";
    modal.setAttribute("aria-hidden", "true");
  }
}
