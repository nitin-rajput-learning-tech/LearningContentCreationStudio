/**
 * Platinum Full-Page Stitcher
 * Combines multiple viewport screenshots into a single high-resolution asset.
 */

export const FullPageStitcher = {
  /**
   * Stitch multiple base64 chunks into one vertical image.
   */
  async stitch(chunks: string[], totalWidth: number, totalHeight: number, _viewportHeight: number): Promise<string> {
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d')!;

    let currentY = 0;
    
    for (const chunk of chunks) {
      const img = await this.loadImage(chunk);
      // If the last chunk is smaller than the viewport, we only draw the remaining part
      const drawHeight = Math.min(img.height, totalHeight - currentY);
      
      ctx.drawImage(img, 
        0, 0, img.width, drawHeight, // Source
        0, currentY, totalWidth, drawHeight // Destination
      );
      
      currentY += drawHeight;
    }

    return canvas.toDataURL('image/png', 0.9);
  },

  loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }
};
