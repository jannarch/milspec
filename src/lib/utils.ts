import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWeight(weight: number) {
  return `${weight} kg`;
}

export function formatHeight(height: number) {
  return `${height} cm`;
}
