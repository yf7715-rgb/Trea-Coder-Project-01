import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateReferralNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ZZ${year}${month}${day}${random}`;
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "yyyy年MM月dd日", { locale: zhCN });
}

export function formatDateTime(date: Date | string): string {
  return format(new Date(date), "yyyy年MM月dd日 HH:mm", { locale: zhCN });
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), "HH:mm", { locale: zhCN });
}

export function successResponse<T>(data: T) {
  return Response.json({ success: true, data });
}

export function errorResponse(error: string, status: number = 400) {
  return Response.json({ success: false, error }, { status });
}
