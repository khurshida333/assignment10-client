export function formatBdt(poisha) {
  if (!Number.isSafeInteger(poisha) || poisha < 0) {
    return null;
  }
  const taka = Math.floor(poisha / 100);
  const fraction = String(poisha % 100).padStart(2, "0");
  return `৳${taka}.${fraction}`;
}

export function formatDiscountPercent(percent) {
  if (
    typeof percent !== "number" ||
    !Number.isFinite(percent) ||
    percent <= 0
  ) {
    return null;
  }
  return `${percent.toFixed(1)}% off`;
}
