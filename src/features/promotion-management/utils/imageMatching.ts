export const PROMOTION_IMAGE_ACCEPT: string = '.jpg,.jpeg,.png,.webp';

export function matchPromotionImage(filename: string, promotionIdByCode: ReadonlyMap<string, number>): string {
   const baseName: string = filename
      .replace(/\.[^.]+$/, '')
      .trim()
      .toUpperCase();
   const promotionId: number | undefined = promotionIdByCode.get(baseName);
   return promotionId === undefined ? '' : String(promotionId);
}
